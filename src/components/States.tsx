"use client";
import type { ReactNode } from "react";
import { useI18n } from "./I18n";

export const Spinner = () => { const { t } = useI18n(); return <span className="spin" role="status" aria-label={t("common.loading")} />; };

export function Skeleton({ label }: { label?: string }) {
  const { t } = useI18n();
  return <div className="note" role="status"><Spinner /> {label ?? t("common.loading")}</div>;
}

export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  const { t } = useI18n();
  return (
    <div className="note" role="alert" style={{ borderColor: "var(--bad)" }}>
      <div className="err">{message}</div>
      {onRetry && <button className="btn" data-act="retry" onClick={onRetry} style={{ marginTop: 8 }}>{t("common.retry")}</button>}
    </div>
  );
}

export const Empty = ({ children }: { children: ReactNode }) => <div className="note">{children}</div>;
