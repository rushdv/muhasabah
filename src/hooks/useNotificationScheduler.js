import { useEffect } from "react";
import { guestStore } from "../lib/guestStore";
import { formatLocalDateKey } from "../lib/islamicCalendar";
import {
  getNotificationSettings,
  isWithinQuietHours,
  sendAppNotification,
} from "../lib/notifications";
import { computePrayerTimes, getCityMeta } from "../lib/prayerTimes";

const SENT_KEY = "muhasabah_notif_sent_v1";

function readSentMap(todayKey) {
  try {
    const raw = localStorage.getItem(SENT_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    if (!parsed || parsed.date !== todayKey) return { date: todayKey, keys: {} };
    return parsed;
  } catch {
    return { date: todayKey, keys: {} };
  }
}

function markSent(todayKey, eventKey) {
  const map = readSentMap(todayKey);
  map.keys[eventKey] = true;
  try {
    localStorage.setItem(SENT_KEY, JSON.stringify(map));
  } catch {
    // ignore
  }
}

function wasSent(todayKey, eventKey) {
  const map = readSentMap(todayKey);
  return Boolean(map.keys[eventKey]);
}

function toHHMM(date) {
  return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

export function useNotificationScheduler(language = "en") {
  useEffect(() => {
    const isBn = language === "bn";

    const check = () => {
      const settings = getNotificationSettings();
      if (!settings.enabled) return;

      const now = new Date();
      if (settings.quietHours && isWithinQuietHours(now, settings.quietStart, settings.quietEnd)) {
        return;
      }

      const todayKey = formatLocalDateKey(now);
      const currentHHMM = toHHMM(now);

      // Fixed daily reminders
      const dailyJobs = [
        {
          enabled: settings.morningAzkar,
          time: settings.morningTime,
          key: "morning_azkar",
          title: isBn ? "সকালের আজকার" : "Morning Azkar",
          body: isBn
            ? "আল্লাহর স্মরণে দিনটি শুরু করার সুন্দর সময়।"
            : "Begin your morning with remembrance of Allah.",
        },
        {
          enabled: settings.eveningAzkar,
          time: settings.eveningTime,
          key: "evening_azkar",
          title: isBn ? "সন্ধ্যার আজকার" : "Evening Azkar",
          body: isBn
            ? "সন্ধ্যার আজকার পড়ে প্রশান্তির সাথে দিনটি শেষ করুন।"
            : "Pause for your evening remembrance and gratitude.",
        },
        {
          enabled: settings.nightlyMuhasaba,
          time: settings.nightlyTime,
          key: "nightly_muhasaba",
          title: isBn ? "রাতের মুহাসাবাহ" : "Nightly Muhasaba",
          body: isBn
            ? "ঘুমানোর আগে ২ মিনিট সময় নিয়ে আজকের হিসাব লিখুন।"
            : "Take two minutes to reflect before sleep.",
        },
      ];

      for (const job of dailyJobs) {
        if (job.enabled && job.time === currentHHMM && !wasSent(todayKey, job.key)) {
          sendAppNotification({ title: job.title, body: job.body, tag: job.key });
          markSent(todayKey, job.key);
        }
      }

      // Prayer Alerts
      if (settings.prayerAlerts) {
        const prefs = guestStore.getPrefs();
        const city = getCityMeta(prefs.city_key);
        const info = computePrayerTimes({
          lat: prefs.lat ?? city.lat,
          lon: prefs.lon ?? city.lon,
          method: prefs.prayer_method || "karachi",
          hanafiAsr: prefs.hanafi_asr ?? true,
          date: now,
        });

        const leadMs = Math.max(0, Number(settings.prayerMinutesBefore) || 0) * 60000;
        const nowMs = now.getTime();

        for (const p of info.list) {
          const triggerMs = p.time.getTime() - leadMs;
          const diffMs = nowMs - triggerMs;
          const eventKey = `prayer_${p.key}_${settings.prayerMinutesBefore}`;
          if (diffMs >= 0 && diffMs < 60000 && !wasSent(todayKey, eventKey)) {
            const label = isBn ? p.labelBn : p.labelEn;
            const title =
              settings.prayerMinutesBefore > 0
                ? isBn
                  ? `${label} — ${settings.prayerMinutesBefore} মিনিট বাকি`
                  : `${label} in ${settings.prayerMinutesBefore} min`
                : isBn
                  ? `${label} সালাতের সময় হয়েছে`
                  : `It is time for ${label}`;
            const body = isBn
              ? "নামাজের জন্য প্রস্তুতি নিন।"
              : "Prepare your heart and wudu for prayer.";
            sendAppNotification({ title, body, tag: eventKey });
            markSent(todayKey, eventKey);
          }
        }
      }
    };

    check();
    const intervalId = setInterval(check, 15000);
    window.addEventListener("muhasabah:notif-updated", check);
    return () => {
      clearInterval(intervalId);
      window.removeEventListener("muhasabah:notif-updated", check);
    };
  }, [language]);
}
