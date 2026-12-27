import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Award,
  Calendar,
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
  if (pct < 30) return "bg-amber-200/70 dark:bg-gold-soft/20";
  if (pct < 60) return "bg-amber-300/80 dark:bg-gold-soft/45";
  if (pct < 85) return "bg-amber-500/80 dark:bg-gold-soft/75";
  return "bg-emerald-600 dark:bg-emerald-400";
}

export default function InsightsPage() {
  const { language, t } = useLanguage();
  const isBn = language === "bn";
  const { data: session } = useSession();
  const queryClient = useQueryClient();
  const [guestVersion, setGuestVersion] = useState(0);
  const [hoveredDay, setHoveredDay] = useState(null);

  const { data: serverSummary } = useQuery({
    queryKey: ["insights", session?.user?.id, 90],
    queryFn: () => fetchInsightsSummary(90),
    enabled: Boolean(session),
  });

  const { data: serverQada } = useQuery({
    queryKey: ["qada", session?.user?.id],
    queryFn: fetchQadaLedger,
    enabled: Boolean(session),
  });

  const summary = useMemo(() => {
    if (session) return serverSummary || null;
    return computeGuestInsights(90);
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
      if (session) return updateQadaLedger(type, nextCount);
      return guestStore.setQada(type, nextCount);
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
  const categories = summary?.categoryBreakdown || [];
  const achievements = summary?.achievements || [];
  const reflections = summary?.recentReflections || [];

  return (
    <div className="space-y-5">
      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl md:text-3xl font-semibold text-slate-950 dark:text-gold-soft">
            {t("insights.title")}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {isBn ? "ধারাবাহিকতা, অর্জন, কাজা ও আত্ম-পর্যালোচনা" : "Consistency, streaks, Qada & reflections"}
          </p>
        </div>

        <div className="flex items-center gap-2 no-print">
          <button
            onClick={() => window.print()}
            className="flex items-center gap-1.5 px-3.5 h-9 rounded-xl bg-slate-950 dark:bg-gold-soft text-marfil dark:text-slate-950 text-xs font-bold"
          >
            <Printer size={14} />
            <span>{t("insights.printReport")}</span>
          </button>
          <button
            onClick={handleExportJson}
            className="flex items-center gap-1.5 px-3.5 h-9 rounded-xl border border-gold-soft/25 bg-white/70 dark:bg-obsidian-900 text-xs font-bold"
          >
            <Download size={14} />
            <span>{t("insights.exportJson")}</span>
          </button>
        </div>
      </header>

      {/* KPI Cards */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <KpiCard icon={Flame} label={t("insights.currentStreak")} value={`${streak.current}d`} />
        <KpiCard icon={Trophy} label={t("insights.longestStreak")} value={`${streak.longest}d`} />
        <KpiCard icon={TrendingUp} label={t("insights.avg30")} value={`${streak.avg30Pct}%`} />
        <KpiCard icon={Calendar} label={t("insights.activeDays")} value={`${streak.totalActiveDays}`} />
      </section>

      {/* 90-Day Heatmap */}
      <section className="celestial-card rounded-[1.75rem] p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-gold-rich dark:text-gold-soft">
            {t("insights.heatmapTitle")}
          </h3>
          {hoveredDay ? (
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              {hoveredDay.date}: {hoveredDay.completed}/{hoveredDay.total} ({hoveredDay.pct}%)
            </span>
          ) : (
            <span className="text-[10px] text-slate-400">
              {isBn ? "বিস্তারিত দেখতে যেকোনো ঘরে ট্যাপ করুন" : "Hover or tap a day"}
            </span>
          )}
        </div>

        <div className="grid grid-cols-15 sm:grid-cols-18 gap-1.5" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(16px, 1fr))" }}>
          {heatmap.map((d) => (
            <button
              key={d.date}
              type="button"
              onMouseEnter={() => setHoveredDay(d)}
              onClick={() => setHoveredDay(d)}
              title={`${d.date}: ${d.pct}%`}
              className={`aspect-square rounded-[5px] transition-transform hover:scale-125 ${getHeatColor(d.pct)}`}
            />
          ))}
        </div>
      </section>

      {/* Category Consistency + Qada Ledger */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="celestial-card rounded-[1.75rem] p-5 space-y-3.5">
          <h3 className="text-sm font-semibold text-gold-rich dark:text-gold-soft">
            {isBn ? "ক্যাটাগরি অনুযায়ী ধারাবাহিকতা (৩০ দিন)" : "Category Consistency (30 Days)"}
          </h3>
          <div className="space-y-3">
            {categories.map((cat) => (
              <div key={cat.category} className="space-y-1">
                <div className="flex justify-between text-xs font-semibold">
                  <span>{CAT_LABELS[cat.category]?.[isBn ? "bn" : "en"] || cat.category}</span>
                  <span className="text-gold-rich dark:text-gold-soft">{cat.pct}%</span>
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

        {/* Qada Tracker */}
        <section className="celestial-card rounded-[1.75rem] p-5 space-y-3">
          <h3 className="text-sm font-semibold text-gold-rich dark:text-gold-soft">
            {t("insights.qadaTitle")}
          </h3>
          <div className="space-y-2">
            {QADA_LABELS.map((item) => {
              const count = Number(qada[item.key]) || 0;
              return (
                <div
                  key={item.key}
                  className="flex items-center justify-between px-3 py-2 rounded-xl bg-white/55 dark:bg-obsidian-950/35 border border-gold-soft/15"
                >
                  <span className="text-xs font-bold">{isBn ? item.bn : item.en}</span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => qadaMutation.mutate({ type: item.key, count: count - 1 })}
                      className="w-7 h-7 rounded-lg border border-gold-soft/25 flex items-center justify-center hover:bg-gold-soft/10"
                    >
                      <Minus size={12} />
                    </button>
                    <span className="w-8 text-center text-sm font-bold">{count}</span>
                    <button
                      onClick={() => qadaMutation.mutate({ type: item.key, count: count + 1 })}
                      className="w-7 h-7 rounded-lg bg-slate-950 dark:bg-gold-soft text-marfil dark:text-slate-950 flex items-center justify-center"
                    >
                      <Plus size={12} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Achievements */}
      <section className="celestial-card rounded-[1.75rem] p-5 space-y-3">
        <h3 className="text-sm font-semibold text-gold-rich dark:text-gold-soft">
          {t("insights.achievementsTitle")}
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {achievements.map((a) => (
            <div
              key={a.id}
              className={`rounded-2xl p-3.5 border transition-all ${
                a.unlocked
                  ? "border-gold-soft/50 bg-gold-soft/15"
                  : "border-gold-soft/15 bg-white/40 dark:bg-obsidian-950/30 opacity-75"
              }`}
            >
              <div className="flex items-center gap-2 mb-1.5">
                <Award
                  size={16}
                  className={a.unlocked ? "text-gold-rich dark:text-gold-soft" : "text-slate-400"}
                />
                <h4 className="text-xs font-bold">{isBn ? a.title_bn : a.title_en}</h4>
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-400 mb-2">
                {isBn ? a.desc_bn : a.desc_en}
              </p>
              <div className="flex items-center gap-2">
                <div className="flex-1 h-1.5 rounded-full bg-slate-900/10 dark:bg-white/10 overflow-hidden">
                  <div
                    className="h-full bg-gold-soft rounded-full"
                    style={{ width: `${Math.min(100, Math.round((a.progress / a.target) * 100))}%` }}
                  />
                </div>
                <span className="text-[10px] font-bold">
                  {a.progress}/{a.target}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Recent Nightly Reflections */}
      <section className="celestial-card rounded-[1.75rem] p-5 space-y-3">
        <h3 className="text-sm font-semibold text-gold-rich dark:text-gold-soft">
          {t("insights.reflectionsTitle")}
        </h3>
        {reflections.length === 0 ? (
          <p className="text-xs text-slate-500">
            {isBn
              ? "এখনো কোনো রাতের মুহাসাবাহ লেখা হয়নি।"
              : "No nightly reflections yet. Use the Nightly Journal button on the Today tab."}
          </p>
        ) : (
          <div className="space-y-2.5">
            {reflections.map((r) => (
              <div
                key={r.log_date}
                className="p-3.5 rounded-2xl bg-white/55 dark:bg-obsidian-950/35 border border-gold-soft/15 space-y-1.5"
              >
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-bold text-gold-rich dark:text-gold-soft">{r.log_date}</span>
                  <span className="font-semibold text-slate-500">
                    {r.mood} · {r.energy}/10
                  </span>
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
  );
}

function KpiCard({ icon, label, value }) {
  const Icon = icon;
  return (
    <div className="celestial-card rounded-2xl p-4 flex items-center gap-3">
      <div className="w-10 h-10 rounded-xl bg-gold-soft/15 text-gold-rich dark:text-gold-soft flex items-center justify-center shrink-0">
        <Icon size={19} />
      </div>
      <div className="min-w-0">
        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 truncate">
          {label}
        </p>
        <p className="text-xl font-semibold">{value}</p>
      </div>
    </div>
  );
}
