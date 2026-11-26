import { randomBytes, timingSafeEqual } from "node:crypto";
import { accountFromToken, createDemoSession, deleteSession } from "./db.mjs";
import { config } from "./config.mjs";

export const SESSION_COOKIE = "courseit_session";
export const CSRF_COOKIE = "courseit_csrf";

export function readCookies(header = "") {
  const cookies = {};
  for (const part of header.split(";")) {
    const index = part.indexOf("=");
    if (index < 0) continue;
    const key = part.slice(0, index).trim();
    const value = part.slice(index + 1).trim();
    try { cookies[key] = decodeURIComponent(value); } catch { cookies[key] = ""; }
  }
  return cookies;
}

export function sessionForRequest(request) {
  const token = readCookies(request.headers.cookie)[SESSION_COOKIE];
  return { token: token || null, user: accountFromToken(token) };
}

export function startDemoSession() {
  return createDemoSession();
}

export function endSession(token) {
  deleteSession(token);
}

export function sessionCookie(token, secure = config.secureCookies) {
  const age = config.sessionDays * 24 * 60 * 60;
  return SESSION_COOKIE + "=" + encodeURIComponent(token) + "; Path=/; HttpOnly; SameSite=Lax; Max-Age=" + age + (secure ? "; Secure" : "");
}

export function clearedSessionCookie(secure = config.secureCookies) {
  return SESSION_COOKIE + "=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0" + (secure ? "; Secure" : "");
}

export function generateCsrfToken() {
  return randomBytes(32).toString("base64url");
}

export function csrfCookie(token, secure = config.secureCookies) {
  const age = config.sessionDays * 24 * 60 * 60;
  return CSRF_COOKIE + "=" + encodeURIComponent(token) + "; Path=/; SameSite=Lax; Max-Age=" + age + (secure ? "; Secure" : "");
}

export function validateCsrfToken(request, body = null) {
  const cookies = readCookies(request.headers.cookie || "");
  const expectedToken = cookies[CSRF_COOKIE];
  if (!expectedToken || typeof expectedToken !== "string") return false;

  const headerToken = request.headers["x-csrf-token"];
  const bodyToken = body && typeof body === "object" ? body._csrf : null;
  const clientToken = headerToken || bodyToken;
  if (!clientToken || typeof clientToken !== "string") return false;

  const bufClient = Buffer.from(clientToken);
  const bufExpected = Buffer.from(expectedToken);
  if (bufClient.length !== bufExpected.length) return false;
  return timingSafeEqual(bufClient, bufExpected);
}
