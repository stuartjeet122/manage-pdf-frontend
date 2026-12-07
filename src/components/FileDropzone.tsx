import { CloudUploadOutlined, DescriptionOutlined } from "@mui/icons-material";
import { Alert, Box, Button, Chip, Stack, Typography } from "@mui/material";
import { useRef, useState } from "react";

export type FileDropzoneProps = {
  accept?: string;
  multiple?: boolean;
  disabled?: boolean;
  files: File[];
  onChange: (files: File[]) => void;
};

export function FileDropzone({ accept, multiple = false, disabled = false, files, onChange }: FileDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");

  const setFiles = (selected: FileList | null) => {
    if (!selected?.length) return;
    const next = multiple ? Array.from(selected) : [selected[0]];
    if (accept && next.some((file) => !matchesAccept(file, accept))) {
      setError("One or more files are not supported by this tool.");
      return;
    }
    setError("");
    onChange(next);
  };

  return (
    <Box>
      <input
        ref={inputRef}
        hidden
        type="file"
        accept={accept}
        multiple={multiple}
        disabled={disabled}
        onChange={(event) => { setFiles(event.target.files); event.target.value = ""; }}
      />
      <Box
        onClick={() => { if (!disabled) inputRef.current?.click(); }}
        onDragEnter={(event) => { event.preventDefault(); if (!disabled) setDragging(true); }}
        onDragOver={(event) => event.preventDefault()}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => { event.preventDefault(); setDragging(false); if (!disabled) setFiles(event.dataTransfer.files); }}
        sx={{
          minHeight: 250,
          border: "2px dashed",
          borderColor: dragging ? "primary.main" : "divider",
          bgcolor: dragging ? "primary.light" : "background.default",
          borderRadius: 3,
          display: "grid",
          placeItems: "center",
          cursor: disabled ? "default" : "pointer",
          transition: "all 180ms ease",
          "&:hover": { borderColor: "primary.main", bgcolor: "primary.light" },
        }}
      >
        <Stack alignItems="center" spacing={1.25} px={3} textAlign="center">
          <Box sx={{ width: 58, height: 58, display: "grid", placeItems: "center", borderRadius: 3, bgcolor: "primary.light", color: "primary.main" }}><CloudUploadOutlined sx={{ fontSize: 30 }} /></Box>
          <Typography fontWeight={800}>Drop {multiple ? "files" : "a file"} here</Typography>
          <Typography variant="body2" color="text.secondary">or browse files on your device</Typography>
          <Button variant="contained" disabled={disabled} onClick={(event) => { event.stopPropagation(); inputRef.current?.click(); }}>Choose file{multiple ? "s" : ""}</Button>
        </Stack>
      </Box>
      {error && <Alert severity="error" sx={{ mt: 1.5 }}>{error}</Alert>}

      {files.length > 0 && (
        <Stack spacing={1} mt={2}>
          {files.map((file, index) => (
            <Chip
              key={`${file.name}-${index}`}
              icon={<DescriptionOutlined />}
              label={`${file.name} · ${formatBytes(file.size)}`}
              onDelete={disabled ? undefined : () => onChange(files.filter((_, fileIndex) => fileIndex !== index))}
              sx={{ justifyContent: "space-between", height: 44, borderRadius: 2, "& .MuiChip-label": { flex: 1, textAlign: "left" } }}
            />
          ))}
        </Stack>
      )}
    </Box>
  );
}

function matchesAccept(file: File, accept: string) {
  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();
  return accept.split(",").some((entry) => {
    const rule = entry.trim().toLowerCase();
    if (rule.startsWith(".")) return name.endsWith(rule);
    if (rule.endsWith("/*")) return type.startsWith(rule.slice(0, -1));
    return type === rule || (rule === "application/pdf" && name.endsWith(".pdf"));
  });
}

function formatBytes(bytes: number) {
  if (bytes === 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const unit = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return `${(bytes / 1024 ** unit).toFixed(unit === 0 ? 0 : 1)} ${units[unit]}`;
}
