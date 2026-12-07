import { Alert, Box, Button, LinearProgress, Stack, Typography } from "@mui/material";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { FileDropzone } from "@/components/FileDropzone";
import { getDocument } from "@/services/pdf";
import { flipbookHtml, flipbookZip } from "./flipbookExport";

const maxPages = 50;
const maxBytes = 40 * 1024 * 1024;
const maxDimension = 1600;

export function FlipbookPage() {
  const [files, setFiles] = useState<File[]>([]);
  const [pages, setPages] = useState<string[]>([]);
  const [working, setWorking] = useState(false);
  const [progress, setProgress] = useState("");
  const [error, setError] = useState("");
  const [downloads, setDownloads] = useState<{ html: string; zip: string; cbz: string }>();
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  useEffect(() => {
    if (!pages.length) { setDownloads(undefined); return; }
    let html = "";
    let zip = "";
    let cbz = "";
    try {
      const zipBytes = flipbookZip(pages);
      const cbzBytes = flipbookZip(pages, false);
      html = URL.createObjectURL(new Blob([flipbookHtml(pages)], { type: "text/html" }));
      zip = URL.createObjectURL(new Blob([new Uint8Array(zipBytes)], { type: "application/zip" }));
      cbz = URL.createObjectURL(new Blob([new Uint8Array(cbzBytes)], { type: "application/vnd.comicbook+zip" }));
      setDownloads({ html, zip, cbz });
    } catch (reason) {
      setDownloads(undefined);
      setError(reason instanceof Error ? reason.message : "Unable to prepare flipbook downloads.");
    }
    return () => { if (html) URL.revokeObjectURL(html); if (zip) URL.revokeObjectURL(zip); if (cbz) URL.revokeObjectURL(cbz); };
  }, [pages]);

  const changeFiles = (selected: File[]) => { setFiles(selected); setPages([]); setError(""); setProgress(""); };

  const create = async () => {
    setError("");
    setPages([]);
    if (files.reduce((total, file) => total + file.size, 0) > maxBytes) {
      setError("Selected files must total 40 MB or less.");
      return;
    }
    setWorking(true);
    const result: string[] = [];
    let bytes = 0;
    const addPage = (canvas: HTMLCanvasElement) => {
      const data = canvas.toDataURL("image/jpeg", .88);
      if (!data.startsWith("data:image/jpeg;base64,")) throw new Error("Unable to create a page image.");
      bytes += data.length;
      if (bytes > maxBytes) throw new Error("The generated pages are too large. Try a smaller document.");
      result.push(data);
    };
    try {
      for (const file of files) {
        if (!mounted.current) return;
        if (file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf")) {
          const task = getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
          try {
            const pdf = await task.promise;
            if (result.length + pdf.numPages > maxPages) throw new Error("A flipbook can contain at most 50 pages.");
            for (let number = 1; number <= pdf.numPages; number++) {
              if (!mounted.current) return;
              setProgress(`Rendering page ${result.length + 1}…`);
              const page = await pdf.getPage(number);
              const initial = page.getViewport({ scale: 1 });
              const viewport = page.getViewport({ scale: Math.min(1.5, maxDimension / Math.max(initial.width, initial.height)) });
              const canvas = document.createElement("canvas");
              canvas.width = Math.ceil(viewport.width);
              canvas.height = Math.ceil(viewport.height);
              const context = canvas.getContext("2d");
              if (!context) throw new Error("Unable to render pages in this browser.");
              context.fillStyle = "white";
              context.fillRect(0, 0, canvas.width, canvas.height);
              await page.render({ canvasContext: context, canvas, viewport }).promise;
              addPage(canvas);
              page.cleanup();
            }
          } finally {
            await task.destroy();
          }
        } else {
          if (result.length >= maxPages) throw new Error("A flipbook can contain at most 50 pages.");
          setProgress(`Rendering page ${result.length + 1}…`);
          const bitmap = await createImageBitmap(file);
          try {
            const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
            const canvas = document.createElement("canvas");
            canvas.width = Math.max(1, Math.round(bitmap.width * scale));
            canvas.height = Math.max(1, Math.round(bitmap.height * scale));
            const context = canvas.getContext("2d");
            if (!context) throw new Error("Unable to render images in this browser.");
            context.fillStyle = "white";
            context.fillRect(0, 0, canvas.width, canvas.height);
            context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
            addPage(canvas);
          } finally {
            bitmap.close();
          }
        }
      }
      if (!result.length) throw new Error("No pages were found in the selected files.");
      if (mounted.current) { setPages(result); setProgress(""); }
    } catch (reason) {
      if (mounted.current) setError(reason instanceof Error ? reason.message : "Unable to create the flipbook.");
    } finally {
      if (mounted.current) setWorking(false);
    }
  };

  return <Box sx={{ maxWidth: 1180, mx: "auto", px: { xs: 2, sm: 3, lg: 4 }, py: 4 }}>
    <Typography variant="overline" color="primary.main" fontWeight={800}>CREATE / PDF TOOLS</Typography>
    <Typography variant="h4" component="h1" sx={{ mt: .5, mb: 1 }}>Flipbook maker</Typography>
    <Typography color="text.secondary" sx={{ mb: 2 }}>Turn PDFs and JPG, PNG or WebP images into a page-turning flipbook. Files are processed in your browser and pages follow the selected file order.</Typography>
    <Alert severity="info" sx={{ mb: 2 }}>Up to 50 pages and 40 MB of input; generated page images are also size-limited. Pages are rendered as images, so text and links are not selectable. For other formats, <Link to="/file-to-pdf">convert to PDF first</Link>.</Alert>
    <FileDropzone accept="application/pdf,image/jpeg,image/png,image/webp,.pdf,.jpg,.jpeg,.png,.webp" multiple disabled={working} files={files} onChange={changeFiles} />
    <Button variant="contained" sx={{ mt: 2 }} disabled={!files.length || working} onClick={() => void create()}>{working ? "Creating flipbook…" : "Create flipbook"}</Button>
    {working && <Box sx={{ mt: 2 }}><Typography color="text.secondary">{progress}</Typography><LinearProgress sx={{ mt: 1 }} /></Box>}
    {error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
    {pages.length > 0 && <Box sx={{ mt: 3 }}>
      <Typography variant="h6" sx={{ mb: 1 }}>Flipbook preview</Typography>
      <Box component="iframe" title="Flipbook preview" sandbox="allow-scripts" srcDoc={flipbookHtml(pages)} sx={{ width: "100%", height: { xs: 480, md: 650 }, border: 1, borderColor: "divider", borderRadius: 2 }} />
      <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>HTML is a single offline flipbook. For ZIP, extract and open index.html. CBZ is for comic book readers.</Typography>
      {downloads && <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ mt: 2 }}>
        <Button variant="contained" href={downloads.html} download="flipbook.html">Download HTML</Button>
        <Button variant="outlined" href={downloads.zip} download="flipbook.zip">Download ZIP</Button>
        <Button variant="outlined" href={downloads.cbz} download="flipbook.cbz">Download CBZ</Button>
      </Stack>}
    </Box>}
  </Box>;
}
