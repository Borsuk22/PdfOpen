import { useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import { searchInPdf } from '../lib/pdf';
import './SearchPanel.css';

interface Props {
  pdf: pdfjsLib.PDFDocumentProxy;
  onClose: () => void;
  onResultClick: (page: number) => void;
}

export default function SearchPanel({ pdf, onClose, onResultClick }: Props) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<{ page: number; index: number; text: string }[]>([]);
  const [searching, setSearching] = useState(false);
  const [progress, setProgress] = useState('');

  const handleSearch = async () => {
    if (!query.trim()) return;
    setSearching(true);
    setResults([]);
    const found = await searchInPdf(pdf, query.trim(), (page, total) => {
      setProgress(`${page} / ${total}`);
    });
    setResults(found);
    setSearching(false);
    setProgress('');
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleSearch();
    if (e.key === 'Escape') onClose();
  };

  return (
    <aside className="search-panel">
      <div className="search-panel__header">
        <input
          autoFocus
          type="text"
          placeholder="Поиск в документе…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={onKeyDown}
        />
        <button onClick={handleSearch} disabled={searching}>Найти</button>
        <button onClick={onClose} title="Закрыть">✕</button>
      </div>

      {searching && <p className="search-panel__progress">Поиск… {progress}</p>}

      {!searching && results.length > 0 && (
        <p className="search-panel__count">Найдено: {results.length}</p>
      )}

      <ul className="search-panel__results">
        {results.map((r, i) => (
          <li key={i}>
            <button onClick={() => onResultClick(r.page)}>
              <span className="search-panel__page">Стр. {r.page}</span>
              <span className="search-panel__snippet">…{r.text}…</span>
            </button>
          </li>
        ))}
      </ul>

      {!searching && query && results.length === 0 && (
        <p className="search-panel__empty">Ничего не найдено</p>
      )}
    </aside>
  );
}
