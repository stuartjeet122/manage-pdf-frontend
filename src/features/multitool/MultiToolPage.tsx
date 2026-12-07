import { ArrowDownwardRounded, DeleteOutlineRounded, DownloadRounded } from "@mui/icons-material";
import { Box, Button, Card, CardContent, IconButton, MenuItem, Stack, TextField, Typography } from "@mui/material";
import { useEffect, useState } from "react";
import { FileDropzone } from "@/components/FileDropzone";
import { toolCatalog } from "@/features/tools/toolCatalog";
import { executeOperation } from "@/services/jobClient";
import { workflowStorage, SavedWorkflow } from "@/services/workflowStorage";
import { fileLibrary } from "@/services/fileLibrary";

export function MultiToolPage() {
  const [files, setFiles] = useState<File[]>([]);
  const [steps, setSteps] = useState<string[]>(["merge", "compress"]);
  const [message, setMessage] = useState("");
  const [downloadUrl, setDownloadUrl] = useState("");
  const [downloadName, setDownloadName] = useState("workflow-output.pdf");
  const [running, setRunning] = useState(false);
  const [workflowName, setWorkflowName] = useState("");
  const [savedWorkflows, setSavedWorkflows] = useState<SavedWorkflow[]>(() => workflowStorage.list());

  useEffect(() => () => { if (downloadUrl) URL.revokeObjectURL(downloadUrl); }, [downloadUrl]);

  const runWorkflow = async () => {
    if (files.length === 0) {
      setMessage("Choose source files before building the workflow.");
      return;
    }
    if (steps.length === 0) {
      setMessage("Add at least one workflow step.");
      return;
    }

    setRunning(true);
    setMessage("");
    setDownloadUrl("");
    try {
      let currentFiles = files;
      const historyLimit = Number(localStorage.getItem("stirling-pdf-history-limit") ?? 10);
      const libraryRecord = await fileLibrary.save(files[0]);

      for (let index = 0; index < steps.length; index += 1) {
        const tool = toolCatalog.find((candidate) => candidate.id === steps[index]);
        if (!tool) throw new Error(`Unknown workflow step: ${steps[index]}`);
        if (tool.response && tool.response !== "pdf") throw new Error(`${tool.title} does not produce a PDF for the next workflow step.`);
        const missing = tool.parameters?.find((parameter) => parameter.required && (parameter.defaultValue === undefined || parameter.defaultValue === ""));
        if (missing) throw new Error(`${tool.title} requires ${missing.label}; run it from its tool page instead.`);
        setMessage(`Running step ${index + 1} of ${steps.length}: ${tool.title}`);

        const formData = new FormData();
        currentFiles.forEach((file) => formData.append("fileInput", file));
        tool.parameters?.forEach((parameter) => {
          if (parameter.defaultValue !== undefined && parameter.defaultValue !== "") formData.append(parameter.name, String(parameter.defaultValue));
        });
        const result = await executeOperation(tool.endpoint, formData, { responseType: "blob", onProgress: (progress, stage) => setMessage(`${stage || `Processing`} · ${progress}%`) });
        if (!result.blob) throw new Error(`Step ${index + 1} did not return a file.`);
        const blob = result.blob;
        if (blob.type && blob.type !== "application/pdf" && blob.type !== "application/octet-stream") throw new Error(`${tool.title} did not return a PDF.`);
        const name = `${files[0].name.replace(/\.[^.]+$/, "")}-step-${index + 1}.pdf`;
        await fileLibrary.addRevision(libraryRecord.id, blob, name, `Workflow: ${tool.title}`, historyLimit);
        currentFiles = [new File([blob], name, { type: blob.type })];
      }

      const url = URL.createObjectURL(currentFiles[0]);
      setDownloadUrl(url);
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
      <Typography variant="h4" component="h1" sx={{ mb: 1 }}>Multi-tool workflow</Typography>
      <Typography color="text.secondary" sx={{ mb: 3 }}>Chain PDF operations into one repeatable sequence.</Typography>
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", lg: "1fr 1fr" }, gap: 3 }}>
        <Card variant="outlined"><CardContent><Typography variant="h6" sx={{ mb: 2 }}>1. Files</Typography><FileDropzone accept="application/pdf" multiple files={files} onChange={setFiles} /></CardContent></Card>
        <Card variant="outlined"><CardContent><Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}><Typography variant="h6">2. Workflow</Typography><Button onClick={() => setSteps((current) => [...current, "merge"])}>Add step</Button></Stack>
          <Stack spacing={1.5}>
            {steps.map((step, index) => <Box key={`${step}-${index}`}><Stack direction="row" spacing={1} alignItems="center"><TextField select fullWidth label={`Step ${index + 1}`} value={step} onChange={(event) => setSteps((current) => current.map((value, stepIndex) => stepIndex === index ? event.target.value : value))}>{toolCatalog.map((tool) => <MenuItem key={tool.id} value={tool.id}>{tool.title}</MenuItem>)}</TextField><IconButton aria-label="Remove step" onClick={() => setSteps((current) => current.filter((_, stepIndex) => stepIndex !== index))}><DeleteOutlineRounded /></IconButton></Stack>{index < steps.length - 1 && <ArrowDownwardRounded sx={{ display: "block", mx: "auto", my: 0.5, color: "text.disabled" }} />}</Box>)}
          </Stack>
          <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ mt: 2 }}>
            <TextField fullWidth label="Workflow name" value={workflowName} onChange={(event) => setWorkflowName(event.target.value)} />
            <Button variant="outlined" onClick={() => { workflowStorage.save(workflowName, steps); setSavedWorkflows(workflowStorage.list()); setWorkflowName(""); }}>Save</Button>
          </Stack>
          {savedWorkflows.length > 0 && <TextField select fullWidth label="Saved workflow" value="" onChange={(event) => { const workflow = savedWorkflows.find((item) => item.id === event.target.value); if (workflow) setSteps(workflow.steps); }} sx={{ mt: 1.5 }}>{savedWorkflows.map((workflow) => <MenuItem key={workflow.id} value={workflow.id}>{workflow.name}</MenuItem>)}</TextField>}
          <Button fullWidth variant="contained" size="large" sx={{ mt: 3 }} onClick={runWorkflow} disabled={running}>{running ? "Processing…" : "Run workflow"}</Button>
          {downloadUrl && <Button fullWidth variant="contained" color="success" size="large" startIcon={<DownloadRounded />} component="a" href={downloadUrl} download={downloadName} sx={{ mt: 1.5 }}>Download result</Button>}
          {message && <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>{message}</Typography>}
        </CardContent></Card>
      </Box>
    </Box>
  );
}
