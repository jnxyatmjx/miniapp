import { FormEvent, useState } from "react";
import { Button, Section, Textarea } from "@telegram-apps/telegram-ui";

interface QueryBoxProps {
  disabled: boolean;
  onSubmit: (query: string) => void;
}

export default function QueryBox({ disabled, onSubmit }: QueryBoxProps) {
  const [query, setQuery] = useState("帮我查询今天的服务状态");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextQuery = query.trim();
    if (!nextQuery || disabled) return;
    onSubmit(nextQuery);
  }

  return (
    <Section header="查询内容" footer="请输入要查询的内容，提交后系统会返回查询结果。">
      <form className="queryForm" onSubmit={handleSubmit}>
        <Textarea
          id="query"
          rows={4}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="输入你要查询的问题"
          disabled={disabled}
        />
        <Button type="submit" size="l" stretched loading={disabled} disabled={disabled || !query.trim()}>
          {disabled ? "查询中..." : "开始查询"}
        </Button>
      </form>
    </Section>
  );
}
