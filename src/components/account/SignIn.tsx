"use client";

import { useEffect, useId, useState } from "react";
import Link from "next/link";
import Mascot from "@/components/Mascot";
import { supabase } from "@/lib/supabase";

type Stage = "checking" | "form" | "sending" | "sent" | "done";

/**
 * Sign in with a link sent by email. Only invited people have accounts:
 * public sign-up is off, so the link is never sent to an unknown address.
 * The link comes back to this page, which finishes signing in.
 */
export default function SignIn() {
  const [stage, setStage] = useState<Stage>("checking");
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const emailId = useId();
  const errorId = useId();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const hash = new URLSearchParams(window.location.hash.slice(1));
    const linkError = params.get("error_description") ?? hash.get("error_description");
    void (async () => {
      // Creating the client finishes a sign-in when the address carries a code from the email link.
      const { data, error: e } = await supabase().auth.getSession();
      if (data.session) {
        setStage("done");
        window.location.replace("/workbench");
        return;
      }
      if (linkError || e) setError(linkError ? "That sign-in link has expired or was already used. Send a new one." : (e?.message ?? ""));
      setStage("form");
    })();
  }, []);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setStage("sending");
    const { error: err } = await supabase().auth.signInWithOtp({
      email: email.trim(),
      options: { shouldCreateUser: false, emailRedirectTo: `${window.location.origin}/sign-in` },
    });
    if (err) {
      setError(
        /signups? not allowed|not found|not allowed/i.test(err.message)
          ? "That email has not been invited to Normen. Ask a workspace owner to invite you."
          : /rate limit|too many/i.test(err.message)
            ? "Too many sign-in emails in a short time. Wait a few minutes and try again."
            : err.message,
      );
      setStage("form");
      return;
    }
    setStage("sent");
  };

  return (
    <div className="mx-auto max-w-md px-5 py-14">
      <div className="flex items-center gap-3">
        <Mascot mood="wave" size={48} />
        <h1 className="font-display text-3xl font-medium tracking-tight">Sign in</h1>
      </div>
      <p className="mt-3 text-muted">
        Signing in opens the shared workspaces you have been invited to. You don&apos;t need an account to try Normen: projects
        in{" "}
        <Link href="/workbench" className="text-orange underline underline-offset-2 hover:text-orange-soft">
          the Console
        </Link>{" "}
        are saved in this browser.
      </p>

      {stage === "checking" || stage === "done" ? (
        <p className="mt-8 text-sm text-faint" role="status">
          {stage === "done" ? "Signed in. Opening your projects…" : "Checking…"}
        </p>
      ) : stage === "sent" ? (
        <div className="mt-8 rounded-2xl bg-surface p-5" role="status">
          <p className="font-medium">Check your email</p>
          <p className="mt-1 text-sm text-muted">
            If {email.trim()} has been invited, a sign-in link is on its way. Open it in this browser. It works once and expires
            after an hour.
          </p>
          <button type="button" onClick={() => setStage("form")} className="mt-3 text-sm text-orange hover:text-orange-soft">
            Use a different email
          </button>
        </div>
      ) : (
        <form onSubmit={send} className="mt-8 rounded-2xl bg-surface p-5" noValidate>
          <label htmlFor={emailId} className="text-sm font-medium">
            Email
          </label>
          <input
            id={emailId}
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? errorId : undefined}
            className="mt-1.5 block w-full rounded-lg border border-line bg-canvas px-3 py-2 text-ink focus:border-orange focus:outline-none"
          />
          {error && (
            <p id={errorId} role="alert" className="mt-2 text-sm text-tan-soft">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={stage === "sending" || !/^\S+@\S+\.\S+$/.test(email.trim())}
            className="mt-4 rounded-full bg-orange px-4 py-1.5 text-sm font-medium text-orange-ink transition-colors hover:bg-orange-soft disabled:cursor-not-allowed disabled:bg-canvas disabled:font-normal disabled:text-faint"
          >
            {stage === "sending" ? "Sending…" : "Email me a sign-in link"}
          </button>
        </form>
      )}
    </div>
  );
}
