import { createHash, randomBytes } from "node:crypto";
import { config } from "./config.mjs";
import { findOrCreateOAuthAccount, saveOAuthTransaction, consumeOAuthTransaction } from "./db.mjs";

const sha256 = value => createHash("sha256").update(value).digest("hex");
const codeChallenge = value => createHash("sha256").update(value).digest("base64url");

export function safeReturnTo(value) {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return "/dashboard";
  try {
    const parsed = new URL(value, config.appBaseUrl);
    return parsed.origin === new URL(config.appBaseUrl).origin ? parsed.pathname + parsed.search + parsed.hash : "/dashboard";
  } catch { return "/dashboard"; }
}

function oauthSettings(provider) {
  const settings = config.oauth[provider];
  if (!settings?.clientId || !settings?.clientSecret) {
    const error = new Error(provider + " sign-in is not configured on this server.");
    error.status = 503;
    throw error;
  }
  return settings;
}

function callbackUrl(provider) {
  return config.appBaseUrl + "/auth/" + provider + "/callback";
}

export function startOAuth(provider, requestedReturnTo) {
  const credentials = oauthSettings(provider);
  const state = randomBytes(32).toString("base64url");
  const verifier = randomBytes(48).toString("base64url");
  saveOAuthTransaction({ stateHash: sha256(state), provider, codeVerifier: verifier, returnTo: safeReturnTo(requestedReturnTo) });
  const redirect = callbackUrl(provider);
  let authorize;
  if (provider === "google") {
    authorize = new URL("https://accounts.google.com/o/oauth2/v2/auth");
    authorize.search = new URLSearchParams({ client_id: credentials.clientId, redirect_uri: redirect,
      response_type: "code", scope: "openid email profile", state, prompt: "select_account",
      code_challenge: codeChallenge(verifier), code_challenge_method: "S256" }).toString();
  } else if (provider === "github") {
    authorize = new URL("https://github.com/login/oauth/authorize");
    authorize.search = new URLSearchParams({ client_id: credentials.clientId, redirect_uri: redirect,
      scope: "read:user user:email", state }).toString();
  } else if (provider === "x") {
    authorize = new URL("https://x.com/i/oauth2/authorize");
    authorize.search = new URLSearchParams({ client_id: credentials.clientId, redirect_uri: redirect,
      response_type: "code", scope: "users.read users.email offline.access", state,
      code_challenge: codeChallenge(verifier), code_challenge_method: "S256" }).toString();
  } else {
    const error = new Error("Unsupported sign-in provider.");
    error.status = 404;
    throw error;
  }
  return authorize.toString();
}

async function providerFetch(url, options = {}) {
  const response = await fetch(url, { ...options, signal: AbortSignal.timeout(config.requestTimeoutMs) });
  const text = await response.text();
  let data;
  try { data = text ? JSON.parse(text) : {}; } catch { data = { error_description: text.slice(0, 500) }; }
  if (!response.ok) {
    const error = new Error(data.error_description || data.message || "The identity provider rejected sign-in.");
    error.status = 502;
    throw error;
  }
  return data;
}

async function exchangeCode(provider, code, verifier) {
  const credentials = oauthSettings(provider);
  const form = new URLSearchParams({ grant_type: "authorization_code", code,
    redirect_uri: callbackUrl(provider), client_id: credentials.clientId });
  const headers = { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" };
  if (provider === "google") {
    form.set("client_secret", credentials.clientSecret);
    form.set("code_verifier", verifier);
  }
  if (provider === "github") form.set("client_secret", credentials.clientSecret);
  if (provider === "x") {
    form.set("code_verifier", verifier);
    headers.Authorization = "Basic " + Buffer.from(credentials.clientId + ":" + credentials.clientSecret).toString("base64");
  }
  const endpoint = provider === "google" ? "https://oauth2.googleapis.com/token"
    : provider === "github" ? "https://github.com/login/oauth/access_token"
      : "https://api.x.com/2/oauth2/token";
  return providerFetch(endpoint, { method: "POST", headers, body: form.toString() });
}

async function loadIdentity(provider, accessToken) {
  const headers = { Authorization: "Bearer " + accessToken, Accept: "application/json" };
  if (provider === "google") {
    const user = await providerFetch("https://openidconnect.googleapis.com/v1/userinfo", { headers });
    return { providerUserId: user.sub, displayName: user.name || user.email || "Learner", email: user.email || "",
      emailVerified: user.email_verified === true || user.email_verified === "true", avatarUrl: user.picture || null };
  }
  if (provider === "github") {
    const user = await providerFetch("https://api.github.com/user", { headers: { ...headers,
      "X-GitHub-Api-Version": "2022-11-28", "User-Agent": "Outline" } });
    const emailRows = await providerFetch("https://api.github.com/user/emails", { headers: { ...headers,
      "X-GitHub-Api-Version": "2022-11-28", "User-Agent": "Outline" } });
    const primary = Array.isArray(emailRows) ? emailRows.find(item => item.primary && item.verified) : null;
    const email = primary?.email || "";
    return { providerUserId: String(user.id), displayName: user.name || user.login || "Learner", email,
      emailVerified: Boolean(primary?.verified), avatarUrl: user.avatar_url || null };
  }
  const response = await providerFetch("https://api.x.com/2/users/me?user.fields=profile_image_url", { headers });
  const user = response.data || {};
  return { providerUserId: user.id, displayName: user.name || user.username || "Learner", email: user.email || "",
    emailVerified: false, avatarUrl: user.profile_image_url || null };
}

export async function finishOAuth(provider, { code, state, providerError }) {
  if (providerError) {
    const error = new Error("Sign-in was cancelled or denied by the provider.");
    error.status = 401;
    throw error;
  }
  if (!code || !state) {
    const error = new Error("The identity provider did not return an authorization code and state.");
    error.status = 400;
    throw error;
  }
  const transaction = consumeOAuthTransaction(sha256(state), provider);
  if (!transaction) {
    const error = new Error("The sign-in request expired or its security state did not match. Please try again.");
    error.status = 400;
    throw error;
  }
  const tokens = await exchangeCode(provider, code, transaction.codeVerifier);
  if (!tokens.access_token) throw new Error("The identity provider returned no access token.");
  const identity = await loadIdentity(provider, tokens.access_token);
  if (!identity.providerUserId) throw new Error("The identity provider returned no stable user ID.");
  return { ...findOrCreateOAuthAccount({ provider, ...identity }), returnTo: transaction.returnTo };
}
