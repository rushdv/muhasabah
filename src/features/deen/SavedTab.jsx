import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bookmark, Copy, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { deleteBookmarkItem, fetchSavedItems } from "../../api/appApi";
import { useLanguage } from "../../context/LanguageContext";
import { useSession } from "../../lib/authClient";
import { guestStore } from "../../lib/guestStore";

export default function SavedTab() {
  const { language } = useLanguage();
  const isBn = language === "bn";
  const { data: session } = useSession();
  const queryClient = useQueryClient();
  const [guestVersion, setGuestVersion] = useState(0);

  const { data: serverItems } = useQuery({
    queryKey: ["saved-items", session?.user?.id],
    queryFn: fetchSavedItems,
    enabled: Boolean(session),
  });

  const items = session ? serverItems || [] : guestStore.getSaved();
  void guestVersion;

  const deleteMutation = useMutation({
    mutationFn: async (id) => {
      if (session) return deleteBookmarkItem(id);
      return guestStore.deleteSaved(id);
    },
    onSuccess: () => {
      if (session) queryClient.invalidateQueries({ queryKey: ["saved-items", session.user.id] });
      else setGuestVersion((v) => v + 1);
      toast.success(isBn ? "মুছে ফেলা হয়েছে" : "Removed from saved");
    },
  });

  const copyText = async (item) => {
    const text = [item.title, item.arabic, item.translation].filter(Boolean).join("\n\n");
    try {
      await navigator.clipboard.writeText(text);
      toast.success(isBn ? "কপি হয়েছে" : "Copied to clipboard");
    } catch {
      toast.error(isBn ? "কপি করা যায়নি" : "Failed to copy");
    }
  };

  if (!items.length) {
    return (
      <div className="celestial-card rounded-[1.75rem] p-10 text-center space-y-2">
        <Bookmark size={32} className="mx-auto text-gold-soft/50" />
        <p className="text-sm font-serif italic text-slate-500">
          {isBn
            ? "এখনো কোনো আয়াত বা হাদিস সংরক্ষণ করা হয়নি।"
            : "No saved ayahs or hadiths yet. Tap bookmark while reading!"}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {items.map((item) => (
        <article key={item.id} className="celestial-card rounded-2xl p-4 md:p-5 space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded-full bg-gold-soft/15 text-[10px] font-bold uppercase text-gold-rich dark:text-gold-soft">
                {item.item_type}
              </span>
              <h4 className="text-sm font-bold text-slate-900 dark:text-marfil">{item.title}</h4>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                onClick={() => copyText(item)}
                className="p-1.5 rounded-lg border border-gold-soft/15 hover:bg-gold-soft/10"
              >
                <Copy size={13} />
              </button>
              <button
                onClick={() => deleteMutation.mutate(item.id)}
                className="p-1.5 rounded-lg border border-gold-soft/15 hover:bg-rose-500/10 text-rose-500"
              >
                <Trash2 size={13} />
              </button>
            </div>
          </div>
          {item.arabic && (
            <p dir="rtl" className="arabic-text text-lg text-right leading-loose text-slate-900 dark:text-gold-glow">
              {item.arabic}
            </p>
          )}
          {item.translation && (
            <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
              {item.translation}
            </p>
          )}
        </article>
      ))}
    </div>
  );
}
