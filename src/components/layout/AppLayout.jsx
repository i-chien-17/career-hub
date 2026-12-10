import { Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { getPageTitle } from '../../config/navigation.js'
import { useWorkspace } from '../../state/useWorkspace.js'
import DataErrorScreen from '../workspace/DataErrorScreen.jsx'
import PageErrorBoundary from './PageErrorBoundary.jsx'
import Sidebar from './Sidebar.jsx'
import TopBar from './TopBar.jsx'
import { t } from '../../i18n/index.js'

const NAV_ID = 'app-sidebar'
const MOBILE_QUERY = '(max-width: 900px)'

/**
 * App shell: Sidebar + TopBar + routed page content.
 * On mobile the sidebar is a drawer: opened by the menu button, closed by
 * the close button, backdrop click, Esc, navigation, or widening the window.
 * When the active workspace cannot be read, the data error screen replaces
 * the page content (the top bar stays so the user can switch workspace).
 */
export default function AppLayout() {
  const { pathname } = useLocation()
  const { status } = useWorkspace()
  const title = getPageTitle(pathname)

  const [isNavOpen, setIsNavOpen] = useState(false)

  const menuButtonRef = useRef(null)
  const closeButtonRef = useRef(null)

  const openNav = useCallback(() => {
    setIsNavOpen(true)
  }, [])

  const closeNav = useCallback((restoreFocus = false) => {
    setIsNavOpen(false)
    if (restoreFocus) menuButtonRef.current?.focus()
  }, [])

  // Close the drawer after any route change (links, back/forward).
  // Adjusting state during render avoids an extra effect pass.
  const [lastPathname, setLastPathname] = useState(pathname)
  if (pathname !== lastPathname) {
    setLastPathname(pathname)
    setIsNavOpen(false)
  }

  useEffect(() => {
    document.title = pathname === '/' ? 'Career Hub' : `${title} · Career Hub`
  }, [pathname, title])

  // While the drawer is open: focus it, lock page scroll, close on Esc.
  useEffect(() => {
    if (!isNavOpen) return undefined

    closeButtonRef.current?.focus()
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const onKeyDown = (event) => {
      if (event.key === 'Escape') closeNav(true)
    }
    document.addEventListener('keydown', onKeyDown)

    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [isNavOpen, closeNav])

  // If the window grows past the mobile breakpoint, the drawer no longer exists.
  useEffect(() => {
    const media = window.matchMedia(MOBILE_QUERY)
    const onChange = (event) => {
      if (!event.matches) setIsNavOpen(false)
    }
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [])

  return (
    <div className="app-layout">
      <a className="skip-link" href="#main-content">
        {t('app.skipToContent')}
      </a>

      <Sidebar
        id={NAV_ID}
        isOpen={isNavOpen}
        onClose={() => closeNav(false)}
        onDismiss={() => closeNav(true)}
        closeButtonRef={closeButtonRef}
      />
      {isNavOpen && <div className="sidebar-backdrop" onClick={() => closeNav(true)} aria-hidden="true" />}

      <div className="app-main-column">
        <TopBar
          title={title}
          isNavOpen={isNavOpen}
          onMenuClick={openNav}
          menuButtonRef={menuButtonRef}
          navId={NAV_ID}
        />
        <main id="main-content" className="app-content" tabIndex={-1}>
          {status === 'ready' ? (
            <PageErrorBoundary resetKey={pathname}>
              <Suspense
                fallback={
                  <p className="page-loading" role="status">
                    {t('app.loading')}
                  </p>
                }
              >
                <Outlet />
              </Suspense>
            </PageErrorBoundary>
          ) : (
            <DataErrorScreen />
          )}
        </main>
      </div>
    </div>
  )
}
