import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import { LoaderCircle } from 'lucide-react'
import { Navbar, type ViewMode } from './components/Navbar'
import StandardView from './components/StandardView'
import { WorldErrorBoundary } from './components/WorldErrorBoundary'
import { cv } from './data'
import { useI18n } from './i18n/context'

// Three.js lives only in this chunk: it is fetched the first time the 3D view is opened.
const WorldView = lazy(() => import('./world/WorldView'))

const WORLD_HASH = '#world'
const viewFromLocation = (): ViewMode => (window.location.hash === WORLD_HASH ? 'world' : 'classic')

function WorldFallback() {
  const { t } = useI18n()
  return (
    <div className="flex h-full items-center justify-center gap-3 bg-slate-950 text-slate-300" role="status">
      <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
      {t.world.loading}
    </div>
  )
}

export default function App() {
  const { t } = useI18n()
  const [view, setView] = useState<ViewMode>(viewFromLocation)

  useEffect(() => {
    const onPop = () => setView(viewFromLocation())
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  useEffect(() => {
    document.title = `${cv.profile.name} — ${t.appTitle}`
  }, [t])

  const changeView = useCallback((next: ViewMode) => {
    if (next === viewFromLocation()) return
    const { pathname, search } = window.location
    window.history.pushState(null, '', next === 'world' ? WORLD_HASH : pathname + search)
    setView(next)
    window.scrollTo({ top: 0 })
  }, [])

  return (
    <div className="min-h-dvh bg-slate-100 text-slate-900 print:bg-white">
      <Navbar name={cv.profile.name} view={view} onViewChange={changeView} />
      {view === 'classic' ? (
        <StandardView />
      ) : (
        <div className="h-[calc(100dvh-4rem)]">
          <WorldErrorBoundary onExit={() => changeView('classic')}>
            <Suspense fallback={<WorldFallback />}>
              <WorldView onExit={() => changeView('classic')} />
            </Suspense>
          </WorldErrorBoundary>
        </div>
      )}
    </div>
  )
}
