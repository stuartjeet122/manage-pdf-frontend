import { Navigate, Route, BrowserRouter, Routes } from "react-router-dom";
import { AppShell } from "@/components/AppShell";
import { HomePage } from "@/features/tools/HomePage";
import { ToolPage } from "@/features/tools/ToolPage";
import { toolCatalog } from "@/features/tools/toolCatalog";
import { ViewerPage } from "@/features/viewer/ViewerPage";
import { SettingsPage } from "@/features/settings/SettingsPage";
import { MultiToolPage } from "@/features/multitool/MultiToolPage";
import { MobileScannerPage } from "@/features/scanner/MobileScannerPage";
import { FileLibraryPage } from "@/features/files/FileLibraryPage";
import { PageOrganizerPage } from "@/features/organizer/PageOrganizerPage";
import { ComparePage } from "@/features/tools/ComparePage";
import { BatchPage } from "@/features/batch/BatchPage";
import { FlipbookPage } from "@/features/flipbook/FlipbookPage";

export function AppRouter({ themeMode, onThemeChange }: { themeMode: "light" | "dark"; onThemeChange: (mode: "light" | "dark") => void }) {
  return (
    <BrowserRouter>
      <AppShell>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/view-pdf" element={<ViewerPage />} />
          <Route path="/multi-tool" element={<MultiToolPage />} />
          <Route path="/batch" element={<BatchPage />} />
          <Route path="/flipbook" element={<FlipbookPage />} />
          <Route path="/mobile-scanner" element={<MobileScannerPage />} />
          <Route path="/settings" element={<SettingsPage themeMode={themeMode} onThemeChange={onThemeChange} />} />
          <Route path="/licenses" element={<SettingsPage licensesOnly themeMode={themeMode} onThemeChange={onThemeChange} />} />
          {toolCatalog
            .filter((tool) => tool.route !== "/pdf-organizer" && !tool.localOnly)
            .map((tool) => (
              <Route key={tool.id} path={tool.route} element={<ToolPage key={tool.id} tool={tool} />} />
            ))}
          <Route path="/merge" element={<ToolPage tool={toolCatalog.find((tool) => tool.id === "merge")!} />} />
          <Route path="/convert" element={<ToolPage tool={toolCatalog.find((tool) => tool.id === "convert-file")!} />} />
          <Route path="/extract-page" element={<ToolPage tool={toolCatalog.find((tool) => tool.id === "split")!} />} />
          <Route path="/adjust-contrast" element={<ToolPage tool={toolCatalog.find((tool) => tool.id === "color")!} />} />
          <Route path="/ocr" element={<ToolPage tool={toolCatalog.find((tool) => tool.id === "ocr")!} />} />
          <Route path="/releases" element={<SettingsPage themeMode={themeMode} onThemeChange={onThemeChange} />} />
          <Route path="/files" element={<FileLibraryPage />} />
          <Route path="/pdf-organizer" element={<PageOrganizerPage />} />
          <Route path="/compare" element={<ComparePage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AppShell>
    </BrowserRouter>
  );
}
