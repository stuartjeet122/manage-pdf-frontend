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
import { executeOperation } from "@/services/jobClient";
import { browserStorage } from "@/services/browserStorage";
import { endpointDiscovery } from "@/services/endpointDiscovery";
import { fileLibrary } from "@/services/fileLibrary";
import { ToolDefinition, ToolParameter } from "./toolCatalog";

type ToolPageProps = { tool: ToolDefinition };

export function ToolPage({ tool }: ToolPageProps) {
  const navigate = useNavigate();
  const [files, setFiles] = useState<File[]>([]);
  const [values, setValues] = useState<Record<string, string | number | boolean>>(() => {
    const defaults = Object.fromEntries((tool.parameters ?? []).map((parameter) => [parameter.name, parameter.defaultValue ?? ""]));
    const stored = browserStorage.getToolParameters(tool.id);
    for (const parameter of tool.parameters ?? []) {
      if (parameter.type === "password") delete stored[parameter.name];
    }
    return { ...defaults, ...stored };
  });
  const [status, setStatus] = useState<"idle" | "working" | "success" | "error">("idle");
  const [message, setMessage] = useState("");
  const [downloadUrl, setDownloadUrl] = useState<string>();
  const [downloadName, setDownloadName] = useState("");
  const [progress, setProgress] = useState(0);
  const abortRef = useRef<AbortController | undefined>(undefined);
  const [available, setAvailable] = useState(true);

  useEffect(() => {
    void endpointDiscovery.isAvailable(tool.endpoint).then(setAvailable);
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
    setDownloadName("");
    abortRef.current = new AbortController();
    try {
      const formData = new FormData();
      files.forEach((file) => formData.append("fileInput", file));
      Object.entries(values).forEach(([name, value]) => {
        if (value !== "" && value !== undefined) formData.append(name, String(value));
      });

      const result = await executeOperation(tool.endpoint, formData, {
        responseType: tool.response === "json" || tool.response === "text" ? "text" : "blob",
        signal: abortRef.current.signal,
        onProgress: (value, stage) => {
          setProgress(value);
          if (stage) setMessage(stage);
        },
      });

      if (tool.response === "json" || tool.response === "text") {
        setDownloadUrl(undefined);
        setDownloadName("");
        setMessage(typeof result.data === "string" ? result.data : JSON.stringify(result.data, null, 2));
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
      setDownloadUrl(url);
      setDownloadName(outputName);
      setStatus("success");
    } catch (error: unknown) {
      if (abortRef.current?.signal.aborted) {
        setStatus("idle");
        setMessage("The operation was aborted.");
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

      <Typography variant="h4" component="h1" sx={{ mb: 0.75 }}>{tool.title}</Typography>
      <Typography color="text.secondary" sx={{ mb: 3 }}>{tool.description}</Typography>

      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", lg: "minmax(0, 1.35fr) minmax(300px, 0.65fr)" }, gap: 3, alignItems: "start" }}>
        <Box sx={(theme) => ({ p: { xs: 2, sm: 3 }, borderRadius: 3, border: "1px solid", borderColor: "divider", bgcolor: "background.paper" })}>
          <Typography variant="h6" sx={{ mb: 2 }}>1. Choose file{tool.multiple ? "s" : ""}</Typography>
          <FileDropzone accept={tool.accept} multiple={tool.multiple} files={files} onChange={setFiles} />
        </Box>

        <Stack spacing={2}>
          <Box sx={{ p: { xs: 2, sm: 3 }, borderRadius: 3, border: "1px solid", borderColor: "divider", bgcolor: "background.paper" }}>
            <Typography variant="h6" sx={{ mb: 2 }}>2. Options</Typography>
            {(tool.parameters?.length ?? 0) === 0 ? (
              <Typography variant="body2" color="text.secondary">No additional options are required.</Typography>
            ) : (
              <Stack spacing={2}>
                {tool.parameters?.map((parameter) => (
                  <ParameterField
                    key={parameter.name}
                    parameter={parameter}
                    value={values[parameter.name]}
                    onChange={(value) => setValues((current) => ({ ...current, [parameter.name]: value }))}
                  />
                ))}
              </Stack>
            )}
          </Box>

          <Box sx={{ p: { xs: 2, sm: 3 }, borderRadius: 3, bgcolor: (theme) => alpha(theme.palette.primary.main, 0.05), border: "1px solid", borderColor: (theme) => alpha(theme.palette.primary.main, 0.18) }}>
            <Typography variant="h6" sx={{ mb: 1.5 }}>3. Process</Typography>
            {!available && <Alert severity="warning" sx={{ mb: 1.5 }}>This operation is unavailable on the connected server.</Alert>}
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
                disabled={status === "working" || files.length === 0 || !available}
                onClick={processFiles}
              >
                {status === "working" ? "Processing" : "Process file"}
              </Button>
              {downloadUrl && (
                <Button fullWidth variant="contained" color="success" size="large" startIcon={<DownloadRounded />} component="a" href={downloadUrl} download={downloadName}>
                  Download
                </Button>
              )}
            </Stack>

            {status === "working" && <Box sx={{ mb: 1.5 }}><LinearProgress variant="determinate" value={progress} /><Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: "block" }}>{message || `Processing ${progress}%`}</Typography></Box>}
            {status === "working" && (
              <Button fullWidth variant="outlined" color="inherit" size="large" onClick={() => abortRef.current?.abort()}>
                Cancel
              </Button>
            )}
            {status === "error" && <Alert severity="error" sx={{ mb: 1.5 }}>{message}</Alert>}
          </Box>
        </Stack>
      </Box>
    </Box>
  );
}

function ParameterField({ parameter, value, onChange }: { parameter: ToolParameter; value: string | number | boolean | undefined; onChange: (value: string | number | boolean) => void }) {
  if (parameter.type === "boolean") {
    return <FormControlLabel control={<Checkbox checked={Boolean(value)} onChange={(event) => onChange(event.target.checked)} />} label={parameter.label} />;
  }
  if (parameter.type === "select") {
    return <TextField select fullWidth label={parameter.label} value={value ?? ""} onChange={(event) => onChange(event.target.value)}>
      {parameter.options?.map((option) => <MenuItem key={option} value={option}>{option}</MenuItem>)}
    </TextField>;
  }
  return <TextField
    fullWidth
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
  const extension = contentType?.includes("zip") || tool.response === "zip" ? "zip" : contentType?.includes("pdf") ? "pdf" : "txt";
  const preference = browserStorage.getPreferences().downloadName;
  return preference === "tool" ? `${base}-${tool.id}.${extension}` : `${base}.${extension}`;
}
