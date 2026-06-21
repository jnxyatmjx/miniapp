export interface TelegramUser {
  id: number;
  first_name: string;
  last_name?: string;
  username?: string;
  language_code?: string;
  is_premium?: boolean;
}

export type TelegramAppearance = "light" | "dark";
export type TelegramPlatform = "base" | "ios";

type TelegramEventName = "themeChanged";
type TelegramEventHandler = () => void;
type TelegramThemeParams = Partial<Record<string, string>>;

interface TelegramWebApp {
  initData: string;
  initDataUnsafe: {
    user?: TelegramUser;
  };
  colorScheme?: TelegramAppearance;
  platform?: string;
  themeParams?: TelegramThemeParams;
  ready: () => void;
  expand: () => void;
  close: () => void;
  onEvent?: (eventType: TelegramEventName, eventHandler: TelegramEventHandler) => void;
  offEvent?: (eventType: TelegramEventName, eventHandler: TelegramEventHandler) => void;
  HapticFeedback?: {
    impactOccurred: (style: "light" | "medium" | "heavy" | "rigid" | "soft") => void;
  };
}

declare global {
  interface Window {
    Telegram?: {
      WebApp: TelegramWebApp;
    };
  }
}

const demoUser: TelegramUser = {
  id: 100000001,
  first_name: "本地用户",
  last_name: "Local",
  username: "local_user",
  language_code: "zh-CN"
};

export function getTelegramWebApp() {
  return window.Telegram?.WebApp;
}

export function initTelegramApp() {
  const tg = getTelegramWebApp();
  if (!tg) return;

  syncTelegramThemeVariables();
  tg.ready();
  tg.expand();
}

export function getTelegramInitData() {
  return getTelegramWebApp()?.initData ?? "";
}

export function getTelegramUser(): TelegramUser {
  return getTelegramWebApp()?.initDataUnsafe.user ?? demoUser;
}

export function isTelegramRuntime() {
  return Boolean(getTelegramInitData());
}

export function notifyTap() {
  getTelegramWebApp()?.HapticFeedback?.impactOccurred("light");
}

export function getTelegramAppearance(): TelegramAppearance {
  const colorScheme = getTelegramWebApp()?.colorScheme;
  if (colorScheme === "dark" || colorScheme === "light") {
    return colorScheme;
  }

  if (window.matchMedia?.("(prefers-color-scheme: dark)").matches) {
    return "dark";
  }

  return "light";
}

export function getTelegramPlatform(): TelegramPlatform {
  const platform = getTelegramWebApp()?.platform;
  return platform === "ios" || platform === "macos" ? "ios" : "base";
}

export function syncTelegramThemeVariables() {
  const themeParams = getTelegramWebApp()?.themeParams;
  if (!themeParams) return;

  for (const [name, value] of Object.entries(themeParams)) {
    if (!value) continue;
    document.documentElement.style.setProperty(`--tg-theme-${name.replaceAll("_", "-")}`, value);
  }
}

export function subscribeTelegramThemeChanges(onChange: () => void) {
  const tg = getTelegramWebApp();
  const handleThemeChange = () => {
    syncTelegramThemeVariables();
    onChange();
  };

  if (tg?.onEvent && tg.offEvent) {
    tg.onEvent("themeChanged", handleThemeChange);
    return () => tg.offEvent?.("themeChanged", handleThemeChange);
  }

  const mediaQuery = window.matchMedia?.("(prefers-color-scheme: dark)");
  if (!mediaQuery) return () => undefined;

  mediaQuery.addEventListener("change", handleThemeChange);
  return () => mediaQuery.removeEventListener("change", handleThemeChange);
}
