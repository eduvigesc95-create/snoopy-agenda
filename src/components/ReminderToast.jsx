import { Bell, Check, Clock, X } from 'lucide-react';
import { SPRITES } from '../assets/sprites';

export default function ReminderToast({ toasts, lang, onDismiss, onCompleteTask }) {
  if (!toasts || toasts.length === 0) return null;

  return (
    <div className="reminder-toast-stack" aria-live="polite">
      {toasts.map((item) => (
        <div key={item.toastId} className="reminder-toast-card" role="status">
          <img src={SPRITES.balloon} alt="Snoopy recordatorio" className="reminder-toast-sprite" />
          <div className="reminder-toast-body">
            <div className="reminder-toast-head">
              <span className="reminder-toast-badge">
                <Bell size={12} />
                {lang === 'es' ? 'Recordatorio Snoopy' : 'Snoopy Reminder'}
              </span>
              {item.time && (
                <span className="reminder-toast-time">
                  <Clock size={12} /> {item.time}
                </span>
              )}
            </div>
            <strong>{item.text}</strong>
            {item.notes && <p>{item.notes}</p>}
            {item.todoId && (
              <div className="reminder-toast-actions">
                <button
                  type="button"
                  className="btn-primary reminder-complete-btn"
                  onClick={() => {
                    onCompleteTask(item.dateKey, item.todoId);
                    onDismiss(item.toastId);
                  }}
                >
                  <Check size={14} />
                  {lang === 'es' ? 'Marcar realizada' : 'Mark done'}
                </button>
              </div>
            )}
          </div>
          <button
            type="button"
            className="reminder-toast-close"
            onClick={() => onDismiss(item.toastId)}
            aria-label="Cerrar recordatorio"
          >
            <X size={15} />
          </button>
        </div>
      ))}
    </div>
  );
}
