"use client";

import { useEffect, useState } from "react";
import { LogInIcon, LogOutIcon, UserRoundCheckIcon, UserRoundIcon } from "lucide-react";
import { toast } from "sonner";

import { Link, useI18n } from "@/components/site/lang";
import { Button, buttonVariants } from "@/components/ui/button";
import { finishSignIn, signIn, signOut, syncLanguage, useAccount } from "@/lib/account";
import { reopenIn } from "@/lib/language";
import { site } from "@/lib/site";
import { cn } from "@/lib/utils";

/** Once per page load. Switches the page only when the language was changed on another device. */
export function AccountSync() {
  const { lang } = useI18n();
  useEffect(() => {
    void syncLanguage().then((changed) => {
      if (changed && changed !== lang) reopenIn(changed);
    });
  }, [lang]);
  return null;
}

export function AccountLink({ current, className }: { current: boolean; className?: string }) {
  const { t } = useI18n();
  const account = useAccount();
  const Icon = account ? UserRoundCheckIcon : UserRoundIcon;
  return (
    <Link
      href="/account/"
      aria-label={account ? t(`Account (${account.name})`, `帳號（${account.name}）`) : t("Sign in", "登入")}
      aria-current={current ? "page" : undefined}
      className={cn(
        buttonVariants({ variant: "ghost", size: "icon" }),
        "size-11",
        current && "bg-primary-soft text-primary",
        className,
      )}
    >
      <Icon aria-hidden className="size-5" />
    </Link>
  );
}

export function AccountPanel() {
  const { lang, t } = useI18n();
  const account = useAccount();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<"denied" | "failed" | null>(null);
  const host = site.accountUrl && new URL(site.accountUrl).host;

  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    if (!site.accountUrl || !query.has("state")) return;
    // The code is used up now, so it should not stay in the address or the history.
    window.history.replaceState(null, "", window.location.pathname);
    void finishSignIn(query).then(async (result) => {
      if (result !== "ok") return setProblem(result);
      const changed = await syncLanguage();
      if (changed && changed !== lang) reopenIn(changed);
    });
  }, [lang]);

  if (!host)
    return (
      <p>{t("This copy of the site has no sign-in. Your language and favorites are saved in this browser.", "這個站台沒有開啟登入。語言和收藏都保存在這個瀏覽器。")}</p>
    );

  if (account)
    return (
      <div className="space-y-5">
        <p className="text-lg">
          {t("Signed in as ", "目前登入：")}
          <strong>{account.name}</strong>
          {t(` (${host})`, `（${host}）`)}
        </p>
        <Button
          variant="outline"
          className="h-12 rounded-full px-6 text-base font-bold"
          onClick={() => {
            void signOut();
            toast(t("Signed out", "已登出"));
          }}
        >
          <LogOutIcon aria-hidden className="size-4.5" />
          {t("Sign out", "登出")}
        </Button>
      </div>
    );

  return (
    <div className="space-y-5">
      {problem && (
        <p role="alert" className="font-semibold text-destructive">
          {problem === "denied"
            ? t("You chose not to allow it, so you are not signed in.", "你選了不允許，所以沒有登入。")
            : t("Sign-in did not finish. Please try again.", "登入沒有完成，請再試一次。")}
        </p>
      )}
      <Button
        className="h-12 rounded-full px-6 text-base font-bold"
        disabled={busy}
        onClick={() => {
          setBusy(true);
          setProblem(null);
          signIn().catch(() => {
            setBusy(false);
            setProblem("failed");
          });
        }}
      >
        <LogInIcon aria-hidden className="size-4.5" />
        {t(`Sign in with ${host}`, `用 ${host} 登入`)}
      </Button>
    </div>
  );
}
