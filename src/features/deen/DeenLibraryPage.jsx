import { useState } from "react";
import { Bookmark, BookOpen, ScrollText, Sparkles } from "lucide-react";
import { useLanguage } from "../../context/LanguageContext";
import AzkarTab from "./AzkarTab";
import HadithTab from "./HadithTab";
import QuranTab from "./QuranTab";
import SavedTab from "./SavedTab";

const TABS = [
  { key: "quran", icon: BookOpen, labelKey: "deen.quran" },
  { key: "hadith", icon: ScrollText, labelKey: "deen.hadith" },
  { key: "azkar", icon: Sparkles, labelKey: "deen.azkar" },
  { key: "saved", icon: Bookmark, labelKey: "deen.saved" },
];

export default function DeenLibraryPage() {
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState("quran");

  return (
    <div className="space-y-5">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl md:text-3xl font-semibold text-slate-950 dark:text-gold-soft">
            {t("deen.title")}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            QuranEnc · HadeethEnc · IslamHouse Ecosystem
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-2xl bg-white/70 dark:bg-obsidian-900 border border-gold-soft/20 overflow-x-auto">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                  activeTab === tab.key
                    ? "bg-slate-950 text-gold-soft dark:bg-gold-soft dark:text-slate-950 shadow-sm"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-gold-soft"
                }`}
              >
                <Icon size={14} />
                <span>{t(tab.labelKey)}</span>
              </button>
            );
          })}
        </div>
      </header>

      {activeTab === "quran" && <QuranTab />}
      {activeTab === "hadith" && <HadithTab />}
      {activeTab === "azkar" && <AzkarTab />}
      {activeTab === "saved" && <SavedTab />}
    </div>
  );
}
