import { strToU8, zipSync } from "fflate";

export function flipbookHtml(pages: string[]) {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Flipbook - PDF Manager</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#29232e;color:#fff;font:16px system-ui,sans-serif}
main{min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;padding:20px}
.book{display:grid;place-items:center;perspective:1200px;width:100%;height:min(75vh,800px)}
img{display:block;max-width:100%;max-height:100%;object-fit:contain;background:white;box-shadow:0 12px 35px #0008;transform-origin:left center}
img.turn{animation:turn .3s ease-out}@keyframes turn{from{transform:rotateY(-25deg);opacity:.5}to{transform:rotateY(0);opacity:1}}
nav{display:flex;align-items:center;justify-content:center;gap:16px}button{border:1px solid #fff7;border-radius:8px;background:#a7473d;color:#fff;padding:10px 18px;font:inherit;cursor:pointer}button:disabled{opacity:.45;cursor:default}
@media(prefers-reduced-motion:reduce){img.turn{animation:none}}
</style></head><body><main>
<div class="book"><img id="page" alt="Flipbook page"></div>
<nav aria-label="Flipbook pages"><button id="previous" type="button">Previous</button><span id="count" aria-live="polite"></span><button id="next" type="button">Next</button></nav>
</main><script>
const pages=${JSON.stringify(pages)};
let index=0;
const page=document.getElementById("page"),count=document.getElementById("count"),previous=document.getElementById("previous"),next=document.getElementById("next");
function show(){page.classList.remove("turn");void page.offsetWidth;page.src=pages[index];page.alt="Page "+(index+1);page.classList.add("turn");count.textContent="Page "+(index+1)+" of "+pages.length;previous.disabled=index===0;next.disabled=index===pages.length-1}
previous.addEventListener("click",()=>{if(index>0){index--;show()}});
next.addEventListener("click",()=>{if(index<pages.length-1){index++;show()}});
document.addEventListener("keydown",event=>{if(event.key==="ArrowLeft")previous.click();if(event.key==="ArrowRight")next.click()});
show();
</script></body></html>`;
}

export function flipbookZip(pages: string[], includeViewer = true) {
  const entries: Record<string, Uint8Array> = {};
  const paths = pages.map((page, index) => {
    const path = `pages/${String(index + 1).padStart(3, "0")}.jpg`;
    const binary = atob(page.slice(page.indexOf(",") + 1));
    entries[path] = Uint8Array.from(binary, (character) => character.charCodeAt(0));
    return path;
  });
  if (includeViewer) entries["index.html"] = strToU8(flipbookHtml(paths));
  return zipSync(entries, { level: 0 });
}
