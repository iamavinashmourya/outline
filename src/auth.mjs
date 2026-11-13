import { accountFromToken, createDemoSession, deleteSession } from "./db.mjs";
import { config } from "./config.mjs";

export const SESSION_COOKIE = "courseit_session";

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
