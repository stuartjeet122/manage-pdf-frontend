import { DeleteOutlineRounded, DownloadRounded, FolderOpenRounded, HistoryRounded, RestoreRounded, UploadFileRounded } from "@mui/icons-material";
import { Accordion, AccordionDetails, AccordionSummary, Alert, Box, Button, Card, CardActions, CardContent, Checkbox, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle, LinearProgress, MenuItem, Stack, TextField, Typography } from "@mui/material";
import { useEffect, useRef, useState } from "react";
import { fileLibrary, StorageUsage, StoredPdfFile } from "@/services/fileLibrary";

export function FileLibraryPage() {
  const inputRef = useRef<HTMLInputElement>(null);
  const originalName = useRef("");
  const [files, setFiles] = useState<StoredPdfFile[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState<"info" | "error">("info");
  const [confirmation, setConfirmation] = useState<{ description: string; action: () => Promise<void> }>();
  const [busy, setBusy] = useState(false);
  const [storage, setStorage] = useState<StorageUsage>({ usage: 0, quota: 0 });
  const [historyLimit, setHistoryLimit] = useState(() => Number(localStorage.getItem("stirling-pdf-history-limit") ?? 10));

  const refresh = async () => {
    try {
      setFiles(await fileLibrary.list());
      setStorage(await fileLibrary.storageUsage());
    } catch (error) {
      setMessageType("error");
      setMessage(error instanceof Error ? error.message : "Unable to load files.");
    }
  };

  useEffect(() => { void refresh(); }, []);

  const runAction = async (action: () => Promise<void>) => {
    setBusy(true);
    setMessage("");
    try {
      await action();
      await refresh();
    } catch (error) {
      setMessageType("error");
      setMessage(error instanceof Error ? error.message : "Unable to update the file library.");
      await refresh();
    } finally {
      setBusy(false);
    }
  };

  const addFiles = async (selectedFiles: File[]) => {
    if (!selectedFiles.length) return;
    await runAction(async () => {
      for (const file of selectedFiles) await fileLibrary.save(file);
    });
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
  };

  const applyHistoryLimit = async (limit: number) => {
    for (const file of files) await fileLibrary.pruneRevisions(file.id, limit);
    localStorage.setItem("stirling-pdf-history-limit", String(limit));
    setHistoryLimit(limit);
  };

  const totalLibrarySize = files.reduce((total, file) => total + file.size + file.revisions.reduce((sum, revision) => sum + revision.size, 0), 0);
  const quotaPercent = storage.quota ? Math.min(100, (storage.usage / storage.quota) * 100) : 0;

  return (
    <Box sx={{ maxWidth: 1180, mx: "auto", px: { xs: 2, sm: 3, lg: 4 }, py: 4 }}>
      <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" alignItems={{ sm: "center" }} spacing={2} mb={3}>
        <Box><Typography variant="overline" color="primary.main" fontWeight={800}>YOUR LIBRARY</Typography><Typography variant="h4" component="h1">My files</Typography><Typography color="text.secondary">Saved in this browser, with optional revision history.</Typography></Box>
        <Box>
          <input ref={inputRef} hidden type="file" multiple accept="application/pdf,.pdf,image/*" onChange={(event) => { const selectedFiles = Array.from(event.target.files ?? []); event.target.value = ""; void addFiles(selectedFiles); }} />
          <Button variant="contained" disabled={busy} startIcon={<UploadFileRounded />} onClick={() => inputRef.current?.click()}>Add files</Button>
        </Box>
      </Stack>

      {message && <Alert severity={messageType} sx={{ mb: 2 }}>{message}</Alert>}

      <Card variant="outlined" sx={{ mb: 3 }}>
        <CardContent>
          <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" spacing={2}>
            <Box>
              <Typography variant="subtitle2" fontWeight={800}>Local storage</Typography>
              <Typography variant="body2" color="text.secondary">Library size: {formatBytes(totalLibrarySize)} · Browser usage: {formatBytes(storage.usage)}</Typography>
              {storage.quota > 0 && <LinearProgress variant="determinate" value={quotaPercent} sx={{ mt: 1.5, maxWidth: 420 }} />}
            </Box>
            <TextField select size="small" label="Revision history" value={historyLimit} disabled={busy} onChange={(event) => {
              const limit = Number(event.target.value);
              if (files.some((file) => file.revisions.length > limit)) setConfirmation({ description: `This permanently deletes revisions beyond the new limit of ${limit}.`, action: () => applyHistoryLimit(limit) });
              else void runAction(() => applyHistoryLimit(limit));
            }} sx={{ minWidth: 180 }}>
              <MenuItem value={0}>No history</MenuItem>
              <MenuItem value={3}>Keep 3 revisions</MenuItem>
              <MenuItem value={5}>Keep 5 revisions</MenuItem>
              <MenuItem value={10}>Keep 10 revisions</MenuItem>
              <MenuItem value={20}>Keep 20 revisions</MenuItem>
            </TextField>
          </Stack>
        </CardContent>
      </Card>

      {selected.length > 0 && <Stack direction="row" alignItems="center" spacing={1} mb={2}><Typography variant="body2" fontWeight={800}>{selected.length} selected</Typography><Button disabled={busy} color="error" variant="contained" startIcon={<DeleteOutlineRounded />} onClick={() => setConfirmation({ description: `Permanently delete ${selected.length} selected file(s) and their history from this browser?`, action: deleteSelected })}>Delete selected</Button><Button disabled={busy} onClick={() => setSelected([])}>Clear selection</Button></Stack>}

      {files.length === 0 ? (
        <Card variant="outlined"><CardContent sx={{ py: 8, textAlign: "center" }}><FolderOpenRounded sx={{ fontSize: 52, color: "text.disabled", mb: 1 }} /><Typography fontWeight={800}>No saved files</Typography><Typography variant="body2" color="text.secondary">Add PDFs or generated outputs to keep them here.</Typography></CardContent></Card>
      ) : (
        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(2,1fr)", lg: "repeat(3,1fr)" }, gap: 2 }}>
          {files.map((record) => (
            <Card key={record.id} variant="outlined" sx={{ borderColor: selected.includes(record.id) ? "primary.main" : "divider" }}>
              <CardContent>
                <Stack direction="row" alignItems="flex-start" spacing={1}>
                  <Checkbox disabled={busy} checked={selected.includes(record.id)} onChange={(event) => setSelected((current) => event.target.checked ? [...current, record.id] : current.filter((id) => id !== record.id))} inputProps={{ "aria-label": `Select ${record.name}` }} />
                  <TextField fullWidth disabled={busy} label="File name" value={record.name} onFocus={() => { originalName.current = record.name; }} onChange={(event) => setFiles((current) => current.map((item) => item.id === record.id ? { ...item, name: event.target.value } : item))} onBlur={(event) => { if (event.target.value !== originalName.current) void runAction(() => fileLibrary.rename(record.id, event.target.value)); }} />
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
                            <Button disabled={busy} size="small" startIcon={<RestoreRounded />} onClick={() => void runAction(async () => { await fileLibrary.revert(record.id, revision.id); })}>Revert</Button>
                            <Button disabled={busy} size="small" color="error" aria-label={`Delete revision ${revision.operation}`} onClick={() => setConfirmation({ description: "Permanently delete this revision?", action: () => fileLibrary.removeRevision(record.id, revision.id) })}>Delete</Button>
                          </Stack>
                        </Stack>
                      ))}
                      <Box sx={{ p: 1.25, borderTop: "1px solid", borderColor: "divider" }}>
                        <Button fullWidth disabled={busy} size="small" color="error" onClick={() => setConfirmation({ description: `Permanently delete all revisions of ${record.name}?`, action: () => fileLibrary.pruneRevisions(record.id, 0) })}>Delete all history</Button>
                      </Box>
                    </AccordionDetails>
                  </Accordion>
                )}
              </CardContent>
              <CardActions>
                <Button size="small" startIcon={<DownloadRounded />} onClick={() => download(record)}>Download</Button>
                <Button disabled={busy} size="small" color="error" startIcon={<DeleteOutlineRounded />} onClick={() => setConfirmation({ description: `Permanently delete ${record.name} and its history from this browser?`, action: () => fileLibrary.remove(record.id) })}>Delete</Button>
              </CardActions>
            </Card>
          ))}
        </Box>
      )}
      <Dialog open={Boolean(confirmation)} onClose={() => setConfirmation(undefined)} aria-labelledby="library-confirm-title">
        <DialogTitle id="library-confirm-title">Confirm permanent change</DialogTitle>
        <DialogContent><DialogContentText>{confirmation?.description}</DialogContentText></DialogContent>
        <DialogActions><Button onClick={() => setConfirmation(undefined)}>Cancel</Button><Button color="error" variant="contained" onClick={() => { const action = confirmation?.action; setConfirmation(undefined); if (action) void runAction(action); }}>Confirm</Button></DialogActions>
      </Dialog>
    </Box>
  );
}

function formatBytes(bytes: number) {
  if (bytes === 0) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  const unit = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return `${(bytes / 1024 ** unit).toFixed(unit ? 1 : 0)} ${units[unit]}`;
}
