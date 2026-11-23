"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useI18n } from "@/components/I18n";
import { Skeleton } from "@/components/States";
import { WorldGrid } from "@/components/WorldCard";
import { useAppState } from "@/lib/client/useAppState";
import { CATEGORIES } from "@/lib/domain/schema";
import { likeCount } from "@/lib/domain/state";

export default function Discover() {
  const s = useAppState(), router = useRouter(), { t } = useI18n();
  const [filter, setFilter] = useState<string>("All");
  if (!s) return <Skeleton label={t("common.loadingWorlds")} />;
  const all = s.worlds, dayKey = `daily.${new Date().getDate() % 3}`, day = t(dayKey);
  const top = (cmp: (a: (typeof all)[number], b: (typeof all)[number]) => number) => [...all].sort(cmp).slice(0, 4);
  return (
    <>
      <section className="hero">
        <h1>{t("discover.hero1")}<br />{t("discover.hero2")}<br />{t("discover.hero3")}</h1>
        <p>{t("discover.sub")}</p>
        <div className="row"><Link className="btn p" href="/create">{t("discover.create")}</Link><Link className="btn" href="/w/w-veritas">{t("discover.veritas")}</Link></div>
      </section>
      <div className="dec"><h3>{t("discover.dailyTitle")}</h3><p style={{ margin: "6px 0 14px" }}>{day}</p><button className="btn" data-act="daily" onClick={() => router.push(`/create?q=${encodeURIComponent(day)}`)}>{t("discover.dailyStart")}</button></div>
      <div className="row" role="group" aria-label={t("common.filter")}>
        {["All", ...CATEGORIES].map((c) => <button key={c} className={`btn ${c === filter ? "on" : ""}`} data-act="filter" data-v={c} onClick={() => setFilter(c)}>{c === "All" ? t("common.all") : t(`category.${c}`)}</button>)}
      </div>
      {filter === "All" ? (
        <>
          <h2>{t("discover.featured")}</h2><WorldGrid worlds={all.filter((w) => w.id === "w-veritas")} />
          <h2>{t("discover.trending")}</h2><WorldGrid worlds={top((a, b) => b.explorers - a.explorers)} />
          <h2>{t("discover.mostForked")}</h2><WorldGrid worlds={top((a, b) => b.forks - a.forks)} />
          <h2>{t("discover.new")}</h2><WorldGrid worlds={top((a, b) => b.createdAt - a.createdAt)} />
          <h2>{t("discover.favorites")}</h2><WorldGrid worlds={top((a, b) => likeCount(s, b) - likeCount(s, a))} />
        </>
      ) : (<><h2>{t(`category.${filter}`)}</h2><WorldGrid worlds={all.filter((w) => w.category === filter)} empty={<>{t("discover.noCategory", { category: t(`category.${filter}`) })} <Link href="/create" style={{ color: "var(--cy)" }}>{t("discover.createOne")}</Link></>} /></>)}
    </>
  );
}
