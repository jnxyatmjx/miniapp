import type { ApiEnv, TelegramAuthUser } from "./telegram";

export interface QueryResult {
  result: string;
  source: string;
  createdAt: string;
}

export async function runQuery(query: string, user: TelegramAuthUser, env: ApiEnv): Promise<QueryResult> {
  if (env.INTERNAL_QUERY_URL) {
    // TODO: For production, expose the FastAPI service privately through Cloudflare Tunnel,
    // Workers VPC, or a service binding instead of a public unauthenticated endpoint.
    const response = await fetch(env.INTERNAL_QUERY_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        query,
        telegram_id: user.id
      })
    });

    if (!response.ok) {
      throw new Error(`Internal service failed with HTTP ${response.status}`);
    }

    const payload = (await response.json()) as Partial<QueryResult>;
    return {
      result: payload.result ?? "Internal service returned an empty result",
      source: payload.source ?? "internal-service",
      createdAt: payload.createdAt ?? new Date().toISOString()
    };
  }

  return {
    result: `Cloudflare 查询服务：已为 ${user.username ? `@${user.username}` : user.first_name} 处理查询「${query}」。`,
    source: "cloudflare",
    createdAt: new Date().toISOString()
  };
}
