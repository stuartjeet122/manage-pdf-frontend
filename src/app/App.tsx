import { CssBaseline, ThemeProvider } from "@mui/material";
import { useEffect, useMemo, useState } from "react";
import { AppRouter } from "@/router/AppRouter";
import { browserStorage } from "@/services/browserStorage";
import { createAppTheme } from "@/styles/theme";

export function App() {
  const [mode, setMode] = useState(() => browserStorage.getPreferences().theme);
  const theme = useMemo(() => createAppTheme(mode), [mode]);
  useEffect(() => {
    document.documentElement.dataset.compact = String(browserStorage.getPreferences().compact);
  });

  return <ThemeProvider theme={theme}><CssBaseline /><AppRouter themeMode={mode} onThemeChange={setMode} /></ThemeProvider>;
}
