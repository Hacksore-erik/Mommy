type TelegramWebApp = {
  initData?: string
  ready: () => void
  expand: () => void
  enableClosingConfirmation?: () => void
  setHeaderColor?: (color: string) => void
  setBackgroundColor?: (color: string) => void
  isExpanded?: boolean
  viewportHeight?: number
  viewportStableHeight?: number
  safeAreaInset?: { top: number; bottom: number; left: number; right: number }
  contentSafeAreaInset?: { top: number; bottom: number; left: number; right: number }
  themeParams?: Record<string, string>
  onEvent?: (event: string, callback: () => void) => void
  offEvent?: (event: string, callback: () => void) => void
}
declare global {
  interface Window { Telegram?: { WebApp?: TelegramWebApp } }
}
const applyTelegramLayout = (webApp: TelegramWebApp) => {
  const root = document.documentElement
  root.style.setProperty('--tg-viewport-height', `${webApp.viewportHeight || window.innerHeight}px`)
  const safe = webApp.safeAreaInset
  if (safe) {
    root.style.setProperty('--tg-safe-top', `${safe.top}px`)
    root.style.setProperty('--tg-safe-bottom', `${safe.bottom}px`)
  }
  const content = webApp.contentSafeAreaInset
  if (content) {
    root.style.setProperty('--tg-content-safe-top', `${content.top}px`)
    root.style.setProperty('--tg-content-safe-bottom', `${content.bottom}px`)
  }
  const theme = webApp.themeParams || {}
  if (theme.bg_color) root.style.setProperty('--tg-theme-bg-color', theme.bg_color)
  if (theme.text_color) root.style.setProperty('--tg-theme-text-color', theme.text_color)
  if (theme.secondary_bg_color) root.style.setProperty('--tg-theme-secondary-bg-color', theme.secondary_bg_color)
}
export function initTelegramMiniApp() {
  const webApp = window.Telegram?.WebApp
  if (!webApp) return
  webApp.ready()
  webApp.expand()
  webApp.setHeaderColor?.('#fbeaf1')
  webApp.setBackgroundColor?.('#fff9fb')
  applyTelegramLayout(webApp)
  const refresh = () => applyTelegramLayout(webApp)
  webApp.onEvent?.('viewportChanged', refresh)
  webApp.onEvent?.('themeChanged', refresh)
}
