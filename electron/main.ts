import { app, BrowserWindow, dialog, ipcMain, Menu, shell } from 'electron';
import * as fs from 'fs';
import * as path from 'path';

const isDev = !app.isPackaged;
let mainWindow: BrowserWindow | null = null;

interface RecentFile {
  path: string;
  name: string;
  openedAt: number;
}

const MAX_RECENT = 10;

function getRecentPath(): string {
  return path.join(app.getPath('userData'), 'recent-files.json');
}

function loadRecentFiles(): RecentFile[] {
  try {
    const data = fs.readFileSync(getRecentPath(), 'utf-8');
    return JSON.parse(data) as RecentFile[];
  } catch {
    return [];
  }
}

function saveRecentFiles(files: RecentFile[]): void {
  fs.writeFileSync(getRecentPath(), JSON.stringify(files.slice(0, MAX_RECENT), null, 2));
}

function addRecentFile(filePath: string): void {
  const files = loadRecentFiles().filter((f) => f.path !== filePath);
  files.unshift({
    path: filePath,
    name: path.basename(filePath),
    openedAt: Date.now(),
  });
  saveRecentFiles(files);
  updateMenu();
}

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 860,
    minWidth: 800,
    minHeight: 600,
    title: 'PdfOpen',
    backgroundColor: '#1a1a1a',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
    show: false,
  });

  mainWindow.once('ready-to-show', () => mainWindow?.show());

  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

async function openPdfDialog(): Promise<void> {
  if (!mainWindow) return;

  const result = await dialog.showOpenDialog(mainWindow, {
    title: 'Открыть PDF',
    filters: [{ name: 'PDF Documents', extensions: ['pdf'] }],
    properties: ['openFile'],
  });

  if (!result.canceled && result.filePaths[0]) {
    await loadPdfFile(result.filePaths[0]);
  }
}

async function loadPdfFile(filePath: string): Promise<void> {
  if (!mainWindow) return;

  try {
    const buffer = fs.readFileSync(filePath);
    const base64 = buffer.toString('base64');
    addRecentFile(filePath);
    mainWindow.setTitle(`${path.basename(filePath)} — PdfOpen`);
    mainWindow.webContents.send('pdf:loaded', {
      data: base64,
      fileName: path.basename(filePath),
      filePath,
    });
  } catch (err) {
    dialog.showErrorBox('Ошибка', `Не удалось открыть файл:\n${String(err)}`);
  }
}

function buildMenu(): Menu {
  const recentFiles = loadRecentFiles();

  const recentSubmenu = recentFiles.length
    ? recentFiles.map((file) => ({
        label: file.name,
        click: () => loadPdfFile(file.path),
      }))
    : [{ label: 'Нет недавних файлов', enabled: false }];

  const template: Electron.MenuItemConstructorOptions[] = [
    {
      label: 'Файл',
      submenu: [
        {
          label: 'Открыть…',
          accelerator: 'CmdOrCtrl+O',
          click: () => openPdfDialog(),
        },
        {
          label: 'Недавние',
          submenu: recentSubmenu,
        },
        { type: 'separator' },
        {
          label: 'Печать',
          accelerator: 'CmdOrCtrl+P',
          click: () => mainWindow?.webContents.send('pdf:print'),
        },
        { type: 'separator' },
        { role: 'quit', label: 'Выход' },
      ],
    },
    {
      label: 'Вид',
      submenu: [
        {
          label: 'Увеличить',
          accelerator: 'CmdOrCtrl+=',
          click: () => mainWindow?.webContents.send('pdf:zoom-in'),
        },
        {
          label: 'Уменьшить',
          accelerator: 'CmdOrCtrl+-',
          click: () => mainWindow?.webContents.send('pdf:zoom-out'),
        },
        {
          label: 'По ширине',
          accelerator: 'CmdOrCtrl+0',
          click: () => mainWindow?.webContents.send('pdf:fit-width'),
        },
        { type: 'separator' },
        {
          label: 'Полный экран',
          accelerator: 'F11',
          click: () => {
            if (mainWindow) {
              mainWindow.setFullScreen(!mainWindow.isFullScreen());
            }
          },
        },
        { type: 'separator' },
        { role: 'toggleDevTools' },
      ],
    },
    {
      label: 'Навигация',
      submenu: [
        {
          label: 'Следующая страница',
          accelerator: 'PageDown',
          click: () => mainWindow?.webContents.send('pdf:next-page'),
        },
        {
          label: 'Предыдущая страница',
          accelerator: 'PageUp',
          click: () => mainWindow?.webContents.send('pdf:prev-page'),
        },
        {
          label: 'Первая страница',
          accelerator: 'Home',
          click: () => mainWindow?.webContents.send('pdf:first-page'),
        },
        {
          label: 'Последняя страница',
          accelerator: 'End',
          click: () => mainWindow?.webContents.send('pdf:last-page'),
        },
      ],
    },
    {
      label: 'Справка',
      submenu: [
        {
          label: 'О программе',
          click: () => {
            dialog.showMessageBox(mainWindow!, {
              type: 'info',
              title: 'О программе PdfOpen',
              message: 'PdfOpen v1.0.0',
              detail: 'Офлайн PDF-ридер.\nРаботает полностью без интернета.\n\n© 2026 PdfOpen',
            });
          },
        },
      ],
    },
  ];

  return Menu.buildFromTemplate(template);
}

function updateMenu(): void {
  Menu.setApplicationMenu(buildMenu());
}

function openPdfFromArgs(argv: string[]): void {
  const pdfPath = argv.find((arg) => arg.toLowerCase().endsWith('.pdf') && !arg.startsWith('-'));
  if (pdfPath && fs.existsSync(pdfPath)) {
    loadPdfFile(path.resolve(pdfPath));
  }
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', (_event, argv) => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
    openPdfFromArgs(argv);
  });
}

app.whenReady().then(() => {
  updateMenu();
  createWindow();
  openPdfFromArgs(process.argv);

  app.on('open-file', (event, filePath) => {
    event.preventDefault();
    loadPdfFile(filePath);
  });

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

ipcMain.handle('dialog:openPdf', async () => {
  if (!mainWindow) return null;
  const result = await dialog.showOpenDialog(mainWindow, {
    title: 'Открыть PDF',
    filters: [{ name: 'PDF Documents', extensions: ['pdf'] }],
    properties: ['openFile'],
  });
  if (result.canceled || !result.filePaths[0]) return null;
  await loadPdfFile(result.filePaths[0]);
  return result.filePaths[0];
});

ipcMain.handle('recent:get', () => loadRecentFiles());

ipcMain.handle('recent:open', async (_event, filePath: string) => {
  await loadPdfFile(filePath);
  return filePath;
});

ipcMain.handle('recent:clear', () => {
  saveRecentFiles([]);
  updateMenu();
});

ipcMain.handle('file:openPath', async (_event, filePath: string) => {
  if (fs.existsSync(filePath)) {
    await loadPdfFile(filePath);
    return true;
  }
  return false;
});

ipcMain.on('shell:openExternal', (_event, url: string) => {
  shell.openExternal(url);
});
