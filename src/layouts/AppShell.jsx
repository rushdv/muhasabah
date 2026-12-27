import { useEffect, useRef, useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  BarChart3,
  BookOpen,
  CheckCircle2,
  Home,
  Lock,
  LogIn,
  LogOut,
  MoonStar,
  ScrollText,
  Settings,
  Sparkles,
} from "lucide-react";
import IslamicLogo from "../components/IslamicLogo";
import PinLockScreen from "../components/PinLockScreen";
import AuthModal from "../components/AuthModal";
import { useLanguage } from "../context/LanguageContext";
import { useNotificationScheduler } from "../hooks/useNotificationScheduler";
import { getLockConfig } from "../lib/appLock";
import { signOut, useSession } from "../lib/authClient";
import { guestStore } from "../lib/guestStore";
import { getHijriDate } from "../lib/islamicCalendar";

const SIDEBAR_ITEMS = [
  { to: "/home", icon: Home, labelKey: "nav.home" },
  { to: "/muhasaba", icon: CheckCircle2, labelKey: "nav.muhasaba" },
  { to: "/quran", icon: BookOpen, labelKey: "nav.quran" },
  { to: "/hadith", icon: ScrollText, labelKey: "nav.hadith" },
  { to: "/azkar", icon: Sparkles, labelKey: "nav.azkar" },
  { to: "/ramadan", icon: MoonStar, labelKey: "nav.ramadan" },
  { to: "/insights", icon: BarChart3, labelKey: "nav.insights" },
  { to: "/settings", icon: Settings, labelKey: "nav.settings" },
];

const MOBILE_NAV_ITEMS = [
  { to: "/home", icon: Home, labelKey: "nav.home" },
  { to: "/muhasaba", icon: CheckCircle2, labelKey: "nav.muhasaba" },
  { to: "/quran", icon: BookOpen, labelKey: "nav.quran" },
  { to: "/hadith", icon: ScrollText, labelKey: "nav.hadith" },
  { to: "/insights", icon: BarChart3, labelKey: "nav.insights" },
];

export default function AppShell() {
  const { language, t } = useLanguage();
  const navigate = useNavigate();
  const { data: session } = useSession();
  const [authOpen, setAuthOpen] = useState(false);

  // App Lock state
  const [lockConfig, setLockConfig] = useState(() => getLockConfig());
  const [locked, setLocked] = useState(() => getLockConfig().enabled);
  const lastActivityRef = useRef(Date.now());

  // Live prefs state so Hijri Day Offset updates immediately
  const [prefs, setPrefs] = useState(() => guestStore.getPrefs());

  useEffect(() => {
    const onPrefsUpdated = (e) => {
      setPrefs(e.detail || guestStore.getPrefs());
    };
    window.addEventListener("muhasabah:prefs-updated", onPrefsUpdated);
    return () => window.removeEventListener("muhasabah:prefs-updated", onPrefsUpdated);
  }, []);

  // Foreground notification scheduler
  useNotificationScheduler(language);

  useEffect(() => {
    const onLockUpdated = (e) => {
      const next = e.detail || getLockConfig();
      setLockConfig(next);
      if (!next.enabled) setLocked(false);
    };
    window.addEventListener("muhasabah:lock-updated", onLockUpdated);
    return () => window.removeEventListener("muhasabah:lock-updated", onLockUpdated);
  }, []);

  useEffect(() => {
    if (!lockConfig.enabled || locked) return;
    const mins = Number(lockConfig.autoLockMinutes);
    if (!mins || mins <= 0) return;

    const bump = () => {
      lastActivityRef.current = Date.now();
    };
    window.addEventListener("pointerdown", bump, { passive: true });
    window.addEventListener("keydown", bump, { passive: true });

    const interval = setInterval(() => {
      if (Date.now() - lastActivityRef.current > mins * 60000) {
        setLocked(true);
      }
    }, 15000);

    return () => {
      window.removeEventListener("pointerdown", bump);
      window.removeEventListener("keydown", bump);
      clearInterval(interval);
    };
  }, [lockConfig.enabled, lockConfig.autoLockMinutes, locked]);

  const hijri = getHijriDate(new Date(), prefs.hijri_offset || 0);

  const handleLogout = async () => {
    await signOut();
    window.location.reload();
  };

  return (
    <div className="min-h-screen bg-transparent transition-colors duration-500">
      {locked && lockConfig.enabled && (
        <PinLockScreen
          language={language}
          onUnlock={() => {
            lastActivityRef.current = Date.now();
            setLocked(false);
          }}
        />
      )}

      {/* Desktop Sidebar */}
      <aside className="fixed left-0 top-0 z-40 hidden md:flex h-screen w-64 flex-col app-sidebar backdrop-blur-3xl">
        <div className="flex h-20 items-center gap-3 px-6 border-b border-gold-soft/10">
          <div className="w-10 h-10 bg-slate-950 dark:bg-obsidian-900 rounded-xl flex items-center justify-center border border-gold-soft/25 shadow-sm shrink-0">
            <IslamicLogo size={22} className="text-gold-soft" />
          </div>
          <div className="min-w-0">
            <h1 className="text-lg font-serif italic tracking-tight text-slate-950 dark:text-gold-soft truncate">
              {t("common.appName")}
            </h1>
            <p className="text-[11px] font-medium text-gold-rich truncate">
              {language === "bn" ? hijri.formattedBn : hijri.formattedEn}
            </p>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {SIDEBAR_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
                    isActive
                      ? "bg-slate-950 text-gold-soft dark:bg-gold-soft dark:text-slate-950 shadow-sm"
                      : "opacity-75 hover:opacity-100 hover:bg-gold-soft/10"
                  }`
                }
              >
                <Icon size={18} className="shrink-0" />
                <span>{t(item.labelKey)}</span>
              </NavLink>
            );
          })}
        </nav>

        {/* Footer Controls (Theme & Language live inside Settings) */}
        <div className="p-4 border-t border-gold-soft/10 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            {lockConfig.enabled ? (
              <button
                onClick={() => setLocked(true)}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white/60 dark:bg-obsidian-900/70 border border-gold-soft/20 text-slate-800 dark:text-gold-soft hover:bg-gold-soft/10 transition-colors text-xs"
                title={language === "bn" ? "অ্যাপ লক করুন" : "Lock App"}
                aria-label="Lock App"
              >
                <Lock size={14} />
                <span>{language === "bn" ? "লক" : "Lock"}</span>
              </button>
            ) : (
              <span />
            )}
            <div className="text-[11px] opacity-50 font-medium">
              {language === "bn" ? "বাংলা" : "English"}
            </div>
          </div>

          {session ? (
            <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-gold-soft/10 border border-gold-soft/20">
              <div className="min-w-0">
                <p className="text-xs font-medium truncate">
                  {session.user?.name || session.user?.email}
                </p>
                <p className="text-[10px] opacity-60 truncate">
                  {language === "bn" ? "সিংক চালু" : "Synced"}
                </p>
              </div>
              <button
                onClick={handleLogout}
                title={t("common.signOut")}
                className="p-2 rounded-lg opacity-75 hover:opacity-100 hover:bg-white/40 dark:hover:bg-obsidian-900 transition-colors shrink-0"
              >
                <LogOut size={15} />
              </button>
            </div>
          ) : (
            <button
              onClick={() => setAuthOpen(true)}
              className="w-full h-10 flex items-center justify-center gap-2 rounded-xl bg-slate-950 dark:bg-gold-soft text-marfil dark:text-slate-950 text-xs font-medium tracking-wide shadow-sm hover:opacity-90 transition-opacity"
            >
              <LogIn size={14} />
              <span>{t("nav.signIn")}</span>
            </button>
          )}
        </div>
      </aside>

      {/* Clean Mobile Top Bar (NO theme toggle — safe area handled cleanly) */}
      <header className="md:hidden sticky top-0 z-40 app-sidebar backdrop-blur-2xl border-b border-gold-soft/10 px-4 py-3 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate("/home")}
          className="flex items-center gap-2.5 min-w-0 text-left"
        >
          <div className="w-9 h-9 bg-slate-950 dark:bg-obsidian-900 rounded-xl flex items-center justify-center border border-gold-soft/25 shrink-0">
            <IslamicLogo size={18} className="text-gold-soft" />
          </div>
          <div className="min-w-0">
            <h1 className="text-[15px] font-serif italic text-slate-950 dark:text-gold-soft leading-tight">
              {t("common.appName")}
            </h1>
            <p className="text-[11px] font-medium text-gold-rich truncate mt-0.5">
              {language === "bn" ? hijri.formattedBn : hijri.formattedEn}
            </p>
          </div>
        </button>

        <div className="flex items-center gap-2 shrink-0">
          {lockConfig.enabled && (
            <button
              onClick={() => setLocked(true)}
              className="w-9 h-9 flex items-center justify-center rounded-xl bg-white/50 dark:bg-obsidian-900/70 border border-gold-soft/20"
              aria-label="Lock App"
            >
              <Lock size={16} />
            </button>
          )}
          <button
            onClick={() => navigate("/settings")}
            className="w-9 h-9 flex items-center justify-center rounded-xl bg-white/50 dark:bg-obsidian-900/70 border border-gold-soft/20"
            aria-label="Settings"
          >
            <Settings size={17} />
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="md:ml-64 pb-24 md:pb-12 min-h-screen">
        <div className="max-w-5xl mx-auto px-3.5 sm:px-6 md:px-8 py-4 md:py-8">
          <Outlet
            context={{
              openAuthModal: () => setAuthOpen(true),
              lockNow: () => {
                if (getLockConfig().enabled) setLocked(true);
              },
            }}
          />
        </div>
      </main>

      {/* Mobile Native 5-Tab Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 px-2.5 pb-safe">
        <div className="mx-auto max-w-md mb-2 rounded-2xl app-mobile-nav backdrop-blur-2xl shadow-lg">
          <div className="grid grid-cols-5 gap-1 p-1.5">
            {MOBILE_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `flex flex-col items-center justify-center gap-0.5 min-h-[48px] py-1.5 px-1 rounded-xl text-[10px] font-medium transition-all ${
                      isActive
                        ? "bg-slate-950 text-gold-soft dark:bg-gold-soft dark:text-slate-950 shadow-sm"
                        : "opacity-65 hover:opacity-100"
                    }`
                  }
                >
                  <Icon size={19} />
                  <span className="truncate max-w-full leading-tight">{t(item.labelKey)}</span>
                </NavLink>
              );
            })}
          </div>
        </div>
      </nav>

      <AuthModal
        isOpen={authOpen}
        onClose={() => setAuthOpen(false)}
        message={
          language === "bn"
            ? "আপনার আমল, কুরআন অগ্রগতি ও রিপোর্ট ক্লাউডে সিংক করতে সাইন ইন করুন।"
            : "Sign in to sync your deeds, Quran progress, and insights."
        }
      />
    </div>
  );
}
