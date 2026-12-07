import { QrCode2Rounded } from "@mui/icons-material";
import { Alert, Box, Button, Card, CardContent, Stack, Typography } from "@mui/material";
import { useState } from "react";
import { apiClient } from "@/services/apiClient";

export function MobileScannerPage() {
  const [sessionId, setSessionId] = useState(crypto.randomUUID());
  const [status, setStatus] = useState("");

  const createSession = async () => {
    try {
      await apiClient.post(`/misc/mobile-scanner/create-session/${sessionId}`);
      setStatus("Scanner session ready. Open this page on your phone or scan the session QR.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Unable to create scanner session.");
    }
  };

  return (
    <Box sx={{ maxWidth: 760, mx: "auto", px: { xs: 2, sm: 3 }, py: 5, textAlign: "center" }}>
      <Typography variant="h4" component="h1">Scan with your phone</Typography>
      <Typography color="text.secondary" sx={{ mt: 1, mb: 3 }}>Create a temporary, account-free session and upload phone captures directly to this browser.</Typography>
      <Card><CardContent><Stack alignItems="center" spacing={2} py={2}><QrCode2Rounded sx={{ fontSize: 96, color: "primary.main" }} /><Typography fontWeight={800}>Session {sessionId.slice(0, 8)}</Typography><Button variant="contained" size="large" onClick={createSession}>Create session</Button>{status && <Alert severity="info">{status}</Alert>}</Stack></CardContent></Card>
    </Box>
  );
}
