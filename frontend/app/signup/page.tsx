import { AuthScreen } from "../../components/auth/auth-screen";

const messages: Record<string, string> = {
  duplicate: "An account already exists for this email. Sign in instead.",
  invalid: "Enter a valid email and a password between 12 and 256 characters.",
  offline: "Account creation is temporarily unavailable.",
};

export default async function SignupPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const message = error && Object.hasOwn(messages, error) ? messages[error] : undefined;
  return <AuthScreen signup message={message} invalid={error === "invalid"} />;
}
