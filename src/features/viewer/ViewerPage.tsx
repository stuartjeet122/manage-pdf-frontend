import { DownloadRounded, NavigateBeforeRounded, NavigateNextRounded, ZoomInRounded, ZoomOutRounded } from "@mui/icons-material";
import { Box, Button, IconButton, Stack, Typography } from "@mui/material";
import { useEffect, useRef, useState } from "react";
import { GlobalWorkerOptions, getDocument, PDFDocumentProxy } from "pdfjs-dist";
import pdfWorker from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { FileDropzone } from "@/components/FileDropzone";

GlobalWorkerOptions.workerSrc = pdfWorker;

export function ViewerPage() {
  const [files, setFiles] = useState<File[]>([]);
  const [url, setUrl] = useState<string>();
  const [zoom, setZoom] = useState(100);
  const [pageNumber, setPageNumber] = useState(1);
  const [numPages, setNumPages] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const documentRef = useRef<PDFDocumentProxy | undefined>(undefined);

  useEffect(() => {
    if (!files[0]) return;
    if (url) URL.revokeObjectURL(url);
    setUrl(URL.createObjectURL(files[0]));
  }, [files]);

  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);

  useEffect(() => {
    if (!url) return;
    let cancelled = false;
    const loadingTask = getDocument(url);
    void loadingTask.promise.then(async (document) => {
      if (cancelled) return;
      documentRef.current = document;
      setNumPages(document.numPages);
      setPageNumber(1);
    });
    return () => { cancelled = true; void loadingTask.destroy(); };
  }, [url]);

  useEffect(() => {
    let cancelled = false;
    const renderPage = async () => {
      const document = documentRef.current;
      const canvas = canvasRef.current;
      if (!document || !canvas || pageNumber < 1) return;
      const page = await document.getPage(pageNumber);
      if (cancelled) return;
      const viewport = page.getViewport({ scale: zoom / 100 });
      const context = canvas.getContext("2d");
      if (!context) return;
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      await page.render({ canvasContext: context, canvas, viewport }).promise;
    };
    void renderPage();
    return () => { cancelled = true; };
  }, [pageNumber, zoom, url]);

  return (
    <Box sx={{ maxWidth: 1180, mx: "auto", px: { xs: 2, sm: 3, lg: 4 }, py: 4 }}>
      <Typography variant="h4" component="h1" sx={{ mb: 2.5 }}>PDF reader</Typography>
      {!url ? <FileDropzone accept="application/pdf" files={files} onChange={setFiles} /> : (
        <Box>
          <Stack direction={{ xs: "column", sm: "row" }} alignItems={{ sm: "center" }} justifyContent="space-between" spacing={1.5} mb={2}>
            <Typography fontWeight={750}>{files[0]?.name}</Typography>
            <Stack direction="row" spacing={1}>
              <IconButton aria-label="Zoom out" onClick={() => setZoom((value) => Math.max(50, value - 10))}><ZoomOutRounded /></IconButton>
              <Typography sx={{ alignSelf: "center", minWidth: 54, textAlign: "center" }}>{zoom}%</Typography>
              <IconButton aria-label="Zoom in" onClick={() => setZoom((value) => Math.min(200, value + 10))}><ZoomInRounded /></IconButton>
              <Button startIcon={<DownloadRounded />} href={url} download={files[0]?.name}>Download</Button>
              <Button color="inherit" onClick={() => { setFiles([]); setUrl(undefined); }}>Close</Button>
            </Stack>
          </Stack>
          <Box sx={{ height: "calc(100vh - 220px)", minHeight: 540, overflow: "auto", bgcolor: "grey.200", borderRadius: 3, p: 2, display: "flex", justifyContent: "center", alignItems: "flex-start" }}>
            <canvas ref={canvasRef} style={{ maxWidth: "100%", background: "white", boxShadow: "0 12px 32px rgba(15,23,42,.16)" }} />
          </Box>
          <Stack direction="row" alignItems="center" justifyContent="center" spacing={1} sx={{ mt: 2 }}>
            <IconButton aria-label="Previous page" onClick={() => setPageNumber((value) => Math.max(1, value - 1))} disabled={pageNumber <= 1}><NavigateBeforeRounded /></IconButton>
            <Typography>Page {pageNumber} of {numPages || 1}</Typography>
            <IconButton aria-label="Next page" onClick={() => setPageNumber((value) => Math.min(numPages, value + 1))} disabled={pageNumber >= numPages}><NavigateNextRounded /></IconButton>
          </Stack>
        </Box>
      )}
    </Box>
  );
}
