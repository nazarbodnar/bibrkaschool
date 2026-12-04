import "dotenv/config";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();
const backupDirectory = path.resolve("backups");
const filename = `bibrka-${new Date().toISOString().replace(/[:.]/g, "-")}.sqlite`;
const destination = path.join(backupDirectory, filename);

try {
  await mkdir(backupDirectory, { recursive: true });
  await db.$executeRawUnsafe(`VACUUM INTO '${destination.replace(/'/g, "''")}'`);
  console.log(`Резервну копію створено: ${destination}`);
} finally {
  await db.$disconnect();
}
