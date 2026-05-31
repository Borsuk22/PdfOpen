import { contextBridge, ipcRenderer } from 'electron';

export interface RecentFile {
  path: string;
  name: string;
  openedAt: number;
}

export interface PdfLoadedPayload {
  data: string;
  fileName: string;
  filePath: string;
}

const electronAPI = {
  openPdfDialog: (): Promise<string | null> => ipcRenderer.invoke('dialog:openPdf'),
  getRecentFiles: (): Promise<RecentFile[]> => ipcRenderer.invoke('recent:get'),
  openRecentFile: (filePath: string): Promise<string> => ipcRenderer.invoke('recent:open', filePath),
  clearRecentFiles: (): Promise<void> => ipcRenderer.invoke('recent:clear'),
  openFilePath: (filePath: string): Promise<boolean> => ipcRenderer.invoke('file:openPath', filePath),

  onPdfLoaded: (callback: (payload: PdfLoadedPayload) => void) => {
    const handler = (_event: Electron.IpcRendererEvent, payload: PdfLoadedPayload) => callback(payload);
    ipcRenderer.on('pdf:loaded', handler);
    return () => ipcRenderer.removeListener('pdf:loaded', handler);
  },

  onCommand: (command: string, callback: () => void) => {
    const channel = `pdf:${command}`;
    const handler = () => callback();
    ipcRenderer.on(channel, handler);
    return () => ipcRenderer.removeListener(channel, handler);
  },
};

contextBridge.exposeInMainWorld('electronAPI', electronAPI);

export type ElectronAPI = typeof electronAPI;
