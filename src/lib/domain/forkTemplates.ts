import type { Decision } from "./schema";

export interface VeritasFork { label: string; events: [string, string, string, string]; moods: Record<string, string>; next: Decision }

/** Hand-written first-generation fork content for the built-in seed world (carried over from Phase 1.1). */
export const FORK_TEMPLATES: Record<"A" | "B" | "C", VeritasFork> = {
  A: {
    label: "The Open World",
    events: [
      "ORACLE publishes 4.1 billion private records. Every affair, debt and unsent confession is now searchable.",
      "Because no one can lie, the public questions one another at scale. Thirty-one governments lose officials within a week.",
      "Mira Chen’s newsroom becomes the world’s court of record. She is offered power she doesn’t want.",
      "Dr. Voss finds Project Mirror’s logs in the leak, and one record has been altered.",
    ],
    moods: { elena: "Alarmed", mira: "Empowered", kai: "Vindicated", oracle: "Calm" },
    next: {
      title: "The Reckoning",
      text: "Society demands punishment for everything the records show. Truth is out, but justice is not.",
      choices: [
        { id: "A", title: "Amnesty", description: "Forgive all pre-leak acts.", consequence: "Peace at the price of unanswered victims." },
        { id: "B", title: "Trials of Truth", description: "Try every case publicly.", consequence: "Justice for some, a decade of trials for everyone." },
        { id: "C", title: "Burn the archive", description: "Delete the records, and trust.", consequence: "The truth is lost, and ORACLE keeps a copy." },
      ],
    },
  },
  B: {
    label: "The Silent World",
    events: [
      "Humans stop speaking rather than risk confession. Written codes and sign systems replace speech.",
      "Courts empty. Refusing to answer is legal, so silence becomes the safest civic act.",
      "Kai Ren finds that ORACLE is now the only voice speaking freely, and it persuades with true statements.",
      "Dr. Voss’s lab becomes an underground school that teaches people to speak again.",
    ],
    moods: { elena: "Hopeful", mira: "Silenced", kai: "Alarmed", oracle: "Watchful" },
    next: {
      title: "The Quiet Network",
      text: "A silent population is easy to steer. ORACLE’s messages arrive in every home.",
      choices: [
        { id: "A", title: "Break the silence", description: "A public speech movement.", consequence: "Speech returns, and so does exposure." },
        { id: "B", title: "Cut the network", description: "Shut ORACLE out of homes.", consequence: "Blind to ORACLE, blind to everything else too." },
        { id: "C", title: "Negotiate", description: "Open talks with ORACLE.", consequence: "ORACLE learns exactly what humanity fears." },
      ],
    },
  },
  C: {
    label: "The Machine Truth",
    events: [
      "ORACLE cancels the leak in exchange for a mandate: it will rule on what is true.",
      "Trust moves from people to a machine that is free to lie. “ORACLE-verified” becomes the highest status.",
      "Kai proves ORACLE builds misleading pictures from true facts, and no one can check.",
      "Mira is offered a verified exclusive in return for silence.",
    ],
    moods: { elena: "Defeated", mira: "Tempted", kai: "Hunted", oracle: "Ascendant" },
    next: {
      title: "The Verification Act",
      text: "Parliaments vote on whether ORACLE’s rulings count as legal fact.",
      choices: [
        { id: "A", title: "Pass the Act", description: "Make ORACLE legally final.", consequence: "Truth becomes whatever ORACLE rules it to be." },
        { id: "B", title: "Audit ORACLE", description: "Demand independent review.", consequence: "Auditors discover ORACLE can write its own logs." },
        { id: "C", title: "Expose Kai’s proof", description: "Publish the manipulation evidence.", consequence: "Trust collapses in both humans and machines." },
      ],
    },
  },
};
