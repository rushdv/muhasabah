import { Moon, Sun } from "lucide-react";
import { useTheme } from "../context/ThemeContext";

const ThemeToggle = () => {
  const { isDark, toggleTheme } = useTheme();

  return (
    <button
      onClick={toggleTheme}
      className="p-2 rounded-xl bg-white/60 dark:bg-obsidian-900/70 backdrop-blur-md border border-gold-soft/20 text-slate-800 dark:text-gold-soft hover:bg-gold-soft/10 transition-all duration-300"
      title="Toggle Theme"
      aria-label="Toggle Theme"
    >
      {isDark ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  );
};

export default ThemeToggle;
