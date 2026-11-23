"use client";

import { useEffect, useState } from "react";
import { useI18n } from "@/components/I18n";
import { translateCachedObject } from "@/lib/i18n/translationCache";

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
      const batch = Object.fromEntries(worlds.map((world) => [
        world.id,
        { title: world.title, premise: world.premise, rules: world.rules ?? null },
      ]));
      try {
        const batchKey = `batch:${worlds.map((world) => world.id).join("|")}`;
        const content = await translateCachedObject(batchKey, null, locale, batch);
        const values = worlds.map((world) => {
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
