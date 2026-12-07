import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";
import { executeOperation } from "@/services/jobClient";
import { BatchPage } from "./BatchPage";

vi.mock("@/components/FileDropzone", () => ({
  FileDropzone: ({ onChange }: { onChange: (files: File[]) => void }) => <button onClick={() => onChange([new File(["a"], "a.pdf"), new File(["b"], "b.pdf")])}>Select test files</button>,
}));
vi.mock("@/components/ResultPreview", () => ({ ResultPreview: () => <div>Preview</div> }));
vi.mock("@/features/tools/ToolPage", () => ({ ParameterField: () => null }));
vi.mock("@/services/jobClient", () => ({ executeOperation: vi.fn() }));
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe("batch processing", () => {
  it("keeps successful files and retries only the failed file", async () => {
    vi.stubGlobal("URL", { createObjectURL: vi.fn(() => "blob:result"), revokeObjectURL: vi.fn() });
    const result = { status: { jobId: "sync", status: "completed" as const }, blob: new Blob(["pdf"], { type: "application/pdf" }) };
    vi.mocked(executeOperation).mockRejectedValueOnce(new Error("failed")).mockResolvedValue(result);
    const container = document.createElement("div");
    const root = createRoot(container);
    await act(() => root.render(<BatchPage />));
    const click = async (label: string) => {
      const button = [...container.querySelectorAll("button")].find((item) => item.textContent?.includes(label));
      expect(button).toBeDefined();
      await act(async () => { button!.click(); });
    };
    await click("Select test files");
    await click("Process remaining files");
    expect(container.textContent).toContain("failed");
    expect(container.querySelectorAll("a[download]")).toHaveLength(1);
    await click("Retry this file");
    expect(vi.mocked(executeOperation)).toHaveBeenCalledTimes(3);
    expect(container.querySelectorAll("a[download]")).toHaveLength(2);
    await act(() => root.unmount());
  });
});
