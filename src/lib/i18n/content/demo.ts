import type { Locale } from "../locales";

/** Template strings for DEMO MODE world generation, one set per world language. Placeholders: {premise} {tone} {genre}. */
export interface DemoText {
  prefix: RegExp; end: string; join: string; measured: string; keyed: boolean; cores: string[]; names: string[];
  tone: Record<string, string>; genre: Record<string, string>;
  description: string; concept: string; rules: string[]; history: [string, string][]; geography: string; society: string; technology: string;
  roles: string[]; pers: string[]; goals: string[]; secrets: string[]; moods: string[]; rel: string[];
  locations: [string, string][]; conflicts: [string, string][]; event: [string, string]; choices: [string, string, string][];
}

const en: DemoText = {
  prefix: /^what if\s*/i, end: ".", join: " and ", measured: "measured", keyed: true, cores: ["PROTOCOL", "ERA", "ACCORD", "DIVIDE", "MERIDIAN"],
  names: ["Dr. Ana Reyes", "Tomas Wren", "Imani Okafor", "Jun Park", "Sofia Lindqvist", "Rafi Haddad", "Yara Novak", "Ola Bergström"],
  tone: { Dark: "dark", Whimsical: "whimsical", Hopeful: "hopeful", Gritty: "gritty" },
  genre: { Fantasy: "fantasy", "Science Fiction": "science fiction", Horror: "horror", Dystopian: "dystopian", Mystery: "mystery", Realistic: "realistic", Surreal: "surreal" },
  description: "A {tone} {genre} world that begins with one change: {premise}.",
  concept: "Everything in this world follows from one change: {premise}. Demo mode keeps the idea intact but not its subtleties.",
  rules: ["The premise holds for everyone, without exception.", "Consequences must follow from established facts.", "Ordinary people adapt faster than institutions do.", "Not every effect is visible yet; some are hidden.", "What the world learns can’t be unlearned."],
  history: [["Year 0", "The change happens. Few notice at first."], ["Year 1", "Early adopters and skeptics split into camps."], ["Year 4", "Governments write the first laws around it."], ["Year 9", "A flashpoint exposes how fragile the new order is."]],
  geography: "The world is divided into three regions that experience the change differently: a dense capital, a restless coast, and a quiet interior that resists it.",
  society: "Society is {tone}, split between those who profit from the change and those who pay for it.",
  technology: "Technology is close to ours, but every tool is now judged by how it handles the premise.",
  roles: ["Researcher", "Reporter", "Official", "Outsider"], pers: ["Methodical and haunted by being right", "Relentless, warm in private", "Calm, strategic, afraid of chaos", "Playful and unpredictable"],
  goals: ["Understand the cause", "Make the truth public", "Keep order", "Find a loophole"], secrets: ["Her first report was rushed under pressure", "Burned a source years ago", "Knew before the public did", "Has already found a loophole"],
  moods: ["Uneasy", "Driven", "Guarded", "Curious"], rel: ["Allied", "Distrustful", "Rival", "Indebted"],
  locations: [["The Capital", "Where institutions react slowest and loudest."], ["The Coast", "Where the first cracks appear."], ["The Interior", "Where old ways survive, and people disappear from records."]],
  conflicts: [["Adopters versus skeptics", "Two camps disagree on whether the change is a gift or a threat."], ["Institutions versus individuals", "Rules written for the old world strain under the new one."]],
  event: ["The First Tipping Point", "Three years in, a crisis forces the world to decide how it will live with the idea that {premise}."],
  choices: [["Embrace it", "Rebuild society around the change.", "Fast adaptation, and a new class of winners and losers."], ["Contain it", "Restrict it before it spreads further.", "Short-term stability and a growing underground."], ["Hand it over", "Let a single authority manage it.", "Order today, with a concentration of power no one can reverse."]],
};

const vi: DemoText = {
  prefix: /^(điều gì sẽ xảy ra nếu như|điều gì sẽ xảy ra nếu|nếu như|nếu)\s*/i, end: ".", join: " và ", measured: "điềm tĩnh", keyed: true, cores: ["GIAO ƯỚC", "KỶ NGUYÊN", "VẾT NỨT", "KINH TUYẾN", "CHUẨN MỰC"],
  names: ["Nguyễn Minh Anh", "Trần Quốc Bảo", "Lê Thu Hà", "Phạm Đức Long", "Võ Ngọc Mai", "Đặng Hoàng Nam", "Bùi Khánh Linh", "Hoàng Gia Huy"],
  tone: { Dark: "u tối", Whimsical: "kỳ quặc", Hopeful: "đầy hy vọng", Gritty: "khắc nghiệt" },
  genre: { Fantasy: "giả tưởng", "Science Fiction": "khoa học viễn tưởng", Horror: "kinh dị", Dystopian: "phản địa đàng", Mystery: "bí ẩn", Realistic: "hiện thực", Surreal: "siêu thực" },
  description: "Một thế giới {genre} mang sắc thái {tone}, khởi đầu từ một thay đổi duy nhất: {premise}.",
  concept: "Mọi thứ trong thế giới này bắt nguồn từ một thay đổi: {premise}. Chế độ demo giữ nguyên ý tưởng nhưng chưa nắm được những sắc thái tinh tế của nó.",
  rules: ["Tiền đề đúng với tất cả mọi người, không có ngoại lệ.", "Mọi hệ quả phải xuất phát từ những sự thật đã được xác lập.", "Người bình thường thích nghi nhanh hơn các thể chế.", "Không phải mọi tác động đều đã lộ ra; có những điều còn ẩn giấu.", "Điều thế giới đã biết thì không thể quên đi."],
  history: [["Năm 0", "Thay đổi xảy ra. Thoạt đầu ít ai để ý."], ["Năm 1", "Người đón nhận sớm và người hoài nghi chia thành hai phe."], ["Năm 4", "Các chính phủ ban hành những đạo luật đầu tiên xoay quanh nó."], ["Năm 9", "Một biến cố cho thấy trật tự mới mong manh đến nhường nào."]],
  geography: "Thế giới chia thành ba vùng cảm nhận thay đổi theo ba cách khác nhau: một thủ đô đông đúc, một vùng duyên hải bất an và một vùng nội địa yên tĩnh đang chống lại nó.",
  society: "Xã hội mang tính {tone}, chia rẽ giữa những người hưởng lợi từ thay đổi và những người phải trả giá cho nó.",
  technology: "Công nghệ gần với thế giới của chúng ta, nhưng mọi công cụ giờ đây đều được đánh giá qua cách nó xử lý tiền đề.",
  roles: ["Nhà nghiên cứu", "Nhà báo", "Quan chức", "Người ngoài cuộc"], pers: ["Tỉ mỉ và bị ám ảnh vì đã đúng", "Kiên trì, ấm áp khi ở riêng tư", "Điềm tĩnh, có chiến lược, sợ hỗn loạn", "Tinh nghịch và khó đoán"],
  goals: ["Hiểu nguyên nhân", "Đưa sự thật ra công chúng", "Giữ gìn trật tự", "Tìm ra kẽ hở"], secrets: ["Bản báo cáo đầu tiên bị vội vàng công bố dưới áp lực", "Từng phản bội một nguồn tin", "Biết trước khi công chúng biết", "Đã tìm ra kẽ hở từ lâu"],
  moods: ["Bất an", "Quyết tâm", "Dè chừng", "Tò mò"], rel: ["Đồng minh", "Nghi ngờ", "Đối thủ", "Mang ơn"],
  locations: [["Thủ đô", "Nơi các thể chế phản ứng chậm nhất và ồn ào nhất."], ["Vùng duyên hải", "Nơi những vết nứt đầu tiên xuất hiện."], ["Vùng nội địa", "Nơi lối sống cũ còn tồn tại và con người biến mất khỏi hồ sơ."]],
  conflicts: [["Người đón nhận và người hoài nghi", "Hai phe bất đồng về việc thay đổi là món quà hay mối đe dọa."], ["Thể chế và cá nhân", "Những quy tắc viết cho thế giới cũ đang oằn mình dưới thế giới mới."]],
  event: ["Bước ngoặt đầu tiên", "Ba năm sau, một cuộc khủng hoảng buộc thế giới phải quyết định sẽ sống thế nào với việc {premise}."],
  choices: [["Đón nhận", "Xây dựng lại xã hội xung quanh thay đổi.", "Thích nghi nhanh, cùng một tầng lớp người thắng và kẻ thua mới."], ["Kiềm chế", "Hạn chế nó trước khi lan rộng hơn.", "Ổn định ngắn hạn và một thế giới ngầm ngày càng lớn."], ["Trao quyền", "Để một cơ quan duy nhất quản lý nó.", "Có trật tự ngay hôm nay, cùng một quyền lực tập trung không ai đảo ngược được."]],
};

const zh: DemoText = {
  prefix: /^(假如|如果|要是|假设)\s*/, end: "。", join: "与", measured: "克制", keyed: false, cores: ["回声协议", "裂隙纪元", "静默盟约", "分水岭", "子午线"],
  names: ["林晓雨", "陈思远", "王若曦", "张子墨", "刘亦凡", "赵景行", "周念安", "吴清和"],
  tone: { Dark: "黑暗", Whimsical: "奇趣", Hopeful: "充满希望", Gritty: "粗粝" },
  genre: { Fantasy: "奇幻", "Science Fiction": "科幻", Horror: "恐怖", Dystopian: "反乌托邦", Mystery: "悬疑", Realistic: "写实", Surreal: "超现实" },
  description: "一个{tone}的{genre}世界，一切始于一个改变：{premise}。",
  concept: "这个世界的一切都源于一个改变：{premise}。演示模式保留了这个想法，但还无法体现其中的微妙之处。",
  rules: ["这个前提对所有人一视同仁，没有例外。", "一切后果都必须源于已确立的事实。", "普通人比各类机构更快适应变化。", "并非所有影响都已显现，有些仍隐藏着。", "世界一旦知晓的事，就无法再忘记。"],
  history: [["第 0 年", "改变发生了，起初几乎无人察觉。"], ["第 1 年", "早期接受者与怀疑者分成了两派。"], ["第 4 年", "各国政府围绕它制定了最初的法律。"], ["第 9 年", "一场危机暴露出新秩序是多么脆弱。"]],
  geography: "世界被分为三个区域，各自以不同方式经历这一改变：人口密集的首都、动荡不安的海岸，以及抗拒变化的宁静内陆。",
  society: "社会呈现出{tone}的气质，分裂为从改变中获益的人和为之付出代价的人。",
  technology: "科技与我们的相近，但如今每一件工具都要看它如何应对这一前提。",
  roles: ["研究员", "记者", "官员", "局外人"], pers: ["严谨，却被自己的正确所困扰", "执着，私下里却很温和", "冷静、善于谋划，害怕混乱", "顽皮而难以捉摸"],
  goals: ["弄清成因", "让真相公之于众", "维持秩序", "找到漏洞"], secrets: ["第一份报告是在压力下仓促发布的", "多年前出卖过一位线人", "比公众更早知道真相", "早已找到了那个漏洞"],
  moods: ["不安", "坚定", "戒备", "好奇"], rel: ["盟友", "互不信任", "对手", "欠了人情"],
  locations: [["首都", "各大机构反应最慢、声音最大的地方。"], ["海岸", "第一批裂痕出现的地方。"], ["内陆", "旧习俗得以延续，人们也从记录中消失的地方。"]],
  conflicts: [["接受者与怀疑者", "两派对这一改变是恩赐还是威胁争执不下。"], ["机构与个人", "为旧世界制定的规则在新世界中不堪重负。"]],
  event: ["第一个转折点", "三年之后，一场危机迫使世界决定，该如何面对这个事实：{premise}。"],
  choices: [["拥抱它", "围绕这一改变重建社会。", "适应迅速，同时出现新的赢家与输家阶层。"], ["遏制它", "在它进一步蔓延之前加以限制。", "短期稳定，但地下势力日益壮大。"], ["交给权威", "让单一权威来管理它。", "今天有了秩序，却形成了无人能逆转的权力集中。"]],
};

const ja: DemoText = {
  prefix: /^(もしも|もし)\s*/, end: "。", join: "と", measured: "控えめ", keyed: false, cores: ["残響の協定", "亀裂の時代", "沈黙の盟約", "分水嶺", "子午線"],
  names: ["佐藤 美咲", "田中 蓮", "鈴木 結衣", "高橋 大和", "伊藤 葵", "渡辺 拓海", "山本 凛", "中村 悠斗"],
  tone: { Dark: "ダーク", Whimsical: "ユーモラス", Hopeful: "希望に満ちた", Gritty: "ざらついた" },
  genre: { Fantasy: "ファンタジー", "Science Fiction": "SF", Horror: "ホラー", Dystopian: "ディストピア", Mystery: "ミステリー", Realistic: "リアル", Surreal: "シュール" },
  description: "{tone}な{genre}の世界。すべては一つの変化から始まる：{premise}。",
  concept: "この世界のすべては一つの変化から生まれています：{premise}。デモモードではその発想は保たれますが、細かなニュアンスまでは表現できません。",
  rules: ["前提は例外なく、すべての人に当てはまる。", "あらゆる結果は、確立された事実から導かれなければならない。", "普通の人々は、制度よりも早く適応する。", "すべての影響がすでに見えているわけではない。隠れたものもある。", "世界が知ってしまったことは、もう忘れられない。"],
  history: [["0 年", "変化が起こる。最初は気づく人はほとんどいなかった。"], ["1 年", "早期の受け入れ派と懐疑派が二つの陣営に分かれる。"], ["4 年", "各国政府がそれをめぐる最初の法律を定める。"], ["9 年", "ある事件が、新しい秩序がいかに脆いかを露わにする。"]],
  geography: "世界は、変化の受け止め方が異なる三つの地域に分かれている。人口の密集した首都、落ち着かない海岸、そしてそれに抵抗する静かな内陸部だ。",
  society: "社会は{tone}な空気に包まれ、変化で利益を得る者と、その代償を払う者に分断されている。",
  technology: "技術は私たちの世界に近いが、あらゆる道具は今や前提にどう向き合うかで評価される。",
  roles: ["研究者", "記者", "役人", "部外者"], pers: ["几帳面で、正しかったことに悩まされている", "粘り強く、私的な場では温かい", "冷静で戦略的、混乱を恐れている", "いたずら好きで予測がつかない"],
  goals: ["原因を突き止める", "真実を公にする", "秩序を保つ", "抜け道を見つける"], secrets: ["最初の報告書は圧力のもとで急いで出したものだった", "何年も前に情報提供者を裏切った", "世間より先に知っていた", "すでに抜け道を見つけている"],
  moods: ["不安", "意欲的", "警戒", "好奇心"], rel: ["味方", "不信", "ライバル", "恩義がある"],
  locations: [["首都", "制度の反応が最も遅く、最も騒がしい場所。"], ["海岸", "最初のひびが現れる場所。"], ["内陸部", "古い慣習が残り、人々が記録から消えていく場所。"]],
  conflicts: [["受け入れ派と懐疑派", "変化は贈り物なのか脅威なのかをめぐって二つの陣営が対立する。"], ["制度と個人", "古い世界のために作られたルールが、新しい世界の重みに軋んでいる。"]],
  event: ["最初の転換点", "3 年後、ある危機が世界に問いかける。「{premise}」という事実と、どう生きていくのか。"],
  choices: [["受け入れる", "変化を中心に社会を作り直す。", "適応は速いが、勝者と敗者という新しい階層が生まれる。"], ["封じ込める", "さらに広がる前に制限する。", "短期的には安定するが、地下の動きが拡大する。"], ["権威に委ねる", "ひとつの権威に管理を任せる。", "今日の秩序と引き換えに、誰にも覆せない権力の集中が生まれる。"]],
};

const ko: DemoText = {
  prefix: /^만약\s*/, end: ".", join: " 그리고 ", measured: "절제된", keyed: false, cores: ["메아리 협정", "균열의 시대", "침묵의 맹약", "분수령", "자오선"],
  names: ["김서연", "이도윤", "박지우", "최민준", "정하은", "강시우", "조예린", "윤태오"],
  tone: { Dark: "어두운", Whimsical: "엉뚱한", Hopeful: "희망적인", Gritty: "거친" },
  genre: { Fantasy: "판타지", "Science Fiction": "SF", Horror: "공포", Dystopian: "디스토피아", Mystery: "미스터리", Realistic: "현실적인", Surreal: "초현실" },
  description: "하나의 변화에서 시작되는 {tone} {genre} 세계: {premise}.",
  concept: "이 세계의 모든 것은 하나의 변화에서 비롯됩니다: {premise}. 데모 모드는 이 아이디어를 유지하지만 세세한 뉘앙스까지는 담지 못합니다.",
  rules: ["전제는 예외 없이 모든 사람에게 적용된다.", "모든 결과는 확립된 사실에서 비롯되어야 한다.", "보통 사람들은 제도보다 빨리 적응한다.", "모든 영향이 이미 드러난 것은 아니다. 숨겨진 것도 있다.", "세계가 알게 된 것은 잊을 수 없다."],
  history: [["0년", "변화가 일어난다. 처음에는 거의 아무도 알아차리지 못한다."], ["1년", "초기 수용자와 회의론자가 두 진영으로 갈린다."], ["4년", "정부들이 그에 관한 첫 법을 제정한다."], ["9년", "한 사건이 새로운 질서가 얼마나 취약한지 드러낸다."]],
  geography: "세계는 변화를 서로 다르게 겪는 세 지역으로 나뉜다. 인구가 밀집한 수도, 불안한 해안, 그리고 이에 저항하는 고요한 내륙이다.",
  society: "사회는 {tone} 분위기이며, 변화로 이득을 보는 사람과 그 대가를 치르는 사람으로 갈라져 있다.",
  technology: "기술은 우리와 비슷하지만, 이제 모든 도구는 전제를 어떻게 다루는지로 평가받는다.",
  roles: ["연구원", "기자", "관료", "외부인"], pers: ["꼼꼼하지만 자신이 옳았다는 사실에 시달린다", "집요하지만 사적으로는 따뜻하다", "침착하고 전략적이며 혼란을 두려워한다", "장난기 많고 예측하기 어렵다"],
  goals: ["원인을 밝혀낸다", "진실을 세상에 알린다", "질서를 지킨다", "빈틈을 찾아낸다"], secrets: ["첫 보고서는 압박 속에서 서둘러 낸 것이었다", "몇 년 전 제보자를 배신했다", "대중보다 먼저 알고 있었다", "이미 빈틈을 찾아냈다"],
  moods: ["불안", "의욕적", "경계", "호기심"], rel: ["동맹", "불신", "라이벌", "빚을 짐"],
  locations: [["수도", "제도가 가장 느리게, 가장 시끄럽게 반응하는 곳."], ["해안", "첫 균열이 나타나는 곳."], ["내륙", "오래된 방식이 살아남고 사람들이 기록에서 사라지는 곳."]],
  conflicts: [["수용자 대 회의론자", "변화가 선물인지 위협인지를 두고 두 진영이 맞선다."], ["제도 대 개인", "옛 세계를 위해 만든 규칙이 새로운 세계의 무게에 삐걱거린다."]],
  event: ["첫 번째 전환점", "3년 뒤, 한 위기가 세계에 결정을 강요한다. “{premise}”라는 사실과 어떻게 살아갈 것인가."],
  choices: [["받아들인다", "변화를 중심으로 사회를 다시 짠다.", "적응은 빠르지만 새로운 승자와 패자 계층이 생긴다."], ["억제한다", "더 퍼지기 전에 제한한다.", "단기적으로는 안정되지만 지하 세력이 커진다."], ["권위에 맡긴다", "하나의 권위가 관리하게 한다.", "오늘의 질서를 얻는 대신 아무도 되돌릴 수 없는 권력 집중이 생긴다."]],
};

export const DEMO: Record<Locale, DemoText> = { en, vi, zh, ja, ko };
