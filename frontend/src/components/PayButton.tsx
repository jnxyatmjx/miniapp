import { Button } from "@telegram-apps/telegram-ui";

interface PayButtonProps {
  disabled: boolean;
  onClick: () => void;
}

export default function PayButton({ disabled, onClick }: PayButtonProps) {
  return (
    <Button size="l" stretched loading={disabled} disabled={disabled} onClick={onClick}>
      {disabled ? "处理中..." : "支付并开通"}
    </Button>
  );
}
