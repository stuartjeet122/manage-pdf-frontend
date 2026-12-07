import { useEffect } from "react";
import { AppRouter } from "@/router/AppRouter";
import { browserStorage } from "@/services/browserStorage";

export function App() {
  useEffect(() => {
    document.documentElement.dataset.compact = String(browserStorage.getPreferences().compact);
  });

  return <AppRouter />;
}
