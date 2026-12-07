import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ComparePage } from "./ComparePage";

vi.mock("@/services/pdf", () => {
  const task = (texts: string[]) => ({
    promise: Promise.resolve({ numPages: texts.length, getPage: async (number: number) => ({ getTextContent: async () => ({ items: [{ str: texts[number - 1] }] }) }) }),
    destroy: vi.fn().mockResolvedValue(undefined),
  });
  return { getDocument: vi.fn().mockReturnValueOnce(task(["one", "extra"])).mockReturnValueOnce(task(["two"])) };
});
vi.mock("@/components/FileDropzone", () => ({
  FileDropzone: ({ onChange }: { onChange: (files: File[]) => void }) => <button onClick={() => onChange([new File(["pdf"], "test.pdf")])}>Select test PDF</button>,
}));
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); Reflect.deleteProperty(File.prototype, "arrayBuffer"); });

describe("PDF comparison", () => {
  it("reports different text and missing pages without sending files to a server", async () => {
    vi.stubGlobal("URL", { createObjectURL: vi.fn(() => "blob:pdf"), revokeObjectURL: vi.fn() });
    Object.defineProperty(File.prototype, "arrayBuffer", { configurable: true, value: async () => new ArrayBuffer(1) });
    const container = document.createElement("div");
    const root = createRoot(container);
    await act(() => root.render(<ComparePage />));
    const choose = [...container.querySelectorAll("button")].filter((button) => button.textContent === "Select test PDF");
    await act(() => { choose[0].click(); choose[1].click(); });
    const compare = [...container.querySelectorAll("button")].find((button) => button.textContent === "Compare text")!;
    await act(async () => { compare.click(); });
    expect(container.textContent).toContain("Page 1: different");
    expect(container.textContent).toContain("Page 2: missing");
    await act(() => root.unmount());
  });
});
