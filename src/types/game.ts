import { z } from "zod";

export interface TurnAIResponse {
  narrative: string;
  is_paradox: boolean;
  paradox_reason: string;
  stats_delta: {
    order: number;
    trust: number;
    chaos: number;
  };
  meme: {
    meme_id: string;
    caption: string;
  };
  next_cards: {
    id: string;
    title: string;
    description: string;
    risk: "low" | "medium" | "high";
  }[];
  is_ending: boolean;
  ending_summary: string;
  ending_title?: string | null;
  ending_quote?: string | null;
}

const StatDeltaSchema = z.number().int().min(-28).max(28).refine((value) => Math.abs(value) >= 12);

export const TurnAIResponseSchema: z.ZodType<TurnAIResponse> = z.object({
  narrative: z.string().trim().min(1).max(4000),
  is_paradox: z.boolean(),
  paradox_reason: z.string().max(1000),
  stats_delta: z.object({
    order: StatDeltaSchema,
    trust: StatDeltaSchema,
    chaos: StatDeltaSchema,
  }).superRefine((stats, ctx) => {
    if (Object.values(stats).every((value) => value > 0) || Object.values(stats).every((value) => value < 0)) {
      ctx.addIssue({ code: "custom", message: "stat changes must include both gains and losses" });
    }
  }),
  meme: z.object({
    meme_id: z.string().trim().min(1).max(100),
    caption: z.string().trim().min(1).max(500),
  }),
  next_cards: z.array(z.object({
    id: z.string().trim().min(1).max(40),
    title: z.string().trim().min(1).max(160),
    description: z.string().trim().min(1).max(500),
    risk: z.enum(["low", "medium", "high"]),
  })).length(3),
  is_ending: z.boolean(),
  ending_summary: z.string().max(2000),
  ending_title: z.union([z.string().trim().max(200), z.null()]).optional(),
  ending_quote: z.union([z.string().trim().max(500), z.null()]).optional(),
});
