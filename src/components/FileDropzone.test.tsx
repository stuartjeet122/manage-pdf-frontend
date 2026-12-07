import { act } from "react";
import { createRoot } from "react-dom/client";
import { describe, expect, it, vi } from "vitest";
import { FileDropzone } from "./FileDropzone";

describe("FileDropzone", () => {
  it("opens the file picker when the choose button is clicked", async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    await act(() => root.render(<FileDropzone files={[]} onChange={vi.fn()} />));
    const input = container.querySelector("input")!;
    const click = vi.spyOn(input, "click").mockImplementation(() => {});
    await act(() => container.querySelector("button")!.click());
    expect(click).toHaveBeenCalledOnce();
    await act(() => root.unmount());
    container.remove();
  });

  it("rejects unsupported dropped files and accepts valid ones", async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    const onChange = vi.fn();
    await act(() => root.render(<FileDropzone accept="application/pdf" files={[]} onChange={onChange} />));
    const dropzone = container.querySelector("input")!.nextElementSibling!;
    const drop = async (file: File) => {
      const event = new Event("drop", { bubbles: true, cancelable: true });
      Object.defineProperty(event, "dataTransfer", { value: { files: [file] } });
      await act(() => dropzone.dispatchEvent(event));
    };
    await drop(new File(["x"], "image.png", { type: "image/png" }));
    expect(onChange).not.toHaveBeenCalled();
    expect(container.textContent).toContain("not supported");
    const pdf = new File(["x"], "document.pdf", { type: "application/pdf" });
    await drop(pdf);
    expect(onChange).toHaveBeenCalledWith([pdf]);
    expect(container.textContent).not.toContain("not supported");
    await act(() => root.unmount());
    container.remove();
  });

  it("does not accept files while disabled", async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    const onChange = vi.fn();
    await act(() => root.render(<FileDropzone disabled files={[]} onChange={onChange} />));
    const event = new Event("drop", { bubbles: true, cancelable: true });
    Object.defineProperty(event, "dataTransfer", { value: { files: [new File(["x"], "document.pdf")] } });
    await act(() => container.querySelector("input")!.nextElementSibling!.dispatchEvent(event));
    expect(onChange).not.toHaveBeenCalled();
    expect(container.querySelector("button")!.disabled).toBe(true);
    await act(() => root.unmount());
    container.remove();
  });
});
