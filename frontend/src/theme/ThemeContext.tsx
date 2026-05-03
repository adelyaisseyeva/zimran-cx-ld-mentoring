import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

type ThemeState = {
  dark: boolean;
  toggleDark: () => void;
  sidebarHidden: boolean;
  toggleSidebar: () => void;
};

const ThemeCtx = createContext<ThemeState | null>(null);

function readBool(key: string, fallback: boolean): boolean {
  try {
    const v = localStorage.getItem(key);
    if (v === "true") return true;
    if (v === "false") return false;
  } catch {
    // ignore
  }
  return fallback;
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [dark, setDark] = useState(() => readBool("ui.dark", false));
  const [sidebarHidden, setSidebarHidden] = useState(() =>
    readBool("ui.sidebarHidden", false)
  );

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    try {
      localStorage.setItem("ui.dark", String(dark));
    } catch {
      // ignore
    }
  }, [dark]);

  useEffect(() => {
    try {
      localStorage.setItem("ui.sidebarHidden", String(sidebarHidden));
    } catch {
      // ignore
    }
  }, [sidebarHidden]);

  return (
    <ThemeCtx.Provider
      value={{
        dark,
        toggleDark: () => setDark((v) => !v),
        sidebarHidden,
        toggleSidebar: () => setSidebarHidden((v) => !v),
      }}
    >
      {children}
    </ThemeCtx.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeCtx);
  if (!ctx) throw new Error("useTheme must be used within ThemeProvider");
  return ctx;
}
