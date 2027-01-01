import { useId, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronDown } from 'lucide-react';
import {
  SPRING_SNAPPY,
  SPRING_BOUNCY,
  SPRING_GENTLE,
  SPRING_TAB,
} from './motionTokens';

/**
 * Tactile spring button with natural press squash, gentle hover lift,
 * and optional micro-ripple highlight.
 */
export function SpringButton({
  children,
  className = '',
  hoverScale = 1.025,
  tapScale = 0.955,
  disabled = false,
  type = 'button',
  ...props
}) {
  return (
    <motion.button
      type={type}
      disabled={disabled}
      className={`aui-spring-btn ${className}`}
      whileHover={disabled ? undefined : { scale: hoverScale, y: -1 }}
      whileTap={disabled ? undefined : { scale: tapScale, y: 0.5 }}
      transition={SPRING_SNAPPY}
      {...props}
    >
      {children}
    </motion.button>
  );
}

/**
 * Animate UI Switch — spring-animated toggle with tactile thumb stretch on press,
 * smooth track tint fill, and optional start/end thumb icons.
 */
export function SpringSwitch({
  checked = false,
  onCheckedChange,
  id,
  ariaLabel,
  disabled = false,
  size = 'md',
  activeColor,
  thumbIconOn = null,
  thumbIconOff = null,
}) {
  const [pressed, setPressed] = useState(false);

  return (
    <motion.button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      disabled={disabled}
      className={`aui-switch aui-switch-${size} ${checked ? 'is-checked' : ''} ${disabled ? 'is-disabled' : ''}`}
      style={checked && activeColor ? { backgroundColor: activeColor } : undefined}
      onClick={() => {
        if (!disabled && onCheckedChange) onCheckedChange(!checked);
      }}
      onPointerDown={() => !disabled && setPressed(true)}
      onPointerUp={() => setPressed(false)}
      onPointerLeave={() => setPressed(false)}
      whileTap={disabled ? undefined : { scale: 0.95 }}
      transition={SPRING_SNAPPY}
    >
      <motion.span
        layout
        className={`aui-switch-thumb ${pressed ? 'is-pressed' : ''}`}
        transition={SPRING_BOUNCY}
        animate={{
          width: pressed ? (size === 'sm' ? 20 : 24) : size === 'sm' ? 16 : 20,
        }}
      >
        <AnimatePresence mode="wait" initial={false}>
          {checked && thumbIconOn ? (
            <motion.span
              key="on"
              className="aui-switch-icon"
              initial={{ opacity: 0, scale: 0.5, rotate: -35 }}
              animate={{ opacity: 1, scale: 1, rotate: 0 }}
              exit={{ opacity: 0, scale: 0.5, rotate: 35 }}
              transition={{ duration: 0.16 }}
            >
              {thumbIconOn}
            </motion.span>
          ) : !checked && thumbIconOff ? (
            <motion.span
              key="off"
              className="aui-switch-icon"
              initial={{ opacity: 0, scale: 0.5, rotate: 35 }}
              animate={{ opacity: 1, scale: 1, rotate: 0 }}
              exit={{ opacity: 0, scale: 0.5, rotate: -35 }}
              transition={{ duration: 0.16 }}
            >
              {thumbIconOff}
            </motion.span>
          ) : null}
        </AnimatePresence>
      </motion.span>
    </motion.button>
  );
}

/**
 * Animate UI Checkbox — draws the SVG checkmark stroke with spring bounce
 * and bursts a subtle ring pulse on check.
 */
export function SpringCheckbox({
  checked = false,
  onToggle,
  ariaLabel,
  className = '',
  size = 24,
}) {
  return (
    <motion.button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={ariaLabel}
      className={`check-circle aui-checkbox ${checked ? 'checked' : ''} ${className}`}
      style={{ width: size, height: size }}
      onClick={onToggle}
      whileHover={{ scale: 1.1 }}
      whileTap={{ scale: 0.86 }}
      transition={SPRING_BOUNCY}
    >
      <AnimatePresence>
        {checked && (
          <motion.span
            key="pulse"
            className="aui-checkbox-ring"
            initial={{ scale: 0.65, opacity: 0.7 }}
            animate={{ scale: 1.65, opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.42, ease: 'easeOut' }}
          />
        )}
      </AnimatePresence>
      <svg
        width={Math.round(size * 0.58)}
        height={Math.round(size * 0.58)}
        viewBox="0 0 16 16"
        fill="none"
        aria-hidden="true"
      >
        <motion.path
          d="M3.2 8.4L6.6 11.8L13 4.6"
          stroke="currentColor"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={false}
          animate={{
            pathLength: checked ? 1 : 0,
            opacity: checked ? 1 : 0,
          }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>
    </motion.button>
  );
}

/**
 * Animate UI Sliding Segmented Tabs — shared `layoutId` spring highlight pill
 * that glides smoothly between options.
 */
export function SpringTabs({
  tabs,
  value,
  onChange,
  layoutId,
  className = '',
  ariaLabel = 'Tabs',
}) {
  const autoId = useId();
  const pillId = layoutId || `aui-tabs-${autoId}`;

  return (
    <div className={`aui-tabs-list ${className}`} role="tablist" aria-label={ariaLabel}>
      {tabs.map((tab) => {
        const isActive = tab.id === value;
        const Icon = tab.icon;
        return (
          <motion.button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            className={`aui-tab-trigger ${isActive ? 'is-active' : ''}`}
            onClick={() => onChange(tab.id)}
            whileTap={{ scale: 0.96 }}
            transition={SPRING_SNAPPY}
          >
            {isActive && (
              <motion.span
                layoutId={pillId}
                className="aui-tab-pill"
                transition={SPRING_TAB}
              />
            )}
            <span className="aui-tab-content">
              {Icon && <Icon size={15} strokeWidth={2.1} />}
              <span>{tab.label}</span>
              {tab.badge != null && <span className="aui-tab-badge">{tab.badge}</span>}
            </span>
          </motion.button>
        );
      })}
    </div>
  );
}

/**
 * Animate UI Accordion — smooth height + opacity reveal with rotating chevron.
 */
export function SpringAccordion({
  title,
  subtitle,
  icon = null,
  defaultOpen = false,
  className = '',
  children,
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className={`aui-accordion ${open ? 'is-open' : ''} ${className}`}>
      <motion.button
        type="button"
        className="aui-accordion-trigger"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        whileTap={{ scale: 0.99 }}
        transition={SPRING_SNAPPY}
      >
        <div className="aui-accordion-left">
          {icon && <span className="aui-accordion-icon">{icon}</span>}
          <div>
            <strong>{title}</strong>
            {subtitle && <span>{subtitle}</span>}
          </div>
        </div>
        <motion.span
          className="aui-accordion-chevron"
          animate={{ rotate: open ? 180 : 0 }}
          transition={SPRING_SNAPPY}
        >
          <ChevronDown size={17} />
        </motion.span>
      </motion.button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key="body"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            style={{ overflow: 'hidden' }}
          >
            <div className="aui-accordion-body">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/**
 * Animate UI Modal / Bottom Sheet Drawer — backdrop blur fade + spring scale & glide.
 */
export function SpringModal({
  open,
  onClose,
  children,
  className = '',
  variant = 'dialog', // 'dialog' | 'sheet'
  ariaLabel = 'Modal',
}) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className={`modal-overlay aui-modal-overlay ${variant === 'sheet' ? 'is-sheet' : ''}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={ariaLabel}
            className={`${variant === 'sheet' ? 'aui-sheet-box' : 'modal-box'} ${className}`}
            onClick={(e) => e.stopPropagation()}
            initial={
              variant === 'sheet'
                ? { opacity: 0, y: 48, scale: 0.97 }
                : { opacity: 0, scale: 0.9, y: 14, filter: 'blur(4px)' }
            }
            animate={
              variant === 'sheet'
                ? { opacity: 1, y: 0, scale: 1 }
                : { opacity: 1, scale: 1, y: 0, filter: 'blur(0px)' }
            }
            exit={
              variant === 'sheet'
                ? { opacity: 0, y: 36, scale: 0.98 }
                : { opacity: 0, scale: 0.93, y: 10, filter: 'blur(3px)' }
            }
            transition={SPRING_GENTLE}
          >
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/**
 * Animate UI Page Transition wrapper — smooth blur-fade + slight vertical spring on tab changes.
 */
export function SpringPage({ pageKey, children }) {
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={pageKey}
        className="aui-spring-page"
        initial={{ opacity: 0, y: 10, filter: 'blur(3px)' }}
        animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
        exit={{ opacity: 0, y: -6, filter: 'blur(2px)' }}
        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}
