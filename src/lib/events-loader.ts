import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export interface EventTicket {
  label: string;
  price: number;
}

export interface SponsorLogo {
  name: string;
  src: string;
}

export interface ClubEvent {
  id: number;
  event_date: string; // YYYY-MM-DD
  display_date: string;
  event_time: string;
  title: string;
  subtitle: string;
  badge: string;
  location: string;
  address: string;
  highlights: string[];
  segments: string;
  rules: string[];
  tickets: EventTicket[];
  sponsors?: SponsorLogo[] | null;
}

const supabaseUrl = "https://lausgumyilmsebgppmjd.supabase.co";
const supabaseAnonKey = "sb_publishable__al8kaKwtAdofi0cL-IH5Q_ukzMvb1L";

const supabase: SupabaseClient = createClient(supabaseUrl, supabaseAnonKey);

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
    let query = supabase
      .from("events")
      .select("*")
      .order("event_date", { ascending: true });

    if (options.fromDate) {
      query = query.gte("event_date", options.fromDate);
    }
    if (options.badge) {
      query = query.eq("badge", options.badge);
    }

    const { data, error } = await query;
    if (error) throw error;

    return (data ?? []) as ClubEvent[];
  } catch (err) {
    console.error("[events-loader] Failed to load events from DB:", err);
    return [];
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
 * - 优先：event_date >= today ORDER BY event_date ASC LIMIT 1
 * - 兜底：若无未来活动，则 event_date < today ORDER BY event_date DESC LIMIT 1
 */
export async function getFeaturedEvent(
  referenceDate = getLocalDateStr()
): Promise<ClubEvent | null> {
  try {
    const { data: upcoming, error: upcomingError } = await supabase
      .from("events")
      .select("*")
      .gte("event_date", referenceDate)
      .order("event_date", { ascending: true })
      .limit(1)
      .maybeSingle();

    if (upcomingError) throw upcomingError;
    if (upcoming) return upcoming as ClubEvent;

    const { data: latestPast, error: pastError } = await supabase
      .from("events")
      .select("*")
      .lt("event_date", referenceDate)
      .order("event_date", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (pastError) throw pastError;
    return (latestPast as ClubEvent | null) ?? null;
  } catch (err) {
    console.error("[events-loader] getFeaturedEvent failed:", err);
    return null;
  }
}
