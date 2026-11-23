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
  }[];
  is_ending: boolean;
  ending_summary: string;
  ending_title?: string | null;
  ending_quote?: string | null;
}

export const TurnAIResponseSchema: z.ZodType<TurnAIResponse> = z.object({
  narrative: z.string().trim().min(1).max(4000),
  is_paradox: z.boolean(),
  paradox_reason: z.string().max(1000),
  stats_delta: z.object({
    order: z.number().int().min(-10).max(10),
    trust: z.number().int().min(-10).max(10),
    chaos: z.number().int().min(-10).max(10),
  }),
  meme: z.object({
    meme_id: z.string().trim().min(1).max(100),
    caption: z.string().trim().min(1).max(500),
  }),
  next_cards: z.array(z.object({
    id: z.string().trim().min(1).max(40),
    title: z.string().trim().min(1).max(160),
    description: z.string().trim().min(1).max(500),
  })).length(3),
  is_ending: z.boolean(),
  ending_summary: z.string().max(2000),
  ending_title: z.union([z.string().trim().max(200), z.null()]).optional(),
  ending_quote: z.union([z.string().trim().max(500), z.null()]).optional(),
});
