import { cookies } from "next/headers";
import { prisma } from "./db";
import { hashSessionToken, generateSessionToken } from "./session";
import { verifyPassword } from "./password";

export const SESSION_COOKIE = "pf_session";
export const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

export type Role = "MASTER" | "TEACHER" | "STUDENT";

export type SafeUser = {
  id: string;
  email: string;
  fullName: string;
  role: Role;
  instituteId: string | null;
  mustResetPw: boolean;
};

type LoginMeta = { userAgent?: string; ip?: string };

type LoginResult =
  | { ok: true; user: SafeUser; token: string }
  | { ok: false; error: string };

const INVALID_CREDENTIALS = "Invalid email or password";

/**
 * Authenticate email + password and create a fresh server-side session row.
 *
 * Single-session binding is applied to STUDENT only: any existing session for
 * that user is deleted atomically inside the same transaction, so logging in
 * on a second device instantly invalidates the first. TEACHER / MASTER keep
 * multiple concurrent sessions (a future "active sessions" screen will let
 * them revoke individually).
 */
export async function loginWithPassword(
  email: string,
  password: string,
  meta: LoginMeta = {}
): Promise<LoginResult> {
  const user = await prisma.user.findUnique({
    where: { email: email.toLowerCase() },
  });

  // Uniform failure message for every auth failure mode — never leak whether
  // the email exists, the account is disabled, or the password is wrong.
  if (!user || !user.isActive) {
    return { ok: false, error: INVALID_CREDENTIALS };
  }

  const passwordOk = await verifyPassword(password, user.passwordHash);
  if (!passwordOk) {
    return { ok: false, error: INVALID_CREDENTIALS };
  }

  const rawToken = generateSessionToken();
  const tokenHash = hashSessionToken(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

  await prisma.$transaction(async (tx) => {
    if (user.role === "STUDENT") {
      // Bind candidate to a single active session.
      await tx.session.deleteMany({ where: { userId: user.id } });
    } else {
      // Opportunistic cleanup: drop this user's expired sessions only.
      await tx.session.deleteMany({
        where: { userId: user.id, expiresAt: { lt: new Date() } },
      });
    }

    await tx.session.create({
      data: {
        userId: user.id,
        tokenHash,
        userAgent: meta.userAgent ?? null,
        ip: meta.ip ?? null,
        expiresAt,
      },
    });
  });

  return {
    ok: true,
    token: rawToken,
    user: {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      instituteId: user.instituteId,
      mustResetPw: user.mustResetPw,
    },
  };
}

/**
 * Look up the current user from a raw session token. Always reads from DB —
 * role / instituteId / isActive are trusted from the row, never from the
 * cookie payload (which is just an opaque string anyway).
 */
export async function getCurrentUserFromToken(
  token: string | undefined
): Promise<SafeUser | null> {
  if (!token) return null;

  const tokenHash = hashSessionToken(token);
  const session = await prisma.session.findUnique({
    where: { tokenHash },
    include: { user: true },
  });

  if (!session) return null;
  if (!session.user.isActive) return null;
  if (session.expiresAt.getTime() < Date.now()) {
    // Expired — clean it up and reject.
    await prisma.session
      .delete({ where: { id: session.id } })
      .catch(() => {});
    return null;
  }

  // Best-effort touch; failure must not block auth.
  void prisma.session
    .update({
      where: { id: session.id },
      data: { lastSeenAt: new Date() },
    })
    .catch(() => {});

  return {
    id: session.user.id,
    email: session.user.email,
    fullName: session.user.fullName,
    role: session.user.role,
    instituteId: session.user.instituteId,
    mustResetPw: session.user.mustResetPw,
  };
}

export async function getCurrentUser(): Promise<SafeUser | null> {
  const token = cookies().get(SESSION_COOKIE)?.value;
  return getCurrentUserFromToken(token);
}

export async function logout(): Promise<void> {
  const token = cookies().get(SESSION_COOKIE)?.value;
  if (!token) return;

  const tokenHash = hashSessionToken(token);
  // Delete only this session row — other devices stay signed in.
  // (STUDENT never has other rows; TEACHER / MASTER keep theirs.)
  await prisma.session.deleteMany({ where: { tokenHash } });
}
