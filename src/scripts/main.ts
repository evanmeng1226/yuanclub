import type { Alpine, AlpineComponent } from "alpinejs";
import { actions, isInputError } from "astro:actions";
import type { ClubEvent } from "../lib/events-loader";

// ============================================================================
// Types & Interfaces
// ============================================================================

export interface CalendarCell {
    day: number | null;
    dateStr?: string;
    hasEvent?: boolean;
    eventTitle?: string;
    eventBadge?: string;
}

export interface CalendarMonth {
    key: string;
    label: string;
    tag: string;
    cells: CalendarCell[];
}

interface FeaturedEventCardState {
    event: ClubEvent | null;
    init(): void;
    ruleBadgeClass(idx: number): string;
}

type FieldErrors = Record<string, string>;

interface EventCalendarPageState {
    events: ClubEvent[];
    eventsMap: Record<string, ClubEvent>;
    months: CalendarMonth[];
    weekLabels: string[];
    selectedDate: string | null;
    ticketPrice: number;
    submitting: boolean;
    submitted: boolean;
    submitError: string;
    errors: FieldErrors;
    readonly selectedEvent: ClubEvent | null;
    init(): void;
    selectDate(dateStr?: string): void;
    submitSignup(e: Event): Promise<void>;
    resetForm(): void;
}

interface CollabFormState {
    submitting: boolean;
    status: "idle" | "success" | "error";
    errors: FieldErrors;
    submitCollab(e: Event): Promise<void>;
}

interface RegisterFormPageState {
    submitting: boolean;
    submitted: boolean;
    hasError: boolean;
    cardName: string;
    cardNumber: string;
    cardRegisterDate: string;
    errors: FieldErrors;
    submitRegister(e: Event): Promise<void>;
}

interface PartyVideoCardState {
    muted: boolean;
    isPlaying: boolean;
    init(): void;
    toggleSound(): Promise<void>;
    setMuted(nextMuted: boolean): Promise<void>;
}

// ============================================================================
// Calendar Helpers
// ============================================================================

const pad = (n: number): string => String(n).padStart(2, "0");

export function buildThreeMonthCalendar(
    eventsMap: Record<string, ClubEvent>
): CalendarMonth[] {
    const now = new Date();
    return Array.from({ length: 3 }, (_, i) => {
        const d = new Date(now.getFullYear(), now.getMonth() + i, 1);
        const year = d.getFullYear();
        const month = d.getMonth();
        const firstDay = new Date(year, month, 1).getDay();
        const daysInMonth = new Date(year, month + 1, 0).getDate();

        const cells: CalendarCell[] = [];
        for (let b = 0; b < firstDay; b++) cells.push({ day: null });
        for (let day = 1; day <= daysInMonth; day++) {
            const dateStr = `${year}-${pad(month + 1)}-${pad(day)}`;
            const ev = eventsMap[dateStr];
            cells.push({
                day,
                dateStr,
                hasEvent: Boolean(ev),
                eventTitle: ev?.title || "",
                eventBadge: ev?.badge || "",
            });
        }

        return {
            key: `${year}-${month + 1}`,
            label: `${year}年 ${month + 1}月`,
            tag: i === 0 ? "本月" : i === 1 ? "下月" : "第3个月",
            cells,
        };
    });
}

function mapInputErrors(fields?: Record<string, string[] | undefined>): FieldErrors {
    if (!fields) return {};
    const out: FieldErrors = {};
    for (const [k, msgs] of Object.entries(fields)) {
        if (msgs?.[0]) out[k] = msgs[0];
    }
    return out;
}

// ============================================================================
// Alpine Components
// ============================================================================

export function featuredEventCard(): AlpineComponent<FeaturedEventCardState> {
    return {
        event: null,
        init() {
            const raw = this.$el.dataset.event;
            if (!raw) return;
            this.event = JSON.parse(raw) as ClubEvent;
        },
        ruleBadgeClass(idx: number): string {
            if (idx === 0) return "bg-rose-500 text-white";
            if (idx === 1) return "bg-orange-500 text-white";
            return "bg-amber-500 text-brand-950 font-black";
        },
    };
}

export function eventCalendarPage(): AlpineComponent<EventCalendarPageState> {
    return {
        events: [],
        eventsMap: {},
        months: [],
        weekLabels: ["日", "一", "二", "三", "四", "五", "六"],
        selectedDate: null,
        ticketPrice: 0,
        submitting: false,
        submitted: false,
        submitError: "",
        errors: {},

        init() {
            const raw = this.$el.dataset.events || "[]";
            const parsed = JSON.parse(raw) as ClubEvent[];
            this.events = parsed;
            this.eventsMap = Object.fromEntries(
                parsed.filter((e) => Boolean(e.event_date)).map((e) => [e.event_date, e])
            );
            this.months = buildThreeMonthCalendar(this.eventsMap);

            const queryDate = new URLSearchParams(window.location.search).get("date");
            const queryEvent = queryDate ? this.eventsMap[queryDate] : undefined;
            const initialEvent =
                (queryEvent && queryEvent.badge === "火热报名中" ? queryEvent : null) ||
                parsed.find((e) => e.badge === "火热报名中") ||
                null;

            this.selectedDate = initialEvent?.event_date || null;
            this.ticketPrice = initialEvent?.tickets?.[0]?.price || 0;
        },

        get selectedEvent(): ClubEvent | null {
            return this.selectedDate ? this.eventsMap[this.selectedDate] || null : null;
        },

        selectDate(dateStr?: string) {
            if (!dateStr || !this.eventsMap[dateStr]) return;
            const ev = this.eventsMap[dateStr];
            this.selectedDate = dateStr;
            this.ticketPrice = ev.tickets?.[0]?.price || 0;
            this.submitted = false;
            this.submitError = "";
            this.errors = {};

            this.$nextTick(() => {
                this.$refs.detailSection?.scrollIntoView({ behavior: "smooth", block: "start" });
            });
        },

        async submitSignup(e: Event) {
            const form = e.target as HTMLFormElement;
            this.submitting = true;
            this.submitError = "";
            this.errors = {};

            const fd = new FormData(form);
            fd.set("event_id", this.selectedEvent?.id != null ? String(this.selectedEvent.id) : "");
            fd.set("event_date", this.selectedEvent?.event_date ?? this.selectedDate ?? "");
            fd.set("ticket_price", String(this.ticketPrice));

            try {
                const { error } = await actions.registerEvent(fd);
                if (error) {
                    if (isInputError(error)) {
                        this.errors = mapInputErrors(error.fields);
                        this.submitError = "请检查标红的输入项。";
                    } else {
                        this.submitError = error.message || "报名提交失败，请稍后重试。";
                    }
                    return;
                }
                this.submitted = true;
                form.reset();
            } catch {
                this.submitError = "网络异常，请稍后重试。";
            } finally {
                this.submitting = false;
            }
        },

        resetForm() {
            (this.$refs.signupForm as HTMLFormElement | undefined)?.reset();
            this.ticketPrice = this.selectedEvent?.tickets?.[0]?.price || 0;
            this.submitted = false;
            this.submitError = "";
            this.errors = {};
        },
    };
}

export function collabForm(): AlpineComponent<CollabFormState> {
    return {
        submitting: false,
        status: "idle",
        errors: {},

        async submitCollab(e: Event) {
            const form = e.target as HTMLFormElement;
            this.submitting = true;
            this.status = "idle";
            this.errors = {};

            try {
                const { error } = await actions.partnership(new FormData(form));
                if (error) {
                    if (isInputError(error)) {
                        this.errors = mapInputErrors(error.fields);
                    }
                    this.status = "error";
                    return;
                }
                form.reset();
                this.status = "success";
            } catch {
                this.status = "error";
            } finally {
                this.submitting = false;
            }
        },
    };
}

export function registerFormPage(): AlpineComponent<RegisterFormPageState> {
    return {
        submitting: false,
        submitted: false,
        hasError: false,
        cardName: "奥克兰小可爱",
        cardNumber: "YCxxxxxxxxxxx",
        cardRegisterDate: "10/2026",
        errors: {},

        async submitRegister(e: Event) {
            const form = e.target as HTMLFormElement;
            this.submitting = true;
            this.hasError = false;
            this.errors = {};

            const fd = new FormData(form);
            const trimmedName = String(fd.get("name") || "").trim() || "YuanClub 新成员";

            try {
                const { data, error } = await actions.registerMembership(fd);
                if (error) {
                    if (isInputError(error)) {
                        this.errors = mapInputErrors(error.fields);
                    }
                    this.hasError = true;
                    return;
                }
                this.cardName = trimmedName;
                this.cardRegisterDate = data?.regDate || this.cardRegisterDate;
                this.cardNumber = data?.cardNumber || this.cardNumber;
                this.submitted = true;
                form.reset();
            } catch {
                this.hasError = true;
            } finally {
                this.submitting = false;
            }
        },
    };
}

export function partyVideoCard(): AlpineComponent<PartyVideoCardState> {
    let unlockHandler: (() => void) | null = null;
    let beforePrepHandler: (() => void) | null = null;

    return {
        muted: true,
        isPlaying: false,
        init() {
            const video = this.$refs.video as HTMLVideoElement | undefined;
            if (!video) return;

            video.muted = this.muted;
            this.isPlaying = !video.paused;

            const onPlay = () => (this.isPlaying = true);
            const onPause = () => (this.isPlaying = false);
            video.addEventListener("play", onPlay);
            video.addEventListener("pause", onPause);

            unlockHandler = () => {
                if (!this.muted) return;
                void this.setMuted(false);
            };
            beforePrepHandler = () => {
                this.muted = true;
                video.muted = true;
                video.pause();
            };
            document.addEventListener("astro:before-preparation", beforePrepHandler, { once: true });

            const cleanup = () => {
                video.removeEventListener("play", onPlay);
                video.removeEventListener("pause", onPause);
                if (unlockHandler) {
                    window.removeEventListener("pointerdown", unlockHandler);
                    window.removeEventListener("keydown", unlockHandler);
                    unlockHandler = null;
                }
                if (beforePrepHandler) {
                    document.removeEventListener("astro:before-preparation", beforePrepHandler);
                    beforePrepHandler = null;
                }
            };
            document.addEventListener("astro:after-swap", cleanup, { once: true });
        },
        async toggleSound() {
            await this.setMuted(!this.muted);
        },
        async setMuted(nextMuted: boolean) {
            const video = this.$refs.video as HTMLVideoElement | undefined;
            if (!video) return;
            this.muted = nextMuted;
            video.muted = nextMuted;
            if (!nextMuted) {
                video.volume = 1;
                try {
                    await video.play();
                } catch {
                    this.muted = true;
                    video.muted = true;
                }
            }
        },
    };
}

export default (Alpine: Alpine): void => {
    Alpine.data("featuredEventCard", featuredEventCard);
    Alpine.data("eventCalendarPage", eventCalendarPage);
    Alpine.data("collabForm", collabForm);
    Alpine.data("registerFormPage", registerFormPage);
    Alpine.data("partyVideoCard", partyVideoCard);
};
