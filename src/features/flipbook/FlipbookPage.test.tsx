import { act } from "react";
import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { FlipbookPage } from "./FlipbookPage";

const { getDocument, destroy } = vi.hoisted(() => ({
  getDocument: vi.fn(),
  destroy: vi.fn().mockResolvedValue(undefined),
}));
vi.mock("@/services/pdf", () => ({ getDocument }));
vi.mock("@/components/FileDropzone", () => ({
  FileDropzone: ({ onChange }: { onChange: (files: File[]) => void }) => <>
    <button onClick={() => onChange([new File(["pdf"], "test.pdf", { type: "application/pdf" })])}>Select PDF</button>
    <button onClick={() => {
      const file = new File(["pdf"], "large.pdf", { type: "application/pdf" });
      Object.defineProperty(file, "size", { value: 40 * 1024 * 1024 + 1 });
      onChange([file]);
    }}>Select large PDF</button>
  </>,
}));

afterEach(() => {
  vi.clearAllMocks();
  Reflect.deleteProperty(File.prototype, "arrayBuffer");
});

describe("flipbook maker", () => {
  it("reports size and page limits and releases the PDF", async () => {
    Object.defineProperty(File.prototype, "arrayBuffer", { configurable: true, value: async () => new ArrayBuffer(1) });
    getDocument.mockReturnValue({ promise: Promise.resolve({ numPages: 51 }), destroy });
    const container = document.createElement("div");
    const root = createRoot(container);
    await act(() => root.render(<MemoryRouter><FlipbookPage /></MemoryRouter>));
    const click = async (label: string) => {
      const button = [...container.querySelectorAll("button")].find((item) => item.textContent === label)!;
      await act(async () => { button.click(); });
    };
    await click("Select PDF");
    await click("Create flipbook");
    expect(container.textContent).toContain("at most 50 pages");
    expect(destroy).toHaveBeenCalledOnce();
    await click("Select large PDF");
    await click("Create flipbook");
    expect(container.textContent).toContain("40 MB or less");
    expect(getDocument).toHaveBeenCalledOnce();
    await act(() => root.unmount());
  });
});
