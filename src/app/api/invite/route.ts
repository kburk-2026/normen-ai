import { createClient } from "@supabase/supabase-js";
import { SUPABASE_URL } from "@/lib/supabaseConfig";

/**
 * Add someone to a shared workspace. Only the workspace's owners may. It
 * creates an account for a new email (no email is sent; public sign-up stays
 * off) and adds or updates their membership. They then sign in at /sign-in.
 *
 * Needs SUPABASE_SERVICE_ROLE_KEY on the server: .env.local locally, Vercel's
 * environment settings in production. It never reaches the browser.
 */
export const dynamic = "force-dynamic";

const ROLES = ["owner", "editor", "viewer"] as const;
type Role = (typeof ROLES)[number];

const fail = (status: number, error: string) => Response.json({ error }, { status });

export async function POST(req: Request) {
  // Trimmed, so a stray space or line break pasted into the setting does not break it.
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!secret) return fail(503, "Inviting is not set up on this server yet.");
  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return fail(401, "Sign in to invite people.");

  let body: { workspaceId?: unknown; email?: unknown; role?: unknown };
  try {
    body = await req.json();
  } catch {
    return fail(400, "Invalid request.");
  }
  const workspaceId = typeof body.workspaceId === "string" ? body.workspaceId : "";
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const role = (ROLES as readonly string[]).includes(body.role as string) ? (body.role as Role) : null;
  if (!workspaceId || !role || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail(400, "Give an email address and a role.");

  const admin = createClient(SUPABASE_URL, secret, { auth: { persistSession: false, autoRefreshToken: false } });

  const { data: caller, error: callerError } = await admin.auth.getUser(token);
  if (callerError || !caller.user) return fail(401, "Your sign-in has expired. Sign in again.");
  const { data: mine } = await admin
    .from("memberships")
    .select("role")
    .eq("workspace_id", workspaceId)
    .eq("user_id", caller.user.id)
    .maybeSingle();
  if (mine?.role !== "owner") return fail(403, "Only owners of this workspace can invite people.");

  // Find the account, or create one without sending anything.
  let userId: string | undefined;
  let existed = false;
  const created = await admin.auth.admin.createUser({ email, email_confirm: true });
  if (created.data.user) {
    userId = created.data.user.id;
  } else {
    existed = true;
    for (let page = 1; page <= 20 && !userId; page++) {
      const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
      if (error) return fail(500, "Could not look up that account.");
      userId = data.users.find((u) => u.email?.toLowerCase() === email)?.id;
      if (data.users.length < 200) break;
    }
    if (!userId) return fail(500, created.error?.message ?? "Could not create that account.");
  }

  const { error: memberError } = await admin
    .from("memberships")
    .upsert({ workspace_id: workspaceId, user_id: userId, role }, { onConflict: "workspace_id,user_id" });
  if (memberError) return fail(400, memberError.message);

  return Response.json({ ok: true, existed });
}
