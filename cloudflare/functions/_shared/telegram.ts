import { HttpError } from "./http";

export interface TelegramAuthUser {
  id: number;
  first_name: string;
  last_name?: string;
  username?: string;
  language_code?: string;
  is_premium?: boolean;
}

export interface ApiEnv {
  DB?: D1Database;
  TELEGRAM_BOT_TOKEN?: string;
  MOCK_AUTH?: string;
  MOCK_PAID?: string;
  INTERNAL_QUERY_URL?: string;
}

export interface TelegramAuthContext {
  user: TelegramAuthUser;
  mode: "verified" | "mock";
}

const encoder = new TextEncoder();

const demoUser: TelegramAuthUser = {
  id: 100000001,
  first_name: "本地用户",
  last_name: "Local",
  username: "local_user",
  language_code: "zh-CN"
};

export async function getTelegramAuth(request: Request, env: ApiEnv): Promise<TelegramAuthContext> {
  const initData = request.headers.get("X-Telegram-Init-Data") ?? "";
  const mockAuth = env.MOCK_AUTH !== "false";

  if (!initData) {
    if (mockAuth) return { user: demoUser, mode: "mock" };
    throw new HttpError(401, "missing_init_data", "Missing Telegram initData");
  }

  if (!env.TELEGRAM_BOT_TOKEN) {
    if (mockAuth) {
      return { user: parseUserFromInitData(initData) ?? demoUser, mode: "mock" };
    }
    throw new HttpError(500, "missing_bot_token", "TELEGRAM_BOT_TOKEN is not configured");
  }

  const user = await verifyTelegramInitData(initData, env.TELEGRAM_BOT_TOKEN);
  return { user, mode: "verified" };
}

async function verifyTelegramInitData(initData: string, botToken: string): Promise<TelegramAuthUser> {
  const params = new URLSearchParams(initData);
  const receivedHash = params.get("hash") ?? "";
  params.delete("hash");

  if (!receivedHash) {
    throw new HttpError(401, "missing_hash", "Telegram initData hash is missing");
  }

  const authDate = Number(params.get("auth_date") ?? 0);
  const maxAgeSeconds = 24 * 60 * 60;
  if (!authDate || Date.now() / 1000 - authDate > maxAgeSeconds) {
    throw new HttpError(401, "expired_init_data", "Telegram initData has expired");
  }

  const dataCheckString = [...params.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([key, value]) => `${key}=${value}`)
    .join("\n");

  const secretKey = await hmac(encoder.encode("WebAppData"), botToken);
  const calculatedHash = bytesToHex(await hmac(secretKey, dataCheckString));

  if (!timingSafeEqual(calculatedHash, receivedHash)) {
    throw new HttpError(401, "invalid_init_data", "Telegram initData verification failed");
  }

  const user = parseUserFromInitData(initData);
  if (!user) {
    throw new HttpError(401, "missing_user", "Telegram initData user is missing");
  }

  return user;
}

function parseUserFromInitData(initData: string): TelegramAuthUser | null {
  const rawUser = new URLSearchParams(initData).get("user");
  if (!rawUser) return null;

  try {
    const user = JSON.parse(rawUser) as TelegramAuthUser;
    return typeof user.id === "number" && typeof user.first_name === "string" ? user : null;
  } catch {
    return null;
  }
}

async function hmac(key: Uint8Array, data: string) {
  const cryptoKey = await crypto.subtle.importKey("raw", key, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", cryptoKey, encoder.encode(data)));
}

function bytesToHex(bytes: Uint8Array) {
  return [...bytes].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

function timingSafeEqual(left: string, right: string) {
  if (left.length !== right.length) return false;

  let mismatch = 0;
  for (let index = 0; index < left.length; index += 1) {
    mismatch |= left.charCodeAt(index) ^ right.charCodeAt(index);
  }

  return mismatch === 0;
}
