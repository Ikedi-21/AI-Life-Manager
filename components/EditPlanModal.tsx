'use client';

import React, { useState } from 'react';
import { Pencil, X, ChevronUp, ChevronDown } from 'lucide-react';
import { PlanItem } from './PlanItemList';

interface EditPlanModalProps {
  isOpen: boolean;
  items: PlanItem[];
  onClose: () => void;
  onSave: (updatedItems: PlanItem[]) => Promise<void>;
}

export const EditPlanModal: React.FC<EditPlanModalProps> = ({
  isOpen,
  items,
  onClose,
  onSave,
}) => {
  const [editedItems, setEditedItems] = useState<PlanItem[]>([...items]);
  const [isSaving, setIsSaving] = useState(false);

  // Sync state when modal opens
  React.useEffect(() => {
    setEditedItems([...items]);
  }, [items, isOpen]);

  if (!isOpen) return null;

  const handleMoveUp = (index: number) => {
    if (index === 0) return;
    const copy = [...editedItems];
    const temp = copy[index];
    copy[index] = copy[index - 1];
    copy[index - 1] = temp;
    setEditedItems(copy);
  };

  const handleMoveDown = (index: number) => {
    if (index === editedItems.length - 1) return;
    const copy = [...editedItems];
    const temp = copy[index];
    copy[index] = copy[index + 1];
    copy[index + 1] = temp;
    setEditedItems(copy);
  };

  const handleTitleChange = (index: number, newTitle: string) => {
    const copy = [...editedItems];
    copy[index] = { ...copy[index], title: newTitle };
    setEditedItems(copy);
  };

  const handleDurationChange = (index: number, minutes: number) => {
    const copy = [...editedItems];
    copy[index] = { ...copy[index], duration_minutes: minutes };
    setEditedItems(copy);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await onSave(editedItems);
      onClose();
    } catch (err) {
      console.error('Failed to save manual edits:', err);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-ink/85">
      <div className="bg-ink-light border border-slate-ui/15 rounded-t-2xl sm:rounded-2xl w-full sm:max-w-md p-4 sm:p-5 space-y-4 max-h-[92dvh] sm:max-h-[85vh] flex flex-col safe-area-bottom">
        <div className="flex items-center justify-between border-b border-slate-ui/15 pb-3 shrink-0">
          <h2 className="text-base font-display font-bold text-parchment flex items-center space-x-2">
            <Pencil className="w-5 h-5 text-brass" strokeWidth={1.75} />
            <span>Edit Draft Plan</span>
          </h2>
          <button type="button" onClick={onClose} className="min-h-11 min-w-11 text-slate-ui hover:text-parchment p-2 -mr-2 transition-colors">
            <X className="w-5 h-5" strokeWidth={1.75} />
          </button>
        </div>

        <p className="text-xs text-slate-light shrink-0">
          Reorder tasks or adjust item titles and durations directly without calling AI.
        </p>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto space-y-2.5 pr-1">
          {editedItems.map((item, idx) => (
          <div
              key={item.id || idx}
              className="p-3 bg-ink border border-slate-ui/15 rounded-xl space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono font-semibold uppercase px-2 py-0.5 rounded bg-brass/10 border border-brass/20 text-brass">
                  #{idx + 1} · {item.item_type}
                </span>

                {/* Move Up / Move Down buttons */}
                <div className="flex items-center space-x-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => handleMoveUp(idx)}
                    className="min-h-11 min-w-11 p-2 text-slate-ui hover:text-parchment disabled:opacity-30 transition-colors"
                    title="Move Up"
                  >
                    <ChevronUp className="w-4 h-4" strokeWidth={2} />
                  </button>
                  <button
                    type="button"
                    disabled={idx === editedItems.length - 1}
                    onClick={() => handleMoveDown(idx)}
                    className="min-h-11 min-w-11 p-2 text-slate-ui hover:text-parchment disabled:opacity-30 transition-colors"
                    title="Move Down"
                  >
                    <ChevronDown className="w-4 h-4" strokeWidth={2} />
                  </button>
                </div>
              </div>

              <div>
                <input
                  type="text"
                  value={item.title}
                  onChange={(e) => handleTitleChange(idx, e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-ink-light border border-slate-ui/20 rounded-lg text-xs text-parchment focus:outline-none focus:border-brass transition-colors"
                />
              </div>

              <div className="flex items-center space-x-2 text-xs text-slate-light">
                <span className="font-mono text-[10px] uppercase tracking-wider">Duration:</span>
                <input
                  type="number"
                  min={5}
                  max={240}
                  step={5}
                  value={item.duration_minutes}
                  onChange={(e) => handleDurationChange(idx, Number(e.target.value))}
                  className="w-20 px-2 py-1 bg-ink-light border border-slate-ui/20 rounded-lg text-xs text-parchment font-mono focus:outline-none focus:border-brass transition-colors"
                />
                <span className="font-mono text-slate-ui">min</span>
              </div>
            </div>
          ))}

          <div className="pt-3 border-t border-slate-ui/15 flex flex-col-reverse sm:flex-row justify-end gap-2 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="min-h-11 px-4 py-2 bg-ink hover:bg-ink-hover text-slate-light rounded-lg text-xs font-semibold border border-slate-ui/15 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="min-h-11 px-5 py-2 bg-brass hover:bg-brass-hover disabled:opacity-50 text-ink rounded-lg text-xs font-semibold transition-colors"
            >
              {isSaving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
