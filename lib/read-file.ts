import { MAX_PAGES, paginate, type Doc } from "./documents";

/** Reads a PDF or text file in the browser. The file itself is never uploaded. */
export async function readFile(file: File): Promise<Doc> {
  if (file.size > 25_000_000) throw new Error("This file is over 25 MB.");
  const isPdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name);
  if (!isPdf) {
    if (!/\.(txt|md)$/i.test(file.name) && !file.type.startsWith("text/")) throw new Error("Choose a PDF or a text file.");
    return { name: file.name, pages: paginate(await file.text()) };
  }

  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
  let pdf;
  try {
    pdf = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
  } catch {
    throw new Error("This PDF could not be opened. It may be damaged or locked with a password.");
  }
  if (pdf.numPages > MAX_PAGES) throw new Error(`This PDF has ${pdf.numPages} pages. The limit is ${MAX_PAGES}.`);
  const pages: string[] = [];
  for (let n = 1; n <= pdf.numPages; n++) {
    const { items } = await (await pdf.getPage(n)).getTextContent();
    pages.push(items.map((i) => ("str" in i ? i.str + (i.hasEOL ? "\n" : "") : "")).join(""));
  }
  if (pages.join("").trim().length < 100) throw new Error("This PDF has no readable text. It is probably a scan.");
  return { name: file.name, pages };
}
