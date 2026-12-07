// @vitest-environment node
import { describe, expect, it, vi } from "vitest";

vi.mock("pdfjs-dist/legacy/build/pdf.worker.min.mjs?url", () => ({
  default: new URL("../../node_modules/pdfjs-dist/legacy/build/pdf.worker.min.mjs", import.meta.url).href,
}));

describe("PDF loading", () => {
  it("opens a PDF without requiring the browser's Uint8Array.toHex implementation", async () => {
    const original = Object.getOwnPropertyDescriptor(Uint8Array.prototype, "toHex");
    Reflect.deleteProperty(Uint8Array.prototype, "toHex");
    const { getDocument } = await import("./pdf");
    const data = new TextEncoder().encode(`%PDF-1.4
1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj
2 0 obj << /Type /Pages /Count 1 /Kids [3 0 R] >> endobj
3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 100 100] >> endobj
trailer << /Root 1 0 R >>
%%EOF`);
    const task = getDocument({ data });
    try {
      const pdf = await task.promise;
      expect(pdf.numPages).toBe(1);
      expect((await pdf.getPage(1)).getViewport({ scale: 1 }).width).toBe(100);
    } finally {
      await task.destroy();
      if (original) Object.defineProperty(Uint8Array.prototype, "toHex", original);
      else Reflect.deleteProperty(Uint8Array.prototype, "toHex");
    }
  });
});
