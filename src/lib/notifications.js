import { toast } from "sonner";

const STORAGE_KEY = "muhasabah_notifications_v1";

export const DEFAULT_NOTIFICATIONS = {
  enabled: false,
  prayerAlerts: true,
  prayerMinutesBefore: 10,
  morningAzkar: true,
  morningTime: "06:30",
  eveningAzkar: true,
  eveningTime: "17:30",
  nightlyMuhasaba: true,
  nightlyTime: "22:00",
  quietHours: false,
  quietStart: "23:30",
  quietEnd: "04:30",
};

export function getNotificationSettings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? { ...DEFAULT_NOTIFICATIONS, ...JSON.parse(raw) } : { ...DEFAULT_NOTIFICATIONS };
  } catch {
    return { ...DEFAULT_NOTIFICATIONS };
  }
}

export function saveNotificationSettings(next) {
  const merged = { ...DEFAULT_NOTIFICATIONS, ...next };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
    window.dispatchEvent(new CustomEvent("muhasabah:notif-updated", { detail: merged }));
  } catch {
    // ignore quota errors
  }
  return merged;
}

export function isNotificationSupported() {
  return typeof window !== "undefined" && "Notification" in window;
}

export function getNotificationPermission() {
  if (!isNotificationSupported()) return "unsupported";
  return Notification.permission;
}

export async function requestNotificationPermission() {
  if (!isNotificationSupported()) return "unsupported";
  try {
    return await Notification.requestPermission();
  } catch {
    return "denied";
  }
}

function parseMinutes(hhmm) {
  const [h, m] = String(hhmm || "00:00").split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function isWithinQuietHours(date = new Date(), startHHMM = "23:30", endHHMM = "04:30") {
  const nowMin = date.getHours() * 60 + date.getMinutes();
  const start = parseMinutes(startHHMM);
  const end = parseMinutes(endHHMM);
  if (start === end) return false;
  if (start < end) return nowMin >= start && nowMin < end;
  return nowMin >= start || nowMin < end;
}

export function sendAppNotification({ title, body, tag = "muhasabah" }) {
  // Always show a subtle in-app toast as well so reminders are noticeable in tab
  toast.info(title, { description: body, duration: 5000 });

  if (isNotificationSupported() && Notification.permission === "granted") {
    try {
      new Notification(title, {
        body,
        tag,
        icon: "/favicon.svg",
      });
      return true;
    } catch {
      return false;
    }
  }
  return false;
}
