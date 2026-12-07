import { CloudUploadOutlined, DescriptionOutlined } from "@mui/icons-material";
import { Box, Button, Chip, Stack, Typography } from "@mui/material";
import { useRef, useState } from "react";

export type FileDropzoneProps = {
  accept?: string;
  multiple?: boolean;
  files: File[];
  onChange: (files: File[]) => void;
};

export function FileDropzone({ accept, multiple = false, files, onChange }: FileDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const setFiles = (selected: FileList | null) => {
    if (!selected?.length) return;
    onChange(multiple ? Array.from(selected) : [selected[0]]);
  };

  return (
    <Box>
      <input
        ref={inputRef}
        hidden
        type="file"
        accept={accept}
        multiple={multiple}
        onChange={(event) => { setFiles(event.target.files); event.target.value = ""; }}
      />
      <Box
        role="button"
        tabIndex={0}
        onKeyDown={(event) => {
          if (event.target === event.currentTarget && (event.key === "Enter" || event.key === " ")) { event.preventDefault(); inputRef.current?.click(); }
        }}
        onClick={() => inputRef.current?.click()}
        onDragEnter={(event) => { event.preventDefault(); setDragging(true); }}
        onDragOver={(event) => event.preventDefault()}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => { event.preventDefault(); setDragging(false); setFiles(event.dataTransfer.files); }}
        sx={{
          minHeight: 190,
          border: "2px dashed",
          borderColor: dragging ? "primary.main" : "divider",
          bgcolor: dragging ? "primary.light" : "grey.50",
          borderRadius: 3,
          display: "grid",
          placeItems: "center",
          cursor: "pointer",
          transition: "all 180ms ease",
          "&:hover": { borderColor: "primary.main", bgcolor: "primary.light" },
        }}
      >
        <Stack alignItems="center" spacing={1.25} px={3} textAlign="center">
          <CloudUploadOutlined sx={{ fontSize: 44, color: "primary.main" }} />
          <Typography fontWeight={800}>Drop {multiple ? "files" : "a file"} here</Typography>
          <Typography variant="body2" color="text.secondary">or choose from your device</Typography>
          <Button variant="contained" onClick={(event) => { event.stopPropagation(); inputRef.current?.click(); }}>Choose file{multiple ? "s" : ""}</Button>
        </Stack>
      </Box>

      {files.length > 0 && (
        <Stack spacing={1} mt={2}>
          {files.map((file, index) => (
            <Chip
              key={`${file.name}-${index}`}
              icon={<DescriptionOutlined />}
              label={`${file.name} · ${formatBytes(file.size)}`}
              onDelete={() => onChange(files.filter((_, fileIndex) => fileIndex !== index))}
              sx={{ justifyContent: "space-between", height: 44, borderRadius: 2, "& .MuiChip-label": { flex: 1, textAlign: "left" } }}
            />
          ))}
        </Stack>
      )}
    </Box>
  );
}

function formatBytes(bytes: number) {
  if (bytes === 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const unit = Math.floor(Math.log(bytes) / Math.log(1024));
  return `${(bytes / 1024 ** unit).toFixed(unit === 0 ? 0 : 1)} ${units[unit]}`;
}
