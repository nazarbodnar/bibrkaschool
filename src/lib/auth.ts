import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";

export const SESSION_COOKIE = "bibrka_admin";
const SESSION_TTL_SECONDS = 60 * 60 * 8;

export type AdminRole = "SUPER_ADMIN" | "ADMIN" | "EDITOR";

export type AdminSession = {
  userId: string;
  username: string;
  role: AdminRole;
};

function getSecret() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("SESSION_SECRET must contain at least 32 characters.");
  }
  return new TextEncoder().encode(secret);
}

export async function createSession(session: AdminSession) {
  const token = await new SignJWT(session)
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(session.userId)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_TTL_SECONDS}s`)
    .sign(getSecret());

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function clearSession() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}

export async function getSession(): Promise<AdminSession | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;

  let payload;
  try {
    ({ payload } = await jwtVerify(token, getSecret()));
  } catch {
    return null;
  }

  if (
    typeof payload.sub !== "string" ||
    typeof payload.username !== "string" ||
    typeof payload.iat !== "number" ||
    !["SUPER_ADMIN", "ADMIN", "EDITOR"].includes(String(payload.role))
  ) return null;

  const user = await db.adminUser.findUnique({
    where: { id: payload.sub },
    select: { id: true, username: true, role: true, updatedAt: true },
  });
  if (
    !user ||
    user.username !== payload.username ||
    user.role !== payload.role ||
    user.updatedAt.getTime() > payload.iat * 1000
  ) return null;

  return {
    userId: user.id,
    username: user.username,
    role: user.role as AdminRole,
  };
}

export async function requireSession() {
  const session = await getSession();
  if (!session) redirect("/admin/login");
  return session;
}

export async function requireAdmin() {
  const session = await requireSession();
  if (session.role === "EDITOR") redirect("/admin");
  return session;
}

export async function requireSuperAdmin() {
  const session = await requireSession();
  if (session.role !== "SUPER_ADMIN") redirect("/admin");
  return session;
}
