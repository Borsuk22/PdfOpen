import { forwardRef, useCallback, useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import { FitMode, ViewMode } from '../types';
import './PdfViewer.css';

interface Props {
  pdf: pdfjsLib.PDFDocumentProxy;
  currentPage: number;
  zoom: number;
  rotation: number;
  viewMode: ViewMode;
  fitMode: FitMode;
  drawMode: boolean;
  drawColor: string;
  drawSize: number;
  clearDrawingsToken: number;
  onPageChange: (page: number) => void;
  onFitModeApplied: () => void;
}

interface DrawPoint {
  x: number;
  y: number;
}

interface DrawStroke {
  color: string;
  size: number;
  points: DrawPoint[];
}

const PdfViewer = forwardRef<HTMLDivElement, Props>(function PdfViewer(
  {
    pdf,
    currentPage,
    zoom,
    rotation,
    viewMode,
    fitMode,
    drawMode,
    drawColor,
    drawSize,
    clearDrawingsToken,
    onPageChange,
    onFitModeApplied,
  },
  ref
) {
  const containerRef = useRef<HTMLDivElement>(null);
  const pageRefs = useRef<Map<number, HTMLDivElement>>(new Map());
  const [containerWidth, setContainerWidth] = useState(800);
  const renderingRef = useRef(new Set<number>());
  const drawingsRef = useRef<Record<number, DrawStroke[]>>({});
  const activeStrokeRef = useRef<{ pageNum: number; pointerId: number; stroke: DrawStroke } | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      setContainerWidth(entry.contentRect.width - 32);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const getScale = useCallback(
    async (page: pdfjsLib.PDFPageProxy): Promise<number> => {
      const baseViewport = page.getViewport({ scale: 1, rotation });
      if (fitMode === 'width') {
        onFitModeApplied();
        return containerWidth / baseViewport.width;
      }
      if (fitMode === 'page') {
        onFitModeApplied();
        const h = containerRef.current?.clientHeight ?? 800;
        return Math.min(containerWidth / baseViewport.width, (h - 48) / baseViewport.height);
      }
      return zoom;
    },
    [containerWidth, fitMode, rotation, zoom, onFitModeApplied]
  );

  const renderPage = useCallback(
    async (pageNum: number) => {
      if (renderingRef.current.has(pageNum)) return;
      renderingRef.current.add(pageNum);

      const pageEl = pageRefs.current.get(pageNum);
      if (!pageEl) {
        renderingRef.current.delete(pageNum);
        return;
      }

      const page = await pdf.getPage(pageNum);
      const scale = await getScale(page);
      const viewport = page.getViewport({ scale, rotation });

      const canvas = pageEl.querySelector('.pdf-page__canvas') as HTMLCanvasElement | null;
      const drawCanvas = pageEl.querySelector('.pdf-page__draw') as HTMLCanvasElement | null;
      const textLayer = pageEl.querySelector('.pdf-page__text') as HTMLDivElement | null;
      if (!canvas || !drawCanvas || !textLayer) {
        renderingRef.current.delete(pageNum);
        return;
      }

      canvas.width = viewport.width;
      canvas.height = viewport.height;
      canvas.style.width = `${viewport.width}px`;
      canvas.style.height = `${viewport.height}px`;

      pageEl.style.width = `${viewport.width}px`;
      pageEl.style.height = `${viewport.height}px`;

      const ctx = canvas.getContext('2d')!;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      await page.render({ canvasContext: ctx, viewport, canvas }).promise;

      drawCanvas.width = viewport.width;
      drawCanvas.height = viewport.height;
      drawCanvas.style.width = `${viewport.width}px`;
      drawCanvas.style.height = `${viewport.height}px`;

      textLayer.style.width = `${viewport.width}px`;
      textLayer.style.height = `${viewport.height}px`;
      textLayer.innerHTML = '';

      const textContent = await page.getTextContent();
      const textLayerInstance = new pdfjsLib.TextLayer({
        textContentSource: textContent,
        container: textLayer,
        viewport,
      });
      await textLayerInstance.render();

      const drawCtx = drawCanvas.getContext('2d');
      if (drawCtx) {
        drawCtx.clearRect(0, 0, drawCanvas.width, drawCanvas.height);
        const strokes = drawingsRef.current[pageNum] ?? [];
        for (const stroke of strokes) {
          if (stroke.points.length < 2) continue;
          drawCtx.strokeStyle = stroke.color;
          drawCtx.lineWidth = stroke.size;
          drawCtx.lineCap = 'round';
          drawCtx.lineJoin = 'round';
          drawCtx.beginPath();
          drawCtx.moveTo(stroke.points[0].x * drawCanvas.width, stroke.points[0].y * drawCanvas.height);
          for (let i = 1; i < stroke.points.length; i++) {
            drawCtx.lineTo(stroke.points[i].x * drawCanvas.width, stroke.points[i].y * drawCanvas.height);
          }
          drawCtx.stroke();
        }
      }

      renderingRef.current.delete(pageNum);
    },
    [pdf, getScale, rotation]
  );

  useEffect(() => {
    const pages = viewMode === 'single' ? [currentPage] : Array.from({ length: pdf.numPages }, (_, i) => i + 1);
    pages.forEach((p) => renderPage(p));
  }, [pdf, currentPage, zoom, rotation, viewMode, fitMode, containerWidth, renderPage, clearDrawingsToken]);

  useEffect(() => {
    if (viewMode === 'single') return;
    const el = pageRefs.current.get(currentPage);
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [currentPage, viewMode]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || viewMode === 'single') return;

    const onScroll = () => {
      const pages = Array.from(pageRefs.current.entries());
      const containerTop = container.getBoundingClientRect().top;
      for (const [num, el] of pages) {
        const rect = el.getBoundingClientRect();
        if (rect.top <= containerTop + 100 && rect.bottom > containerTop) {
          if (num !== currentPage) onPageChange(num);
          break;
        }
      }
    };

    container.addEventListener('scroll', onScroll, { passive: true });
    return () => container.removeEventListener('scroll', onScroll);
  }, [viewMode, currentPage, onPageChange]);

  const pages = viewMode === 'single'
    ? [currentPage]
    : Array.from({ length: pdf.numPages }, (_, i) => i + 1);

  useEffect(() => {
    drawingsRef.current = {};
    const pageNumbers = Array.from(pageRefs.current.keys());
    pageNumbers.forEach((p) => renderPage(p));
  }, [clearDrawingsToken, renderPage]);

  const redrawCurrentStroke = (pageNum: number) => {
    const pageEl = pageRefs.current.get(pageNum);
    const drawCanvas = pageEl?.querySelector('.pdf-page__draw') as HTMLCanvasElement | null;
    if (!drawCanvas) return;
    const drawCtx = drawCanvas.getContext('2d');
    if (!drawCtx) return;
    drawCtx.clearRect(0, 0, drawCanvas.width, drawCanvas.height);
    const strokes = drawingsRef.current[pageNum] ?? [];
    for (const stroke of strokes) {
      if (stroke.points.length < 2) continue;
      drawCtx.strokeStyle = stroke.color;
      drawCtx.lineWidth = stroke.size;
      drawCtx.lineCap = 'round';
      drawCtx.lineJoin = 'round';
      drawCtx.beginPath();
      drawCtx.moveTo(stroke.points[0].x * drawCanvas.width, stroke.points[0].y * drawCanvas.height);
      for (let i = 1; i < stroke.points.length; i++) {
        drawCtx.lineTo(stroke.points[i].x * drawCanvas.width, stroke.points[i].y * drawCanvas.height);
      }
      drawCtx.stroke();
    }

    const active = activeStrokeRef.current;
    if (active && active.pageNum === pageNum && active.stroke.points.length > 1) {
      drawCtx.strokeStyle = active.stroke.color;
      drawCtx.lineWidth = active.stroke.size;
      drawCtx.lineCap = 'round';
      drawCtx.lineJoin = 'round';
      drawCtx.beginPath();
      drawCtx.moveTo(active.stroke.points[0].x * drawCanvas.width, active.stroke.points[0].y * drawCanvas.height);
      for (let i = 1; i < active.stroke.points.length; i++) {
        drawCtx.lineTo(active.stroke.points[i].x * drawCanvas.width, active.stroke.points[i].y * drawCanvas.height);
      }
      drawCtx.stroke();
    }
  };

  const onDrawPointerDown = (e: React.PointerEvent<HTMLCanvasElement>, pageNum: number) => {
    if (!drawMode) return;
    e.preventDefault();
    const rect = e.currentTarget.getBoundingClientRect();
    activeStrokeRef.current = {
      pageNum,
      pointerId: e.pointerId,
      stroke: {
        color: drawColor,
        size: drawSize,
        points: [{ x: (e.clientX - rect.left) / rect.width, y: (e.clientY - rect.top) / rect.height }],
      },
    };
    e.currentTarget.setPointerCapture(e.pointerId);
    redrawCurrentStroke(pageNum);
  };

  const onDrawPointerMove = (e: React.PointerEvent<HTMLCanvasElement>, pageNum: number) => {
    const active = activeStrokeRef.current;
    if (!active || !drawMode || active.pageNum !== pageNum || active.pointerId !== e.pointerId) return;
    const rect = e.currentTarget.getBoundingClientRect();
    active.stroke.points.push({
      x: (e.clientX - rect.left) / rect.width,
      y: (e.clientY - rect.top) / rect.height,
    });
    redrawCurrentStroke(pageNum);
  };

  const onDrawPointerUp = (e: React.PointerEvent<HTMLCanvasElement>, pageNum: number) => {
    const active = activeStrokeRef.current;
    if (!active || active.pageNum !== pageNum || active.pointerId !== e.pointerId) return;
    if (!drawingsRef.current[pageNum]) drawingsRef.current[pageNum] = [];
    drawingsRef.current[pageNum].push(active.stroke);
    activeStrokeRef.current = null;
    redrawCurrentStroke(pageNum);
  };

  return (
    <div className="pdf-viewer" ref={(node) => {
      (containerRef as React.MutableRefObject<HTMLDivElement | null>).current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    }}>
      <div className="pdf-viewer__pages">
        {pages.map((pageNum) => (
          <div
            key={pageNum}
            className="pdf-page"
            ref={(el) => {
              if (el) pageRefs.current.set(pageNum, el);
              else pageRefs.current.delete(pageNum);
            }}
            data-page={pageNum}
          >
            <canvas className="pdf-page__canvas" />
            <canvas
              className={`pdf-page__draw ${drawMode ? 'pdf-page__draw--active' : ''}`}
              onPointerDown={(e) => onDrawPointerDown(e, pageNum)}
              onPointerMove={(e) => onDrawPointerMove(e, pageNum)}
              onPointerUp={(e) => onDrawPointerUp(e, pageNum)}
              onPointerCancel={(e) => onDrawPointerUp(e, pageNum)}
            />
            <div className={`pdf-page__text ${drawMode ? 'pdf-page__text--disabled' : ''}`} />
          </div>
        ))}
      </div>
    </div>
  );
});

export default PdfViewer;
