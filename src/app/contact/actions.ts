"use server";

import { z } from "zod";
import { headers } from "next/headers";
import { db } from "@/lib/db";

type RateState = { startedAt: number; count: number };
const rateLimit = globalThis as typeof globalThis & { contactRateLimit?: Map<string, RateState> };
const contactRateLimit = rateLimit.contactRateLimit ?? new Map<string, RateState>();
rateLimit.contactRateLimit = contactRateLimit;

const messageSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(254),
  message: z.string().trim().min(10).max(3000),
});

export async function sendContactMessage(
  _previous: { status: "idle" | "success" | "error"; message: string },
  formData: FormData,
): Promise<{ status: "idle" | "success" | "error"; message: string }> {
  if (formData.get("website")) return { status: "success", message: "Дякуємо за повідомлення." };

  const requestHeaders = await headers();
  const forwardedFor = requestHeaders.get("x-forwarded-for")?.split(",")[0]?.trim();
  const clientIp = forwardedFor || requestHeaders.get("x-real-ip") || "unknown";
  const now = Date.now();
  const previous = contactRateLimit.get(clientIp);
  if (previous && now - previous.startedAt < 15 * 60 * 1000 && previous.count >= 5) {
    return { status: "error", message: "Забагато повідомлень. Спробуйте пізніше." };
  }
  if (contactRateLimit.size > 2000) {
    for (const [key, state] of contactRateLimit) {
      if (now - state.startedAt >= 15 * 60 * 1000) contactRateLimit.delete(key);
    }
    while (contactRateLimit.size > 5000) contactRateLimit.delete(contactRateLimit.keys().next().value!);
  }
  if (!previous || now - previous.startedAt >= 15 * 60 * 1000) {
    contactRateLimit.set(clientIp, { startedAt: now, count: 1 });
  } else {
    contactRateLimit.set(clientIp, { ...previous, count: previous.count + 1 });
  }

  const parsed = messageSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    message: formData.get("message"),
  });
  if (!parsed.success) {
    return { status: "error", message: "Перевірте ім’я, електронну пошту й текст повідомлення." };
  }

  await db.contactMessage.create({ data: parsed.data });
  return { status: "success", message: "Дякуємо! Повідомлення надіслано адміністрації." };
}
