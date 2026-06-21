import { error, json, options, HttpError } from "../_shared/http";
import { getPaymentStatus } from "../_shared/payments";
import { getTelegramAuth, type ApiEnv } from "../_shared/telegram";

export const onRequestOptions: PagesFunction<ApiEnv> = () => options();

export const onRequestGet: PagesFunction<ApiEnv> = async ({ request, env }) => {
  try {
    const auth = await getTelegramAuth(request, env);
    const isPaid = await getPaymentStatus(auth.user, env);

    return json({
      user: auth.user,
      isPaid,
      mode: auth.mode
    });
  } catch (caught) {
    if (caught instanceof HttpError) return error(caught.status, caught.code, caught.message);
    return error(500, "internal_error", "Unexpected profile error");
  }
};
