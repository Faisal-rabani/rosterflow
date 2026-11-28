import Link from "next/link";

const messages: Record<string, string> = {
  duplicate: "An account already exists for this email. Sign in instead.",
  invalid: "Enter a valid email and a password between 12 and 256 characters.",
  offline: "Account creation is temporarily unavailable.",
};

export default async function SignupPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <main className="workspace-entry">
      <section className="entry-card" aria-labelledby="entry-title">
        <Link className="wordmark" href="/">RosterFlow</Link>
        <h1 id="entry-title">Create an account</h1>
        <p>Create a private organization workspace to manage your teams and rosters.</p>
        <form className="workspace-edit-fields" action="/api/session/start" method="post">
          <input name="intent" type="hidden" value="signup" />
          <label>Email <input name="email" type="email" autoComplete="username" required maxLength={254} /></label>
          <label>Password <input name="password" type="password" autoComplete="new-password" required minLength={12} maxLength={256} /></label>
          <small>Use at least 12 characters.</small>
          <button className="button">Create account</button>
        </form>
        {error && Object.hasOwn(messages, error) && <p role="alert">{messages[error]}</p>}
        <p className="entry-note"><Link href="/login"><u>Already have an account? Sign in</u></Link></p>
      </section>
    </main>
  );
}
