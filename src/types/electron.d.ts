import { PdfLoadedPayload, RecentFile } from '../electron/preload';

declare global {
  interface Window {
    electronAPI: {
      openPdfDialog: () => Promise<string | null>;
      getRecentFiles: () => Promise<RecentFile[]>;
      openRecentFile: (filePath: string) => Promise<string>;
      clearRecentFiles: () => Promise<void>;
      openFilePath: (filePath: string) => Promise<boolean>;
      onPdfLoaded: (callback: (payload: PdfLoadedPayload) => void) => () => void;
      onCommand: (command: string, callback: () => void) => () => void;
    };
  }
}

export {};
