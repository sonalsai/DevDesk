import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Download, Upload, Trash2, RotateCcw, Camera, AlertTriangle } from 'lucide-react';
import { useWorkspace, useToast, useTranslation } from '@/hooks';
import { ConfirmDialog } from '../common/ConfirmDialog';
import {
  exportWorkspaceJSON,
  getDamagedCopy,
  getStorageUsage,
  parseImportedWorkspace,
  removeDamagedCopy,
} from '../../services/storage';
import {
  deleteSnapshot,
  getSnapshotData,
  listSnapshots,
  saveSnapshot,
  type SnapshotInfo,
} from '../../services/snapshots';
import type { SupportedLocale } from '../../services/i18n/translations';
import type { ThemeMode, UserSettings } from '../../types';
import { downloadText } from '../../utils/download';

/** One setting: name and explanation on the left, its control on the right. */
const Row: React.FC<{ title: string; description?: string; htmlFor?: string; children: React.ReactNode }> = ({
  title,
  description,
  htmlFor,
  children,
}) => (
  <div className="settings-row">
    <div className="settings-label-group">
      <label className="settings-title" htmlFor={htmlFor}>
        {title}
      </label>
      {description && <span className="settings-desc">{description}</span>}
    </div>
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>{children}</div>
  </div>
);

interface PendingAction {
  title: string;
  message: string;
  confirmLabel: string;
  run: () => void | Promise<void>;
}

const today = () => new Date().toISOString().slice(0, 10);

export const SettingsView: React.FC = () => {
  const { data, updateSettings, setWorkspaceData, resetToDefaults, clearHistory, clearApiHistory } = useWorkspace();
  const { showToast } = useToast();
  const { t, locale, setLocale, locales, formatBytes, formatDateTime } = useTranslation();
  const { settings } = data;

  const [includeSecrets, setIncludeSecrets] = useState(false);
  const [snapshots, setSnapshots] = useState<SnapshotInfo[]>([]);
  const [damagedCopy, setDamagedCopy] = useState(getDamagedCopy);
  const [pending, setPending] = useState<PendingAction | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const refreshSnapshots = useCallback(() => listSnapshots().then(setSnapshots), []);
  useEffect(() => {
    void refreshSnapshots();
  }, [refreshSnapshots]);

  const usage = getStorageUsage(data);

  const toggle = (key: 'lineNumbers' | 'wordWrap' | 'confirmDestructive' | 'trackHistory', label: string) => (
    <input
      id={`setting-${key}`}
      type="checkbox"
      checked={settings[key]}
      onChange={(e) => updateSettings({ [key]: e.target.checked } as Partial<UserSettings>)}
      aria-label={label}
    />
  );

  const handleExport = () => {
    downloadText(`devdesk-backup-${today()}.json`, exportWorkspaceJSON(data, includeSecrets));
    showToast(includeSecrets ? 'Backup saved with secrets. Keep it private.' : 'Backup saved without secrets', 'success', 3000);
  };

  /** Replaces the workspace, keeping a snapshot of the current one first. */
  const replaceWorkspace = async (json: string, snapshotLabel: string) => {
    try {
      const next = parseImportedWorkspace(json);
      if (!(await saveSnapshot(snapshotLabel, data))) {
        showToast('Stopped: your current data could not be backed up first. Export it, then reset and try again.', 'error', 7000);
        return;
      }
      setWorkspaceData(next);
      showToast('Workspace restored', 'success', 2500);
    } catch (err) {
      const isJsonError = err instanceof SyntaxError;
      showToast(isJsonError ? 'This file is not valid JSON.' : (err as Error).message, 'error', 4000);
    }
    await refreshSnapshots();
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const text = await file.text();
    setPending({
      title: 'Replace your workspace?',
      message: `Everything in DevDesk will be replaced with "${file.name}". A snapshot of your current data is saved first, so you can go back.`,
      confirmLabel: 'Import',
      run: () => replaceWorkspace(text, 'Before import'),
    });
  };

  const handleCreateSnapshot = async () => {
    const saved = await saveSnapshot('Saved by you', data);
    showToast(saved ? 'Snapshot saved' : 'This browser could not save a snapshot', saved ? 'success' : 'error', 2500);
    await refreshSnapshots();
  };

  const handleDownloadSnapshot = async (snapshot: SnapshotInfo) => {
    const content = await getSnapshotData(snapshot.id);
    // Unreadable saved data is kept as plain text
    const text = typeof content === 'string' ? content : JSON.stringify(content, null, 2);
    downloadText(`devdesk-snapshot-${snapshot.timestamp.slice(0, 10)}.json`, text);
  };

  return (
    <div className="settings-container">
      <h1 className="page-title">{t('settings.title')}</h1>

      <section className="settings-section-card">
        <h2 className="settings-heading">{t('settings.appearance')}</h2>
        <Row title={t('settings.theme')} htmlFor="setting-theme">
          <select id="setting-theme" value={settings.theme} onChange={(e) => updateSettings({ theme: e.target.value as ThemeMode })}>
            <option value="light">{t('settings.themeLight')}</option>
            <option value="dark">{t('settings.themeDark')}</option>
            <option value="system">{t('settings.themeSystem')}</option>
          </select>
        </Row>
        <Row
          title={t('settings.language')}
          description="Translates the menu and page names. The rest of DevDesk is in English."
          htmlFor="setting-language"
        >
          <select
            id="setting-language"
            value={locale}
            onChange={(e) => {
              const next = e.target.value as SupportedLocale;
              setLocale(next);
              updateSettings({ locale: next });
            }}
          >
            {locales.map((loc) => (
              <option key={loc.code} value={loc.code}>
                {loc.nativeName}
              </option>
            ))}
          </select>
        </Row>
      </section>

      <section className="settings-section-card">
        <h2 className="settings-heading">Code editor</h2>
        <Row title="Text size" htmlFor="setting-font-size">
          <select id="setting-font-size" value={settings.fontSize} onChange={(e) => updateSettings({ fontSize: Number(e.target.value) })}>
            {[11, 12, 13, 14, 15, 16, 18, 20].map((size) => (
              <option key={size} value={size}>
                {size} px
              </option>
            ))}
          </select>
        </Row>
        <Row title="Tab size" htmlFor="setting-tab-size">
          <select id="setting-tab-size" value={settings.tabSize} onChange={(e) => updateSettings({ tabSize: Number(e.target.value) })}>
            <option value={2}>2 spaces</option>
            <option value={4}>4 spaces</option>
            <option value={8}>8 spaces</option>
          </select>
        </Row>
        <Row title="Wrap long lines" htmlFor="setting-wordWrap">
          {toggle('wordWrap', 'Wrap long lines')}
        </Row>
        <Row title="Line numbers" description="Hidden while long lines are wrapped." htmlFor="setting-lineNumbers">
          {toggle('lineNumbers', 'Line numbers')}
        </Row>
      </section>

      <section className="settings-section-card">
        <h2 className="settings-heading">Behavior</h2>
        <Row title="Ask before deleting" htmlFor="setting-confirmDestructive">
          {toggle('confirmDestructive', 'Ask before deleting')}
        </Row>
        <Row
          title="Remember recent items"
          description="Recently opened tools and sent API requests. Tokens and passwords are left out."
          htmlFor="setting-trackHistory"
        >
          <button
            className="btn btn-secondary btn-sm"
            disabled={data.history.length + data.apiHistory.length === 0}
            onClick={() => {
              clearHistory();
              clearApiHistory();
              showToast('History cleared', 'info', 1500);
            }}
          >
            Clear history
          </button>
          {toggle('trackHistory', 'Remember recent items')}
        </Row>
      </section>

      <section className="settings-section-card">
        <h2 className="settings-heading">Your data</h2>
        <p className="settings-desc">
          Everything is saved in this browser only. Clearing the browser&apos;s site data deletes it, so export a backup now and then.
        </p>

        {damagedCopy && (
          <div className="settings-row" role="alert">
            <div className="settings-label-group">
              <span className="settings-title" style={{ color: 'var(--danger)' }}>
                <AlertTriangle size={14} /> Data that could not be read
              </span>
              <span className="settings-desc">
                Your last saved workspace was damaged, so DevDesk started fresh. Download the copy before you remove it.
              </span>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="btn btn-secondary btn-sm" onClick={() => downloadText(`devdesk-damaged-${today()}.txt`, damagedCopy, 'text/plain')}>
                <Download size={13} /> Download
              </button>
              <button
                className="btn btn-subtle btn-sm"
                onClick={() =>
                  setPending({
                    title: 'Remove the damaged copy?',
                    message: 'This cannot be undone.',
                    confirmLabel: 'Remove',
                    run: () => {
                      removeDamagedCopy();
                      setDamagedCopy(null);
                    },
                  })
                }
              >
                Remove
              </button>
            </div>
          </div>
        )}

        <Row title="Space used" description={`${formatBytes(usage.usedBytes)} of about ${formatBytes(usage.quotaBytes)}`}>
          <meter aria-label="Space used" min={0} max={100} low={70} high={90} optimum={0} value={usage.percentage} style={{ width: 160 }} />
        </Row>

        <Row
          title={t('settings.exportBackup')}
          description="Passwords, tokens and .env values are left out unless you include them. Notes, snippets and logs are exported as they are."
        >
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12.5 }}>
            <input type="checkbox" checked={includeSecrets} onChange={(e) => setIncludeSecrets(e.target.checked)} />
            Include secrets
          </label>
          <button className="btn btn-primary btn-sm" onClick={handleExport}>
            <Download size={13} />
            <span>Export</span>
          </button>
        </Row>

        <Row title={t('settings.importBackup')} description="Replaces everything with a backup file.">
          <input ref={fileInputRef} type="file" accept=".json,application/json" hidden onChange={handleImportFile} />
          <button className="btn btn-secondary btn-sm" onClick={() => fileInputRef.current?.click()}>
            <Upload size={13} />
            <span>Choose file</span>
          </button>
        </Row>

        <Row title="Snapshots" description="Copies kept in this browser that you can go back to.">
          <button className="btn btn-secondary btn-sm" onClick={handleCreateSnapshot}>
            <Camera size={13} />
            <span>Save a snapshot</span>
          </button>
        </Row>
        {snapshots.length > 0 && (
          <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
            {snapshots.map((snapshot) => {
              const when = formatDateTime(snapshot.timestamp, { dateStyle: 'medium', timeStyle: 'short' });
              return (
                <li key={snapshot.id} className="settings-row">
                  <div className="settings-label-group">
                    <span className="settings-title">{snapshot.label}</span>
                    <span className="settings-desc">
                      {when} · {formatBytes(snapshot.sizeBytes)}
                    </span>
                  </div>
                  <div style={{ display: 'flex', gap: 4 }}>
                    <button
                      className="btn btn-subtle btn-sm"
                      onClick={() =>
                        setPending({
                          title: 'Go back to this snapshot?',
                          message: `Everything in DevDesk will be replaced with "${snapshot.label}" from ${when}. A snapshot of your current data is saved first.`,
                          confirmLabel: 'Restore',
                          run: async () =>
                            replaceWorkspace(JSON.stringify(await getSnapshotData(snapshot.id)), 'Before restore'),
                        })
                      }
                    >
                      <RotateCcw size={13} />
                      <span>Restore</span>
                    </button>
                    <button className="btn-icon" title="Download" aria-label={`Download ${snapshot.label}`} onClick={() => handleDownloadSnapshot(snapshot)}>
                      <Download size={14} />
                    </button>
                    <button
                      className="btn-icon"
                      title="Delete"
                      aria-label={`Delete ${snapshot.label}`}
                      onClick={() =>
                        setPending({
                          title: 'Delete this snapshot?',
                          message: `"${snapshot.label}" from ${when} will be deleted. This cannot be undone.`,
                          confirmLabel: 'Delete',
                          run: async () => {
                            await deleteSnapshot(snapshot.id);
                            await refreshSnapshots();
                          },
                        })
                      }
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        <Row title={t('settings.resetWorkspace')} description="Deletes all your data and snapshots and brings back the examples.">
          <button
            className="btn btn-danger btn-sm"
            onClick={() =>
              setPending({
                title: 'Delete everything?',
                message:
                  'All tasks, projects, snippets, notes, API requests, settings and snapshots will be deleted. This cannot be undone. Export a backup first if you might need them.',
                confirmLabel: 'Delete everything',
                run: async () => {
                  resetToDefaults();
                  setDamagedCopy(null);
                  setSnapshots([]);
                  showToast('Workspace reset', 'info', 2000);
                },
              })
            }
          >
            <Trash2 size={13} />
            <span>Reset</span>
          </button>
        </Row>
      </section>

      <ConfirmDialog
        isOpen={pending !== null}
        onClose={() => setPending(null)}
        onConfirm={() => void pending?.run()}
        title={pending?.title ?? ''}
        message={pending?.message ?? ''}
        confirmLabel={pending?.confirmLabel}
      />
    </div>
  );
};
