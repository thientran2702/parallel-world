"use client";
import Link from "next/link";
import type { ReactNode } from "react";
import type { World } from "@/lib/domain/schema";
import { useI18n } from "./I18n";
import { Empty } from "./States";
import { demoWorldContent } from "@/lib/domain/demoWorld";

export const coverStyle = (hue: number) => ({
  background: `radial-gradient(circle at 75% 15%,hsl(${hue} 90% 62%/.55),transparent 55%),linear-gradient(160deg,hsl(${(hue + 40) % 360} 55% 20%),#070a18)`,
});

function worldArtwork(w: World) {
  const category = w.category;
  if (category === "Fantasy") return "/worlds/sky-isles.webp";
  if (category === "Horror") return "/worlds/red-moon.webp";
  if (category === "Mystery" || category === "Surreal") return "/worlds/desert-kingdom.webp";
  return "/worlds/neon-city.webp";
}

export function WorldCard({ w, play = false }: { w: World; play?: boolean }) {
  const { t, num, locale } = useI18n();
  let cardName = w.name;
  let cardDescription = w.description;
  const sampleIndex = /^w-s([0-6])$/.exec(w.id);
  if (sampleIndex) {
    const samples: [string, "Science Fiction" | "Horror" | "Dystopian" | "Fantasy" | "Mystery" | "Surreal" | "Realistic"][] = [
      ["What if the moon had been a second sun?", "Science Fiction"],
      ["What if the dead stayed in their homes?", "Horror"],
      ["What if every citizen’s score was public and permanent?", "Dystopian"],
      ["What if magic returned in 1969?", "Fantasy"],
      ["What if a city mapped itself?", "Mystery"],
      ["What if dreams were shared property?", "Surreal"],
      ["What if nobody could sleep?", "Realistic"],
    ];
    const index = Number(sampleIndex[1]);
    const [question, category] = samples[index];
    const localized = demoWorldContent({ question, genre: category, tones: [index % 2 ? "Dark" : "Whimsical"], language: locale });
    cardName = localized.name;
    cardDescription = localized.description;
  }
  return (
    <article className={`card${play ? " home-world-card" : ""}`}>
      <div className="cov contextual-cover" style={coverStyle(w.hue)}>
        <img className="contextual-cover-image" src={worldArtwork(w)} alt="" loading="lazy" />
        <span className="contextual-cover-shade" />
        <div className="contextual-cover-content"><b>{cardName}</b></div>
      </div>
      <div className="cb">
        <div className="meta"><span className="tag">{t(`category.${w.category}`)}</span>{w.source.mode === "demo" && <span className="tag">{t("common.demoTag")}</span>}</div>
        <p lang={locale}>{cardDescription}</p>
        <div className="meta"><span>{t("common.explorers", { n: num(w.explorers) })}</span><span>{t("common.forks", { n: num(w.forks) })}</span></div>
        <Link className="btn p" href={play ? `/play/${w.id}` : `/w/${w.id}`} style={{ textAlign: "center" }}>{play ? t("home.openGame") : t("common.explore")}</Link>
      </div>
    </article>
  );
}

export function WorldGrid({ worlds, empty, play = false, className = "" }: { worlds: World[]; empty?: ReactNode; play?: boolean; className?: string }) {
  const { t } = useI18n();
  if (!worlds.length) return <Empty>{empty ?? t("common.noMatch")}</Empty>;
  return <div className={`grid ${className}`.trim()}>{worlds.map((w) => <WorldCard key={w.id} w={w} play={play} />)}</div>;
}
