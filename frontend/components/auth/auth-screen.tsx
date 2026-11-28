import Link from "next/link";
import { PasswordField } from "./password-field";

export function AuthScreen({ signup = false, message, invalid = false }: {
  signup?: boolean;
  message?: string;
  invalid?: boolean;
}) {
  return (
    <main className="workspace-entry">
      <div className="entry-shell">
        <aside className="entry-art">
          <Link className="wordmark" href="/"><img src="/rosterflow-mark.svg" width="37" height="37" alt="" /> RosterFlow</Link>
          <p>Plan staffing across brands and see which shifts need coverage.</p>
        </aside>
        <section className="entry-card" aria-labelledby="entry-title">
          <Link className="wordmark entry-mobile-brand" href="/"><img src="/rosterflow-mark.svg" width="34" height="34" alt="" /> RosterFlow</Link>
          <h1 id="entry-title">{signup ? "Create an account" : "Sign in"}</h1>
          <p className="entry-intro">{signup ? "Set up a private workspace for your team." : "Open your manager workspace."}</p>
          {message && <p className="auth-alert" role="alert">{message}</p>}
          <form className="auth-form" action="/api/session/start" method="post">
            {signup && <input name="intent" type="hidden" value="signup" />}
            <div className="auth-field">
              <label htmlFor="auth-email">Email address</label>
              <input id="auth-email" name="email" type="email" autoComplete="username"
                placeholder="you@example.com" maxLength={254} required aria-invalid={invalid || undefined}
              />
            </div>
            <PasswordField signup={signup} invalid={invalid} />
            <button className="auth-submit" type="submit">
              {signup ? "Create account" : "Sign in"} <span aria-hidden="true">→</span>
            </button>
          </form>
          <div className="entry-footer">
            <p>{signup ? "Already have an account?" : "New to RosterFlow?"}{" "}
              <Link href={signup ? "/login" : "/signup"}>{signup ? "Sign in" : "Create an account"}</Link>
            </p>
            {!signup && <Link className="entry-demo" href="/dashboard">Explore the demo <span aria-hidden="true">↗</span></Link>}
          </div>
        </section>
      </div>
    </main>
  );
}
