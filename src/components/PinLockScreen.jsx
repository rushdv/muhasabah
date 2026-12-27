import { useCallback, useEffect, useState } from "react";
import { Delete, Lock } from "lucide-react";
import IslamicLogo from "./IslamicLogo";
import { disablePinLock, verifyPin } from "../lib/appLock";

const DIGITS = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];

export default function PinLockScreen({ language = "en", onUnlock }) {
  const isBn = language === "bn";
  const [pin, setPin] = useState("");
  const [error, setError] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const attemptUnlock = useCallback(
    async (value) => {
      const ok = await verifyPin(value);
      if (ok) {
        setPin("");
        setError(false);
        onUnlock?.();
      } else {
        setError(true);
        setTimeout(() => {
          setPin("");
          setError(false);
        }, 450);
      }
    },
    [onUnlock]
  );

  const pressDigit = useCallback(
    (d) => {
      if (pin.length >= 4) return;
      const next = pin + d;
      setPin(next);
      if (next.length === 4) {
        attemptUnlock(next);
      }
    },
    [pin, attemptUnlock]
  );

  const backspace = useCallback(() => {
    setPin((prev) => prev.slice(0, -1));
    setError(false);
  }, []);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (/^\d$/.test(e.key)) pressDigit(e.key);
      else if (e.key === "Backspace") backspace();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [pressDigit, backspace]);

  const handleReset = () => {
    disablePinLock();
    onUnlock?.();
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 backdrop-blur-2xl" style={{ backgroundColor: "var(--app-body-bg)" }}>
      <div className="w-full max-w-xs text-center space-y-6">
        <div className="space-y-3">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-slate-950 dark:bg-obsidian-900 border border-gold-soft/30 flex items-center justify-center shadow-lg">
            <IslamicLogo size={30} className="text-gold-soft" />
          </div>
          <div>
            <h1 className="text-xl font-medium tracking-tight">
              {isBn ? "মুহাসাবাহ লক করা আছে" : "Muhasabah Locked"}
            </h1>
            <p className="text-xs opacity-60 mt-1 flex items-center justify-center gap-1">
              <Lock size={12} />
              <span>{isBn ? "আপনার ৪-সংখ্যার PIN দিন" : "Enter your 4-digit PIN"}</span>
            </p>
          </div>
        </div>

        {/* PIN Dots */}
        <div className={`flex justify-center gap-4 ${error ? "animate-pulse" : ""}`}>
          {[0, 1, 2, 3].map((i) => {
            const filled = i < pin.length;
            return (
              <div
                key={i}
                className={`w-3.5 h-3.5 rounded-full border transition-all duration-150 ${
                  error
                    ? "bg-rose-500 border-rose-500 scale-110"
                    : filled
                      ? "bg-gold-soft border-gold-soft scale-110"
                      : "border-gold-soft/40 bg-transparent"
                }`}
              />
            );
          })}
        </div>

        {/* Keypad */}
        <div className="grid grid-cols-3 gap-3 pt-2">
          {DIGITS.map((d) => (
            <button
              key={d}
              onClick={() => pressDigit(d)}
              className="h-14 rounded-2xl celestial-card text-lg font-medium hover:border-gold-soft/40 active:scale-95 transition-transform"
            >
              {d}
            </button>
          ))}
          <div />
          <button
            onClick={() => pressDigit("0")}
            className="h-14 rounded-2xl celestial-card text-lg font-medium hover:border-gold-soft/40 active:scale-95 transition-transform"
          >
            0
          </button>
          <button
            onClick={backspace}
            className="h-14 rounded-2xl celestial-card flex items-center justify-center hover:border-gold-soft/40 active:scale-95 transition-transform"
            aria-label="Backspace"
          >
            <Delete size={19} />
          </button>
        </div>

        {/* Forgot PIN */}
        <div className="pt-2">
          {!confirmReset ? (
            <button
              onClick={() => setConfirmReset(true)}
              className="text-[11px] opacity-50 hover:opacity-90 underline transition-opacity"
            >
              {isBn ? "PIN ভুলে গেছেন?" : "Forgot PIN?"}
            </button>
          ) : (
            <div className="space-y-2 text-xs p-3 rounded-xl border border-gold-soft/20">
              <p className="opacity-80">
                {isBn
                  ? "শুধু অ্যাপ লক বন্ধ হবে, আপনার কোনো ডেটা মুছবে না।"
                  : "This only removes the PIN lock. Your data stays safe."}
              </p>
              <div className="flex justify-center gap-2">
                <button
                  onClick={handleReset}
                  className="px-3 py-1.5 rounded-lg bg-rose-500 text-white text-[11px] font-medium"
                >
                  {isBn ? "লক রিসেট করুন" : "Reset Lock"}
                </button>
                <button
                  onClick={() => setConfirmReset(false)}
                  className="px-3 py-1.5 rounded-lg border border-gold-soft/25 text-[11px]"
                >
                  {isBn ? "বাতিল" : "Cancel"}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
