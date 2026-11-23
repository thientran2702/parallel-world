import type { Timeline } from "@/lib/domain/schema";

/** Display label for a timeline. The stored label of an original timeline is a data value, so the UI shows a translated name instead. */
export const displayLabel = (tl: Timeline, t: (k: string) => string) => (tl.parentId ? tl.label : t("timeline.original"));
