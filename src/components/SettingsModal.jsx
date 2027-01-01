import { useRef, useState } from 'react';
import { Download, Upload, LogOut } from 'lucide-react';
import { SPRITES } from '../assets/sprites';
import { SpringModal, SpringButton } from './ui/AnimateUI';

function SettingsModalForm({
  state,
  session,
  t,
  onUpdateSettings,
  onExportBackup,
  onImportBackup,
  onLogout,
  onClose,
}) {
  const [name, setName] = useState(state.userName);
  const [year, setYear] = useState(state.year);
  const [word, setWord] = useState(state.wordOfYear);
  const [importMsg, setImportMsg] = useState('');
  const fileRef = useRef(null);

  const handleSave = (e) => {
    e.preventDefault();
    onUpdateSettings({
      userName: name.trim() || 'Snoopy Lover',
      year: Math.max(2020, Math.min(2099, Number(year) || new Date().getFullYear())),
      wordOfYear: word.trim() || 'depende de ti',
    });
    onClose();
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const ok = onImportBackup(String(reader.result || ''));
      setImportMsg(
        ok
          ? state.lang === 'es'
            ? '¡Copia restaurada!'
            : 'Backup restored!'
          : state.lang === 'es'
            ? 'Archivo no válido.'
            : 'Invalid file.'
      );
    };
    reader.readAsText(file);
  };

  return (
    <>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <img src={SPRITES.heart} alt="" style={{ width: 46, height: 46, objectFit: 'contain' }} />
        <div>
          <h2>{t.settingsTitle}</h2>
          {session && (
            <span style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
              {t.accountLabel}: {session.email}
            </span>
          )}
        </div>
      </div>

      <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div className="field-group">
          <label htmlFor="settings-name">{t.yourName}</label>
          <input
            id="settings-name"
            type="text"
            className="pill-input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={28}
          />
        </div>

        <div className="field-group">
          <label htmlFor="settings-year">{t.agendaYear}</label>
          <input
            id="settings-year"
            type="number"
            className="pill-input"
            value={year}
            onChange={(e) => setYear(e.target.value)}
            min="2020"
            max="2099"
          />
        </div>

        <div className="field-group">
          <label htmlFor="settings-word">{t.wordOfYear}</label>
          <input
            id="settings-word"
            type="text"
            className="pill-input"
            value={word}
            onChange={(e) => setWord(e.target.value)}
            maxLength={32}
          />
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', paddingTop: 4 }}>
          <SpringButton className="btn-soft" onClick={onExportBackup}>
            <Download size={15} /> {t.backupData}
          </SpringButton>
          <SpringButton className="btn-soft" onClick={() => fileRef.current?.click()}>
            <Upload size={15} /> {t.restoreData}
          </SpringButton>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            style={{ display: 'none' }}
            onChange={handleFileChange}
          />
        </div>
        {importMsg && <span style={{ fontSize: '0.82rem', color: 'var(--accent-text)' }}>{importMsg}</span>}

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginTop: 8 }}>
          {session ? (
            <SpringButton
              className="btn-soft"
              onClick={() => {
                onClose();
                onLogout();
              }}
            >
              <LogOut size={15} /> {t.logout}
            </SpringButton>
          ) : (
            <span />
          )}
          <SpringButton type="submit" className="btn-primary">
            {t.close}
          </SpringButton>
        </div>
      </form>
    </>
  );
}

export default function SettingsModal(props) {
  const { open, onClose, t, state } = props;
  return (
    <SpringModal open={open} onClose={onClose} ariaLabel={t.settingsTitle}>
      <SettingsModalForm
        key={`${state.userName}-${state.year}-${state.wordOfYear}`}
        {...props}
      />
    </SpringModal>
  );
}
