import type { Alpine, AlpineComponent } from "alpinejs";
import type { ClubEvent } from "../data/events";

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

interface EventSignupForm {
    name: string;
    contact: string;
    email: string;
    relationshipStatus: string;
    ageGroup: string;
    notes: string;
}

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
    form: EventSignupForm;
    readonly selectedEvent: ClubEvent | null;
    init(): void;
    selectDate(dateStr?: string): void;
    submitSignup(): Promise<void>;
    resetForm(): void;
}

interface CollabFormData {
    companyName: string;
    contactEmail: string;
    phone: string;
    partnershipType: string;
    summary: string;
}

interface CollabFormState {
    submitting: boolean;
    status: "idle" | "success" | "error";
    form: CollabFormData;
    submitCollab(): Promise<void>;
}

interface RegisterResponse {
    regDate: string;
    cardNumber: string;
}

interface RegisterFormData {
    name: string;
    mobile: string;
    gender: string;
    age: string;
    relationshipStatus: string;
    address: string;
    socialHandle: string;
    email: string;
    selfIntro: string;
}

interface RegisterFormPageState {
    submitting: boolean;
    submitted: boolean;
    hasError: boolean;
    cardName: string;
    cardNumber: string;
    cardRegisterDate: string;
    form: RegisterFormData;
    submitRegister(): Promise<void>;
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
        for (let b = 0; b < firstDay; b++) {
            cells.push({ day: null });
        }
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

const createInitialEventForm = (): EventSignupForm => ({
    name: "",
    contact: "",
    email: "",
    relationshipStatus: "单身",
    ageGroup: "18-25岁",
    notes: "",
});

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
        form: createInitialEventForm(),

        init() {
            const raw = this.$el.dataset.events || "[]";
            const parsed = JSON.parse(raw) as ClubEvent[];
            this.events = parsed;
            this.eventsMap = Object.fromEntries(parsed.map((e) => [e.date, e]));
            this.months = buildThreeMonthCalendar(this.eventsMap);

            const urlParams = new URLSearchParams(window.location.search);
            const queryDate = urlParams.get("date");
            const queryEvent = queryDate ? this.eventsMap[queryDate] : undefined;
            const initialEvent =
                (queryEvent && queryEvent.badge === "火热报名中" ? queryEvent : null) ||
                parsed.find((e) => e.badge === "火热报名中") ||
                null;

            this.selectedDate = initialEvent?.date || null;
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

            this.$nextTick(() => {
                this.$refs.detailSection?.scrollIntoView({
                    behavior: "smooth",
                    block: "start",
                });
            });
        },

        async submitSignup() {
            this.submitting = true;
            this.submitError = "";

            try {
                const payload = {
                    event_id: this.selectedEvent?.id ?? "",
                    event_date: this.selectedDate ?? "",
                    name: this.form.name,
                    contact: this.form.contact,
                    email: this.form.email,
                    relationship_status: this.form.relationshipStatus,
                    age_group: this.form.ageGroup,
                    ticket_price: Number(this.ticketPrice),
                    notes: this.form.notes,
                };

                const res = await fetch("/.netlify/functions/register-event", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(payload),
                });

                if (!res.ok) {
                    this.submitError = "报名提交失败，请检查网络或稍后重试。";
                    return;
                }

                this.submitted = true;
            } catch {
                this.submitError = "网络异常，请稍后重试。";
            } finally {
                this.submitting = false;
            }
        },

        resetForm() {
            this.form = createInitialEventForm();
            this.ticketPrice = this.selectedEvent?.tickets?.[0]?.price || 0;
            this.submitted = false;
            this.submitError = "";
        },
    };
}

const createInitialCollabForm = (): CollabFormData => ({
    companyName: "",
    contactEmail: "",
    phone: "",
    partnershipType: "场地共建",
    summary: "",
});

export function collabForm(): AlpineComponent<CollabFormState> {
    return {
        submitting: false,
        status: "idle",
        form: createInitialCollabForm(),

        async submitCollab() {
            this.submitting = true;
            this.status = "idle";

            try {
                const res = await fetch("/.netlify/functions/partnership", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        company_name: this.form.companyName.trim(),
                        contact_email: this.form.contactEmail.trim(),
                        contact_phone: this.form.phone.trim(),
                        partnership_type: this.form.partnershipType.trim(),
                        partnership_summary: this.form.summary.trim(),
                    }),
                });

                if (!res.ok) {
                    this.status = "error";
                    return;
                }

                this.form = createInitialCollabForm();
                this.status = "success";
            } catch {
                this.status = "error";
            } finally {
                this.submitting = false;
            }
        },
    };
}

const createInitialRegisterForm = (): RegisterFormData => ({
    name: "",
    mobile: "",
    gender: "男",
    age: "18-25岁",
    relationshipStatus: "单身",
    address: "",
    socialHandle: "",
    email: "",
    selfIntro: "",
});

export function registerFormPage(): AlpineComponent<RegisterFormPageState> {
    return {
        submitting: false,
        submitted: false,
        hasError: false,
        cardName: "奥克兰小可爱",
        cardNumber: "YCxxxxxxxxxxx",
        cardRegisterDate: "10/2026",
        form: createInitialRegisterForm(),

        async submitRegister() {
            this.submitting = true;
            this.hasError = false;

            const trimmedName = this.form.name.trim() || "YuanClub 新成员";

            try {
                const res = await fetch("/.netlify/functions/register-membership", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        name: trimmedName,
                        mobile: this.form.mobile.trim(),
                        gender: this.form.gender.trim(),
                        age: this.form.age.trim(),
                        relationship_status: this.form.relationshipStatus.trim(),
                        address: this.form.address.trim(),
                        social_handle: this.form.socialHandle.trim(),
                        email: this.form.email.trim(),
                        self_intro: this.form.selfIntro.trim(),
                    }),
                });

                if (!res.ok) {
                    this.hasError = true;
                    return;
                }

                const result = (await res.json()) as RegisterResponse;
                this.cardName = trimmedName;
                this.cardRegisterDate = result.regDate;
                this.cardNumber = result.cardNumber;
                this.submitted = true;
                this.form = createInitialRegisterForm();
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

            const onPlay = () => {
                this.isPlaying = true;
            };
            const onPause = () => {
                this.isPlaying = false;
            };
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

            // 防止 View Transitions 重复进出时留下悬挂监听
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
                    // 浏览器拦截有声自动播放时回退到静音
                    this.muted = true;
                    video.muted = true;
                }
            }
        },
    };
}

// ============================================================================
// Alpine Entrypoint
// ============================================================================

export default (Alpine: Alpine): void => {
    Alpine.data("featuredEventCard", featuredEventCard);
    Alpine.data("eventCalendarPage", eventCalendarPage);
    Alpine.data("collabForm", collabForm);
    Alpine.data("registerFormPage", registerFormPage);
    Alpine.data("partyVideoCard", partyVideoCard);
};
