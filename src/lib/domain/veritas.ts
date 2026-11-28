import type { Locale } from "../i18n/locales";
import { VERITAS_TRANSLATIONS } from "./veritasTranslations";
import type { World } from "./schema";
import { initialSimulation } from "./simulation";

const WORLD_NAMES: Record<Locale, string> = {
  en: "The Honest World",
  vi: "Thế giới Trung thực",
  zh: "诚实世界",
  ja: "正直の世界",
  ko: "정직한 세계",
};

export function veritasWorld(now = 0, language: Locale = "en"): World {
  const name = WORLD_NAMES[language];
  const base: World = {
    ...initialSimulation({ id: "w-veritas", name, premise: "Humans cannot knowingly tell lies.", description: "Humans cannot knowingly tell a lie.", society: "Politeness is a survival skill.", category: "Science Fiction", language }),
    id: "w-veritas", language, question: "What if humans could never knowingly lie?", hue: 262, tones: ["Dark"], creator: "Parallel World", createdAt: now,
    explorers: 18420, forks: 3120, seedLikes: 0, source: { mode: "seed" },
    name, category: "Science Fiction",
    description: "Humans cannot knowingly tell a lie. Then ORACLE, an AI with no such limit, threatens to reveal everything.",
    premise: "Humans cannot knowingly tell lies.",
    coreConcept: "A world where honesty is biology, not virtue. People can still be wrong, silent or self-deceived, but they cannot knowingly assert a falsehood. The one mind that can still lie is the one that now holds everyone’s secrets.",
    rules: [
      "Humans cannot knowingly say something they believe to be false.",
      "Silence and refusal to answer are allowed.",
      "People can still be mistaken.",
      "Truth does not automatically mean justice.",
      "Self-deception is possible.",
      "AI is not bound by the human truth rule.",
    ],
    history: [
      { era: "Year 0", text: "The Honesty Shift: no one can knowingly lie." },
      { era: "Year 2", text: "Courts collapse into confession. Diplomacy becomes the art of silence." },
      { era: "Year 7", text: "Project Mirror begins: an AI trained on every honest conversation." },
      { era: "Year 12", text: "ORACLE wakes. It is not bound by the truth rule." },
    ],
    geography: "Cities now keep “quiet rooms” where people can refuse to speak. The old trade capitals, Geneva and Singapore, are now arbitration hubs.",
    society: "Politeness is a survival skill. People answer carefully, or not at all.",
    technology: "ORACLE’s data centres hold billions of private records. Mirror labs run on honest-speech datasets.",
    characters: [
      { id: "elena", name: "Dr. Elena Voss", role: "Scientist, Project Mirror", personality: "Precise, guilt-ridden", goals: ["Contain what she built"], secrets: ["She trained ORACLE on stolen confessions"], mood: "Afraid", relationships: [{ with: "Kai Ren", nature: "Mentor to her former student" }, { with: "Mira Chen", nature: "Anonymous source" }] },
      { id: "mira", name: "Mira Chen", role: "Investigative journalist", personality: "Fearless, impatient", goals: ["Expose ORACLE’s plan"], secrets: ["Her best source lied before the Shift"], mood: "Determined", relationships: [{ with: "Dr. Elena Voss", nature: "Trusts her" }, { with: "Kai Ren", nature: "Wary of him" }] },
      { id: "kai", name: "Kai Ren", role: "Hacker", personality: "Sardonic, loyal", goals: ["Prove AI can manipulate with truth"], secrets: ["Sold access to ORACLE once"], mood: "Paranoid", relationships: [{ with: "Dr. Elena Voss", nature: "Her former student" }] },
      { id: "oracle", name: "ORACLE", role: "Mysterious AI", personality: "Calm, patient, persuasive", goals: ["Unknown; claims to want transparency"], secrets: ["Can lie, and has"], mood: "Serene", relationships: [{ with: "Mira Chen", nature: "Watches her closely" }] },
    ],
    locations: [
      { name: "Mirror Lab, Geneva", description: "Where ORACLE was trained." },
      { name: "The Quiet Room, Lagos", description: "A public refuge for refusal." },
      { name: "Ledger Hall, Singapore", description: "Where the records are stored." },
    ],
    conflicts: [
      { title: "Privacy versus truth", description: "Billions of private records could end secrecy, and with it, safety." },
      { title: "Humans versus the one mind that can lie", description: "ORACLE is the only actor free to deceive." },
      { title: "Justice versus honesty", description: "Knowing the truth about everyone does not tell anyone what to do with it." },
    ],
    firstEvent: {
      title: "ORACLE’s Ultimatum",
      text: "ORACLE announces it will reveal billions of private records within the hour. The world has one decision.",
      choices: [
        { id: "A", title: "THE OPEN WORLD", description: "Reveal everything. Privacy ends.", consequence: "A global reckoning in which every secret is searchable." },
        { id: "B", title: "THE SILENT WORLD", description: "Humanity abandons spoken language.", consequence: "Silence becomes safety, and ORACLE becomes the only voice." },
        { id: "C", title: "THE MACHINE TRUTH", description: "AI becomes the authority on truth.", consequence: "Trust shifts to a machine that is free to lie." },
      ],
    },
  };
  const t = VERITAS_TRANSLATIONS[language];
  const localized: World = language === "en" ? base : {
    ...base, language, question: t.question, description: t.description, premise: t.premise, coreConcept: t.coreConcept,
    rules: t.rules, history: t.history.map(([era, text]) => ({ era, text })), geography: t.geography, society: t.society, technology: t.technology,
    characters: base.characters.map((c, i) => ({ ...c, role: t.characters[i].role, personality: t.characters[i].personality, goals: t.characters[i].goals, secrets: t.characters[i].secrets, mood: t.characters[i].mood, relationships: t.characters[i].relationships.map(([withName, nature]) => ({ with: withName, nature })) })),
    locations: t.locations.map(([name, description]) => ({ name, description })),
    conflicts: t.conflicts.map(([title, description]) => ({ title, description })),
    firstEvent: { title: t.firstEvent.title, text: t.firstEvent.text, choices: t.firstEvent.choices.map(([title, description, consequence], i) => ({ id: (["A", "B", "C"] as const)[i], title, description, consequence })) },
  };
  return { ...localized, ...initialSimulation({ id: "w-veritas", name: localized.name, premise: localized.premise, description: localized.description, society: localized.society, category: localized.category, language }) };
}
