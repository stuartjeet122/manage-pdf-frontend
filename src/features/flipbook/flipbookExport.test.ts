// @vitest-environment jsdom
import { strFromU8, unzipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { flipbookHtml, flipbookZip } from "./flipbookExport";

describe("flipbook exports", () => {
  const pages = ["data:image/jpeg;base64,AQID", "data:image/jpeg;base64,BAUG"];
  const openViewer = (html: string) => {
    const document = new DOMParser().parseFromString(html, "text/html");
    const script = document.querySelector("script")!.textContent!;
    new Function("document", script)(document);
    return document;
  };

  it("navigates and bounds pages in the standalone HTML", () => {
    const document = openViewer(flipbookHtml(pages));
    const previous = document.querySelector<HTMLButtonElement>("#previous")!;
    const next = document.querySelector<HTMLButtonElement>("#next")!;
    expect(previous.disabled).toBe(true);
    expect(document.querySelector("#page")?.getAttribute("src")).toBe(pages[0]);
    next.click();
    expect(document.querySelector("#count")?.textContent).toBe("Page 2 of 2");
    expect(document.querySelector("#page")?.getAttribute("src")).toBe(pages[1]);
    expect(next.disabled).toBe(true);
    previous.click();
    expect(document.querySelector("#count")?.textContent).toBe("Page 1 of 2");
  });

  it("packages a working HTML viewer with ordered page images", () => {
    const entries = unzipSync(flipbookZip(pages));
    expect([...entries["pages/001.jpg"]]).toEqual([1, 2, 3]);
    expect([...entries["pages/002.jpg"]]).toEqual([4, 5, 6]);
    const document = openViewer(strFromU8(entries["index.html"]));
    expect(document.querySelector("#page")?.getAttribute("src")).toBe("pages/001.jpg");
    document.querySelector<HTMLButtonElement>("#next")!.click();
    expect(document.querySelector("#page")?.getAttribute("src")).toBe("pages/002.jpg");
  });

  it("exports a CBZ containing only the ordered page images", () => {
    const entries = unzipSync(flipbookZip(pages, false));
    expect(Object.keys(entries)).toEqual(["pages/001.jpg", "pages/002.jpg"]);
    expect([...entries["pages/002.jpg"]]).toEqual([4, 5, 6]);
  });
});
