import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Bookmark,
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Copy,
  Layers,
  Loader2,
  Pause,
  Play,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import {
  deleteBookmarkItem,
  fetchQuranProgress,
  fetchQuranSurah,
  fetchQuranTranslations,
  fetchSavedItems,
  saveBookmarkItem,
  saveQuranProgress,
} from "../../api/appApi";
import { useLanguage } from "../../context/LanguageContext";
import { JUZ_LIST } from "../../data/juzData";
import { SURAHS, TOTAL_QURAN_AYAHS, getGlobalAyahNumber, getSurahMeta } from "../../data/surahs";
import { useSession } from "../../lib/authClient";
import { guestStore } from "../../lib/guestStore";

const HIFZ_STATES = [
  { key: "sabaq", en: "Sabaq", bn: "সবক" },
  { key: "sabqi", en: "Sabqi", bn: "সবকি" },
  { key: "manzil", en: "Manzil", bn: "মঞ্জিল" },
];

export default function QuranPage() {
  const { language } = useLanguage();
  const isBn = language === "bn";
  const { data: session } = useSession();
  const queryClient = useQueryClient();

  const [tab, setTab] = useState("surahs"); // surahs | juz | khatm | saved
  const [readingSurah, setReadingSurah] = useState(null); // null = list view, number = full-width reader view
  const [translationKey, setTranslationKey] = useState(isBn ? "bengali_zakaria" : "english_saheeh");
  const [searchTerm, setSearchTerm] = useState("");
  const [openTafsirId, setOpenTafsirId] = useState(null);
  const [arabicScale, setArabicScale] = useState(1.45); // rem base
  const [guestVersion, setGuestVersion] = useState(0);

  // Audio playback
  const audioRef = useRef(null);
  const [playingGlobalAyah, setPlayingGlobalAyah] = useState(null);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  const stopAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    setPlayingGlobalAyah(null);
  };

  const togglePlayAyah = (surahNum, ayahNum) => {
    const globalNum = getGlobalAyahNumber(surahNum, ayahNum);
    if (playingGlobalAyah === globalNum) {
      stopAudio();
      return;
    }
    stopAudio();
    const audio = new Audio(`https://cdn.islamic.network/quran/audio/128/ar.alafasy/${globalNum}.mp3`);
    audioRef.current = audio;
    setPlayingGlobalAyah(globalNum);
    audio.onended = () => setPlayingGlobalAyah(null);
    audio.onerror = () => {
      setPlayingGlobalAyah(null);
      toast.error(isBn ? "অডিও চালু করা যায়নি" : "Could not play audio");
    };
    audio.play().catch(() => {
      setPlayingGlobalAyah(null);
      toast.error(isBn ? "অডিও চালু করা যায়নি" : "Could not play audio");
    });
  };

  // Translations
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

  // Surah verses
  const { data: surahData, isLoading: versesLoading, error: versesError } = useQuery({
    queryKey: ["quran-surah", readingSurah, translationKey],
    queryFn: () => fetchQuranSurah(readingSurah, translationKey),
    enabled: Boolean(readingSurah),
    staleTime: 1000 * 60 * 60 * 24,
  });

  // Progress & Saved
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

  const { data: serverSaved } = useQuery({
    queryKey: ["saved-items", session?.user?.id],
    queryFn: fetchSavedItems,
    enabled: Boolean(session),
  });
  const savedAyahs = useMemo(() => {
    const all = session ? serverSaved || [] : guestStore.getSaved();
    return all.filter((i) => i.item_type === "ayah");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session, serverSaved, guestVersion]);

  const progressMutation = useMutation({
    mutationFn: async (payload) => {
      guestStore.saveProgress(payload);
      if (session) return saveQuranProgress(payload);
      return payload;
    },
    onSuccess: () => {
      if (session) queryClient.invalidateQueries({ queryKey: ["quran-progress", session.user.id] });
      else setGuestVersion((v) => v + 1);
      toast.success(isBn ? "অগ্রগতি সংরক্ষিত হয়েছে" : "Progress saved");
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

  const savedSurahMeta = getSurahMeta(progress.current_surah || 1);
  const globalAyah = getGlobalAyahNumber(progress.current_surah || 1, progress.current_ayah || 1);
  const khatmPct = Math.round((globalAyah / TOTAL_QURAN_AYAHS) * 100);

  const openSurah = (num) => {
    stopAudio();
    setOpenTafsirId(null);
    setReadingSurah(num);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleMarkPosition = (ayahNum) => {
    const isComplete = readingSurah === 114 && ayahNum >= 6;
    progressMutation.mutate({
      ...progress,
      current_surah: isComplete ? 1 : readingSurah,
      current_ayah: isComplete ? 1 : ayahNum,
      khatm_count: isComplete ? (Number(progress.khatm_count) || 0) + 1 : progress.khatm_count || 0,
    });
  };

  const handleBookmarkAyah = async (v, meta) => {
    const item = {
      item_type: "ayah",
      item_key: `quran:${v.surah}:${v.ayah}`,
      title: `${isBn ? meta.nameBn : meta.nameEn} (${v.surah}:${v.ayah})`,
      arabic: v.arabic,
      translation: v.translation,
      meta: { translationKey },
    };
    try {
      if (session) await saveBookmarkItem(item);
      else guestStore.addSaved(item);
      setGuestVersion((x) => x + 1);
      queryClient.invalidateQueries({ queryKey: ["saved-items"] });
      toast.success(isBn ? "আয়াত সংরক্ষিত হয়েছে" : "Ayah bookmarked");
    } catch {
      guestStore.addSaved(item);
      setGuestVersion((x) => x + 1);
      toast.success(isBn ? "ডিভাইসে সংরক্ষিত হয়েছে" : "Saved locally");
    }
  };

  const handleCopyAyah = async (v, meta) => {
    const text = `${meta.nameEn} (${v.surah}:${v.ayah})\n\n${v.arabic}\n\n${v.translation}`;
    try {
      await navigator.clipboard.writeText(text);
      toast.success(isBn ? "কপি হয়েছে" : "Copied");
    } catch {
      toast.error(isBn ? "কপি করা যায়নি" : "Failed to copy");
    }
  };

  const handleAddHifz = (surahNum) => {
    const meta = getSurahMeta(surahNum);
    const entries = Array.isArray(progress.hifz_entries) ? [...progress.hifz_entries] : [];
    if (entries.some((e) => e.surah === surahNum)) {
      toast.info(isBn ? "ইতিমধ্যে হিফজ লিস্টে আছে" : "Already in Hifz list");
      return;
    }
    entries.unshift({
      surah: surahNum,
      nameEn: meta.nameEn,
      nameBn: meta.nameBn,
      state: "sabaq",
      updatedAt: new Date().toISOString().slice(0, 10),
    });
    progressMutation.mutate({ ...progress, hifz_entries: entries });
  };

  const handleCycleHifz = (surahNum) => {
    const order = ["sabaq", "sabqi", "manzil"];
    const entries = (progress.hifz_entries || []).map((e) =>
      e.surah === surahNum
        ? { ...e, state: order[(order.indexOf(e.state) + 1) % order.length] }
        : e
    );
    progressMutation.mutate({ ...progress, hifz_entries: entries });
  };

  const handleRemoveHifz = (surahNum) => {
    progressMutation.mutate({
      ...progress,
      hifz_entries: (progress.hifz_entries || []).filter((e) => e.surah !== surahNum),
    });
  };

  // =============================================
  // FULL-WIDTH SURAH READER VIEW (Mobile-first!)
  // =============================================
  if (readingSurah) {
    const meta = getSurahMeta(readingSurah);
    return (
      <div className="space-y-4">
        {/* Compact Reader Bar */}
        <div
          className="rounded-2xl border p-3 backdrop-blur-xl space-y-2.5"
          style={{ backgroundColor: "var(--app-card-bg)", borderColor: "var(--app-card-border)" }}
        >
          <div className="flex items-center justify-between gap-2">
            <button
              onClick={() => {
                stopAudio();
                setReadingSurah(null);
              }}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-gold-soft/20 text-xs font-medium hover:bg-gold-soft/10"
            >
              <ArrowLeft size={14} />
              <span>{isBn ? "তালিকা" : "Surahs"}</span>
            </button>

            <div className="text-center min-w-0">
              <h2 className="text-sm font-semibold truncate">
                {meta.number}. {isBn ? meta.nameBn : meta.nameEn}
              </h2>
              <p className="text-[10px] opacity-60">
                {meta.ayahCount} {isBn ? "আয়াত" : "ayahs"} · {meta.type}
              </p>
            </div>

            <div className="flex items-center gap-1">
              <button
                disabled={readingSurah <= 1}
                onClick={() => openSurah(readingSurah - 1)}
                className="w-8 h-8 rounded-lg border border-gold-soft/20 flex items-center justify-center disabled:opacity-35"
                aria-label="Previous Surah"
              >
                <ChevronLeft size={15} />
              </button>
              <button
                disabled={readingSurah >= 114}
                onClick={() => openSurah(readingSurah + 1)}
                className="w-8 h-8 rounded-lg border border-gold-soft/20 flex items-center justify-center disabled:opacity-35"
                aria-label="Next Surah"
              >
                <ChevronRight size={15} />
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-gold-soft/10">
            <select
              value={translationKey}
              onChange={(e) => setTranslationKey(e.target.value)}
              className="flex-1 min-w-[160px] px-2.5 py-1.5 rounded-xl text-xs bg-white/60 dark:bg-obsidian-950/40 border border-gold-soft/20 outline-none"
            >
              {translationsList.map((tr) => (
                <option key={tr.key} value={tr.key}>
                  {tr.shortTitle || tr.title}
                </option>
              ))}
            </select>

            <div className="flex items-center gap-1">
              <button
                onClick={() => setArabicScale((s) => Math.max(1.15, Math.round((s - 0.15) * 100) / 100))}
                className="px-2 py-1 rounded-lg border border-gold-soft/20 text-[11px] font-medium"
              >
                A-
              </button>
              <button
                onClick={() => setArabicScale((s) => Math.min(2.3, Math.round((s + 0.15) * 100) / 100))}
                className="px-2 py-1 rounded-lg border border-gold-soft/20 text-[11px] font-medium"
              >
                A+
              </button>
              <button
                onClick={() => handleAddHifz(readingSurah)}
                className="px-2.5 py-1 rounded-lg bg-gold-soft/15 text-gold-rich dark:text-gold-soft text-[11px] font-medium"
              >
                +{isBn ? "হিফজ" : "Hifz"}
              </button>
            </div>
          </div>
        </div>

        {/* Bismillah Header */}
        {readingSurah !== 1 && readingSurah !== 9 && (
          <div className="text-center py-3">
            <p className="arabic-text text-2xl text-gold-rich dark:text-gold-soft">
              بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
            </p>
          </div>
        )}

        {/* Verses */}
        {versesLoading ? (
          <div className="flex items-center justify-center py-20 gap-2 text-xs opacity-65">
            <Loader2 size={20} className="animate-spin text-gold-soft" />
            <span>{isBn ? "সূরা লোড হচ্ছে..." : "Loading Surah..."}</span>
          </div>
        ) : versesError ? (
          <div className="celestial-card p-6 text-center text-sm text-rose-500">
            {isBn ? "সূরা লোড করা যায়নি। ইন্টারনেট সংযোগ চেক করুন।" : "Failed to load Surah."}
          </div>
        ) : (
          <div className="space-y-3">
            {(surahData?.verses || []).map((v) => {
              const globalNum = getGlobalAyahNumber(v.surah, v.ayah);
              const isPlaying = playingGlobalAyah === globalNum;
              const isOpen = openTafsirId === v.id;
              return (
                <article
                  key={v.id || `${v.surah}:${v.ayah}`}
                  className={`celestial-card rounded-2xl p-4 sm:p-5 space-y-3 ${
                    isPlaying ? "ring-1 ring-gold-soft" : ""
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-gold-soft/15 text-gold-rich dark:text-gold-soft text-[11px] font-medium">
                      {v.surah}:{v.ayah}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => togglePlayAyah(v.surah, v.ayah)}
                        className={`p-1.5 rounded-lg border border-gold-soft/20 ${
                          isPlaying ? "bg-slate-950 text-gold-soft dark:bg-gold-soft dark:text-slate-950" : "hover:bg-gold-soft/10"
                        }`}
                        aria-label="Play ayah audio"
                      >
                        {isPlaying ? <Pause size={13} /> : <Play size={13} />}
                      </button>
                      <button
                        onClick={() => handleMarkPosition(v.ayah)}
                        className="px-2 py-1 rounded-lg border border-gold-soft/20 text-[10px] font-medium hover:bg-gold-soft/10"
                      >
                        {isBn ? "মার্ক" : "Mark"}
                      </button>
                      <button
                        onClick={() => handleCopyAyah(v, meta)}
                        className="p-1.5 rounded-lg border border-gold-soft/20 hover:bg-gold-soft/10"
                        aria-label="Copy ayah"
                      >
                        <Copy size={13} />
                      </button>
                      <button
                        onClick={() => handleBookmarkAyah(v, meta)}
                        className="p-1.5 rounded-lg border border-gold-soft/20 hover:bg-gold-soft/10"
                        aria-label="Bookmark ayah"
                      >
                        <Bookmark size={13} />
                      </button>
                    </div>
                  </div>

                  <p
                    dir="rtl"
                    className="arabic-text leading-[2.2] text-right"
                    style={{ fontSize: `${arabicScale}rem` }}
                  >
                    {v.arabic}
                  </p>

                  <p className="text-sm leading-relaxed opacity-90">{v.translation}</p>

                  {v.footnotes && (
                    <div>
                      <button
                        onClick={() => setOpenTafsirId(isOpen ? null : v.id)}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-gold-rich dark:text-gold-soft hover:underline"
                      >
                        {isOpen ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                        <span>{isBn ? "তাফসির ও টীকা" : "Tafsir & Notes"}</span>
                      </button>
                      {isOpen && (
                        <p className="mt-2 text-xs leading-relaxed opacity-80 bg-white/50 dark:bg-obsidian-950/35 p-3 rounded-xl border border-gold-soft/15 whitespace-pre-line">
                          {v.footnotes}
                        </p>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
            <p className="text-center text-[10px] opacity-45 pt-2">
              Translations & Tafsir: QuranEnc.com / IslamHouse.com · Audio: Mishary Alafasy
            </p>
          </div>
        )}
      </div>
    );
  }

  // =============================================
  // LIST / HUB VIEW (Surahs, 30 Juz, Khatm, Saved)
  // =============================================
  return (
    <div className="space-y-4">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-semibold text-slate-950 dark:text-gold-soft">
            {isBn ? "আল-কুরআন" : "Al-Quran"}
          </h1>
          <p className="text-xs opacity-60">
            {isBn ? "১১৪ সূরা · ৩০ পারা · তাফসির, অডিও ও হিফজ" : "114 Surahs · 30 Juz · Tafsir, Audio & Hifz"}
          </p>
        </div>
        <button
          onClick={() => openSurah(progress.current_surah || 1)}
          className="self-start sm:self-auto px-4 py-2 rounded-xl bg-slate-950 dark:bg-gold-soft text-marfil dark:text-slate-950 text-xs font-medium"
        >
          {isBn ? `পড়া চালিয়ে যান (${savedSurahMeta.nameBn})` : `Resume (${savedSurahMeta.nameEn})`}
        </button>
      </header>

      {/* 4 Tabs */}
      <div className="grid grid-cols-4 gap-1 p-1 rounded-2xl celestial-card">
        {[
          { id: "surahs", en: "Surahs", bn: "সূরা", icon: BookOpen },
          { id: "juz", en: "30 Juz", bn: "পারা", icon: Layers },
          { id: "khatm", en: "Khatm", bn: "খতম/হিফজ", icon: Bookmark },
          { id: "saved", en: "Saved", bn: "সংরক্ষিত", icon: Bookmark },
        ].map((item) => (
          <button
            key={item.id}
            onClick={() => setTab(item.id)}
            className={`py-2 px-1 rounded-xl text-xs font-medium transition-all ${
              tab === item.id
                ? "bg-slate-950 text-gold-soft dark:bg-gold-soft dark:text-slate-950"
                : "opacity-65 hover:opacity-100"
            }`}
          >
            {isBn ? item.bn : item.en}
          </button>
        ))}
      </div>

      {/* Tab: Surahs */}
      {tab === "surahs" && (
        <div className="space-y-3">
          <div className="relative">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 opacity-45" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={isBn ? "সূরার নাম বা নম্বর খুঁজুন..." : "Search Surah name or number..."}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl text-sm celestial-card border border-gold-soft/20 outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {filteredSurahs.map((s) => (
              <button
                key={s.number}
                onClick={() => openSurah(s.number)}
                className="celestial-card rounded-2xl p-3.5 flex items-center justify-between gap-3 text-left hover:border-gold-soft/45 active:scale-[0.99] transition-all"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-8 h-8 rounded-xl bg-gold-soft/15 text-gold-rich dark:text-gold-soft text-xs font-semibold flex items-center justify-center shrink-0">
                    {s.number}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{isBn ? s.nameBn : s.nameEn}</p>
                    <p className="text-[11px] opacity-55">
                      {s.ayahCount} {isBn ? "আয়াত" : "ayahs"} · {s.type}
                    </p>
                  </div>
                </div>
                <span className="arabic-text text-lg opacity-85 shrink-0">{s.nameAr}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Tab: 30 Juz */}
      {tab === "juz" && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {JUZ_LIST.map((j) => {
            const startMeta = getSurahMeta(j.surah);
            return (
              <button
                key={j.number}
                onClick={() => openSurah(j.surah)}
                className="celestial-card rounded-2xl p-3.5 flex items-center justify-between gap-3 text-left hover:border-gold-soft/45 transition-all"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-9 h-9 rounded-xl bg-gold-soft/15 text-gold-rich dark:text-gold-soft text-xs font-semibold flex items-center justify-center shrink-0">
                    {j.number}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{isBn ? j.nameBn : j.nameEn}</p>
                    <p className="text-[11px] opacity-55 truncate">
                      {isBn ? startMeta.nameBn : startMeta.nameEn} {j.surah}:{j.ayah}
                    </p>
                  </div>
                </div>
                <span className="arabic-text text-base opacity-85 shrink-0">{j.nameAr}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Tab: Khatm & Hifz */}
      {tab === "khatm" && (
        <div className="space-y-4">
          <div className="celestial-card p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-xs text-gold-rich dark:text-gold-soft font-medium">
                  {isBn ? "খতম অগ্রগতি" : "Khatm Progress"}
                </p>
                <h3 className="text-lg font-semibold mt-0.5">
                  {isBn ? savedSurahMeta.nameBn : savedSurahMeta.nameEn} · {isBn ? "আয়াত" : "Ayah"}{" "}
                  {progress.current_ayah || 1}
                </h3>
                <p className="text-xs opacity-60">
                  {globalAyah} / {TOTAL_QURAN_AYAHS} ({khatmPct}%) · {isBn ? "সম্পন্ন খতম" : "Khatms"}:{" "}
                  {progress.khatm_count || 0}
                </p>
              </div>
              <button
                onClick={() => openSurah(progress.current_surah || 1)}
                className="px-4 py-2 rounded-xl bg-slate-950 dark:bg-gold-soft text-marfil dark:text-slate-950 text-xs font-medium"
              >
                {isBn ? "পড়ুন" : "Open"}
              </button>
            </div>
            <div className="h-2 rounded-full bg-slate-900/10 dark:bg-white/10 overflow-hidden">
              <div className="h-full bg-gold-soft rounded-full" style={{ width: `${khatmPct}%` }} />
            </div>
          </div>

          <div className="celestial-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">
                {isBn ? "হিফজ তালিকা (সবক / সবকি / মঞ্জিল)" : "Hifz Tracker"}
              </h3>
              <button
                onClick={() => handleAddHifz(progress.current_surah || 1)}
                className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-gold-soft/15 text-gold-rich dark:text-gold-soft text-xs font-medium"
              >
                <Plus size={13} />
                <span>{isBn ? "সূরা যোগ করুন" : "Add Surah"}</span>
              </button>
            </div>
            {(progress.hifz_entries || []).length === 0 ? (
              <p className="text-xs opacity-60">
                {isBn
                  ? "সূরা পড়ার সময় উপরে '+ হিফজ' চাপলে এখানে যোগ হবে।"
                  : "Tap '+ Hifz' inside any Surah reader to track memorization."}
              </p>
            ) : (
              <div className="space-y-2">
                {progress.hifz_entries.map((entry) => {
                  const st = HIFZ_STATES.find((x) => x.key === entry.state) || HIFZ_STATES[0];
                  return (
                    <div
                      key={entry.surah}
                      className="flex items-center justify-between gap-2 p-3 rounded-xl bg-white/40 dark:bg-obsidian-950/30 border border-gold-soft/15"
                    >
                      <button
                        onClick={() => openSurah(entry.surah)}
                        className="text-xs font-medium text-left truncate"
                      >
                        {entry.surah}. {isBn ? entry.nameBn : entry.nameEn}
                      </button>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleCycleHifz(entry.surah)}
                          className="px-2.5 py-1 rounded-lg text-[11px] font-medium bg-gold-soft/15 text-gold-rich dark:text-gold-soft"
                        >
                          {isBn ? st.bn : st.en}
                        </button>
                        <button
                          onClick={() => handleRemoveHifz(entry.surah)}
                          className="p-1 opacity-50 hover:text-rose-500"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab: Saved Ayahs */}
      {tab === "saved" && (
        <div className="space-y-3">
          {savedAyahs.length === 0 ? (
            <div className="celestial-card p-10 text-center text-xs opacity-60">
              {isBn ? "এখনো কোনো আয়াত সংরক্ষিত নেই।" : "No saved ayahs yet."}
            </div>
          ) : (
            savedAyahs.map((item) => (
              <article key={item.id} className="celestial-card rounded-2xl p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-gold-rich dark:text-gold-soft">
                    {item.title}
                  </span>
                  <button
                    onClick={async () => {
                      if (session) await deleteBookmarkItem(item.id);
                      else guestStore.deleteSaved(item.id);
                      setGuestVersion((v) => v + 1);
                      queryClient.invalidateQueries({ queryKey: ["saved-items"] });
                    }}
                    className="p-1.5 opacity-50 hover:text-rose-500"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
                {item.arabic && (
                  <p dir="rtl" className="arabic-text text-lg text-right leading-loose">
                    {item.arabic}
                  </p>
                )}
                <p className="text-xs leading-relaxed opacity-85">{item.translation}</p>
              </article>
            ))
          )}
        </div>
      )}
    </div>
  );
}
