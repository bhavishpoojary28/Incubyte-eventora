import { authenticate, AuthError } from "./api";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { Field, Button } from "./ui";
export function AuthForm({
  onLogin,
  register = false,
  notice,
}: {
  register?: boolean;
  notice?: string;
  onLogin: (token: string, role?: string) => void;
}) {
  const pending = useRef<AbortController | null>(null);
  useEffect(() => () => pending.current?.abort(), []);
  const navigate = useNavigate();
  const location = useLocation();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState("");
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    setFailure("");
    const fields = new FormData(e.currentTarget);
    const name = String(fields.get("name") ?? "").trim();
    const email = String(fields.get("email")).trim();
    const password = String(fields.get("password"));
    const problems: Record<string, string> = {};
    if (register && (!name || name.length > 100))
      problems.name = "Enter your full name (up to 100 characters).";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      problems.email = "Enter a valid email address.";
    if (password.length < 8 || new TextEncoder().encode(password).length > 72)
      problems.password = "Use at least 8 characters and at most 72 bytes.";
    setErrors(problems);
    if (Object.keys(problems).length) return;
    const request = new AbortController();
    pending.current = request;
    setBusy(true);
    try {
      if (register) {
        await authenticate(request.signal, "register", {
          email,
          password,
          name,
        });
        if (request.signal.aborted) return;
        navigate("/login", { replace: true, state: { created: true } });
        return;
      }
      const data = await authenticate(request.signal, "login", {
        email,
        password,
      });
      if (!request.signal.aborted) onLogin(data.token, data.role);
    } catch (error) {
      setFailure(
        error instanceof AuthError
          ? error.message
          : "Connection failed. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <section>
      <h1>{register ? "Create your account" : "Welcome back"}</h1>
      <p>
        {register
          ? "Join Eventora to book and manage your tickets."
          : "Sign in to manage your event bookings."}
      </p>
      {!register && (notice || location.state?.created) && (
        <p role="status">{notice || "Account created. Sign in to continue."}</p>
      )}
      <form noValidate onSubmit={submit}>
        {register && (
          <Field
            label="Full name"
            error={errors.name}
            id="name"
            name="name"
            autoComplete="name"
            placeholder="Your full name"
            required
          />
        )}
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
          placeholder={
            register ? "At least 8 characters" : "Enter your password"
          }
          autoComplete={register ? "new-password" : "current-password"}
          required
        />
        {failure && <p role="alert">{failure}</p>}
        <Button disabled={busy} type="submit">
          {register
            ? busy
              ? "Creating account..."
              : "Create account"
            : busy
              ? "Signing in..."
              : "Sign in"}
        </Button>
      </form>
      <p className="switch">
        {register ? "Already have an account?" : "New to Eventora?"}{" "}
        <Link
          aria-disabled={busy}
          onClick={(e) => {
            if (busy) e.preventDefault();
          }}
          to={register ? "/login" : "/register"}
        >
          {register ? "Sign in" : "Create account"}
        </Link>
      </p>
    </section>
  );
}
