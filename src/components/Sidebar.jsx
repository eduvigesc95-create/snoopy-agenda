import { motion } from 'motion/react';
import {
  Sun,
  Route,
  Flag,
  PlaySquare,
  Wallet,
  HeartPulse,
  Droplets,
  CalendarDays,
  LayoutGrid,
  Image as ImageIcon,
  Palette,
  SlidersHorizontal,
  LogOut,
} from 'lucide-react';
import DotMatrixYear from './DotMatrixYear';
import { SPRING_SNAPPY, SPRING_TAB } from './ui/motionTokens';

const NAV_ITEMS = [
  { id: 'today', icon: Sun },
  { id: 'journey', icon: Route },
  { id: 'goals', icon: Flag },
  { id: 'content', icon: PlaySquare },
  { id: 'money', icon: Wallet },
  { id: 'health', icon: HeartPulse },
  { id: 'reset', icon: Droplets },
  { id: 'calendar', icon: CalendarDays },
  { id: 'year', icon: LayoutGrid },
  { id: 'vision', icon: ImageIcon },
  { id: 'themes', icon: Palette },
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
  syncStatus,
  onRetrySync,
}) {
  const syncLabel =
    syncStatus === 'cloud_synced'
      ? lang === 'es'
        ? 'En la nube'
        : 'Cloud synced'
      : syncStatus === 'syncing'
        ? lang === 'es'
          ? 'Sincronizando...'
          : 'Syncing...'
        : syncStatus === 'sync_error'
          ? lang === 'es'
            ? 'Reintentar sync'
            : 'Retry sync'
          : t.saved;

  const dotColor =
    syncStatus === 'cloud_synced'
      ? '#2b9c67'
      : syncStatus === 'syncing'
        ? '#e59a3c'
        : syncStatus === 'sync_error'
          ? '#d63b43'
          : '#4caf7d';

  return (
    <>
      <div
        className={`sidebar-backdrop ${mobileOpen ? 'open' : ''}`}
        onClick={onCloseMobile}
      />
      <aside className={`sidebar ${mobileOpen ? 'open' : ''}`} aria-label="Navegación principal">
        <div className="sidebar-scallop" aria-hidden="true" />
        <div className="sidebar-brand">
          <motion.button
            type="button"
            className="sidebar-avatar"
            whileHover={{ scale: 1.07, rotate: -3 }}
            whileTap={{ scale: 0.93 }}
            transition={SPRING_SNAPPY}
            onClick={() => {
              onSelectTab('today');
              onCloseMobile();
            }}
            title="Snoopy Agenda"
          >
            <img src={companion.sprite} alt={companion.name[lang]} />
          </motion.button>
          <DotMatrixYear year={year} color={companion.palette.dotYear} />
        </div>

        <nav className="sidebar-nav">
          {NAV_ITEMS.map(({ id, icon: Icon }) => {
            const isActive = activeTab === id;
            return (
              <motion.button
                key={id}
                type="button"
                id={`nav-${id}`}
                className={`nav-item ${isActive ? 'active' : ''}`}
                whileHover={{ x: isActive ? 0 : 3 }}
                whileTap={{ scale: 0.96 }}
                transition={SPRING_SNAPPY}
                onClick={() => {
                  onSelectTab(id);
                  onCloseMobile();
                }}
              >
                {isActive && (
                  <motion.span
                    layoutId="sidebar-active-pill"
                    className="nav-active-pill"
                    transition={SPRING_TAB}
                  />
                )}
                <span className="nav-item-inner">
                  <Icon size={17} strokeWidth={isActive ? 2.2 : 1.9} />
                  <span>{t.nav[id]}</span>
                </span>
              </motion.button>
            );
          })}
        </nav>

        {session && (
          <div className="sidebar-account-row">
            <span className="sidebar-account-email" title={session.email}>
              {session.email}
            </span>
            <motion.button
              type="button"
              id="btn-sidebar-logout"
              className="icon-mini-btn"
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.9 }}
              transition={SPRING_SNAPPY}
              onClick={onLogout}
              title={t.logout}
              aria-label={t.logout}
            >
              <LogOut size={15} />
            </motion.button>
          </div>
        )}

        <div className="sidebar-footer">
          <button
            type="button"
            className="saved-indicator"
            onClick={syncStatus === 'sync_error' ? onRetrySync : undefined}
            title={
              syncStatus === 'cloud_synced'
                ? lang === 'es'
                  ? 'Sincronizado en la nube entre todos tus dispositivos'
                  : 'Synced to cloud across all your devices'
                : undefined
            }
          >
            <span
              className={`saved-dot ${savePulse || syncStatus === 'syncing' ? 'pulse' : ''}`}
              style={{ background: dotColor }}
            />
            <span>{syncLabel}</span>
          </button>
          <div className="sidebar-footer-actions">
            <motion.button
              type="button"
              id="btn-toggle-lang"
              className="lang-pill"
              whileHover={{ scale: 1.06 }}
              whileTap={{ scale: 0.92 }}
              transition={SPRING_SNAPPY}
              onClick={onToggleLang}
              title={lang === 'es' ? 'Switch to English' : 'Cambiar a Español'}
            >
              {lang === 'es' ? 'ES' : 'EN'}
            </motion.button>
            <motion.button
              type="button"
              id="btn-open-settings"
              className="icon-mini-btn"
              whileHover={{ scale: 1.08, rotate: 20 }}
              whileTap={{ scale: 0.9 }}
              transition={SPRING_SNAPPY}
              onClick={onOpenSettings}
              title={t.settingsTitle}
              aria-label={t.settingsTitle}
            >
              <SlidersHorizontal size={16} />
            </motion.button>
          </div>
        </div>
      </aside>
    </>
  );
}
