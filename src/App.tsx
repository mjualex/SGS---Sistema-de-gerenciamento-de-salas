import { Accessibility, ArrowLeftRight, Bell, CalendarDays, DoorOpen, LayoutDashboard, type LucideIcon } from 'lucide-react'
import { useEffect, useState } from 'react'
import { AppDataProvider } from './context/AppDataProvider'
import { useAppData } from './context/useAppData'
import { DashboardPage } from './pages/DashboardPage'
import { RelocationsPage } from './pages/RelocationsPage'
import { RoomsPage } from './pages/RoomsPage'
import { SchedulePage } from './pages/SchedulePage'

type RoutePath = '/dashboard' | '/rooms' | '/schedule' | '/relocations'

const navigation: { label: string; path: RoutePath; Icon: LucideIcon }[] = [
  { label: 'Visão geral', path: '/dashboard', Icon: LayoutDashboard },
  { label: 'Salas', path: '/rooms', Icon: DoorOpen },
  { label: 'Horários', path: '/schedule', Icon: CalendarDays },
  { label: 'Remanejamentos', path: '/relocations', Icon: ArrowLeftRight },
]

const routeTitles: Record<RoutePath, string> = {
  '/dashboard': 'Visão geral',
  '/rooms': 'Salas',
  '/schedule': 'Horários',
  '/relocations': 'Remanejamentos',
}

function getRouteFromHash(): RoutePath {
  const path = window.location.hash.slice(1)
  return navigation.find((item) => item.path === path)?.path ?? '/dashboard'
}

function RoutedApp() {
  const [route, setRoute] = useState<RoutePath>(getRouteFromHash)
  const { storageError, data } = useAppData()
  const activeAlerts = data.alerts.filter((alert) => alert.active)

  useEffect(() => {
    if (!window.location.hash) {
      window.history.replaceState(null, '', '#/dashboard')
    }

    const handleHashChange = () => setRoute(getRouteFromHash())
    window.addEventListener('hashchange', handleHashChange)
    return () => window.removeEventListener('hashchange', handleHashChange)
  }, [])

  const page = route === '/rooms'
    ? <RoomsPage />
    : route === '/schedule'
      ? <SchedulePage />
      : route === '/relocations'
        ? <RelocationsPage />
        : <DashboardPage />

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#/dashboard" aria-label="SGS DATP, visão geral">
          <span className="brand-mark" aria-hidden="true">SG</span>
          <span className="brand-name">
            <strong>SGS DATP</strong>
            <small>Gestão de espaço físico</small>
          </span>
        </a>

        <div className="sidebar-label">MENU PRINCIPAL</div>
        <nav aria-label="Menu principal">
          <ul className="nav-list">
            {navigation.map(({ label, path, Icon }) => (
              <li key={path}>
                <a
                  className={`nav-item ${route === path ? 'nav-item-active' : ''}`}
                  href={`#${path}`}
                  aria-current={route === path ? 'page' : undefined}
                >
                  <Icon className="nav-icon" size={16} aria-hidden="true" />
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="sidebar-footer">
          <span className="online-indicator" aria-hidden="true" />
          <span>Ambiente administrativo</span>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumb">
            <span>SGS DATP</span>
            <span className="breadcrumb-divider" aria-hidden="true">/</span>
            <strong>{routeTitles[route]}</strong>
          </div>
          <div className="user-profile">
            <span className="notification-indicator" aria-label={`${activeAlerts.length} alertas ativos`}>
              <Bell size={17} aria-hidden="true" />
              {activeAlerts.length > 0 && <span>{activeAlerts.length}</span>}
            </span>
            <span className="user-avatar" aria-hidden="true">AD</span>
            <span className="user-name">Administrador</span>
          </div>
        </header>

        {storageError && <p className="storage-warning" role="alert"><Accessibility size={16} />{storageError}</p>}
        {page}
      </main>
    </div>
  )
}

function App() {
  return (
    <AppDataProvider>
      <RoutedApp />
    </AppDataProvider>
  )
}

export default App
