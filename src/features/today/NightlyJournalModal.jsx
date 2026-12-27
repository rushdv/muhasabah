import { useEffect, useState } from "react";
import { BookHeart, Loader2, Save, X } from "lucide-react";

const MOODS = [
  { key: "excellent", en: "Peaceful", bn: "প্রশান্ত", emoji: "✨" },
  { key: "good", en: "Grateful", bn: "কৃতজ্ঞ", emoji: "🌿" },
  { key: "okay", en: "Steady", bn: "স্বাভাবিক", emoji: "🌙" },
  { key: "difficult", en: "Struggling", bn: "কষ্টকর", emoji: "🤲" },
];

export default function NightlyJournalModal({ isOpen, onClose, initialData, onSave, language, saving }) {
  const [mood, setMood] = useState("good");
  const [energy, setEnergy] = useState(5);
  const [gratitude, setGratitude] = useState("");
  const [istighfar, setIstighfar] = useState("");
  const [intention, setIntention] = useState("");

  useEffect(() => {
    if (isOpen) {
      setMood(initialData?.mood || "good");
      setEnergy(initialData?.energy ?? 5);
      setGratitude(initialData?.gratitude || "");
      setIstighfar(initialData?.istighfar || "");
      setIntention(initialData?.intention || "");
    }
  }, [isOpen, initialData]);

  if (!isOpen) return null;

  const isBn = language === "bn";

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({ mood, energy: Number(energy), gratitude, istighfar, intention });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/60 backdrop-blur-sm">
      <div className="w-full max-w-lg max-h-[92vh] overflow-y-auto celestial-card rounded-t-[2rem] sm:rounded-[2rem] p-5 sm:p-7 border border-gold-soft/30 bg-marfil dark:bg-obsidian-900">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gold-soft/15 text-gold-rich dark:text-gold-soft flex items-center justify-center">
              <BookHeart size={18} />
            </div>
            <div>
              <h3 className="text-base font-semibold">
                {isBn ? "রাতের মুহাসাবাহ জার্নাল" : "Nightly Muhasaba Journal"}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {isBn ? "শুকরিয়া, ইস্তিগফার ও আগামীকালের নিয়ত" : "Gratitude, Istighfar & tomorrow's intention"}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl hover:bg-gold-soft/10 text-slate-500 dark:text-slate-300"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Mood */}
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
              {isBn ? "আজকের মানসিক অবস্থা" : "Heart State"}
            </label>
            <div className="grid grid-cols-4 gap-2">
              {MOODS.map((m) => (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => setMood(m.key)}
                  className={`py-2 px-1 rounded-xl border text-center transition-all ${
                    mood === m.key
                      ? "bg-slate-950 text-gold-soft border-gold-soft dark:bg-gold-soft dark:text-slate-950"
                      : "bg-white/60 dark:bg-obsidian-950/40 border-gold-soft/15 text-slate-700 dark:text-slate-300"
                  }`}
                >
                  <div className="text-base">{m.emoji}</div>
                  <div className="text-[10px] font-bold mt-0.5">{isBn ? m.bn : m.en}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Spiritual Energy */}
          <div>
            <div className="flex justify-between items-center mb-1.5">
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {isBn ? "আধ্যাত্মিক শক্তি" : "Spiritual Energy"}
              </label>
              <span className="text-sm font-bold text-gold-rich dark:text-gold-soft">{energy}/10</span>
            </div>
            <input
              type="range"
              min="1"
              max="10"
              value={energy}
              onChange={(e) => setEnergy(Number(e.target.value))}
              className="w-full"
              style={{ accentColor: "var(--color-gold-soft)" }}
            />
          </div>

          {/* Gratitude */}
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-gold-rich dark:text-gold-soft mb-1.5">
              {isBn ? "১. আলহামদুলিল্লাহ — আজকের শুকরিয়া" : "1. Alhamdulillah — Gratitude"}
            </label>
            <textarea
              value={gratitude}
              onChange={(e) => setGratitude(e.target.value)}
              rows={2}
              placeholder={isBn ? "আজ কোন নেয়ামতের জন্য শুকরিয়া?" : "What blessing are you grateful for today?"}
              className="w-full rounded-xl p-3 text-sm bg-white/80 dark:bg-obsidian-950/50 border border-gold-soft/20 outline-none focus:border-gold-soft resize-none"
            />
          </div>

          {/* Istighfar */}
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-gold-rich dark:text-gold-soft mb-1.5">
              {isBn ? "২. আস্তাগফিরুল্লাহ — আত্ম-সমালোচনা" : "2. Istighfar — Where I Fell Short"}
            </label>
            <textarea
              value={istighfar}
              onChange={(e) => setIstighfar(e.target.value)}
              rows={2}
              placeholder={isBn ? "আজ কী ভুল বা গাফলতি হয়েছে?" : "What mistake or lapse do I seek forgiveness for?"}
              className="w-full rounded-xl p-3 text-sm bg-white/80 dark:bg-obsidian-950/50 border border-gold-soft/20 outline-none focus:border-gold-soft resize-none"
            />
          </div>

          {/* Intention */}
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-gold-rich dark:text-gold-soft mb-1.5">
              {isBn ? "৩. আগামীকালের নিয়ত" : "3. Tomorrow's Intention"}
            </label>
            <textarea
              value={intention}
              onChange={(e) => setIntention(e.target.value)}
              rows={2}
              placeholder={isBn ? "কাল কোন ভালো কাজটি আগে করবেন?" : "One concrete thing you intend to improve tomorrow"}
              className="w-full rounded-xl p-3 text-sm bg-white/80 dark:bg-obsidian-950/50 border border-gold-soft/20 outline-none focus:border-gold-soft resize-none"
            />
          </div>

          <div className="flex gap-2.5 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="flex-1 h-11 rounded-xl bg-slate-950 dark:bg-gold-soft text-marfil dark:text-slate-950 font-bold text-xs uppercase tracking-widest flex items-center justify-center gap-2 hover:opacity-90 disabled:opacity-60"
            >
              {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
              <span>{isBn ? "সংরক্ষণ করুন" : "Save Reflection"}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-4 h-11 rounded-xl border border-gold-soft/25 text-xs font-bold text-slate-600 dark:text-slate-300"
            >
              {isBn ? "বাতিল" : "Cancel"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
