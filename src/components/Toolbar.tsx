import { FitMode, PdfDocumentInfo, Theme, ViewMode } from '../types';
import './Toolbar.css';

interface Props {
  docInfo: PdfDocumentInfo | null;
  currentPage: number;
  numPages: number;
  zoom: number;
  rotation: number;
  viewMode: ViewMode;
  fitMode: FitMode;
  sidebarOpen: boolean;
  searchOpen: boolean;
  theme: Theme;
  drawMode: boolean;
  drawColor: string;
  onOpenFile: () => void;
  onPageChange: (page: number) => void;
  onZoomChange: (zoom: number) => void;
  onRotationChange: (rotation: number) => void;
  onViewModeChange: (mode: ViewMode) => void;
  onFitModeChange: (mode: FitMode) => void;
  onToggleSidebar: () => void;
  onToggleSearch: () => void;
  onThemeChange: (theme: Theme) => void;
  onToggleDrawMode: () => void;
  onDrawColorChange: (color: string) => void;
  onClearDrawings: () => void;
}

function Icon({ children }: { children: React.ReactNode }) {
  return <span className="toolbar__icon">{children}</span>;
}

export default function Toolbar({
  docInfo,
  currentPage,
  numPages,
  zoom,
  rotation,
  viewMode,
  fitMode,
  sidebarOpen,
  searchOpen,
  theme,
  drawMode,
  drawColor,
  onOpenFile,
  onPageChange,
  onZoomChange,
  onRotationChange,
  onViewModeChange,
  onFitModeChange,
  onToggleSidebar,
  onToggleSearch,
  onThemeChange,
  onToggleDrawMode,
  onDrawColorChange,
  onClearDrawings,
}: Props) {
  const pageInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseInt(e.target.value, 10);
    if (!isNaN(val)) onPageChange(val);
  };

  return (
    <header className="toolbar">
      <div className="toolbar__group">
        <button className="toolbar__btn toolbar__btn--primary" onClick={onOpenFile} title="Открыть (Ctrl+O)">
          <Icon>📂</Icon>
          <span>Открыть</span>
        </button>
        {docInfo && (
          <span className="toolbar__filename" title={docInfo.filePath}>
            {docInfo.fileName}
          </span>
        )}
      </div>

      {numPages > 0 && (
        <>
          <div className="toolbar__group toolbar__group--center">
            <button className="toolbar__btn" onClick={() => onPageChange(currentPage - 1)} disabled={currentPage <= 1} title="Предыдущая">
              ◀
            </button>
            <input
              className="toolbar__page-input"
              type="number"
              min={1}
              max={numPages}
              value={currentPage}
              onChange={pageInput}
            />
            <span className="toolbar__pages">/ {numPages}</span>
            <button className="toolbar__btn" onClick={() => onPageChange(currentPage + 1)} disabled={currentPage >= numPages} title="Следующая">
              ▶
            </button>
          </div>

          <div className="toolbar__group">
            <button className="toolbar__btn" onClick={() => onZoomChange(Math.max(0.25, zoom - 0.25))} title="Уменьшить">−</button>
            <span className="toolbar__zoom">{Math.round(zoom * 100)}%</span>
            <button className="toolbar__btn" onClick={() => onZoomChange(Math.min(5, zoom + 0.25))} title="Увеличить">+</button>

            <div className="toolbar__sep" />

            <button
              className={`toolbar__btn ${fitMode === 'width' ? 'toolbar__btn--active' : ''}`}
              onClick={() => onFitModeChange(fitMode === 'width' ? 'auto' : 'width')}
              title="По ширине"
            >
              ⇔
            </button>
            <button
              className={`toolbar__btn ${fitMode === 'page' ? 'toolbar__btn--active' : ''}`}
              onClick={() => onFitModeChange(fitMode === 'page' ? 'auto' : 'page')}
              title="По странице"
            >
              ⬜
            </button>

            <div className="toolbar__sep" />

            <button className="toolbar__btn" onClick={() => onRotationChange((rotation + 90) % 360)} title="Повернуть">
              ↻
            </button>

            <div className="toolbar__sep" />

            <button
              className={`toolbar__btn ${viewMode === 'single' ? 'toolbar__btn--active' : ''}`}
              onClick={() => onViewModeChange(viewMode === 'single' ? 'continuous' : 'single')}
              title="Одна страница / прокрутка"
            >
              {viewMode === 'single' ? '1' : '∞'}
            </button>

            <button
              className={`toolbar__btn ${sidebarOpen ? 'toolbar__btn--active' : ''}`}
              onClick={onToggleSidebar}
              title="Боковая панель"
            >
              ☰
            </button>

            <button
              className={`toolbar__btn ${searchOpen ? 'toolbar__btn--active' : ''}`}
              onClick={onToggleSearch}
              title="Поиск (Ctrl+F)"
            >
              🔍
            </button>

            <button
              className={`toolbar__btn ${drawMode ? 'toolbar__btn--active' : ''}`}
              onClick={onToggleDrawMode}
              title="Рисование (Ctrl+D)"
            >
              ✏️
            </button>

            <label className="toolbar__color-wrap" title="Цвет рисования">
              <input
                className="toolbar__color"
                type="color"
                value={drawColor}
                onChange={(e) => onDrawColorChange(e.target.value)}
              />
            </label>

            <button
              className="toolbar__btn"
              onClick={onClearDrawings}
              title="Очистить рисунки"
            >
              🧹
            </button>

            <button className="toolbar__btn" onClick={() => window.print()} title="Печать (Ctrl+P)">
              🖨
            </button>

            <button
              className="toolbar__btn"
              onClick={() => onThemeChange(theme === 'dark' ? 'light' : 'dark')}
              title="Тема"
            >
              {theme === 'dark' ? '☀' : '🌙'}
            </button>
          </div>
        </>
      )}
    </header>
  );
}
