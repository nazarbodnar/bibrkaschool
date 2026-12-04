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
  const username = (await ask("Логін облікового запису: ")).trim();
  const user = await db.adminUser.findUnique({ where: { username } });
  if (!user) throw new Error("Обліковий запис не знайдено.");
  const password = await askSecret("Новий пароль (не менше 12 символів): ");
  if (password.length < 12 || password.length > 200) {
    throw new Error("Пароль має містити від 12 до 200 символів.");
  }
  await db.adminUser.update({
    where: { id: user.id },
    data: { passwordHash: await hash(password, 12) },
  });
  console.log("Пароль оновлено.");
} finally {
  readline.close();
  await db.$disconnect();
}
