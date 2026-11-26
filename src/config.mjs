import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function parseEnvLine(line) {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith("#")) return null;
  const match = trimmed.match(/^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
  if (!match) return null;
  let value = match[2].trim();
  if ((value.startsWith("\"") && value.endsWith("\"")) || (value.startsWith("'") && value.endsWith("'"))) {
    value = value.slice(1, -1);
    if (match[2].startsWith('"')) value = value.replace(/\\n/g, "\n").replace(/\\r/g, "\r").replace(/\\\"/g, '"');
  } else {
    value = value.replace(/\s+#.*$/, "").trim();
  }
  return [match[1], value];
}

export function loadEnvFile(filePath = path.join(projectRoot, ".env")) {
  if (!fs.existsSync(filePath)) return;
  for (const line of fs.readFileSync(filePath, "utf8").split(/\r?\n/)) {
    const entry = parseEnvLine(line);
    if (entry && (process.env[entry[0]] === undefined || process.env[entry[0]] === "")) {
      process.env[entry[0]] = entry[1];
    }
  }
}

loadEnvFile();

const value = (name, fallback = "") => process.env[name]?.trim() || fallback;
const boolean = (name, fallback = false) => {
  const configured = process.env[name];
  return configured === undefined ? fallback : ["1", "true", "yes", "on"].includes(configured.trim().toLowerCase());
};
const int = (name, fallback, minimum, maximum) => {
  const parsed = Number.parseInt(value(name, String(fallback)), 10);
  return Number.isFinite(parsed) ? Math.min(maximum, Math.max(minimum, parsed)) : fallback;
};
export function readConfig() {
  const production = value("NODE_ENV", "development") === "production";
  const defaultBase = "http://127.0.0.1:" + value("PORT", "4174");
  const appBaseUrl = value("APP_BASE_URL", defaultBase).replace(/\/$/, "");
  return Object.freeze({
    production,
    appBaseUrl,
    port: int("PORT", 4174, 1, 65535),
    host: value("HOST", production ? "0.0.0.0" : "127.0.0.1"),
    dbPath: value("DATABASE_PATH", path.join(projectRoot, "data", "courseit.sqlite")),
    sessionDays: int("SESSION_DAYS", 30, 1, 90),
    sessionSecret: value("SESSION_SECRET", production ? "" : "local-development-only-session-secret"),
    secureCookies: boolean("SECURE_COOKIES", production),
    allowDemoAuth: boolean("ALLOW_DEMO_AUTH", !production),
    trustProxy: boolean("TRUST_PROXY", false),
    maxBodyBytes: int("MAX_BODY_BYTES", 1_048_576, 1024, 10_485_760),
    requestTimeoutMs: int("PROVIDER_TIMEOUT_MS", 180_000, 5_000, 300_000),
    maxPlaylistVideos: int("MAX_PLAYLIST_VIDEOS", 50, 1, 500),
    maxCourseHours: int("MAX_COURSE_HOURS", 100, 1, 500),
    buildLimits: {
      free: {
        builds: int("FREE_MONTHLY_COURSE_LIMIT", production ? 5 : 500, 1, 100000),
        monthlyHours: int("FREE_MONTHLY_VIDEO_HOURS", production ? 30 : 1000, 1, 1000000),
        courseHours: int("FREE_COURSE_HOURS", production ? 25 : 100, 1, 100000)
      }
    },
    defaultMinutesPerDay: int("DEFAULT_MINUTES_PER_DAY", 30, 15, 240),
    youtube: {
      apiKey: value("YOUTUBE_API_KEY"),
      baseUrl: value("YOUTUBE_API_BASE_URL", "https://youtube.googleapis.com/youtube/v3")
    },
    supadata: {
      apiKey: value("SUPADATA_API_KEY"),
      baseUrl: value("SUPADATA_BASE_URL", "https://api.supadata.ai/v1"),
      mode: value("SUPADATA_TRANSCRIPT_MODE", "auto")
    },
    nvidia: {
      apiKey: value("NVIDIA_API_KEY"),
      model: value("NVIDIA_MODEL", "nvidia/nemotron-3.5-super-vl-120b-a12b"),
      baseUrl: value("NVIDIA_API_BASE_URL", "https://integrate.api.nvidia.com/v1")
    },
    tavily: {
      apiKey: value("TAVILY_API_KEY"),
      baseUrl: value("TAVILY_BASE_URL", "https://api.tavily.com")
    },
    oauth: {
      google: { clientId: value("GOOGLE_CLIENT_ID"), clientSecret: value("GOOGLE_CLIENT_SECRET") },
      github: { clientId: value("GITHUB_CLIENT_ID"), clientSecret: value("GITHUB_CLIENT_SECRET") },
      x: { clientId: value("X_CLIENT_ID"), clientSecret: value("X_CLIENT_SECRET") }
    },
    email: {
      apiKey: value("RESEND_API_KEY"),
      from: value("RESEND_FROM_EMAIL"),
      replyTo: value("SUPPORT_EMAIL")
    },
    publicSupportEmail: value("SUPPORT_EMAIL"),
    legalPolicies: {
      privacy: value("PRIVACY_POLICY_URL"),
      terms: value("TERMS_OF_SERVICE_URL")
    }
  });
}

export const config = readConfig();

export function assertProductionConfig(settings = config) {
  if (!settings.production) return;
  const errors = [];
  if (settings.allowDemoAuth) errors.push("ALLOW_DEMO_AUTH must be false in production.");
  if (!settings.sessionSecret || settings.sessionSecret.length < 32 || /replace-with|placeholder|example|local-development-only/i.test(settings.sessionSecret)) errors.push("SESSION_SECRET must be a unique, cryptographically secure secret with at least 32 characters in production.");
  if (!settings.secureCookies) errors.push("SECURE_COOKIES must be true in production.");
  try {
    const appUrl = new URL(settings.appBaseUrl);
    if (appUrl.protocol !== "https:" || appUrl.pathname !== "/" || appUrl.search || appUrl.hash) errors.push("APP_BASE_URL must be an HTTPS origin without a path or query in production.");
  } catch { errors.push("APP_BASE_URL must be a valid HTTPS origin in production."); }
  const hasOAuth = Object.values(settings.oauth).some(item => item.clientId && item.clientSecret);
  if (!hasOAuth) errors.push("Configure at least one complete OAuth client ID and secret in production.");
  if (!settings.youtube.apiKey) errors.push("YOUTUBE_API_KEY is required in production for course generation.");
  if (!settings.nvidia.apiKey) errors.push("NVIDIA_API_KEY is required in production for course generation.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(settings.publicSupportEmail || "")) errors.push("SUPPORT_EMAIL must be a valid support address in production.");
  for (const [name, policyUrl] of Object.entries(settings.legalPolicies)) {
    try { if (new URL(policyUrl).protocol !== "https:") errors.push(name.toUpperCase() + "_POLICY_URL must use HTTPS in production."); }
    catch { errors.push("Configure an HTTPS " + name + " policy URL in production."); }
  }
  if (errors.length) throw new Error("Production configuration is incomplete:\n- " + errors.join("\n- "));
}

export function configuredIntegrations(settings = config) {
  return [
    { id: "youtube", name: "YouTube Data API", configured: Boolean(settings.youtube.apiKey), required: true },
    { id: "supadata", name: "Supadata transcripts", configured: Boolean(settings.supadata.apiKey), required: false },
    { id: "nvidia", name: "NVIDIA Nemotron course generation and video fallback", configured: Boolean(settings.nvidia.apiKey), required: true },
    { id: "tavily", name: "Tavily further reading", configured: Boolean(settings.tavily.apiKey), required: false },
    { id: "google-oauth", name: "Google sign-in", configured: Boolean(settings.oauth.google.clientId && settings.oauth.google.clientSecret), required: false },
    { id: "github-oauth", name: "GitHub sign-in", configured: Boolean(settings.oauth.github.clientId && settings.oauth.github.clientSecret), required: false },
    { id: "x-oauth", name: "X sign-in", configured: Boolean(settings.oauth.x.clientId && settings.oauth.x.clientSecret), required: false },
    { id: "resend", name: "Resend email", configured: Boolean(settings.email.apiKey && settings.email.from), required: false }
  ];
}
