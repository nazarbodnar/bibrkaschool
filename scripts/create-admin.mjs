import "dotenv/config";
import { createInterface } from "node:readline";
import { stdin, stdout } from "node:process";
import { hash } from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();
const readline = createInterface({ input: stdin, output: stdout });

function ask(question) {
  return new Promise((resolve) => readline.question(question, resolve));
}

function askSecret(question) {
  return new Promise((resolve, reject) => {
    if (!stdin.isTTY || !stdin.setRawMode) {
      reject(new Error("Запустіть команду в інтерактивному терміналі для безпечного введення пароля."));
      return;
    }

    stdout.write(question);
    stdin.setEncoding("utf8");
    stdin.setRawMode(true);
    stdin.resume();
    let value = "";
    const onData = (key) => {
      if (key === "\u0003") {
        stdin.setRawMode(false);
        readline.close();
        reject(new Error("Операцію скасовано."));
      } else if (key === "\r" || key === "\n") {
        stdin.setRawMode(false);
        stdin.pause();
        stdin.removeListener("data", onData);
        stdout.write("\n");
        resolve(value);
      } else if (key === "\u007f" || key === "\b") {
        value = value.slice(0, -1);
      } else {
        value += key;
      }
    };
    stdin.on("data", onData);
  });
}

try {
  const username = (await ask("Логін нового суперадміністратора: ")).trim();
  if (!/^[a-zA-Z0-9._-]{3,80}$/.test(username)) {
    throw new Error("Логін має містити 3–80 латинських літер, цифр, крапок, дефісів або підкреслень.");
  }
  const existing = await db.adminUser.findUnique({ where: { username } });
  if (existing) throw new Error("Такий логін уже існує.");

  const password = await askSecret("Пароль (не менше 12 символів): ");
  if (password.length < 12 || password.length > 200) {
    throw new Error("Пароль має містити від 12 до 200 символів.");
  }
  const passwordHash = await hash(password, 12);
  await db.adminUser.create({
    data: { username, passwordHash, role: "SUPER_ADMIN" },
  });
  console.log("Суперадміністратора створено. Збережіть пароль у менеджері паролів.");
} finally {
  readline.close();
  await db.$disconnect();
}
