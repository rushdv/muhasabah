import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import {
  BarChart3,
  BookHeart,
  BookOpen,
  Bookmark,
  CheckCircle2,
  ChevronRight,
  Clock,
  Compass,
  Flame,
  MapPin,
  MoonStar,
  ScrollText,
  Sparkles,
  Timer,
} from "lucide-react";
import { toast } from "sonner";
import { fetchDailyHadith, fetchDayLedger, fetchPreferences, saveBookmarkItem } from "../../api/appApi";
import { useLanguage } from "../../context/LanguageContext";
import { useSession } from "../../lib/authClient";
import { computeGuestInsights, guestStore } from "../../lib/guestStore";
import { formatGregorianLabel, formatLocalDateKey, getHijriDate } from "../../lib/islamicCalendar";
import { computePrayerTimes, formatPrayerTime, getCityMeta } from "../../lib/prayerTimes";
import FocusTimerModal from "../today/FocusTimerModal";
import NightlyJournalModal from "../today/NightlyJournalModal";

export default function HomePage() {
  const { language } = useLanguage();
  const isBn = language === "bn";
  const navigate = useNavigate();
  const { data: session } = useSession();
  const queryClient = useQueryClient();

  const todayKey = useMemo(() => formatLocalDateKey(new Date()), []);
  const [journalOpen, setJournalOpen] = useState(false);
  const [timerOpen, setTimerOpen] = useState(false);
  const [guestVersion, setGuestVersion] = useState(0);

  const { data: serverPrefs } = useQuery({
    queryKey: ["preferences", session?.user?.id],
    queryFn: fetchPreferences,
    enabled: Boolean(session),
  });
  const prefs = session ? serverPrefs || guestStore.getPrefs() : guestStore.getPrefs();
  const cityMeta = getCityMeta(prefs.city_key);

  const { data: serverLedger } = useQuery({
    queryKey: ["day-ledger", session?.user?.id, todayKey],
    queryFn: () => fetchDayLedger(todayKey),
    enabled: Boolean(session),
  });
  const ledger = useMemo(() => {
    if (session) return serverLedger || { deeds: [], logs: [], reflection: null };
    return guestStore.getDayLedger(todayKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session, serverLedger, todayKey, guestVersion]);

  const { data: dailyHadith, isLoading: hadithLoading } = useQuery({
    queryKey: ["daily-hadith", language],
    queryFn: () => fetchDailyHadith(language),
    staleTime: 1000 * 60 * 60 * 6,
  });

  const hijri = useMemo(() => getHijriDate(new Date(), prefs.hijri_offset || 0), [prefs.hijri_offset]);
  const prayerInfo = useMemo(
    () =>
      computePrayerTimes({
        lat: prefs.lat ?? cityMeta.lat,
        lon: prefs.lon ?? cityMeta.lon,
        method: prefs.prayer_method || "karachi",
        hanafiAsr: prefs.hanafi_asr ?? true,
      }),
    [prefs.lat, prefs.lon, prefs.prayer_method, prefs.hanafi_asr, cityMeta.lat, cityMeta.lon]
  );

  const stats = useMemo(() => {
    const active = (ledger.deeds || []).filter((d) => d.is_active && d.schedule_rule === "daily");
    const logMap = new Map((ledger.logs || []).map((l) => [l.deed_id, l]));
    let score = 0;
    for (const d of active) {
      const s = logMap.get(d.id)?.status;
      if (s === "done" || s === "excused") score += 1;
      else if (s === "partial") score += 0.5;
    }
    const total = active.length;
    const pct = total > 0 ? Math.round((score / total) * 100) : 0;
    const streak = computeGuestInsights(30).streak.current;
    return { completed: Math.round(score * 10) / 10, total, pct, streak };
  }, [ledger]);

  const modules = [
    {
      to: "/muhasaba",
      icon: CheckCircle2,
      title: isBn ? "মুহাসাবাহ ও তাজকিয়া" : "Muhasabah & Tazkiyah",
      desc: isBn ? "নামাজ, সুন্নাহ ও দৈনিক আমল" : "Salah, Sunnah & daily habits",
    },
    {
      to: "/quran",
      icon: BookOpen,
      title: isBn ? "আল-কুরআন" : "Al-Quran",
      desc: isBn ? "সূরা, পারা, তাফসির ও অডিও" : "Surahs, Juz, tafsir & audio",
    },
    {
      to: "/hadith",
      icon: ScrollText,
      title: isBn ? "আল-হাদিস" : "Al-Hadith",
      desc: isBn ? "বুখারী, মুসলিমসহ ৬টি গ্রন্থ" : "6 Books, chapters & topics",
    },
    {
      to: "/azkar",
      icon: Sparkles,
      title: isBn ? "আজকার ও দোয়া" : "Azkar & Dua",
      desc: isBn ? "সকাল-সন্ধ্যা ও মাসনুন দোয়া" : "Daily remembrance & counters",
    },
    {
      to: "/ramadan",
      icon: MoonStar,
      title: isBn ? "রমজান হাব" : "Ramadan Hub",
      desc: isBn ? "৩০ দিনের প্ল্যানার ও র‍্যাপড" : "30-day planner & wrapped",
    },
    {
      to: "/insights",
      icon: BarChart3,
      title: isBn ? "বিশ্লেষণ ও কাজা" : "Insights & Qada",
      desc: isBn ? "ধারাবাহিকতা, কাজা ও রিপোর্ট" : "Progress, Qada & badges",
    },
  ];

  const handleSaveReflection = (data) => {
    guestStore.upsertReflection({ log_date: todayKey, ...data });
    setGuestVersion((v) => v + 1);
    setJournalOpen(false);
    toast.success(isBn ? "রাতের মুহাসাবাহ সংরক্ষিত হয়েছে" : "Reflection saved");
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
      toast.success(isBn ? "হাদিসটি সংরক্ষিত হয়েছে" : "Hadith saved");
      queryClient.invalidateQueries({ queryKey: ["saved-items"] });
    } catch {
      guestStore.addSaved(item);
      toast.success(isBn ? "ডিভাইসে সংরক্ষিত হয়েছে" : "Saved locally");
    }
  };

  const radius = 26;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (stats.pct / 100) * circumference;

  return (
    <div className="space-y-4 md:space-y-5">
      {/* Compact Hero Card */}
      <section className="divine-card-container divine-gold-card p-4 sm:p-6">
        <div className="geometric-pattern" />
        <div className="relative z-10 flex items-start justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <p className="text-[11px] font-medium text-gold-glow inline-flex items-center gap-1">
              <MapPin size={11} />
              <span>{isBn ? cityMeta.nameBn : cityMeta.nameEn}</span>
              <span className="opacity-60">·</span>
              <span>{isBn ? "আসসালামু আলাইকুম" : "Assalamu Alaykum"}</span>
            </p>
            <h2 className="text-xl sm:text-3xl font-semibold text-marfil leading-snug">
              {isBn ? hijri.formattedBn : hijri.formattedEn}
            </h2>
            <p className="text-xs text-marfil/70">{formatGregorianLabel(todayKey, language)}</p>
          </div>
          <div className="px-2.5 py-1.5 rounded-xl bg-white/10 border border-gold-soft/25 text-right shrink-0">
            <p className="text-[10px] text-gold-glow">{isBn ? "পরবর্তী" : "Next"}</p>
            <p className="text-xs font-semibold text-marfil">
              {isBn ? prayerInfo.next.labelBn : prayerInfo.next.labelEn}
            </p>
            <p className="text-[11px] font-mono text-marfil/80">
              {prayerInfo.next.countdownText}
            </p>
          </div>
        </div>

        {/* 5 Prayer Times Strip */}
        <div className="relative z-10 grid grid-cols-5 gap-1.5 mt-4 pt-3.5 border-t border-white/10">
          {prayerInfo.list.map((p) => {
            const isNext = prayerInfo.next.key === p.key;
            return (
              <div
                key={p.key}
                className={`text-center py-2 px-0.5 rounded-xl border ${
                  isNext
                    ? "bg-gold-soft/20 border-gold-soft/45 text-gold-glow"
                    : "bg-white/5 border-white/10 text-marfil/80"
                }`}
              >
                <div className="text-[10px] font-medium truncate">
                  {isBn ? p.labelBn : p.labelEn}
                </div>
                <div className="text-[10px] font-mono mt-0.5 opacity-90">
                  {formatPrayerTime(p.time).replace(" AM", "").replace(" PM", "")}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Today Progress Summary Card */}
      <button
        type="button"
        onClick={() => navigate("/muhasaba")}
        className="w-full celestial-card p-4 flex items-center justify-between gap-3 text-left hover:border-gold-soft/40 active:scale-[0.99] transition-all"
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="relative w-16 h-16 shrink-0">
            <svg className="w-16 h-16 -rotate-90" viewBox="0 0 64 64">
              <circle cx="32" cy="32" r={radius} fill="none" stroke="currentColor" className="opacity-10" strokeWidth="5.5" />
              <circle
                cx="32"
                cy="32"
                r={radius}
                fill="none"
                stroke="var(--color-gold-soft)"
                strokeWidth="5.5"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
              />
            </svg>
            <span className="absolute inset-0 flex items-center justify-center text-sm font-semibold">
              {stats.pct}%
            </span>
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-semibold">
              {isBn ? "আজকের মুহাসাবাহ" : "Today's Muhasabah"}
            </h3>
            <p className="text-xs opacity-65 mt-0.5">
              {isBn
                ? `${stats.completed}/${stats.total}টি আমল সম্পন্ন`
                : `${stats.completed} of ${stats.total} deeds done`}
            </p>
            <p className="text-[11px] text-gold-rich dark:text-gold-soft inline-flex items-center gap-1 mt-1 font-medium">
              <Flame size={12} />
              <span>{isBn ? `${stats.streak} দিনের ধারাবাহিকতা` : `${stats.streak}-day streak`}</span>
            </p>
          </div>
        </div>
        <ChevronRight size={18} className="opacity-45 shrink-0" />
      </button>

      {/* Quick Tools Strip */}
      <div className="grid grid-cols-3 gap-2">
        <button
          onClick={() => setJournalOpen(true)}
          className="celestial-card rounded-2xl p-3 flex flex-col items-center justify-center gap-1.5 min-h-[70px] hover:border-gold-soft/40 active:scale-[0.98] transition-all"
        >
          <BookHeart size={18} className="text-gold-rich dark:text-gold-soft" />
          <span className="text-[11px] font-medium text-center leading-tight">
            {isBn ? "রাতের জার্নাল" : "Nightly Journal"}
          </span>
        </button>
        <button
          onClick={() => setTimerOpen(true)}
          className="celestial-card rounded-2xl p-3 flex flex-col items-center justify-center gap-1.5 min-h-[70px] hover:border-gold-soft/40 active:scale-[0.98] transition-all"
        >
          <Timer size={18} className="text-gold-rich dark:text-gold-soft" />
          <span className="text-[11px] font-medium text-center leading-tight">
            {isBn ? "তাসবিহ / টাইমার" : "Tasbih & Timer"}
          </span>
        </button>
        <button
          onClick={() => navigate("/settings")}
          className="celestial-card rounded-2xl p-3 flex flex-col items-center justify-center gap-1.5 min-h-[70px] hover:border-gold-soft/40 active:scale-[0.98] transition-all"
        >
          <Compass size={18} className="text-gold-rich dark:text-gold-soft" />
          <span className="text-[11px] font-medium text-center leading-tight">
            {isBn ? `কিবলা ${prayerInfo.qiblaDegrees}°` : `Qibla ${prayerInfo.qiblaDegrees}°`}
          </span>
        </button>
      </div>

      {/* App Modules Grid (2x3 mobile, 3x2 desktop) */}
      <section className="space-y-2.5">
        <h3 className="text-xs font-semibold opacity-60 px-1 uppercase tracking-wider">
          {isBn ? "সকল বিভাগ" : "Explore Modules"}
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-2.5 sm:gap-3.5">
          {modules.map((m) => {
            const Icon = m.icon;
            return (
              <button
                key={m.to}
                type="button"
                onClick={() => navigate(m.to)}
                className="celestial-card rounded-2xl p-4 text-left flex flex-col justify-between gap-3 min-h-[112px] hover:border-gold-soft/40 active:scale-[0.98] transition-all"
              >
                <div className="w-9 h-9 rounded-xl bg-gold-soft/15 text-gold-rich dark:text-gold-soft flex items-center justify-center">
                  <Icon size={19} />
                </div>
                <div>
                  <h4 className="text-sm font-semibold leading-snug">{m.title}</h4>
                  <p className="text-[11px] opacity-60 mt-0.5 line-clamp-2">{m.desc}</p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Compact Daily Hadith */}
      <section className="celestial-card p-4 sm:p-5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-gold-rich dark:text-gold-soft">
            <Clock size={13} />
            <span>{isBn ? "আজকের হাদিস" : "Hadith of the Day"}</span>
          </div>
          {dailyHadith && (
            <button
              onClick={handleBookmarkHadith}
              className="p-1.5 rounded-lg border border-gold-soft/20 hover:bg-gold-soft/10"
              aria-label="Bookmark hadith"
            >
              <Bookmark size={13} />
            </button>
          )}
        </div>

        {hadithLoading ? (
          <div className="h-12 rounded-xl bg-slate-900/5 dark:bg-white/5 animate-pulse" />
        ) : dailyHadith ? (
          <>
            <p className="text-xs sm:text-sm leading-relaxed opacity-90 line-clamp-4">
              {dailyHadith.hadeeth || dailyHadith.title}
            </p>
            <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-gold-soft/10 text-[11px]">
              <span className="text-gold-rich dark:text-gold-soft font-medium truncate">
                {dailyHadith.attribution}
              </span>
              <button
                onClick={() => navigate("/hadith")}
                className="font-medium opacity-70 hover:opacity-100 shrink-0"
              >
                {isBn ? "আরও পড়ুন →" : "Read more →"}
              </button>
            </div>
          </>
        ) : null}
      </section>

      <NightlyJournalModal
        isOpen={journalOpen}
        onClose={() => setJournalOpen(false)}
        initialData={ledger.reflection}
        language={language}
        saving={false}
        onSave={handleSaveReflection}
      />
      <FocusTimerModal isOpen={timerOpen} onClose={() => setTimerOpen(false)} language={language} />
    </div>
  );
}
