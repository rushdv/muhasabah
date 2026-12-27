import { useEffect, useState } from "react";
import { Pause, Play, RotateCcw, Timer, X } from "lucide-react";

const TIMER_PRESETS = [5, 10, 15, 25];
const TASBIH_PRESETS = [
  { key: "subhanallah", labelBn: "সুবহানাল্লাহ", labelEn: "SubhanAllah", ar: "سُبْحَانَ اللَّهِ", target: 33 },
  { key: "alhamdulillah", labelBn: "আলহামদুলিল্লাহ", labelEn: "Alhamdulillah", ar: "الْحَمْدُ لِلَّهِ", target: 33 },
  { key: "allahuakbar", labelBn: "আল্লাহু আকবার", labelEn: "Allahu Akbar", ar: "اللَّهُ أَكْبَرُ", target: 34 },
  { key: "istighfar", labelBn: "আস্তাগফিরুল্লাহ", labelEn: "Astaghfirullah", ar: "أَسْتَغْفِرُ اللَّهَ", target: 100 },
];

export default function FocusTimerModal({ isOpen, onClose, language }) {
  const [tab, setTab] = useState("tasbih");
  const [minutes, setMinutes] = useState(10);
  const [secondsLeft, setSecondsLeft] = useState(600);
  const [running, setRunning] = useState(false);

  const [tasbihIdx, setTasbihIdx] = useState(0);
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!running || tab !== "timer") return;
    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [running, tab]);

  if (!isOpen) return null;

  const isBn = language === "bn";
  const activeTasbih = TASBIH_PRESETS[tasbihIdx];
  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const secs = String(secondsLeft % 60).padStart(2, "0");

  const selectPreset = (m) => {
    setRunning(false);
    setMinutes(m);
    setSecondsLeft(m * 60);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/60 backdrop-blur-sm">
      <div className="w-full max-w-md celestial-card rounded-t-[2rem] sm:rounded-[2rem] p-5 sm:p-6 border border-gold-soft/30 bg-marfil dark:bg-obsidian-900">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Timer size={18} className="text-gold-rich dark:text-gold-soft" />
            <h3 className="text-base font-semibold">
              {isBn ? "ফোকাস ও তাসবিহ" : "Focus & Tasbih"}
            </h3>
          </div>
          <button onClick={onClose} className="p-2 rounded-xl hover:bg-gold-soft/10">
            <X size={18} />
          </button>
        </div>

        {/* Sub-tabs */}
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-900/5 dark:bg-obsidian-950/50 mb-5">
          <button
            onClick={() => setTab("tasbih")}
            className={`py-2 rounded-lg text-xs font-bold transition-all ${
              tab === "tasbih" ? "bg-slate-950 text-gold-soft dark:bg-gold-soft dark:text-slate-950" : "text-slate-600 dark:text-slate-400"
            }`}
          >
            {isBn ? "তাসবিহ কাউন্টার" : "Tasbih Counter"}
          </button>
          <button
            onClick={() => setTab("timer")}
            className={`py-2 rounded-lg text-xs font-bold transition-all ${
              tab === "timer" ? "bg-slate-950 text-gold-soft dark:bg-gold-soft dark:text-slate-950" : "text-slate-600 dark:text-slate-400"
            }`}
          >
            {isBn ? "ফোকাস টাইমার" : "Focus Timer"}
          </button>
        </div>

        {tab === "tasbih" ? (
          <div className="space-y-4 text-center">
            <div className="flex flex-wrap justify-center gap-1.5">
              {TASBIH_PRESETS.map((p, idx) => (
                <button
                  key={p.key}
                  onClick={() => {
                    setTasbihIdx(idx);
                    setCount(0);
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                    tasbihIdx === idx
                      ? "bg-gold-soft/20 border-gold-soft text-slate-950 dark:text-gold-soft"
                      : "border-gold-soft/15 text-slate-500"
                  }`}
                >
                  {isBn ? p.labelBn : p.labelEn}
                </button>
              ))}
            </div>

            <p className="arabic-text text-2xl text-slate-900 dark:text-gold-glow pt-2">{activeTasbih.ar}</p>

            <button
              onClick={() => setCount((c) => c + 1)}
              className="mx-auto w-40 h-40 rounded-full bg-slate-950 dark:bg-gold-soft text-gold-soft dark:text-slate-950 border-4 border-gold-soft/40 shadow-xl active:scale-95 transition-transform flex flex-col items-center justify-center"
            >
              <span className="text-4xl font-semibold">{count}</span>
              <span className="text-[11px] font-bold opacity-70 mt-1">/ {activeTasbih.target}</span>
            </button>

            <div className="flex justify-center">
              <button
                onClick={() => setCount(0)}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl border border-gold-soft/20 text-xs font-bold text-slate-600 dark:text-slate-300"
              >
                <RotateCcw size={13} />
                <span>{isBn ? "রিসেট" : "Reset"}</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-5 text-center">
            <div className="flex justify-center gap-2">
              {TIMER_PRESETS.map((m) => (
                <button
                  key={m}
                  onClick={() => selectPreset(m)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${
                    minutes === m
                      ? "bg-slate-950 text-gold-soft border-gold-soft dark:bg-gold-soft dark:text-slate-950"
                      : "border-gold-soft/20 text-slate-600 dark:text-slate-300"
                  }`}
                >
                  {m}m
                </button>
              ))}
            </div>

            <div className="text-5xl font-semibold tracking-wider text-slate-950 dark:text-gold-soft py-4">
              {mins}:{secs}
            </div>

            <div className="flex justify-center gap-3">
              <button
                onClick={() => setRunning((r) => !r)}
                className="px-6 py-2.5 rounded-xl bg-slate-950 dark:bg-gold-soft text-marfil dark:text-slate-950 text-xs font-bold uppercase tracking-wider flex items-center gap-2"
              >
                {running ? <Pause size={15} /> : <Play size={15} />}
                <span>{running ? (isBn ? "বিরতি" : "Pause") : (isBn ? "শুরু" : "Start")}</span>
              </button>
              <button
                onClick={() => selectPreset(minutes)}
                className="px-4 py-2.5 rounded-xl border border-gold-soft/25 text-xs font-bold text-slate-600 dark:text-slate-300 flex items-center gap-1.5"
              >
                <RotateCcw size={14} />
                <span>{isBn ? "রিসেট" : "Reset"}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
