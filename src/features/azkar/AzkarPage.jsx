import { useLanguage } from "../../context/LanguageContext";
import AzkarTab from "../deen/AzkarTab";

export default function AzkarPage() {
  const { language } = useLanguage();
  const isBn = language === "bn";

  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-semibold text-slate-950 dark:text-gold-soft">
          {isBn ? "আজকার ও দোয়া" : "Azkar & Dua"}
        </h1>
        <p className="text-xs opacity-60">
          {isBn
            ? "সকাল-সন্ধ্যা, সালাতের পরের জিকির ও মাসনুন দোয়া"
            : "Morning, evening, after-salah remembrance & daily duas"}
        </p>
      </header>
      <AzkarTab />
    </div>
  );
}
