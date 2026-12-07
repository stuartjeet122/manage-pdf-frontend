import { ArrowForwardRounded, AutoFixHighRounded, CompressRounded, ContentCutRounded, LockRounded, MergeTypeRounded, PictureAsPdfRounded, RotateRightRounded, SearchRounded, TextFieldsRounded, VisibilityRounded } from "@mui/icons-material";
import { Box, ButtonBase, Chip, InputAdornment, Stack, TextField, Typography } from "@mui/material";
import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { browserStorage } from "@/services/browserStorage";
import { toolCatalog, ToolDefinition } from "./toolCatalog";

const popularIds = ["merge", "split", "compress", "ocr", "pdf-img", "pdf-word"];
const categories = ["All", "Organize", "Convert", "Optimize", "Edit", "Extract", "Security", "Review"] as const;

export function HomePage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [query, setQuery] = useState(searchParams.get("q") ?? "");
  const [category, setCategory] = useState<string>("All");
  useEffect(() => { setQuery(searchParams.get("q") ?? ""); }, [searchParams]);
  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return toolCatalog.filter((tool) =>
      (category === "All" || tool.category === category)
      && (!needle || `${tool.title} ${tool.description} ${tool.category}`.toLowerCase().includes(needle)),
    );
  }, [query, category]);
  const popular = popularIds.map((id) => toolCatalog.find((tool) => tool.id === id)).filter((tool): tool is ToolDefinition => Boolean(tool));
  const recent = browserStorage.getRecentTools(4).map((item) => toolCatalog.find((tool) => tool.id === item.id)).filter((tool): tool is ToolDefinition => Boolean(tool));

  return (
    <Box sx={{ maxWidth: 1320, mx: "auto", px: { xs: 2, sm: 3, lg: 5 }, py: { xs: 3, md: 5 } }}>
      <Box sx={{ position: "relative", overflow: "hidden", borderRadius: 4, background: "linear-gradient(120deg, #29232E 0%, #503039 62%, #813F38 100%)", color: "white", p: { xs: 3, md: 5 }, mb: 4 }}>
        <Box sx={{ position: "absolute", right: -80, top: -150, width: 400, height: 400, borderRadius: "50%", border: "60px solid rgba(255,255,255,.035)", pointerEvents: "none" }} />
        <Typography variant="overline" sx={{ fontWeight: 800, letterSpacing: ".12em", color: "#FFD4C2" }}>YOUR DOCUMENT WORKSPACE</Typography>
        <Typography component="h1" sx={{ fontWeight: 800, letterSpacing: "-.045em", lineHeight: 1.08, fontSize: { xs: 34, md: 48 }, mt: 1 }}>Make more of your PDFs.</Typography>
        <Typography sx={{ color: "#F3E2DE", maxWidth: 560, mt: 1.5, mb: 3, lineHeight: 1.7 }}>The tools you need to organize, convert and improve documents, all in one place.</Typography>
        <TextField fullWidth value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search tools, formats, or tasks" inputProps={{ "aria-label": "Search tools" }}
          InputProps={{ startAdornment: <InputAdornment position="start"><SearchRounded /></InputAdornment> }}
          sx={{ maxWidth: 550, "& .MuiOutlinedInput-root": { height: 52, bgcolor: "background.paper", borderRadius: 2.5 } }} />
      </Box>

      {!query && category === "All" && (
        <>
          <SectionHeading title="Popular tools" subtitle="A quick start for everyday tasks" />
          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(2,1fr)", xl: "repeat(3,1fr)" }, gap: 1.5, mb: 4 }}>
            {popular.map((tool) => <ToolCard key={tool.id} tool={tool} onOpen={() => navigate(tool.route)} />)}
          </Box>
          {recent.length > 0 && <>
            <SectionHeading title="Recently used" subtitle="Pick up where you left off" />
            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(2,1fr)", xl: "repeat(3,1fr)" }, gap: 1.5, mb: 4 }}>
              {recent.map((tool) => <ToolCard key={tool.id} tool={tool} onOpen={() => navigate(tool.route)} />)}
            </Box>
          </>}
        </>
      )}

      <SectionHeading title={query ? "Search results" : "Explore all tools"} subtitle={query ? `Results for "${query}"` : "Find the right tool for your next task"} count={filtered.length} />
      <Stack direction="row" gap={1} flexWrap="wrap" sx={{ mb: 2.5 }}>
        {categories.map((item) => <Chip key={item} label={item} clickable onClick={() => setCategory(item)} color={category === item ? "primary" : "default"} variant={category === item ? "filled" : "outlined"} aria-pressed={category === item} sx={{ fontWeight: 700, bgcolor: category === item ? undefined : "background.paper" }} />)}
      </Stack>
      {filtered.length === 0 ? (
        <Box sx={{ py: 8, textAlign: "center", bgcolor: "background.paper", border: "1px solid", borderColor: "divider", borderRadius: 3 }}>
          <SearchRounded sx={{ fontSize: 36, color: "text.disabled", mb: 1 }} />
          <Typography fontWeight={750}>No matching tools</Typography>
          <Typography variant="body2" color="text.secondary">Try a different search or category.</Typography>
        </Box>
      ) : (
        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(2,1fr)", xl: "repeat(3,1fr)" }, gap: 1.5 }}>
          {filtered.map((tool) => <ToolCard key={tool.id} tool={tool} onOpen={() => navigate(tool.route)} />)}
        </Box>
      )}
    </Box>
  );
}

function SectionHeading({ title, subtitle, count }: { title: string; subtitle: string; count?: number }) {
  return <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 2 }}>
    <Box><Typography variant="h6">{title}</Typography><Typography variant="body2" color="text.secondary">{subtitle}</Typography></Box>
    {count !== undefined && <Typography variant="caption" color="text.secondary" fontWeight={700}>{count} tools</Typography>}
  </Stack>;
}

function ToolCard({ tool, onOpen }: { tool: ToolDefinition; onOpen: () => void }) {
  return (
    <ButtonBase onClick={onOpen} sx={{ width: "100%", alignItems: "flex-start", textAlign: "left", p: 2.25, borderRadius: 3, border: "1px solid", borderColor: "divider", bgcolor: "background.paper", transition: "border-color .18s, box-shadow .18s, transform .18s", "&:hover": { borderColor: "primary.main", boxShadow: "0 10px 24px rgba(121,45,41,.08)", transform: "translateY(-2px)" } }}>
      <Box sx={{ width: 44, height: 44, flexShrink: 0, borderRadius: 2.5, bgcolor: "primary.light", color: "primary.main", display: "grid", placeItems: "center", mr: 1.75 }}>{iconForTool(tool.id)}</Box>
      <Box sx={{ flex: 1, minWidth: 0 }}><Typography fontWeight={750}>{tool.title}</Typography><Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.55, mt: .5 }}>{tool.description}</Typography></Box>
      <ArrowForwardRounded sx={{ ml: 1, fontSize: 18, color: "text.disabled" }} />
    </ButtonBase>
  );
}

function iconForTool(id: string) {
  if (id.includes("merge")) return <MergeTypeRounded />;
  if (id.includes("split") || id.includes("remove-pages")) return <ContentCutRounded />;
  if (id.includes("compress") || id.includes("repair")) return <CompressRounded />;
  if (id.includes("ocr") || id.includes("text") || id.includes("metadata")) return <TextFieldsRounded />;
  if (id.includes("password") || id.includes("sanitize")) return <LockRounded />;
  if (id.includes("convert") || id.includes("pdf-") || id.includes("html") || id.includes("word") || id.includes("img")) return <PictureAsPdfRounded />;
  if (id.includes("rotate") || id.includes("organ")) return <RotateRightRounded />;
  if (id.includes("compare") || id.includes("view") || id.includes("info")) return <VisibilityRounded />;
  return <AutoFixHighRounded />;
}
