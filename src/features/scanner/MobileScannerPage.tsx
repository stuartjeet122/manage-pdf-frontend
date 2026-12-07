import { AddPhotoAlternateOutlined } from "@mui/icons-material";
import { Alert, Box, Button, Card, CardContent, Stack, Typography } from "@mui/material";
import { Link } from "react-router-dom";

export function MobileScannerPage() {
  return (
    <Box sx={{ maxWidth: 760, mx: "auto", px: { xs: 2, sm: 3 }, py: 4 }}>
      <Typography variant="overline" color="primary.main" fontWeight={800}>CAPTURE / CONVERT</Typography>
      <Typography variant="h4" component="h1" sx={{ mt: .5 }}>Scan with your phone</Typography>
      <Typography color="text.secondary" sx={{ mt: 1, mb: 3 }}>Turn photos of documents into a PDF from your phone or computer.</Typography>
      <Card variant="outlined">
        <CardContent>
          <Stack spacing={2} alignItems="flex-start">
            <AddPhotoAlternateOutlined color="primary" sx={{ fontSize: 36 }} />
            <Typography variant="h6">Use your document photos</Typography>
            <Typography color="text.secondary">Open this site on your phone, take or select photos, and use Image to PDF to create your document. Files are sent to the connected server for processing.</Typography>
            <Button component={Link} to="/img-to-pdf" variant="contained">Open Image to PDF</Button>
            <Alert severity="info">Direct transfer from your phone to this browser is not currently available. Download the PDF on your phone and share it separately.</Alert>
          </Stack>
        </CardContent>
      </Card>
    </Box>
  );
}
