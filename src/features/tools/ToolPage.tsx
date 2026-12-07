import { ArrowBackRounded, CheckCircleRounded, DownloadRounded, RefreshRounded } from "@mui/icons-material";
import {
  Alert,
  Box,
  Button,
  Checkbox,
  CircularProgress,
  FormControlLabel,
  LinearProgress,
  MenuItem,
  Stack,
  TextField,
  Typography,
  alpha,
} from "@mui/material";
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FileDropzone } from "@/components/FileDropzone";
import { ResultPreview } from "@/components/ResultPreview";
import { executeOperation } from "@/services/jobClient";
import { browserStorage } from "@/services/browserStorage";
import { endpointDiscovery } from "@/services/endpointDiscovery";
import { fileLibrary } from "@/services/fileLibrary";
import { serializeToolParameter, ToolDefinition, ToolParameter } from "./toolCatalog";

type ToolPageProps = { tool: ToolDefinition };

export function ToolPage({ tool }: ToolPageProps) {
  const navigate = useNavigate();
  const [files, setFiles] = useState<File[]>([]);
  const [extraFiles, setExtraFiles] = useState<File[]>([]);
  const [values, setValues] = useState<Record<string, string | number | boolean>>(() => {
    const defaults = Object.fromEntries((tool.parameters ?? []).map((parameter) => [parameter.name, parameter.defaultValue ?? ""]));
    const stored = browserStorage.getToolParameters(tool.id);
    for (const parameter of tool.parameters ?? []) {
      if (parameter.type === "password") delete stored[parameter.name];
      if (parameter.type === "select" && stored[parameter.name] !== undefined && !parameter.options?.includes(String(stored[parameter.name]))) delete stored[parameter.name];
    }
    return { ...defaults, ...stored };
  });
  const [status, setStatus] = useState<"idle" | "working" | "success" | "error">("idle");
  const [message, setMessage] = useState("");
  const [downloadUrl, setDownloadUrl] = useState<string>();
  const [downloadName, setDownloadName] = useState("");
  const [resultBlob, setResultBlob] = useState<Blob>();
  const [progress, setProgress] = useState(0);
  const abortRef = useRef<AbortController | undefined>(undefined);
  const [available, setAvailable] = useState<boolean | null | undefined>(undefined);

  useEffect(() => {
    let active = true;
    void endpointDiscovery.isAvailable(tool.endpoint).then((value) => { if (active) setAvailable(value); });
    return () => { active = false; };
  }, [tool.endpoint]);

  const missingRequired = useMemo(
    () => (tool.parameters ?? []).filter((parameter) => parameter.required && !String(values[parameter.name] ?? "").trim()),
    [tool.parameters, values],
  );

  useEffect(() => {
    browserStorage.recordRecentTool({ id: tool.id, route: tool.route, title: tool.title });
  }, [tool.id, tool.route, tool.title]);

  useEffect(() => {
    if (files.length > 0) browserStorage.recordRecentFiles(files);
  }, [files]);

  useEffect(() => {
    const passwords = new Set((tool.parameters ?? []).filter((parameter) => parameter.type === "password").map((parameter) => parameter.name));
    browserStorage.setToolParameters(tool.id, Object.fromEntries(Object.entries(values).filter(([name]) => !passwords.has(name))));
  }, [tool.id, tool.parameters, values]);

  useEffect(() => () => { if (downloadUrl) URL.revokeObjectURL(downloadUrl); }, [downloadUrl]);
  useEffect(() => () => abortRef.current?.abort(), []);

  const processFiles = async () => {
    if (files.length === 0) {
      setStatus("error");
      setMessage("Choose at least one file to continue.");
      return;
    }
    if (tool.extraFile && extraFiles.length === 0) {
      setStatus("error");
      setMessage(`Choose ${tool.extraFile.label.toLowerCase()} to continue.`);
      return;
    }
    if (missingRequired.length > 0) {
      setStatus("error");
      setMessage(`Complete ${missingRequired.map((parameter) => parameter.label).join(", ")}.`);
      return;
    }
    const invalidNumber = (tool.parameters ?? []).find((parameter) => {
      const value = values[parameter.name];
      return parameter.type === "number" && value !== "" && value !== undefined
        && (!Number.isFinite(Number(value)) || (parameter.min !== undefined && Number(value) < parameter.min) || (parameter.max !== undefined && Number(value) > parameter.max));
    });
    if (invalidNumber) {
      setStatus("error");
      setMessage(`Enter a valid value for ${invalidNumber.label}.`);
      return;
    }

    setStatus("working");
    setMessage("");
    setProgress(0);
    setDownloadUrl(undefined);
    setResultBlob(undefined);
    setDownloadName("");
    abortRef.current = new AbortController();
    try {
      const formData = new FormData();
      files.forEach((file) => formData.append("fileInput", file));
      if (tool.extraFile) {
        const field = tool.extraFile.name;
        extraFiles.forEach((file) => formData.append(field, file));
      }
      Object.entries(values).forEach(([name, value]) => {
        if (value !== "" && value !== undefined) formData.append(name, serializeToolParameter(tool.id, name, value));
      });

      const result = await executeOperation(tool.endpoint, formData, {
        responseType: tool.response === "json" || tool.response === "text" ? "text" : "blob",
        async: tool.response !== "zip",
        signal: abortRef.current.signal,
        onProgress: (value, stage) => {
          setProgress(value);
          if (stage) setMessage(stage);
        },
      });

      if (tool.response === "json" || tool.response === "text") {
        const text = typeof result.data === "string" ? result.data : JSON.stringify(result.data, null, 2);
        const blob = new Blob([text], { type: tool.response === "json" ? "application/json" : "text/plain" });
        setResultBlob(blob);
        setDownloadUrl(URL.createObjectURL(blob));
        setDownloadName(result.fileName || buildOutputName(files, tool, blob.type));
        setStatus("success");
        return;
      }

      if (!result.blob) throw new Error("The server did not return a downloadable file.");
      const outputName = result.fileName || buildOutputName(files, tool, result.blob.type);
      const historyLimit = Number(localStorage.getItem("stirling-pdf-history-limit") ?? 10);
      try {
        const original = await fileLibrary.save(files[0]);
        await fileLibrary.addRevision(original.id, result.blob, outputName, tool.title, historyLimit);
      } catch (error) {
        console.error("Unable to save processing history:", error);
      }
      const url = URL.createObjectURL(result.blob);
      setResultBlob(result.blob);
      setDownloadUrl(url);
      setDownloadName(outputName);
      setStatus("success");
    } catch (error: unknown) {
      if (abortRef.current?.signal.aborted) {
        setStatus(error instanceof Error && error.message.startsWith("Could not cancel") ? "error" : "idle");
        setMessage(error instanceof Error ? error.message : "The operation was aborted.");
      } else {
        setStatus("error");
        setMessage(error instanceof Error ? error.message : "The operation could not be completed.");
      }
    }
  };

  return (
    <Box sx={{ maxWidth: 1180, mx: "auto", px: { xs: 2, sm: 3, lg: 4 }, py: { xs: 2.5, md: 4 } }}>
      <Button startIcon={<ArrowBackRounded />} onClick={() => navigate("/")} sx={{ mb: 2, px: 0 }} color="inherit">
        All tools
      </Button>

      <Typography variant="overline" sx={{ fontWeight: 800, letterSpacing: ".1em", color: "primary.main" }}>{tool.category} / PDF TOOLS</Typography>
      <Typography variant="h4" component="h1" sx={{ mt: .5, mb: 0.75 }}>{tool.title}</Typography>
      <Typography color="text.secondary" sx={{ mb: 4 }}>{tool.description}</Typography>

      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", lg: "minmax(0, 1.4fr) minmax(300px, 0.7fr)" }, gap: 3, alignItems: "start" }}>
        <Box sx={{ p: { xs: 2, sm: 3 }, borderRadius: 3, border: "1px solid", borderColor: "divider", bgcolor: "background.paper" }}>
          <Typography variant="h6">Choose your file{tool.multiple ? "s" : ""}</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: .5, mb: 2.5 }}>Select {tool.multiple ? "the files you want to work with" : "a file from your device"} to get started.</Typography>
          <FileDropzone accept={tool.accept} multiple={tool.multiple} disabled={status === "working"} files={files} onChange={(next) => { setFiles(next); setDownloadUrl(undefined); setResultBlob(undefined); setStatus("idle"); setMessage(""); }} />
          {tool.extraFile && <Box sx={{ mt: 3 }}><Typography variant="h6" sx={{ mb: 2 }}>Choose {tool.extraFile.label}</Typography><FileDropzone accept={tool.extraFile.accept} multiple={tool.extraFile.multiple} disabled={status === "working"} files={extraFiles} onChange={(next) => { setExtraFiles(next); setDownloadUrl(undefined); setResultBlob(undefined); setStatus("idle"); setMessage(""); }} /></Box>}
          <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 2 }}>Files are sent to the connected server for processing.</Typography>
        </Box>

        <Stack spacing={2}>
          <Box sx={{ p: { xs: 2, sm: 3 }, borderRadius: 3, border: "1px solid", borderColor: "divider", bgcolor: "background.paper" }}>
            <Typography variant="h6" sx={{ mb: .5 }}>Options</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>Configure this operation before processing.</Typography>
            {(tool.parameters?.length ?? 0) === 0 ? (
              <Typography variant="body2" color="text.secondary">No additional options are required.</Typography>
            ) : (
              <Stack spacing={2}>
                {tool.parameters?.map((parameter) => (
                  <ParameterField
                    key={parameter.name}
                    parameter={parameter}
                    value={values[parameter.name]}
                    disabled={status === "working"}
                    onChange={(value) => { setValues((current) => ({ ...current, [parameter.name]: value })); setDownloadUrl(undefined); setResultBlob(undefined); setStatus("idle"); setMessage(""); }}
                  />
                ))}
              </Stack>
            )}
          </Box>

          <Box sx={{ p: { xs: 2, sm: 3 }, borderRadius: 3, bgcolor: (theme) => alpha(theme.palette.primary.main, 0.05), border: "1px solid", borderColor: (theme) => alpha(theme.palette.primary.main, 0.18) }}>
            <Typography variant="h6" sx={{ mb: .5 }}>Ready to process?</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>{files.length ? `${files.length} file${files.length === 1 ? "" : "s"} selected` : "Choose a file to continue."}</Typography>
            {(tool.unavailableReason || available === false || available === null) && <Alert severity="warning" sx={{ mb: 1.5 }}>{tool.unavailableReason || (available === null ? "Unable to check server availability. Processing may fail until the server is reachable." : "This operation is unavailable on the connected server.")}</Alert>}
            {status === "success" && downloadUrl && (
              <Alert severity="success" icon={<CheckCircleRounded />} sx={{ mb: 1.5 }}>Your file is ready.</Alert>
            )}
            {status === "success" && !downloadUrl && <Alert severity="success" icon={<CheckCircleRounded />} sx={{ mb: 1.5 }}><Typography component="pre" sx={{ whiteSpace: "pre-wrap", fontFamily: "inherit", m: 0 }}>{message}</Typography></Alert>}

            <Stack direction={{ xs: "column", sm: "row" }} spacing={1.25}>
              <Button
                fullWidth
                variant="contained"
                size="large"
                startIcon={status === "working" ? <CircularProgress size={18} color="inherit" /> : <RefreshRounded />}
                disabled={status === "working" || files.length === 0 || (Boolean(tool.extraFile) && extraFiles.length === 0) || available === false || Boolean(tool.unavailableReason)}
                onClick={processFiles}
              >
                {status === "working" ? "Processing" : status === "error" ? "Retry" : "Process file"}
              </Button>
            </Stack>

            {status === "working" && <Box sx={{ mt: 2, mb: 1.5 }}><LinearProgress variant="determinate" value={progress} /><Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: "block" }}>{message || `Processing ${progress}%`}</Typography></Box>}
            {status === "working" && (
              <Button fullWidth variant="outlined" color="inherit" size="large" onClick={() => abortRef.current?.abort()}>
                Cancel
              </Button>
            )}
            {status === "error" && <Alert severity="error" sx={{ mb: 1.5 }}>{message}</Alert>}
            {status === "idle" && message && <Alert severity="info" sx={{ mt: 1.5 }}>{message}</Alert>}
            {downloadUrl && resultBlob && <ResultPreview blob={resultBlob} url={downloadUrl} name={downloadName} />}
            {downloadUrl && <Button fullWidth variant="contained" color="success" size="large" startIcon={<DownloadRounded />} component="a" href={downloadUrl} download={downloadName} sx={{ mt: 2 }}>Download</Button>}
          </Box>
        </Stack>
      </Box>
    </Box>
  );
}

export function ParameterField({ parameter, value, onChange, disabled }: { parameter: ToolParameter; value: string | number | boolean | undefined; onChange: (value: string | number | boolean) => void; disabled: boolean }) {
  if (parameter.type === "boolean") {
    return <FormControlLabel disabled={disabled} control={<Checkbox checked={Boolean(value)} onChange={(event) => onChange(event.target.checked)} />} label={parameter.label} />;
  }
  if (parameter.type === "select") {
    return <TextField select fullWidth disabled={disabled} label={parameter.label} value={value ?? ""} onChange={(event) => onChange(event.target.value)}>
      {parameter.options?.map((option) => <MenuItem key={option} value={option}>{option}</MenuItem>)}
    </TextField>;
  }
  return <TextField
    fullWidth
    disabled={disabled}
    type={parameter.type === "number" ? "number" : parameter.type === "password" ? "password" : "text"}
    label={parameter.label}
    value={value ?? ""}
    required={parameter.required}
    inputProps={{ min: parameter.min, max: parameter.max }}
    onChange={(event) => onChange(parameter.type === "number" && event.target.value !== "" ? Number(event.target.value) : event.target.value)}
  />;
}

function buildOutputName(files: File[], tool: ToolDefinition, contentType?: string) {
  const base = files[0]?.name?.replace(/\.[^.]+$/, "") || "document";
  const extension = tool.response === "json" ? "json" : tool.response === "text" ? ({ "pdf-xml": "xml", "pdf-csv": "csv", "pdf-markdown": "md" }[tool.id] ?? "txt") : contentType?.includes("zip") || tool.response === "zip" ? "zip" : contentType?.includes("pdf") ? "pdf" : "txt";
  const preference = browserStorage.getPreferences().downloadName;
  return preference === "tool" ? `${base}-${tool.id}.${extension}` : `${base}.${extension}`;
}
