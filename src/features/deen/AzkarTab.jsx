import { useState } from "react";
import { Check, RotateCcw } from "lucide-react";
import { useLanguage } from "../../context/LanguageContext";
import { AZKAR_CATEGORIES, AZKAR_ITEMS } from "../../data/azkar";
import { guestStore } from "../../lib/guestStore";

export default function AzkarTab() {
  const { language } = useLanguage();
  const isBn = language === "bn";
  const [category, setCategory] = useState("all");
  const [counts, setCounts] = useState(() => guestStore.getAzkarCounts());

  const items = category === "all" ? AZKAR_ITEMS : AZKAR_ITEMS.filter((i) => i.category === category);

  const increment = (id, target) => {
    const current = Number(counts[id]) || 0;
    const next = current >= target ? target : current + 1;
    setCounts({ ...guestStore.setAzkarCount(id, next) });
  };

  const reset = (id) => {
    setCounts({ ...guestStore.setAzkarCount(id, 0) });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {AZKAR_CATEGORIES.map((c) => (
          <button
            key={c.id}
            onClick={() => setCategory(c.id)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-all ${
              category === c.id
                ? "bg-slate-950 text-gold-soft border-gold-soft dark:bg-gold-soft dark:text-slate-950"
                : "bg-white/60 dark:bg-obsidian-900 border-gold-soft/15 text-slate-700 dark:text-slate-300"
            }`}
          >
            {isBn ? c.labelBn : c.labelEn}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {items.map((item) => {
          const count = Number(counts[item.id]) || 0;
          const done = count >= item.targetCount;
          const pct = Math.min(100, Math.round((count / item.targetCount) * 100));

          return (
            <article key={item.id} className="celestial-card rounded-[1.5rem] p-4 md:p-5 flex flex-col justify-between gap-3">
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-semibold text-gold-rich dark:text-gold-soft">
                      {isBn ? item.titleBn : item.titleEn}
                    </h4>
                    <p className="text-[10px] text-slate-400">{item.reference}</p>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-gold-soft/15 text-[10px] font-bold text-gold-rich dark:text-gold-soft shrink-0">
                    {item.targetCount}x
                  </span>
                </div>

                <p dir="rtl" className="arabic-text text-lg leading-[2.1] text-right">
                  {item.arabic}
                </p>

                <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                  {isBn ? item.bn : item.en}
                </p>
              </div>

              <div className="space-y-2 pt-2 border-t border-gold-soft/10">
                <div className="h-1.5 rounded-full bg-slate-900/10 dark:bg-white/10 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${done ? "bg-emerald-500" : "bg-gold-soft"}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => increment(item.id, item.targetCount)}
                    className={`flex-1 h-9 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 active:scale-[0.98] transition-all ${
                      done
                        ? "bg-emerald-500 text-white"
                        : "bg-slate-950 dark:bg-gold-soft text-marfil dark:text-slate-950"
                    }`}
                  >
                    {done ? <Check size={14} /> : null}
                    <span>
                      {done
                        ? isBn
                          ? "সম্পন্ন"
                          : "Completed"
                        : `${count} / ${item.targetCount} · ${isBn ? "ট্যাপ করুন" : "Tap"}`}
                    </span>
                  </button>
                  <button
                    onClick={() => reset(item.id)}
                    className="h-9 w-9 rounded-xl border border-gold-soft/20 flex items-center justify-center text-slate-500 hover:bg-gold-soft/10"
                    aria-label="Reset count"
                  >
                    <RotateCcw size={13} />
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
