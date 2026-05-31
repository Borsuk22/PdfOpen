export type ViewMode = 'single' | 'continuous';
export type FitMode = 'auto' | 'width' | 'page';
export type SidebarTab = 'thumbnails' | 'outline' | 'bookmarks';
export type Theme = 'dark' | 'light';

export interface PdfDocumentInfo {
  fileName: string;
  filePath: string;
  numPages: number;
}

export interface OutlineItem {
  title: string;
  page: number;
  items?: OutlineItem[];
}

export interface SearchResult {
  page: number;
  index: number;
  text: string;
}

export interface ViewerState {
  currentPage: number;
  zoom: number;
  rotation: number;
  viewMode: ViewMode;
  fitMode: FitMode;
  sidebarOpen: boolean;
  sidebarTab: SidebarTab;
  theme: Theme;
  searchOpen: boolean;
}
