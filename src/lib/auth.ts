import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { prisma } from "./prisma";
import { ApiError } from "./http";
import type { Role } from "./constants";

const COOKIE = "crm_session";
const secret = new TextEncoder().encode(
  process.env.AUTH_SECRET || "rahbar-crm-dev-secret-change-me-in-production",
);

export type SessionUser = {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  role: Role;
  color: string;
};

export async function createSession(user: { id: string; role: string; name: string }) {
  const days = Number(process.env.SESSION_DAYS || 7);
  const token = await new SignJWT({ role: user.role, name: user.name })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime(`${days}d`)
    .sign(secret);

  const store = await cookies();
  store.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: days * 24 * 60 * 60,
  });
}

export async function destroySession() {
  const store = await cookies();
  store.delete(COOKIE);
}

export async function getSession(): Promise<SessionUser | null> {
  try {
    const store = await cookies();
    const token = store.get(COOKIE)?.value;
    if (!token) return null;
    const { payload } = await jwtVerify(token, secret);
    if (!payload.sub) return null;

    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, name: true, phone: true, email: true, role: true, color: true, active: true },
    });
    if (!user || !user.active) return null;
    return {
      id: user.id,
      name: user.name,
      phone: user.phone,
      email: user.email,
      role: user.role as Role,
      color: user.color,
    };
  } catch {
    return null;
  }
}

export async function requireUser(): Promise<SessionUser> {
  const user = await getSession();
  if (!user) throw new ApiError(401, "برای ادامه باید وارد حساب خود شوید");
  return user;
}

export async function requireRole(...roles: string[]): Promise<SessionUser> {
  const user = await requireUser();
  if (!roles.includes(user.role)) throw new ApiError(403, "شما به این بخش دسترسی ندارید");
  return user;
}

export function isManager(role: string): boolean {
  return role === "ADMIN" || role === "SALES_MANAGER";
}
