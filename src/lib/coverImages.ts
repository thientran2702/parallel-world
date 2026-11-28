export type CoverTheme =
  | "cyberpunk_ai"
  | "sky_gravity"
  | "glamour_spotlight"
  | "modern_city"
  | "mystery_mind"
  | "scifi_space"
  | "time_clockwork"
  | "nature_ecology"
  | "ocean_deep"
  | "apocalypse_ruins"
  | "fantasy_magic"
  | "festival_society";

export interface CoverContext {
  title?: unknown;
  description?: unknown;
  premise?: unknown;
  genre?: unknown;
  tone?: unknown;
  existingUrl?: unknown;
  cover_image_url?: unknown;
  id?: unknown;
  locked_rules?: unknown;
  rules?: unknown;
}

const image = (photoId: string) =>
  `https://images.unsplash.com/${photoId}?auto=format&fit=crop&w=1200&q=85`;

export const COVER_IMAGES: Record<CoverTheme, readonly string[]> = {
  cyberpunk_ai: [
    image("photo-1518770660439-4636190af475"),
    image("photo-1485827404703-89b55fcc595e"),
    image("photo-1535223289827-42f1e9919769"),
    image("photo-1519389950473-47ba0277781c"),
    image("photo-1526374965328-7f61d4dc18c5"),
  ],
  sky_gravity: [
    image("photo-1500530855697-b586d89ba3ee"),
    image("photo-1464822759023-fed622ff2c3b"),
    image("photo-1470770841072-f978cf4d019e"),
    image("photo-1507525428034-b723cf961d3e"),
    image("photo-1518837695005-2083093ee35b"),
  ],
  glamour_spotlight: [
    image("photo-1492684223066-81342ee5ff30"),
    image("photo-1524504388940-b1c1722653e1"),
    image("photo-1534528741775-53994a69daeb"),
    image("photo-1500648767791-00dcc994a43e"),
    image("photo-1529139574466-a303027c1d8b"),
  ],
  modern_city: [
    image("photo-1486406146926-c627a92ad1ab"),
    image("photo-1497366754035-f200968a6e72"),
    image("photo-1480714378408-67cf0d13bc1b"),
    image("photo-1519501025264-65ba15a82390"),
    image("photo-1497366216548-37526070297c"),
  ],
  mystery_mind: [
    image("photo-1500534314209-a25ddb2bd429"),
    image("photo-1518709594023-6eab9bab7b23"),
    image("photo-1519608487953-e999c86e7455"),
    image("photo-1518709268805-4e9042af9f23"),
    image("photo-1519681393784-d120267933ba"),
  ],
  scifi_space: [
    image("photo-1446776811953-b23d57bd21aa"),
    image("photo-1462331940025-496dfbfc7564"),
    image("photo-1451187580459-43490279c0fa"),
    image("photo-1464802686167-b939a6910659"),
    image("photo-1534796636912-3b95b3ab5986"),
  ],
  time_clockwork: [
    image("photo-1501139083538-0139583c060f"),
    image("photo-1495364141860-b315b2f8d1ce"),
    image("photo-1508057198894-247b23fe5ade"),
    image("photo-1509042239860-f550ce710b93"),
    image("photo-1481026469463-66327c86e544"),
  ],
  nature_ecology: [
    image("photo-1448375240586-882707db888b"),
    image("photo-1441974231531-c6227db76b6e"),
    image("photo-1500534623283-312aade485b7"),
    image("photo-1511497584788-876760111969"),
    image("photo-1472396961693-142e6e269027"),
  ],
  ocean_deep: [
    image("photo-1469474968028-56623f02e42e"),
    image("photo-1473116763249-2faaef81ccda"),
    image("photo-1500375592092-40eb2168fd21"),
    image("photo-1498623116890-37e912163d5d"),
    image("photo-1505118380757-91f5f5632de0"),
  ],
  apocalypse_ruins: [
    image("photo-1530789253388-582c481c54b0"),
    image("photo-1509316785289-025f5b846b35"),
    image("photo-1541971875077-8f970d573be6"),
    image("photo-1527489377706-5bf97e608852"),
    image("photo-1473580044384-7ba9967e16a0"),
  ],
  fantasy_magic: [
    image("photo-1518005020951-eccb494ad742"),
    image("photo-1534447677768-be436bb09401"),
    image("photo-1518709594023-6eab9bab7b23"),
    image("photo-1518837695005-2083093ee35b"),
    image("photo-1511497584788-876760111969"),
  ],
  festival_society: [
    image("photo-1514525253161-7a46d19cd819"),
    image("photo-1533174072545-7a4b6ad7a6c3"),
    image("photo-1506157786151-b8491531f063"),
    image("photo-1511795409834-ef04bbd61622"),
    image("photo-1501386761578-eac5c94b800a"),
  ],
};

export const COVER_GRADIENTS: Record<CoverTheme, string> = {
  cyberpunk_ai: "linear-gradient(135deg,#071d32,#9c2b66)",
  sky_gravity: "linear-gradient(135deg,#87c8ed,#263d79)",
  glamour_spotlight: "linear-gradient(135deg,#35123f,#d94683)",
  modern_city: "linear-gradient(135deg,#1f2a44,#5b6f95)",
  mystery_mind: "linear-gradient(135deg,#1c1738,#7c4f79)",
  scifi_space: "linear-gradient(135deg,#090b28,#59438f)",
  time_clockwork: "linear-gradient(135deg,#3a2b22,#9c7a55)",
  nature_ecology: "linear-gradient(135deg,#1d4d39,#83a86b)",
  ocean_deep: "linear-gradient(135deg,#083a59,#20a39e)",
  apocalypse_ruins: "linear-gradient(135deg,#4b3828,#b06f52)",
  fantasy_magic: "linear-gradient(135deg,#3a1c67,#8f67b6)",
  festival_society: "linear-gradient(135deg,#5d1f55,#e08b55)",
};

function valueText(value: unknown, depth = 0): string {
  if (typeof value === "string") return value.normalize("NFC").toLowerCase();
  if (depth > 5) return "";
  if (Array.isArray(value)) return value.map((item) => valueText(item, depth + 1)).join(" ");
  if (value && typeof value === "object") {
    return Object.values(value).map((item) => valueText(item, depth + 1)).join(" ");
  }
  return "";
}

function stableIndex(value: string, length: number): number {
  let hash = 7;
  for (let i = 0; i < value.length; i++) hash = (hash * 31 + value.charCodeAt(i)) >>> 0;
  return hash % length;
}

function hasAny(text: string, phrases: readonly string[]): boolean {
  return phrases.some((phrase) => {
    if (phrase === "ai") return /(^|[^\p{L}\p{N}])ai([^\p{L}\p{N}]|$)/u.test(text);
    return text.includes(phrase);
  });
}

function normalizedContext(context: CoverContext): string {
  return [
    context.title,
    context.description,
    context.premise,
    context.locked_rules,
    context.rules,
  ].map(valueText).join(" ");
}

export function getContextualCoverTheme(context: CoverContext): CoverTheme {
  const text = normalizedContext(context);

  if (hasAny(text, ["cơ khí", "người máy", "robot", "máy móc", "xâm chiếm", "ai", "trí tuệ nhân tạo", "cyberpunk", "artificial intelligence"])) return "cyberpunk_ai";
  if (hasAny(text, ["trọng lực", "bồng bềnh", "bay", "mây", "bầu trời", "khinh khí cầu", "gravity", "floating", "cloud", "sky"])) return "sky_gravity";
  if (hasAny(text, ["đẹp trai", "gương mặt", "nhan sắc", "ngoại hình", "người nổi tiếng", "ngôi sao", "mọi người", "spotlight", "celebrity"])) return "glamour_spotlight";
  if (hasAny(text, ["tập đoàn", "công ty", "văn phòng", "thành phố", "đô thị", "corporation", "company", "office", "city"])) return "modern_city";
  if (hasAny(text, ["sự thật", "lời nói dối", "bí ẩn", "tâm trí", "ảo giác", "phát sáng", "siêu nhiên", "mystery", "mind", "truth", "lie"])) return "mystery_mind";
  if (hasAny(text, ["thiên thạch", "vũ trụ", "hành tinh", "trạm không gian", "ngoài hành tinh", "meteor", "space", "planet"])) return "scifi_space";
  if (hasAny(text, ["thời gian", "đồng hồ", "vòng lặp", "quá khứ", "tương lai", "time", "clock", "time loop"])) return "time_clockwork";
  if (hasAny(text, ["thiên nhiên", "rừng", "sinh vật", "khí hậu", "nature", "forest", "ecology", "climate"])) return "nature_ecology";
  if (hasAny(text, ["đại dương", "biển cả", "thủy triều", "dưới nước", "ocean", "sea", "tide", "underwater"])) return "ocean_deep";
  if (hasAny(text, ["tận thế", "tàn tích", "hoang mạc", "sinh tồn", "apocalypse", "ruins", "survival", "wasteland"])) return "apocalypse_ruins";
  if (hasAny(text, ["phép thuật", "cổ tích", "lâu đài", "kỳ ảo", "fantasy", "magic", "castle", "dragon"])) return "fantasy_magic";
  if (hasAny(text, ["lễ hội", "đám đông", "cộng đồng", "văn hóa", "chợ phiên", "festival", "community", "society", "culture"])) return "festival_society";

  const rules = context.rules && typeof context.rules === "object" && !Array.isArray(context.rules)
    ? context.rules as Record<string, unknown>
    : {};
  const genre = valueText(context.genre ?? rules.genre);
  if (/fantasy|giả tưởng/.test(genre)) return "fantasy_magic";
  if (/science|khoa học|dystopian|phản địa/.test(genre)) return "scifi_space";
  if (/horror|kinh dị/.test(genre)) return "apocalypse_ruins";
  if (/mystery|bí ẩn|surreal|siêu thực/.test(genre)) return "mystery_mind";
  if (/glamour|celebrity/.test(genre)) return "glamour_spotlight";

  const tone = valueText(context.tone ?? rules.tone ?? rules.tones);
  if (/dark|u tối|grim|khắc nghiệt/.test(tone)) return "mystery_mind";
  if (/hopeful|hy vọng/.test(tone)) return "nature_ecology";
  return "modern_city";
}

export function getContextualCoverImage(context: CoverContext): string {
  const theme = getContextualCoverTheme(context);
  const images = COVER_IMAGES[theme];
  const seed = valueText(context.id) || [
    context.title,
    context.description,
    context.premise,
  ].map(valueText).join("|") || theme;
  return images[stableIndex(seed, images.length)];
}

export function assignUniqueCoverImages<T extends CoverContext>(
  items: readonly T[],
): Array<T & { coverImageUrl: string; coverTheme: CoverTheme }> {
  const used = new Set<string>();
  const allImages = Object.values(COVER_IMAGES).flat();

  return items.map((item, itemIndex) => {
    const theme = getContextualCoverTheme(item);
    const themeImages = COVER_IMAGES[theme];
    const savedImage = typeof item.existingUrl === "string" && item.existingUrl.trim()
      ? item.existingUrl
      : typeof item.cover_image_url === "string" && item.cover_image_url.trim()
        ? item.cover_image_url
        : "";
    const preferredImage = savedImage || getContextualCoverImage(item);
    const seed = valueText(item.id) || `${valueText(item.title)}-${itemIndex}`;
    const start = stableIndex(seed, themeImages.length);
    const candidates = [
      preferredImage,
      ...themeImages.slice(start),
      ...themeImages.slice(0, start),
      ...allImages,
    ];
    let coverImageUrl = candidates.find((candidate) => candidate && !used.has(candidate));

    if (!coverImageUrl) {
      coverImageUrl = `${themeImages[start]}&pw-card=${encodeURIComponent(seed)}-${itemIndex}`;
    }

    used.add(coverImageUrl);
    return { ...item, coverImageUrl, coverTheme: theme };
  });
}
