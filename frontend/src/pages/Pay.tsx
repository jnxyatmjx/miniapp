import { useState } from "react";
import { Button, Cell, List, Section, Title } from "@telegram-apps/telegram-ui";
import PayButton from "../components/PayButton";
import { startMockPayment, type MeResponse } from "../lib/api";
import type { TelegramUser } from "../lib/telegram";

interface PayProps {
  user: TelegramUser;
  onPaid: (me: MeResponse) => void;
  onBack: () => void;
}

export default function Pay({ user, onPaid, onBack }: PayProps) {
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handlePay() {
    setSubmitting(true);
    setMessage("");

    try {
      const nextMe = await startMockPayment();
      onPaid(nextMe);
      setMessage("支付已完成，当前账号已开通查询权限。");
    } catch (caught) {
      setMessage(caught instanceof Error ? caught.message : "支付接口调用失败");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <List className="screen">
      <Section header="查询套餐">
        <Cell
          multiline
          subtitle={`账号：${user.username ? `@${user.username}` : user.first_name}`}
          after={<Title level="3">¥ 9.90</Title>}
        >
          查询体验包
        </Cell>
      </Section>

      <PayButton disabled={submitting} onClick={handlePay} />
      {message ? (
        <Section>
          <Cell multiline subtitle={message}>支付状态</Cell>
        </Section>
      ) : null}

      <Button mode="gray" size="l" stretched onClick={onBack}>
        返回查询
      </Button>
    </List>
  );
}
