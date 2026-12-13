export async function authenticate(
  action: "login" | "register",
  body: { email: string; password: string; name?: string },
) {
  const response = await fetch("/api/auth/" + action, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) {
    if (response.status === 401)
      throw new Error("Incorrect email or password.");
    if (response.status === 409)
      throw new Error("This email is already registered.");
    if (response.status === 400)
      throw new Error("Check your details and try again.");
    throw new Error("Service unavailable. Please try again.");
  }
  return response.json();
}
