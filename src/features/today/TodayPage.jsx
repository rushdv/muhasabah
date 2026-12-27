import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useOutletContext } from "react-router-dom";
import {
  BookHeart,
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flame,
  HeartHandshake,
  MapPin,
  Plus,
  Sparkles,
  Timer,
} from "lucide-react";
import { toast } from "sonner";
import {
  createDeed,
  fetchDailyHadith,
  fetchDayLedger,
  fetchPreferences,
  saveBookmarkItem,
  upsertDeedLog,
  upsertReflection,
} from "../../api/appApi";
import { useLanguage } from "../../context/LanguageContext";
import { useSession } from "../../lib/authClient";
import { guestStore } from "../../lib/guestStore";
import {
  formatGregorianLabel,
  formatLocalDateKey,
  getHijriDate,
  isFridayDateKey,
  parseDateKey,
  shiftDateKey,
} from "../../lib/islamicCalendar";
import { computePrayerTimes, formatPrayerTime, getCityMeta } from "../../lib/prayerTimes";
import FocusTimerModal from "./FocusTimerModal";
import NightlyJournalModal from "./NightlyJournalModal";
import QuickAddDeedModal from "./QuickAddDeedModal";

const CATEGORY_ORDER = ["prayers", "sunnah", "tazkiyah", "custom"];
const STATUS_CYCLE = ["open", "done", "partial", "missed", "excused"];

const STATUS_STYLE = {
  open: "border-gold-soft/30 bg-white/40 dark:bg-obsidian-950/30 text-slate-400",
  done: "border-emerald-500 bg-emerald-500 text-white shadow-sm",
  partial: "border-amber-500 bg-amber-500/20 text-amber-700 dark:text-amber-300",
  missed: "border-rose-500 bg-rose-500/15 text-rose-600 dark:text-rose-400",
  excused: "border-sky-500 bg-sky-500/15 text-sky-700 dark:text-sky-300",
};

const UNIT_LABEL = {
  minutes: { en: "min", bn: "মিনিট" },
  pages: { en: "pages", bn: "পৃষ্ঠা" },
  count: { en: "x", bn: "বার" },
  rakats: { en: "rakat", bn: "রাকাত" },
};

export default function TodayPage() {
  const { language, t } = useLanguage();
  const isBn = language === "bn";
  const { data: session } = useSession();
  const { openAuthModal } = useOutletContext() || {};
  const queryClient = useQueryClient();

  const todayKey = useMemo(() => formatLocalDateKey(new Date()), []);
  const [selectedDate, setSelectedDate] = useState(todayKey);
  const [guestVersion, setGuestVersion] = useState(0);

  const [journalOpen, setJournalOpen] = useState(false);
  const [timerOpen, setTimerOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [expandHadith, setExpandHadith] = useState(false);
  const [statusFilter, setStatusFilter] = useState("all");

  // Preferences
  const { data: serverPrefs } = useQuery({
    queryKey: ["preferences", session?.user?.id],
    queryFn: fetchPreferences,
    enabled: Boolean(session),
  });
  const prefs = session ? serverPrefs || guestStore.getPrefs() : guestStore.getPrefs();
  const cityMeta = getCityMeta(prefs.city_key);

  // Daily Ledger
  const { data: serverLedger, isLoading } = useQuery({
    queryKey: ["day-ledger", session?.user?.id, selectedDate],
    queryFn: () => fetchDayLedger(selectedDate),
    enabled: Boolean(session),
  });

  const ledger = useMemo(() => {
    if (session) return serverLedger || { date: selectedDate, deeds: [], logs: [], reflection: null };
    return guestStore.getDayLedger(selectedDate);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session, serverLedger, selectedDate, guestVersion]);

  // Daily Hadith (HadeethEnc — public)
  const { data: dailyHadith, isLoading: hadithLoading } = useQuery({
    queryKey: ["daily-hadith", language],
    queryFn: () => fetchDailyHadith(language),
    staleTime: 1000 * 60 * 60 * 6,
  });

  // Hijri & Prayer times (offline instant via adhan)
  const selectedDateObj = useMemo(() => parseDateKey(selectedDate), [selectedDate]);
  const hijri = useMemo(
    () => getHijriDate(selectedDateObj, prefs.hijri_offset || 0),
    [selectedDateObj, prefs.hijri_offset]
  );
  const prayerInfo = useMemo(
    () =>
      computePrayerTimes({
        lat: prefs.lat ?? cityMeta.lat,
        lon: prefs.lon ?? cityMeta.lon,
        method: prefs.prayer_method || "karachi",
        hanafiAsr: prefs.hanafi_asr ?? true,
        date: selectedDateObj,
      }),
    [prefs.lat, prefs.lon, prefs.prayer_method, prefs.hanafi_asr, cityMeta.lat, cityMeta.lon, selectedDateObj]
  );

  // Mutations (with optimistic feel)
  const logMutation = useMutation({
    mutationFn: async (payload) => {
      if (session) return upsertDeedLog(payload);
      return guestStore.upsertLog(payload);
    },
    onSuccess: () => {
      if (session) {
        queryClient.invalidateQueries({ queryKey: ["day-ledger", session.user.id, selectedDate] });
        queryClient.invalidateQueries({ queryKey: ["insights"] });
      } else {
        setGuestVersion((v) => v + 1);
      }
    },
    onError: () => toast.error(isBn ? "সংরক্ষণ করা যায়নি" : "Failed to save log"),
  });

  const reflectionMutation = useMutation({
    mutationFn: async (payload) => {
      if (session) return upsertReflection(payload);
      return guestStore.upsertReflection(payload);
    },
    onSuccess: () => {
      if (session) {
        queryClient.invalidateQueries({ queryKey: ["day-ledger", session.user.id, selectedDate] });
        queryClient.invalidateQueries({ queryKey: ["insights"] });
      } else {
        setGuestVersion((v) => v + 1);
      }
      setJournalOpen(false);
      toast.success(isBn ? "রাতের মুহাসাবাহ সংরক্ষিত হয়েছে" : "Reflection saved");
    },
    onError: () => toast.error(isBn ? "সংরক্ষণ করা যায়নি" : "Failed to save reflection"),
  });

  const addDeedMutation = useMutation({
    mutationFn: async (payload) => {
      if (session) return createDeed(payload);
      return guestStore.createDeed(payload);
    },
    onSuccess: () => {
      if (session) {
        queryClient.invalidateQueries({ queryKey: ["day-ledger", session.user.id, selectedDate] });
        queryClient.invalidateQueries({ queryKey: ["deeds"] });
      } else {
        setGuestVersion((v) => v + 1);
      }
      toast.success(isBn ? "নতুন আমল যোগ হয়েছে" : "Deed added");
    },
    onError: () => toast.error(isBn ? "আমল যোগ করা যায়নি" : "Failed to add deed"),
  });

  // Compute visible deeds for the selected day
  const isFriday = isFridayDateKey(selectedDate);
  const logsByDeedId = useMemo(() => {
    const map = new Map();
    for (const l of ledger.logs || []) map.set(l.deed_id, l);
    return map;
  }, [ledger.logs]);

  const activeDeeds = useMemo(
    () =>
      (ledger.deeds || []).filter((d) => {
        if (!d.is_active) return false;
        if (d.schedule_rule === "friday" && !isFriday) return false;
        if (d.schedule_rule === "ramadan" && !hijri.isRamadan) return false;
        return true;
      }),
    [ledger.deeds, isFriday, hijri.isRamadan]
  );

  const groupedDeeds = useMemo(() => {
    const groups = { prayers: [], sunnah: [], tazkiyah: [], custom: [] };
    for (const d of activeDeeds) {
      const key = groups[d.category] ? d.category : "custom";
      groups[key].push(d);
    }
    return groups;
  }, [activeDeeds]);

  const progressStats = useMemo(() => {
    const total = activeDeeds.length;
    if (total === 0) return { completed: 0, total: 0, pct: 0 };
    let score = 0;
    for (const d of activeDeeds) {
      const log = logsByDeedId.get(d.id);
      if (!log) continue;
      if (log.status === "done" || log.status === "excused") score += 1;
      else if (log.status === "partial") score += 0.5;
    }
    return {
      completed: Math.round(score * 10) / 10,
      total,
      pct: Math.round((score / total) * 100),
    };
  }, [activeDeeds, logsByDeedId]);

  const handleTogglePrimary = (deed) => {
    const existing = logsByDeedId.get(deed.id);
    const nextStatus = existing?.status === "done" ? "open" : "done";
    const nextValue = nextStatus === "done" ? Math.max(deed.target_value || 1, existing?.value || 0) : 0;
    logMutation.mutate({
      deed_id: deed.id,
      log_date: selectedDate,
      status: nextStatus,
      value: nextValue,
    });
  };

  const handleCycleStatus = (deed) => {
    const existing = logsByDeedId.get(deed.id);
    const currentIdx = STATUS_CYCLE.indexOf(existing?.status || "open");
    const nextStatus = STATUS_CYCLE[(currentIdx + 1) % STATUS_CYCLE.length];
    logMutation.mutate({
      deed_id: deed.id,
      log_date: selectedDate,
      status: nextStatus,
      value: nextStatus === "done" ? deed.target_value || 1 : existing?.value || 0,
    });
  };

  const handleIncrementValue = (deed, delta) => {
    const existing = logsByDeedId.get(deed.id);
    const nextValue = Math.max(0, (Number(existing?.value) || 0) + delta);
    const target = deed.target_value || 1;
    const nextStatus = nextValue >= target ? "done" : nextValue > 0 ? "partial" : "open";
    logMutation.mutate({
      deed_id: deed.id,
      log_date: selectedDate,
      status: nextStatus,
      value: nextValue,
    });
  };

  const handleBookmarkHadith = async () => {
    if (!dailyHadith) return;
    const item = {
      item_type: "hadith",
      item_key: `hadeethenc:${dailyHadith.id}`,
      title: dailyHadith.title,
      arabic: dailyHadith.hadeeth_ar,
      translation: dailyHadith.hadeeth,
      meta: { attribution: dailyHadith.attribution, grade: dailyHadith.grade },
    };
    try {
      if (session) await saveBookmarkItem(item);
      else guestStore.addSaved(item);
      toast.success(isBn ? "হাদিসটি সংরক্ষিত হয়েছে" : "Hadith bookmarked");
      queryClient.invalidateQueries({ queryKey: ["saved-items"] });
    } catch {
      toast.error(isBn ? "সংরক্ষণ করা যায়নি" : "Failed to save hadith");
    }
  };

  // Progress Ring SVG math
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (progressStats.pct / 100) * circumference;

  return (
    <div className="space-y-5 md:space-y-6">
      {/* Guest mode notice */}
      {!session && (
        <div className="rounded-2xl border border-gold-soft/30 bg-gold-soft/10 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-medium text-slate-800 dark:text-gold-glow">
            {t("today.guestBanner")}
          </span>
          <button
            onClick={() => openAuthModal?.()}
            className="px-3 py-1 rounded-lg bg-slate-950 dark:bg-gold-soft text-marfil dark:text-slate-950 font-bold text-[11px]"
          >
            {t("nav.signIn")}
          </button>
        </div>
      )}

      {/* Sacred Night Hero Card */}
      <section className="divine-card-container divine-gold-card p-5 md:p-7">
        <div className="geometric-pattern" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-gold-glow">
              <span className="inline-flex items-center gap-1">
                <MapPin size={11} />
                {isBn ? cityMeta.nameBn : cityMeta.nameEn}
              </span>
              {hijri.isWhiteDay && (
                <span className="px-2 py-0.5 rounded-full bg-gold-soft/20 border border-gold-soft/40">
                  {isBn ? "আইয়ামে বীজ" : "White Day"}
                </span>
              )}
              {hijri.isFriday && (
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-200">
                  {isBn ? "জুমুআ মুবারক" : "Jumu'ah Mubarak"}
                </span>
              )}
            </div>

            <h2 className="text-2xl md:text-3xl font-semibold text-marfil leading-tight">
              {isBn ? hijri.formattedBn : hijri.formattedEn}
            </h2>
            <p className="text-xs md:text-sm text-marfil/70">
              {formatGregorianLabel(selectedDate, language)}
            </p>

            {/* Next prayer pill */}
            <div className="inline-flex items-center gap-2 mt-2 px-3 py-1.5 rounded-xl bg-white/10 border border-gold-soft/30 text-xs">
              <Clock size={14} className="text-gold-soft" />
              <span className="text-marfil/80">{t("today.nextPrayer")}:</span>
              <strong className="text-gold-glow">
                {isBn ? prayerInfo.next.labelBn : prayerInfo.next.labelEn}
              </strong>
              <span className="text-marfil/60">·</span>
              <span className="font-mono text-marfil">{formatPrayerTime(prayerInfo.next.time)}</span>
              <span className="px-1.5 py-0.5 rounded-md bg-gold-soft/20 text-gold-glow text-[10px] font-bold">
                {prayerInfo.next.countdownText}
              </span>
            </div>
          </div>

          {/* Completion Ring */}
          <div className="flex items-center gap-4 self-start md:self-center">
            <div className="relative w-24 h-24 shrink-0">
              <svg className="w-24 h-24 -rotate-90" viewBox="0 0 96 96">
                <circle
                  cx="48"
                  cy="48"
                  r={radius}
                  fill="none"
                  stroke="rgba(255,255,255,0.12)"
                  strokeWidth="8"
                />
                <circle
                  cx="48"
                  cy="48"
                  r={radius}
                  fill="none"
                  stroke="var(--color-gold-soft)"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  className="transition-all duration-500"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-xl font-serif font-bold text-marfil">{progressStats.pct}%</span>
                <span className="text-[9px] font-bold text-gold-glow">
                  {progressStats.completed}/{progressStats.total}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* 5 Prayer Times Strip */}
        <div className="relative z-10 grid grid-cols-5 gap-2 mt-5 pt-4 border-t border-white/10">
          {prayerInfo.list.map((p) => {
            const isNext = prayerInfo.next.key === p.key;
            return (
              <div
                key={p.key}
                className={`text-center py-2 px-1 rounded-xl border transition-all ${
                  isNext
                    ? "bg-gold-soft/20 border-gold-soft/50 text-gold-glow"
                    : "bg-white/5 border-white/10 text-marfil/80"
                }`}
              >
                <div className="text-[10px] font-bold uppercase tracking-wide">
                  {isBn ? p.labelBn : p.labelEn}
                </div>
                <div className="text-[11px] font-semibold mt-0.5 font-mono">
                  {formatPrayerTime(p.time)}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Date Switcher & Quick Action Buttons */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setSelectedDate((d) => shiftDateKey(d, -1))}
            className="w-9 h-9 rounded-xl bg-white/70 dark:bg-obsidian-900 border border-gold-soft/20 flex items-center justify-center hover:bg-gold-soft/10"
            aria-label="Previous day"
          >
            <ChevronLeft size={16} />
          </button>
          <button
            onClick={() => setSelectedDate(todayKey)}
            className="px-4 h-9 rounded-xl bg-white/70 dark:bg-obsidian-900 border border-gold-soft/20 text-xs font-bold hover:bg-gold-soft/10"
          >
            {selectedDate === todayKey
              ? isBn
                ? "আজ"
                : "Today"
              : formatGregorianLabel(selectedDate, language)}
          </button>
          <button
            onClick={() => setSelectedDate((d) => shiftDateKey(d, 1))}
            className="w-9 h-9 rounded-xl bg-white/70 dark:bg-obsidian-900 border border-gold-soft/20 flex items-center justify-center hover:bg-gold-soft/10"
            aria-label="Next day"
          >
            <ChevronRight size={16} />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setJournalOpen(true)}
            className="flex items-center gap-1.5 px-3.5 h-9 rounded-xl bg-slate-950 dark:bg-gold-soft text-marfil dark:text-slate-950 text-xs font-bold shadow-sm hover:opacity-90"
          >
            <BookHeart size={14} />
            <span>{t("today.nightlyJournal")}</span>
          </button>
          <button
            onClick={() => setTimerOpen(true)}
            className="flex items-center gap-1.5 px-3.5 h-9 rounded-xl bg-white/80 dark:bg-obsidian-900 border border-gold-soft/25 text-xs font-bold hover:bg-gold-soft/10"
          >
            <Timer size={14} className="text-gold-rich dark:text-gold-soft" />
            <span>{t("today.focusTimer")}</span>
          </button>
          <button
            onClick={() => setAddOpen(true)}
            className="flex items-center gap-1.5 px-3.5 h-9 rounded-xl bg-white/80 dark:bg-obsidian-900 border border-gold-soft/25 text-xs font-bold hover:bg-gold-soft/10"
          >
            <Plus size={14} className="text-gold-rich dark:text-gold-soft" />
            <span>{t("today.addDeed")}</span>
          </button>
        </div>
      </div>

      {/* Excuse Mode Notice */}
      {prefs.excuse_active && (
        <div className="rounded-2xl border border-sky-400/30 bg-sky-500/10 px-4 py-3 flex items-center gap-2.5 text-xs font-medium text-sky-800 dark:text-sky-200">
          <HeartHandshake size={16} className="shrink-0" />
          <span>{t("today.excuseActive")}</span>
        </div>
      )}

      {/* Categorized Daily Deeds Ledger */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
        {[
          { id: "all", en: "All", bn: "সব" },
          { id: "open", en: "Open", bn: "বাকি" },
          { id: "done", en: "Done", bn: "সম্পন্ন" },
          { id: "missed", en: "Missed", bn: "মিস" },
        ].map((f) => (
          <button
            key={f.id}
            onClick={() => setStatusFilter(f.id)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-medium border whitespace-nowrap transition-all ${
              statusFilter === f.id
                ? "bg-slate-950 text-gold-soft border-gold-soft dark:bg-gold-soft dark:text-slate-950"
                : "border-gold-soft/20 opacity-70 hover:opacity-100"
            }`}
          >
            {isBn ? f.bn : f.en}
          </button>
        ))}
      </div>

      {isLoading && session ? (
        <div className="flex justify-center py-12">
          <div className="w-10 h-10 border-4 border-gold-soft border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <div className="space-y-4">
          {CATEGORY_ORDER.map((cat) => {
            const rawList = groupedDeeds[cat] || [];
            const list =
              statusFilter === "all"
                ? rawList
                : rawList.filter((d) => (logsByDeedId.get(d.id)?.status || "open") === statusFilter);
            if (list.length === 0) return null;
            return (
              <section key={cat} className="celestial-card rounded-[1.75rem] p-4 md:p-5 space-y-2.5">
                <div className="flex items-center justify-between px-1">
                  <h3 className="text-sm font-semibold text-gold-rich dark:text-gold-soft">
                    {t(`today.categories.${cat}`)}
                  </h3>
                  <span className="text-[11px] font-medium opacity-60">
                    {
                      list.filter((d) => {
                        const s = logsByDeedId.get(d.id)?.status;
                        return s === "done" || s === "excused";
                      }).length
                    }
                    /{list.length}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {list.map((deed) => {
                    const log = logsByDeedId.get(deed.id);
                    const status = log?.status || "open";
                    const value = Number(log?.value) || 0;
                    const target = deed.target_value || 1;
                    const isQuantified = deed.unit !== "tick";
                    const step = deed.unit === "minutes" ? 5 : 1;
                    const pct = isQuantified ? Math.min(100, Math.round((value / target) * 100)) : 0;

                    return (
                      <div
                        key={deed.id}
                        className="rounded-2xl border border-gold-soft/15 bg-white/60 dark:bg-obsidian-950/35 p-3 flex flex-col gap-2 transition-all hover:border-gold-soft/35"
                      >
                        <div className="flex items-center gap-3">
                          {/* Primary check toggle */}
                          <button
                            onClick={() => handleTogglePrimary(deed)}
                            className={`w-7 h-7 rounded-lg border-2 flex items-center justify-center shrink-0 transition-all ${
                              STATUS_STYLE[status] || STATUS_STYLE.open
                            }`}
                            aria-label="Toggle status"
                          >
                            {status === "done" && <Check size={14} strokeWidth={3.5} />}
                            {status === "partial" && <span className="text-[10px] font-black">½</span>}
                            {status === "missed" && <span className="text-[10px] font-black">✕</span>}
                            {status === "excused" && <span className="text-[10px] font-black">E</span>}
                          </button>

                          {/* Title */}
                          <div className="flex-1 min-w-0">
                            <p
                              className={`text-sm font-medium truncate ${
                                status === "done"
                                  ? "line-through opacity-50"
                                  : ""
                              }`}
                            >
                              {isBn ? deed.title_bn : deed.title_en}
                            </p>
                            {isQuantified && (
                              <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">
                                {value} / {target}{" "}
                                {UNIT_LABEL[deed.unit]?.[isBn ? "bn" : "en"] || deed.unit}
                              </p>
                            )}
                          </div>

                          {/* Status cycle badge */}
                          <button
                            onClick={() => handleCycleStatus(deed)}
                            className="px-2 py-1 rounded-lg text-[10px] font-bold border border-gold-soft/20 bg-white/70 dark:bg-obsidian-900/70 text-slate-600 dark:text-slate-300 hover:border-gold-soft shrink-0"
                            title={isBn ? "স্ট্যাটাস পরিবর্তন করুন" : "Cycle status"}
                          >
                            {t(`today.status.${status}`)}
                          </button>
                        </div>

                        {/* Stepper + Progress bar for quantified deeds */}
                        {isQuantified && (
                          <div className="flex items-center gap-2 pl-10">
                            <div className="flex-1 h-1.5 rounded-full bg-slate-900/10 dark:bg-white/10 overflow-hidden">
                              <div
                                className="h-full bg-gold-soft rounded-full transition-all duration-300"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                            <button
                              onClick={() => handleIncrementValue(deed, -step)}
                              className="px-1.5 py-0.5 rounded-md text-[10px] font-bold border border-gold-soft/20 hover:bg-gold-soft/10"
                            >
                              -{step}
                            </button>
                            <button
                              onClick={() => handleIncrementValue(deed, step)}
                              className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-950 dark:bg-gold-soft text-marfil dark:text-slate-950"
                            >
                              +{step}
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {/* Daily Hadith Card (HadeethEnc / IslamHouse Ecosystem) */}
      <section className="celestial-card rounded-[1.75rem] p-5 md:p-6 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles size={16} className="text-gold-rich dark:text-gold-soft" />
            <h3 className="text-sm font-semibold text-gold-rich dark:text-gold-soft">
              {t("today.dailyHadith")}
            </h3>
          </div>
          {dailyHadith && (
            <button
              onClick={handleBookmarkHadith}
              className="p-2 rounded-xl border border-gold-soft/20 hover:bg-gold-soft/10 text-slate-600 dark:text-gold-soft"
              title={isBn ? "সংরক্ষণ করুন" : "Save Hadith"}
            >
              <Bookmark size={14} />
            </button>
          )}
        </div>

        {hadithLoading ? (
          <div className="h-16 rounded-xl bg-slate-900/5 dark:bg-white/5 animate-pulse" />
        ) : dailyHadith ? (
          <div className="space-y-2.5">
            {dailyHadith.hadeeth_ar && (
              <p
                dir="rtl"
                className="arabic-text text-lg md:text-xl leading-loose text-slate-900 dark:text-gold-glow/90 text-right"
              >
                {dailyHadith.hadeeth_ar}
              </p>
            )}
            <p className="text-sm leading-relaxed text-slate-800 dark:text-slate-200">
              {dailyHadith.hadeeth || dailyHadith.title}
            </p>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-gold-soft/10 text-[11px]">
              <div className="flex flex-wrap items-center gap-2">
                {dailyHadith.attribution && (
                  <span className="font-semibold text-gold-rich dark:text-gold-soft">
                    {dailyHadith.attribution}
                  </span>
                )}
                {dailyHadith.grade && (
                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-bold">
                    {dailyHadith.grade}
                  </span>
                )}
              </div>
              {dailyHadith.explanation && (
                <button
                  onClick={() => setExpandHadith((v) => !v)}
                  className="font-bold text-slate-600 dark:text-slate-300 hover:underline"
                >
                  {expandHadith
                    ? isBn
                      ? "ব্যাখ্যা লুকান"
                      : "Hide Explanation"
                    : isBn
                      ? "ব্যাখ্যা দেখুন"
                      : "Read Explanation"}
                </button>
              )}
            </div>
            {expandHadith && dailyHadith.explanation && (
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300 bg-white/50 dark:bg-obsidian-950/40 p-3 rounded-xl border border-gold-soft/15 whitespace-pre-line">
                {dailyHadith.explanation}
              </p>
            )}
            <p className="text-[10px] text-slate-400">
              Source:{" "}
              <a
                href="https://hadeethenc.com"
                target="_blank"
                rel="noreferrer"
                className="underline hover:text-gold-soft"
              >
                HadeethEnc.com
              </a>{" "}
              / IslamHouse.com
            </p>
          </div>
        ) : (
          <p className="text-xs text-slate-500 flex items-center gap-2">
            <Flame size={14} />
            {isBn ? "আজকের হাদিস লোড করা যায়নি।" : "Could not load today's hadith right now."}
          </p>
        )}
      </section>

      {/* Modals */}
      <NightlyJournalModal
        isOpen={journalOpen}
        onClose={() => setJournalOpen(false)}
        initialData={ledger.reflection}
        language={language}
        saving={reflectionMutation.isPending}
        onSave={(data) => reflectionMutation.mutate({ log_date: selectedDate, ...data })}
      />
      <FocusTimerModal isOpen={timerOpen} onClose={() => setTimerOpen(false)} language={language} />
      <QuickAddDeedModal
        isOpen={addOpen}
        onClose={() => setAddOpen(false)}
        language={language}
        onAdd={(payload) => addDeedMutation.mutate(payload)}
      />
    </div>
  );
}
