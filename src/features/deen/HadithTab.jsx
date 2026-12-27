import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Bookmark, ChevronLeft, ChevronRight, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import {
  fetchHadithCategories,
  fetchHadithDetail,
  fetchHadithList,
  saveBookmarkItem,
} from "../../api/appApi";
import { useLanguage } from "../../context/LanguageContext";
import { useSession } from "../../lib/authClient";
import { guestStore } from "../../lib/guestStore";

export default function HadithTab() {
  const { language } = useLanguage();
  const isBn = language === "bn";
  const { data: session } = useSession();
  const queryClient = useQueryClient();

  const [categoryId, setCategoryId] = useState("1");
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState(null);

  const { data: categoriesData, isLoading: catLoading } = useQuery({
    queryKey: ["hadith-categories", language],
    queryFn: () => fetchHadithCategories(language),
    staleTime: 1000 * 60 * 60 * 24,
  });

  const { data: listData, isLoading: listLoading } = useQuery({
    queryKey: ["hadith-list", categoryId, language, page],
    queryFn: () => fetchHadithList(categoryId, language, page, 12),
    staleTime: 1000 * 60 * 60 * 6,
  });

  const { data: detailData, isLoading: detailLoading } = useQuery({
    queryKey: ["hadith-detail", selectedId, language],
    queryFn: () => fetchHadithDetail(selectedId, language),
    enabled: Boolean(selectedId),
  });

  const categories = categoriesData?.categories || [];
  const items = listData?.items || [];
  const lastPage = Number(listData?.meta?.last_page) || 1;

  const handleBookmark = async (h) => {
    const item = {
      item_type: "hadith",
      item_key: `hadeethenc:${h.id}`,
      title: h.title,
      arabic: h.hadeeth_ar,
      translation: h.hadeeth,
      meta: { attribution: h.attribution, grade: h.grade },
    };
    try {
      if (session) await saveBookmarkItem(item);
      else guestStore.addSaved(item);
      toast.success(isBn ? "হাদিস সংরক্ষিত হয়েছে" : "Hadith bookmarked");
      queryClient.invalidateQueries({ queryKey: ["saved-items"] });
    } catch {
      toast.error(isBn ? "সংরক্ষণ করা যায়নি" : "Failed to save");
    }
  };

  return (
    <div className="space-y-4">
      {/* Category Pills */}
      <div className="celestial-card rounded-[1.5rem] p-4 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-bold uppercase tracking-widest text-gold-rich dark:text-gold-soft">
            {isBn ? "বিষয়ভিত্তিক হাদিস" : "Hadith Categories"}
          </h3>
          <span className="text-[10px] text-slate-400">
            <a href="https://hadeethenc.com" target="_blank" rel="noreferrer" className="underline">
              HadeethEnc.com
            </a>{" "}
            / IslamHouse.com
          </span>
        </div>

        {catLoading ? (
          <div className="h-10 rounded-xl bg-slate-900/5 dark:bg-white/5 animate-pulse" />
        ) : (
          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => {
                  setCategoryId(cat.id);
                  setPage(1);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                  categoryId === cat.id
                    ? "bg-slate-950 text-gold-soft border-gold-soft dark:bg-gold-soft dark:text-slate-950"
                    : "bg-white/60 dark:bg-obsidian-950/35 border-gold-soft/15 text-slate-700 dark:text-slate-300 hover:border-gold-soft/40"
                }`}
              >
                {cat.title} <span className="opacity-60">({cat.count})</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Hadith List */}
      {listLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 size={22} className="animate-spin text-gold-soft" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {items.map((item) => (
            <button
              key={item.id}
              onClick={() => setSelectedId(item.id)}
              className="celestial-card rounded-2xl p-4 text-left hover:border-gold-soft/50 transition-all space-y-2"
            >
              <span className="text-[10px] font-bold text-gold-rich dark:text-gold-soft">
                #{item.id}
              </span>
              <p className="text-sm font-medium leading-relaxed text-slate-900 dark:text-slate-100 line-clamp-3">
                {item.title}
              </p>
            </button>
          ))}
        </div>
      )}

      {/* Pagination */}
      {lastPage > 1 && (
        <div className="flex items-center justify-center gap-3 pt-2">
          <button
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="w-9 h-9 rounded-xl border border-gold-soft/20 flex items-center justify-center disabled:opacity-40"
          >
            <ChevronLeft size={16} />
          </button>
          <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
            {page} / {lastPage}
          </span>
          <button
            disabled={page >= lastPage}
            onClick={() => setPage((p) => Math.min(lastPage, p + 1))}
            className="w-9 h-9 rounded-xl border border-gold-soft/20 flex items-center justify-center disabled:opacity-40"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      )}

      {/* Detail Reader Modal */}
      {selectedId && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/60 backdrop-blur-sm">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto celestial-card rounded-t-[2rem] sm:rounded-[2rem] p-5 md:p-7 bg-marfil dark:bg-obsidian-900 border border-gold-soft/30 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <h3 className="text-lg font-semibold text-slate-950 dark:text-gold-soft">
                {isBn ? "হাদিস পাঠ ও ব্যাখ্যা" : "Hadith & Explanation"}
              </h3>
              <div className="flex items-center gap-1.5">
                {detailData && (
                  <button
                    onClick={() => handleBookmark(detailData)}
                    className="p-2 rounded-xl border border-gold-soft/25 hover:bg-gold-soft/10 text-gold-rich dark:text-gold-soft"
                  >
                    <Bookmark size={15} />
                  </button>
                )}
                <button
                  onClick={() => setSelectedId(null)}
                  className="p-2 rounded-xl hover:bg-gold-soft/10"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {detailLoading ? (
              <div className="flex justify-center py-12">
                <Loader2 size={22} className="animate-spin text-gold-soft" />
              </div>
            ) : detailData ? (
              <div className="space-y-4">
                {detailData.hadeeth_ar && (
                  <p
                    dir="rtl"
                    className="arabic-text text-lg md:text-xl leading-loose text-right text-slate-950 dark:text-gold-glow bg-white/50 dark:bg-obsidian-950/40 p-4 rounded-2xl border border-gold-soft/15"
                  >
                    {detailData.hadeeth_ar}
                  </p>
                )}
                <p className="text-sm leading-relaxed text-slate-800 dark:text-slate-100">
                  {detailData.hadeeth}
                </p>

                <div className="flex flex-wrap gap-2 text-xs">
                  {detailData.attribution && (
                    <span className="px-3 py-1 rounded-full bg-gold-soft/15 text-gold-rich dark:text-gold-soft font-bold">
                      {detailData.attribution}
                    </span>
                  )}
                  {detailData.grade && (
                    <span className="px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-bold">
                      {detailData.grade}
                    </span>
                  )}
                </div>

                {detailData.explanation && (
                  <div className="p-4 rounded-2xl bg-white/60 dark:bg-obsidian-950/40 border border-gold-soft/15 space-y-1.5">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-gold-rich dark:text-gold-soft">
                      {isBn ? "ব্যাখ্যা" : "Explanation"}
                    </h4>
                    <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300 whitespace-pre-line">
                      {detailData.explanation}
                    </p>
                  </div>
                )}

                {detailData.hints?.length > 0 && (
                  <div className="p-4 rounded-2xl bg-gold-soft/10 border border-gold-soft/20 space-y-1.5">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-gold-rich dark:text-gold-soft">
                      {isBn ? "শিক্ষণীয় বিষয়" : "Key Takeaways"}
                    </h4>
                    <ul className="list-disc pl-4 space-y-1 text-xs text-slate-700 dark:text-slate-200">
                      {detailData.hints.map((hint, idx) => (
                        <li key={idx}>{hint}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <p className="text-[10px] text-slate-400 pt-2 border-t border-gold-soft/10">
                  Source: HadeethEnc.com / IslamHouse.com
                </p>
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
