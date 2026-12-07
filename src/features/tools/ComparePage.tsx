import { Alert, Box, Button, Stack, Typography } from "@mui/material";
import { useEffect, useState } from "react";
import { FileDropzone } from "@/components/FileDropzone";
import { getDocument } from "@/services/pdf";

type PageComparison = { left?: string; right?: string };

export function ComparePage() {
  const [left, setLeft] = useState<File[]>([]);
  const [right, setRight] = useState<File[]>([]);
  const [urls, setUrls] = useState<string[]>([]);
  const [pages, setPages] = useState<PageComparison[]>();
  const [selected, setSelected] = useState(0);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setPages(undefined);
    setError("");
    setSelected(0);
    const next = [left[0], right[0]].map((file) => file ? URL.createObjectURL(file) : "");
    setUrls(next);
    return () => next.forEach((url) => { if (url) URL.revokeObjectURL(url); });
  }, [left, right]);

  const compare = async () => {
    if (!left[0] || !right[0]) return;
    setWorking(true);
    setError("");
    setPages(undefined);
    let tasks: ReturnType<typeof getDocument>[] = [];
    try {
      const buffers = await Promise.all([left[0].arrayBuffer(), right[0].arrayBuffer()]);
      tasks = buffers.map((buffer) => getDocument({ data: new Uint8Array(buffer) }));
      const documents = await Promise.all(tasks.map((task) => task.promise));
      const result: PageComparison[] = [];
      for (let pageNumber = 1; pageNumber <= Math.max(documents[0].numPages, documents[1].numPages); pageNumber++) {
        const texts = await Promise.all(documents.map(async (document) => {
          if (pageNumber > document.numPages) return undefined;
          const page = await document.getPage(pageNumber);
          const content = await page.getTextContent();
          return content.items.map((item) => "str" in item ? item.str : "").join(" ").replace(/\s+/g, " ").trim();
        }));
        result.push({ left: texts[0], right: texts[1] });
      }
      setPages(result);
      setSelected(0);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to compare the PDFs.");
    } finally {
      await Promise.all(tasks.map((task) => task.destroy()));
      setWorking(false);
    }
  };

  return <Box sx={{ maxWidth: 1180, mx: "auto", px: { xs: 2, sm: 3, lg: 4 }, py: 4 }}>
    <Typography variant="overline" color="primary.main" fontWeight={800}>REVIEW / PDF TOOLS</Typography>
    <Typography variant="h4" component="h1" sx={{ mt: .5, mb: 1 }}>Compare PDFs</Typography>
    <Typography color="text.secondary" sx={{ mb: 3 }}>Compare extracted text page by page in your browser. Image, formatting, and scanned-text differences are not detected.</Typography>
    <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" }, gap: 2 }}>
      <Box><Typography variant="h6" sx={{ mb: 1 }}>First PDF</Typography><FileDropzone accept="application/pdf" disabled={working} files={left} onChange={setLeft} /></Box>
      <Box><Typography variant="h6" sx={{ mb: 1 }}>Second PDF</Typography><FileDropzone accept="application/pdf" disabled={working} files={right} onChange={setRight} /></Box>
    </Box>
    <Button variant="contained" sx={{ mt: 2 }} disabled={working || !left.length || !right.length} onClick={() => void compare()}>{working ? "Comparing…" : "Compare text"}</Button>
    {error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
    {pages && <Box sx={{ mt: 3 }}>
      <Typography variant="h6">Comparison results</Typography>
      <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ my: 2 }}>
        {pages.map((page, index) => <Button key={index} variant={index === selected ? "contained" : "outlined"} onClick={() => setSelected(index)}>{`Page ${index + 1}: ${page.left === undefined || page.right === undefined ? "missing" : page.left === page.right ? "same text" : "different"}`}</Button>)}
      </Stack>
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" }, gap: 2 }}>
        {urls.map((url, index) => <Box key={index}>
          <Typography fontWeight={700}>{index === 0 ? left[0]?.name : right[0]?.name}</Typography>
          {((index === 0 ? pages[selected].left : pages[selected].right) !== undefined) ? <Box component="iframe" title={`${index === 0 ? "First" : "Second"} PDF preview`} src={`${url}#page=${selected + 1}`} sx={{ width: "100%", height: 420, border: 1, borderColor: "divider" }} /> : <Alert severity="info">This page is missing.</Alert>}
          <Box component="pre" sx={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere", maxHeight: 200, overflow: "auto" }}>{(index === 0 ? pages[selected].left : pages[selected].right) || "(No extracted text)"}</Box>
        </Box>)}
      </Box>
    </Box>}
  </Box>;
}
