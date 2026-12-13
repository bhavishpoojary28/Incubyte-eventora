import mongoose from "mongoose";
import bcrypt from "bcrypt";
import { registration } from "./routes";
import { User } from "./user";
async function provision() {
  const { MONGODB_URI, ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  delete process.env.ADMIN_PASSWORD;
  const input = registration.parse({
    name: ADMIN_NAME,
    email: ADMIN_EMAIL,
    password: ADMIN_PASSWORD,
  });
  if (!MONGODB_URI) throw new Error();
  try {
    await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
    await User.init();
    await User.create({
      name: input.name,
      email: input.email,
      role: "admin",
      passwordHash: await bcrypt.hash(input.password, 12),
    });
    console.log("Administrator created");
  } finally {
    await mongoose.disconnect();
  }
}
void provision().catch(() => {
  console.error(
    "Provisioning failed. Check configuration, account details and email uniqueness.",
  );
  process.exitCode = 1;
});
