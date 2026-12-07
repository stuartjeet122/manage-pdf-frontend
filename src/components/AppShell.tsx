import {
  AppBar,
  Box,
  Button,
  Drawer,
  IconButton,
  InputAdornment,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  TextField,
  Toolbar,
  Typography,
  useMediaQuery,
  useTheme,
} from "@mui/material";
import {
  ArticleRounded,
  DescriptionRounded,
  FolderRounded,
  MenuRounded,
  SearchRounded,
  SettingsRounded,
  TableViewRounded,
  ViewCarouselRounded,
} from "@mui/icons-material";
import { ReactNode, useState } from "react";
import { useNavigate } from "react-router-dom";

export function AppShell({ children }: { children: ReactNode }) {
  const theme = useTheme();
  const desktop = useMediaQuery(theme.breakpoints.up("md"));
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");

  const goSearch = (event: React.FormEvent) => {
    event.preventDefault();
    if (!search.trim()) return;
    navigate(`/?q=${encodeURIComponent(search.trim())}`);
  };

  const goTo = (path: string) => { setOpen(false); navigate(path); };

  const drawer = (
    <Box sx={{ width: 248, p: 1.5 }}>
      <Button fullWidth variant="text" onClick={() => goTo("/")} sx={{ justifyContent: "flex-start", px: 1.5, py: 1.25 }}>
        <Box component="span" sx={{ width: 34, height: 34, mr: 1.25, borderRadius: 2, bgcolor: "primary.main", color: "white", display: "grid", placeItems: "center" }}>
          <DescriptionRounded fontSize="small" />
        </Box>
        <Typography fontWeight={800}>Stirling PDF</Typography>
      </Button>
      <List sx={{ mt: 1 }}>
        <ListItemButton onClick={() => goTo("/")}><ListItemIcon><TableViewRounded /></ListItemIcon><ListItemText primary="All tools" /></ListItemButton>
        <ListItemButton onClick={() => goTo("/view-pdf")}><ListItemIcon><ArticleRounded /></ListItemIcon><ListItemText primary="Reader" /></ListItemButton>
        <ListItemButton onClick={() => goTo("/pdf-organizer")}><ListItemIcon><ViewCarouselRounded /></ListItemIcon><ListItemText primary="Page organizer" /></ListItemButton>
        <ListItemButton onClick={() => goTo("/files")}><ListItemIcon><FolderRounded /></ListItemIcon><ListItemText primary="My files" /></ListItemButton>
        <ListItemButton onClick={() => goTo("/settings")}><ListItemIcon><SettingsRounded /></ListItemIcon><ListItemText primary="Settings" /></ListItemButton>
      </List>
    </Box>
  );

  return (
    <Box sx={{ minHeight: "100vh", bgcolor: "background.default" }}>
      <AppBar position="sticky" elevation={0} sx={{ bgcolor: "rgba(255,255,255,.94)", color: "text.primary", borderBottom: "1px solid", borderColor: "divider", backdropFilter: "blur(12px)" }}>
        <Toolbar sx={{ minHeight: { xs: 64, md: 72 }, gap: 2 }}>
          {!desktop && <IconButton aria-label="Open navigation" onClick={() => setOpen(true)}><MenuRounded /></IconButton>}
          {desktop && (
            <Button onClick={() => navigate("/")} sx={{ minWidth: 0, px: 0, mr: 1 }}>
              <Box sx={{ width: 38, height: 38, borderRadius: 2, bgcolor: "primary.main", color: "white", display: "grid", placeItems: "center", mr: 1.25 }}><DescriptionRounded /></Box>
              <Typography fontWeight={850} color="text.primary">Stirling PDF</Typography>
            </Button>
          )}

          <Box component="form" onSubmit={goSearch} sx={{ flex: 1, maxWidth: 620, mx: "auto" }}>
            <TextField
              fullWidth
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search PDF tools"
              aria-label="Search PDF tools"
              InputProps={{ startAdornment: <InputAdornment position="start"><SearchRounded color="action" /></InputAdornment> }}
              sx={{ "& .MuiOutlinedInput-root": { bgcolor: "grey.50", height: 44, borderRadius: 2.5 } }}
            />
          </Box>

          {desktop && <Button color="inherit" onClick={() => navigate("/settings")} startIcon={<SettingsRounded />}>Settings</Button>}
        </Toolbar>
      </AppBar>

      <Drawer open={!desktop && open} onClose={() => setOpen(false)}>{drawer}</Drawer>

      {desktop ? (
        <Box sx={{ display: "grid", gridTemplateColumns: "248px minmax(0,1fr)", alignItems: "start" }}>
          <Box component="aside" sx={{ position: "sticky", top: 72, height: "calc(100vh - 72px)", borderRight: "1px solid", borderColor: "divider", bgcolor: "background.paper", p: 1.5 }}>{drawer}</Box>
          <Box component="main" sx={{ minWidth: 0 }}>{children}</Box>
        </Box>
      ) : <Box component="main">{children}</Box>}
    </Box>
  );
}
