import { randomBytes } from "node:crypto";
import { hashPassword } from "../src/lib/auth";
import { addAccount } from "../src/models/Account";

// One-time seed for a new local installation. Never reset an existing login.
async function seed() {
  if (process.env.TASK_STORAGE === "netlify") throw new Error("Local SQLite only.");
  const password = randomBytes(15).toString("base64url");
  if (await addAccount("student", await hashPassword(password))) {
    console.log("Username: student\nPassword: " + password);
  } else {
    console.log("The student account already exists. Its password was left unchanged.");
  }
}

void seed();
