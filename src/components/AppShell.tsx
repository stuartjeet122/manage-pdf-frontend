import {
  AccountTreeRounded,
  ArticleRounded,
  BatchPredictionRounded,
  AutoAwesomeRounded,
  AutoStoriesRounded,
  FolderRounded,
  MenuRounded,
  SearchRounded,
  SettingsRounded,
  SmartphoneRounded,
  TableViewRounded,
  ViewCarouselRounded,
} from "@mui/icons-material";
import {
  AppBar, Box, Button, Drawer, IconButton, InputAdornment, List,
  ListItemButton, ListItemIcon, ListItemText, TextField, Toolbar, Typography,
  alpha, useMediaQuery, useTheme,
} from "@mui/material";
import { ReactNode, useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { browserStorage } from "@/services/browserStorage";

const navigation = [
  { path: "/", label: "All tools", icon: <TableViewRounded /> },
  { path: "/view-pdf", label: "PDF reader", icon: <ArticleRounded /> },
  { path: "/pdf-organizer", label: "Page organizer", icon: <ViewCarouselRounded /> },
  { path: "/multi-tool", label: "Workflows", icon: <AccountTreeRounded /> },
  { path: "/batch", label: "Batch processing", icon: <BatchPredictionRounded /> },
  { path: "/flipbook", label: "Flipbook maker", icon: <AutoStoriesRounded /> },
  { path: "/mobile-scanner", label: "Phone capture", icon: <SmartphoneRounded /> },
  { path: "/files", label: "My files", icon: <FolderRounded /> },
  { path: "/settings", label: "Settings", icon: <SettingsRounded /> },
];

export function AppShell({ children }: { children: ReactNode }) {
  const theme = useTheme();
  const desktop = useMediaQuery(theme.breakpoints.up("md"));
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");

  useEffect(() => { document.documentElement.dataset.compact = String(browserStorage.getPreferences().compact); }, []);

  const goTo = (path: string) => { setOpen(false); navigate(path); };
  const goSearch = (event: React.FormEvent) => {
    event.preventDefault();
    if (search.trim()) goTo(`/?q=${encodeURIComponent(search.trim())}`);
  };

  const drawer = (
    <Box sx={{ width: 238, display: "flex", flexDirection: "column", height: "100%", p: 2 }}>
      <Button fullWidth onClick={() => goTo("/")} sx={{ justifyContent: "flex-start", gap: 1.25, px: 1, py: 1, color: "text.primary" }}>
        <Box component="img" src="/pdf-manager-logo.svg" alt="" sx={{ width: 42, height: 42, flexShrink: 0 }} />
        <Box sx={{ textAlign: "left" }}><Typography fontWeight={800} lineHeight={1.15}>PDF Manager</Typography><Typography variant="caption" color="text.secondary">Document workspace</Typography></Box>
      </Button>
      <Typography variant="overline" sx={{ color: "text.secondary", fontWeight: 800, letterSpacing: ".1em", px: 1.5, mt: 4 }}>Workspace</Typography>
      <List sx={{ mt: 0.5 }}>
        {navigation.map((item) => (
          <ListItemButton key={item.path} selected={pathname === item.path} onClick={() => goTo(item.path)}
            sx={{ py: 1, "&.Mui-selected": { bgcolor: "primary.light", color: "primary.dark" }, "&.Mui-selected .MuiListItemIcon-root": { color: "primary.main" } }}>
            <ListItemIcon sx={{ minWidth: 38, color: "text.secondary" }}>{item.icon}</ListItemIcon>
            <ListItemText primary={item.label} primaryTypographyProps={{ fontSize: 14, fontWeight: pathname === item.path ? 750 : 600 }} />
          </ListItemButton>
        ))}
      </List>
      <Box sx={{ mt: "auto", p: 1.75, borderRadius: 2.5, bgcolor: "primary.light", border: "1px solid", borderColor: "divider" }}>
        <AutoAwesomeRounded sx={{ fontSize: 18, color: "primary.main", mb: 0.5 }} />
        <Typography variant="body2" fontWeight={750}>Made for your documents</Typography>
        <Typography variant="caption" color="text.secondary">No account needed. Files are sent to the connected server for processing.</Typography>
      </Box>
    </Box>
  );

  return (
    <Box sx={{ minHeight: "100vh", bgcolor: "background.default", display: { md: "grid" }, gridTemplateColumns: { md: "238px minmax(0, 1fr)" } }}>
      {desktop && <Box component="aside" sx={{ height: "100vh", position: "sticky", top: 0, borderRight: "1px solid", borderColor: "divider", bgcolor: "background.paper" }}>{drawer}</Box>}
      <Drawer open={!desktop && open} onClose={() => setOpen(false)}>{drawer}</Drawer>
      <Box sx={{ minWidth: 0 }}>
        <AppBar position="sticky" elevation={0} sx={{ bgcolor: alpha(theme.palette.background.paper, .94), color: "text.primary", borderBottom: "1px solid", borderColor: "divider", backdropFilter: "blur(12px)" }}>
          <Toolbar sx={{ minHeight: { xs: 64, md: 72 }, gap: 2, px: { xs: 2, md: 4 } }}>
            {!desktop && <IconButton aria-label="Open navigation" onClick={() => setOpen(true)}><MenuRounded /></IconButton>}
            {!desktop && <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexShrink: 0 }}>
              <Box component="img" src="/pdf-manager-logo.svg" alt="" sx={{ width: 32, height: 32 }} />
              <Typography fontWeight={800} fontSize={14} sx={{ display: { xs: "none", sm: "block" } }}>PDF Manager</Typography>
            </Box>}
            <Typography fontWeight={750} sx={{ display: { xs: "none", lg: "block" }, minWidth: 150 }}>Your workspace</Typography>
            <Box component="form" onSubmit={goSearch} sx={{ flex: 1, maxWidth: 480, ml: { lg: "auto" } }}>
              <TextField fullWidth value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search PDF tools" inputProps={{ "aria-label": "Search PDF tools" }}
                InputProps={{ startAdornment: <InputAdornment position="start"><SearchRounded color="action" fontSize="small" /></InputAdornment> }}
                sx={{ "& .MuiOutlinedInput-root": { bgcolor: "background.default", height: 42, borderRadius: 2.5 } }} />
            </Box>
            {desktop && <Button color="inherit" onClick={() => goTo("/settings")} startIcon={<SettingsRounded />}>Settings</Button>}
          </Toolbar>
        </AppBar>
        <Box component="main" sx={{ minWidth: 0 }}>{children}</Box>
      </Box>
    </Box>
  );
}
