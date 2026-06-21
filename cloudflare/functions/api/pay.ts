import { error, json, options, readJson, HttpError } from "../_shared/http";
import { getTelegramAuth, type ApiEnv } from "../_shared/telegram";
import { markUserPaid } from "../_shared/users";

interface PayRequest {
  plan?: string;
}

export const onRequestOptions: PagesFunction<ApiEnv> = () => options();

export const onRequestPost: PagesFunction<ApiEnv> = async ({ request, env }) => {
  try {
    const auth = await getTelegramAuth(request, env);
    const body = await readJson<PayRequest>(request);

    // TODO: Replace this mock endpoint with Telegram invoice creation and an orders table write.
    // For now it persists paid=true into D1 when MOCK_PAID=false, so the demo can exercise the real permission lookup.
    const isPaid = env.MOCK_PAID === "false" ? await markUserPaid(auth.user, env) : true;

    return json({
      user: auth.user,
      isPaid,
      mode: auth.mode,
      plan: body.plan ?? "mvp",
      checkoutUrl: null
    });
  } catch (caught) {
    if (caught instanceof HttpError) return error(caught.status, caught.code, caught.message);
    return error(500, "internal_error", "Unexpected payment error");
  }
};
