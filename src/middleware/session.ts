import type { Context, Next } from "@oak/oak";
import { config } from "../config.ts";
import { hmacSign, hmacVerify, randomToken } from "../lib/crypto.ts";
import * as Sessions from "../models/session.ts";
import * as Users from "../models/user.ts";

export interface AppState {
  user: Users.User | null;
  session: Sessions.Session | null;
  csrfToken: string;
  flash?: { kind: "success" | "error" | "info"; text: string };
  _formBody?: URLSearchParams;
  _jsonBody?: unknown;
}

const SID_COOKIE = "sid";
const CSRF_COOKIE = "csrf";
const FLASH_COOKIE = "flash";

async function readSignedCookie(value: string | undefined): Promise<string | null> {
  if (!value) return null;
  const dot = value.lastIndexOf(".");
  if (dot < 0) return null;
  const data = value.slice(0, dot);
  const sig = value.slice(dot + 1);
  return (await hmacVerify(config.sessionSecret, data, sig)) ? data : null;
}

async function writeSignedCookie(value: string): Promise<string> {
  const sig = await hmacSign(config.sessionSecret, value);
  return `${value}.${sig}`;
}

function cookieOptions(maxAge?: number, httpOnly = true) {
  return {
    httpOnly,
    sameSite: "lax" as const,
    secure: config.isProduction,
    path: "/",
    ...(maxAge ? { maxAge } : {}),
  };
}

export async function sessionMiddleware(ctx: Context<AppState>, next: Next) {
  ctx.state.user = null;
  ctx.state.session = null;

  const sidRaw = await ctx.cookies.get(SID_COOKIE);
  const sid = await readSignedCookie(sidRaw);
  if (sid) {
    const session = Sessions.findById(sid);
    if (session) {
      const user = Users.findById(session.user_id);
      if (user) {
        ctx.state.user = user;
        ctx.state.session = session;
      }
    } else {
      await ctx.cookies.delete(SID_COOKIE, { path: "/" });
    }
  }

  const csrfRaw = await ctx.cookies.get(CSRF_COOKIE);
  let csrf = await readSignedCookie(csrfRaw);
  if (!csrf) csrf = randomToken(24);
  if (ctx.request.method === "GET" || ctx.request.method === "HEAD") {
    await ctx.cookies.set(CSRF_COOKIE, await writeSignedCookie(csrf), cookieOptions(60 * 60 * 24 * 7, false));
  }
  ctx.state.csrfToken = csrf;

  const flashRaw = await ctx.cookies.get(FLASH_COOKIE);
  if (flashRaw) {
    try {
      ctx.state.flash = JSON.parse(decodeURIComponent(flashRaw));
    } catch {
      // ignore
    }
    await ctx.cookies.delete(FLASH_COOKIE, { path: "/" });
  }

  await next();
}

export async function loginUser(ctx: Context<AppState>, userId: number) {
  const session = Sessions.create(userId);
  const signed = await writeSignedCookie(session.id);
  await ctx.cookies.set(SID_COOKIE, signed, cookieOptions(60 * 60 * 24 * 7));
  const csrf = randomToken(24);
  await ctx.cookies.set(CSRF_COOKIE, await writeSignedCookie(csrf), cookieOptions(60 * 60 * 24 * 7));
}

export async function logoutUser(ctx: Context<AppState>) {
  if (ctx.state.session) Sessions.destroy(ctx.state.session.id);
  await ctx.cookies.delete(SID_COOKIE, { path: "/" });
}

export async function setFlash(ctx: Context<AppState>, kind: "success" | "error" | "info", text: string) {
  await ctx.cookies.set(
    FLASH_COOKIE,
    encodeURIComponent(JSON.stringify({ kind, text })),
    { ...cookieOptions(60), httpOnly: true },
  );
}
