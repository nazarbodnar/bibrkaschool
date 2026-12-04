"use server";

import { compare } from "bcryptjs";
import { z } from "zod";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { createSession, clearSession } from "@/lib/auth";
import { db } from "@/lib/db";

const credentialsSchema = z.object({
  username: z.string().trim().min(1).max(80),
  password: z.string().min(1).max(200),
});
type Attempt = { startedAt: number; count: number };
const globalAttempts = globalThis as typeof globalThis & { adminLoginAttempts?: Map<string, Attempt> };
const attempts = globalAttempts.adminLoginAttempts ?? new Map<string, Attempt>();
globalAttempts.adminLoginAttempts = attempts;

export async function loginAction(
  _previous: { error: string },
  formData: FormData,
): Promise<{ error: string }> {
  const parsed = credentialsSchema.safeParse({
    username: formData.get("username"),
    password: formData.get("password"),
  });

  if (!parsed.success) return { error: "Введіть логін і пароль." };

  const requestHeaders = await headers();
  const ip = requestHeaders.get("x-forwarded-for")?.split(",")[0]?.trim()
    || requestHeaders.get("x-real-ip")
    || "unknown";
  const key = `${ip}:${parsed.data.username.toLocaleLowerCase("en")}`;
  const now = Date.now();
  const previous = attempts.get(key);
  if (previous && now - previous.startedAt < 15 * 60 * 1000 && previous.count >= 5) {
    return { error: "Неправильний логін або пароль." };
  }
  if (attempts.size > 2000) {
    for (const [attemptKey, attempt] of attempts) {
      if (now - attempt.startedAt >= 15 * 60 * 1000) attempts.delete(attemptKey);
    }
    while (attempts.size > 5000) attempts.delete(attempts.keys().next().value!);
  }

  const user = await db.adminUser.findUnique({
    where: { username: parsed.data.username },
  });
  if (!user || !(await compare(parsed.data.password, user.passwordHash))) {
    attempts.set(key, previous && now - previous.startedAt < 15 * 60 * 1000
      ? { ...previous, count: previous.count + 1 }
      : { startedAt: now, count: 1 });
    return { error: "Неправильний логін або пароль." };
  }
  attempts.delete(key);

  if (!["SUPER_ADMIN", "ADMIN", "EDITOR"].includes(user.role)) {
    return { error: "Обліковий запис має некоректну роль." };
  }

  await createSession({
    userId: user.id,
    username: user.username,
    role: user.role as "SUPER_ADMIN" | "ADMIN" | "EDITOR",
  });

  await db.adminLog.create({
    data: {
      userId: user.id,
      username: user.username,
      action: "LOGIN",
      entity: "AdminUser",
      entityId: user.id,
    },
  });

  redirect("/admin");
}

export async function logoutAction() {
  await clearSession();
  redirect("/admin/login");
}
