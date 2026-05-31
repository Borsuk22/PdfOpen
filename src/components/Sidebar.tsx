import { useEffect, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import { OutlineItem } from '../types';
import './Sidebar.css';

interface Props {
  pdf: pdfjsLib.PDFDocumentProxy;
  numPages: number;
  currentPage: number;
  outline: OutlineItem[];
  onPageSelect: (page: number) => void;
}

function OutlineTree({ items, onSelect }: { items: OutlineItem[]; onSelect: (p: number) => void }) {
  return (
    <ul className="sidebar__outline">
      {items.map((item, i) => (
        <li key={i}>
          <button onClick={() => onSelect(item.page)} title={`Стр. ${item.page}`}>
            {item.title}
          </button>
          {item.items && item.items.length > 0 && (
            <OutlineTree items={item.items} onSelect={onSelect} />
          )}
        </li>
      ))}
    </ul>
  );
}

function Thumbnail({ pdf, pageNum, active, onClick }: {
  pdf: pdfjsLib.PDFDocumentProxy;
  pageNum: number;
  active: boolean;
  onClick: () => void;
}) {
  const [src, setSrc] = useState<string>('');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const page = await pdf.getPage(pageNum);
      const viewport = page.getViewport({ scale: 0.2 });
      const canvas = document.createElement('canvas');
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      await page.render({ canvasContext: canvas.getContext('2d')!, viewport, canvas }).promise;
      if (!cancelled) setSrc(canvas.toDataURL());
    })();
    return () => { cancelled = true; };
  }, [pdf, pageNum]);

  return (
    <button className={`sidebar__thumb ${active ? 'sidebar__thumb--active' : ''}`} onClick={onClick}>
      {src ? <img src={src} alt={`Стр. ${pageNum}`} draggable={false} /> : <div className="sidebar__thumb-placeholder" />}
      <span>{pageNum}</span>
    </button>
  );
}

export default function Sidebar({ pdf, numPages, currentPage, outline, onPageSelect }: Props) {
  const [tab, setTab] = useState<'thumbnails' | 'outline'>(outline.length ? 'outline' : 'thumbnails');

  return (
    <aside className="sidebar">
      <div className="sidebar__tabs">
        <button className={tab === 'thumbnails' ? 'active' : ''} onClick={() => setTab('thumbnails')}>
          Миниатюры
        </button>
        <button className={tab === 'outline' ? 'active' : ''} onClick={() => setTab('outline')} disabled={!outline.length}>
          Оглавление
        </button>
      </div>

      <div className="sidebar__content">
        {tab === 'thumbnails' && (
          <div className="sidebar__thumbs">
            {Array.from({ length: numPages }, (_, i) => (
              <Thumbnail
                key={i + 1}
                pdf={pdf}
                pageNum={i + 1}
                active={currentPage === i + 1}
                onClick={() => onPageSelect(i + 1)}
              />
            ))}
          </div>
        )}

        {tab === 'outline' && outline.length > 0 && (
          <OutlineTree items={outline} onSelect={onPageSelect} />
        )}

        {tab === 'outline' && outline.length === 0 && (
          <p className="sidebar__empty">Оглавление отсутствует</p>
        )}
      </div>
    </aside>
  );
}
