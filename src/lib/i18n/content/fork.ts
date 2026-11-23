import type { Locale } from "../locales";

/** Strings written INTO timelines (world content), so they follow the world's language, not the UI language. Placeholders: {choice} {desc} {cons} {c0} {c1}. */
export interface ForkText {
  choicePrefix: string; premiseEvent: string; unresolved: string; titles: [string, string, string, string];
  consequence: string; society: [string, string, string, string]; reaction: string; conflict: string;
  next: [string, string][]; choices: [string, string, string][]; moods: [string, string]; notes: [string, string];
}

const en: ForkText = {
  choicePrefix: "Choice: ", premiseEvent: "Premise established", unresolved: "Unresolved", titles: ["Consequence", "Society", "Character reaction", "New conflict"],
  consequence: "The decision “{choice}” takes effect: {desc} {cons}",
  society: ["Public opinion splits. Cities divide into those who adapt and those who resist.", "Old institutions lose trust, and new ones form around the choice.", "Schools, markets and courts rewrite their habits to fit the new reality.", "A generation grows up that has never known the old way."],
  reaction: "{c0} is shaken by the choice. {c1} sees an opening.", conflict: "A faction forms to reverse “{choice}”, and its leader has a claim to the old rules.",
  next: [["The Backlash", "Opponents organize, and someone is willing to break the rules."], ["The Price", "The choice has a cost no one budgeted for."], ["The Stranger", "An outsider arrives with proof that the premise has a deeper cause."]],
  choices: [["Double down", "Commit further and accept the cost.", "The change deepens and its opponents harden."], ["Compromise", "Negotiate with the opposition.", "A fragile settlement that satisfies no one fully."], ["Reverse course", "Undo what can be undone.", "Some damage is permanent and trust is lost."]],
  moods: ["Shaken", "Emboldened"], notes: ["Shaken by “{choice}”.", "Saw an opening after “{choice}”."],
};
const vi: ForkText = {
  choicePrefix: "Lựa chọn: ", premiseEvent: "Tiền đề được xác lập", unresolved: "Chưa có lời giải", titles: ["Hệ quả", "Xã hội", "Phản ứng của nhân vật", "Xung đột mới"],
  consequence: "Quyết định “{choice}” có hiệu lực: {desc} {cons}",
  society: ["Dư luận chia rẽ. Các thành phố tách thành những người thích nghi và những người phản kháng.", "Các thể chế cũ mất lòng tin, còn những thể chế mới hình thành quanh lựa chọn này.", "Trường học, chợ búa và tòa án viết lại thói quen của mình cho phù hợp với thực tại mới.", "Một thế hệ lớn lên mà chưa từng biết đến lối sống cũ."],
  reaction: "{c0} chấn động trước lựa chọn này. {c1} nhìn thấy một cơ hội.", conflict: "Một phe hình thành để đảo ngược “{choice}”, và thủ lĩnh của họ viện đến những quy tắc cũ.",
  next: [["Phản ứng dữ dội", "Những người phản đối tổ chức lại, và có kẻ sẵn sàng phá vỡ quy tắc."], ["Cái giá phải trả", "Lựa chọn này có một cái giá mà không ai tính trước."], ["Người lạ", "Một người ngoài cuộc xuất hiện cùng bằng chứng rằng tiền đề này có nguyên nhân sâu xa hơn."]],
  choices: [["Tiến sâu hơn", "Dấn thêm và chấp nhận cái giá.", "Thay đổi ăn sâu hơn và những người phản đối cứng rắn hơn."], ["Thỏa hiệp", "Thương lượng với phe đối lập.", "Một thỏa thuận mong manh không làm hài lòng ai trọn vẹn."], ["Quay đầu", "Hoàn tác những gì còn có thể.", "Một số tổn hại là vĩnh viễn và lòng tin đã mất."]],
  moods: ["Chấn động", "Được tiếp thêm dũng khí"], notes: ["Chấn động trước “{choice}”.", "Nhìn thấy cơ hội sau “{choice}”."],
};
const zh: ForkText = {
  choicePrefix: "选择：", premiseEvent: "前提确立", unresolved: "悬而未决", titles: ["后果", "社会", "角色反应", "新的冲突"],
  consequence: "「{choice}」这一决定开始生效：{desc}{cons}",
  society: ["舆论分裂，城市分成了适应者与抵抗者。", "旧机构失去信任，新的机构围绕这一选择形成。", "学校、市场和法庭都改写了自己的习惯，以适应新的现实。", "一代从未见过旧方式的人成长起来。"],
  reaction: "{c0}被这一选择震撼，{c1}则看到了机会。", conflict: "一个派系成立，要推翻「{choice}」，其领袖声称自己继承了旧有的规则。",
  next: [["强烈反弹", "反对者组织起来，有人愿意打破规则。"], ["代价", "这一选择带来了无人预料的代价。"], ["陌生人", "一位外来者带着证据出现，证明这个前提背后另有更深的原因。"]],
  choices: [["加倍投入", "进一步投入并接受代价。", "改变更加深入，反对者也更加强硬。"], ["妥协", "与反对派谈判。", "达成一个脆弱的协议，没有人完全满意。"], ["回头", "撤销一切还能撤销的。", "有些损害无法挽回，信任已经丧失。"]],
  moods: ["震撼", "受到鼓舞"], notes: ["被「{choice}」所震撼。", "在「{choice}」之后看到了机会。"],
};
const ja: ForkText = {
  choicePrefix: "選択：", premiseEvent: "前提の確立", unresolved: "未解決", titles: ["結果", "社会", "キャラクターの反応", "新たな対立"],
  consequence: "「{choice}」という決断が効力を持ち始める。{desc}{cons}",
  society: ["世論が割れる。都市は適応する者と抵抗する者に分かれていく。", "古い制度は信頼を失い、この選択を軸に新しい制度が生まれる。", "学校、市場、裁判所が、新しい現実に合わせて習慣を書き換える。", "古いやり方を知らない世代が育っていく。"],
  reaction: "{c0}はこの選択に動揺し、{c1}は好機を見いだす。", conflict: "「{choice}」を覆そうとする派閥が生まれ、その指導者は古い規則に拠って正当性を主張する。",
  next: [["反発", "反対派が組織化し、規則を破ることもいとわない者が現れる。"], ["代償", "この選択には、誰も見込んでいなかった代償がある。"], ["来訪者", "前提の裏にはもっと深い原因があるという証拠を携えて、部外者が現れる。"]],
  choices: [["さらに突き進む", "さらに踏み込み、代償を受け入れる。", "変化は深まり、反対派はより頑なになる。"], ["妥協する", "反対派と交渉する。", "誰も完全には満足しない、もろい合意が生まれる。"], ["引き返す", "取り消せるものは取り消す。", "一部の損害は取り返しがつかず、信頼は失われる。"]],
  moods: ["動揺", "奮い立つ"], notes: ["「{choice}」に動揺した。", "「{choice}」の後に好機を見いだした。"],
};
const ko: ForkText = {
  choicePrefix: "선택: ", premiseEvent: "전제 확립", unresolved: "미해결", titles: ["결과", "사회", "등장인물의 반응", "새로운 갈등"],
  consequence: "“{choice}” 결정이 효력을 발휘한다. {desc} {cons}",
  society: ["여론이 갈라진다. 도시는 적응하는 사람과 저항하는 사람으로 나뉜다.", "낡은 제도는 신뢰를 잃고, 이 선택을 중심으로 새로운 제도가 생겨난다.", "학교, 시장, 법원이 새로운 현실에 맞춰 관행을 고쳐 쓴다.", "옛 방식을 모르는 세대가 자라난다."],
  reaction: "{c0}은(는) 이 선택에 충격을 받고, {c1}은(는) 기회를 본다.", conflict: "“{choice}”를 되돌리려는 파벌이 생기고, 그 지도자는 옛 규칙에 기대어 정당성을 주장한다.",
  next: [["반발", "반대자들이 조직되고, 규칙을 깨뜨리는 것도 마다하지 않는 이가 나타난다."], ["대가", "이 선택에는 아무도 예상하지 못한 대가가 따른다."], ["낯선 사람", "전제 뒤에 더 깊은 원인이 있다는 증거를 들고 외부인이 나타난다."]],
  choices: [["더 밀어붙인다", "더 깊이 헌신하고 대가를 감수한다.", "변화는 깊어지고 반대자들은 더 완강해진다."], ["타협한다", "반대 세력과 협상한다.", "누구도 완전히 만족하지 못하는 위태로운 합의가 이뤄진다."], ["되돌린다", "되돌릴 수 있는 것은 되돌린다.", "일부 피해는 영구적이고 신뢰는 무너진다."]],
  moods: ["충격", "용기를 얻음"], notes: ["“{choice}”에 충격을 받았다.", "“{choice}” 이후 기회를 보았다."],
};
export const FORK: Record<Locale, ForkText> = { en, vi, zh, ja, ko };
export const fill = (s: string, p: Record<string, string>) => s.replace(/\{(\w+)\}/g, (m, k) => p[k] ?? m);
