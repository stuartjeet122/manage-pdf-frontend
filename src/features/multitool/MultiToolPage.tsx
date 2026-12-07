import { ArrowDownwardRounded, DeleteOutlineRounded, DownloadRounded } from "@mui/icons-material";
import { Alert, Box, Button, Card, CardContent, IconButton, MenuItem, Stack, TextField, Typography } from "@mui/material";
import { useEffect, useRef, useState } from "react";
import { FileDropzone } from "@/components/FileDropzone";
import { ResultPreview } from "@/components/ResultPreview";
import { serializeToolParameter, toolCatalog } from "@/features/tools/toolCatalog";
import { executeOperation } from "@/services/jobClient";
import { workflowStorage, SavedWorkflow } from "@/services/workflowStorage";
import { fileLibrary } from "@/services/fileLibrary";

export function MultiToolPage() {
  const [files, setFiles] = useState<File[]>([]);
  const [steps, setSteps] = useState<string[]>(["compress"]);
  const [message, setMessage] = useState("");
  const [downloadUrl, setDownloadUrl] = useState("");
  const [downloadName, setDownloadName] = useState("workflow-output.pdf");
  const [resultBlob, setResultBlob] = useState<Blob>();
  const [running, setRunning] = useState(false);
  const [workflowName, setWorkflowName] = useState("");
  const [savedWorkflows, setSavedWorkflows] = useState<SavedWorkflow[]>(() => workflowStorage.list());
  const abortRef = useRef<AbortController | undefined>(undefined);

  useEffect(() => () => { if (downloadUrl) URL.revokeObjectURL(downloadUrl); }, [downloadUrl]);
  useEffect(() => () => abortRef.current?.abort(), []);
  useEffect(() => { setDownloadUrl(""); setResultBlob(undefined); setMessage(""); }, [files, steps]);

  const runWorkflow = async () => {
    if (files.length === 0) {
      setMessage("Choose source files before building the workflow.");
      return;
    }
    if (steps.length === 0) {
      setMessage("Add at least one workflow step.");
      return;
    }
    if (files.length > 1 && steps[0] !== "merge") {
      setMessage("Use Merge PDF as the first step when selecting multiple files.");
      return;
    }

    setRunning(true);
    setMessage("");
    setDownloadUrl("");
    setResultBlob(undefined);
    abortRef.current = new AbortController();
    try {
      const workflowSteps = steps.map((step, index) => {
        const tool = toolCatalog.find((candidate) => candidate.id === step);
        if (!tool) throw new Error(`Unknown workflow step: ${step}`);
        if (tool.unavailableReason) throw new Error(`${tool.title}: ${tool.unavailableReason}`);
        if (tool.extraFile || tool.localOnly) throw new Error(`${tool.title} must be run from its tool page.`);
        if (tool.response && tool.response !== "pdf") throw new Error(`${tool.title} does not produce a PDF for the next workflow step.`);
        const missing = tool.parameters?.find((parameter) => parameter.required && (parameter.defaultValue === undefined || parameter.defaultValue === ""));
        if (missing) throw new Error(`${tool.title} requires ${missing.label}; run it from its tool page instead.`);
        if (tool.multiple && index > 0) throw new Error(`${tool.title} must be the first workflow step.`);
        return tool;
      });
      let currentFiles = files;
      const historyLimit = Number(localStorage.getItem("stirling-pdf-history-limit") ?? 10);
      const libraryRecord = await fileLibrary.save(files[0]);

      for (let index = 0; index < workflowSteps.length; index += 1) {
        const tool = workflowSteps[index];
        setMessage(`Running step ${index + 1} of ${steps.length}: ${tool.title}`);

        const formData = new FormData();
        currentFiles.forEach((file) => formData.append("fileInput", file));
        tool.parameters?.forEach((parameter) => {
          if (parameter.defaultValue !== undefined && parameter.defaultValue !== "") formData.append(parameter.name, serializeToolParameter(tool.id, parameter.name, parameter.defaultValue));
        });
        const result = await executeOperation(tool.endpoint, formData, { signal: abortRef.current.signal, responseType: "blob", onProgress: (progress, stage) => setMessage(`${stage || `Processing`} · ${progress}%`) });
        if (!result.blob) throw new Error(`Step ${index + 1} did not return a file.`);
        const blob = result.blob;
        if (blob.type && blob.type !== "application/pdf" && blob.type !== "application/octet-stream") throw new Error(`${tool.title} did not return a PDF.`);
        const name = `${files[0].name.replace(/\.[^.]+$/, "")}-step-${index + 1}.pdf`;
        await fileLibrary.addRevision(libraryRecord.id, blob, name, `Workflow: ${tool.title}`, historyLimit);
        currentFiles = [new File([blob], name, { type: blob.type })];
      }

      const url = URL.createObjectURL(currentFiles[0]);
      setDownloadUrl(url);
      setResultBlob(currentFiles[0]);
      setDownloadName(`${files[0].name.replace(/\.[^.]+$/, "")}-workflow.pdf`);
      setMessage("Workflow completed successfully.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "The workflow could not be completed.");
    } finally {
      setRunning(false);
    }
  };

  return (
    <Box sx={{ maxWidth: 1180, mx: "auto", px: { xs: 2, sm: 3, lg: 4 }, py: 4 }}>
      <Typography variant="overline" color="primary.main" fontWeight={800}>AUTOMATE / WORKFLOWS</Typography>
      <Typography variant="h4" component="h1" sx={{ mt: .5, mb: 1 }}>Multi-tool workflow</Typography>
      <Typography color="text.secondary" sx={{ mb: 3 }}>Chain PDF operations into one repeatable sequence. Files are sent to the server and processing history is saved in this browser.</Typography>
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", lg: "1fr 1fr" }, gap: 3 }}>
        <Card variant="outlined"><CardContent><Typography variant="h6" sx={{ mb: 2 }}>1. Files</Typography><FileDropzone accept="application/pdf" multiple disabled={running} files={files} onChange={setFiles} /></CardContent></Card>
        <Card variant="outlined"><CardContent><Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}><Typography variant="h6">2. Workflow</Typography><Button disabled={running} onClick={() => setSteps((current) => [...current, "compress"])}>Add step</Button></Stack>
          <Stack spacing={1.5}>
            {steps.map((step, index) => <Box key={`${step}-${index}`}><Stack direction="row" spacing={1} alignItems="center"><TextField select fullWidth disabled={running} label={`Step ${index + 1}`} value={step} onChange={(event) => setSteps((current) => current.map((value, stepIndex) => stepIndex === index ? event.target.value : value))}>{toolCatalog.map((tool) => <MenuItem key={tool.id} value={tool.id} disabled={Boolean(tool.unavailableReason || tool.extraFile || tool.localOnly)}>{tool.title}</MenuItem>)}</TextField><IconButton disabled={running} aria-label={`Remove step ${index + 1}`} onClick={() => setSteps((current) => current.filter((_, stepIndex) => stepIndex !== index))}><DeleteOutlineRounded /></IconButton></Stack>{index < steps.length - 1 && <ArrowDownwardRounded sx={{ display: "block", mx: "auto", my: 0.5, color: "text.disabled" }} />}</Box>)}
          </Stack>
          <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ mt: 2 }}>
            <TextField fullWidth disabled={running} label="Workflow name" value={workflowName} onChange={(event) => setWorkflowName(event.target.value)} />
            <Button disabled={running || steps.length === 0} variant="outlined" onClick={() => { try { workflowStorage.save(workflowName, steps); setSavedWorkflows(workflowStorage.list()); setWorkflowName(""); } catch (error) { setMessage(error instanceof Error ? error.message : "Unable to save workflow."); } }}>Save</Button>
          </Stack>
          {savedWorkflows.length > 0 && <TextField select fullWidth disabled={running} label="Saved workflow" value="" onChange={(event) => { const workflow = savedWorkflows.find((item) => item.id === event.target.value); if (workflow) setSteps(workflow.steps); }} sx={{ mt: 1.5 }}>{savedWorkflows.map((workflow) => <MenuItem key={workflow.id} value={workflow.id}>{workflow.name}</MenuItem>)}</TextField>}
          <Button fullWidth variant="contained" size="large" sx={{ mt: 3 }} onClick={runWorkflow} disabled={running}>{running ? "Processing…" : message && !downloadUrl ? "Retry workflow" : "Run workflow"}</Button>
          {running && <Button fullWidth sx={{ mt: 1 }} onClick={() => abortRef.current?.abort()}>Cancel</Button>}
          {message && <Alert severity={running || downloadUrl ? "info" : "error"} sx={{ mt: 2 }}>{message}</Alert>}
          {downloadUrl && resultBlob && <ResultPreview blob={resultBlob} url={downloadUrl} name={downloadName} />}
          {downloadUrl && <Button fullWidth variant="contained" color="success" size="large" startIcon={<DownloadRounded />} component="a" href={downloadUrl} download={downloadName} sx={{ mt: 1.5 }}>Download result</Button>}
        </CardContent></Card>
      </Box>
    </Box>
  );
}
