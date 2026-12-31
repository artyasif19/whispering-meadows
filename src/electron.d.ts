export interface DesktopApi {
  isDesktop: boolean;
  quit: () => void;
  toggleFullscreen: () => Promise<boolean>;
  isFullscreen: () => Promise<boolean>;
  onFullscreenChange?: (cb: (isFullscreen: boolean) => void) => () => void;
}

declare global {
  interface Window {
    desktopApi?: DesktopApi;
  }
}
