export class AuthError extends Error {}
export async function authenticate(
  signal: AbortSignal,
  action: "login" | "register",
  body: { email: string; password: string; name?: string },
) {
  const response = await fetch("/api/auth/" + action, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.any([signal, AbortSignal.timeout(15000)]),
  });
  if (!response.ok) {
    if (response.status === 401)
      throw new AuthError("Incorrect email or password.");
    if (response.status === 409)
      throw new AuthError("This email is already registered.");
    if (response.status === 400)
      throw new AuthError("Check your details and try again.");
    throw new AuthError("Service unavailable. Please try again.");
  }
  return response.json();
}
