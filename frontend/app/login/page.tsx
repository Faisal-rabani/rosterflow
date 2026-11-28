import Link from "next/link";

const messages: Record<string, string> = {
  signin: "Email or password is incorrect.",
  offline: "Sign-in is temporarily unavailable.",
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string; seconds?: string }> }) {
  const { error, seconds } = await searchParams;
  const retryMinutes = Math.max(1, Math.min(10, Math.ceil((Number(seconds) || 300) / 60)));
  return (
    <main className="workspace-entry">
      <section className="entry-card" aria-labelledby="entry-title">
        <Link className="wordmark" href="/"><img src="/rosterflow-mark.svg" width="38" height="38" alt="" /> RosterFlow</Link>
        <p className="label">Manager workspace</p>
        <h1 id="entry-title">Sign in</h1>
        <form className="workspace-edit-fields" action="/api/session/start" method="post">
          <label>Email <input name="email" type="email" autoComplete="username" required maxLength={254} /></label>
          <label>Password <input name="password" type="password" autoComplete="current-password" required maxLength={256} /></label>
          <button className="button">Sign in</button>
        </form>
        {error === "locked" && <p role="alert">Too many attempts. Try again in about {retryMinutes} {retryMinutes === 1 ? "minute" : "minutes"}.</p>}
        {error && Object.hasOwn(messages, error) && <p role="alert">{messages[error]}</p>}
        <p><Link href="/signup"><u>Create an account</u></Link></p>
        <p className="entry-note"><Link href="/dashboard">Continue as demo manager</Link></p>
      </section>
    </main>
  );
}


