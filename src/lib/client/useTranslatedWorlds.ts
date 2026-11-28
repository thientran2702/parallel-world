"use client";

import { useEffect, useState } from "react";
import { useI18n } from "@/components/I18n";
import { getWorldContentLocale, shouldSkipTranslation, translateClient } from "@/lib/translateClient";

export interface TranslatableWorld {
  id: string;
  title: string;
  premise: string;
  rules?: unknown;
}

export function useTranslatedWorlds<T extends TranslatableWorld>(worlds: T[]): T[] {
  const { locale } = useI18n();
  const [translated, setTranslated] = useState<T[]>([]);

  useEffect(() => {
    let active = true;
    if (!worlds.length) {
      setTranslated([]);
      return;
    }
    const run = async () => {
      const needsTranslation = worlds.filter((world) => !shouldSkipTranslation(
        { title: world.title, premise: world.premise, rules: world.rules },
        locale,
        getWorldContentLocale(world.rules),
      ));
      if (!needsTranslation.length) {
        if (active) setTranslated(worlds);
        return;
      }
      const batch = Object.fromEntries(needsTranslation.map((world) => [
        world.id,
        { title: world.title, premise: world.premise, rules: world.rules ?? null },
      ]));
      try {
        const content = await translateClient(locale, batch, { skipSameLanguage: false });
        const values = worlds.map((world) => {
          if (!needsTranslation.some((item) => item.id === world.id)) return world;
          const translated = content[world.id] as Record<string, unknown> | undefined;
          return {
            ...world,
            title: typeof translated?.title === "string" ? translated.title : world.title,
            premise: typeof translated?.premise === "string" ? translated.premise : world.premise,
            rules: translated?.rules ?? world.rules,
          } as T;
        });
        if (active) setTranslated(values);
      } catch {
        if (active) setTranslated(worlds);
      }
    };
    void run();
    return () => { active = false; };
  }, [worlds, locale]);

  return translated.length ? translated : worlds;
}
