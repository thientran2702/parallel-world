import type { Locale } from "./locales";

const count = (s: string, re: RegExp) => (s.match(re) ?? []).length;
const VI = /[ăâđêôơưàáạảãằắặẳẵầấậẩẫèéẹẻẽềếệểễìíịỉĩòóọỏõồốộổỗờớợởỡùúụủũừứựửữỳýỵỷỹ]/gi;

/** Heuristic guard: does this text look like it is written in `locale`? Used to reject AI replies in the wrong language. */
export function looksLike(text: string, locale: Locale): boolean {
  const letters = count(text, /\p{L}/gu);
  if (letters < 10) return true;
  const han = count(text, /\p{Script=Han}/gu), kana = count(text, /[\p{Script=Hiragana}\p{Script=Katakana}]/gu), hangul = count(text, /\p{Script=Hangul}/gu), latin = count(text, /\p{Script=Latin}/gu);
  switch (locale) {
    case "zh": return han / letters >= 0.3 && kana < 3 && hangul < 3;
    case "ja": return kana >= 5 && (han + kana) / letters >= 0.3;
    case "ko": return hangul / letters >= 0.3;
    case "vi": return latin / letters >= 0.8 && count(text, VI) >= 3;
    default: return latin / letters >= 0.8 && count(text, VI) < 3;
  }
}
