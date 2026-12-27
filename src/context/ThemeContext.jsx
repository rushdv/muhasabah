import { createContext, useContext, useEffect, useState } from "react";
import {
  getArabicFontOption,
  getFontOption,
  getTextSizeOption,
  getThemeOption,
  isDarkTheme,
} from "../lib/appearanceConfig";

const ThemeContext = createContext();

const STORAGE_KEYS = {
  theme: "theme",
  fontFamily: "muhasabah_font",
  arabicFont: "muhasabah_arabic_font",
  textSize: "muhasabah_text_size",
  boldText: "muhasabah_bold_text",
  privacyBlur: "muhasabah_privacy_blur",
};

export const ThemeProvider = ({ children }) => {
  const [theme, setTheme] = useState(() => localStorage.getItem(STORAGE_KEYS.theme) || "light");
  const [fontFamily, setFontFamily] = useState(
    () => localStorage.getItem(STORAGE_KEYS.fontFamily) || "sans"
  );
  const [arabicFont, setArabicFont] = useState(
    () => localStorage.getItem(STORAGE_KEYS.arabicFont) || "amiri"
  );
  const [textSize, setTextSize] = useState(
    () => localStorage.getItem(STORAGE_KEYS.textSize) || "md"
  );
  const [boldText, setBoldText] = useState(
    () => localStorage.getItem(STORAGE_KEYS.boldText) === "true"
  );
  const [privacyBlur, setPrivacyBlur] = useState(
    () => localStorage.getItem(STORAGE_KEYS.privacyBlur) === "true"
  );

  const isDark = isDarkTheme(theme);

  // Apply theme CSS variables directly on :root so every utility & custom rule updates instantly
  useEffect(() => {
    const root = window.document.documentElement;
    const opt = getThemeOption(theme);
    root.setAttribute("data-theme", opt.id);
    Object.entries(opt.vars).forEach(([key, val]) => {
      root.style.setProperty(key, val);
    });
    if (opt.isDark) {
      root.classList.add("dark");
      root.style.colorScheme = "dark";
    } else {
      root.classList.remove("dark");
      root.style.colorScheme = "light";
    }
    try {
      window.MuhasabahAndroid?.setSystemBarTheme?.(opt.vars["--app-body-bg"], opt.isDark);
    } catch {
      // ignore outside Android WebView
    }
    localStorage.setItem(STORAGE_KEYS.theme, opt.id);
  }, [theme]);

  // Apply UI font stack directly on :root
  useEffect(() => {
    const root = document.documentElement;
    const opt = getFontOption(fontFamily);
    root.setAttribute("data-font", opt.id);
    root.style.setProperty("--app-body-font", opt.stack);
    root.style.setProperty("--app-heading-font", opt.headingStack);
    root.style.setProperty("--font-sans", opt.stack);
    localStorage.setItem(STORAGE_KEYS.fontFamily, opt.id);
  }, [fontFamily]);

  // Apply Arabic script font directly on :root
  useEffect(() => {
    const root = document.documentElement;
    const opt = getArabicFontOption(arabicFont);
    root.setAttribute("data-arabic-font", opt.id);
    root.style.setProperty("--app-arabic-font", opt.stack);
    localStorage.setItem(STORAGE_KEYS.arabicFont, opt.id);
  }, [arabicFont]);

  // Apply text scale directly on html font-size (scales all rem units cleanly)
  useEffect(() => {
    const root = document.documentElement;
    const opt = getTextSizeOption(textSize);
    root.setAttribute("data-text-size", opt.id);
    root.style.fontSize = opt.rootSize;
    localStorage.setItem(STORAGE_KEYS.textSize, opt.id);
  }, [textSize]);

  // Apply optional bold weight tokens directly on :root
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute("data-bold-text", String(boldText));
    root.style.setProperty("--app-body-weight", boldText ? "600" : "400");
    root.style.setProperty("--app-heading-weight", boldText ? "700" : "600");
    root.style.setProperty("--font-weight-normal", boldText ? "600" : "400");
    root.style.setProperty("--font-weight-medium", boldText ? "600" : "500");
    root.style.setProperty("--font-weight-semibold", boldText ? "700" : "600");
    root.style.setProperty("--font-weight-bold", boldText ? "800" : "700");
    localStorage.setItem(STORAGE_KEYS.boldText, String(boldText));
  }, [boldText]);

  // Apply privacy blur flag
  useEffect(() => {
    document.documentElement.setAttribute("data-privacy-blur", String(privacyBlur));
    localStorage.setItem(STORAGE_KEYS.privacyBlur, String(privacyBlur));
  }, [privacyBlur]);

  const toggleTheme = () => {
    setTheme((prev) => (isDarkTheme(prev) ? "light" : "dark"));
  };

  return (
    <ThemeContext.Provider
      value={{
        theme,
        setTheme,
        isDark,
        toggleTheme,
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
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useTheme = () => useContext(ThemeContext);
