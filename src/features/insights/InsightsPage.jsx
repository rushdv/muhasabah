import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Award,
  Download,
  Flame,
  Minus,
  Plus,
  Printer,
  TrendingUp,
  Trophy,
} from "lucide-react";
import { toast } from "sonner";
import { fetchInsightsSummary, fetchQadaLedger, updateQadaLedger } from "../../api/appApi";
import { useLanguage } from "../../context/LanguageContext";
import { useSession } from "../../lib/authClient";
import { computeGuestInsights, guestStore } from "../../lib/guestStore";

const QADA_LABELS = [
  { key: "fajr", en: "Fajr", bn: "ফজর" },
  { key: "dhuhr", en: "Dhuhr", bn: "যোহর" },
  { key: "asr", en: "Asr", bn: "আসর" },
  { key: "maghrib", en: "Maghrib", bn: "মাগরিব" },
  { key: "isha", en: "Isha", bn: "ইশা" },
  { key: "witr", en: "Witr", bn: "বিতর" },
  { key: "fast", en: "Ramadan Fast", bn: "রমজান রোজা" },
];

const CAT_LABELS = {
  prayers: { en: "Obligatory Salah", bn: "ফরজ সালাত" },
  sunnah: { en: "Sunnah & Nafl", bn: "সুন্নাহ ও নফল" },
  tazkiyah: { en: "Tazkiyah Habits", bn: "তাজকিয়া অভ্যাস" },
  custom: { en: "Custom Deeds", bn: "কাস্টম আমল" },
};

function getHeatColor(pct) {
  if (pct <= 0) return "bg-slate-900/5 dark:bg-white/5";
  if (pct < 40) return "bg-gold-soft/25";
  if (pct < 75) return "bg-gold-soft/60";
  return "bg-emerald-500/80 dark:bg-emerald-400";
}

function getFriendlyStatus(pct, isBn) {
  if (pct >= 75) return isBn ? "খুব ভালো" : "Strong";
  if (pct >= 40) return isBn ? "চালিয়ে যান" : "Steady";
  return isBn ? "মনোযোগ দিন" : "Focus";
}

export default function InsightsPage() {
  const { language, t } = useLanguage();
  const isBn = language === "bn";
  const { data: session } = useSession();
  const queryClient = useQueryClient();
  const [guestVersion, setGuestVersion] = useState(0);
  const [tab, setTab] = useState("overview"); // overview | qada | journal

  const { data: serverSummary } = useQuery({
    queryKey: ["insights", session?.user?.id, 30],
    queryFn: () => fetchInsightsSummary(30),
    enabled: Boolean(session),
  });

  const { data: serverQada } = useQuery({
    queryKey: ["qada", session?.user?.id],
    queryFn: fetchQadaLedger,
    enabled: Boolean(session),
  });

  const summary = useMemo(() => {
    if (session) return serverSummary || null;
    return computeGuestInsights(30);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session, serverSummary, guestVersion]);

  const qada = useMemo(() => {
    if (session) return serverQada || { fajr: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0, witr: 0, fast: 0 };
    return guestStore.getQada();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session, serverQada, guestVersion]);

  const qadaMutation = useMutation({
    mutationFn: async ({ type, count }) => {
      const nextCount = Math.max(0, count);
      guestStore.setQada(type, nextCount);
      if (session) return updateQadaLedger(type, nextCount);
      return { qada_type: type, count: nextCount };
    },
    onSuccess: () => {
      if (session) queryClient.invalidateQueries({ queryKey: ["qada", session.user.id] });
      else setGuestVersion((v) => v + 1);
    },
  });

  const handleExportJson = () => {
    const payload = session ? { summary, qada, exportedAt: new Date().toISOString() } : guestStore.exportAll();
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `muhasabah-report-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(isBn ? "রিপোর্ট ডাউনলোড হয়েছে" : "Report exported");
  };

  const streak = summary?.streak || { current: 0, longest: 0, totalActiveDays: 0, avg30Pct: 0 };
  const heatmap = summary?.heatmap || [];
  const last7 = heatmap.slice(-7);
  const last7Avg = last7.length
    ? Math.round(last7.reduce((s, d) => s + (d.pct || 0), 0) / last7.length)
    : 0;
  const categories = summary?.categoryBreakdown || [];
  const achievements = summary?.achievements || [];
  const reflections = summary?.recentReflections || [];
  const totalQada = Object.values(qada).reduce((s, v) => s + (Number(v) || 0), 0);

  return (
    <div className="space-y-4">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-semibold text-slate-950 dark:text-gold-soft">
            {t("insights.title")}
          </h1>
          <p className="text-xs opacity-60">
            {isBn ? "আপনার আমলের সহজ ও পরিষ্কার অগ্রগতি" : "Simple summary of your spiritual consistency"}
          </p>
        </div>

        <div className="flex items-center gap-2 no-print">
          <button
            onClick={() => window.print()}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-950 dark:bg-gold-soft text-marfil dark:text-slate-950 text-xs font-medium"
          >
            <Printer size={13} />
            <span>{isBn ? "PDF" : "Print"}</span>
          </button>
          <button
            onClick={handleExportJson}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-gold-soft/25 text-xs font-medium"
          >
            <Download size={13} />
            <span>{isBn ? "এক্সপোর্ট" : "Export"}</span>
          </button>
        </div>
      </header>

      {/* 3 Simple Tabs */}
      <div className="grid grid-cols-3 gap-1 p-1 rounded-2xl celestial-card no-print">
        {[
          { id: "overview", en: "Overview", bn: "সারাংশ" },
          { id: "qada", en: `Qada (${totalQada})`, bn: `কাজা (${totalQada})` },
          { id: "journal", en: "Journal & Badges", bn: "জার্নাল ও অর্জন" },
        ].map((item) => (
          <button
            key={item.id}
            onClick={() => setTab(item.id)}
            className={`py-2 px-1 rounded-xl text-xs font-medium transition-all ${
              tab === item.id
                ? "bg-slate-950 text-gold-soft dark:bg-gold-soft dark:text-slate-950"
                : "opacity-65 hover:opacity-100"
            }`}
          >
            {isBn ? item.bn : item.en}
          </button>
        ))}
      </div>

      {/* TAB 1: Overview */}
      {tab === "overview" && (
        <div className="space-y-4">
          {/* Plain-language Summary Banner */}
          <div className="celestial-card p-4 sm:p-5 flex items-center justify-between gap-3">
            <div className="space-y-1">
              <p className="text-xs font-medium text-gold-rich dark:text-gold-soft">
                {isBn ? "গত ৭ দিনের সারসংক্ষেপ" : "Last 7 Days Summary"}
              </p>
              <p className="text-sm font-medium leading-relaxed">
                {last7Avg >= 70
                  ? isBn
                    ? `মাশাআল্লাহ! গত সপ্তাহে গড়ে ${last7Avg}% আমল সম্পন্ন করেছেন।`
                    : `MashaAllah! You averaged ${last7Avg}% completion this week.`
                  : last7Avg > 0
                    ? isBn
                      ? `গত সপ্তাহে গড়ে ${last7Avg}% আমল হয়েছে। ছোট লক্ষ্য নিয়ে এগিয়ে যান।`
                      : `You averaged ${last7Avg}% this week. Keep taking steady steps.`
                    : isBn
                      ? "আজকের মুহাসাবাহ শুরু করলেই এখানে আপনার অগ্রগতি দেখা যাবে।"
                      : "Start logging deeds in Muhasabah to see your weekly progress here."}
              </p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-gold-soft/15 text-gold-rich dark:text-gold-soft flex items-center justify-center shrink-0">
              <TrendingUp size={22} />
            </div>
          </div>

          {/* 2 Big Friendly KPI Cards */}
          <div className="grid grid-cols-2 gap-3">
            <div className="celestial-card rounded-2xl p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gold-soft/15 text-gold-rich dark:text-gold-soft flex items-center justify-center shrink-0">
                <Flame size={20} />
              </div>
              <div>
                <p className="text-[11px] opacity-60">{t("insights.currentStreak")}</p>
                <p className="text-xl font-semibold">{streak.current} {isBn ? "দিন" : "days"}</p>
              </div>
            </div>
            <div className="celestial-card rounded-2xl p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gold-soft/15 text-gold-rich dark:text-gold-soft flex items-center justify-center shrink-0">
                <Trophy size={20} />
              </div>
              <div>
                <p className="text-[11px] opacity-60">{t("insights.longestStreak")}</p>
                <p className="text-xl font-semibold">{streak.longest} {isBn ? "দিন" : "days"}</p>
              </div>
            </div>
          </div>

          {/* 7-Day Simple Bar Chart */}
          <section className="celestial-card p-4 sm:p-5 space-y-3">
            <h3 className="text-sm font-semibold">
              {isBn ? "গত ৭ দিনের অগ্রগতি" : "Last 7 Days"}
            </h3>
            <div className="grid grid-cols-7 gap-2 items-end h-28 pt-2">
              {last7.map((d) => {
                const dayName = new Date(d.date + "T12:00:00").toLocaleDateString(
                  isBn ? "bn-BD" : "en-GB",
                  { weekday: "short" }
                );
                return (
                  <div key={d.date} className="flex flex-col items-center gap-1.5 h-full justify-end">
                    <span className="text-[10px] opacity-65 font-medium">{d.pct}%</span>
                    <div className="w-full max-w-[30px] flex-1 bg-slate-900/5 dark:bg-white/5 rounded-lg flex items-end overflow-hidden">
                      <div
                        className="w-full bg-gold-soft rounded-t-lg transition-all duration-500"
                        style={{ height: `${Math.max(4, d.pct)}%` }}
                      />
                    </div>
                    <span className="text-[10px] opacity-65 truncate max-w-full">{dayName}</span>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Friendly Category Cards */}
          <section className="celestial-card p-4 sm:p-5 space-y-3">
            <h3 className="text-sm font-semibold">
              {isBn ? "কোন বিভাগে কেমন চলছে" : "How Each Area Is Going"}
            </h3>
            <div className="space-y-3">
              {categories.map((cat) => (
                <div key={cat.category} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium">
                      {CAT_LABELS[cat.category]?.[isBn ? "bn" : "en"] || cat.category}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-gold-soft/15 text-gold-rich dark:text-gold-soft font-medium">
                        {getFriendlyStatus(cat.pct, isBn)}
                      </span>
                      <span className="font-semibold w-9 text-right">{cat.pct}%</span>
                    </div>
                  </div>
                  <div className="h-2 rounded-full bg-slate-900/10 dark:bg-white/10 overflow-hidden">
                    <div
                      className="h-full bg-gold-soft rounded-full transition-all duration-500"
                      style={{ width: `${cat.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Simple 30-Day Calendar Grid with Numbers & Legend */}
          <section className="celestial-card p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold">
                {isBn ? "গত ৩০ দিনের ক্যালেন্ডার" : "Last 30 Days"}
              </h3>
              <div className="flex items-center gap-2 text-[10px] opacity-65">
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-sm bg-slate-900/10 dark:bg-white/10" />
                  {isBn ? "খালি" : "0%"}
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-sm bg-gold-soft/60" />
                  {isBn ? "মাঝারি" : "Mid"}
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500/80" />
                  {isBn ? "ভালো" : "High"}
                </span>
              </div>
            </div>
            <div className="grid grid-cols-6 sm:grid-cols-10 gap-1.5">
              {heatmap.map((d) => (
                <div
                  key={d.date}
                  title={`${d.date}: ${d.pct}%`}
                  className={`aspect-square rounded-lg flex flex-col items-center justify-center text-[10px] font-medium ${getHeatColor(d.pct)}`}
                >
                  <span>{Number(d.date.slice(8))}</span>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: Qada Ledger */}
      {tab === "qada" && (
        <div className="space-y-4">
          <div className="celestial-card p-4 sm:p-5 flex items-center justify-between">
            <div>
              <p className="text-xs opacity-60">{isBn ? "মোট বাকি কাজা" : "Total Remaining Qada"}</p>
              <p className="text-2xl font-semibold text-gold-rich dark:text-gold-soft">{totalQada}</p>
            </div>
            <p className="text-xs opacity-60 max-w-[200px] text-right">
              {isBn
                ? "আদায় করলে মাইনাস (-) চাপুন, নতুন বাকি হলে প্লাস (+)।"
                : "Tap − as you make them up, + to record missed ones."}
            </p>
          </div>

          <div className="celestial-card p-4 space-y-2.5">
            {QADA_LABELS.map((item) => {
              const count = Number(qada[item.key]) || 0;
              return (
                <div
                  key={item.key}
                  className="flex items-center justify-between px-3.5 py-3 rounded-xl bg-white/40 dark:bg-obsidian-950/30 border border-gold-soft/15"
                >
                  <span className="text-sm font-medium">{isBn ? item.bn : item.en}</span>
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => qadaMutation.mutate({ type: item.key, count: count - 1 })}
                      className="w-9 h-9 rounded-xl border border-gold-soft/25 flex items-center justify-center hover:bg-gold-soft/10"
                      aria-label="Decrease"
                    >
                      <Minus size={14} />
                    </button>
                    <span className="w-9 text-center text-base font-semibold">{count}</span>
                    <button
                      onClick={() => qadaMutation.mutate({ type: item.key, count: count + 1 })}
                      className="w-9 h-9 rounded-xl bg-slate-950 dark:bg-gold-soft text-marfil dark:text-slate-950 flex items-center justify-center"
                      aria-label="Increase"
                    >
                      <Plus size={14} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: Journal & Achievements */}
      {tab === "journal" && (
        <div className="space-y-4">
          <section className="celestial-card p-4 sm:p-5 space-y-3">
            <h3 className="text-sm font-semibold">{t("insights.achievementsTitle")}</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {achievements.map((a) => (
                <div
                  key={a.id}
                  className={`rounded-2xl p-3.5 border ${
                    a.unlocked
                      ? "border-gold-soft/50 bg-gold-soft/15"
                      : "border-gold-soft/15 bg-white/30 dark:bg-obsidian-950/25 opacity-75"
                  }`}
                >
                  <div className="flex items-center gap-2 mb-1">
                    <Award
                      size={16}
                      className={a.unlocked ? "text-gold-rich dark:text-gold-soft" : "opacity-40"}
                    />
                    <h4 className="text-xs font-semibold">{isBn ? a.title_bn : a.title_en}</h4>
                  </div>
                  <p className="text-[11px] opacity-65 mb-2">{isBn ? a.desc_bn : a.desc_en}</p>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-1.5 rounded-full bg-slate-900/10 dark:bg-white/10 overflow-hidden">
                      <div
                        className="h-full bg-gold-soft rounded-full"
                        style={{ width: `${Math.min(100, Math.round((a.progress / a.target) * 100))}%` }}
                      />
                    </div>
                    <span className="text-[10px] font-medium">
                      {a.progress}/{a.target}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="celestial-card p-4 sm:p-5 space-y-3">
            <h3 className="text-sm font-semibold">{t("insights.reflectionsTitle")}</h3>
            {reflections.length === 0 ? (
              <p className="text-xs opacity-60">
                {isBn
                  ? "এখনো কোনো রাতের মুহাসাবাহ লেখা হয়নি।"
                  : "No nightly reflections yet."}
              </p>
            ) : (
              <div className="space-y-2.5">
                {reflections.map((r) => (
                  <div
                    key={r.log_date}
                    className="p-3.5 rounded-2xl bg-white/40 dark:bg-obsidian-950/30 border border-gold-soft/15 space-y-1.5"
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-gold-rich dark:text-gold-soft">{r.log_date}</span>
                      <span className="opacity-60">{r.mood} · {r.energy}/10</span>
                    </div>
                    {r.gratitude && (
                      <p className="text-xs privacy-sensitive opacity-85">
                        <span className="font-semibold">{isBn ? "শুকরিয়া:" : "Gratitude:"}</span> {r.gratitude}
                      </p>
                    )}
                    {r.istighfar && (
                      <p className="text-xs privacy-sensitive opacity-85">
                        <span className="font-semibold">{isBn ? "ইস্তিগফার:" : "Istighfar:"}</span> {r.istighfar}
                      </p>
                    )}
                    {r.intention && (
                      <p className="text-xs privacy-sensitive opacity-85">
                        <span className="font-semibold">{isBn ? "নিয়ত:" : "Intention:"}</span> {r.intention}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
