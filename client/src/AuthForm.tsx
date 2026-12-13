import { Link } from "react-router-dom";
import { Field, Button } from "./ui";
export function AuthForm() {
  return (
    <section>
      <h1>Welcome back</h1>
      <p>Sign in to manage your event bookings.</p>
      <form noValidate onSubmit={(e) => e.preventDefault()}>
        <Field
          label="Email address"
          type="email"
          id="email"
          name="email"
          placeholder="you@example.com"
          autoComplete="email"
          required
        />
        <Field
          label="Password"
          type="password"
          id="password"
          name="password"
          placeholder="Enter your password"
          autoComplete="current-password"
          required
        />
        <Button type="submit">Sign in</Button>
      </form>
      <p>
        New to Eventora? <Link to="/register">Create account</Link>
      </p>
    </section>
  );
}
