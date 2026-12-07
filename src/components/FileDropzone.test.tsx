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
});
