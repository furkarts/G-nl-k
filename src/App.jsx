import { useState, createContext, useContext } from 'react'
import { useStore } from './hooks/useStore'
import Sidebar from './components/Sidebar'
import TodayView from './views/TodayView'
import JournalView from './views/JournalView'
import ReviewView from './views/ReviewView'
import HistoryView from './views/HistoryView'
import StatsView from './views/StatsView'
import TemplatesView from './views/TemplatesView'
import SettingsView from './views/SettingsView'

export const StoreContext = createContext(null)
export const useAppStore = () => useContext(StoreContext)

const VIEWS = {
  today:     TodayView,
  journal:   JournalView,
  review:    ReviewView,
  history:   HistoryView,
  stats:     StatsView,
  templates: TemplatesView,
  settings:  SettingsView,
}

export default function App() {
  const store = useStore()
  const [view, setView]         = useState('today')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  // selectedDate lets History view navigate to a date in the Today view
  const [selectedDate, setSelectedDate] = useState(store.todayStr)

  const CurrentView = VIEWS[view]

  function navigateTo(viewId) {
    setView(viewId)
  }

  function goToDate(date) {
    setSelectedDate(date)
    setView('today')
  }

  return (
    <StoreContext.Provider value={store}>
      <div className="app-shell">
        <Sidebar
          current={view}
          onNavigate={navigateTo}
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
        />

        {sidebarOpen && (
          <div className="overlay" onClick={() => setSidebarOpen(false)} />
        )}

        <div className="main">
          {/* Mobile top bar */}
          <div className="mobile-topbar">
            <button className="hamburger" onClick={() => setSidebarOpen(true)} aria-label="Open menu">
              <span /><span /><span />
            </button>
            <span className="mobile-logo">Günlük Sıfırla</span>
          </div>

          <CurrentView
            selectedDate={selectedDate}
            onDateSelect={goToDate}
          />
        </div>
      </div>
    </StoreContext.Provider>
  )
}
