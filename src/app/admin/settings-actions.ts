"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";

const settingsSchema = z.object({
  schoolName: z.string().trim().min(2).max(180),
  siteTagline: z.string().trim().max(180),
  address: z.string().trim().max(300),
  phone: z.string().trim().max(80),
  email: z.string().trim().email().or(z.literal("")),
  hours: z.string().trim().max(300),
  facebookUrl: z.string().trim().url().refine((value) => new URL(value).protocol === "https:").or(z.literal("")),
  mapsUrl: z.string().trim().url().refine((value) => new URL(value).protocol === "https:").or(z.literal("")),
});

export async function saveSettings(formData: FormData) {
  const session = await requireAdmin();
  const values = settingsSchema.parse({
    schoolName: formData.get("schoolName"),
    siteTagline: formData.get("siteTagline") || "",
    address: formData.get("address") || "",
    phone: formData.get("phone") || "",
    email: formData.get("email") || "",
    hours: formData.get("hours") || "",
    facebookUrl: formData.get("facebookUrl") || "",
    mapsUrl: formData.get("mapsUrl") || "",
  });

  await db.$transaction(
    Object.entries(values).map(([key, value]) =>
      db.siteSetting.upsert({
        where: { key },
        create: { key, value },
        update: { value },
      }),
    ),
  );
  await db.adminLog.create({
    data: { userId: session.userId, username: session.username, action: "UPDATE", entity: "settings" },
  });
  revalidatePath("/");
  revalidatePath("/contact");
}
