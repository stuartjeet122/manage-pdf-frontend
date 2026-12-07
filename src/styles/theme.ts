import { createTheme } from "@mui/material/styles";

export function createAppTheme(mode: "light" | "dark") {
  const dark = mode === "dark";
  return createTheme({
  palette: {
    mode,
    primary: dark ? { main: "#F0A190", dark: "#FFD1C4", light: "#50312F" } : { main: "#A93E35", dark: "#792D29", light: "#FBECE8" },
    secondary: { main: dark ? "#83C5BC" : "#276A66" },
    success: { main: dark ? "#80C8A7" : "#28765E" },
    warning: { main: dark ? "#E9B66D" : "#995A17" },
    error: { main: dark ? "#F48D91" : "#B7323B" },
    background: dark ? { default: "#1C191C", paper: "#292429" } : { default: "#F8F6F3", paper: "#FFFFFF" },
    text: dark ? { primary: "#F6EFF0", secondary: "#C9BFC2" } : { primary: "#29232C", secondary: "#69616A" },
    divider: dark ? "#4C4146" : "#EAE3DF",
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
    MuiCard: { styleOverrides: { root: { border: `1px solid ${dark ? "#4C4146" : "#EAE3DF"}`, boxShadow: "0 8px 28px rgba(0,0,0,0.06)" } } },
    MuiPaper: { styleOverrides: { root: { backgroundImage: "none" } } },
    MuiTextField: { defaultProps: { size: "small" } },
    MuiListItemButton: { styleOverrides: { root: { borderRadius: 10, marginBottom: 3 } } },
  },
  });
}
