import { authenticate } from "./api";
import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { Field, Button } from "./ui";
export function AuthForm({ onLogin }: { onLogin: (token: string) => void }) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState("");
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    setFailure("");
    const fields = new FormData(e.currentTarget);
    const email = String(fields.get("email")).trim();
    const password = String(fields.get("password"));
    const problems: Record<string, string> = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      problems.email = "Enter a valid email address.";
    if (password.length < 8 || new TextEncoder().encode(password).length > 72)
      problems.password = "Use at least 8 characters and at most 72 bytes.";
    setErrors(problems);
    if (Object.keys(problems).length) return;
    setBusy(true);
    try {
      const data = await authenticate("login", { email, password });
      onLogin(data.token);
    } catch (error) {
      setFailure(
        error instanceof Error && error.constructor === Error
          ? error.message
          : "Connection failed. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <section>
      <h1>Welcome back</h1>
      <p>Sign in to manage your event bookings.</p>
      <form noValidate onSubmit={submit}>
        <Field
          error={errors.email}
          label="Email address"
          type="email"
          id="email"
          name="email"
          placeholder="you@example.com"
          autoComplete="email"
          required
        />
        <Field
          error={errors.password}
          label="Password"
          type="password"
          id="password"
          name="password"
          placeholder="Enter your password"
          autoComplete="current-password"
          required
        />
        {failure && <p role="alert">{failure}</p>}
        <Button disabled={busy} type="submit">
          {busy ? "Signing in?" : "Sign in"}
        </Button>
      </form>
      <p>
        New to Eventora? <Link to="/register">Create account</Link>
      </p>
    </section>
  );
}
