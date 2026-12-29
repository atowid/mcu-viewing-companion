import { useEffect, useRef, useState } from 'react';
import {
  Copy,
  Download,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import type { UserProfile } from '../types/mcu';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  profiles: UserProfile[];
  activeProfile: UserProfile;
  onCreateProfile: (name: string) => { ok: boolean; error?: string };
  onRenameProfile: (id: string, name: string) => { ok: boolean; error?: string };
  onDeleteProfile: (id: string) => { ok: boolean; error?: string };
  exportProgressJson: (scope: 'profile' | 'all') => string;
  importProgressJson: (json: string) => { ok: boolean; message?: string; error?: string };
  onResetActiveProfile: () => void;
}

export function SettingsModal({
  open,
  onClose,
  profiles,
  activeProfile,
  onCreateProfile,
  onRenameProfile,
  onDeleteProfile,
  exportProgressJson,
  importProgressJson,
  onResetActiveProfile,
}: SettingsModalProps) {
  const [newProfileName, setNewProfileName] = useState('');
  const [renameText, setRenameText] = useState(activeProfile.name);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [exportScope, setExportScope] = useState<'profile' | 'all'>('profile');
  const [importText, setImportText] = useState('');
  const [status, setStatus] = useState<{ kind: 'ok' | 'error'; message: string } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setRenameText(activeProfile.name);
    setConfirmDelete(false);
  }, [activeProfile.id, activeProfile.name]);

  if (!open) return null;

  const canDelete = profiles.length > 1;

  const handleCreate = () => {
    const result = onCreateProfile(newProfileName);
    if (result.ok) {
      setStatus({ kind: 'ok', message: `Created and switched to "${newProfileName.trim()}".` });
      setNewProfileName('');
    } else {
      setStatus({ kind: 'error', message: result.error ?? 'Could not create profile.' });
    }
  };

  const handleRename = () => {
    const result = onRenameProfile(activeProfile.id, renameText);
    if (result.ok) {
      setStatus({ kind: 'ok', message: `Renamed profile to "${renameText.trim()}".` });
    } else {
      setStatus({ kind: 'error', message: result.error ?? 'Could not rename profile.' });
    }
  };

  const handleDelete = () => {
    if (!canDelete) return;
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    const deletedName = activeProfile.name;
    const result = onDeleteProfile(activeProfile.id);
    setConfirmDelete(false);
    if (result.ok) {
      setStatus({ kind: 'ok', message: `Deleted profile "${deletedName}".` });
    } else {
      setStatus({ kind: 'error', message: result.error ?? 'Could not delete profile.' });
    }
  };

  const handleDownload = () => {
    const json = exportProgressJson(exportScope);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const slug =
      exportScope === 'all'
        ? 'all-profiles'
        : activeProfile.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') ||
          'profile';
    a.download = `mcu-progress-${slug}-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatus({
      kind: 'ok',
      message:
        exportScope === 'all'
          ? 'All profiles exported to JSON.'
          : `Profile "${activeProfile.name}" exported to JSON.`,
    });
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(exportProgressJson(exportScope));
      setStatus({
        kind: 'ok',
        message:
          exportScope === 'all'
            ? 'All profiles JSON copied to clipboard.'
            : `Profile "${activeProfile.name}" JSON copied to clipboard.`,
      });
    } catch {
      setStatus({ kind: 'error', message: 'Could not access clipboard. Use Download instead.' });
    }
  };

  const handleImportSubmit = () => {
    const result = importProgressJson(importText);
    if (result.ok) {
      setStatus({ kind: 'ok', message: result.message ?? 'Progress imported successfully.' });
      setImportText('');
    } else {
      setStatus({ kind: 'error', message: result.error ?? 'Import failed.' });
    }
  };

  const handleFileUpload = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result ?? '');
      const result = importProgressJson(content);
      if (result.ok) {
        setStatus({
          kind: 'ok',
          message: result.message ?? `Imported "${file.name}" successfully.`,
        });
      } else {
        setStatus({ kind: 'error', message: result.error ?? 'Import failed.' });
      }
    };
    reader.readAsText(file);
  };

  const handleReset = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    onResetActiveProfile();
    setConfirmReset(false);
    setStatus({
      kind: 'ok',
      message: `Profile "${activeProfile.name}" has been reset to #0.`,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Settings, Profiles, and Progress Portability"
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-800 bg-slate-900 px-5 py-4">
          <h2 className="text-lg font-bold text-white">Profiles &amp; Settings</h2>
          <button
            type="button"
            onClick={() => {
              setConfirmReset(false);
              setConfirmDelete(false);
              onClose();
            }}
            aria-label="Close Settings"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5 p-5">
          {status && (
            <div
              className={`rounded-xl border px-3.5 py-2.5 text-sm ${
                status.kind === 'ok'
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                  : 'border-rose-500/40 bg-rose-500/10 text-rose-300'
              }`}
            >
              {status.message}
            </div>
          )}

          {/* Profile Management */}
          <section className="space-y-3">
            <h3 className="flex items-center gap-1.5 text-sm font-semibold text-amber-300">
              <Users className="h-4 w-4" />
              Manage Profiles ({profiles.length})
            </h3>

            {/* Rename Active */}
            <div className="flex gap-2">
              <input
                type="text"
                value={renameText}
                onChange={(e) => setRenameText(e.target.value)}
                aria-label="Rename active profile"
                placeholder="Profile name"
                className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-amber-500 focus:outline-none"
              />
              <button
                type="button"
                disabled={!renameText.trim() || renameText.trim() === activeProfile.name}
                onClick={handleRename}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-slate-500 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Pencil className="h-3.5 w-3.5" />
                Rename
              </button>
            </div>

            {/* Create New */}
            <div className="flex gap-2">
              <input
                type="text"
                value={newProfileName}
                onChange={(e) => setNewProfileName(e.target.value)}
                aria-label="New profile name"
                placeholder="New profile name (e.g., Guest, Viewer 2)"
                className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-amber-500 focus:outline-none"
              />
              <button
                type="button"
                disabled={!newProfileName.trim()}
                onClick={handleCreate}
                className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Plus className="h-3.5 w-3.5" />
                Create
              </button>
            </div>

            {/* Delete Active */}
            <div className="flex items-center justify-between gap-2 pt-1">
              <span className="text-xs text-slate-400">
                Active: <strong className="text-slate-200">{activeProfile.name}</strong> (
                {activeProfile.watchedIds.length} watched)
              </span>
              <button
                type="button"
                disabled={!canDelete}
                onClick={handleDelete}
                title={!canDelete ? 'Cannot delete the last remaining profile' : undefined}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                  !canDelete
                    ? 'cursor-not-allowed border border-slate-800 bg-slate-900 text-slate-600'
                    : confirmDelete
                      ? 'bg-rose-600 text-white hover:bg-rose-500'
                      : 'border border-rose-500/40 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20'
                }`}
              >
                <Trash2 className="h-3.5 w-3.5" />
                {confirmDelete ? 'Confirm Delete' : 'Delete Profile'}
              </button>
            </div>
          </section>

          {/* Export */}
          <section className="space-y-2.5 border-t border-slate-800 pt-4">
            <h3 className="text-sm font-semibold text-slate-200">Export Progress</h3>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => setExportScope('profile')}
                className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
                  exportScope === 'profile'
                    ? 'bg-slate-200 text-slate-950'
                    : 'border border-slate-700 bg-slate-800 text-slate-300 hover:text-white'
                }`}
              >
                Active Profile
              </button>
              <button
                type="button"
                onClick={() => setExportScope('all')}
                className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
                  exportScope === 'all'
                    ? 'bg-slate-200 text-slate-950'
                    : 'border border-slate-700 bg-slate-800 text-slate-300 hover:text-white'
                }`}
              >
                All Profiles ({profiles.length})
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleDownload}
                className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-3.5 py-2 text-sm font-semibold text-slate-950 hover:bg-amber-400"
              >
                <Download className="h-4 w-4" />
                Download JSON
              </button>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-2 text-sm font-medium text-slate-200 hover:border-slate-500"
              >
                <Copy className="h-4 w-4" />
                Copy JSON
              </button>
            </div>
          </section>

          {/* Import */}
          <section className="space-y-2 border-t border-slate-800 pt-4">
            <h3 className="text-sm font-semibold text-slate-200">Import Progress</h3>
            <p className="text-xs text-slate-400">
              Accepts an Active Profile export, an All Profiles export, or a legacy v1 JSON file.
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => handleFileUpload(e.target.files?.[0])}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-2 text-sm font-medium text-slate-200 hover:border-slate-500"
            >
              <Upload className="h-4 w-4" />
              Upload JSON File
            </button>
            <textarea
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              rows={3}
              placeholder="Or paste exported JSON here..."
              className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-950 p-2.5 font-mono text-xs text-slate-200 placeholder:text-slate-600 focus:border-amber-500 focus:outline-none"
            />
            <button
              type="button"
              disabled={!importText.trim()}
              onClick={handleImportSubmit}
              className="rounded-lg bg-slate-200 px-3.5 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
            >
              Import Pasted JSON
            </button>
          </section>

          {/* Reset Active Profile */}
          <section className="space-y-2 border-t border-slate-800 pt-4">
            <h3 className="text-sm font-semibold text-rose-300">Reset Active Profile</h3>
            <p className="text-xs text-slate-400">
              Clears watched checkmarks and resets the Spoiler Lock for{' '}
              <strong className="text-slate-200">{activeProfile.name}</strong> only.
            </p>
            <button
              type="button"
              onClick={handleReset}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold transition ${
                confirmReset
                  ? 'bg-rose-600 text-white hover:bg-rose-500'
                  : 'border border-rose-500/40 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20'
              }`}
            >
              <RotateCcw className="h-4 w-4" />
              {confirmReset ? 'Click Again to Confirm Reset' : `Reset "${activeProfile.name}"`}
            </button>
          </section>
        </div>
      </div>
    </div>
  );
}
