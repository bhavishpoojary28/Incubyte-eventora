import type { Registration } from "./validation";
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import { User } from "./user";
export async function createAccount(
  input: Registration,
  accountRole: "customer" | "admin",
) {
  await User.init();
  const passwordHash = await bcrypt.hash(input.password, 12);
  const { id, name, email, role } = await User.create({
    name: input.name,
    email: input.email,
    role: accountRole,
    passwordHash,
  });
  return { id, name, email, role };
}
export function register(input: Registration) {
  return createAccount(input, "customer");
}
export async function signIn(
  input: { email: string; password: string },
  secret: string,
) {
  const user = await User.findOne({ email: input.email }).select(
    "+passwordHash",
  );
  if (!user || !(await bcrypt.compare(input.password, user.passwordHash)))
    return null;
  const token = jwt.sign({}, secret, {
    subject: user.id,
    expiresIn: "1h",
    algorithm: "HS256",
  });
  return { token, role: user.role };
}
