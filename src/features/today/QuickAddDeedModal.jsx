import { useState } from "react";
import { Plus, X } from "lucide-react";

export default function QuickAddDeedModal({ isOpen, onClose, onAdd, language }) {
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("custom");
  const [unit, setUnit] = useState("tick");
  const [target, setTarget] = useState(1);

  if (!isOpen) return null;
  const isBn = language === "bn";

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    onAdd({
      title_en: title.trim(),
      title_bn: title.trim(),
      category,
      unit,
      target_value: unit === "tick" ? 1 : Math.max(1, Number(target) || 1),
      schedule_rule: "daily",
    });
    setTitle("");
    setTarget(1);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/60 backdrop-blur-sm">
      <div className="w-full max-w-md celestial-card rounded-t-[2rem] sm:rounded-[2rem] p-5 sm:p-6 border border-gold-soft/30 bg-marfil dark:bg-obsidian-900">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-semibold">
            {isBn ? "নতুন আমল / অভ্যাস যোগ করুন" : "Add Custom Deed"}
          </h3>
          <button onClick={onClose} className="p-2 rounded-xl hover:bg-gold-soft/10">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
              {isBn ? "আমলের নাম" : "Deed Title"}
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={isBn ? "যেমন: সূরা মুলক তিলাওয়াত" : "e.g. Recite Surah Al-Mulk"}
              className="w-full rounded-xl p-3 text-sm bg-white/80 dark:bg-obsidian-950/50 border border-gold-soft/20 outline-none focus:border-gold-soft"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                {isBn ? "ক্যাটাগরি" : "Category"}
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl p-2.5 text-sm bg-white/80 dark:bg-obsidian-950/50 border border-gold-soft/20 outline-none"
              >
                <option value="custom">{isBn ? "কাস্টম" : "Custom"}</option>
                <option value="tazkiyah">{isBn ? "তাজকিয়া" : "Tazkiyah"}</option>
                <option value="sunnah">{isBn ? "সুন্নাহ ও নফল" : "Sunnah"}</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                {isBn ? "ধরন" : "Unit"}
              </label>
              <select
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className="w-full rounded-xl p-2.5 text-sm bg-white/80 dark:bg-obsidian-950/50 border border-gold-soft/20 outline-none"
              >
                <option value="tick">{isBn ? "টিক / হ্যাঁ-না" : "Check / Tick"}</option>
                <option value="minutes">{isBn ? "মিনিট" : "Minutes"}</option>
                <option value="pages">{isBn ? "পৃষ্ঠা" : "Pages"}</option>
                <option value="count">{isBn ? "সংখ্যা" : "Count"}</option>
                <option value="rakats">{isBn ? "রাকাত" : "Rakats"}</option>
              </select>
            </div>
          </div>

          {unit !== "tick" && (
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                {isBn ? "দৈনিক লক্ষ্যমাত্রা" : "Daily Target"}
              </label>
              <input
                type="number"
                min="1"
                max="1000"
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                className="w-full rounded-xl p-2.5 text-sm bg-white/80 dark:bg-obsidian-950/50 border border-gold-soft/20 outline-none"
              />
            </div>
          )}

          <button
            type="submit"
            className="w-full h-11 rounded-xl bg-slate-950 dark:bg-gold-soft text-marfil dark:text-slate-950 font-bold text-xs uppercase tracking-widest flex items-center justify-center gap-2 mt-2"
          >
            <Plus size={15} />
            <span>{isBn ? "যোগ করুন" : "Add Deed"}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
