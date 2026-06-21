import { useEffect, useState } from "react";
import { AppRoot, Badge, SegmentedControl, Title } from "@telegram-apps/telegram-ui";
import Home from "./pages/Home";
import Pay from "./pages/Pay";
import { getMe, type MeResponse } from "./lib/api";
import {
  getTelegramAppearance,
  getTelegramPlatform,
  getTelegramUser,
  initTelegramApp,
  subscribeTelegramThemeChanges,
  type TelegramAppearance,
  type TelegramPlatform,
  type TelegramUser
} from "./lib/telegram";

type Page = "home" | "pay";

export default function App() {
  const [page, setPage] = useState<Page>("home");
  const [user, setUser] = useState<TelegramUser>(() => getTelegramUser());
  const [me, setMe] = useState<MeResponse | null>(null);
  const [loadingMe, setLoadingMe] = useState(true);
  const [appearance, setAppearance] = useState<TelegramAppearance>(() => getTelegramAppearance());
  const [platform, setPlatform] = useState<TelegramPlatform>(() => getTelegramPlatform());

  useEffect(() => {
    initTelegramApp();
    setAppearance(getTelegramAppearance());
    setPlatform(getTelegramPlatform());
    setUser(getTelegramUser());

    const unsubscribeTheme = subscribeTelegramThemeChanges(() => {
      setAppearance(getTelegramAppearance());
      setPlatform(getTelegramPlatform());
    });

    void getMe()
      .then((profile) => {
        setMe(profile);
        setUser(profile.user);
      })
      .finally(() => setLoadingMe(false));

    return unsubscribeTheme;
  }, []);

  return (
    <AppRoot appearance={appearance} platform={platform} className="telegramRoot">
      <main className="appShell">
        <header className="topBar">
          <div>
            <p className="eyebrow">Telegram Mini App</p>
            <Title level="2" Component="h1">
              付费查询
            </Title>
          </div>
          <Badge type="number" mode={me?.isPaid ? "primary" : "gray"}>
            {me?.isPaid ? "已开通" : "未开通"}
          </Badge>
        </header>

        <SegmentedControl aria-label="页面切换" className="tabs">
          <SegmentedControl.Item selected={page === "home"} onClick={() => setPage("home")}>
            查询
          </SegmentedControl.Item>
          <SegmentedControl.Item selected={page === "pay"} onClick={() => setPage("pay")}>
            支付
          </SegmentedControl.Item>
        </SegmentedControl>

        {page === "home" ? (
          <Home user={user} me={me} loadingMe={loadingMe} onNavigatePay={() => setPage("pay")} />
        ) : (
          <Pay user={user} onPaid={(nextMe) => setMe(nextMe)} onBack={() => setPage("home")} />
        )}
      </main>
    </AppRoot>
  );
}
