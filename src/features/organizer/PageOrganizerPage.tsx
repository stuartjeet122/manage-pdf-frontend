import { ArrowBackRounded, ArrowForwardRounded, DeleteOutlineRounded, DownloadRounded } from "@mui/icons-material";
import { Alert, Box, Button, Card, CardActions, CardContent, IconButton, LinearProgress, Stack, Typography } from "@mui/material";
import { useEffect, useRef, useState } from "react";
import { FileDropzone } from "@/components/FileDropzone";
import { ResultPreview } from "@/components/ResultPreview";
import { executeOperation } from "@/services/jobClient";
import { getDocument, PDFDocumentProxy, RenderTask } from "@/services/pdf";

export function PageOrganizerPage() {
  const [files, setFiles] = useState<File[]>([]);
  const [pages, setPages] = useState<number[]>([]);
  const [dragged, setDragged] = useState<number>();
  const [resultUrl, setResultUrl] = useState("");
  const [resultBlob, setResultBlob] = useState<Blob>();
  const [message, setMessage] = useState("");
  const [pdfDocument, setPdfDocument] = useState<PDFDocumentProxy>();
  const [working, setWorking] = useState(false);
  const [failed, setFailed] = useState(false);
  const [progress, setProgress] = useState(0);
  const abortRef = useRef<AbortController | undefined>(undefined);

  useEffect(() => {
    setPages([]);
    setPdfDocument(undefined);
    setMessage("");
    if (!files[0]) return;
    let cancelled = false;
    const url = URL.createObjectURL(files[0]);
    const loadingTask = getDocument(url);
    void loadingTask.promise.then((document) => {
      if (cancelled) return;
      setPdfDocument(document);
      setPages(Array.from({ length: document.numPages }, (_, index) => index + 1));
    }).catch((error: unknown) => {
      if (!cancelled) setMessage(error instanceof Error ? error.message : "Unable to open PDF.");
    });
    return () => { cancelled = true; void loadingTask.destroy(); URL.revokeObjectURL(url); };
  }, [files]);

  useEffect(() => { setResultUrl(""); setResultBlob(undefined); setFailed(false); }, [files, pages]);
  useEffect(() => () => { if (resultUrl) URL.revokeObjectURL(resultUrl); }, [resultUrl]);
  useEffect(() => () => abortRef.current?.abort(), []);

  const move = (fromIndex: number, targetIndex: number) => {
    if (fromIndex === targetIndex || targetIndex < 0 || targetIndex >= pages.length) return;
    setPages((current) => {
      const next = [...current];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(targetIndex, 0, moved);
      return next;
    });
    setMessage("");
    setDragged(undefined);
  };

  const apply = async () => {
    if (!files[0] || pages.length === 0) return;
    setWorking(true);
    setFailed(false);
    setProgress(0);
    setResultUrl("");
    setResultBlob(undefined);
    abortRef.current = new AbortController();
    try {
      setMessage("Processing new page order…");
      const formData = new FormData();
      formData.append("fileInput", files[0]);
      formData.append("pageNumbers", pages.join(","));
      const response = await executeOperation("/general/rearrange-pages", formData, {
        signal: abortRef.current.signal,
        onProgress: (value, stage) => { setProgress(value); if (stage) setMessage(stage); },
      });
      if (!response.blob) throw new Error("The server did not return a PDF.");
      const blob = new Blob([response.blob], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      setResultBlob(blob);
      setResultUrl(url);
      setMessage("Page order is ready.");
    } catch (error) {
      setFailed(true);
      setMessage(error instanceof Error ? error.message : "Unable to arrange pages.");
    } finally {
      setWorking(false);
    }
  };

  return (
    <Box sx={{ maxWidth: 1180, mx: "auto", px: { xs: 2, sm: 3, lg: 4 }, py: 4 }}>
      <Typography variant="overline" sx={{ fontWeight: 800, letterSpacing: ".1em", color: "primary.main" }}>ORGANIZE / PDF TOOLS</Typography>
      <Typography variant="h4" component="h1" sx={{ mt: .5, mb: 1 }}>Page organizer</Typography>
      <Typography color="text.secondary" sx={{ mb: 3 }}>Drag pages or use the arrow buttons to reorder them, then create a new PDF.</Typography>
      {files.length === 0 ? <FileDropzone accept="application/pdf" files={files} onChange={setFiles} /> : (
        <>
          <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2}><Typography fontWeight={800}>{files[0].name}</Typography><Button disabled={working} onClick={() => setFiles([])}>Choose another</Button></Stack>
          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "repeat(2,1fr)", sm: "repeat(3,1fr)", md: "repeat(5,1fr)" }, gap: 2 }}>
            {pages.map((page, index) => (
              <Card key={page} draggable={!working} onDragStart={() => setDragged(index)} onDragOver={(event) => event.preventDefault()} onDrop={() => { if (dragged !== undefined) move(dragged, index); }} variant="outlined" sx={{ cursor: "grab" }}>
                <CardContent sx={{ p: 1, textAlign: "center", "&:last-child": { pb: 1 } }}>
                  {pdfDocument && <PageThumbnail document={pdfDocument} pageNumber={page} onError={setMessage} />}
                  <Typography variant="caption" fontWeight={800}>Page {page}</Typography>
                </CardContent>
                <CardActions sx={{ justifyContent: "space-between", px: 1, py: 0 }}>
                  <IconButton size="small" aria-label={`Move page ${page} earlier`} disabled={working || index === 0} onClick={() => move(index, index - 1)}><ArrowBackRounded fontSize="small" /></IconButton>
                  <IconButton size="small" aria-label={`Move page ${page} later`} disabled={working || index === pages.length - 1} onClick={() => move(index, index + 1)}><ArrowForwardRounded fontSize="small" /></IconButton>
                  <IconButton size="small" aria-label={`Remove page ${page}`} disabled={working} onClick={() => { setPages((current) => current.filter((_, pageIndex) => pageIndex !== index)); setMessage(""); }}><DeleteOutlineRounded fontSize="small" /></IconButton>
                </CardActions>
              </Card>
            ))}
          </Box>
          <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ mt: 3 }}>
            <Button variant="contained" size="large" onClick={() => void apply()} disabled={working || pages.length === 0}>{working ? "Processing…" : failed ? "Retry" : "Create PDF"}</Button>
            {working && <Button variant="outlined" onClick={() => abortRef.current?.abort()}>Cancel</Button>}
          </Stack>
          {working && <LinearProgress variant="determinate" value={progress} sx={{ mt: 2 }} />}
          {message && (failed ? <Alert severity="error" sx={{ mt: 2 }}>{message}</Alert> : <Typography color="text.secondary" sx={{ mt: 2 }}>{message}</Typography>)}
          {resultUrl && resultBlob && <ResultPreview blob={resultBlob} url={resultUrl} name={`${files[0].name.replace(/\.pdf$/i, "")}-organized.pdf`} />}
          {resultUrl && <Button variant="contained" color="success" size="large" startIcon={<DownloadRounded />} href={resultUrl} download={`${files[0].name.replace(/\.pdf$/i, "")}-organized.pdf`} sx={{ mt: 2 }}>Download</Button>}
        </>
      )}
    </Box>
  );
}

function PageThumbnail({ document, pageNumber, onError }: { document: PDFDocumentProxy; pageNumber: number; onError: (message: string) => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let cancelled = false;
    let renderTask: RenderTask | undefined;
    const render = async () => {
      const page = await document.getPage(pageNumber);
      const canvas = canvasRef.current;
      const context = canvas?.getContext("2d");
      if (cancelled || !canvas || !context) return;
      const viewport = page.getViewport({ scale: 0.22 });
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      renderTask = page.render({ canvasContext: context, canvas, viewport });
      await renderTask.promise;
    };
    void render().catch((error: unknown) => {
      if (!cancelled) onError(error instanceof Error ? error.message : "Unable to render PDF page.");
    });
    return () => { cancelled = true; renderTask?.cancel(); };
  }, [document, pageNumber, onError]);

  return <canvas ref={canvasRef} style={{ width: "100%", maxHeight: 220, background: "white" }} />;
}
