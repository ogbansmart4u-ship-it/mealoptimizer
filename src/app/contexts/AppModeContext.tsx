import { createContext, useContext, useState, useEffect, ReactNode } from "react";

type AppMode = "simple" | "expert";

interface AppModeContextType {
  mode: AppMode;
  toggleMode: () => void;
  setMode: (mode: AppMode) => void;
  parentMode: boolean;
  toggleParentMode: () => void;
  setParentMode: (enabled: boolean) => void;
}

const AppModeContext = createContext<AppModeContextType | undefined>(undefined);

export function AppModeProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<AppMode>("simple");
  const [parentMode, setParentModeState] = useState<boolean>(() => {
    try {
      return localStorage.getItem("mealoptimiza_parent_mode") === "true";
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.classList.toggle("parent-mode", parentMode);
    }
    try {
      localStorage.setItem("mealoptimiza_parent_mode", parentMode ? "true" : "false");
    } catch {}
  }, [parentMode]);

  const toggleMode = () => {
    setModeState((prev) => (prev === "simple" ? "expert" : "simple"));
  };

  const setMode = (newMode: AppMode) => {
    setModeState(newMode);
  };

  const toggleParentMode = () => {
    setParentModeState((prev) => !prev);
  };

  const setParentMode = (enabled: boolean) => {
    setParentModeState(enabled);
  };

  return (
    <AppModeContext.Provider
      value={{ mode, toggleMode, setMode, parentMode, toggleParentMode, setParentMode }}
    >
      {children}
    </AppModeContext.Provider>
  );
}

export function useAppMode() {
  const context = useContext(AppModeContext);
  if (context === undefined) {
    throw new Error("useAppMode must be used within an AppModeProvider");
  }
  return context;
}
