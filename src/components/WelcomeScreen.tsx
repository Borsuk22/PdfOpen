import { useCallback, useEffect, useState } from 'react';
import './WelcomeScreen.css';

interface Props {
  onOpenFile: () => void;
  onFileDrop: (file: File) => void;
}

export default function WelcomeScreen({ onOpenFile, onFileDrop }: Props) {
  const [dragOver, setDragOver] = useState(false);
  const [recentFiles, setRecentFiles] = useState<{ path: string; name: string }[]>([]);

  useEffect(() => {
    window.electronAPI?.getRecentFiles().then(setRecentFiles);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(false);
      const file = e.dataTransfer.files[0];
      if (file) onFileDrop(file);
    },
    [onFileDrop]
  );

  const openRecent = async (filePath: string) => {
    await window.electronAPI?.openRecentFile(filePath);
  };

  return (
    <div
      className={`welcome ${dragOver ? 'welcome--drag' : ''}`}
      onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
      onDragLeave={() => setDragOver(false)}
      onDrop={handleDrop}
    >
      <div className="welcome__content">
        <div className="welcome__logo">
          <svg width="72" height="72" viewBox="0 0 72 72" fill="none">
            <rect width="72" height="72" rx="16" fill="#0078d4" />
            <path d="M20 18h22l10 10v26a2 2 0 01-2 2H20a2 2 0 01-2-2V20a2 2 0 012-2z" fill="white" fillOpacity="0.9" />
            <path d="M42 18v10h10" fill="white" fillOpacity="0.6" />
            <text x="36" y="48" textAnchor="middle" fill="#0078d4" fontSize="14" fontWeight="bold" fontFamily="Segoe UI">PDF</text>
          </svg>
        </div>

        <h1 className="welcome__title">PdfOpen</h1>
        <p className="welcome__subtitle">Офлайн PDF-ридер для Windows</p>
        <p className="welcome__hint">Работает без интернета — все файлы обрабатываются на вашем компьютере</p>

        <button className="welcome__btn" onClick={onOpenFile}>
          Открыть PDF файл
        </button>

        <p className="welcome__drop">или перетащите файл сюда</p>

        {recentFiles.length > 0 && (
          <div className="welcome__recent">
            <h2>Недавние файлы</h2>
            <ul>
              {recentFiles.map((f) => (
                <li key={f.path}>
                  <button onClick={() => openRecent(f.path)} title={f.path}>
                    {f.name}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
