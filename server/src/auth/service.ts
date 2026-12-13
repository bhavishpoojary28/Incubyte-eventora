import bcrypt from "bcrypt";
import { User } from "./user";
export async function register(input: {
  name: string;
  email: string;
  password: string;
}) {
  const passwordHash = await bcrypt.hash(input.password, 12);
  const { id, name, email, role } = await User.create({
    name: input.name,
    email: input.email.trim().toLowerCase(),
    passwordHash,
  });
  return { id, name, email, role };
}
