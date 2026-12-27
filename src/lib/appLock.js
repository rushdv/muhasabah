const STORAGE_KEY = "muhasabah_applock_v1";

const DEFAULT_LOCK = {
  enabled: false,
  pinHash: "",
  salt: "",
  autoLockMinutes: 5,
};

function notifyChange(config) {
  try {
    window.dispatchEvent(new CustomEvent("muhasabah:lock-updated", { detail: config }));
  } catch {
    // ignore
  }
}

export function getLockConfig() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? { ...DEFAULT_LOCK, ...JSON.parse(raw) } : { ...DEFAULT_LOCK };
  } catch {
    return { ...DEFAULT_LOCK };
  }
}

function generateSalt() {
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    const arr = new Uint8Array(12);
    crypto.getRandomValues(arr);
    return Array.from(arr)
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

async function hashPin(pin, salt) {
  const input = `${salt}:${pin}`;
  if (typeof crypto !== "undefined" && crypto.subtle) {
    const bytes = new TextEncoder().encode(input);
    const digest = await crypto.subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }
  // Lightweight fallback for non-HTTPS local origins
  let h = 5381;
  for (let i = 0; i < input.length; i++) {
    h = (h * 33) ^ input.charCodeAt(i);
  }
  return `fb_${(h >>> 0).toString(16)}`;
}

export async function enablePinLock(pin, autoLockMinutes = 5) {
  const cleanPin = String(pin || "").trim();
  if (!/^\d{4}$/.test(cleanPin)) {
    throw new Error("PIN must be exactly 4 digits");
  }
  const salt = generateSalt();
  const pinHash = await hashPin(cleanPin, salt);
  const next = {
    enabled: true,
    pinHash,
    salt,
    autoLockMinutes: Number.isFinite(Number(autoLockMinutes)) ? Number(autoLockMinutes) : 5,
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  notifyChange(next);
  return next;
}

export async function verifyPin(pin) {
  const config = getLockConfig();
  if (!config.enabled || !config.pinHash) return true;
  const candidate = await hashPin(String(pin || "").trim(), config.salt);
  return candidate === config.pinHash;
}

export function disablePinLock() {
  const next = { ...DEFAULT_LOCK };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  notifyChange(next);
  return next;
}

export function setAutoLockMinutes(minutes) {
  const current = getLockConfig();
  const next = { ...current, autoLockMinutes: Number(minutes) };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  notifyChange(next);
  return next;
}
