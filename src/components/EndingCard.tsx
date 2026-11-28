"use client";

import { useRef, useState } from "react";
import { useI18n } from "./I18n";
import type { EndingRarity } from "@/lib/game/endings";

export interface EndingCardData {
  id: string;
  worldTitle: string;
  immutableRule: string;
  turns: number;
  stats: { order: number; trust: number; chaos: number };
  rarity: EndingRarity;
  title: string;
  quote: string;
  summary: string;
}

interface EndingCanvasLabels {
  kicker: string;
  originalRule: string;
  turns: (turns: number) => string;
  order: string;
  trust: string;
  chaos: string;
  footer: string;
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxWidth: number, lineHeight: number, maxLines?: number) {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
      if (maxLines && lines.length >= maxLines) break;
    } else {
      line = test;
    }
  }
  if ((!maxLines || lines.length < maxLines) && line) lines.push(line);
  lines.forEach((item, index) => ctx.fillText(item, x, y + index * lineHeight));
  return lines.length;
}

export async function downloadEndingStory(card: EndingCardData, labels: EndingCanvasLabels) {
  await document.fonts.ready;
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1920;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Trình duyệt không hỗ trợ xuất ảnh.");

  const gradient = ctx.createLinearGradient(0, 0, 1080, 1920);
  gradient.addColorStop(0, "#17124a");
  gradient.addColorStop(.52, "#080b20");
  gradient.addColorStop(1, "#25102f");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 1080, 1920);

  ctx.strokeStyle = "rgba(104,228,238,.42)";
  ctx.lineWidth = 4;
  ctx.strokeRect(36, 36, 1008, 1848);
  ctx.strokeStyle = "rgba(167,139,250,.30)";
  ctx.lineWidth = 2;
  ctx.strokeRect(58, 58, 964, 1804);

  ctx.fillStyle = "#68e4ee";
  ctx.font = "700 28px Arial";
  ctx.font = '700 28px "Be Vietnam Pro", "Segoe UI", sans-serif';
  ctx.fillText(labels.kicker, 110, 170);

  ctx.fillStyle = "#f4f3ff";
  ctx.font = '800 72px "Be Vietnam Pro", "Segoe UI", sans-serif';
  wrapText(ctx, card.worldTitle, 110, 290, 860, 78, 3);

  ctx.fillStyle = "rgba(244,243,255,.72)";
  ctx.font = '700 26px "Be Vietnam Pro", "Segoe UI", sans-serif';
  ctx.fillText(labels.originalRule, 110, 510);
  ctx.fillStyle = "#f4f3ff";
  ctx.font = '600 34px "Be Vietnam Pro", "Segoe UI", sans-serif';
  wrapText(ctx, card.immutableRule, 110, 560, 860, 46, 4);

  ctx.fillStyle = "rgba(244,243,255,.72)";
  ctx.font = '700 26px "Be Vietnam Pro", "Segoe UI", sans-serif';
  ctx.fillText(labels.turns(card.turns), 110, 780);

  const statItems = [
    [labels.order, card.stats.order, "#68e4ee"],
    [labels.trust, card.stats.trust, "#34d399"],
    [labels.chaos, card.stats.chaos, "#fb7185"],
  ] as const;
  statItems.forEach(([label, value, color], index) => {
    const y = 850 + index * 132;
    ctx.fillStyle = "#f4f3ff";
    ctx.font = '700 30px "Be Vietnam Pro", "Segoe UI", sans-serif';
    ctx.fillText(label, 110, y);
    ctx.fillStyle = "rgba(244,243,255,.14)";
    ctx.fillRect(110, y + 24, 860, 18);
    ctx.fillStyle = color;
    ctx.fillRect(110, y + 24, 860 * Math.max(0, Math.min(100, value)) / 100, 18);
    ctx.fillStyle = "#f4f3ff";
    ctx.font = '800 34px "Be Vietnam Pro", "Segoe UI", sans-serif';
    ctx.textAlign = "right";
    ctx.fillText(String(value), 970, y);
    ctx.textAlign = "left";
  });

  ctx.fillStyle = "#c4b5fd";
  ctx.font = '800 46px "Be Vietnam Pro", "Segoe UI", sans-serif';
  wrapText(ctx, card.title, 110, 1320, 860, 58, 3);

  ctx.fillStyle = "#f4f3ff";
  ctx.font = '700 38px "Be Vietnam Pro", "Segoe UI", sans-serif';
  wrapText(ctx, `“${card.quote}”`, 110, 1510, 860, 52, 4);

  ctx.fillStyle = "rgba(244,243,255,.60)";
  ctx.font = '600 24px "Be Vietnam Pro", "Segoe UI", sans-serif';
  ctx.fillText(labels.footer, 110, 1788);

  const link = document.createElement("a");
  link.download = `parallel-world-${card.worldTitle.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}-${card.id.slice(0, 8)}.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
}

export default function EndingCard({
  card,
  onDownloaded,
  onFork,
  forking = false,
}: {
  card: EndingCardData;
  onDownloaded?: () => void;
  onFork?: () => void;
  forking?: boolean;
}) {
  const cardRef = useRef<HTMLElement>(null);
  const [busy, setBusy] = useState(false);
  const { t } = useI18n();

  async function exportCard() {
    if (busy) return;
    setBusy(true);
    try {
      await downloadEndingStory(card, {
        kicker: t("ending.kicker"),
        originalRule: t("ending.originalRule"),
        turns: (turns) => t("ending.turns", { n: turns }),
        order: t("game.order"),
        trust: t("game.trust"),
        chaos: t("game.chaos"),
        footer: t("ending.footer"),
      });
      onDownloaded?.();
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className={`ending-card ending-card-flex rarity-${card.rarity} flex flex-col justify-between p-6 gap-4 h-auto`} ref={cardRef}>
      <div className="ending-card-halo" />
      <div className="ending-card-main">
        <span className="ending-kicker">{t("ending.kicker")}</span>
        <span className={`ending-rarity rarity-label-${card.rarity}`}>{t(`ending.rarity.${card.rarity}`)}</span>
        <h2>{card.worldTitle}</h2>
        <div className="ending-rule"><span>{t("ending.originalRule")}</span><p>{card.immutableRule}</p></div>
        <div className="ending-turns">{t("ending.turns", { n: card.turns })}</div>
        <div className="ending-stats">
          {([
            [t("game.order"), card.stats.order],
            [t("game.trust"), card.stats.trust],
            [t("game.chaos"), card.stats.chaos],
          ] as const).map(([label, value]) => (
            <div key={label}><span>{label}</span><b>{value}</b></div>
          ))}
        </div>
        <h3>{card.title}</h3>
        <p className="ending-summary">{card.summary}</p>
        <blockquote>{card.quote}</blockquote>
      </div>
      <button className="btn p ending-download" type="button" onClick={() => void exportCard()} disabled={busy}>
        {busy ? t("ending.exporting") : t("ending.downloadStory")}
      </button>
      {onFork && (
        <button className="btn s ending-fork" type="button" onClick={onFork} disabled={forking}>
          {forking ? t("game.forking") : t("game.forkFromPoint")}
        </button>
      )}
    </article>
  );
}
