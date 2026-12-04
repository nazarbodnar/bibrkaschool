"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";

export async function markMessageRead(formData: FormData) {
  const session = await requireAdmin();
  const id = z.string().cuid().parse(formData.get("id"));
  await db.contactMessage.update({ where: { id }, data: { isRead: true } });
  await db.adminLog.create({
    data: { userId: session.userId, username: session.username, action: "READ", entity: "ContactMessage", entityId: id },
  });
  revalidatePath("/admin/messages");
  redirect("/admin/messages");
}

export async function deleteMessage(formData: FormData) {
  const session = await requireAdmin();
  const id = z.string().cuid().parse(formData.get("id"));
  await db.contactMessage.delete({ where: { id } });
  await db.adminLog.create({
    data: { userId: session.userId, username: session.username, action: "DELETE", entity: "ContactMessage", entityId: id },
  });
  revalidatePath("/admin/messages");
  redirect("/admin/messages?deleted=1");
}
