import { HttpError } from "./http";
import type { ApiEnv, TelegramAuthUser } from "./telegram";

function getDatabase(env: ApiEnv) {
  if (!env.DB) {
    throw new HttpError(500, "missing_d1_binding", "D1 binding DB is not configured");
  }

  return env.DB;
}

export async function upsertTelegramUser(user: TelegramAuthUser, env: ApiEnv) {
  const db = getDatabase(env);

  await db
    .prepare(
      `INSERT INTO users (telegram_id, username, first_name, last_name, created_at, updated_at)
       VALUES (?, ?, ?, ?, datetime('now', '+8 hours'), datetime('now', '+8 hours'))
       ON CONFLICT(telegram_id) DO UPDATE SET
         username = excluded.username,
         first_name = excluded.first_name,
         last_name = excluded.last_name,
         updated_at = datetime('now', '+8 hours')`
    )
    .bind(user.id, user.username ?? null, user.first_name, user.last_name ?? null)
    .run();
}

export async function getUserPaymentStatus(user: TelegramAuthUser, env: ApiEnv) {
  const db = getDatabase(env);

  await upsertTelegramUser(user, env);

  const row = await db
    .prepare("SELECT is_paid FROM users WHERE telegram_id = ?")
    .bind(user.id)
    .first<{ is_paid: number | null }>();

  return Number(row?.is_paid ?? 0) === 1;
}

export async function markUserPaid(user: TelegramAuthUser, env: ApiEnv) {
  const db = getDatabase(env);

  await upsertTelegramUser(user, env);
  await db
    .prepare("UPDATE users SET is_paid = 1, updated_at = datetime('now', '+8 hours') WHERE telegram_id = ?")
    .bind(user.id)
    .run();

  return true;
}
