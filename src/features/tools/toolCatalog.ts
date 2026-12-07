export type ParameterType = "text" | "number" | "select" | "boolean" | "password" | "range";

export type ToolParameter = {
  name: string;
  label: string;
  type: ParameterType;
  required?: boolean;
  defaultValue?: string | number | boolean;
  options?: string[];
  min?: number;
  max?: number;
};

export type ToolDefinition = {
  id: string;
  title: string;
  description: string;
  category: "Organize" | "Convert" | "Optimize" | "Security" | "Extract" | "Review" | "Edit";
  endpoint: string;
  route: string;
  accept?: string;
  multiple?: boolean;
  parameters?: ToolParameter[];
  response?: "pdf" | "zip" | "text" | "json" | "file";
  unavailableReason?: string;
  extraFile?: { name: string; label: string; accept: string; multiple?: boolean };
  localOnly?: boolean;
};

const pageRange: ToolParameter = { name: "pageNumbers", label: "Pages", type: "text", required: false, defaultValue: "" };

export const toolCatalog: ToolDefinition[] = [
  { id: "merge", title: "Merge PDF", description: "Combine multiple PDFs into one document", category: "Organize", endpoint: "/general/merge-pdfs", route: "/merge-pdfs", accept: "application/pdf", multiple: true },
  { id: "split", title: "Split PDF", description: "Separate pages or extract a custom range", category: "Organize", endpoint: "/general/split-pages", route: "/split-pdfs", accept: "application/pdf", parameters: [{ ...pageRange, defaultValue: "all" }], response: "zip" },
  { id: "split-size", title: "Split by size", description: "Split into documents of a chosen size or page count", category: "Organize", endpoint: "/general/split-by-size-or-count", route: "/split-by-size-or-count", accept: "application/pdf", response: "zip", parameters: [{ name: "splitMode", label: "Split mode", type: "select", options: ["size", "pageCount"], defaultValue: "size" }, { name: "size", label: "Size / pages", type: "number", required: true, defaultValue: 10 }] },
  { id: "split-chapters", title: "Split by chapters", description: "Split a PDF at its table-of-contents chapters", category: "Organize", endpoint: "/general/split-pdf-by-chapters", route: "/split-pdf-by-chapters", accept: "application/pdf", response: "zip" },
  { id: "split-sections", title: "Split by sections", description: "Divide a PDF into evenly sized sections", category: "Organize", endpoint: "/general/split-pdf-by-sections", route: "/split-pdf-by-sections", accept: "application/pdf", response: "zip", parameters: [{ name: "sections", label: "Number of sections", type: "number", required: true, defaultValue: 2, min: 2 }] },
  { id: "rotate", title: "Rotate PDF", description: "Rotate every page in a PDF", category: "Organize", endpoint: "/general/rotate-pdf", route: "/rotate-pdf", accept: "application/pdf", parameters: [{ name: "angle", label: "Rotation", type: "select", required: true, options: ["90", "180", "270"], defaultValue: "90" }] },
  { id: "crop", title: "Crop PDF", description: "Trim margins or crop selected pages", category: "Organize", endpoint: "/general/crop", route: "/crop", accept: "application/pdf", parameters: [{ name: "cropType", label: "Crop type", type: "select", options: ["margins", "coordinates"], defaultValue: "margins" }, { name: "top", label: "Top", type: "number", defaultValue: 0 }, { name: "right", label: "Right", type: "number", defaultValue: 0 }, { name: "bottom", label: "Bottom", type: "number", defaultValue: 0 }, { name: "left", label: "Left", type: "number", defaultValue: 0 }] },
  { id: "remove-pages", title: "Remove pages", description: "Delete unwanted pages from a PDF", category: "Organize", endpoint: "/general/remove-pages", route: "/remove-pages", accept: "application/pdf", parameters: [{ name: "pageNumbers", label: "Pages to remove", type: "text", required: true, defaultValue: "" }] },
  { id: "rearrange", title: "Rearrange pages", description: "Move, duplicate, or reorder PDF pages", category: "Organize", endpoint: "/general/rearrange-pages", route: "/rearrange-pages", accept: "application/pdf", parameters: [{ name: "pageNumbers", label: "New page order", type: "text", required: true, defaultValue: "" }] },
  { id: "organizer", title: "Page organizer", description: "Build a new page arrangement in one workflow", category: "Organize", endpoint: "/general/rearrange-pages", route: "/pdf-organizer", accept: "application/pdf", parameters: [{ name: "pageNumbers", label: "Page order", type: "text", required: true, defaultValue: "" }] },
  { id: "remove-images", title: "Remove images", description: "Remove embedded images while preserving text", category: "Organize", endpoint: "/general/remove-image-pdf", route: "/remove-image-pdf", accept: "application/pdf" },
  { id: "scale", title: "Scale pages", description: "Resize page content by a percentage", category: "Organize", endpoint: "/general/scale-pages", route: "/scale-pages", accept: "application/pdf", parameters: [{ name: "scaleFactor", label: "Scale percentage", type: "number", required: true, defaultValue: 100, min: 1 }] },
  { id: "layout", title: "Multiple page layout", description: "Place several pages onto one or more sheets", category: "Organize", endpoint: "/general/multi-page-layout", route: "/multi-page-layout", accept: "application/pdf", parameters: [{ name: "pagesPerSheet", label: "Pages per sheet", type: "select", options: ["2", "4", "9", "16"], defaultValue: "2" }] },
  { id: "overlay", title: "Overlay PDFs", description: "Overlay a PDF on top of another PDF", category: "Organize", endpoint: "/general/overlay-pdfs", route: "/overlay-pdf", accept: "application/pdf", extraFile: { name: "overlayFiles", label: "Overlay PDFs", accept: "application/pdf", multiple: true }, parameters: [{ name: "overlayMode", label: "Overlay mode", type: "select", options: ["SequentialOverlay", "InterleavedOverlay"], defaultValue: "SequentialOverlay" }, { name: "overlayPosition", label: "Position (0 = foreground, 1 = background)", type: "select", options: ["0", "1"], defaultValue: "0" }] },
  { id: "single-page", title: "PDF to single page", description: "Join every page into one continuous page", category: "Organize", endpoint: "/general/pdf-to-single-page", route: "/pdf-to-single-page", accept: "application/pdf" },

  { id: "compress", title: "Compress PDF", description: "Reduce PDF size while preserving quality", category: "Optimize", endpoint: "/misc/compress-pdf", route: "/compress-pdf", accept: "application/pdf", parameters: [{ name: "optimizeLevel", label: "Compression", type: "select", options: ["1", "2", "3", "4"], defaultValue: "2" }] },
  { id: "repair", title: "Repair PDF", description: "Recover readable pages from damaged PDFs", category: "Optimize", endpoint: "/misc/repair", route: "/repair", accept: "application/pdf" },
  { id: "flatten", title: "Flatten PDF", description: "Flatten interactive elements and annotations", category: "Optimize", endpoint: "/misc/flatten", route: "/flatten", accept: "application/pdf" },
  { id: "remove-blanks", title: "Remove blank pages", description: "Detect and remove pages with little or no content", category: "Optimize", endpoint: "/misc/remove-blanks", route: "/remove-blanks", accept: "application/pdf" },
  { id: "extract-images", title: "Extract images", description: "Extract every image into a downloadable archive", category: "Extract", endpoint: "/misc/extract-images", route: "/extract-images", accept: "application/pdf", response: "zip" },
  { id: "extract-scans", title: "Extract image scans", description: "Detect and export scanned page images", category: "Extract", endpoint: "/misc/extract-image-scans", route: "/extract-image-scans", accept: "application/pdf", response: "zip" },
  { id: "add-image", title: "Add image", description: "Place an image over a PDF", category: "Edit", endpoint: "/misc/add-image", route: "/add-image", accept: "application/pdf", extraFile: { name: "imageFile", label: "Image", accept: "image/png,image/jpeg,image/svg+xml" }, parameters: [{ name: "x", label: "Horizontal position (points)", type: "number", defaultValue: 50 }, { name: "y", label: "Vertical position (points)", type: "number", defaultValue: 50 }, { name: "everyPage", label: "Add to every page", type: "boolean", defaultValue: false }] },
  { id: "page-numbers", title: "Add page numbers", description: "Add configurable page numbers", category: "Edit", endpoint: "/misc/add-page-numbers", route: "/add-page-numbers", accept: "application/pdf", parameters: [{ name: "fontType", label: "Font", type: "select", options: ["helvetica", "courier", "times"], defaultValue: "helvetica" }, { name: "position", label: "Position (1–3 top, 7–9 bottom)", type: "select", options: ["1", "2", "3", "7", "8", "9"], defaultValue: "8" }] },
  { id: "stamp", title: "Add stamp", description: "Stamp text or a graphic onto PDF pages", category: "Edit", endpoint: "/misc/add-stamp", route: "/stamp", accept: "application/pdf", parameters: [{ name: "text", label: "Stamp text", type: "text", required: true, defaultValue: "APPROVED" }, { name: "position", label: "Position", type: "select", options: ["top-left", "top-right", "bottom-left", "bottom-right", "center"], defaultValue: "top-right" }] },
  { id: "metadata", title: "Change metadata", description: "Update title, author, subject and keywords", category: "Edit", endpoint: "/misc/update-metadata", route: "/change-metadata", accept: "application/pdf", parameters: [{ name: "title", label: "Title", type: "text" }, { name: "author", label: "Author", type: "text" }, { name: "subject", label: "Subject", type: "text" }, { name: "keywords", label: "Keywords", type: "text" }] },
  { id: "color", title: "Replace or invert color", description: "Replace or invert colors in a PDF", category: "Edit", endpoint: "/misc/replace-invert-pdf", route: "/replace-and-invert-color-pdf", accept: "application/pdf", parameters: [{ name: "replaceType", label: "Operation", type: "select", options: ["replace", "invert"], defaultValue: "invert" }] },
  { id: "auto-split", title: "Auto split PDF", description: "Detect and split individual scanned pages", category: "Organize", endpoint: "/misc/auto-split-pdf", route: "/auto-split-pdf", accept: "application/pdf", response: "zip" },
  { id: "auto-rename", title: "Auto rename", description: "Rename a PDF using detected document metadata", category: "Organize", endpoint: "/misc/auto-rename", route: "/auto-rename", accept: "application/pdf" },
  { id: "show-js", title: "Show JavaScript", description: "Inspect JavaScript embedded in a PDF", category: "Review", endpoint: "/misc/show-javascript", route: "/show-javascript", accept: "application/pdf", response: "text" },
  { id: "scanner-effect", title: "Scanner effect", description: "Apply a scanned-document appearance", category: "Edit", endpoint: "/misc/scanner-effect", route: "/scanner-effect", accept: "application/pdf" },
  { id: "unlock-forms", title: "Unlock PDF forms", description: "Remove restrictions from PDF form fields", category: "Security", endpoint: "/misc/unlock-pdf-forms", route: "/unlock-pdf-forms", accept: "application/pdf" },

  { id: "ocr", title: "OCR PDF", description: "Make scanned text searchable and selectable", category: "Extract", endpoint: "/misc/ocr-pdf", route: "/ocr-pdf", accept: "application/pdf", parameters: [{ name: "languages", label: "OCR language", type: "select", options: ["eng", "fra", "deu", "spa", "ita", "por", "rus", "chi_sim"], defaultValue: "eng" }, { name: "ocrType", label: "OCR mode", type: "select", options: ["skip-text", "force-ocr"], defaultValue: "skip-text" }] },

  { id: "password", title: "Add password", description: "Require a password to open or edit a PDF", category: "Security", endpoint: "/security/add-password", route: "/add-password", accept: "application/pdf", parameters: [{ name: "password", label: "Password", type: "password", required: true }, { name: "ownerPassword", label: "Owner password", type: "password" }] },
  { id: "remove-password", title: "Remove password", description: "Unlock a PDF when the password is available", category: "Security", endpoint: "/security/remove-password", route: "/remove-password", accept: "application/pdf", parameters: [{ name: "password", label: "Password", type: "password", required: true }] },
  { id: "sanitize", title: "Sanitize PDF", description: "Remove scripts, metadata and other sensitive content", category: "Security", endpoint: "/security/sanitize-pdf", route: "/sanitize-pdf", accept: "application/pdf" },
  { id: "redact", title: "Redact PDF", description: "Submit a redaction plan and remove matching content", category: "Security", endpoint: "/security/redact-execute", route: "/redact", accept: "application/pdf", parameters: [{ name: "terms", label: "Text to redact", type: "text", required: true }] },
  { id: "auto-redact", title: "Automatic redaction", description: "Detect and redact sensitive text patterns", category: "Security", endpoint: "/security/auto-redact", route: "/auto-redact", accept: "application/pdf", parameters: [{ name: "redactType", label: "Redaction type", type: "select", options: ["personal", "custom"], defaultValue: "personal" }] },
  { id: "watermark", title: "Add watermark", description: "Apply text watermarking across the document", category: "Security", endpoint: "/security/add-watermark", route: "/add-watermark", accept: "application/pdf", parameters: [{ name: "watermarkText", label: "Watermark text", type: "text", required: true, defaultValue: "CONFIDENTIAL" }, { name: "rotation", label: "Rotation", type: "number", defaultValue: 45 }, { name: "opacity", label: "Opacity", type: "number", defaultValue: 50, min: 0, max: 100 }] },
  { id: "pdf-info", title: "PDF information", description: "Inspect document metadata and structure", category: "Review", endpoint: "/security/get-info-on-pdf", route: "/get-info-on-pdf", accept: "application/pdf", response: "json" },

  { id: "convert-img", title: "Image to PDF", description: "Convert JPG, PNG or TIFF images to PDF", category: "Convert", endpoint: "/convert/img/pdf", route: "/img-to-pdf", accept: "image/*", multiple: true },
  { id: "flipbook", title: "Flipbook maker", description: "Turn PDFs and images into an interactive flipbook", category: "Convert", endpoint: "", route: "/flipbook", localOnly: true },
  { id: "convert-html", title: "HTML to PDF", description: "Convert an HTML file or page export to PDF", category: "Convert", endpoint: "/convert/html/pdf", route: "/html-to-pdf", accept: "text/html,.html,.htm" },
  { id: "convert-markdown", title: "Markdown to PDF", description: "Convert Markdown to a formatted PDF", category: "Convert", endpoint: "/convert/markdown/pdf", route: "/markdown-to-pdf", accept: ".md,text/markdown" },
  { id: "convert-file", title: "File to PDF", description: "Convert supported office and document files", category: "Convert", endpoint: "/convert/file/pdf", route: "/file-to-pdf", accept: ".doc,.docx,.ppt,.pptx,.xls,.xlsx,.odt,.odp,.ods,.rtf" },
  { id: "convert-ebook", title: "Ebook to PDF", description: "Convert EPUB or ebook formats to PDF", category: "Convert", endpoint: "/convert/ebook/pdf", route: "/ebook-to-pdf", accept: ".epub,.mobi,.azw3" },
  { id: "pdf-img", title: "PDF to image", description: "Export PDF pages as PNG or JPG images", category: "Convert", endpoint: "/convert/pdf/img", route: "/pdf-to-img", accept: "application/pdf", parameters: [{ name: "imageFormat", label: "Image format", type: "select", options: ["png", "jpg"], defaultValue: "png" }], response: "zip" },
  { id: "pdf-html", title: "PDF to HTML", description: "Convert PDF content to HTML", category: "Convert", endpoint: "/convert/pdf/html", route: "/pdf-to-html", accept: "application/pdf", response: "file" },
  { id: "pdf-word", title: "PDF to Word", description: "Convert PDF to DOCX", category: "Convert", endpoint: "/convert/pdf/word", route: "/pdf-to-word", accept: "application/pdf", response: "file", parameters: [{ name: "outputFormat", label: "Output format", type: "select", options: ["docx", "odt"], defaultValue: "docx" }] },
  { id: "pdf-presentation", title: "PDF to presentation", description: "Convert PDF to PPTX slides", category: "Convert", endpoint: "/convert/pdf/presentation", route: "/pdf-to-presentation", accept: "application/pdf", response: "file", parameters: [{ name: "outputFormat", label: "Output format", type: "select", options: ["pptx", "odp"], defaultValue: "pptx" }] },
  { id: "pdf-text", title: "PDF to text", description: "Extract searchable document text", category: "Convert", endpoint: "/convert/pdf/text", route: "/pdf-to-text", accept: "application/pdf", parameters: [{ name: "outputFormat", label: "Output format", type: "select", options: ["txt"], defaultValue: "txt" }], response: "text" },
  { id: "pdf-xml", title: "PDF to XML", description: "Export PDF structure as XML", category: "Convert", endpoint: "/convert/pdf/xml", route: "/pdf-to-xml", accept: "application/pdf", response: "text" },
  { id: "pdf-csv", title: "PDF to CSV", description: "Extract tabular document data", category: "Convert", endpoint: "/convert/pdf/csv", route: "/pdf-to-csv", accept: "application/pdf", response: "text" },
  { id: "pdf-markdown", title: "PDF to Markdown", description: "Convert PDF content to Markdown", category: "Convert", endpoint: "/convert/pdf/markdown", route: "/pdf-to-markdown", accept: "application/pdf", response: "text" },
  { id: "pdf-pdfa", title: "PDF to PDF/A", description: "Create a standards-compliant archive PDF", category: "Convert", endpoint: "/convert/pdf/pdfa", route: "/pdf-to-pdfa", accept: "application/pdf" },
  { id: "pdf-cbr", title: "PDF to CBR", description: "Convert PDF into a comic archive", category: "Convert", endpoint: "/convert/pdf/cbr", route: "/pdf-to-cbr", accept: "application/pdf", response: "zip" },
  { id: "pdf-cbz", title: "PDF to CBZ", description: "Convert PDF into a comic archive", category: "Convert", endpoint: "/convert/pdf/cbz", route: "/pdf-to-cbz", accept: "application/pdf", response: "zip" },
  { id: "compare", title: "Compare PDFs", description: "Compare extracted text from two PDFs page by page", category: "Review", endpoint: "/general/compare", route: "/compare", accept: "application/pdf", multiple: true, localOnly: true },
];

export function serializeToolParameter(toolId: string, name: string, value: string | number | boolean) {
  return toolId === "scale" && name === "scaleFactor" ? String(Number(value) / 100) : String(value);
}
