let pdfModulePromise;

async function getPdfJs() {
  if (!pdfModulePromise) {
    pdfModulePromise = Promise.all([
      import("pdfjs-dist"),
      import("pdfjs-dist/build/pdf.worker.min.mjs?url"),
    ]).then(([pdfjs, worker]) => {
      pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
      return pdfjs;
    });
  }
  return pdfModulePromise;
}

export async function extractText(file) {
  const extension = file.name.split(".").pop()?.toLowerCase();

  if (extension === "pdf") {
    const pdfjs = await getPdfJs();
    const document = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
    const pages = [];
    for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
      const page = await document.getPage(pageNumber);
      const content = await page.getTextContent();
      const text = content.items.map((item) => item.str || "").join(" ").trim();
      if (text) pages.push(`[Page ${pageNumber}]\n${text}`);
    }
    const result = pages.join("\n\n");
    if (!result.trim()) throw new Error("No selectable text found; scanned PDFs need OCR first.");
    return result;
  }

  if (["txt", "md"].includes(extension)) {
    const result = await file.text();
    if (!result.trim()) throw new Error("The file contains no readable text.");
    return result;
  }

  throw new Error("Supported formats are PDF, TXT, and Markdown.");
}