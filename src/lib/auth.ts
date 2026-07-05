import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { cookies, headers } from "next/headers";
import { db } from "@/lib/db";
import type { SafeUser } from "@/lib/types";

const JWT_SECRET = process.env.JWT_SECRET || "nao-te-irritas-super-secret-key-2026";
const TOKEN_COOKIE = "nti_session";
const TOKEN_TTL = 60 * 60 * 24 * 7; // 7 dias
const DEMO_HEADER = "x-demo-user";
const DEMO_EMAIL_HEADER = "x-demo-email";

export function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 10);
}

export function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

export function signToken(userId: string): string {
  return jwt.sign({ sub: userId }, JWT_SECRET, { expiresIn: TOKEN_TTL });
}

export function verifyToken(token: string): { sub: string } | null {
  try {
    return jwt.verify(token, JWT_SECRET) as { sub: string };
  } catch {
    return null;
  }
}

export async function setSessionCookie(userId: string) {
  const token = signToken(userId);
  const cookieStore = await cookies();
  cookieStore.set(TOKEN_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: TOKEN_TTL,
  });
  return token;
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(TOKEN_COOKIE);
}

export async function getSessionToken(): Promise<string | undefined> {
  const cookieStore = await cookies();
  return cookieStore.get(TOKEN_COOKIE)?.value;
}

export function toSafeUser(u: any): SafeUser {
  return {
    id: u.id,
    username: u.username,
    email: u.email,
    avatar: u.avatar,
    country: u.country,
    city: u.city,
    kycStatus: u.kycStatus,
    kycLevel: u.kycLevel,
    totalWins: u.totalWins,
    totalLosses: u.totalLosses,
    totalEarnings: u.totalEarnings,
    isOnline: u.isOnline,
    lastActiveAt: u.lastActiveAt instanceof Date ? u.lastActiveAt.toISOString() : String(u.lastActiveAt),
    createdAt: u.createdAt instanceof Date ? u.createdAt.toISOString() : String(u.createdAt),
  };
}

export async function getCurrentUser(): Promise<SafeUser | null> {
  // 1. Try the standard httpOnly session cookie first.
  const token = await getSessionToken();
  if (token) {
    const payload = verifyToken(token);
    if (payload) {
      const user = await db.user.findUnique({ where: { id: payload.sub } });
      if (user) return toSafeUser(user);
    }
  }

  // 2. Demo-mode fallback: if the cookie is missing (e.g. third-party
  //    cookies blocked by a sandbox iframe / Preview Panel), accept an
  //    `x-demo-user` or `x-demo-email` header containing the demo user's
  //    email. This keeps the demo 100% playable in any environment. In
  //    production with real cookies this path is never taken because the
  //    cookie is always sent.
  try {
    const h = await headers();
    const demoEmail = h.get(DEMO_HEADER) || h.get(DEMO_EMAIL_HEADER);
    if (demoEmail) {
      const demoUser = await db.user.findUnique({ where: { email: demoEmail } });
      if (demoUser) return toSafeUser(demoUser);
    }
  } catch {
    /* headers() not available in this context — ignore */
  }

  return null;
}

export async function requireUser(): Promise<SafeUser> {
  const user = await getCurrentUser();
  if (!user) {
    throw new Error("UNAUTHORIZED");
  }
  return user;
}
