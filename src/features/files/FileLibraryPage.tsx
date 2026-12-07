import { DeleteOutlineRounded, DownloadRounded, FolderOpenRounded, HistoryRounded, RestoreRounded, UploadFileRounded } from "@mui/icons-material";
import { Accordion, AccordionDetails, AccordionSummary, Alert, Box, Button, Card, CardActions, CardContent, Checkbox, LinearProgress, MenuItem, Stack, TextField, Typography } from "@mui/material";
import { useEffect, useRef, useState } from "react";
import { fileLibrary, StorageUsage, StoredPdfFile } from "@/services/fileLibrary";

export function FileLibraryPage() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<StoredPdfFile[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const [storage, setStorage] = useState<StorageUsage>({ usage: 0, quota: 0 });
  const [historyLimit, setHistoryLimit] = useState(() => Number(localStorage.getItem("stirling-pdf-history-limit") ?? 10));

  const refresh = async () => {
    try {
      setFiles(await fileLibrary.list());
      setStorage(await fileLibrary.storageUsage());
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to load files.");
    }
  };

  useEffect(() => { void refresh(); }, []);

  const addFiles = async (selectedFiles: FileList | null) => {
    if (!selectedFiles) return;
    try {
      for (const file of Array.from(selectedFiles)) await fileLibrary.save(file);
      await refresh();
      setMessage(`${selectedFiles.length} file${selectedFiles.length === 1 ? "" : "s"} saved locally.`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to save files.");
    }
  };

  const download = (record: StoredPdfFile) => {
    const url = URL.createObjectURL(record.blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = record.name;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const deleteSelected = async () => {
    if (selected.length === 0) return;
    await fileLibrary.removeMany(selected);
    setSelected([]);
    await refresh();
  };

  const applyHistoryLimit = async (limit: number) => {
    setHistoryLimit(limit);
    localStorage.setItem("stirling-pdf-history-limit", String(limit));
    for (const file of files) await fileLibrary.pruneRevisions(file.id, limit);
    await refresh();
  };

  const revert = async (fileId: string, revisionId: string) => {
    await fileLibrary.revert(fileId, revisionId);
    await refresh();
  };

  const totalLibrarySize = files.reduce((total, file) => total + file.size + file.revisions.reduce((sum, revision) => sum + revision.size, 0), 0);
  const quotaPercent = storage.quota ? Math.min(100, (storage.usage / storage.quota) * 100) : 0;

  return (
    <Box sx={{ maxWidth: 1180, mx: "auto", px: { xs: 2, sm: 3, lg: 4 }, py: 4 }}>
      <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" alignItems={{ sm: "center" }} spacing={2} mb={3}>
        <Box><Typography variant="h4" component="h1">My files</Typography><Typography color="text.secondary">Browser library with reversible processing history.</Typography></Box>
        <Box>
          <input ref={inputRef} hidden type="file" multiple accept="application/pdf,.pdf,image/*" onChange={(event) => void addFiles(event.target.files)} />
          <Button variant="contained" startIcon={<UploadFileRounded />} onClick={() => inputRef.current?.click()}>Add files</Button>
        </Box>
      </Stack>

      {message && <Alert severity="info" sx={{ mb: 2 }}>{message}</Alert>}

      <Card variant="outlined" sx={{ mb: 3 }}>
        <CardContent>
          <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" spacing={2}>
            <Box>
              <Typography variant="subtitle2" fontWeight={800}>Local storage</Typography>
              <Typography variant="body2" color="text.secondary">Library size: {formatBytes(totalLibrarySize)} · Browser usage: {formatBytes(storage.usage)}</Typography>
              {storage.quota > 0 && <LinearProgress variant="determinate" value={quotaPercent} sx={{ mt: 1.5, maxWidth: 420 }} />}
            </Box>
            <TextField select size="small" label="Revision history" value={historyLimit} onChange={(event) => void applyHistoryLimit(Number(event.target.value))} sx={{ minWidth: 180 }}>
              <MenuItem value={0}>No history</MenuItem>
              <MenuItem value={3}>Keep 3 revisions</MenuItem>
              <MenuItem value={5}>Keep 5 revisions</MenuItem>
              <MenuItem value={10}>Keep 10 revisions</MenuItem>
              <MenuItem value={20}>Keep 20 revisions</MenuItem>
            </TextField>
          </Stack>
        </CardContent>
      </Card>

      {selected.length > 0 && <Stack direction="row" alignItems="center" spacing={1} mb={2}><Typography variant="body2" fontWeight={800}>{selected.length} selected</Typography><Button color="error" variant="contained" startIcon={<DeleteOutlineRounded />} onClick={() => void deleteSelected()}>Delete selected</Button><Button onClick={() => setSelected([])}>Clear selection</Button></Stack>}

      {files.length === 0 ? (
        <Card variant="outlined"><CardContent sx={{ py: 8, textAlign: "center" }}><FolderOpenRounded sx={{ fontSize: 52, color: "text.disabled", mb: 1 }} /><Typography fontWeight={800}>No saved files</Typography><Typography variant="body2" color="text.secondary">Add PDFs or generated outputs to keep them here.</Typography></CardContent></Card>
      ) : (
        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(2,1fr)", lg: "repeat(3,1fr)" }, gap: 2 }}>
          {files.map((record) => (
            <Card key={record.id} variant="outlined" sx={{ borderColor: selected.includes(record.id) ? "primary.main" : "divider" }}>
              <CardContent>
                <Stack direction="row" alignItems="flex-start" spacing={1}>
                  <Checkbox checked={selected.includes(record.id)} onChange={(event) => setSelected((current) => event.target.checked ? [...current, record.id] : current.filter((id) => id !== record.id))} inputProps={{ "aria-label": `Select ${record.name}` }} />
                  <TextField fullWidth label="File name" value={record.name} onChange={(event) => setFiles((current) => current.map((item) => item.id === record.id ? { ...item, name: event.target.value } : item))} onBlur={(event) => void fileLibrary.rename(record.id, event.target.value).then(refresh)} />
                </Stack>
                <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: "block" }}>{formatBytes(record.size)} · {record.revisions.length} revision{record.revisions.length === 1 ? "" : "s"}</Typography>

                {record.revisions.length > 0 && (
                  <Accordion disableGutters elevation={0} sx={{ mt: 1.5, border: "1px solid", borderColor: "divider", "&:before": { display: "none" } }}>
                    <AccordionSummary expandIcon={<HistoryRounded />}><Typography variant="body2" fontWeight={800}>History</Typography></AccordionSummary>
                    <AccordionDetails sx={{ p: 0 }}>
                      {[...record.revisions].reverse().map((revision) => (
                        <Stack key={revision.id} direction="row" alignItems="center" justifyContent="space-between" spacing={1} sx={{ px: 1.5, py: 1, borderTop: "1px solid", borderColor: "divider" }}>
                          <Box sx={{ minWidth: 0 }}><Typography variant="body2" fontWeight={700} noWrap>{revision.operation}</Typography><Typography variant="caption" color="text.secondary">{formatBytes(revision.size)} · {new Date(revision.createdAt).toLocaleString()}</Typography></Box>
                          <Stack direction="row">
                            <Button size="small" startIcon={<RestoreRounded />} onClick={() => void revert(record.id, revision.id)}>Revert</Button>
                            <Button size="small" color="error" aria-label={`Delete revision ${revision.operation}`} onClick={() => void fileLibrary.removeRevision(record.id, revision.id).then(refresh)}>Delete</Button>
                          </Stack>
                        </Stack>
                      ))}
                      <Box sx={{ p: 1.25, borderTop: "1px solid", borderColor: "divider" }}>
                        <Button fullWidth size="small" color="error" onClick={() => void fileLibrary.pruneRevisions(record.id, 0).then(refresh)}>Delete all history</Button>
                      </Box>
                    </AccordionDetails>
                  </Accordion>
                )}
              </CardContent>
              <CardActions>
                <Button size="small" startIcon={<DownloadRounded />} onClick={() => download(record)}>Download</Button>
                <Button size="small" color="error" startIcon={<DeleteOutlineRounded />} onClick={() => void fileLibrary.remove(record.id).then(refresh)}>Delete</Button>
              </CardActions>
            </Card>
          ))}
        </Box>
      )}
    </Box>
  );
}

function formatBytes(bytes: number) {
  if (bytes === 0) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  const unit = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return `${(bytes / 1024 ** unit).toFixed(unit ? 1 : 0)} ${units[unit]}`;
}
