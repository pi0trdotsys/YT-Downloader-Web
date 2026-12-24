import { isRateLimited, recordFailedAttempt, clearAttempts } from "./rate-limit.server";
import {
  clearSessionCookieHeader,
  createSessionCookieHeader,
  getSessionUser,
} from "./session.server";
import { changeOwnPassword, getPublicUsers, verifyCredentials } from "./users.store.server";
import { errorMessage, errorStatus } from "./http-error";
import { changeOwnPasswordInputSchema, loginInputSchema } from "./types.shared";
import { validate } from "./validation.server";
import { requestLanguage, translate } from "../i18n/language";

/**
 * `/api/auth/*` — logowanie/wylogowanie/stan sesji. Wzorowane na
 * `src/lib/downloader/gateway.server.ts`: czysta funkcja `Request → Response
 * | null`, wołana identycznie z `src/server.ts` (produkcja) i
 * `plugins/downloader-gateway-dev.ts` (dev), żeby zachowanie było spójne
 * w obu trybach.
 */

const PREFIX = "/api/auth/";

function json(data: unknown, status = 200, extraHeaders?: HeadersInit): Response {
  const headers = new Headers({ "content-type": "application/json; charset=utf-8" });
  if (extraHeaders) new Headers(extraHeaders).forEach((v, k) => headers.set(k, v));
  return new Response(JSON.stringify(data), { status, headers });
}

async function handleSession(request: Request): Promise<Response> {
  const user = await getSessionUser(request);
  return json({ authenticated: user !== null, user, users: await getPublicUsers() });
}

async function handleLogin(request: Request): Promise<Response> {
  const { lang } = requestLanguage(request);
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: translate(lang, "error.badRequest") }, 400);
  }

  const parsed = loginInputSchema.safeParse(body);
  if (!parsed.success) {
    return json({ error: translate(lang, "error.badRequest") }, 400);
  }
  const { userId, password } = parsed.data;

  if (isRateLimited(userId)) {
    return json({ error: translate(lang, "error.tooManyAttempts") }, 429);
  }

  const ok = await verifyCredentials(userId, password);
  if (!ok) {
    recordFailedAttempt(userId);
    return json({ error: translate(lang, "error.wrongLogin") }, 401);
  }

  clearAttempts(userId);
  const users = await getPublicUsers();
  const user = users.find((u) => u.id === userId) ?? null;
  return json({ ok: true, user }, 200, { "set-cookie": createSessionCookieHeader(userId) });
}

function handleLogout(): Response {
  return json({ ok: true }, 200, { "set-cookie": clearSessionCookieHeader() });
}

/** Samoobsługowa zmiana własnego hasła (dowolne konto, nie tylko admin). */
async function handlePasswordChange(request: Request): Promise<Response> {
  const { lang } = requestLanguage(request);
  const user = await getSessionUser(request);
  if (!user) return json({ error: "UNAUTHORIZED" }, 401);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: translate(lang, "error.badRequest") }, 400);
  }
  const parsed = validate(changeOwnPasswordInputSchema, body, "error.badRequest", lang);
  if (parsed.error !== undefined) return json({ error: parsed.error }, 400);

  try {
    await changeOwnPassword(user.id, parsed.data.currentPassword, parsed.data.newPassword);
    return json({ ok: true });
  } catch (error) {
    return json(
      { error: errorMessage(error, "home.passwordChangeFailed", lang) },
      errorStatus(error),
    );
  }
}

export async function handleAuthApi(request: Request): Promise<Response | null> {
  const { pathname } = new URL(request.url);
  if (!pathname.startsWith(PREFIX)) return null;

  if (pathname === "/api/auth/session" && request.method === "GET") {
    return handleSession(request);
  }
  if (pathname === "/api/auth/login" && request.method === "POST") {
    return handleLogin(request);
  }
  if (pathname === "/api/auth/logout" && request.method === "POST") {
    return handleLogout();
  }
  if (pathname === "/api/auth/password" && request.method === "PUT") {
    return handlePasswordChange(request);
  }
  return json({ error: "Not found" }, 404);
}
