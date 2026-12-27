import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bookmark, BookOpen, ChevronDown, ChevronUp, Loader2, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  fetchQuranProgress,
  fetchQuranSurah,
  fetchQuranTranslations,
  saveBookmarkItem,
  saveQuranProgress,
} from "../../api/appApi";
import { useLanguage } from "../../context/LanguageContext";
import { SURAHS, TOTAL_QURAN_AYAHS, getGlobalAyahNumber, getSurahMeta } from "../../data/surahs";
import { useSession } from "../../lib/authClient";
import { guestStore } from "../../lib/guestStore";

const HIFZ_STATES = [
  { key: "sabaq", en: "Sabaq (New)", bn: "সবক (নতুন)" },
  { key: "sabqi", en: "Sabqi (Recent)", bn: "সবকি (সাম্প্রতিক)" },
  { key: "manzil", en: "Manzil (Review)", bn: "মঞ্জিল (পুনরাবৃত্তি)" },
];

export default function QuranTab() {
  const { language } = useLanguage();
  const isBn = language === "bn";
  const { data: session } = useSession();
  const queryClient = useQueryClient();

  const [selectedSurah, setSelectedSurah] = useState(1);
  const [translationKey, setTranslationKey] = useState(isBn ? "bengali_zakaria" : "english_saheeh");
  const [searchTerm, setSearchTerm] = useState("");
  const [openTafsirId, setOpenTafsirId] = useState(null);
  const [guestVersion, setGuestVersion] = useState(0);
  const [showHifz, setShowHifz] = useState(false);

  // Translations list
  const { data: translationsData } = useQuery({
    queryKey: ["quran-translations"],
    queryFn: fetchQuranTranslations,
    staleTime: 1000 * 60 * 60 * 24,
  });
  const translationsList = translationsData?.translations || [
    { key: "bengali_zakaria", shortTitle: "ড. আবু বকর যাকারিয়া (তাফসিরসহ)" },
    { key: "bengali_rwwad", shortTitle: "রোওয়াদ সেন্টার (বাংলা)" },
    { key: "english_rwwad", shortTitle: "Rowwad Center (EN)" },
    { key: "english_saheeh", shortTitle: "Saheeh / Noor (EN)" },
  ];

  // Surah verses from QuranEnc
  const { data: surahData, isLoading: versesLoading, error: versesError } = useQuery({
    queryKey: ["quran-surah", selectedSurah, translationKey],
    queryFn: () => fetchQuranSurah(selectedSurah, translationKey),
    staleTime: 1000 * 60 * 60 * 24,
  });

  // Khatm & Hifz progress
  const { data: serverProgress } = useQuery({
    queryKey: ["quran-progress", session?.user?.id],
    queryFn: fetchQuranProgress,
    enabled: Boolean(session),
  });
  const progress = useMemo(() => {
    if (session) return serverProgress || guestStore.getProgress();
    return guestStore.getProgress();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session, serverProgress, guestVersion]);

  const progressMutation = useMutation({
    mutationFn: async (payload) => {
      if (session) return saveQuranProgress(payload);
      return guestStore.saveProgress(payload);
    },
    onSuccess: () => {
      if (session) queryClient.invalidateQueries({ queryKey: ["quran-progress", session.user.id] });
      else setGuestVersion((v) => v + 1);
      toast.success(isBn ? "অগ্রগতি সংরক্ষিত হয়েছে" : "Quran progress saved");
    },
  });

  const filteredSurahs = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return SURAHS;
    return SURAHS.filter(
      (s) =>
        s.nameEn.toLowerCase().includes(q) ||
        s.nameBn.includes(q) ||
        s.nameAr.includes(q) ||
        String(s.number) === q
    );
  }, [searchTerm]);

  const currentMeta = getSurahMeta(selectedSurah);
  const savedSurahMeta = getSurahMeta(progress.current_surah || 1);
  const globalAyah = getGlobalAyahNumber(progress.current_surah || 1, progress.current_ayah || 1);
  const khatmPct = Math.round((globalAyah / TOTAL_QURAN_AYAHS) * 100);

  const handleMarkPosition = (ayahNum) => {
    const isComplete = selectedSurah === 114 && ayahNum >= 6;
    progressMutation.mutate({
      ...progress,
      current_surah: isComplete ? 1 : selectedSurah,
      current_ayah: isComplete ? 1 : ayahNum,
      khatm_count: isComplete ? (Number(progress.khatm_count) || 0) + 1 : progress.khatm_count || 0,
    });
  };

  const handleAddHifz = () => {
    const entries = Array.isArray(progress.hifz_entries) ? [...progress.hifz_entries] : [];
    if (entries.some((e) => e.surah === selectedSurah)) {
      toast.info(isBn ? "এই সূরাটি হিফজ লিস্টে আছে" : "Surah already in Hifz list");
      return;
    }
    entries.unshift({
      surah: selectedSurah,
      nameEn: currentMeta.nameEn,
      nameBn: currentMeta.nameBn,
      state: "sabaq",
      updatedAt: new Date().toISOString().slice(0, 10),
    });
    progressMutation.mutate({ ...progress, hifz_entries: entries });
  };

  const handleCycleHifzState = (surahNum) => {
    const order = ["sabaq", "sabqi", "manzil"];
    const entries = (progress.hifz_entries || []).map((e) => {
      if (e.surah !== surahNum) return e;
      const next = order[(order.indexOf(e.state) + 1) % order.length];
      return { ...e, state: next, updatedAt: new Date().toISOString().slice(0, 10) };
    });
    progressMutation.mutate({ ...progress, hifz_entries: entries });
  };

  const handleRemoveHifz = (surahNum) => {
    const entries = (progress.hifz_entries || []).filter((e) => e.surah !== surahNum);
    progressMutation.mutate({ ...progress, hifz_entries: entries });
  };

  const handleBookmarkAyah = async (v) => {
    const item = {
      item_type: "ayah",
      item_key: `quran:${v.surah}:${v.ayah}`,
      title: `${currentMeta.nameEn} (${v.surah}:${v.ayah})`,
      arabic: v.arabic,
      translation: v.translation,
      meta: { translationKey, surahNameBn: currentMeta.nameBn },
    };
    try {
      if (session) await saveBookmarkItem(item);
      else guestStore.addSaved(item);
      toast.success(isBn ? "আয়াত সংরক্ষিত হয়েছে" : "Ayah bookmarked");
      queryClient.invalidateQueries({ queryKey: ["saved-items"] });
    } catch {
      toast.error(isBn ? "সংরক্ষণ করা যায়নি" : "Failed to save ayah");
    }
  };

  return (
    <div className="space-y-4">
      {/* Khatm & Hifz Card */}
      <div className="celestial-card rounded-[1.75rem] p-4 md:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-gold-rich dark:text-gold-soft">
              {isBn ? "কুরআন খতম অগ্রগতি" : "Khatm Progress"}
            </p>
            <h3 className="text-base md:text-lg font-semibold">
              {isBn ? savedSurahMeta.nameBn : savedSurahMeta.nameEn} · {isBn ? "আয়াত" : "Ayah"}{" "}
              {progress.current_ayah || 1}
            </h3>
            <p className="text-[11px] text-slate-500">
              {globalAyah} / {TOTAL_QURAN_AYAHS} ({khatmPct}%) · {isBn ? "খতম সম্পন্ন" : "Khatms"}:{" "}
              {progress.khatm_count || 0}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setSelectedSurah(progress.current_surah || 1)}
              className="px-3 py-1.5 rounded-xl bg-slate-950 dark:bg-gold-soft text-marfil dark:text-slate-950 text-xs font-bold"
            >
              {isBn ? "পড়া চালিয়ে যান" : "Resume"}
            </button>
            <button
              onClick={() => setShowHifz((v) => !v)}
              className="px-3 py-1.5 rounded-xl border border-gold-soft/25 text-xs font-bold"
            >
              {isBn ? "হিফজ ট্র্যাকার" : "Hifz"} ({(progress.hifz_entries || []).length})
            </button>
          </div>
        </div>
        <div className="h-2 rounded-full bg-slate-900/10 dark:bg-white/10 overflow-hidden">
          <div
            className="h-full bg-gold-soft rounded-full transition-all duration-500"
            style={{ width: `${khatmPct}%` }}
          />
        </div>

        {/* Hifz Drawer */}
        {showHifz && (
          <div className="pt-3 border-t border-gold-soft/15 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
                {isBn ? "হিফজ তালিকা (সবক / সবকি / মঞ্জিল)" : "Hifz Tracker (Sabaq / Sabqi / Manzil)"}
              </span>
              <button
                onClick={handleAddHifz}
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-gold-soft/20 text-[11px] font-bold text-slate-900 dark:text-gold-soft"
              >
                <Plus size={12} />
                {isBn ? currentMeta.nameBn : currentMeta.nameEn}
              </button>
            </div>
            {(progress.hifz_entries || []).length === 0 ? (
              <p className="text-xs text-slate-500">
                {isBn ? "এখনো কোনো সূরা হিফজ লিস্টে যোগ করা হয়নি।" : "No Surahs added to Hifz yet."}
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {progress.hifz_entries.map((entry) => {
                  const st = HIFZ_STATES.find((s) => s.key === entry.state) || HIFZ_STATES[0];
                  return (
                    <div
                      key={entry.surah}
                      className="flex items-center justify-between gap-2 p-2.5 rounded-xl border border-gold-soft/15 bg-white/50 dark:bg-obsidian-950/35"
                    >
                      <button
                        onClick={() => setSelectedSurah(entry.surah)}
                        className="text-xs font-bold text-left truncate"
                      >
                        {entry.surah}. {isBn ? entry.nameBn : entry.nameEn}
                      </button>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          onClick={() => handleCycleHifzState(entry.surah)}
                          className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-gold-soft/20 text-gold-rich dark:text-gold-soft"
                        >
                          {isBn ? st.bn : st.en}
                        </button>
                        <button
                          onClick={() => handleRemoveHifz(entry.surah)}
                          className="p-1 text-slate-400 hover:text-rose-500"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Surah Picker + Translation Selector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Sidebar list */}
        <div className="lg:col-span-4 celestial-card rounded-[1.5rem] p-3.5 space-y-3 h-fit lg:max-h-[70vh] flex flex-col">
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={isBn ? "সূরা খুঁজুন..." : "Search Surah..."}
              className="w-full pl-9 pr-3 py-2 rounded-xl text-xs bg-white/70 dark:bg-obsidian-950/40 border border-gold-soft/20 outline-none focus:border-gold-soft"
            />
          </div>

          <select
            value={translationKey}
            onChange={(e) => setTranslationKey(e.target.value)}
            className="w-full px-3 py-2 rounded-xl text-xs font-semibold bg-white/70 dark:bg-obsidian-950/40 border border-gold-soft/20 outline-none"
          >
            {translationsList.map((tr) => (
              <option key={tr.key} value={tr.key}>
                {tr.shortTitle || tr.title}
              </option>
            ))}
          </select>

          <div className="max-h-56 lg:max-h-none lg:flex-1 overflow-y-auto space-y-1 pr-1">
            {filteredSurahs.map((s) => (
              <button
                key={s.number}
                onClick={() => {
                  setSelectedSurah(s.number);
                  setOpenTafsirId(null);
                }}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-left transition-all ${
                  selectedSurah === s.number
                    ? "bg-slate-950 text-gold-soft dark:bg-gold-soft dark:text-slate-950"
                    : "hover:bg-gold-soft/10 text-slate-800 dark:text-slate-200"
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="text-[10px] font-bold w-6 text-center opacity-70">{s.number}</span>
                  <div className="min-w-0">
                    <p className="text-xs font-bold truncate">{isBn ? s.nameBn : s.nameEn}</p>
                    <p className="text-[10px] opacity-60">{s.ayahCount} ayahs</p>
                  </div>
                </div>
                <span className="arabic-text text-sm opacity-80 shrink-0">{s.nameAr}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Reader Pane */}
        <div className="lg:col-span-8 celestial-card rounded-[1.5rem] p-4 md:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-gold-soft/15">
            <div>
              <h2 className="text-xl md:text-2xl font-semibold">
                {currentMeta.number}. {isBn ? currentMeta.nameBn : currentMeta.nameEn}
              </h2>
              <p className="text-xs text-slate-500">
                {currentMeta.nameAr} · {currentMeta.ayahCount} {isBn ? "আয়াত" : "ayahs"} ·{" "}
                {currentMeta.type}
              </p>
            </div>
            <p className="text-[10px] text-slate-400">
              Source:{" "}
              <a
                href="https://quranenc.com"
                target="_blank"
                rel="noreferrer"
                className="underline hover:text-gold-soft"
              >
                QuranEnc.com
              </a>{" "}
              / IslamHouse.com
            </p>
          </div>

          {versesLoading ? (
            <div className="flex items-center justify-center py-16 gap-2 text-xs text-slate-500">
              <Loader2 size={18} className="animate-spin text-gold-soft" />
              <span>{isBn ? "আয়াত লোড হচ্ছে..." : "Loading Surah..."}</span>
            </div>
          ) : versesError ? (
            <p className="text-sm text-rose-500 py-8 text-center">
              {isBn ? "সূরা লোড করা যায়নি। পুনরায় চেষ্টা করুন।" : "Failed to load Surah. Please retry."}
            </p>
          ) : (
            <div className="space-y-4">
              {(surahData?.verses || []).map((v) => {
                const isOpen = openTafsirId === v.id;
                return (
                  <article
                    key={v.id || `${v.surah}:${v.ayah}`}
                    className="rounded-2xl border border-gold-soft/15 bg-white/55 dark:bg-obsidian-950/35 p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-gold-soft/15 text-gold-rich dark:text-gold-soft text-[11px] font-bold">
                        {v.surah}:{v.ayah}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => handleMarkPosition(v.ayah)}
                          className="px-2 py-1 rounded-lg border border-gold-soft/20 text-[10px] font-bold hover:bg-gold-soft/10"
                          title={isBn ? "এখানে পর্যন্ত পড়েছি" : "Mark current position"}
                        >
                          <BookOpen size={12} className="inline mr-1" />
                          {isBn ? "মার্ক" : "Mark"}
                        </button>
                        <button
                          onClick={() => handleBookmarkAyah(v)}
                          className="p-1.5 rounded-lg border border-gold-soft/20 hover:bg-gold-soft/10 text-slate-600 dark:text-gold-soft"
                          title={isBn ? "বুকমার্ক" : "Bookmark"}
                        >
                          <Bookmark size={12} />
                        </button>
                      </div>
                    </div>

                    <p
                      dir="rtl"
                      className="arabic-text text-xl md:text-2xl leading-[2.2] text-right"
                    >
                      {v.arabic}
                    </p>

                    <p className="text-sm leading-relaxed text-slate-800 dark:text-slate-200">
                      {v.translation}
                    </p>

                    {v.footnotes && (
                      <div>
                        <button
                          onClick={() => setOpenTafsirId(isOpen ? null : v.id)}
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-gold-rich dark:text-gold-soft hover:underline"
                        >
                          {isOpen ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                          <span>{isBn ? "তাফসির / টীকা" : "Tafsir / Footnotes"}</span>
                        </button>
                        {isOpen && (
                          <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300 bg-white/70 dark:bg-obsidian-900/50 p-3 rounded-xl border border-gold-soft/15 whitespace-pre-line">
                            {v.footnotes}
                          </p>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
