import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import type { SafeUser } from "@/lib/types";

const JWT_SECRET = process.env.JWT_SECRET || "nao-te-irritas-super-secret-key-2026";
const TOKEN_COOKIE = "nti_session";
const TOKEN_TTL = 60 * 60 * 24 * 7; // 7 dias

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
  const token = await getSessionToken();
  if (!token) return null;
  const payload = verifyToken(token);
  if (!payload) return null;
  const user = await db.user.findUnique({ where: { id: payload.sub } });
  if (!user) return null;
  return toSafeUser(user);
}

export async function requireUser(): Promise<SafeUser> {
  const user = await getCurrentUser();
  if (!user) {
    throw new Error("UNAUTHORIZED");
  }
  return user;
}
