import { z } from "zod";

const blockBase = {
  id: z.string().min(1).max(80),
  enabled: z.boolean(),
};

export function isSafePageLink(value: string) {
  if (value.startsWith("/") && !value.startsWith("//") && !value.includes("\\") && !value.includes("..")) {
    return true;
  }
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

export const pageBlockSchema = z.discriminatedUnion("type", [
  z.object({
    ...blockBase,
    type: z.literal("heading"),
    text: z.string().max(180),
  }),
  z.object({
    ...blockBase,
    type: z.literal("article"),
    title: z.string().max(180),
    text: z.string().max(12000),
  }),
  z.object({
    ...blockBase,
    type: z.literal("image"),
    imageUrl: z.string().max(500),
    alt: z.string().max(180),
    caption: z.string().max(180),
  }),
  z.object({
    ...blockBase,
    type: z.literal("split"),
    title: z.string().max(180),
    text: z.string().max(12000),
    imageUrl: z.string().max(500),
    alt: z.string().max(180),
    imageSide: z.enum(["left", "right"]),
  }),
  z.object({
    ...blockBase,
    type: z.literal("quote"),
    text: z.string().max(1000),
    attribution: z.string().max(180),
  }),
  z.object({
    ...blockBase,
    type: z.literal("link"),
    label: z.string().max(180),
    url: z.string().max(500),
  }),
]);

export const pageBlocksSchema = z.array(pageBlockSchema).max(30);
export type PageBlock = z.infer<typeof pageBlockSchema>;
