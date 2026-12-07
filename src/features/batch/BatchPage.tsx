import { Alert, Box, Button, Card, CardContent, LinearProgress, MenuItem, Stack, TextField, Typography } from "@mui/material";
import { useEffect, useRef, useState } from "react";
import { FileDropzone } from "@/components/FileDropzone";
import { ResultPreview } from "@/components/ResultPreview";
import { ParameterField } from "@/features/tools/ToolPage";
import { serializeToolParameter, toolCatalog } from "@/features/tools/toolCatalog";
import { executeOperation } from "@/services/jobClient";

type BatchItem = { file: File; status: "pending" | "running" | "done" | "failed"; message?: string; progress?: number; blob?: Blob; url?: string; name?: string };

const tools = toolCatalog.filter((tool) => tool.accept === "application/pdf" && !tool.multiple && !tool.extraFile && !tool.localOnly && !tool.unavailableReason && !["json", "text", "file"].includes(tool.response ?? "") && !tool.parameters?.some((parameter) => parameter.required && (parameter.defaultValue === undefined || parameter.defaultValue === "")));

export function BatchPage() {
  const [toolId, setToolId] = useState("compress");
  const tool = tools.find((item) => item.id === toolId)!;
  const [values, setValues] = useState<Record<string, string | number | boolean>>({});
  const [items, setItems] = useState<BatchItem[]>([]);
  const [running, setRunning] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [error, setError] = useState("");
  const abortRef = useRef<AbortController | undefined>(undefined);
  const urls = useRef(new Set<string>());

  useEffect(() => {
    setValues(Object.fromEntries((tool.parameters ?? []).map((parameter) => [parameter.name, parameter.defaultValue ?? ""])));
  }, [tool]);
  useEffect(() => () => { abortRef.current?.abort(); urls.current.forEach((url) => URL.revokeObjectURL(url)); }, []);

  const reset = (keepFiles = false) => {
    urls.current.forEach((url) => URL.revokeObjectURL(url));
    urls.current.clear();
    setItems((current) => keepFiles ? current.map((item) => ({ file: item.file, status: "pending" })) : []);
    setError("");
  };
  const update = (index: number, patch: Partial<BatchItem>) => setItems((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, ...patch } : item));

  const run = async (indices: number[]) => {
    const invalid = (tool.parameters ?? []).find((parameter) => {
      const value = values[parameter.name];
      return (parameter.required && !String(value ?? "").trim()) || (parameter.type === "number" && value !== "" && value !== undefined && (!Number.isFinite(Number(value)) || (parameter.min !== undefined && Number(value) < parameter.min) || (parameter.max !== undefined && Number(value) > parameter.max)));
    });
    if (invalid) { setError(`Enter a valid value for ${invalid.label}.`); return; }
    setError("");
    setRunning(true);
    setCancelling(false);
    const controller = new AbortController();
    abortRef.current = controller;
    for (const index of indices) {
      if (controller.signal.aborted) break;
      update(index, { status: "running", message: "Starting", progress: 0 });
      try {
        const form = new FormData();
        form.append("fileInput", items[index].file);
        Object.entries(values).forEach(([name, value]) => { if (value !== "") form.append(name, serializeToolParameter(tool.id, name, value)); });
        const result = await executeOperation(tool.endpoint, form, {
          async: tool.response !== "zip",
          signal: controller.signal,
          onProgress: (progress, message) => update(index, { progress, message }),
        });
        if (controller.signal.aborted) throw new Error("Request cancelled. The server may have completed the operation.");
        if (!result.blob) throw new Error("The server did not return a file.");
        const url = URL.createObjectURL(result.blob);
        urls.current.add(url);
        const extension = result.blob.type.includes("pdf") ? "pdf" : tool.response === "zip" ? "zip" : "pdf";
        const name = result.fileName || `${items[index].file.name.replace(/\.pdf$/i, "")}-${tool.id}.${extension}`;
        update(index, { status: "done", message: "Ready", progress: 100, blob: result.blob, url, name });
      } catch (reason) {
        update(index, { status: "failed", message: reason instanceof Error ? reason.message : "Processing failed." });
      }
    }
    setRunning(false);
    setCancelling(false);
  };

  return <Box sx={{ maxWidth: 1180, mx: "auto", px: { xs: 2, sm: 3, lg: 4 }, py: 4 }}>
    <Typography variant="overline" color="primary.main" fontWeight={800}>AUTOMATE / PDF TOOLS</Typography>
    <Typography variant="h4" component="h1" sx={{ mt: .5, mb: 1 }}>Batch processing</Typography>
    <Typography color="text.secondary" sx={{ mb: 3 }}>Apply the same operation and options to each PDF separately. Files are sent to the connected server.</Typography>
    <Card><CardContent><Stack spacing={2}>
      <TextField select label="Operation" value={toolId} disabled={running} onChange={(event) => { reset(true); setToolId(event.target.value); }}>
        {tools.map((item) => <MenuItem key={item.id} value={item.id}>{item.title}</MenuItem>)}
      </TextField>
      {tool.parameters?.map((parameter) => <ParameterField key={parameter.name} parameter={parameter} value={values[parameter.name]} disabled={running} onChange={(value) => { reset(true); setValues((current) => ({ ...current, [parameter.name]: value })); }} />)}
      <FileDropzone accept="application/pdf" multiple disabled={running} files={items.map((item) => item.file)} onChange={(files) => { reset(); setItems(files.map((file) => ({ file, status: "pending" }))); }} />
      {error && <Alert severity="error">{error}</Alert>}
      <Button variant="contained" disabled={running || !items.some((item) => item.status !== "done")} onClick={() => void run(items.flatMap((item, index) => item.status !== "done" ? [index] : []))}>{running ? "Processing…" : "Process remaining files"}</Button>
      {running && <Button disabled={cancelling} onClick={() => { setCancelling(true); abortRef.current?.abort(); }}>{cancelling ? "Cancelling…" : "Cancel"}</Button>}
    </Stack></CardContent></Card>
    <Stack spacing={2} sx={{ mt: 2 }}>
      {items.map((item, index) => <Card key={`${item.file.name}-${index}`}><CardContent>
        <Typography fontWeight={700}>{item.file.name}</Typography>
        <Typography variant="body2" color="text.secondary">{item.message || "Waiting"}</Typography>
        {item.status === "running" && <LinearProgress variant="determinate" value={item.progress ?? 0} sx={{ mt: 1 }} />}
        {item.status === "failed" && <Button disabled={running} onClick={() => void run([index])}>Retry this file</Button>}
        {item.blob && item.url && item.name && <><ResultPreview blob={item.blob} url={item.url} name={item.name} /><Button component="a" href={item.url} download={item.name} variant="contained" color="success" sx={{ mt: 2 }}>Download {item.name}</Button></>}
      </CardContent></Card>)}
    </Stack>
  </Box>;
}
