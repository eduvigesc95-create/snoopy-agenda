import { Sun, CalendarDays, Flag, HeartPulse, LayoutGrid } from 'lucide-react';

const QUICK_TABS = [
  { id: 'today', icon: Sun },
  { id: 'calendar', icon: CalendarDays },
  { id: 'goals', icon: Flag },
  { id: 'health', icon: HeartPulse },
];

export default function MobileBottomNav({ activeTab, onSelectTab, onOpenMore, t, lang }) {
  const isMoreActive = !QUICK_TABS.some((tab) => tab.id === activeTab);

  return (
    <nav className="mobile-bottom-nav" aria-label={lang === 'es' ? 'Navegación móvil' : 'Mobile navigation'}>
      {QUICK_TABS.map(({ id, icon: Icon }) => {
        const active = activeTab === id;
        return (
          <button
            key={id}
            type="button"
            className={`mobile-tab-btn ${active ? 'active' : ''}`}
            onClick={() => onSelectTab(id)}
          >
            <span className="mobile-tab-icon-wrap">
              <Icon size={20} strokeWidth={active ? 2.3 : 1.9} />
            </span>
            <span>{t.nav[id]}</span>
          </button>
        );
      })}
      <button
        type="button"
        className={`mobile-tab-btn ${isMoreActive ? 'active' : ''}`}
        onClick={onOpenMore}
      >
        <span className="mobile-tab-icon-wrap">
          <LayoutGrid size={20} strokeWidth={isMoreActive ? 2.3 : 1.9} />
        </span>
        <span>{lang === 'es' ? 'Más' : 'More'}</span>
      </button>
    </nav>
  );
}
