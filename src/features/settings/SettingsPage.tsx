import { Alert, Box, Button, Card, CardContent, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle, FormControlLabel, MenuItem, Stack, Switch, TextField, Typography } from "@mui/material";
import { useEffect, useState } from "react";
import { browserStorage, DownloadNameMode } from "@/services/browserStorage";
import { fileLibrary } from "@/services/fileLibrary";

export function SettingsPage({ licensesOnly = false, themeMode = "light", onThemeChange }: { licensesOnly?: boolean; themeMode?: "light" | "dark"; onThemeChange?: (mode: "light" | "dark") => void }) {
  const [initialPreferences] = useState(() => browserStorage.getPreferences());
  const [language, setLanguage] = useState(initialPreferences.language);
  const [dense, setDense] = useState(initialPreferences.compact);
  const [downloadName, setDownloadName] = useState<DownloadNameMode>(initialPreferences.downloadName);
  const [confirmClear, setConfirmClear] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    browserStorage.setPreferences({ language, compact: dense, downloadName, theme: themeMode });
    document.documentElement.dataset.compact = String(dense);
  }, [language, dense, downloadName, themeMode]);

  const clearData = async () => {
    setClearing(true);
    setMessage("");
    try {
      await fileLibrary.clear();
      browserStorage.clearAll();
      setLanguage("English");
      setDense(false);
      setDownloadName("preserve");
      onThemeChange?.("light");
      setConfirmClear(false);
      setMessage("Saved browser data was cleared.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to clear saved browser data.");
      setConfirmClear(false);
    } finally {
      setClearing(false);
    }
  };

  return (
    <Box sx={{ maxWidth: 820, mx: "auto", px: { xs: 2, sm: 3 }, py: 4 }}>
      <Typography variant="overline" sx={{ fontWeight: 800, letterSpacing: ".1em", color: "primary.main" }}>WORKSPACE</Typography>
      <Typography variant="h4" component="h1" sx={{ mt: .5, mb: 1 }}>{licensesOnly ? "Licenses" : "Settings"}</Typography>
      <Typography color="text.secondary" sx={{ mb: 3 }}>{licensesOnly ? "Information about this application." : "Personalize your workspace and manage browser data."}</Typography>
      {message && <Alert severity={message === "Saved browser data was cleared." ? "success" : "error"} sx={{ mb: 2 }}>{message}</Alert>}
      {licensesOnly ? <Card><CardContent><Typography fontWeight={800}>Open-source licenses</Typography><Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>License details are provided by the application build and backend deployment.</Typography></CardContent></Card> : (
        <Stack spacing={2}>
          <Card><CardContent><Typography variant="h6" sx={{ mb: 2 }}>Display</Typography><Stack spacing={2}>
            <TextField select label="Language" value={language} onChange={(event) => setLanguage(event.target.value)}><MenuItem value="English">English</MenuItem></TextField>
            <FormControlLabel control={<Switch checked={dense} onChange={(event) => setDense(event.target.checked)} />} label="Compact interface" />
            <FormControlLabel control={<Switch checked={themeMode === "dark"} onChange={(event) => onThemeChange?.(event.target.checked ? "dark" : "light")} />} label="Dark mode" />
          </Stack></CardContent></Card>
          <Card><CardContent><Typography variant="h6" sx={{ mb: 2 }}>Downloads</Typography><TextField select fullWidth label="Downloaded file name" value={downloadName} onChange={(event) => setDownloadName(event.target.value as DownloadNameMode)}><MenuItem value="preserve">Preserve original name</MenuItem><MenuItem value="tool">Add tool name</MenuItem></TextField></CardContent></Card>
          <Card><CardContent><Typography variant="h6" sx={{ mb: 1 }}>Browser data</Typography><Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>Preferences, recent tools, files, and revision history are saved in this browser. Clearing them permanently removes your local library.</Typography><Button color="error" variant="outlined" onClick={() => setConfirmClear(true)}>Clear saved browser data</Button></CardContent></Card>
        </Stack>
      )}
      <Dialog open={confirmClear} onClose={() => { if (!clearing) setConfirmClear(false); }} aria-labelledby="clear-data-title">
        <DialogTitle id="clear-data-title">Clear all browser data?</DialogTitle>
        <DialogContent><DialogContentText>This permanently deletes saved files, revision history, workflows and preferences from this browser. This cannot be undone.</DialogContentText></DialogContent>
        <DialogActions><Button disabled={clearing} onClick={() => setConfirmClear(false)}>Cancel</Button><Button disabled={clearing} color="error" variant="contained" onClick={() => void clearData()}>{clearing ? "Clearing..." : "Clear data"}</Button></DialogActions>
      </Dialog>
    </Box>
  );
}
