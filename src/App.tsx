import { useCallback, useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import { extractOutline, loadPdfFromBase64, loadPdfFromFile } from './lib/pdf';
import { FitMode, OutlineItem, PdfDocumentInfo, Theme, ViewMode } from './types';
import Toolbar from './components/Toolbar';
import Sidebar from './components/Sidebar';
import PdfViewer from './components/PdfViewer';
import SearchPanel from './components/SearchPanel';
import WelcomeScreen from './components/WelcomeScreen';
import './styles/App.css';

const ZOOM_MIN = 0.25;
const ZOOM_MAX = 5;
const ZOOM_STEP = 0.25;

export default function App() {
  const [pdf, setPdf] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
  const [docInfo, setDocInfo] = useState<PdfDocumentInfo | null>(null);
  const [outline, setOutline] = useState<OutlineItem[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [viewMode, setViewMode] = useState<ViewMode>('continuous');
  const [fitMode, setFitMode] = useState<FitMode>('auto');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [searchOpen, setSearchOpen] = useState(false);
  const [theme, setTheme] = useState<Theme>('dark');
  const [drawMode, setDrawMode] = useState(false);
  const [drawColor, setDrawColor] = useState('#ff2d55');
  const [drawSize] = useState(3);
  const [clearDrawingsToken, setClearDrawingsToken] = useState(0);
  const viewerRef = useRef<HTMLDivElement>(null);

  const numPages = pdf?.numPages ?? 0;

  const loadDocument = useCallback(async (doc: pdfjsLib.PDFDocumentProxy, info: PdfDocumentInfo) => {
    setPdf(doc);
    setDocInfo(info);
    setCurrentPage(1);
    setZoom(1);
    setRotation(0);
    setFitMode('auto');
    setDrawMode(false);
    setClearDrawingsToken((v) => v + 1);
    const items = await extractOutline(doc);
    setOutline(items);
  }, []);

  const handleOpenFile = useCallback(async () => {
    if (window.electronAPI) {
      await window.electronAPI.openPdfDialog();
    }
  }, []);

  const handleFileDrop = useCallback(async (file: File) => {
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) return;
    const doc = await loadPdfFromFile(file);
    await loadDocument(doc, {
      fileName: file.name,
      filePath: file.name,
      numPages: doc.numPages,
    });
  }, [loadDocument]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    if (!window.electronAPI) return;

    const unsubLoad = window.electronAPI.onPdfLoaded(async (payload) => {
      const doc = await loadPdfFromBase64(payload.data);
      await loadDocument(doc, {
        fileName: payload.fileName,
        filePath: payload.filePath,
        numPages: doc.numPages,
      });
    });

    const commands: [string, () => void][] = [
      ['zoom-in', () => setZoom((z) => Math.min(ZOOM_MAX, z + ZOOM_STEP))],
      ['zoom-out', () => setZoom((z) => Math.max(ZOOM_MIN, z - ZOOM_STEP))],
      ['fit-width', () => setFitMode('width')],
      ['next-page', () => setCurrentPage((p) => Math.min(numPages || p, p + 1))],
      ['prev-page', () => setCurrentPage((p) => Math.max(1, p - 1))],
      ['first-page', () => setCurrentPage(1)],
      ['last-page', () => setCurrentPage(numPages || 1)],
      ['print', () => window.print()],
    ];

    const unsubs = commands.map(([cmd, fn]) => window.electronAPI.onCommand(cmd, fn));

    return () => {
      unsubLoad();
      unsubs.forEach((u) => u());
    };
  }, [loadDocument, numPages]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.key === 'f') {
        e.preventDefault();
        setSearchOpen(true);
      }
      if (e.ctrlKey && e.key === 'o') {
        e.preventDefault();
        handleOpenFile();
      }
      if (e.ctrlKey && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        setDrawMode((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleOpenFile]);

  const goToPage = (page: number) => {
    setCurrentPage(Math.max(1, Math.min(numPages, page)));
  };

  return (
    <div className="app" data-theme={theme}>
      <Toolbar
        docInfo={docInfo}
        currentPage={currentPage}
        numPages={numPages}
        zoom={zoom}
        rotation={rotation}
        viewMode={viewMode}
        fitMode={fitMode}
        sidebarOpen={sidebarOpen}
        searchOpen={searchOpen}
        theme={theme}
        drawMode={drawMode}
        drawColor={drawColor}
        onOpenFile={handleOpenFile}
        onPageChange={goToPage}
        onZoomChange={setZoom}
        onRotationChange={setRotation}
        onViewModeChange={setViewMode}
        onFitModeChange={setFitMode}
        onToggleSidebar={() => setSidebarOpen((v) => !v)}
        onToggleSearch={() => setSearchOpen((v) => !v)}
        onThemeChange={setTheme}
        onToggleDrawMode={() => setDrawMode((v) => !v)}
        onDrawColorChange={setDrawColor}
        onClearDrawings={() => setClearDrawingsToken((v) => v + 1)}
      />

      <div className="app-body">
        {sidebarOpen && pdf && (
          <Sidebar
            pdf={pdf}
            numPages={numPages}
            currentPage={currentPage}
            outline={outline}
            onPageSelect={goToPage}
          />
        )}

        <div className="viewer-area">
          {!pdf ? (
            <WelcomeScreen onOpenFile={handleOpenFile} onFileDrop={handleFileDrop} />
          ) : (
            <PdfViewer
              ref={viewerRef}
              pdf={pdf}
              currentPage={currentPage}
              zoom={zoom}
              rotation={rotation}
              viewMode={viewMode}
              fitMode={fitMode}
              drawMode={drawMode}
              drawColor={drawColor}
              drawSize={drawSize}
              clearDrawingsToken={clearDrawingsToken}
              onPageChange={goToPage}
              onFitModeApplied={() => setFitMode('auto')}
            />
          )}
        </div>

        {searchOpen && pdf && (
          <SearchPanel
            pdf={pdf}
            onClose={() => setSearchOpen(false)}
            onResultClick={goToPage}
          />
        )}
      </div>
    </div>
  );
}
