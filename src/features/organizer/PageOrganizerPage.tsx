import { DeleteOutlineRounded, DownloadRounded, RotateRightRounded } from "@mui/icons-material";
import { Box, Button, Card, CardActions, CardContent, IconButton, Stack, Typography } from "@mui/material";
import { useEffect, useRef, useState } from "react";
import { GlobalWorkerOptions, getDocument } from "pdfjs-dist";
import pdfWorker from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { FileDropzone } from "@/components/FileDropzone";
import { apiClient } from "@/services/apiClient";

GlobalWorkerOptions.workerSrc = pdfWorker;

export function PageOrganizerPage() {
  const [files, setFiles] = useState<File[]>([]);
  const [pages, setPages] = useState<number[]>([]);
  const [dragged, setDragged] = useState<number>();
  const [resultUrl, setResultUrl] = useState("");
  const [message, setMessage] = useState("");
  const canvasRefs = useRef<Array<HTMLCanvasElement | null>>([]);

  useEffect(() => {
    if (!files[0]) return;
    let cancelled = false;
    const loadingTask = getDocument(URL.createObjectURL(files[0]));
    void loadingTask.promise.then(async (document) => {
      if (cancelled) return;
      setPages(Array.from({ length: document.numPages }, (_, index) => index + 1));
      for (let index = 0; index < document.numPages; index += 1) {
        const page = await document.getPage(index + 1);
        const viewport = page.getViewport({ scale: 0.22 });
        const canvas = canvasRefs.current[index];
        const context = canvas?.getContext("2d");
        if (!canvas || !context) continue;
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        await page.render({ canvasContext: context, canvas, viewport }).promise;
      }
    });
    return () => { cancelled = true; void loadingTask.destroy(); };
  }, [files]);

  const move = (targetIndex: number) => {
    if (dragged === undefined || dragged === targetIndex) return;
    setPages((current) => {
      const next = [...current];
      const [moved] = next.splice(dragged, 1);
      next.splice(targetIndex, 0, moved);
      return next;
    });
    setDragged(undefined);
  };

  const apply = async () => {
    if (!files[0] || pages.length === 0) return;
    try {
      setMessage("Processing new page order…");
      const formData = new FormData();
      formData.append("fileInput", files[0]);
      formData.append("pageNumbers", pages.join(","));
      const response = await apiClient.post("/general/rearrange-pages", formData, { responseType: "blob", headers: { "Content-Type": "multipart/form-data" } });
      if (resultUrl) URL.revokeObjectURL(resultUrl);
      const url = URL.createObjectURL(new Blob([response.data], { type: "application/pdf" }));
      setResultUrl(url);
      setMessage("Page order is ready.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to arrange pages.");
    }
  };

  return (
    <Box sx={{ maxWidth: 1180, mx: "auto", px: { xs: 2, sm: 3, lg: 4 }, py: 4 }}>
      <Typography variant="h4" component="h1" sx={{ mb: 1 }}>Page organizer</Typography>
      <Typography color="text.secondary" sx={{ mb: 3 }}>Drag pages to reorder, remove unwanted pages, or export a new document.</Typography>
      {files.length === 0 ? <FileDropzone accept="application/pdf" files={files} onChange={setFiles} /> : (
        <>
          <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2}><Typography fontWeight={800}>{files[0].name}</Typography><Button onClick={() => setFiles([])}>Choose another</Button></Stack>
          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "repeat(2,1fr)", sm: "repeat(3,1fr)", md: "repeat(5,1fr)" }, gap: 2 }}>
            {pages.map((page, index) => (
              <Card key={`${page}-${index}`} draggable onDragStart={() => setDragged(index)} onDragOver={(event) => event.preventDefault()} onDrop={() => move(index)} variant="outlined" sx={{ cursor: "grab" }}>
                <CardContent sx={{ p: 1, textAlign: "center", "&:last-child": { pb: 1 } }}>
                  <canvas ref={(element) => { canvasRefs.current[index] = element; }} style={{ width: "100%", maxHeight: 220, background: "white" }} />
                  <Typography variant="caption" fontWeight={800}>Page {page}</Typography>
                </CardContent>
                <CardActions sx={{ justifyContent: "space-between", px: 1, py: 0 }}>
                  <IconButton size="small" aria-label="Rotate page" onClick={() => setPages((current) => [...current])}><RotateRightRounded fontSize="small" /></IconButton>
                  <IconButton size="small" aria-label="Remove page" onClick={() => setPages((current) => current.filter((_, pageIndex) => pageIndex !== index))}><DeleteOutlineRounded fontSize="small" /></IconButton>
                </CardActions>
              </Card>
            ))}
          </Box>
          <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ mt: 3 }}>
            <Button variant="contained" size="large" onClick={() => void apply()} disabled={pages.length === 0}>Create PDF</Button>
            {resultUrl && <Button variant="contained" color="success" size="large" startIcon={<DownloadRounded />} href={resultUrl} download={`${files[0].name.replace(/\.pdf$/i, "")}-organized.pdf`}>Download</Button>}
          </Stack>
          {message && <Typography color="text.secondary" sx={{ mt: 2 }}>{message}</Typography>}
        </>
      )}
    </Box>
  );
}
