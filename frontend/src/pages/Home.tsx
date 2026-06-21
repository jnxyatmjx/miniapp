import { useState } from "react";
import { Badge, Button, Cell, List, Section } from "@telegram-apps/telegram-ui";
import QueryBox from "../components/QueryBox";
import ResultBox from "../components/ResultBox";
import { ApiError, queryService, type MeResponse, type QueryResponse } from "../lib/api";
import type { TelegramUser } from "../lib/telegram";

interface HomeProps {
  user: TelegramUser;
  me: MeResponse | null;
  loadingMe: boolean;
  onNavigatePay: () => void;
}

export default function Home({ user, me, loadingMe, onNavigatePay }: HomeProps) {
  const [result, setResult] = useState<QueryResponse | null>(null);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const syncLabel = loadingMe ? "同步中" : me?.mode === "verified" ? "已验证" : me ? "已同步" : "未同步";

  async function handleSubmit(query: string) {
    setSubmitting(true);
    setError("");
    setResult(null);

    try {
      setResult(await queryService(query));
    } catch (caught) {
      if (caught instanceof ApiError && caught.status === 403) {
        setError("当前账号还没有开通查询权限，请先完成支付。");
      } else {
        setError(caught instanceof Error ? caught.message : "查询失败");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <List className="screen">
      <Section header="当前用户">
        <Cell
          subtitle={user.username ? `@${user.username}` : user.first_name}
          after={<Badge type="number" mode={me?.isPaid ? "primary" : "gray"}>{syncLabel}</Badge>}
        >
          {user.first_name}
        </Cell>
      </Section>

      <QueryBox disabled={submitting} onSubmit={handleSubmit} />

      {error ? (
        <Section>
          <Cell multiline subtitle={error} after={<Button size="s" mode="bezeled" onClick={onNavigatePay}>去支付</Button>}>
            需要开通权限
          </Cell>
        </Section>
      ) : null}

      <ResultBox loading={submitting} result={result} />
    </List>
  );
}
