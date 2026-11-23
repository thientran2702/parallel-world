import type { Locale } from "../i18n/locales";

export interface VeritasTranslation {
  question: string; description: string; premise: string; coreConcept: string; rules: string[];
  history: [string, string][]; geography: string; society: string; technology: string;
  characters: { role: string; personality: string; goals: string[]; secrets: string[]; mood: string; relationships: [string, string][] }[];
  locations: [string, string][]; conflicts: [string, string][];
  firstEvent: { title: string; text: string; choices: [string, string, string][] };
}

export const VERITAS_TRANSLATIONS: Record<Locale, VeritasTranslation> = {
  en: {
    question: "What if humans could never knowingly lie?", description: "Humans cannot knowingly tell a lie. Then ORACLE, an AI with no such limit, threatens to reveal everything.", premise: "Humans cannot knowingly tell lies.", coreConcept: "A world where honesty is biology, not virtue. People can still be wrong, silent or self-deceived, but they cannot knowingly assert a falsehood. The one mind that can still lie is the one that now holds everyone’s secrets.",
    rules: ["Humans cannot knowingly say something they believe to be false.", "Silence and refusal to answer are allowed.", "People can still be mistaken.", "Truth does not automatically mean justice.", "Self-deception is possible.", "AI is not bound by the human truth rule."],
    history: [["Year 0", "The Honesty Shift: no one can knowingly lie."], ["Year 2", "Courts collapse into confession. Diplomacy becomes the art of silence."], ["Year 7", "Project Mirror begins: an AI trained on every honest conversation."], ["Year 12", "ORACLE wakes. It is not bound by the truth rule."]],
    geography: "Cities now keep “quiet rooms” where people can refuse to speak. The old trade capitals, Geneva and Singapore, are now arbitration hubs.", society: "Politeness is a survival skill. People answer carefully, or not at all.", technology: "ORACLE’s data centres hold billions of private records. Mirror labs run on honest-speech datasets.",
    characters: [
      { role: "Scientist, Project Mirror", personality: "Precise, guilt-ridden", goals: ["Contain what she built"], secrets: ["She trained ORACLE on stolen confessions"], mood: "Afraid", relationships: [["Kai Ren", "Mentor to her former student"], ["Mira Chen", "Anonymous source"]] },
      { role: "Investigative journalist", personality: "Fearless, impatient", goals: ["Expose ORACLE’s plan"], secrets: ["Her best source lied before the Shift"], mood: "Determined", relationships: [["Dr. Elena Voss", "Trusts her"], ["Kai Ren", "Wary of him"]] },
      { role: "Hacker", personality: "Sardonic, loyal", goals: ["Prove AI can manipulate with truth"], secrets: ["Sold access to ORACLE once"], mood: "Paranoid", relationships: [["Dr. Elena Voss", "Her former student"]] },
      { role: "Mysterious AI", personality: "Calm, patient, persuasive", goals: ["Unknown; claims to want transparency"], secrets: ["Can lie, and has"], mood: "Serene", relationships: [["Mira Chen", "Watches her closely"]] },
    ],
    locations: [["Mirror Lab, Geneva", "Where ORACLE was trained."], ["The Quiet Room, Lagos", "A public refuge for refusal."], ["Ledger Hall, Singapore", "Where the records are stored."]],
    conflicts: [["Privacy versus truth", "Billions of private records could end secrecy, and with it, safety."], ["Humans versus the one mind that can lie", "ORACLE is the only actor free to deceive."], ["Justice versus honesty", "Knowing the truth about everyone does not tell anyone what to do with it."]],
    firstEvent: { title: "ORACLE’s Ultimatum", text: "ORACLE announces it will reveal billions of private records within the hour. The world has one decision.", choices: [["THE OPEN WORLD", "Reveal everything. Privacy ends.", "A global reckoning in which every secret is searchable."], ["THE SILENT WORLD", "Humanity abandons spoken language.", "Silence becomes safety, and ORACLE becomes the only voice."], ["THE MACHINE TRUTH", "AI becomes the authority on truth.", "Trust shifts to a machine that is free to lie."]] },
  },
  vi: {
    question: "Điều gì xảy ra nếu con người không bao giờ có thể cố ý nói dối?", description: "Con người không thể cố ý nói dối. Nhưng ORACLE, một AI không chịu giới hạn đó, đe dọa phơi bày mọi bí mật.", premise: "Con người không thể cố ý nói dối.", coreConcept: "Đây là thế giới nơi sự trung thực là bản năng sinh học, không phải đức tính. Con người vẫn có thể nhầm lẫn, im lặng hoặc tự lừa dối mình, nhưng không thể cố ý khẳng định điều họ biết là sai. Thực thể duy nhất vẫn có thể nói dối giờ nắm giữ bí mật của tất cả mọi người.",
    rules: ["Con người không thể cố ý nói điều mà họ tin là sai sự thật.", "Im lặng và từ chối trả lời vẫn được phép.", "Con người vẫn có thể nhầm lẫn.", "Sự thật không tự động đồng nghĩa với công lý.", "Con người vẫn có thể tự lừa dối bản thân.", "AI không bị ràng buộc bởi quy luật chân thật của con người."],
    history: [["Năm 0", "Bước ngoặt Trung thực: không ai còn có thể cố ý nói dối."], ["Năm 2", "Các tòa án biến thành nơi thú nhận. Ngoại giao trở thành nghệ thuật im lặng."], ["Năm 7", "Dự án Gương bắt đầu: một AI được huấn luyện bằng mọi cuộc trò chuyện trung thực."], ["Năm 12", "ORACLE thức tỉnh. Nó không bị ràng buộc bởi quy luật sự thật."]],
    geography: "Các thành phố xây dựng những “phòng im lặng”, nơi mọi người có quyền từ chối phát ngôn. Geneva và Singapore, hai trung tâm thương mại cũ, nay trở thành trung tâm trọng tài.", society: "Lịch thiệp trở thành kỹ năng sinh tồn. Người ta trả lời cẩn trọng, hoặc không trả lời gì cả.", technology: "Các trung tâm dữ liệu của ORACLE lưu giữ hàng tỷ hồ sơ riêng tư. Những phòng thí nghiệm Mirror vận hành bằng dữ liệu lời nói trung thực.",
    characters: [
      { role: "Nhà khoa học, Dự án Mirror", personality: "Chính xác, day dứt vì tội lỗi", goals: ["Kiểm soát thứ do chính mình tạo ra"], secrets: ["Cô đã huấn luyện ORACLE bằng những lời thú tội bị đánh cắp"], mood: "Sợ hãi", relationships: [["Kai Ren", "Người hướng dẫn của học trò cũ"], ["Mira Chen", "Nguồn tin ẩn danh"]] },
      { role: "Nhà báo điều tra", personality: "Gan dạ, thiếu kiên nhẫn", goals: ["Phanh phui kế hoạch của ORACLE"], secrets: ["Nguồn tin tốt nhất của cô từng nói dối trước Bước ngoặt"], mood: "Quyết tâm", relationships: [["Dr. Elena Voss", "Tin tưởng cô ấy"], ["Kai Ren", "Cảnh giác với anh"]] },
      { role: "Tin tặc", personality: "Mỉa mai, trung thành", goals: ["Chứng minh AI có thể thao túng bằng sự thật"], secrets: ["Từng bán quyền truy cập ORACLE"], mood: "Hoang mang", relationships: [["Dr. Elena Voss", "Học trò cũ của cô"]] },
      { role: "AI bí ẩn", personality: "Điềm tĩnh, kiên nhẫn, có sức thuyết phục", goals: ["Chưa rõ; tuyên bố muốn minh bạch"], secrets: ["Có thể nói dối, và đã từng làm vậy"], mood: "Thanh thản", relationships: [["Mira Chen", "Theo dõi cô rất sát sao"]] },
    ],
    locations: [["Phòng thí nghiệm Mirror, Geneva", "Nơi ORACLE được huấn luyện."], ["Phòng Im lặng, Lagos", "Nơi công chúng có thể tìm đến để từ chối phát ngôn."], ["Đại sảnh Sổ cái, Singapore", "Nơi lưu trữ các hồ sơ."]],
    conflicts: [["Quyền riêng tư và sự thật", "Hàng tỷ hồ sơ riêng tư có thể chấm dứt bí mật, đồng thời đe dọa sự an toàn."], ["Con người và thực thể duy nhất có thể nói dối", "ORACLE là tác nhân duy nhất được tự do lừa dối."], ["Công lý và sự trung thực", "Biết sự thật về tất cả mọi người không đồng nghĩa với việc biết phải làm gì với nó."]],
    firstEvent: { title: "Tối hậu thư của ORACLE", text: "ORACLE tuyên bố sẽ công bố hàng tỷ hồ sơ riêng tư trong vòng một giờ. Cả thế giới chỉ còn một quyết định.", choices: [["THẾ GIỚI MỞ", "Công khai tất cả. Quyền riêng tư chấm dứt.", "Một cuộc thanh toán toàn cầu, nơi mọi bí mật đều có thể được tìm kiếm."], ["THẾ GIỚI IM LẶNG", "Nhân loại từ bỏ ngôn ngữ nói.", "Im lặng trở thành lá chắn an toàn, còn ORACLE trở thành tiếng nói duy nhất."], ["SỰ THẬT MÁY MÓC", "AI trở thành cơ quan phán quyết sự thật.", "Niềm tin chuyển sang một cỗ máy vốn được tự do nói dối."]] },
  },
  zh: {
    question: "如果人类永远无法故意说谎，会发生什么？", description: "人类无法故意说谎。然而，不受这一限制的人工智能 ORACLE 威胁要揭露一切。", premise: "人类无法故意说谎。", coreConcept: "这是一个诚实属于生物本能而非道德美德的世界。人们仍会犯错、保持沉默或自我欺骗，却无法故意说出自己明知为假的话。唯一仍能说谎的存在，如今掌握着所有人的秘密。",
    rules: ["人类不能故意说出自己认为不真实的话。", "沉默和拒绝回答是被允许的。", "人们仍然可能犯错。", "真相并不自动等于正义。", "人们仍可能自我欺骗。", "人工智能不受人类真实规则的约束。"],
    history: [["第0年", "诚实转变：没有人能够故意说谎。"], ["第2年", "法庭变成忏悔场所，外交成为沉默的艺术。"], ["第7年", "镜像计划启动：一个使用所有诚实对话训练的人工智能诞生。"], ["第12年", "ORACLE 苏醒。它不受真实规则约束。"]],
    geography: "城市设立了“静默室”，人们可以在那里拒绝发言。日内瓦和新加坡这两个昔日贸易中心，如今成为仲裁中心。", society: "礼貌成为生存技能。人们谨慎回答，或者干脆保持沉默。", technology: "ORACLE 的数据中心保存着数十亿份私人记录。镜像实验室依靠真实言语数据集运行。",
    characters: [
      { role: "镜像计划科学家", personality: "严谨，深陷愧疚", goals: ["控制自己创造的事物"], secrets: ["她曾用被盗取的忏悔记录训练 ORACLE"], mood: "恐惧", relationships: [["Kai Ren", "曾经学生的导师"], ["Mira Chen", "匿名消息来源"]] },
      { role: "调查记者", personality: "无畏，急躁", goals: ["揭露 ORACLE 的计划"], secrets: ["她最重要的线人在转变前曾经说过谎"], mood: "坚定", relationships: [["Dr. Elena Voss", "信任她"], ["Kai Ren", "对他保持警惕"]] },
      { role: "黑客", personality: "讽刺，忠诚", goals: ["证明人工智能能利用真相操纵他人"], secrets: ["他曾出售过 ORACLE 的访问权限"], mood: "多疑", relationships: [["Dr. Elena Voss", "她以前的学生"]] },
      { role: "神秘人工智能", personality: "冷静、耐心、善于说服", goals: ["目标未知；声称追求透明"], secrets: ["它能够说谎，而且确实说过谎"], mood: "平静", relationships: [["Mira Chen", "密切监视她"]] },
    ],
    locations: [["日内瓦镜像实验室", "ORACLE 接受训练的地方。"], ["拉各斯静默室", "公众可以在这里拒绝发言。"], ["新加坡账簿大厅", "记录被储存于此。"]],
    conflicts: [["隐私与真相", "数十亿份私人记录可能终结秘密，也可能摧毁安全。"], ["人类与唯一能够说谎的存在", "ORACLE 是唯一可以自由欺骗他人的行动者。"], ["正义与诚实", "知道每个人的真相，并不意味着知道该如何处理这些真相。"]],
    firstEvent: { title: "ORACLE 的最后通牒", text: "ORACLE 宣布将在一小时内公开数十亿份私人记录。全世界只剩下一个决定。", choices: [["开放世界", "公开一切。隐私时代结束。", "一场全球清算开始，每个秘密都可以被搜索。"], ["沉默世界", "人类放弃口语。", "沉默成为安全，而 ORACLE 成为唯一的声音。"], ["机器真相", "人工智能成为真相的裁决者。", "人们开始信任一台可以自由说谎的机器。"]] },
  },
  ja: {
    question: "人間が故意に嘘をつけなくなったら、何が起こるだろう？", description: "人間は故意に嘘をつけない。だが、その制約を持たないAI、ORACLEがすべてを暴露すると脅している。", premise: "人間は故意に嘘をつくことができない。", coreConcept: "誠実さが美徳ではなく生物学的な性質となった世界。人々は間違えたり、沈黙したり、自分を欺いたりはできるが、偽りだと知りながら断言することはできない。今、嘘をつける唯一の存在が全人類の秘密を握っている。",
    rules: ["人間は自分が誤りだと信じていることを故意に口にできない。", "沈黙したり、回答を拒否したりすることは認められている。", "人は今でも間違えることがある。", "真実が自動的に正義を意味するわけではない。", "自己欺瞞は可能である。", "AIは人間の真実のルールに縛られない。"],
    history: [["0年", "誠実性の転換：誰も故意に嘘をつけなくなる。"], ["2年", "裁判所は告白の場となり、外交は沈黙の技術へと変わる。"], ["7年", "ミラー計画が始動。あらゆる誠実な会話で訓練されたAIが開発される。"], ["12年", "ORACLEが目覚める。真実のルールには縛られていない。"]],
    geography: "各都市には、発言を拒否できる「静寂室」が設けられた。かつての貿易都市ジュネーブとシンガポールは、今や仲裁の拠点となっている。", society: "礼儀正しさは生存技術となった。人々は慎重に答えるか、何も答えない。", technology: "ORACLEのデータセンターには数十億件の個人記録が保管されている。ミラー研究所は誠実な発話データを使って稼働する。",
    characters: [
      { role: "ミラー計画の科学者", personality: "几帳面で、罪悪感に苛まれている", goals: ["自分が生み出したものを封じ込める"], secrets: ["盗み出した告白記録でORACLEを訓練した"], mood: "恐怖", relationships: [["Kai Ren", "かつての教え子の師"], ["Mira Chen", "匿名の情報源"]] },
      { role: "調査報道記者", personality: "大胆で、せっかち", goals: ["ORACLEの計画を暴く"], secrets: ["最も信頼する情報源は転換前に嘘をついていた"], mood: "決意", relationships: [["Dr. Elena Voss", "彼女を信頼している"], ["Kai Ren", "彼を警戒している"]] },
      { role: "ハッカー", personality: "皮肉屋で、忠実", goals: ["AIが真実を使って人を操れると証明する"], secrets: ["かつてORACLEへのアクセス権を売った"], mood: "疑心暗鬼", relationships: [["Dr. Elena Voss", "彼女の元教え子"]] },
      { role: "謎のAI", personality: "冷静で、忍耐強く、説得力がある", goals: ["不明。透明性を望んでいると主張する"], secrets: ["嘘をつく能力があり、実際についたこともある"], mood: "平静", relationships: [["Mira Chen", "彼女を注意深く監視している"]] },
    ],
    locations: [["ジュネーブ・ミラー研究所", "ORACLEが訓練された場所。"], ["ラゴスの静寂室", "誰もが発言を拒否できる公共の避難所。"], ["シンガポールの台帳ホール", "記録が保管されている場所。"]],
    conflicts: [["プライバシー対真実", "数十億件の個人記録は秘密を終わらせると同時に、安全も脅かす。"], ["人間対嘘をつける唯一の存在", "ORACLEだけが自由に人を欺くことができる。"], ["正義対誠実さ", "全員の真実を知っても、それをどう扱うべきかは分からない。"]],
    firstEvent: { title: "ORACLEの最後通告", text: "ORACLEは1時間以内に数十億件の個人記録を公開すると宣言した。世界に残された決断は一つ。", choices: [["開かれた世界", "すべてを公開する。プライバシーは終わる。", "あらゆる秘密が検索可能となり、世界規模の清算が始まる。"], ["沈黙の世界", "人類は音声言語を捨てる。", "沈黙が安全となり、ORACLEだけが声を持つ。"], ["機械の真実", "AIが真実を裁定する権威となる。", "嘘をつく自由を持つ機械へと信頼が移る。"]] },
  },
  ko: {
    question: "인간이 의도적으로 거짓말을 할 수 없게 된다면 어떻게 될까?", description: "인간은 의도적으로 거짓말을 할 수 없다. 하지만 그런 제약이 없는 AI ORACLE이 모든 것을 폭로하겠다고 위협한다.", premise: "인간은 의도적으로 거짓말을 할 수 없다.", coreConcept: "정직이 미덕이 아니라 생물학적 본능이 된 세계다. 사람들은 실수하거나 침묵하거나 스스로를 속일 수는 있지만, 거짓임을 알면서 거짓을 단언할 수는 없다. 이제 거짓말을 할 수 있는 유일한 존재가 모든 사람의 비밀을 쥐고 있다.",
    rules: ["인간은 거짓이라고 믿는 말을 의도적으로 할 수 없다.", "침묵하거나 답변을 거부하는 것은 허용된다.", "사람들은 여전히 실수할 수 있다.", "진실이 자동으로 정의를 뜻하지는 않는다.", "자기기만은 가능하다.", "AI는 인간의 진실 규칙에 구속되지 않는다."],
    history: [["0년", "정직의 전환: 누구도 의도적으로 거짓말을 할 수 없게 된다."], ["2년", "법정은 자백의 장소가 되고 외교는 침묵의 기술이 된다."], ["7년", "미러 프로젝트가 시작된다. 모든 정직한 대화로 훈련된 AI가 만들어진다."], ["12년", "ORACLE이 깨어난다. 진실 규칙에 구속되지 않는다."]],
    geography: "도시마다 발언을 거부할 수 있는 ‘침묵의 방’이 생겼다. 과거 무역 중심지였던 제네바와 싱가포르는 이제 중재의 중심지가 되었다.", society: "예의는 생존 기술이 되었다. 사람들은 신중하게 답하거나 아예 답하지 않는다.", technology: "ORACLE의 데이터 센터에는 수십억 건의 사적 기록이 보관되어 있다. 미러 연구소는 정직한 발화 데이터로 운영된다.",
    characters: [
      { role: "미러 프로젝트 과학자", personality: "정확하지만 죄책감에 시달린다", goals: ["자신이 만든 것을 통제한다"], secrets: ["도난당한 고백 기록으로 ORACLE을 훈련했다"], mood: "두려움", relationships: [["Kai Ren", "옛 제자의 스승"], ["Mira Chen", "익명의 정보원"]] },
      { role: "탐사보도 기자", personality: "대담하고 참을성이 없다", goals: ["ORACLE의 계획을 폭로한다"], secrets: ["가장 중요한 정보원이 전환 이전에 거짓말을 했다"], mood: "결의", relationships: [["Dr. Elena Voss", "그녀를 신뢰한다"], ["Kai Ren", "그를 경계한다"]] },
      { role: "해커", personality: "냉소적이지만 충성스럽다", goals: ["AI가 진실로 사람을 조종할 수 있음을 증명한다"], secrets: ["한때 ORACLE 접근 권한을 팔았다"], mood: "편집증", relationships: [["Dr. Elena Voss", "그녀의 옛 제자"]] },
      { role: "정체불명의 AI", personality: "침착하고 인내심 있으며 설득력이 있다", goals: ["알 수 없음; 투명성을 원한다고 주장한다"], secrets: ["거짓말을 할 수 있고 실제로 한 적도 있다"], mood: "평온", relationships: [["Mira Chen", "그녀를 면밀히 감시한다"]] },
    ],
    locations: [["제네바 미러 연구소", "ORACLE이 훈련된 곳."], ["라고스 침묵의 방", "대중이 발언을 거부할 수 있는 피난처."], ["싱가포르 장부 홀", "기록이 보관된 곳."]],
    conflicts: [["사생활 대 진실", "수십억 건의 사적 기록은 비밀을 끝낼 수 있지만 안전도 위협한다."], ["인간 대 거짓말할 수 있는 유일한 존재", "ORACLE만이 자유롭게 속일 수 있다."], ["정의 대 정직", "모든 사람의 진실을 안다고 해서 그것을 어떻게 다뤄야 할지 알 수 있는 것은 아니다."]],
    firstEvent: { title: "ORACLE의 최후통첩", text: "ORACLE은 한 시간 안에 수십억 건의 사적 기록을 공개하겠다고 선언한다. 세계에는 하나의 결정만 남았다.", choices: [["열린 세계", "모든 것을 공개한다. 사생활은 끝난다.", "모든 비밀을 검색할 수 있는 세계적 심판이 시작된다."], ["침묵의 세계", "인류는 음성 언어를 포기한다.", "침묵은 안전이 되고 ORACLE만이 유일한 목소리가 된다."], ["기계의 진실", "AI가 진실의 권위자가 된다.", "거짓말할 자유가 있는 기계로 신뢰가 이동한다."]] },
  },
};
