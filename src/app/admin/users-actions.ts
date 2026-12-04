"use server";

import { hash } from "bcryptjs";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireSuperAdmin } from "@/lib/auth";
import { db } from "@/lib/db";

const userInput = z.object({
  username: z.string().trim().regex(/^[a-zA-Z0-9._-]{3,80}$/),
  role: z.enum(["ADMIN", "EDITOR", "SUPER_ADMIN"]),
});

export async function createAdminUser(formData: FormData) {
  const session = await requireSuperAdmin();
  const values = userInput.parse({
    username: formData.get("username"),
    role: formData.get("role"),
  });
  const password = z.string().min(12).max(200).parse(formData.get("password"));
  const user = await db.adminUser.create({
    data: { ...values, passwordHash: await hash(password, 12) },
  });
  await db.adminLog.create({
    data: {
      userId: session.userId,
      username: session.username,
      action: "CREATE",
      entity: "AdminUser",
      entityId: user.id,
    },
  });
  revalidatePath("/admin/users");
  redirect("/admin/users?created=1");
}

export async function updateAdminUser(formData: FormData) {
  const session = await requireSuperAdmin();
  const id = z.string().cuid().parse(formData.get("id"));
  const role = z.enum(["ADMIN", "EDITOR", "SUPER_ADMIN"]).parse(formData.get("role"));
  const password = z.string().max(200).parse(formData.get("password") || "");
  if (password && password.length < 12) throw new Error("Пароль має містити щонайменше 12 символів.");

  const user = await db.adminUser.findUnique({ where: { id } });
  if (!user) throw new Error("Обліковий запис не знайдено.");
  if (user.role === "SUPER_ADMIN" && role !== "SUPER_ADMIN") {
    const remaining = await db.adminUser.count({ where: { role: "SUPER_ADMIN" } });
    if (remaining <= 1) throw new Error("Не можна прибрати роль останнього суперадміністратора.");
  }

  await db.adminUser.update({
    where: { id },
    data: { role, ...(password ? { passwordHash: await hash(password, 12) } : {}) },
  });
  await db.adminLog.create({
    data: {
      userId: session.userId,
      username: session.username,
      action: "UPDATE",
      entity: "AdminUser",
      entityId: user.id,
    },
  });
  revalidatePath("/admin/users");
  redirect("/admin/users?updated=1");
}

export async function deleteAdminUser(formData: FormData) {
  const session = await requireSuperAdmin();
  const id = z.string().cuid().parse(formData.get("id"));
  if (id === session.userId) throw new Error("Не можна видалити власний обліковий запис.");

  const user = await db.adminUser.findUnique({ where: { id } });
  if (!user) throw new Error("Обліковий запис не знайдено.");
  if (user.role === "SUPER_ADMIN") {
    const remaining = await db.adminUser.count({ where: { role: "SUPER_ADMIN" } });
    if (remaining <= 1) throw new Error("Не можна видалити останнього суперадміністратора.");
  }

  await db.adminUser.delete({ where: { id } });
  await db.adminLog.create({
    data: {
      userId: session.userId,
      username: session.username,
      action: "DELETE",
      entity: "AdminUser",
      entityId: user.id,
    },
  });
  revalidatePath("/admin/users");
  redirect("/admin/users?deleted=1");
}
