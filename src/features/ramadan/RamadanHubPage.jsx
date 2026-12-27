import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { MoonStar, Sparkles } from "lucide-react";
import { useLanguage } from "../../context/LanguageContext";
import RamadanPlanner from "../../pages/RamadanPlanner";
import RamadanWrapped from "../../pages/RamadanWrapped";

export default function RamadanHubPage() {
  const { language } = useLanguage();
  const isBn = language === "bn";
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get("tab") === "wrapped" ? "wrapped" : "planner";
  const [tab, setTab] = useState(initialTab);

  const switchTab = (next) => {
    setTab(next);
    setSearchParams(next === "wrapped" ? { tab: "wrapped" } : {}, { replace: true });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl md:text-3xl font-semibold text-slate-950 dark:text-gold-soft">
            {isBn ? "রমজান হাব" : "Ramadan Hub"}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {isBn ? "৩০ দিনের বিশেষ ইবাদত প্ল্যানার ও র‍্যাপড" : "Dedicated 30-day planner & spiritual wrapped"}
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 rounded-2xl bg-white/70 dark:bg-obsidian-900 border border-gold-soft/20">
          <button
            onClick={() => switchTab("planner")}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              tab === "planner"
                ? "bg-slate-950 text-gold-soft dark:bg-gold-soft dark:text-slate-950"
                : "text-slate-600 dark:text-slate-400"
            }`}
          >
            <MoonStar size={14} />
            <span>{isBn ? "৩০ দিনের প্ল্যানার" : "30-Day Planner"}</span>
          </button>
          <button
            onClick={() => switchTab("wrapped")}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              tab === "wrapped"
                ? "bg-slate-950 text-gold-soft dark:bg-gold-soft dark:text-slate-950"
                : "text-slate-600 dark:text-slate-400"
            }`}
          >
            <Sparkles size={14} />
            <span>{isBn ? "র‍্যাপড" : "Wrapped"}</span>
          </button>
        </div>
      </div>

      {tab === "planner" ? <RamadanPlanner embedded /> : <RamadanWrapped embedded />}
    </div>
  );
}
