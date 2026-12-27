import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  BookMarked,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Copy,
  Loader2,
  ScrollText,
  Search,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { deleteBookmarkItem, fetchSavedItems, saveBookmarkItem } from "../../api/appApi";
import { HADITH_BOOKS, fetchBookSections, fetchSectionHadiths } from "../../api/hadithBooksApi";
import { useLanguage } from "../../context/LanguageContext";
import { useSession } from "../../lib/authClient";
import { guestStore } from "../../lib/guestStore";
import HadithTab from "../deen/HadithTab";

export default function HadithPage() {
  const { language } = useLanguage();
  const isBn = language === "bn";
  const { data: session } = useSession();
  const queryClient = useQueryClient();

  const [tab, setTab] = useState("books"); // books | topics | saved
  const [selectedBook, setSelectedBook] = useState(null); // book object
  const [selectedSection, setSelectedSection] = useState(null); // section number
  const [chapterSearch, setChapterSearch] = useState("");
  const [guestVersion, setGuestVersion] = useState(0);

  // Chapters for selected book
  const { data: sections = [], isLoading: sectionsLoading } = useQuery({
    queryKey: ["hadith-book-sections", selectedBook?.key],
    queryFn: () => fetchBookSections(selectedBook.key),
    enabled: Boolean(selectedBook),
    staleTime: 1000 * 60 * 60 * 24,
  });

  // Hadiths for selected chapter
  const { data: chapterData, isLoading: hadithsLoading, error: hadithsError } = useQuery({
    queryKey: ["hadith-section", selectedBook?.key, selectedSection, language],
    queryFn: () => fetchSectionHadiths(selectedBook.key, selectedSection, language),
    enabled: Boolean(selectedBook && selectedSection),
    staleTime: 1000 * 60 * 60 * 24,
  });

  // Saved hadiths
  const { data: serverSaved } = useQuery({
    queryKey: ["saved-items", session?.user?.id],
    queryFn: fetchSavedItems,
    enabled: Boolean(session),
  });
  const savedHadiths = useMemo(() => {
    const all = session ? serverSaved || [] : guestStore.getSaved();
    return all.filter((i) => i.item_type === "hadith");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session, serverSaved, guestVersion]);

  const filteredSections = useMemo(() => {
    const q = chapterSearch.trim().toLowerCase();
    if (!q) return sections;
    return sections.filter((s) => s.title.toLowerCase().includes(q) || String(s.number) === q);
  }, [sections, chapterSearch]);

  const handleSaveHadith = async (h, bookName) => {
    const item = {
      item_type: "hadith",
      item_key: `book:${selectedBook.key}:${h.hadithnumber}`,
      title: `${bookName} #${h.hadithnumber}`,
      arabic: h.arabic,
      translation: h.text,
      meta: { book: selectedBook.key, section: selectedSection },
    };
    try {
      if (session) await saveBookmarkItem(item);
      else guestStore.addSaved(item);
      setGuestVersion((v) => v + 1);
      queryClient.invalidateQueries({ queryKey: ["saved-items"] });
      toast.success(isBn ? "হাদিস সংরক্ষিত হয়েছে" : "Hadith saved");
    } catch {
      guestStore.addSaved(item);
      setGuestVersion((v) => v + 1);
      toast.success(isBn ? "ডিভাইসে সংরক্ষিত হয়েছে" : "Saved locally");
    }
  };

  const handleCopy = async (h, bookName) => {
    const text = `${bookName} #${h.hadithnumber}\n\n${h.arabic ? h.arabic + "\n\n" : ""}${h.text}`;
    try {
      await navigator.clipboard.writeText(text);
      toast.success(isBn ? "কপি হয়েছে" : "Copied");
    } catch {
      toast.error(isBn ? "কপি করা যায়নি" : "Failed to copy");
    }
  };

  const currentIdx = sections.findIndex((s) => s.number === selectedSection);

  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-semibold text-slate-950 dark:text-gold-soft">
          {isBn ? "আল-হাদিস" : "Al-Hadith"}
        </h1>
        <p className="text-xs opacity-60">
          {isBn
            ? "সিহাহ সিত্তাহ গ্রন্থ, অধ্যায় ও ব্যাখ্যাসহ বিষয়ভিত্তিক হাদিস"
            : "6 Authentic Books (Kutub al-Sittah), chapters & explained topics"}
        </p>
      </header>

      {/* 3 Tabs */}
      <div className="grid grid-cols-3 gap-1 p-1 rounded-2xl celestial-card">
        {[
          { id: "books", en: "Hadith Books", bn: "হাদিস গ্রন্থ" },
          { id: "topics", en: "Topics & Notes", bn: "বিষয় ও ব্যাখ্যা" },
          { id: "saved", en: "Saved", bn: "সংরক্ষিত" },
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

      {/* TAB 1: Kutub al-Sittah Books -> Chapters -> Reader */}
      {tab === "books" && (
        <>
          {/* Level 3: Chapter Hadith Reader */}
          {selectedBook && selectedSection ? (
            <div className="space-y-3">
              <div
                className="rounded-2xl border p-3 backdrop-blur-xl flex items-center justify-between gap-2"
                style={{ backgroundColor: "var(--app-card-bg)", borderColor: "var(--app-card-border)" }}
              >
                <button
                  onClick={() => setSelectedSection(null)}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-gold-soft/20 text-xs font-medium hover:bg-gold-soft/10"
                >
                  <ArrowLeft size={14} />
                  <span>{isBn ? "অধ্যায়" : "Chapters"}</span>
                </button>
                <div className="text-center min-w-0">
                  <h2 className="text-xs sm:text-sm font-semibold truncate">
                    {isBn ? selectedBook.nameBn : selectedBook.nameEn}
                  </h2>
                  <p className="text-[10px] opacity-60 truncate">
                    {chapterData?.sectionName || `${isBn ? "অধ্যায়" : "Chapter"} ${selectedSection}`}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    disabled={currentIdx <= 0}
                    onClick={() => setSelectedSection(sections[currentIdx - 1]?.number)}
                    className="w-8 h-8 rounded-lg border border-gold-soft/20 flex items-center justify-center disabled:opacity-35"
                  >
                    <ChevronLeft size={15} />
                  </button>
                  <button
                    disabled={currentIdx < 0 || currentIdx >= sections.length - 1}
                    onClick={() => setSelectedSection(sections[currentIdx + 1]?.number)}
                    className="w-8 h-8 rounded-lg border border-gold-soft/20 flex items-center justify-center disabled:opacity-35"
                  >
                    <ChevronRight size={15} />
                  </button>
                </div>
              </div>

              {hadithsLoading ? (
                <div className="flex items-center justify-center py-20 gap-2 text-xs opacity-65">
                  <Loader2 size={20} className="animate-spin text-gold-soft" />
                  <span>{isBn ? "হাদিস লোড হচ্ছে..." : "Loading hadiths..."}</span>
                </div>
              ) : hadithsError ? (
                <div className="celestial-card p-6 text-center text-sm text-rose-500">
                  {isBn ? "হাদিস লোড করা যায়নি। পুনরায় চেষ্টা করুন।" : "Failed to load hadiths."}
                </div>
              ) : (
                <div className="space-y-3">
                  {(chapterData?.hadiths || []).map((h) => (
                    <article key={h.hadithnumber} className="celestial-card rounded-2xl p-4 sm:p-5 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="px-2.5 py-0.5 rounded-full bg-gold-soft/15 text-gold-rich dark:text-gold-soft text-[11px] font-medium">
                          {isBn ? selectedBook.nameBn : selectedBook.nameEn} #{h.hadithnumber}
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => handleCopy(h, isBn ? selectedBook.nameBn : selectedBook.nameEn)}
                            className="p-1.5 rounded-lg border border-gold-soft/20 hover:bg-gold-soft/10"
                            aria-label="Copy hadith"
                          >
                            <Copy size={13} />
                          </button>
                          <button
                            onClick={() => handleSaveHadith(h, isBn ? selectedBook.nameBn : selectedBook.nameEn)}
                            className="p-1.5 rounded-lg border border-gold-soft/20 hover:bg-gold-soft/10"
                            aria-label="Save hadith"
                          >
                            <Bookmark size={13} />
                          </button>
                        </div>
                      </div>
                      {h.arabic && (
                        <p dir="rtl" className="arabic-text text-lg leading-[2.1] text-right opacity-95">
                          {h.arabic}
                        </p>
                      )}
                      <p className="text-sm leading-relaxed opacity-90 whitespace-pre-line">{h.text}</p>
                    </article>
                  ))}
                  <p className="text-center text-[10px] opacity-45 pt-2">
                    Source: fawazahmed0/hadith-api (Public Domain CDN)
                  </p>
                </div>
              )}
            </div>
          ) : selectedBook ? (
            /* Level 2: Chapters of Selected Book */
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <button
                  onClick={() => {
                    setSelectedBook(null);
                    setChapterSearch("");
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-gold-soft/20 text-xs font-medium hover:bg-gold-soft/10"
                >
                  <ArrowLeft size={14} />
                  <span>{isBn ? "সকল গ্রন্থ" : "All Books"}</span>
                </button>
                <div className="text-right min-w-0">
                  <h2 className="text-sm font-semibold truncate">
                    {isBn ? selectedBook.nameBn : selectedBook.nameEn}
                  </h2>
                  <p className="text-[11px] opacity-60">{sections.length} {isBn ? "অধ্যায়" : "chapters"}</p>
                </div>
              </div>

              <div className="relative">
                <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 opacity-45" />
                <input
                  type="text"
                  value={chapterSearch}
                  onChange={(e) => setChapterSearch(e.target.value)}
                  placeholder={isBn ? "অধ্যায় খুঁজুন..." : "Search chapter..."}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl text-sm celestial-card border border-gold-soft/20 outline-none"
                />
              </div>

              {sectionsLoading ? (
                <div className="flex justify-center py-12">
                  <Loader2 size={20} className="animate-spin text-gold-soft" />
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {filteredSections.map((sec) => (
                    <button
                      key={sec.number}
                      onClick={() => {
                        setSelectedSection(sec.number);
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                      className="celestial-card rounded-2xl p-3.5 flex items-center gap-3 text-left hover:border-gold-soft/45 transition-all"
                    >
                      <span className="w-8 h-8 rounded-xl bg-gold-soft/15 text-gold-rich dark:text-gold-soft text-xs font-semibold flex items-center justify-center shrink-0">
                        {sec.number}
                      </span>
                      <span className="text-sm font-medium line-clamp-2 flex-1">{sec.title}</span>
                      <ChevronRight size={15} className="opacity-40 shrink-0" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            /* Level 1: 6 Kutub al-Sittah Books Grid */
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {HADITH_BOOKS.map((book) => (
                <button
                  key={book.key}
                  onClick={() => setSelectedBook(book)}
                  className="celestial-card rounded-2xl p-4 sm:p-5 text-left space-y-3 hover:border-gold-soft/45 active:scale-[0.99] transition-all"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="w-10 h-10 rounded-xl bg-gold-soft/15 text-gold-rich dark:text-gold-soft flex items-center justify-center shrink-0">
                      <BookMarked size={19} />
                    </div>
                    <span className="arabic-text text-lg opacity-80">{book.nameAr}</span>
                  </div>
                  <div>
                    <h3 className="text-base font-semibold">{isBn ? book.nameBn : book.nameEn}</h3>
                    <p className="text-xs opacity-60 mt-0.5 line-clamp-1">
                      {isBn ? book.authorBn : book.authorEn}
                    </p>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-gold-soft/10 text-[11px] opacity-70">
                    <span>{book.chaptersCount} {isBn ? "অধ্যায়" : "chapters"}</span>
                    <span className="inline-flex items-center gap-1 text-gold-rich dark:text-gold-soft font-medium">
                      <ScrollText size={12} />
                      ~{book.approxHadiths.toLocaleString()} {isBn ? "হাদিস" : "hadiths"}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </>
      )}

      {/* TAB 2: HadeethEnc Topics & Scholarly Explanations */}
      {tab === "topics" && <HadithTab />}

      {/* TAB 3: Saved Hadiths */}
      {tab === "saved" && (
        <div className="space-y-3">
          {savedHadiths.length === 0 ? (
            <div className="celestial-card p-10 text-center text-xs opacity-60">
              {isBn ? "এখনো কোনো হাদিস সংরক্ষিত নেই।" : "No saved hadiths yet."}
            </div>
          ) : (
            savedHadiths.map((item) => (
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
