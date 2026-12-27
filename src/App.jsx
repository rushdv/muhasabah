import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "sonner";
import { LanguageProvider } from "./context/LanguageContext";
import AppShell from "./layouts/AppShell";
import HomePage from "./features/home/HomePage";
import TodayPage from "./features/today/TodayPage";
import QuranPage from "./features/quran/QuranPage";
import HadithPage from "./features/hadith/HadithPage";
import AzkarPage from "./features/azkar/AzkarPage";
import RamadanHubPage from "./features/ramadan/RamadanHubPage";
import InsightsPage from "./features/insights/InsightsPage";
import SettingsPage from "./features/settings/SettingsPage";
import Login from "./pages/Login";

function App() {
  return (
    <LanguageProvider>
      <Router>
        <div className="mesh-gradient" />
        <Toaster
          position="bottom-right"
          toastOptions={{
            style: {
              background: "var(--app-hero-bg, #0f172a)",
              color: "var(--app-hero-fg, #f8f4ec)",
              border: "1px solid var(--app-card-border, rgba(148,163,184,0.25))",
              borderRadius: "12px",
              fontFamily: "inherit",
              fontSize: "13px",
              fontWeight: "600",
            },
          }}
        />
        <Routes>
          <Route path="/login" element={<Login />} />

          <Route element={<AppShell />}>
            <Route path="/home" element={<HomePage />} />
            <Route path="/muhasaba" element={<TodayPage />} />
            <Route path="/quran" element={<QuranPage />} />
            <Route path="/hadith" element={<HadithPage />} />
            <Route path="/azkar" element={<AzkarPage />} />
            <Route path="/ramadan" element={<RamadanHubPage />} />
            <Route path="/insights" element={<InsightsPage />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Route>

          {/* Root & Legacy Redirects */}
          <Route path="/" element={<Navigate to="/home" replace />} />
          <Route path="/dashboard" element={<Navigate to="/home" replace />} />
          <Route path="/today" element={<Navigate to="/muhasaba" replace />} />
          <Route path="/deen" element={<Navigate to="/quran" replace />} />
          <Route path="/ramadan/wrapped" element={<Navigate to="/ramadan?tab=wrapped" replace />} />
          <Route path="*" element={<Navigate to="/home" replace />} />
        </Routes>
      </Router>
    </LanguageProvider>
  );
}

export default App;
