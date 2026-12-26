export interface EventTicket {
  label: string;
  price: number;
}

export interface SponsorLogo {
  name: string;
  src: string;
}

export interface ClubEvent {
  id: string;
  date: string; // YYYY-MM-DD
  displayDate: string;
  time: string;
  title: string;
  subtitle: string;
  badge: string;
  location: string;
  address: string;
  highlights: string[];
  segments: string;
  rules: string[];
  tickets: EventTicket[];
  sponsors?: SponsorLogo[];
}

const eventsData: ClubEvent[] = [
  {
    id: "xmas-2026",
    date: "2026-12-27",
    displayDate: "2026年12月27日 · 周日",
    time: "中午 12:00",
    title: "🎄 圣诞新年派对 · 欢乐午宴局",
    subtitle: "Delicious Food · Drinks (8+1) · Lucky Draw · Live Fun",
    badge: "火热报名中",
    location: "铭悦会",
    address: "295 Ti Rakau Drive, Burswood, Auckland 2013",
    highlights: ["🍽️ 美味佳肴", "🥂 丰富饮品（含8+1）", "🎁 精彩抽奖", "🎤 现场娱乐 欢乐互动"],
    segments: "精彩游戏 | 灵魂拷问 | 主持人独家默契大考验",
    rules: [
      "18岁以上，不设年龄上限；",
      "单身和非单身都欢迎，一起来交朋友、热闹过节；",
      "按单身 / 非单身及年龄段科学分桌，保证同桌超有共同话题！",
    ],
    tickets: [
      { label: "非会员单人票 — $79", price: 79 },
      { label: "会员单人票 — $59（推荐）", price: 59 },
      { label: "双人好友票 — $118（$59/人）", price: 118 },
      { label: "五人欢乐团 — $249（$49.80/人）", price: 249 },
      { label: "十人整桌团 — $449（$44.90/人）", price: 449 },
    ],
    sponsors: [
      { name: "Solvior Virtus WM Limited", src: "/images/sponsors/05.png" },
      { name: "Clinic T", src: "/images/sponsors/01.png" },
      { name: "Comma Tea", src: "/images/sponsors/03.png" },
      { name: "Dearie Food", src: "/images/sponsors/04.png" },
      { name: "iRelax", src: "/images/sponsors/06.png" },
      { name: "Above Accounting", src: "/images/sponsors/07.png" },
      { name: "盛炉家 Sheng Lu Jia BBQ", src: "/images/sponsors/08.png" },
    ],
  },
  {
    id: "ny-hiking-2027",
    date: "2027-01-16",
    displayDate: "2027年1月16日 · 周六",
    time: "上午 10:00",
    title: "🥾 北岸海岸线轻徒步 & 咖啡破冰局",
    subtitle: "Coastal Walk · Specialty Coffee · Chill Social",
    badge: "火热报名中",
    location: "Takapuna Beach Reserve",
    address: "The Strand, Takapuna, Auckland 0622",
    highlights: ["🌊 海景轻徒步", "☕ 精品咖啡社交", "📸 拍立得合影", "🤝 社恐友好破冰"],
    segments: "随机分组闯关 | 沿途打卡任务 | 咖啡馆轻松茶话会",
    rules: [
      "18岁以上，喜欢户外与轻松交友即可；",
      "建议穿着舒适运动鞋与防晒衣物；",
      "如遇大雨将顺延或改为室内桌游咖啡局。",
    ],
    tickets: [
      { label: "非会员单人票 — $35", price: 35 },
      { label: "会员单人票 — $20（含饮品）", price: 20 },
      { label: "双人结伴票 — $55（$27.5/人）", price: 55 },
    ],
  },
  {
    id: "cny-dinner-2027",
    date: "2027-02-13",
    displayDate: "TBC",
    time: "",
    title: "🧧 新春元宵联谊晚宴 · 遇见心动",
    subtitle: "Chinese New Year Dinner · Speed Friending · Lucky Red Packet",
    badge: "早鸟预热",
    location: "市中心私房菜馆（报名后通知）",
    address: "Auckland CBD, Auckland 1010",
    highlights: ["🥟 特色团圆晚宴", "🧧 现场红包抽奖", "💘 趣味配对互动", "🎵 Live 音乐氛围"],
    segments: "新春猜灯谜 | 3分钟换桌快聊 | 心动互选卡片",
    rules: [
      "本场为单身主题专场，男女比例尽量控制 1:1；",
      "按年龄段科学分桌，氛围轻松不尴尬；",
      "请着喜庆或得体休闲正装出席。",
    ],
    tickets: [
      { label: "非会员单人票 — $89", price: 89 },
      { label: "会员单人票 — $69（推荐）", price: 69 },
      { label: "双人同行票 — $149（$74.5/人）", price: 149 },
    ],
  },
];

const featuredEvent: ClubEvent = eventsData[0];

export interface FetchEventsOptions {
    /** 可选：按起始日期过滤（YYYY-MM-DD） */
    fromDate?: string;
    /** 可选：按徽章状态过滤 */
    badge?: string;
}

export async function getEventsFromDb(
    options: FetchEventsOptions = {}
): Promise<ClubEvent[]> {
    try {
        // 1) Supabase: const { data, error } = await supabase.from('events').select('*').order('date', { ascending: true });

        let list: ClubEvent[] = eventsData;

        if (options.fromDate) {
            list = list.filter((e) => e.date >= options.fromDate!);
        }
        if (options.badge) {
            list = list.filter((e) => e.badge === options.badge);
        }

        return list;
    } catch (err) {
        console.error("[events-loader] Failed to load events from DB, fallback to static data:", err);
        return eventsData;
    }
}

function getLocalDateStr(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/**
 * 只查离当前日期最近的一场活动（LIMIT 1，不拉全表）
 * - 优先：date >= today ORDER BY date ASC LIMIT 1
 * - 兜底：若无未来活动，则 date < today ORDER BY date DESC LIMIT 1
 */
export async function getFeaturedEvent(
  referenceDate = getLocalDateStr()
): Promise<ClubEvent> {
  try {
    // TODO: 替换为真实数据库的单条查询（示例）
    // 1) Supabase:
    // const { data: upcoming } = await supabase
    //   .from("events")
    //   .select("*")
    //   .gte("date", referenceDate)
    //   .order("date", { ascending: true })
    //   .limit(1)
    //   .maybeSingle();
    // if (upcoming) return mapRowToClubEvent(upcoming);
    //
    // const { data: latestPast } = await supabase
    //   .from("events")
    //   .select("*")
    //   .lt("date", referenceDate)
    //   .order("date", { ascending: false })
    //   .limit(1)
    //   .maybeSingle();
    // if (latestPast) return mapRowToClubEvent(latestPast);

    // 离线占位模拟（仅取单条，不返回列表）
    const upcoming = eventsData.find((e) => e.date >= referenceDate);
    if (upcoming) return upcoming;

    const latestPast = [...eventsData]
      .reverse()
      .find((e) => e.date < referenceDate);
    return latestPast ?? featuredEvent;
  } catch (err) {
    console.error("[events-loader] getFeaturedEvent failed:", err);
    return featuredEvent;
  }
}
