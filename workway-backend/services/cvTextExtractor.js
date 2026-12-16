// Extracts plain text from an uploaded PDF CV (pdf-parse v2, needs Node.js 20.16+ or 22.3+).
const { PDFParse } = require("pdf-parse");

const MAX_PAGES = 10;
const MAX_CHARS = 60000;

async function extractPdfText(buffer) {
  const parser = new PDFParse({ data: new Uint8Array(buffer) });

  try {
    const result = await parser.getText({ first: MAX_PAGES });
    return String(result.text || "")
      .replace(/\u0000/g, "")
      .replace(/^-- \d+ of \d+ --$/gm, "") // page markers added by pdf-parse
      .replace(/[ \t]+\n/g, "\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim()
      .slice(0, MAX_CHARS);
  } finally {
    await parser.destroy();
  }
}

module.exports = { extractPdfText };
