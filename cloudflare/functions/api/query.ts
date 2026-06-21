import { error, json, options, readJson, HttpError } from "../_shared/http";
import { runQuery } from "../_shared/internal-service";
import { getPaymentStatus } from "../_shared/payments";
import { getTelegramAuth, type ApiEnv } from "../_shared/telegram";

interface QueryRequest {
  query?: string;
}

export const onRequestOptions: PagesFunction<ApiEnv> = () => options();

export const onRequestPost: PagesFunction<ApiEnv> = async ({ request, env }) => {
  try {
    const auth = await getTelegramAuth(request, env);
    const { query } = await readJson<QueryRequest>(request);
    const normalizedQuery = query?.trim() ?? "";

    if (normalizedQuery.length < 2 || normalizedQuery.length > 500) {
      return error(400, "invalid_query", "Query length must be between 2 and 500 characters");
    }

    const isPaid = await getPaymentStatus(auth.user, env);
    if (!isPaid) {
      return error(403, "payment_required", "Payment is required before querying");
    }

    const result = await runQuery(normalizedQuery, auth.user, env);
    return json(result);
  } catch (caught) {
    if (caught instanceof HttpError) return error(caught.status, caught.code, caught.message);
    return error(500, "internal_error", caught instanceof Error ? caught.message : "Unexpected query error");
  }
};
