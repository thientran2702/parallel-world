import type { Category } from "@/lib/domain/schema";

export interface WorldPromptIdea {
  id: string;
  genre: Category;
  vi: string;
  en: string;
}

export const WORLD_PROMPTS: readonly WorldPromptIdea[] = [
  {
    id: "fantasy-01",
    genre: "Fantasy",
    vi: "Nếu mỗi lời nói dối đều phát ra một tiếng chuông vang khắp khu phố thì sao?",
    en: "What if every lie rang a bell that could be heard across the neighborhood?",
  },
  {
    id: "fantasy-02",
    genre: "Fantasy",
    vi: "Nếu loài vật đột nhiên hiểu được tiếng người nhưng đồng loạt từ chối làm việc thì sao?",
    en: "What if animals suddenly understood human speech but collectively refused to work?",
  },
  {
    id: "fantasy-03",
    genre: "Fantasy",
    vi: "Nếu cái bóng của mỗi người chỉ đưa ra lời khuyên khi được hỏi bằng thơ thì sao?",
    en: "What if everyone's shadow gave advice only when asked in verse?",
  },
  {
    id: "fantasy-04",
    genre: "Fantasy",
    vi: "Nếu rồng mở một văn phòng thất lạc để trả lại những món đồ bị nguyền rủa thì sao?",
    en: "What if dragons opened a lost-and-found office for returning cursed belongings?",
  },
  {
    id: "fantasy-05",
    genre: "Fantasy",
    vi: "Nếu mọi lời hứa được viết ra đều biến thành một sợi dây phép thuật buộc người hứa phải giữ lời thì sao?",
    en: "What if every written promise became a magical thread binding its author to keep it?",
  },
  {
    id: "fantasy-06",
    genre: "Fantasy",
    vi: "Nếu một cánh cửa mới xuất hiện trong mỗi ngôi nhà vào đêm trăng tròn và dẫn đến nhà hàng xóm thì sao?",
    en: "What if a new door appeared in every home at the full moon and opened into a neighbor's house?",
  },
  {
    id: "science-fiction-01",
    genre: "Science Fiction",
    vi: "Nếu trọng lực đảo chiều trong đúng 10 phút vào buổi trưa mỗi ngày thì sao?",
    en: "What if gravity reversed for exactly ten minutes at noon every day?",
  },
  {
    id: "science-fiction-02",
    genre: "Science Fiction",
    vi: "Nếu thời gian ngừng trôi với tất cả mọi người trừ những người đang mất ngủ thì sao?",
    en: "What if time stopped for everyone except people who could not sleep?",
  },
  {
    id: "science-fiction-03",
    genre: "Science Fiction",
    vi: "Nếu mỗi quyết định quan trọng đều tạo ra một bản sao của bạn đi theo hướng ngược lại thì sao?",
    en: "What if every major decision created a copy of you who chose the opposite path?",
  },
  {
    id: "science-fiction-04",
    genre: "Science Fiction",
    vi: "Nếu mọi chiếc điện thoại đồng loạt nhận được cùng một tin nhắn gửi từ 30 năm sau thì sao?",
    en: "What if every phone received the same message sent from thirty years in the future?",
  },
  {
    id: "science-fiction-05",
    genre: "Science Fiction",
    vi: "Nếu một vệ tinh rơi xuống và mang theo bản sao lưu ký ức của toàn nhân loại thì sao?",
    en: "What if a falling satellite carried the only backup of humanity's memories?",
  },
  {
    id: "science-fiction-06",
    genre: "Science Fiction",
    vi: "Nếu các thành phố có thể di chuyển trên bánh xích để tránh những vùng khí hậu đang sụp đổ thì sao?",
    en: "What if cities could travel on enormous tracks to escape collapsing climate zones?",
  },
  {
    id: "horror-01",
    genre: "Horror",
    vi: "Nếu mọi tấm gương đều phản chiếu căn phòng của người chủ trước đó thì sao?",
    en: "What if every mirror reflected the room of its previous owner?",
  },
  {
    id: "horror-02",
    genre: "Horror",
    vi: "Nếu căn nhà bỏ hoang cuối phố bắt đầu gọi đúng tên những người đi ngang qua thì sao?",
    en: "What if the abandoned house at the end of the street began calling passersby by name?",
  },
  {
    id: "horror-03",
    genre: "Horror",
    vi: "Nếu mỗi đêm, tiếng bước chân trong hành lang bắt chước chính xác nhịp tim của người đang thức thì sao?",
    en: "What if footsteps in the hallway copied the heartbeat of whoever was awake?",
  },
  {
    id: "horror-04",
    genre: "Horror",
    vi: "Nếu người đã khuất bắt đầu gọi điện vào ngày sinh nhật của chính họ thì sao?",
    en: "What if the dead began calling their loved ones on their own birthdays?",
  },
  {
    id: "horror-05",
    genre: "Horror",
    vi: "Nếu một khu phố thức dậy và phát hiện mọi cánh cửa đều mở vào cùng một tầng hầm thì sao?",
    en: "What if a neighborhood woke to find every door opening into the same basement?",
  },
  {
    id: "horror-06",
    genre: "Horror",
    vi: "Nếu cứ mỗi năm một lần, bóng của người sống biến mất còn bóng của người chết thì ở lại thì sao?",
    en: "What if, once a year, the living lost their shadows while the dead kept theirs?",
  },
  {
    id: "dystopian-01",
    genre: "Dystopian",
    vi: "Nếu mỗi người chỉ được phép nói tối đa 100 từ mỗi ngày thì sao?",
    en: "What if everyone were allowed to speak only one hundred words a day?",
  },
  {
    id: "dystopian-02",
    genre: "Dystopian",
    vi: "Nếu con người có thể đem ký ức buồn đi cầm cố để đổi lấy tiền mặt thì sao?",
    en: "What if people could pawn their painful memories in exchange for cash?",
  },
  {
    id: "dystopian-03",
    genre: "Dystopian",
    vi: "Nếu giấc ngủ bị đánh thuế và người nghèo phải thức lâu hơn để trả nợ thì sao?",
    en: "What if sleep were taxed, forcing the poor to stay awake longer to pay their debts?",
  },
  {
    id: "dystopian-04",
    genre: "Dystopian",
    vi: "Nếu điểm số về lòng tốt của mỗi người quyết định họ được phép sống ở khu vực nào thì sao?",
    en: "What if a kindness score determined which neighborhoods people were allowed to live in?",
  },
  {
    id: "dystopian-05",
    genre: "Dystopian",
    vi: "Nếu mọi cảm xúc đều phải hiển thị công khai trên một chiếc vòng đeo tay thì sao?",
    en: "What if a wristband had to display everyone's emotions in public?",
  },
  {
    id: "dystopian-06",
    genre: "Dystopian",
    vi: "Nếu mỗi khu dân cư phải đấu giá quyền sử dụng nước sạch vào đầu tuần thì sao?",
    en: "What if each neighborhood had to bid for its weekly supply of clean water?",
  },
  {
    id: "mystery-01",
    genre: "Mystery",
    vi: "Nếu mọi người trên thế giới đột nhiên quên mất sự tồn tại của âm nhạc thì sao?",
    en: "What if everyone in the world suddenly forgot that music had ever existed?",
  },
  {
    id: "mystery-02",
    genre: "Mystery",
    vi: "Nếu mỗi sáng có một con phố biến mất khỏi bản đồ nhưng cư dân nơi đó khẳng định nó chưa từng tồn tại thì sao?",
    en: "What if a street vanished from every map each morning while its residents denied it had ever existed?",
  },
  {
    id: "mystery-03",
    genre: "Mystery",
    vi: "Nếu mọi chiếc đồng hồ trong thành phố đều chậm hơn nhau đúng 11 phút thì sao?",
    en: "What if every clock in a city ran exactly eleven minutes behind the next?",
  },
  {
    id: "mystery-04",
    genre: "Mystery",
    vi: "Nếu thư gửi đến mỗi gia đình đều mang chữ ký của một người đã mất tích từ lâu thì sao?",
    en: "What if every household received letters signed by someone who had vanished years ago?",
  },
  {
    id: "mystery-05",
    genre: "Mystery",
    vi: "Nếu quảng trường phủ tuyết trắng mỗi đêm nhưng không bao giờ có dấu chân vào buổi sáng thì sao?",
    en: "What if the town square filled with snow each night but never held a single footprint by morning?",
  },
  {
    id: "mystery-06",
    genre: "Mystery",
    vi: "Nếu một chuyến tàu không có trong lịch trình đến ga mỗi đêm và hành khách đều khẳng định mình đang về nhà thì sao?",
    en: "What if an unscheduled train arrived every night, carrying passengers who all claimed to be going home?",
  },
  {
    id: "realistic-01",
    genre: "Realistic",
    vi: "Nếu một thành phố thử nghiệm tuần làm việc bốn ngày nhưng không ai thống nhất được ngày nghỉ chung thì sao?",
    en: "What if a city tested a four-day workweek but no one could agree on a shared day off?",
  },
  {
    id: "realistic-02",
    genre: "Realistic",
    vi: "Nếu cả khu phố dùng chung một quỹ sinh hoạt và phải công khai mọi khoản chi thì sao?",
    en: "What if an entire neighborhood shared one household fund and published every expense?",
  },
  {
    id: "realistic-03",
    genre: "Realistic",
    vi: "Nếu cư dân được bỏ phiếu mỗi tuần để quyết định ngân sách địa phương sẽ ưu tiên điều gì thì sao?",
    en: "What if residents voted each week on which local service should receive the next round of funding?",
  },
  {
    id: "realistic-04",
    genre: "Realistic",
    vi: "Nếu mỗi trường học ghép học sinh với một người cố vấn lớn tuổi trong suốt mười năm thì sao?",
    en: "What if every student were paired with an older mentor for ten years?",
  },
  {
    id: "realistic-05",
    genre: "Realistic",
    vi: "Nếu mọi món đồ thất lạc trong thành phố đều được trả lại trong vòng một ngày thì sao?",
    en: "What if every lost item in a city was returned to its owner within a day?",
  },
  {
    id: "realistic-06",
    genre: "Realistic",
    vi: "Nếu nhà hàng phải công khai chính xác tiền lương và chi phí để làm ra từng món ăn thì sao?",
    en: "What if restaurants had to publish the exact wages and costs behind every dish?",
  },
  {
    id: "surreal-01",
    genre: "Surreal",
    vi: "Nếu toàn bộ đại dương trên Trái Đất biến thành rừng rậm khổng lồ vào sáng mai thì sao?",
    en: "What if every ocean on Earth became a vast jungle by tomorrow morning?",
  },
  {
    id: "surreal-02",
    genre: "Surreal",
    vi: "Nếu mọi giấc mơ ban đêm đều được chiếu lên bầu trời cho cả thành phố cùng xem thì sao?",
    en: "What if every dream were projected across the sky for an entire city to watch?",
  },
  {
    id: "surreal-03",
    genre: "Surreal",
    vi: "Nếu mưa rơi ngược lên trời trong một giờ mỗi ngày thì sao?",
    en: "What if rain rose back into the sky for one hour every day?",
  },
  {
    id: "surreal-04",
    genre: "Surreal",
    vi: "Nếu mỗi cầu thang trong thành phố dẫn đến một ký ức khác nhau của người bước lên thì sao?",
    en: "What if every staircase led to a different memory belonging to the person climbing it?",
  },
  {
    id: "surreal-05",
    genre: "Surreal",
    vi: "Nếu vào mỗi thứ Hai, mọi từ ngữ bỗng có vị riêng và con người chỉ hiểu được lời nói khi nếm chúng thì sao?",
    en: "What if every word had a flavor on Mondays, and people understood speech only by tasting it?",
  },
  {
    id: "surreal-06",
    genre: "Surreal",
    vi: "Nếu mỗi khi ai đó huýt sáo, mặt trăng đổi sang một pha khác thì sao?",
    en: "What if the moon changed phase whenever anyone whistled?",
  },
];
