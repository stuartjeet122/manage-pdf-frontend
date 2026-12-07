import { Box, Button, Card, CardContent, FormControlLabel, MenuItem, Stack, Switch, TextField, Typography } from "@mui/material";
import { useEffect, useState } from "react";
import { browserStorage, DownloadNameMode } from "@/services/browserStorage";
import { fileLibrary } from "@/services/fileLibrary";

export function SettingsPage({ licensesOnly = false }: { licensesOnly?: boolean }) {
  const [initialPreferences] = useState(() => browserStorage.getPreferences());
  const [language, setLanguage] = useState(initialPreferences.language);
  const [dense, setDense] = useState(initialPreferences.compact);
  const [downloadName, setDownloadName] = useState<DownloadNameMode>(initialPreferences.downloadName);

  useEffect(() => {
    browserStorage.setPreferences({ language, compact: dense, downloadName });
    document.documentElement.dataset.compact = String(dense);
  }, [language, dense, downloadName]);

  return (
    <Box sx={{ maxWidth: 820, mx: "auto", px: { xs: 2, sm: 3 }, py: 4 }}>
      <Typography variant="h4" component="h1" sx={{ mb: 2.5 }}>{licensesOnly ? "Licenses" : "Settings"}</Typography>
      {licensesOnly ? <Card><CardContent><Typography fontWeight={800}>Open-source licenses</Typography><Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>License details are provided by the application build and backend deployment.</Typography></CardContent></Card> : (
        <Stack spacing={2}>
          <Card><CardContent><Typography variant="h6" sx={{ mb: 2 }}>Display</Typography><Stack spacing={2}>
            <TextField select label="Language" value={language} onChange={(event) => setLanguage(event.target.value)}><MenuItem value="English">English</MenuItem></TextField>
            <FormControlLabel control={<Switch checked={dense} onChange={(event) => setDense(event.target.checked)} />} label="Compact interface" />
          </Stack></CardContent></Card>
          <Card><CardContent><Typography variant="h6" sx={{ mb: 2 }}>Downloads</Typography><TextField select fullWidth label="Downloaded file name" value={downloadName} onChange={(event) => setDownloadName(event.target.value as DownloadNameMode)}><MenuItem value="preserve">Preserve original name</MenuItem><MenuItem value="tool">Add tool name</MenuItem></TextField></CardContent></Card>
          <Card><CardContent><Typography variant="h6" sx={{ mb: 1 }}>Browser data</Typography><Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>Preferences, recent tools, parameter choices, and file names are stored only in this browser. File contents are never written to localStorage.</Typography><Button color="error" variant="outlined" onClick={() => { browserStorage.clearAll(); void fileLibrary.clear(); setLanguage("English"); setDense(false); setDownloadName("preserve"); }}>Clear saved browser data</Button></CardContent></Card>
        </Stack>
      )}
    </Box>
  );
}
