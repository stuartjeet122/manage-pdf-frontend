import { createTheme } from "@mui/material/styles";

export const appTheme = createTheme({
  palette: {
    mode: "light",
    primary: { main: "#3158D5", dark: "#203D9E", light: "#EAF0FF" },
    secondary: { main: "#127C76" },
    success: { main: "#168267" },
    warning: { main: "#A65B14" },
    error: { main: "#C23945" },
    background: { default: "#F5F7FB", paper: "#FFFFFF" },
    text: { primary: "#17243D", secondary: "#65748C" },
    divider: "#E4EAF2",
  },
  shape: { borderRadius: 14 },
  typography: {
    fontFamily: 'Inter, ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    h1: { fontWeight: 800, letterSpacing: "-0.04em" },
    h2: { fontWeight: 800, letterSpacing: "-0.03em" },
    h3: { fontWeight: 800, letterSpacing: "-0.02em" },
    h4: { fontWeight: 750, letterSpacing: "-0.035em" },
    h5: { fontWeight: 750, letterSpacing: "-0.025em" },
    h6: { fontWeight: 750, letterSpacing: "-0.015em" },
    button: { textTransform: "none", fontWeight: 700 },
  },
  components: {
    MuiButton: { styleOverrides: { root: { borderRadius: 10, boxShadow: "none", paddingInline: 16 } } },
    MuiCard: { styleOverrides: { root: { border: "1px solid #E4EAF2", boxShadow: "0 8px 28px rgba(23,36,61,0.035)" } } },
    MuiPaper: { styleOverrides: { root: { backgroundImage: "none" } } },
    MuiTextField: { defaultProps: { size: "small" } },
    MuiListItemButton: { styleOverrides: { root: { borderRadius: 10, marginBottom: 3 } } },
  },
});
