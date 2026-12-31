import {
  Sun,
  Route,
  Flag,
  PlaySquare,
  Wallet,
  HeartPulse,
  ClipboardList,
  CalendarDays,
  LayoutGrid,
  Image as ImageIcon,
  SlidersHorizontal,
  LogOut,
} from 'lucide-react';
import DotMatrixYear from './DotMatrixYear';

const NAV_ITEMS = [
  { id: 'today', icon: Sun },
  { id: 'journey', icon: Route },
  { id: 'goals', icon: Flag },
  { id: 'content', icon: PlaySquare },
  { id: 'money', icon: Wallet },
  { id: 'health', icon: HeartPulse },
  { id: 'reset', icon: ClipboardList },
  { id: 'calendar', icon: CalendarDays },
  { id: 'year', icon: LayoutGrid },
  { id: 'vision', icon: ImageIcon },
];

export default function Sidebar({
  activeTab,
  onSelectTab,
  year,
  companion,
  t,
  lang,
  onToggleLang,
  onOpenSettings,
  savePulse,
  mobileOpen,
  onCloseMobile,
  session,
  onLogout,
}) {
  return (
    <>
      <div
        className={`sidebar-backdrop ${mobileOpen ? 'open' : ''}`}
        onClick={onCloseMobile}
      />
      <aside className={`sidebar ${mobileOpen ? 'open' : ''}`} aria-label="Navegación principal">
        <div className="sidebar-scallop" aria-hidden="true" />
        <div className="sidebar-brand">
          <button
            type="button"
            className="sidebar-avatar"
            onClick={() => {
              onSelectTab('today');
              onCloseMobile();
            }}
            title="Snoopy Agenda"
          >
            <img src={companion.sprite} alt={companion.name[lang]} />
          </button>
          <DotMatrixYear year={year} color={companion.palette.dotYear} />
        </div>

        <nav className="sidebar-nav">
          {NAV_ITEMS.map(({ id, icon: Icon }) => (
            <button
              key={id}
              type="button"
              id={`nav-${id}`}
              className={`nav-item ${activeTab === id ? 'active' : ''}`}
              onClick={() => {
                onSelectTab(id);
                onCloseMobile();
              }}
            >
              <Icon size={17} strokeWidth={1.9} />
              <span>{t.nav[id]}</span>
            </button>
          ))}
        </nav>

        {session && (
          <div className="sidebar-account-row">
            <span className="sidebar-account-email" title={session.email}>
              {session.email}
            </span>
            <button
              type="button"
              id="btn-sidebar-logout"
              className="icon-mini-btn"
              onClick={onLogout}
              title={t.logout}
              aria-label={t.logout}
            >
              <LogOut size={15} />
            </button>
          </div>
        )}

        <div className="sidebar-footer">
          <div className="saved-indicator">
            <span className={`saved-dot ${savePulse ? 'pulse' : ''}`} />
            <span>{t.saved}</span>
          </div>
          <div className="sidebar-footer-actions">
            <button
              type="button"
              id="btn-toggle-lang"
              className="lang-pill"
              onClick={onToggleLang}
              title={lang === 'es' ? 'Switch to English' : 'Cambiar a Español'}
            >
              {lang === 'es' ? 'ES' : 'EN'}
            </button>
            <button
              type="button"
              id="btn-open-settings"
              className="icon-mini-btn"
              onClick={onOpenSettings}
              title={t.settingsTitle}
              aria-label={t.settingsTitle}
            >
              <SlidersHorizontal size={16} />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
