import { motion } from 'motion/react';
import { Sun, CalendarDays, Droplets, HeartPulse, LayoutGrid } from 'lucide-react';
import { SPRING_SNAPPY, SPRING_TAB } from './ui/motionTokens';

const QUICK_TABS = [
  { id: 'today', icon: Sun },
  { id: 'calendar', icon: CalendarDays },
  { id: 'reset', icon: Droplets },
  { id: 'health', icon: HeartPulse },
];

export default function MobileBottomNav({ activeTab, onSelectTab, onOpenMore, t, lang }) {
  const isMoreActive = !QUICK_TABS.some((tab) => tab.id === activeTab);

  return (
    <nav className="mobile-bottom-nav" aria-label={lang === 'es' ? 'Navegación móvil' : 'Mobile navigation'}>
      {QUICK_TABS.map(({ id, icon: Icon }) => {
        const active = activeTab === id;
        return (
          <motion.button
            key={id}
            type="button"
            className={`mobile-tab-btn ${active ? 'active' : ''}`}
            whileTap={{ scale: 0.9 }}
            transition={SPRING_SNAPPY}
            onClick={() => onSelectTab(id)}
          >
            <span className="mobile-tab-icon-wrap">
              {active && (
                <motion.span
                  layoutId="mobile-nav-pill"
                  className="mobile-tab-active-bg"
                  transition={SPRING_TAB}
                />
              )}
              <Icon size={20} strokeWidth={active ? 2.3 : 1.9} className="mobile-tab-icon-svg" />
            </span>
            <span>{t.nav[id]}</span>
          </motion.button>
        );
      })}
      <motion.button
        type="button"
        className={`mobile-tab-btn ${isMoreActive ? 'active' : ''}`}
        whileTap={{ scale: 0.9 }}
        transition={SPRING_SNAPPY}
        onClick={onOpenMore}
      >
        <span className="mobile-tab-icon-wrap">
          {isMoreActive && (
            <motion.span
              layoutId="mobile-nav-pill"
              className="mobile-tab-active-bg"
              transition={SPRING_TAB}
            />
          )}
          <LayoutGrid size={20} strokeWidth={isMoreActive ? 2.3 : 1.9} className="mobile-tab-icon-svg" />
        </span>
        <span>{lang === 'es' ? 'Más' : 'More'}</span>
      </motion.button>
    </nav>
  );
}
