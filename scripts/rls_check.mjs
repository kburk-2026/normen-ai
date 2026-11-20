// Live row-level security check for Normen's shared workspaces.
//
//   node scripts/rls_check.mjs
//
// Creates two throwaway users, A and B, each with a workspace, and checks
// that neither can read, add, change or delete anything in the other's
// workspace; that viewers only read and editors cannot delete; that a stale
// save is refused; and that signed-out visitors see nothing. Removes the
// test users and workspaces at the end, pass or fail.
//
// Reads SUPABASE_URL, SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY from
// .env.local (git-ignored). The service key is used for setup and cleanup
// only. Prints no keys.
import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";

function loadEnv() {
  const env = {};
  for (const line of readFileSync(new URL("../.env.local", import.meta.url), "utf8").split("\n")) {
    const m = line.match(/^([A-Z_][A-Z0-9_]*)=(.*)$/);
    if (m) env[m[1]] = m[2].trim().replace(/^["']|["']$/g, "");
  }
  for (const k of ["SUPABASE_URL", "SUPABASE_ANON_KEY", "SUPABASE_SERVICE_ROLE_KEY"]) {
    if (!env[k]) throw new Error(`${k} is missing from .env.local`);
  }
  env.SUPABASE_URL = env.SUPABASE_URL.replace(/\/+$/, "");
  return env;
}

const env = loadEnv();
const results = [];
const check = (name, ok, detail = "") => {
  results.push(ok);
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
};

async function call(path, { key, token, method = "GET", body, prefer } = {}) {
  // New-style keys (sb_publishable_, sb_secret_) go in apikey only; Authorization carries a user's session token.
  const headers = { apikey: key, "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) };
  if (prefer) headers.Prefer = prefer;
  const res = await fetch(`${env.SUPABASE_URL}${path}`, { method, headers, body: body && JSON.stringify(body) });
  const text = await res.text();
  let data;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  return { status: res.status, data };
}
const svc = (path, o = {}) => call(path, { ...o, key: env.SUPABASE_SERVICE_ROLE_KEY });
const anon = (path, o = {}) => call(path, { ...o, key: env.SUPABASE_ANON_KEY });
const as = (token) => (path, o = {}) => call(path, { ...o, key: env.SUPABASE_ANON_KEY, token });
const rows = (r) => (Array.isArray(r.data) ? r.data.length : -1);

async function makeUser(label) {
  const email = `rls-${label}-${randomBytes(4).toString("hex")}@example.com`;
  const password = randomBytes(18).toString("base64url");
  const u = await svc("/auth/v1/admin/users", { method: "POST", body: { email, password, email_confirm: true } });
  if (u.status >= 300) throw new Error(`creating test user ${label} failed: HTTP ${u.status}`);
  const t = await anon("/auth/v1/token?grant_type=password", { method: "POST", body: { email, password } });
  if (t.status !== 200) throw new Error(`signing in test user ${label} failed: HTTP ${t.status}`);
  return { id: u.data.id, email, token: t.data.access_token, req: as(t.data.access_token) };
}

const created = { users: [], workspaces: [], emails: [] };

async function main() {
  // Public sign-up must be off: people only get in through an owner's invite.
  const signup = await anon("/auth/v1/signup", {
    method: "POST",
    body: { email: `rls-signup-${randomBytes(4).toString("hex")}@example.com`, password: randomBytes(18).toString("base64url") },
  });
  if (signup.data?.user?.id || signup.data?.id) created.users.push(signup.data?.user?.id ?? signup.data.id);
  check("public sign-up is switched off", signup.status >= 400, `HTTP ${signup.status}`);

  const A = await makeUser("a");
  created.users.push(A.id);
  const B = await makeUser("b");
  created.users.push(B.id);

  // Each creates a workspace and becomes its owner.
  const wa = await A.req("/rest/v1/rpc/create_workspace", { method: "POST", body: { workspace_name: "RLS test A" } });
  const wb = await B.req("/rest/v1/rpc/create_workspace", { method: "POST", body: { workspace_name: "RLS test B" } });
  check("A creates a workspace", wa.status === 200 && typeof wa.data === "string", `HTTP ${wa.status}`);
  check("B creates a workspace", wb.status === 200 && typeof wb.data === "string", `HTTP ${wb.status}`);
  if (results.includes(false)) return;
  const WA = wa.data;
  const WB = wb.data;
  created.workspaces.push(WA, WB);

  const ownA = await A.req(`/rest/v1/memberships?workspace_id=eq.${WA}&select=role,user_id`);
  check("A is the owner of A's workspace", rows(ownA) === 1 && ownA.data[0].role === "owner" && ownA.data[0].user_id === A.id);

  // A adds a project.
  const project = { id: "p-rls-canary", name: "RLS canary", blurb: "", status: "Draft" };
  const ins = await A.req("/rest/v1/projects", {
    method: "POST",
    body: { workspace_id: WA, id: project.id, data: project, rev: 99 },
    prefer: "return=representation",
  });
  check("A adds a project to A's workspace", ins.status === 201 && rows(ins) === 1, `HTTP ${ins.status}`);
  check("a new project starts at revision 1, whatever the client sends", ins.data?.[0]?.rev === 1);
  const pPath = `/rest/v1/projects?workspace_id=eq.${WA}&id=eq.${project.id}`;

  // Signed-out visitors see nothing.
  for (const t of ["workspaces", "memberships", "projects"]) {
    const r = await anon(`/rest/v1/${t}?select=*`);
    check(`signed-out visitor reads no ${t}`, rows(r) <= 0, `HTTP ${r.status}, ${rows(r)} rows`);
  }
  const anonWs = await anon("/rest/v1/rpc/create_workspace", { method: "POST", body: { workspace_name: "anon" } });
  check("signed-out visitor cannot create a workspace", anonWs.status >= 400, `HTTP ${anonWs.status}`);

  // B, a stranger to A's workspace.
  check("B sees only B's workspace", rows(await B.req("/rest/v1/workspaces?select=id")) === 1);
  check("B reads none of A's projects", rows(await B.req(pPath + "&select=id")) === 0);
  check("B reads none of A's members", rows(await B.req(`/rest/v1/memberships?workspace_id=eq.${WA}&select=user_id`)) === 0);
  const bIns = await B.req("/rest/v1/projects", { method: "POST", body: { workspace_id: WA, id: "p-intruder", data: {} } });
  check("B cannot add a project to A's workspace", bIns.status >= 400, `HTTP ${bIns.status}`);
  const bUpd = await B.req(pPath, { method: "PATCH", body: { data: { hacked: true } }, prefer: "return=representation" });
  check("B cannot change A's project", rows(bUpd) <= 0, `HTTP ${bUpd.status}`);
  const bDel = await B.req(pPath, { method: "DELETE", prefer: "return=representation" });
  check("B cannot delete A's project", rows(bDel) <= 0, `HTTP ${bDel.status}`);
  const bJoin = await B.req("/rest/v1/memberships", { method: "POST", body: { workspace_id: WA, user_id: B.id, role: "owner" } });
  check("B cannot make itself a member of A's workspace", bJoin.status >= 400, `HTTP ${bJoin.status}`);
  const bRen = await B.req(`/rest/v1/workspaces?id=eq.${WA}`, { method: "PATCH", body: { name: "taken" }, prefer: "return=representation" });
  check("B cannot rename A's workspace", rows(bRen) <= 0, `HTTP ${bRen.status}`);
  const bWsDel = await B.req(`/rest/v1/workspaces?id=eq.${WA}`, { method: "DELETE", prefer: "return=representation" });
  check("B cannot delete A's workspace", rows(bWsDel) <= 0, `HTTP ${bWsDel.status}`);
  const aMove = await A.req(pPath, { method: "PATCH", body: { workspace_id: WB } });
  check("A cannot move a project into B's workspace", aMove.status >= 400, `HTTP ${aMove.status}`);

  // B as a viewer of A's workspace (added the way the invite route will add people).
  await svc("/rest/v1/memberships", { method: "POST", body: { workspace_id: WA, user_id: B.id, role: "viewer" } });
  check("viewer reads the project", rows(await B.req(pPath + "&select=id")) === 1);
  const vUpd = await B.req(pPath, { method: "PATCH", body: { data: { ...project, name: "viewer edit" } }, prefer: "return=representation" });
  check("viewer cannot save", rows(vUpd) <= 0, `HTTP ${vUpd.status}`);
  const vIns = await B.req("/rest/v1/projects", { method: "POST", body: { workspace_id: WA, id: "p-viewer", data: {} } });
  check("viewer cannot add a project", vIns.status >= 400, `HTTP ${vIns.status}`);
  const vRole = await B.req(`/rest/v1/memberships?workspace_id=eq.${WA}&user_id=eq.${B.id}`, { method: "PATCH", body: { role: "owner" }, prefer: "return=representation" });
  check("viewer cannot promote itself", rows(vRole) <= 0, `HTTP ${vRole.status}`);

  // B as an editor.
  await svc(`/rest/v1/memberships?workspace_id=eq.${WA}&user_id=eq.${B.id}`, { method: "PATCH", body: { role: "editor" } });
  const eUpd = await B.req(`${pPath}&rev=eq.1`, { method: "PATCH", body: { data: { ...project, name: "editor edit" } }, prefer: "return=representation" });
  check("editor saves from the current revision", rows(eUpd) === 1 && eUpd.data[0].rev === 2, `HTTP ${eUpd.status}`);
  check("the save records who made it", eUpd.data?.[0]?.updated_by === B.id);
  const stale = await A.req(`${pPath}&rev=eq.1`, { method: "PATCH", body: { data: { ...project, name: "stale edit" } }, prefer: "return=representation" });
  check("a save from an old revision changes nothing", rows(stale) === 0, `HTTP ${stale.status}`);
  const after = await A.req(pPath + "&select=data,rev");
  check("the editor's change survived", after.data?.[0]?.data?.name === "editor edit" && after.data[0].rev === 2);
  const eDel = await B.req(pPath, { method: "DELETE", prefer: "return=representation" });
  check("editor cannot delete a project", rows(eDel) <= 0, `HTTP ${eDel.status}`);
  const eAdd = await B.req("/rest/v1/memberships", { method: "POST", body: { workspace_id: WA, user_id: A.id, role: "viewer" } });
  check("editor cannot manage members", eAdd.status >= 400, `HTTP ${eAdd.status}`);

  // Member emails come from the account, never from what a client sends.
  await A.req(`/rest/v1/memberships?workspace_id=eq.${WA}&user_id=eq.${B.id}`, { method: "PATCH", body: { email: "someone-else@example.com" } });
  const em = await A.req(`/rest/v1/memberships?workspace_id=eq.${WA}&user_id=eq.${B.id}&select=email`);
  check("a member's email cannot be set by hand", em.data?.[0]?.email === B.email);

  // The invite route, when a local server is running (APP_URL, e.g. http://localhost:3100).
  if (env.APP_URL || process.env.APP_URL) {
    const app = (env.APP_URL || process.env.APP_URL).replace(/\/+$/, "");
    const invite = (token, body) =>
      fetch(`${app}/api/invite`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify(body),
      }).then(async (r) => ({ status: r.status, data: await r.json().catch(() => null) }));
    const newEmail = `rls-invitee-${randomBytes(4).toString("hex")}@example.com`;
    created.emails.push(newEmail);
    const r0 = await invite(null, { workspaceId: WA, email: newEmail, role: "viewer" });
    check("invite: signed-out caller is refused", r0.status === 401, `HTTP ${r0.status}`);
    const r1 = await invite(B.token, { workspaceId: WA, email: newEmail, role: "viewer" });
    check("invite: an editor is refused", r1.status === 403, `HTTP ${r1.status}`);
    const r2 = await invite(B.token, { workspaceId: WB, email: newEmail, role: "owner" });
    check("invite: B, an owner of its own workspace, adds someone there", r2.status === 200, `HTTP ${r2.status}`);
    const r3 = await invite(A.token, { workspaceId: WA, email: newEmail, role: "viewer" });
    check("invite: an owner adds a new email", r3.status === 200 && r3.data?.existed === true, `HTTP ${r3.status}`);
    const inA = await A.req(`/rest/v1/memberships?workspace_id=eq.${WA}&email=eq.${newEmail}&select=role`);
    check("invite: the new person is a viewer of A's workspace", inA.data?.[0]?.role === "viewer");
    const r4 = await invite(A.token, { workspaceId: WA, email: "not an email", role: "viewer" });
    check("invite: a bad email is refused", r4.status === 400, `HTTP ${r4.status}`);
  } else {
    console.log("info  invite route not checked (set APP_URL to a running server)");
  }

  // The last owner cannot leave or step down.
  const leave = await A.req(`/rest/v1/memberships?workspace_id=eq.${WA}&user_id=eq.${A.id}`, { method: "DELETE" });
  check("the last owner cannot leave", leave.status >= 400, `HTTP ${leave.status}`);
  const down = await A.req(`/rest/v1/memberships?workspace_id=eq.${WA}&user_id=eq.${A.id}`, { method: "PATCH", body: { role: "editor" } });
  check("the last owner cannot step down", down.status >= 400, `HTTP ${down.status}`);

  // Owners delete; deleting the workspace removes its members and projects.
  const oDel = await A.req(pPath, { method: "DELETE", prefer: "return=representation" });
  check("owner deletes a project", rows(oDel) === 1, `HTTP ${oDel.status}`);
  const wDel = await A.req(`/rest/v1/workspaces?id=eq.${WA}`, { method: "DELETE", prefer: "return=representation" });
  check("owner deletes the workspace", rows(wDel) === 1, `HTTP ${wDel.status}`);
  const left = await svc(`/rest/v1/memberships?workspace_id=eq.${WA}&select=user_id`);
  check("deleting a workspace removes its members", rows(left) === 0);
}

async function cleanup() {
  for (const id of created.workspaces) await svc(`/rest/v1/workspaces?id=eq.${id}`, { method: "DELETE" });
  for (const id of created.users) await svc(`/auth/v1/admin/users/${id}`, { method: "DELETE" });
  // Accounts the invite route made for test emails.
  if (created.emails.length) {
    const list = await svc("/auth/v1/admin/users?page=1&per_page=200");
    for (const u of list.data?.users ?? []) if (created.emails.includes(u.email)) await svc(`/auth/v1/admin/users/${u.id}`, { method: "DELETE" });
  }
}

try {
  await main();
} catch (e) {
  check("run finished", false, e.message);
} finally {
  await cleanup();
  const failed = results.filter((r) => !r).length;
  console.log(`\n${results.length - failed} passed, ${failed} failed. Test users and workspaces removed.`);
  process.exitCode = failed ? 1 : 0;
}
