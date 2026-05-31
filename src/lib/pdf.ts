import { OutlineItem } from '../types';

import * as pdfjsLib from 'pdfjs-dist';
import pdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorker;

export { pdfjsLib };

export async function loadPdfFromBase64(base64: string) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return pdfjsLib.getDocument({ data: bytes }).promise;
}

export async function loadPdfFromFile(file: File) {
  const buffer = await file.arrayBuffer();
  return pdfjsLib.getDocument({ data: buffer }).promise;
}

export async function extractOutline(pdf: pdfjsLib.PDFDocumentProxy): Promise<OutlineItem[]> {
  try {
    const outline = await pdf.getOutline();
    if (!outline) return [];

    async function resolveItem(item: pdfjsLib.OutlineNode): Promise<OutlineItem> {
      let page = 1;
      if (item.dest) {
        const dest = typeof item.dest === 'string' ? await pdf.getDestination(item.dest) : item.dest;
        if (dest && dest[0]) {
          const pageIndex = await pdf.getPageIndex(dest[0] as pdfjsLib.RefProxy);
          page = pageIndex + 1;
        }
      }
      const children = item.items?.length
        ? await Promise.all(item.items.map(resolveItem))
        : undefined;
      return { title: item.title, page, items: children };
    }

    return Promise.all(outline.map(resolveItem));
  } catch {
    return [];
  }
}

export async function searchInPdf(
  pdf: pdfjsLib.PDFDocumentProxy,
  query: string,
  onProgress?: (page: number, total: number) => void
): Promise<{ page: number; index: number; text: string }[]> {
  const results: { page: number; index: number; text: string }[] = [];
  const lowerQuery = query.toLowerCase();
  const total = pdf.numPages;

  for (let i = 1; i <= total; i++) {
    onProgress?.(i, total);
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const text = content.items
      .map((item) => ('str' in item ? item.str : ''))
      .join(' ');

    let start = 0;
    const lowerText = text.toLowerCase();
    while (true) {
      const idx = lowerText.indexOf(lowerQuery, start);
      if (idx === -1) break;
      results.push({
        page: i,
        index: idx,
        text: text.slice(Math.max(0, idx - 20), idx + query.length + 20),
      });
      start = idx + 1;
    }
  }

  return results;
}
