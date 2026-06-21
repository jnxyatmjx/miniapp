import { Cell, Placeholder, Section, Spinner } from "@telegram-apps/telegram-ui";
import type { QueryResponse } from "../lib/api";

interface ResultBoxProps {
  loading: boolean;
  result: QueryResponse | null;
}

export default function ResultBox({ loading, result }: ResultBoxProps) {
  if (loading) {
    return (
      <Section>
        <Placeholder header="正在查询" description="正在请求 Cloudflare API...">
          <Spinner size="l" />
        </Placeholder>
      </Section>
    );
  }

  if (!result) {
    return <Placeholder header="等待查询" description="结果会显示在这里。" />;
  }

  return (
    <Section header="查询结果" footer={new Date(result.createdAt).toLocaleString()}>
      <Cell multiline subtitle={result.source} description={<p className="resultText">{result.result}</p>}>
        Cloudflare 返回
      </Cell>
    </Section>
  );
}
