import { act } from "react";
import { strToU8, zipSync } from "fflate";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";
import { executeOperation } from "@/services/jobClient";
import { ResultPreview, zipEntries } from "./ResultPreview";

vi.mock("@/services/jobClient", () => ({ executeOperation: vi.fn() }));
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); Reflect.deleteProperty(Blob.prototype, "arrayBuffer"); });

function installBlobReader() {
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
}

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
    installBlobReader();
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
  });

  it("opens a PDF inside a ZIP without downloading the archive", async () => {
    installBlobReader();
    vi.stubGlobal("URL", { createObjectURL: vi.fn(() => "blob:entry"), revokeObjectURL: vi.fn() });
    const zip = zipSync({ "page.pdf": strToU8("%PDF-1.4 test") });
    const container = document.createElement("div");
    const root = createRoot(container);
    await act(() => root.render(<ResultPreview blob={new Blob([zip.buffer])} url="blob:archive" name="result.zip" />));
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 30)); });
    const button = [...container.querySelectorAll("button")].find((item) => item.textContent === "page.pdf");
    expect(button).toBeDefined();
    await act(async () => { button!.click(); await new Promise((resolve) => setTimeout(resolve, 20)); });
    expect(container.querySelector("iframe")?.getAttribute("src")).toBe("blob:entry");
    await act(() => root.unmount());
  });

  it("falls back to local Office text if server conversion fails", async () => {
    installBlobReader();
    vi.mocked(executeOperation).mockRejectedValueOnce(new Error("conversion unavailable"));
    const zip = zipSync({ "word/document.xml": strToU8('<w:document xmlns:w="urn:test"><w:p><w:r><w:t>Hello document</w:t></w:r></w:p></w:document>') });
    const container = document.createElement("div");
    const root = createRoot(container);
    await act(() => root.render(<ResultPreview blob={new Blob([zip.buffer])} url="blob:office" name="result.docx" />));
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 40)); });
    expect(container.textContent).toContain("Text-only preview");
    expect(container.textContent).toContain("Hello document");
    await act(() => root.unmount());
  });

  it("reports encrypted archive entries instead of attempting to preview them", async () => {
    installBlobReader();
    const zip = zipSync({ "page.pdf": strToU8("test") });
    const view = new DataView(zip.buffer, zip.byteOffset, zip.byteLength);
    for (let i = 0; i <= zip.length - 46; i++) {
      if (view.getUint32(i, true) === 0x02014b50) { view.setUint16(i + 8, 1, true); break; }
    }
    const container = document.createElement("div");
    const root = createRoot(container);
    await act(() => root.render(<ResultPreview blob={new Blob([zip.buffer])} url="blob:archive" name="result.zip" />));
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 30)); });
    const button = [...container.querySelectorAll("button")].find((item) => item.textContent === "page.pdf")!;
    await act(async () => { button.click(); });
    expect(container.textContent).toContain("Encrypted, unsupported, or oversized archive entry");
    await act(() => root.unmount());
  });
});
