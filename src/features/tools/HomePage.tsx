import { AutoFixHighRounded, CompressRounded, ContentCutRounded, LockRounded, MergeTypeRounded, PictureAsPdfRounded, RotateRightRounded, SearchRounded, TextFieldsRounded, VisibilityRounded } from "@mui/icons-material";
import { Box, Chip, InputAdornment, Stack, TextField, Typography } from "@mui/material";
import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toolCatalog } from "./toolCatalog";
import { browserStorage } from "@/services/browserStorage";

const popularIds = ["merge", "split", "compress", "ocr", "pdf-img", "pdf-word", "password", "metadata"];

export function HomePage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [query, setQuery] = useState(searchParams.get("q") ?? "");
  useEffect(() => { setQuery(searchParams.get("q") ?? ""); }, [searchParams]);
  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return needle ? toolCatalog.filter((tool) => `${tool.title} ${tool.description} ${tool.category}`.toLowerCase().includes(needle)) : toolCatalog;
  }, [query]);
  const popular = toolCatalog.filter((tool) => popularIds.includes(tool.id));
  const recentTools = browserStorage.getRecentTools(4)
    .map((recent) => toolCatalog.find((tool) => tool.id === recent.id))
    .filter((tool): tool is (typeof toolCatalog)[number] => Boolean(tool));

  return (
    <Box sx={{ maxWidth: 1180, mx: "auto", px: { xs: 2, sm: 3, lg: 4 }, py: { xs: 3, md: 5 } }}>
      <Box sx={{ textAlign: "center", mb: 4 }}>
        <Typography variant="h3" component="h1" sx={{ fontSize: { xs: 34, md: 46 } }}>Every PDF tool you need</Typography>
        <Typography color="text.secondary" sx={{ mt: 1.25, mb: 3, maxWidth: 620, mx: "auto" }}>Fast, private, account-free PDF processing. Upload a file, choose an action, and download the result.</Typography>
        <TextField fullWidth value={query} onChange={(event) => setQuery(event.target.value)} placeholder="What would you like to do?" InputProps={{ startAdornment: <InputAdornment position="start"><SearchRounded /></InputAdornment> }} sx={{ maxWidth: 680, "& .MuiOutlinedInput-root": { height: 56, bgcolor: "background.paper", borderRadius: 3, boxShadow: "0 10px 30px rgba(15,23,42,.07)" } }} />
      </Box>

      {!query && (
        <>
          <Box sx={{ mb: 5 }}>
            <Typography variant="h5" sx={{ mb: 2 }}>Popular</Typography>
            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(2,1fr)", lg: "repeat(4,1fr)" }, gap: 2 }}>
              {popular.map((tool, index) => (
                <ToolCard key={tool.id} tool={tool} onOpen={() => navigate(tool.route)} accent={accentColors[index % accentColors.length]} />
              ))}
            </Box>
          </Box>

          {recentTools.length > 0 && (
            <Box>
              <Typography variant="h5" sx={{ mb: 2 }}>Recently Used</Typography>
              <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(2,1fr)", lg: "repeat(4,1fr)" }, gap: 2 }}>
                {recentTools.map((tool, index) => (
                  <ToolCard key={tool.id} tool={tool} onOpen={() => navigate(tool.route)} accent={accentColors[index % accentColors.length]} />
                ))}
              </Box>
            </Box>
          )}
        </>
      )}

      <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 2 }}>
        <Typography variant="h5">{query ? `Results for “${query}”` : "All tools"}</Typography>
        <Chip label={`${filtered.length} tools`} size="small" />
      </Stack>

      {filtered.length === 0 ? (
        <Box sx={{ py: 10, textAlign: "center" }}>
          <SearchRounded sx={{ fontSize: 48, color: "text.disabled", mb: 1 }} />
          <Typography fontWeight={750}>No matching tools</Typography>
          <Typography variant="body2" color="text.secondary">Try another PDF task or format.</Typography>
        </Box>
      ) : (
        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(2,1fr)", lg: "repeat(3,1fr)" }, gap: 2 }}>
          {filtered.map((tool) => (
            <ToolCard key={tool.id} tool={tool} onOpen={() => navigate(tool.route)} />
          ))}
        </Box>
      )}
    </Box>
  );
}

function ToolCard({ tool, onOpen, accent }: { tool: (typeof toolCatalog)[number]; onOpen: () => void; accent?: string }) {
  const icon = iconForTool(tool.id);
  return (
    <Box
      role="button"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") onOpen(); }}
      sx={{
        minHeight: 148,
        p: 2.25,
        borderRadius: 3,
        border: "1px solid",
        borderColor: "divider",
        bgcolor: "background.paper",
        cursor: "pointer",
        transition: "transform 180ms ease, box-shadow 180ms ease, border-color 180ms ease",
        "&:hover": { transform: "translateY(-3px)", borderColor: "primary.light", boxShadow: "0 16px 36px rgba(79,70,229,.10)" },
        "&:hover .tool-arrow": { transform: "translateX(3px)", color: "primary.main" }
      }}
    >
      <Box sx={{ width: 42, height: 42, borderRadius: 2, bgcolor: accent ?? "primary.light", color: accent ? "white" : "primary.main", display: "grid", placeItems: "center", mb: 1.75 }}>{icon}</Box>
      <Typography fontWeight={800} sx={{ mb: 0.5 }}>{tool.title}</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.55 }}>{tool.description}</Typography>
      <Typography className="tool-arrow" component="span" sx={{ display: "block", mt: 1.25, color: "text.disabled", fontWeight: 800, transition: "all 180ms ease" }}>Open →</Typography>
    </Box>
  );
}

const accentColors = ["#4F46E5", "#0891B2", "#059669", "#D97706", "#DB2777", "#7C3AED"];
function iconForTool(id: string) {
  if (id.includes("merge")) return <MergeTypeRounded />;
  if (id.includes("split") || id.includes("remove-pages")) return <ContentCutRounded />;
  if (id.includes("compress") || id.includes("repair")) return <CompressRounded />;
  if (id.includes("ocr") || id.includes("text") || id.includes("metadata")) return <TextFieldsRounded />;
  if (id.includes("password") || id.includes("sanitize")) return <LockRounded />;
  if (id.includes("convert") || id.includes("pdf-") || id.includes("html") || id.includes("word") || id.includes("presentation") || id.includes("markdown") || id.includes("img") || id.includes("ebook") || id.includes("cbr") || id.includes("cbz") || id.includes("xml") || id.includes("csv") || id.includes("pdfa")) return <PictureAsPdfRounded />;
  if (id.includes("rotate") || id.includes("organ")) return <RotateRightRounded />;
  if (id.includes("compare") || id.includes("view") || id.includes("info") || id.includes("js")) return <VisibilityRounded />;
  return <AutoFixHighRounded />;
}
