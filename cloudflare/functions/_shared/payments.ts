import type { ApiEnv, TelegramAuthUser } from "./telegram";
import { getUserPaymentStatus } from "./users";

export async function getPaymentStatus(user: TelegramAuthUser, env: ApiEnv): Promise<boolean> {
  if (env.MOCK_PAID !== "false") {
    return true;
  }

  return getUserPaymentStatus(user, env);
}
