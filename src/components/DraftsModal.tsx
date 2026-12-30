import React, { useState } from 'react';
import { FolderOpen, Save, Trash2, X } from 'lucide-react';
import { StudioDraft } from '../types/studio';

interface DraftsModalProps {
  open: boolean;
  onClose: () => void;
  drafts: StudioDraft[];
  onSaveDraft: (name: string) => void;
  onLoadDraft: (draft: StudioDraft) => void;
  onDeleteDraft: (id: string) => void;
}

export const DraftsModal: React.FC<DraftsModalProps> = ({
  open,
  onClose,
  drafts,
  onSaveDraft,
  onLoadDraft,
  onDeleteDraft,
}) => {
  const [name, setName] = useState('');

  if (!open) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim() || `مسودة ${new Date().toLocaleDateString('ar-EG')}`;
    onSaveDraft(trimmed);
    setName('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="المسودات المحفوظة"
    >
      <div className="flex max-h-[82vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-3.5">
          <h3 className="text-base font-bold text-[var(--text-primary)]">
            المسودات المحفوظة
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-muted)]"
            aria-label="إغلاق"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form
          onSubmit={handleSave}
          className="flex items-center gap-2 border-b border-[var(--border-subtle)] p-4"
        >
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="اسم المسودة الحالية (مثال: حكمة الإمام علي)..."
            className="flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--gold)] focus:outline-none"
          />
          <button
            type="submit"
            className="flex items-center gap-1.5 rounded-lg bg-[var(--gold)] px-4 py-2 text-xs font-bold text-white dark:text-slate-950 hover:opacity-90 whitespace-nowrap"
          >
            <Save className="h-4 w-4" />
            <span>حفظ المسودة</span>
          </button>
        </form>

        <div className="flex-1 overflow-y-auto p-4">
          {drafts.length === 0 ? (
            <div className="py-10 text-center text-sm text-[var(--text-muted)]">
              لا توجد مسودات محفوظة بعد. احفظ إعداداتك الحالية لتعود إليها لاحقاً في أي وقت.
            </div>
          ) : (
            <div className="flex flex-col gap-2.5">
              {drafts.map((d) => (
                <div
                  key={d.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-[var(--text-primary)]">
                      {d.name}
                    </p>
                    <p className="text-[11px] text-[var(--text-muted)] tabular-nums">
                      {new Date(d.savedAt).toLocaleString('ar-EG')} · {d.design.aspectRatio}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        onLoadDraft(d);
                        onClose();
                      }}
                      className="flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--gold)] hover:text-[var(--gold)] transition-colors"
                    >
                      <FolderOpen className="h-3.5 w-3.5" />
                      <span>فتح</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteDraft(d.id)}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-red-500/10 hover:text-[var(--danger)] transition-colors"
                      title="حذف المسودة"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
