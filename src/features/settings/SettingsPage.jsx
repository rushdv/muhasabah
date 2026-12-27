import { useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useOutletContext } from "react-router-dom";
import {
  Bell,
  Check,
  Compass,
  Download,
  ExternalLink,
  EyeOff,
  HeartHandshake,
  Lock,
  LogIn,
  LogOut,
  Palette,
  Plus,
  Shield,
  SlidersHorizontal,
  Trash2,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import {
  createDeed,
  deleteDeed,
  fetchDeeds,
  fetchPreferences,
  savePreferences,
  updateDeed,
} from "../../api/appApi";
import { useLanguage } from "../../context/LanguageContext";
import { useTheme } from "../../context/ThemeContext";
import {
  disablePinLock,
  enablePinLock,
  getLockConfig,
  setAutoLockMinutes,
} from "../../lib/appLock";
import {
  ARABIC_FONT_OPTIONS,
  FONT_OPTIONS,
  TEXT_SIZE_OPTIONS,
  THEME_OPTIONS,
} from "../../lib/appearanceConfig";
import { signOut, useSession } from "../../lib/authClient";
import { guestStore } from "../../lib/guestStore";
import {
  getNotificationPermission,
  getNotificationSettings,
  isNotificationSupported,
  requestNotificationPermission,
  saveNotificationSettings,
  sendAppNotification,
} from "../../lib/notifications";
import {
  PRAYER_METHODS,
  PRESET_CITIES,
  computePrayerTimes,
  getCityMeta,
} from "../../lib/prayerTimes";

const SETTINGS_TABS = [
  { id: "appearance", icon: Palette, en: "Appearance", bn: "চেহারা ও ভাষা" },
  { id: "notifications", icon: Bell, en: "Notifications", bn: "নোটিফিকেশন" },
  { id: "protection", icon: Shield, en: "Protection", bn: "নিরাপত্তা ও ডেটা" },
  { id: "worship", icon: SlidersHorizontal, en: "Worship", bn: "ইবাদত ও আমল" },
];

function Switch({ checked, onChange, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors ${
        checked
          ? "bg-slate-950 border-gold-soft dark:bg-gold-soft dark:border-gold-soft"
          : "bg-slate-900/10 dark:bg-white/10 border-gold-soft/20"
      }`}
    >
      <span
        className={`inline-block h-4 w-4 rounded-full bg-white dark:bg-slate-950 shadow-sm transition-transform ${
          checked ? "translate-x-6" : "translate-x-1"
        }`}
      />
    </button>
  );
}

export default function SettingsPage() {
  const { language, setLanguage, t } = useLanguage();
  const isBn = language === "bn";
  const {
    theme,
    setTheme,
    fontFamily,
    setFontFamily,
    arabicFont,
    setArabicFont,
    textSize,
    setTextSize,
    boldText,
    setBoldText,
    privacyBlur,
    setPrivacyBlur,
  } = useTheme();
  const { data: session } = useSession();
  const { openAuthModal, lockNow } = useOutletContext() || {};
  const queryClient = useQueryClient();

  const [tab, setTab] = useState("appearance");
  const [guestVersion, setGuestVersion] = useState(0);

  // Notifications state
  const [notif, setNotif] = useState(() => getNotificationSettings());
  const [notifPerm, setNotifPerm] = useState(() => getNotificationPermission());

  // App lock state
  const [lockCfg, setLockCfg] = useState(() => getLockConfig());
  const [pinInput, setPinInput] = useState("");
  const [pinConfirm, setPinConfirm] = useState("");
  const [showPinForm, setShowPinForm] = useState(false);
  const fileInputRef = useRef(null);

  // Custom deed state
  const [newTitle, setNewTitle] = useState("");
  const [newCategory, setNewCategory] = useState("custom");
  const [newUnit, setNewUnit] = useState("tick");
  const [newTarget, setNewTarget] = useState(1);

  const { data: serverPrefs } = useQuery({
    queryKey: ["preferences", session?.user?.id],
    queryFn: fetchPreferences,
    enabled: Boolean(session),
  });
  const prefs = useMemo(() => {
    if (session) return serverPrefs || guestStore.getPrefs();
    return guestStore.getPrefs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session, serverPrefs, guestVersion]);

  const { data: serverDeeds } = useQuery({
    queryKey: ["deeds", session?.user?.id],
    queryFn: fetchDeeds,
    enabled: Boolean(session),
  });
  const deeds = useMemo(() => {
    if (session) return serverDeeds || [];
    return guestStore.getDeeds();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session, serverDeeds, guestVersion]);

  const cityMeta = getCityMeta(prefs.city_key);
  const prayerInfo = useMemo(
    () =>
      computePrayerTimes({
        lat: prefs.lat ?? cityMeta.lat,
        lon: prefs.lon ?? cityMeta.lon,
        method: prefs.prayer_method || "karachi",
        hanafiAsr: prefs.hanafi_asr ?? true,
      }),
    [prefs.lat, prefs.lon, prefs.prayer_method, prefs.hanafi_asr, cityMeta.lat, cityMeta.lon]
  );

  const prefsMutation = useMutation({
    mutationFn: async (patch) => {
      const next = { ...prefs, ...patch };
      guestStore.savePrefs(next);
      if (session) return savePreferences(next);
      return next;
    },
    onSuccess: (saved) => {
      if (session) {
        queryClient.setQueryData(["preferences", session.user.id], saved);
        queryClient.invalidateQueries({ queryKey: ["preferences", session.user.id] });
      } else {
        setGuestVersion((v) => v + 1);
      }
      toast.success(isBn ? "সেটিংস সংরক্ষিত হয়েছে" : "Settings saved");
    },
    onError: () => {
      setGuestVersion((v) => v + 1);
      toast.info(
        isBn
          ? "ডিভাইসে সংরক্ষিত হয়েছে (সার্ভার সিংক হয়নি)"
          : "Saved locally (server sync unavailable)"
      );
    },
  });

  const toggleDeedMutation = useMutation({
    mutationFn: async ({ id, is_active }) => {
      if (session) return updateDeed(id, { is_active });
      return guestStore.updateDeed(id, { is_active });
    },
    onSuccess: () => {
      if (session) {
        queryClient.invalidateQueries({ queryKey: ["deeds", session.user.id] });
        queryClient.invalidateQueries({ queryKey: ["day-ledger"] });
      } else {
        setGuestVersion((v) => v + 1);
      }
    },
    onError: () => {
      toast.error(isBn ? "আমল আপডেট করা যায়নি" : "Could not update deed on server");
    },
  });

  const addDeedMutation = useMutation({
    mutationFn: async (payload) => {
      if (session) return createDeed(payload);
      return guestStore.createDeed(payload);
    },
    onSuccess: () => {
      if (session) {
        queryClient.invalidateQueries({ queryKey: ["deeds", session.user.id] });
        queryClient.invalidateQueries({ queryKey: ["day-ledger"] });
      } else {
        setGuestVersion((v) => v + 1);
      }
      setNewTitle("");
      setNewTarget(1);
      toast.success(isBn ? "নতুন আমল যোগ হয়েছে" : "Deed added");
    },
    onError: () => {
      toast.error(isBn ? "আমল যোগ করা যায়নি" : "Could not add deed on server");
    },
  });

  const deleteDeedMutation = useMutation({
    mutationFn: async (id) => {
      if (session) return deleteDeed(id);
      return guestStore.deleteDeed(id);
    },
    onSuccess: () => {
      if (session) {
        queryClient.invalidateQueries({ queryKey: ["deeds", session.user.id] });
        queryClient.invalidateQueries({ queryKey: ["day-ledger"] });
      } else {
        setGuestVersion((v) => v + 1);
      }
      toast.success(isBn ? "আমল মুছে ফেলা হয়েছে" : "Deed deleted");
    },
    onError: () => {
      toast.error(isBn ? "আমল মুছে ফেলা যায়নি" : "Could not delete deed on server");
    },
  });

  // Notifications handlers
  const updateNotif = (patch) => {
    const next = saveNotificationSettings({ ...notif, ...patch });
    setNotif(next);
  };

  const handleToggleMasterNotif = async (enable) => {
    if (enable && isNotificationSupported() && Notification.permission === "default") {
      const result = await requestNotificationPermission();
      setNotifPerm(result);
    }
    updateNotif({ enabled: enable });
    if (enable) {
      toast.success(isBn ? "নোটিফিকেশন চালু হয়েছে" : "Notifications enabled");
    }
  };

  const handleTestNotification = async () => {
    let currentPerm = getNotificationPermission();
    if (isNotificationSupported() && currentPerm === "default") {
      currentPerm = await requestNotificationPermission();
      setNotifPerm(currentPerm);
    }
    const body =
      currentPerm === "denied"
        ? isBn
          ? "ইন-অ্যাপ অ্যালার্ট চলছে (ব্রাউজার নোটিফিকেশন ব্লক করা আছে)।"
          : "In-app alert works (browser notifications are blocked in site settings)."
        : isBn
          ? "আপনার নোটিফিকেশন সিস্টেম সঠিকভাবে কাজ করছে।"
          : "Your notifications are working nicely.";
    sendAppNotification({
      title: isBn ? "মুহাসাবাহ টেস্ট নোটিফিকেশন" : "Muhasabah Test Reminder",
      body,
      tag: "muhasabah-test",
    });
  };

  // App Lock handlers
  const handleSavePin = async (e) => {
    e.preventDefault();
    if (!/^\d{4}$/.test(pinInput)) {
      toast.error(isBn ? "ঠিক ৪ সংখ্যার PIN দিন" : "Please enter exactly 4 digits");
      return;
    }
    if (pinInput !== pinConfirm) {
      toast.error(isBn ? "PIN দুটো মিলেনি" : "PINs do not match");
      return;
    }
    try {
      const next = await enablePinLock(pinInput, lockCfg.autoLockMinutes);
      setLockCfg(next);
      setPinInput("");
      setPinConfirm("");
      setShowPinForm(false);
      toast.success(isBn ? "অ্যাপ PIN লক চালু হয়েছে" : "App PIN lock enabled");
    } catch {
      toast.error(isBn ? "PIN সেট করা যায়নি" : "Failed to set PIN");
    }
  };

  const handleRemovePin = () => {
    const next = disablePinLock();
    setLockCfg(next);
    setShowPinForm(false);
    toast.success(isBn ? "অ্যাপ লক বন্ধ করা হয়েছে" : "App PIN lock removed");
  };

  // Backup / Restore handlers
  const handleExportData = () => {
    const blob = new Blob([JSON.stringify(guestStore.exportAll(), null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `muhasabah-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(isBn ? "ব্যাকআপ ডাউনলোড হয়েছে" : "Backup exported");
  };

  const handleImportFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      guestStore.importAll(parsed);
      setGuestVersion((v) => v + 1);
      queryClient.invalidateQueries();
      toast.success(isBn ? "ব্যাকআপ সফলভাবে রিস্টোর হয়েছে" : "Backup restored successfully");
    } catch {
      toast.error(isBn ? "সঠিক JSON ব্যাকআপ ফাইল নির্বাচন করুন" : "Invalid backup JSON file");
    } finally {
      e.target.value = "";
    }
  };

  const handleCityChange = (cityKey) => {
    const city = getCityMeta(cityKey);
    prefsMutation.mutate({ city_key: city.key, lat: city.lat, lon: city.lon });
  };

  const handleAddDeed = (e) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    addDeedMutation.mutate({
      title_en: newTitle.trim(),
      title_bn: newTitle.trim(),
      category: newCategory,
      unit: newUnit,
      target_value: newUnit === "tick" ? 1 : Math.max(1, Number(newTarget) || 1),
      schedule_rule: "daily",
    });
  };

  const permLabel =
    notifPerm === "granted"
      ? isBn ? "অনুমতি আছে" : "Allowed"
      : notifPerm === "denied"
        ? isBn ? "ব্লক করা" : "Blocked"
        : notifPerm === "unsupported"
          ? isBn ? "ইন-অ্যাপ মোড" : "In-app only"
          : isBn ? "অনুমতি বাকি" : "Not asked";

  return (
    <div className="space-y-5">
      {/* Header */}
      <header className="space-y-1">
        <h1 className="text-2xl md:text-3xl font-semibold text-slate-950 dark:text-gold-soft">
          {t("settings.title")}
        </h1>
        <p className="text-xs opacity-60">
          {isBn
            ? "সহজে অ্যাপের চেহারা, ভাষা, নোটিফিকেশন ও নিরাপত্তা সাজান"
            : "Customize look, language, reminders, and app protection"}
        </p>
      </header>

      {/* Clean 4-Tab Bar */}
      <div className="flex items-center gap-1.5 p-1.5 rounded-2xl celestial-card overflow-x-auto">
        {SETTINGS_TABS.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={`flex-1 min-w-[100px] flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs font-medium whitespace-nowrap transition-all ${
                active
                  ? "bg-slate-950 text-gold-soft dark:bg-gold-soft dark:text-slate-950 shadow-sm"
                  : "opacity-70 hover:opacity-100"
              }`}
            >
              <Icon size={15} />
              <span>{isBn ? item.bn : item.en}</span>
            </button>
          );
        })}
      </div>

      {/* ============================
          TAB 1: Appearance & Language
          ============================ */}
      {tab === "appearance" && (
        <div className="space-y-4">
          {/* Language */}
          <section className="celestial-card p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-semibold">{isBn ? "ভাষা (Language)" : "Language"}</h3>
              <p className="text-xs opacity-60 mt-0.5">
                {isBn ? "অ্যাপের সকল লেখা বাংলা বা ইংরেজিতে দেখুন" : "Choose your preferred interface language"}
              </p>
            </div>
            <div className="inline-flex p-1 rounded-xl border border-gold-soft/20 bg-white/40 dark:bg-obsidian-950/30">
              {[
                { code: "bn", label: "বাংলা" },
                { code: "en", label: "English" },
              ].map((opt) => (
                <button
                  key={opt.code}
                  onClick={() => setLanguage(opt.code)}
                  className={`px-5 py-1.5 rounded-lg text-xs font-medium transition-all ${
                    language === opt.code
                      ? "bg-slate-950 text-gold-soft dark:bg-gold-soft dark:text-slate-950"
                      : "opacity-65 hover:opacity-100"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </section>

          {/* Themes */}
          <section className="celestial-card p-5 space-y-3.5">
            <div>
              <h3 className="text-sm font-semibold">{isBn ? "থিম" : "Theme"}</h3>
              <p className="text-xs opacity-60 mt-0.5">
                {isBn ? "আপনার পছন্দের রঙ ও পরিবেশ বেছে নিন" : "Pick a calm visual theme"}
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {THEME_OPTIONS.map((opt) => {
                const active = theme === opt.id;
                return (
                  <button
                    key={opt.id}
                    onClick={() => setTheme(opt.id)}
                    className={`p-3.5 rounded-2xl border text-left transition-all flex items-center justify-between gap-3 ${
                      active
                        ? "border-gold-soft bg-gold-soft/15"
                        : "border-gold-soft/15 hover:border-gold-soft/40 bg-white/30 dark:bg-obsidian-950/20"
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold truncate">{isBn ? opt.labelBn : opt.labelEn}</p>
                      <p className="text-[0.72rem] opacity-60 truncate mt-0.5">
                        {isBn ? opt.descBn : opt.descEn}
                      </p>
                      <div className="flex items-center gap-1.5 mt-2">
                        {opt.swatches.map((hex) => (
                          <span
                            key={hex}
                            className="w-4 h-4 rounded-full border border-black/15"
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </div>
                    </div>
                    {active && (
                      <span className="w-6 h-6 rounded-full bg-gold-soft text-slate-950 flex items-center justify-center shrink-0">
                        <Check size={13} />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </section>

          {/* UI Fonts */}
          <section className="celestial-card p-5 space-y-3.5">
            <div>
              <h3 className="text-sm font-semibold">{isBn ? "অ্যাপ ফন্ট" : "Reading Font"}</h3>
              <p className="text-xs opacity-60 mt-0.5">
                {isBn ? "বাংলা ও ইংরেজি লেখার জন্য আরামদায়ক ফন্ট" : "Font style for Bengali and English text"}
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {FONT_OPTIONS.map((f) => {
                const active = fontFamily === f.id;
                return (
                  <button
                    key={f.id}
                    onClick={() => setFontFamily(f.id)}
                    className={`p-3.5 rounded-2xl border text-left transition-all ${
                      active
                        ? "border-gold-soft bg-gold-soft/15"
                        : "border-gold-soft/15 hover:border-gold-soft/40 bg-white/30 dark:bg-obsidian-950/20"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold">{isBn ? f.labelBn : f.labelEn}</span>
                      {active && <Check size={14} className="text-gold-rich dark:text-gold-soft" />}
                    </div>
                    <p className="text-sm mt-1.5 opacity-80" style={{ fontFamily: f.stack }}>
                      {isBn ? f.sampleBn : f.sampleEn}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Arabic Font */}
          <section className="celestial-card p-5 space-y-3.5">
            <div>
              <h3 className="text-sm font-semibold">{isBn ? "আরবি ফন্ট (কুরআন ও হাদিস)" : "Arabic Script Font"}</h3>
              <p className="text-xs opacity-60 mt-0.5">
                {isBn ? "কুরআন, হাদিস ও আজকারের আরবি লেখার ধরন" : "Used across Quran, Hadith, and Azkar"}
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {ARABIC_FONT_OPTIONS.map((af) => {
                const active = arabicFont === af.id;
                return (
                  <button
                    key={af.id}
                    onClick={() => setArabicFont(af.id)}
                    className={`p-3.5 rounded-2xl border text-left transition-all space-y-2 ${
                      active
                        ? "border-gold-soft bg-gold-soft/15"
                        : "border-gold-soft/15 hover:border-gold-soft/40 bg-white/30 dark:bg-obsidian-950/20"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[0.72rem] font-medium opacity-75">{isBn ? af.labelBn : af.labelEn}</span>
                      {active && <Check size={13} className="text-gold-rich dark:text-gold-soft shrink-0" />}
                    </div>
                    <p dir="rtl" className="text-xl text-right leading-relaxed" style={{ fontFamily: af.stack }}>
                      بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Text Size & Bold Mode */}
          <section className="celestial-card p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-gold-soft/10">
              <div>
                <h3 className="text-sm font-semibold">{isBn ? "লেখার আকার" : "Text Size"}</h3>
                <p className="text-xs opacity-60 mt-0.5">
                  {isBn ? "পড়ার সুবিধার্থে ছোট, স্বাভাবিক বা বড় করুন" : "Adjust overall reading scale"}
                </p>
              </div>
              <div className="inline-flex p-1 rounded-xl border border-gold-soft/20 bg-white/40 dark:bg-obsidian-950/30">
                {TEXT_SIZE_OPTIONS.map((sz) => (
                  <button
                    key={sz.id}
                    onClick={() => setTextSize(sz.id)}
                    className={`px-4 py-1.5 rounded-lg text-xs font-medium transition-all ${
                      textSize === sz.id
                        ? "bg-slate-950 text-gold-soft dark:bg-gold-soft dark:text-slate-950"
                        : "opacity-65 hover:opacity-100"
                    }`}
                  >
                    {isBn ? sz.labelBn : sz.labelEn}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-semibold">{isBn ? "বোল্ড লেখা (Bold Text)" : "Bold Text"}</h3>
                <p className="text-xs opacity-60 mt-0.5">
                  {isBn
                    ? "স্বাভাবিকভাবে লেখা হালকা থাকে—চাইলে এখান থেকে মোটা/বোল্ড করুন"
                    : "Keep text light & minimal by default, or turn on bolder weight"}
                </p>
              </div>
              <Switch checked={boldText} onChange={setBoldText} label="Toggle bold text" />
            </div>
          </section>
        </div>
      )}

      {/* ============================
          TAB 2: Notifications
          ============================ */}
      {tab === "notifications" && (
        <div className="space-y-4">
          <section className="celestial-card p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-semibold">
                    {isBn ? "নোটিফিকেশন ও রিমাইন্ডার" : "Notifications & Reminders"}
                  </h3>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-gold-soft/15 text-gold-rich dark:text-gold-soft">
                    {permLabel}
                  </span>
                </div>
                <p className="text-xs opacity-60 mt-0.5">
                  {isBn
                    ? "ব্রাউজার খোলা থাকলে নামাজ, আজকার ও মুহাসাবাহর সময় নোটিফিকেশন পাবেন"
                    : "Receive gentle browser & in-app alerts for prayers and daily habits"}
                </p>
              </div>
              <Switch
                checked={notif.enabled}
                onChange={handleToggleMasterNotif}
                label="Enable notifications"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-gold-soft/10">
              <button
                onClick={handleTestNotification}
                className="px-4 py-2 rounded-xl bg-slate-950 dark:bg-gold-soft text-marfil dark:text-slate-950 text-xs font-medium hover:opacity-90"
              >
                {isBn ? "টেস্ট নোটিফিকেশন পাঠান" : "Send Test Notification"}
              </button>
              {isNotificationSupported() && notifPerm === "default" && (
                <button
                  onClick={async () => {
                    const r = await requestNotificationPermission();
                    setNotifPerm(r);
                  }}
                  className="px-4 py-2 rounded-xl border border-gold-soft/25 text-xs font-medium hover:bg-gold-soft/10"
                >
                  {isBn ? "ব্রাউজার অনুমতি দিন" : "Allow Browser Alerts"}
                </button>
              )}
            </div>
          </section>

          {/* Prayer Alerts */}
          <section className={`celestial-card p-5 space-y-4 ${!notif.enabled ? "opacity-60" : ""}`}>
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold">{isBn ? "নামাজের ওয়াক্ত অ্যালার্ট" : "Prayer Time Alerts"}</h3>
                <p className="text-xs opacity-60 mt-0.5">
                  {isBn ? "৫ ওয়াক্ত নামাজের আগে বা ঠিক সময়ে মনে করিয়ে দেবে" : "Get reminded before each obligatory prayer"}
                </p>
              </div>
              <Switch
                checked={notif.prayerAlerts}
                onChange={(v) => updateNotif({ prayerAlerts: v })}
                label="Toggle prayer alerts"
              />
            </div>
            {notif.prayerAlerts && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="text-xs opacity-70">{isBn ? "কখন জানাবে:" : "Notify:"}</span>
                {[0, 5, 10, 15].map((m) => (
                  <button
                    key={m}
                    onClick={() => updateNotif({ prayerMinutesBefore: m })}
                    className={`px-3 py-1.5 rounded-lg text-xs border transition-all ${
                      notif.prayerMinutesBefore === m
                        ? "bg-slate-950 text-gold-soft border-gold-soft dark:bg-gold-soft dark:text-slate-950"
                        : "border-gold-soft/20 opacity-75 hover:opacity-100"
                    }`}
                  >
                    {m === 0 ? (isBn ? "ঠিক সময়ে" : "At time") : isBn ? `${m} মিনিট আগে` : `${m}m before`}
                  </button>
                ))}
              </div>
            )}
          </section>

          {/* Daily Reminders */}
          <section className={`celestial-card p-5 space-y-3 ${!notif.enabled ? "opacity-60" : ""}`}>
            <h3 className="text-sm font-semibold">{isBn ? "দৈনিক রিমাইন্ডার" : "Daily Reminders"}</h3>

            {[
              { key: "morningAzkar", timeKey: "morningTime", en: "Morning Azkar", bn: "সকালের আজকার" },
              { key: "eveningAzkar", timeKey: "eveningTime", en: "Evening Azkar", bn: "সন্ধ্যার আজকার" },
              { key: "nightlyMuhasaba", timeKey: "nightlyTime", en: "Nightly Muhasaba", bn: "রাতের মুহাসাবাহ" },
            ].map((row) => (
              <div
                key={row.key}
                className="flex flex-wrap items-center justify-between gap-3 py-2.5 border-b border-gold-soft/10 last:border-b-0"
              >
                <span className="text-xs font-medium">{isBn ? row.bn : row.en}</span>
                <div className="flex items-center gap-3">
                  <input
                    type="time"
                    value={notif[row.timeKey]}
                    onChange={(e) => updateNotif({ [row.timeKey]: e.target.value })}
                    className="rounded-lg px-2.5 py-1 text-xs border border-gold-soft/20 bg-white/60 dark:bg-obsidian-950/40"
                  />
                  <Switch
                    checked={notif[row.key]}
                    onChange={(v) => updateNotif({ [row.key]: v })}
                    label={row.en}
                  />
                </div>
              </div>
            ))}
          </section>

          {/* Quiet Hours */}
          <section className={`celestial-card p-5 space-y-3 ${!notif.enabled ? "opacity-60" : ""}`}>
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold">{isBn ? "নীরব সময় (Quiet Hours)" : "Quiet Hours"}</h3>
                <p className="text-xs opacity-60 mt-0.5">
                  {isBn ? "ঘুমের সময় কোনো নোটিফিকেশন আসবে না" : "Pause notifications while you sleep"}
                </p>
              </div>
              <Switch
                checked={notif.quietHours}
                onChange={(v) => updateNotif({ quietHours: v })}
                label="Toggle quiet hours"
              />
            </div>
            {notif.quietHours && (
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <label className="flex items-center gap-2 text-xs">
                  <span className="opacity-70">{isBn ? "শুরু" : "From"}</span>
                  <input
                    type="time"
                    value={notif.quietStart}
                    onChange={(e) => updateNotif({ quietStart: e.target.value })}
                    className="rounded-lg px-2.5 py-1 text-xs border border-gold-soft/20 bg-white/60 dark:bg-obsidian-950/40"
                  />
                </label>
                <label className="flex items-center gap-2 text-xs">
                  <span className="opacity-70">{isBn ? "শেষ" : "To"}</span>
                  <input
                    type="time"
                    value={notif.quietEnd}
                    onChange={(e) => updateNotif({ quietEnd: e.target.value })}
                    className="rounded-lg px-2.5 py-1 text-xs border border-gold-soft/20 bg-white/60 dark:bg-obsidian-950/40"
                  />
                </label>
              </div>
            )}
          </section>
        </div>
      )}

      {/* ============================
          TAB 3: Protection & Data
          ============================ */}
      {tab === "protection" && (
        <div className="space-y-4">
          {/* Account */}
          <section className="celestial-card p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-[11px] font-medium text-gold-rich dark:text-gold-soft">
                {isBn ? "অ্যাকাউন্ট ও ক্লাউড সিংক" : "Account & Cloud Sync"}
              </p>
              <h3 className="text-sm font-semibold mt-0.5">
                {session
                  ? session.user?.name || session.user?.email
                  : isBn ? "গেস্ট মোড (শুধু এই ডিভাইসে)" : "Guest Mode (Local Device)"}
              </h3>
              <p className="text-xs opacity-60">
                {session
                  ? <span className="privacy-sensitive">{session.user?.email}</span>
                  : isBn ? "ডেটা নিরাপদে সিংক রাখতে সাইন ইন করুন" : "Sign in to sync securely across devices"}
              </p>
            </div>
            {session ? (
              <button
                onClick={async () => {
                  await signOut();
                  window.location.reload();
                }}
                className="flex items-center gap-2 px-4 py-2 rounded-xl border border-gold-soft/25 text-xs font-medium hover:bg-gold-soft/10"
              >
                <LogOut size={14} />
                <span>{t("common.signOut")}</span>
              </button>
            ) : (
              <button
                onClick={() => openAuthModal?.()}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-950 dark:bg-gold-soft text-marfil dark:text-slate-950 text-xs font-medium"
              >
                <LogIn size={14} />
                <span>{t("nav.signIn")}</span>
              </button>
            )}
          </section>

          {/* App PIN Lock */}
          <section className="celestial-card p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Lock size={18} className="text-gold-rich dark:text-gold-soft shrink-0" />
                <div>
                  <h3 className="text-sm font-semibold">{isBn ? "অ্যাপ PIN লক" : "App PIN Lock"}</h3>
                  <p className="text-xs opacity-60">
                    {lockCfg.enabled
                      ? isBn ? "আপনার ব্যক্তিগত হিসাব ৪-সংখ্যার PIN দ্বারা সুরক্ষিত" : "Protected with a 4-digit PIN"
                      : isBn ? "অ্যাপ খোলার সময় ৪-সংখ্যার PIN চাইবে" : "Require a 4-digit PIN to open Muhasabah"}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {lockCfg.enabled && (
                  <button
                    onClick={() => lockNow?.()}
                    className="px-3 py-1.5 rounded-xl bg-slate-950 dark:bg-gold-soft text-marfil dark:text-slate-950 text-xs font-medium"
                  >
                    {isBn ? "এখনই লক" : "Lock Now"}
                  </button>
                )}
                <button
                  onClick={() => setShowPinForm((v) => !v)}
                  className="px-3 py-1.5 rounded-xl border border-gold-soft/25 text-xs font-medium hover:bg-gold-soft/10"
                >
                  {lockCfg.enabled ? (isBn ? "পরিবর্তন" : "Change PIN") : isBn ? "PIN সেট করুন" : "Set PIN"}
                </button>
                {lockCfg.enabled && (
                  <button
                    onClick={handleRemovePin}
                    className="px-3 py-1.5 rounded-xl border border-rose-500/30 text-rose-500 text-xs font-medium hover:bg-rose-500/10"
                  >
                    {isBn ? "বন্ধ" : "Disable"}
                  </button>
                )}
              </div>
            </div>

            {showPinForm && (
              <form onSubmit={handleSavePin} className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-gold-soft/10">
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value.replace(/[^\d]/g, ""))}
                  placeholder={isBn ? "নতুন ৪-সংখ্যার PIN" : "New 4-digit PIN"}
                  className="rounded-xl px-3 py-2 text-sm border border-gold-soft/20 bg-white/70 dark:bg-obsidian-950/40 outline-none"
                />
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  value={pinConfirm}
                  onChange={(e) => setPinConfirm(e.target.value.replace(/[^\d]/g, ""))}
                  placeholder={isBn ? "আবার PIN লিখুন" : "Confirm PIN"}
                  className="rounded-xl px-3 py-2 text-sm border border-gold-soft/20 bg-white/70 dark:bg-obsidian-950/40 outline-none"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-slate-950 dark:bg-gold-soft text-marfil dark:text-slate-950 text-xs font-medium py-2"
                >
                  {isBn ? "PIN সংরক্ষণ" : "Save PIN"}
                </button>
              </form>
            )}

            {lockCfg.enabled && (
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-gold-soft/10 text-xs">
                <span className="opacity-70">{isBn ? "অটো-লক সময়:" : "Auto-lock after:"}</span>
                <select
                  value={lockCfg.autoLockMinutes}
                  onChange={(e) => setLockCfg(setAutoLockMinutes(Number(e.target.value)))}
                  className="rounded-lg px-3 py-1.5 border border-gold-soft/20 bg-white/60 dark:bg-obsidian-950/40 text-xs"
                >
                  <option value={0}>{isBn ? "রিলোড করলেই" : "On reload"}</option>
                  <option value={5}>{isBn ? "৫ মিনিট নিষ্ক্রিয় থাকলে" : "5 min idle"}</option>
                  <option value={15}>{isBn ? "১৫ মিনিট নিষ্ক্রিয় থাকলে" : "15 min idle"}</option>
                  <option value={-1}>{isBn ? "শুধু ম্যানুয়াল" : "Manual only"}</option>
                </select>
              </div>
            )}
          </section>

          {/* Privacy Blur */}
          <section className="celestial-card p-5 space-y-3">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <EyeOff size={18} className="text-gold-rich dark:text-gold-soft shrink-0" />
                <div>
                  <h3 className="text-sm font-semibold">{isBn ? "প্রাইভেসি ব্লার (Privacy Blur)" : "Privacy Blur"}</h3>
                  <p className="text-xs opacity-60">
                    {isBn
                      ? "ব্যক্তিগত রিফ্লেকশন নোট ঝাপসা রাখবে; মাউস/ট্যাপ করলে পরিষ্কার দেখাবে"
                      : "Blur private reflection notes until hovered or tapped"}
                  </p>
                </div>
              </div>
              <Switch checked={privacyBlur} onChange={setPrivacyBlur} label="Toggle privacy blur" />
            </div>
            <div className="p-3 rounded-xl border border-gold-soft/15 bg-white/40 dark:bg-obsidian-950/25 flex items-center justify-between gap-2 text-xs">
              <span className="opacity-60">{isBn ? "প্রিভিউ:" : "Preview:"}</span>
              <span className="privacy-sensitive font-medium">
                {isBn
                  ? "আলহামদুলিল্লাহ, আজ ফজরে সময়মতো উঠতে পেরেছি।"
                  : "Alhamdulillah, woke up peacefully for Fajr today."}
              </span>
            </div>
          </section>

          {/* Backup & Restore */}
          <section className="celestial-card p-5 space-y-3">
            <div>
              <h3 className="text-sm font-semibold">{isBn ? "ব্যাকআপ ও রিস্টোর" : "Backup & Restore"}</h3>
              <p className="text-xs opacity-60 mt-0.5">
                {isBn
                  ? "আপনার আমল, জার্নাল ও কুরআন অগ্রগতি JSON ফাইলে সেভ বা ফিরিয়ে আনুন"
                  : "Export your local ledger or restore from a previous JSON backup"}
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <button
                onClick={handleExportData}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-950 dark:bg-gold-soft text-marfil dark:text-slate-950 text-xs font-medium"
              >
                <Download size={14} />
                <span>{isBn ? "ব্যাকআপ ডাউনলোড" : "Export JSON"}</span>
              </button>
              <button
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-2 px-4 py-2 rounded-xl border border-gold-soft/25 text-xs font-medium hover:bg-gold-soft/10"
              >
                <Upload size={14} />
                <span>{isBn ? "ব্যাকআপ রিস্টোর" : "Restore JSON"}</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json"
                onChange={handleImportFile}
                className="hidden"
              />
            </div>
          </section>

          {/* Attribution Credits */}
          <section className="celestial-card p-5 space-y-3">
            <h3 className="text-sm font-semibold">{isBn ? "তথ্যসূত্র ও কৃতজ্ঞতা" : "Credits & Attribution"}</h3>
            <p className="text-xs opacity-70 leading-relaxed">
              {isBn
                ? "কুরআন অনুবাদ, তাফসির এবং সহীহ হাদিসের কনটেন্ট বিনামূল্যে সরবরাহ করার জন্য কৃতজ্ঞতা:"
                : "Quran translations, tafsir, and authentic hadith data are provided by:"}
            </p>
            <div className="flex flex-wrap gap-2">
              {[
                { name: "QuranEnc.com", url: "https://quranenc.com" },
                { name: "HadeethEnc.com", url: "https://hadeethenc.com" },
                { name: "IslamHouse.com", url: "https://islamhouse.com" },
                { name: "IslamicContent.org", url: "https://islamiccontent.org" },
              ].map((src) => (
                <a
                  key={src.name}
                  href={src.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-gold-soft/10 text-gold-rich dark:text-gold-soft text-xs font-medium hover:underline"
                >
                  <span>{src.name}</span>
                  <ExternalLink size={11} />
                </a>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* ============================
          TAB 4: Worship & Deeds
          ============================ */}
      {tab === "worship" && (
        <div className="space-y-4">
          {/* Prayer Times & Hijri */}
          <section className="celestial-card p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold">
                {isBn ? "নামাজের সময় ও হিজরি ক্যালেন্ডার" : "Prayer Times & Hijri Calendar"}
              </h3>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-gold-soft/15 text-[11px] font-medium text-gold-rich dark:text-gold-soft">
                <Compass size={13} />
                Qibla: {prayerInfo.qiblaDegrees}°
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[0.72rem] opacity-65 mb-1">
                  {isBn ? "শহর" : "City"}
                </label>
                <select
                  value={prefs.city_key}
                  onChange={(e) => handleCityChange(e.target.value)}
                  className="w-full rounded-xl p-2.5 text-sm bg-white/70 dark:bg-obsidian-950/40 border border-gold-soft/20 outline-none"
                >
                  {PRESET_CITIES.map((c) => (
                    <option key={c.key} value={c.key}>
                      {isBn ? c.nameBn : c.nameEn}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[0.72rem] opacity-65 mb-1">
                  {isBn ? "হিসাব পদ্ধতি" : "Calculation Method"}
                </label>
                <select
                  value={prefs.prayer_method}
                  onChange={(e) => prefsMutation.mutate({ prayer_method: e.target.value })}
                  className="w-full rounded-xl p-2.5 text-sm bg-white/70 dark:bg-obsidian-950/40 border border-gold-soft/20 outline-none"
                >
                  {PRAYER_METHODS.map((m) => (
                    <option key={m.key} value={m.key}>
                      {isBn ? m.labelBn : m.labelEn}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[0.72rem] opacity-65 mb-1">
                  {isBn ? "আসর মাযহাব" : "Asr Method"}
                </label>
                <select
                  value={prefs.hanafi_asr ? "hanafi" : "shafi"}
                  onChange={(e) => prefsMutation.mutate({ hanafi_asr: e.target.value === "hanafi" })}
                  className="w-full rounded-xl p-2.5 text-sm bg-white/70 dark:bg-obsidian-950/40 border border-gold-soft/20 outline-none"
                >
                  <option value="hanafi">{isBn ? "হানাফি" : "Hanafi"}</option>
                  <option value="shafi">{isBn ? "শাফি / হাম্বলি / মালিকি" : "Standard (Shafi/Maliki/Hanbali)"}</option>
                </select>
              </div>

              <div>
                <label className="block text-[0.72rem] opacity-65 mb-1">
                  {isBn ? "হিজরি দিন সমন্বয়" : "Hijri Day Offset"}
                </label>
                <select
                  value={prefs.hijri_offset ?? 0}
                  onChange={(e) => prefsMutation.mutate({ hijri_offset: Number(e.target.value) })}
                  className="w-full rounded-xl p-2.5 text-sm bg-white/70 dark:bg-obsidian-950/40 border border-gold-soft/20 outline-none"
                >
                  {[-2, -1, 0, 1, 2].map((offset) => (
                    <option key={offset} value={offset}>
                      {offset > 0 ? `+${offset}` : offset} {isBn ? "দিন" : "days"}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          {/* Excuse Mode */}
          <section className="celestial-card p-5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <HeartHandshake size={18} className="text-sky-500 shrink-0" />
              <div>
                <h3 className="text-sm font-semibold">{isBn ? "বিরতি / ওজর মোড" : "Excuse Mode"}</h3>
                <p className="text-xs opacity-60">
                  {isBn
                    ? "অসুস্থতা বা শরঈ ওজরের সময় আজকের পেজে শান্ত নোটিশ দেখাবে"
                    : "Shows a gentle pause notice on your Today screen"}
                </p>
              </div>
            </div>
            <Switch
              checked={Boolean(prefs.excuse_active)}
              onChange={(v) => prefsMutation.mutate({ excuse_active: v })}
              label="Toggle excuse mode"
            />
          </section>

          {/* Custom Deeds Manager */}
          <section className="celestial-card p-5 space-y-4">
            <h3 className="text-sm font-semibold">
              {isBn ? "দৈনিক আমল ও অভ্যাস পরিচালনা" : "Manage Daily Deeds"}
            </h3>

            <form onSubmit={handleAddDeed} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
              <input
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder={isBn ? "নতুন আমলের নাম লিখুন..." : "New deed title..."}
                className="sm:col-span-5 rounded-xl px-3 py-2 text-sm bg-white/70 dark:bg-obsidian-950/40 border border-gold-soft/20 outline-none"
              />
              <select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                className="sm:col-span-2 rounded-xl px-2 py-2 text-xs bg-white/70 dark:bg-obsidian-950/40 border border-gold-soft/20"
              >
                <option value="custom">{isBn ? "কাস্টম" : "Custom"}</option>
                <option value="tazkiyah">{isBn ? "তাজকিয়া" : "Tazkiyah"}</option>
                <option value="sunnah">{isBn ? "সুন্নাহ" : "Sunnah"}</option>
              </select>
              <select
                value={newUnit}
                onChange={(e) => setNewUnit(e.target.value)}
                className="sm:col-span-2 rounded-xl px-2 py-2 text-xs bg-white/70 dark:bg-obsidian-950/40 border border-gold-soft/20"
              >
                <option value="tick">{isBn ? "টিক" : "Tick"}</option>
                <option value="minutes">{isBn ? "মিনিট" : "Min"}</option>
                <option value="pages">{isBn ? "পৃষ্ঠা" : "Pages"}</option>
                <option value="count">{isBn ? "সংখ্যা" : "Count"}</option>
              </select>
              {newUnit !== "tick" && (
                <input
                  type="number"
                  min="1"
                  value={newTarget}
                  onChange={(e) => setNewTarget(e.target.value)}
                  className="sm:col-span-1 rounded-xl px-2 py-2 text-xs bg-white/70 dark:bg-obsidian-950/40 border border-gold-soft/20"
                />
              )}
              <button
                type="submit"
                className={`${newUnit !== "tick" ? "sm:col-span-2" : "sm:col-span-3"} h-10 rounded-xl bg-slate-950 dark:bg-gold-soft text-marfil dark:text-slate-950 text-xs font-medium flex items-center justify-center gap-1`}
              >
                <Plus size={14} />
                <span>{isBn ? "যোগ" : "Add"}</span>
              </button>
            </form>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {deeds.map((d) => {
                const isCustom = String(d.slug || "").startsWith("custom_");
                return (
                  <div
                    key={d.id}
                    className="flex items-center justify-between gap-2 p-3 rounded-xl bg-white/40 dark:bg-obsidian-950/25 border border-gold-soft/15"
                  >
                    <div className="min-w-0">
                      <p className={`text-xs font-medium truncate ${!d.is_active ? "opacity-40 line-through" : ""}`}>
                        {isBn ? d.title_bn : d.title_en}
                      </p>
                      <p className="text-[0.68rem] opacity-55">
                        {d.category} · {d.unit}
                        {d.unit !== "tick" ? ` (${d.target_value})` : ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <Switch
                        checked={Boolean(d.is_active)}
                        onChange={(v) => toggleDeedMutation.mutate({ id: d.id, is_active: v })}
                        label={d.title_en}
                      />
                      {isCustom && (
                        <button
                          onClick={() => deleteDeedMutation.mutate(d.id)}
                          className="p-1.5 rounded-lg opacity-50 hover:opacity-100 hover:text-rose-500"
                        >
                          <Trash2 size={13} />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
