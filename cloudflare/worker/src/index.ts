import { error, json, options, readJson, HttpError } from "../../functions/_shared/http";
import { runQuery } from "../../functions/_shared/internal-service";
import { getPaymentStatus } from "../../functions/_shared/payments";
import { getTelegramAuth, type ApiEnv } from "../../functions/_shared/telegram";
import { markUserPaid } from "../../functions/_shared/users";

interface Env extends ApiEnv {
  ASSETS: Fetcher;
}

interface QueryRequest {
  query?: string;
}

interface PayRequest {
  plan?: string;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    try {
      const url = new URL(request.url);

      if (url.pathname.startsWith("/api/")) {
        return await routeApi(request, env, url);
      }

      return env.ASSETS.fetch(request);
    } catch (caught) {
      if (caught instanceof HttpError) return error(caught.status, caught.code, caught.message);
      return error(500, "internal_error", caught instanceof Error ? caught.message : "Internal error");
    }
  }
} satisfies ExportedHandler<Env>;

async function routeApi(request: Request, env: Env, url: URL) {
  if (request.method === "OPTIONS") {
    return options();
  }

  const routeKey = `${request.method} ${url.pathname}`;

  if (routeKey === "GET /api/health") {
    return json({ ok: true, service: "telegram-miniapp-api" });
  }

  if (routeKey === "GET /api/auth") {
    return json(await getTelegramAuth(request, env));
  }

  if (routeKey === "GET /api/me") {
    const auth = await getTelegramAuth(request, env);
    const isPaid = await getPaymentStatus(auth.user, env);

    return json({
      user: auth.user,
      isPaid,
      mode: auth.mode
    });
  }

  if (routeKey === "POST /api/query") {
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

    return json(await runQuery(normalizedQuery, auth.user, env));
  }

  if (routeKey === "POST /api/pay") {
    const auth = await getTelegramAuth(request, env);
    const body = await readJson<PayRequest>(request);

    // TODO: Replace this mock endpoint with Telegram invoice creation and an orders table write.
    const isPaid = env.MOCK_PAID === "false" ? await markUserPaid(auth.user, env) : true;

    return json({
      user: auth.user,
      isPaid,
      mode: auth.mode,
      plan: body.plan ?? "mvp",
      checkoutUrl: null
    });
  }

  const methodAllowedPath = ["/api/auth", "/api/me", "/api/query", "/api/pay"].includes(url.pathname);
  if (methodAllowedPath) {
    return error(405, "method_not_allowed", "Method not allowed");
  }

  return error(404, "not_found", "Not found");
}
