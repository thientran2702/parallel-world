import type { Locale } from "../i18n/locales";

export interface SurvivalMetrics { order: number; freedom: number; trust: number; chaos: number }
export interface SimulationSnapshot { metrics: SurvivalMetrics; veritasDeviation: number; butterflyNews: string[] }
export const VERITAS_BASELINE: SurvivalMetrics = { order: 68, freedom: 52, trust: 64, chaos: 32 };
const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));
const hash = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
const distance = (m: SurvivalMetrics) => (Math.abs(m.order - VERITAS_BASELINE.order) + Math.abs(m.freedom - VERITAS_BASELINE.freedom) + Math.abs(m.trust - VERITAS_BASELINE.trust) + Math.abs(m.chaos - VERITAS_BASELINE.chaos)) / 4;
export const deviationFromVeritas = (m: SurvivalMetrics) => clamp(distance(m));

const NEWS: Record<Locale, { initial: [string, string, string]; choice: [string, string, string]; signals: string[] }> = {
  en: { initial: ["Institutions begin adapting to the world's defining rule.", "Communities report the first unexpected social consequences.", "Analysts warn that today's small changes may reshape the next generation."], choice: ["The decision '{choice}' shifts the balance of power.", "A second-order effect emerges: {effect}.", "Observers report growing pressure on {metric} as the timeline diverges."], signals: ["local councils", "public trust", "civil liberties", "social stability"] },
  vi: { initial: ["Các thể chế bắt đầu thích nghi với quy luật định hình thế giới này.", "Cộng đồng ghi nhận những hệ quả xã hội bất ngờ đầu tiên.", "Các nhà phân tích cảnh báo những thay đổi nhỏ hôm nay có thể định hình thế hệ mai sau."], choice: ["Quyết định '{choice}' làm thay đổi cán cân quyền lực.", "Một hệ quả dây chuyền xuất hiện: {effect}.", "Các quan sát viên ghi nhận áp lực gia tăng lên {metric} khi dòng thời gian rẽ hướng."], signals: ["chính quyền địa phương", "niềm tin công chúng", "quyền tự do dân sự", "ổn định xã hội"] },
  zh: { initial: ["各机构开始适应这个世界的核心规则。", "各社区报告了最初的意外社会后果。", "分析人士警告，今天的小变化可能重塑下一代。"], choice: ["“{choice}”这一决定改变了权力平衡。", "连锁效应随之出现：{effect}。", "随着时间线分岔，观察者发现{metric}承受着更大压力。"], signals: ["地方议会", "公众信任", "公民自由", "社会稳定"] },
  ja: { initial: ["各制度は、この世界を形作るルールへの適応を始めた。", "各地で最初の予想外な社会的影響が報告されている。", "専門家は、今日の小さな変化が次世代を左右すると警告する。"], choice: ["「{choice}」という決断が権力の均衡を変える。", "二次的な影響が現れた。{effect}。", "時間軸が分岐するなか、{metric}への圧力が高まっている。"], signals: ["地方評議会", "社会の信頼", "市民の自由", "社会の安定"] },
  ko: { initial: ["각 제도는 이 세계를 규정하는 규칙에 적응하기 시작한다.", "지역사회에서 예상치 못한 첫 사회적 여파가 보고된다.", "분석가들은 오늘의 작은 변화가 다음 세대를 바꿀 수 있다고 경고한다."], choice: ["'{choice}' 결정이 권력의 균형을 바꾼다.", "연쇄 효과가 나타난다: {effect}.", "시간선이 갈라지면서 {metric}에 대한 압력이 커지고 있다."], signals: ["지역 의회", "대중의 신뢰", "시민의 자유", "사회 안정"] },
};
const fill = (s: string, p: Record<string, string>) => s.replace(/\{(\w+)\}/g, (_, k) => p[k] ?? "");

export function initialSimulation(input: { id?: string; name: string; premise: string; description: string; society: string; category?: string; language?: Locale }): SimulationSnapshot {
  const language = input.language ?? "en", text = `${input.name} ${input.premise} ${input.description} ${input.society}`.toLowerCase();
  const h = hash(text), has = (...terms: string[]) => terms.some((x) => text.includes(x));
  const metrics: SurvivalMetrics = {
    order: clamp(48 + (has("law", "order", "trật tự", "quy tắc", "질서", "秩序") ? 22 : 0) + h % 13 - 6),
    freedom: clamp(48 + (has("freedom", "tự do", "liberty", "自由", "자유") ? 22 : 0) - (has("control", "kiểm soát", "통제", "控制") ? 15 : 0) + (h >>> 3) % 13 - 6),
    trust: clamp(48 + (has("trust", "niềm tin", "honesty", "truth", "信頼", "信任", "신뢰") ? 22 : 0) + (h >>> 6) % 13 - 6),
    chaos: clamp(30 + (has("chaos", "chaos", "hỗn loạn", "collapse", "混乱", "혼란") ? 30 : 0) + (h >>> 9) % 17),
  };
  if (input.id === "w-veritas") Object.assign(metrics, VERITAS_BASELINE);
  return { metrics, veritasDeviation: input.id === "w-veritas" ? 0 : deviationFromVeritas(metrics), butterflyNews: NEWS[language].initial.slice(0, 2) };
}

export function advanceSimulation(parent: SimulationSnapshot, choice: { id: string; title: string; description: string; consequence: string }, context: { language?: Locale; depth?: number; eventText?: string } = {}): SimulationSnapshot {
  const language = context.language ?? "en", T = NEWS[language], signal = `${choice.title} ${choice.description} ${choice.consequence} ${context.eventText ?? ""}`.toLowerCase();
  const has = (...terms: string[]) => terms.some((x) => signal.includes(x));
  const sign = choice.id === "A" ? 1 : choice.id === "B" ? -1 : 0;
  const delta: SurvivalMetrics = {
    order: (has("law", "authority", "rule", "trật tự", "chính quyền", "권위", "秩序") ? 10 : 0) + sign * 3,
    freedom: (has("freedom", "privacy", "silence", "tự do", "riêng tư", "im lặng", "自由", "침묵") ? 11 : 0) - (has("control", "authority", "kiểm soát", "quyền lực", "통제", "권위") ? 12 : 0) - sign * 2,
    trust: (has("trust", "truth", "honesty", "niềm tin", "sự thật", "신뢰", "真実") ? 9 : 0) - (has("lie", "manipulat", "betray", "dối", "thao túng", "배신", "欺瞞") ? 12 : 0) + (choice.id === "B" ? -3 : 2),
    chaos: (has("collapse", "crisis", "leak", "protest", "sụp đổ", "khủng hoảng", "混乱", "붕괴") ? 14 : 0) + (choice.id === "A" ? 5 : choice.id === "B" ? 2 : 0) - (has("stability", "stabil", "ổn định", "안정", "安定") ? 8 : 0),
  };
  // Small deterministic perturbation keeps distinct forks distinguishable without arbitrary rerolls.
  const h = hash(`${choice.id}:${choice.title}:${context.depth ?? 0}`);
  delta.order += h % 5 - 2; delta.freedom += (h >>> 3) % 5 - 2; delta.trust += (h >>> 6) % 5 - 2; delta.chaos += (h >>> 9) % 5 - 2;
  const metrics: SurvivalMetrics = { order: clamp(parent.metrics.order + delta.order), freedom: clamp(parent.metrics.freedom + delta.freedom), trust: clamp(parent.metrics.trust + delta.trust), chaos: clamp(parent.metrics.chaos + delta.chaos) };
  const effect = context.eventText?.slice(0, 90) || choice.consequence.slice(0, 90);
  const metric = metrics.chaos > 65 ? T.signals[3] : metrics.trust < 40 ? T.signals[1] : metrics.freedom < 40 ? T.signals[2] : T.signals[0];
  const butterflyNews = [fill(T.choice[0], { choice: choice.title, effect, metric }), fill(T.choice[1], { choice: choice.title, effect, metric }), fill(T.choice[2], { choice: choice.title, effect, metric })];
  return { metrics, veritasDeviation: deviationFromVeritas(metrics), butterflyNews };
}

export function defaultTimelineSimulation(world: SimulationSnapshot, language: Locale): SimulationSnapshot {
  return { metrics: { ...world.metrics }, veritasDeviation: world.veritasDeviation, butterflyNews: NEWS[language].initial.slice(0, 2) };
}
