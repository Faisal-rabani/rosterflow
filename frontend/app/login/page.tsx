import { AuthScreen } from "../../components/auth/auth-screen";

const messages: Record<string, string> = {
  signin: "Email or password is incorrect.",
  offline: "Sign-in is temporarily unavailable.",
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string; seconds?: string }> }) {
  const { error, seconds } = await searchParams;
  const retryMinutes = Math.max(1, Math.min(10, Math.ceil((Number(seconds) || 300) / 60)));
  const message = error === "locked"
    ? `Too many attempts. Try again in about ${retryMinutes} ${retryMinutes === 1 ? "minute" : "minutes"}.`
    : error && Object.hasOwn(messages, error) ? messages[error] : undefined;

  return <AuthScreen message={message} invalid={error === "signin"} />;
}
