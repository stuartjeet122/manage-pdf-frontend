import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";
import { executeOperation } from "@/services/jobClient";
import { ResultPreview, zipEntries } from "./ResultPreview";

vi.mock("@/services/jobClient", () => ({ executeOperation: vi.fn() }));
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe("result previews", () => {
  it("shows a PDF using the result URL", async () => {
    const container = document.createElement("div");
    const root = createRoot(container);
    await act(() => root.render(<ResultPreview blob={new Blob(["pdf"], { type: "application/pdf" })} url="blob:result" name="result.pdf" />));
    expect(container.querySelector("iframe")?.getAttribute("src")).toBe("blob:result");
    await act(() => root.unmount());
  });

  it("requests a PDF preview for Office output, even when its MIME type is ZIP", async () => {
    vi.stubGlobal("URL", { createObjectURL: vi.fn(() => "blob:preview"), revokeObjectURL: vi.fn() });
    vi.mocked(executeOperation).mockResolvedValue({ status: { jobId: "sync", status: "completed" }, blob: new Blob(["pdf"], { type: "application/pdf" }) });
    const container = document.createElement("div");
    const root = createRoot(container);
    await act(async () => {
      root.render(<ResultPreview blob={new Blob(["office"], { type: "application/zip" })} url="blob:result" name="result.docx" />);
    });
    expect(executeOperation).toHaveBeenCalledWith("/convert/file/pdf", expect.any(FormData), expect.any(Object));
    expect(container.querySelector("iframe")?.getAttribute("src")).toBe("blob:preview");
    await act(() => root.unmount());
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:preview");
  });

  it("lists ZIP contents and rejects malformed archives", async () => {
    Object.defineProperty(Blob.prototype, "arrayBuffer", {
      configurable: true,
      value: function (this: Blob) {
        return new Promise<ArrayBuffer>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result as ArrayBuffer);
          reader.onerror = () => reject(reader.error);
          reader.readAsArrayBuffer(this);
        });
      },
    });
    const bytes = new Uint8Array(46 + 5 + 22);
    const view = new DataView(bytes.buffer);
    view.setUint32(0, 0x02014b50, true);
    view.setUint16(28, 5, true);
    bytes.set(new TextEncoder().encode("a.pdf"), 46);
    view.setUint32(51, 0x06054b50, true);
    view.setUint16(61, 1, true);
    view.setUint16(59, 1, true);
    view.setUint32(63, 51, true);
    expect(await zipEntries(new Blob([bytes]))).toEqual(["a.pdf"]);
    await expect(zipEntries(new Blob(["not a zip"]))).rejects.toThrow("Invalid ZIP");
    Reflect.deleteProperty(Blob.prototype, "arrayBuffer");
  });
});
