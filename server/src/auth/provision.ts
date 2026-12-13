import { connectDatabase } from "../database";
import mongoose from "mongoose";
import { createAccount } from "./service";
import { registration } from "./validation";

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
    await connectDatabase(MONGODB_URI);
    await createAccount(input, "admin");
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
