/*
 * File: src/components/HistoryDrawer.tsx
 * Author: Nipuna Lakruwan
 * Date: 2026-11-28
 * Action: Added (new file; previously none)
 * Description: Slide-over Snapshot History drawer backed by localStorage. Displays saved poster
 *              snapshots with rendered preview thumbnails, engine/aspect metadata, one-click
 *              restore, individual delete, and clear-all controls.
 */

import React from 'react';
import { Clock, RotateCcw, Trash2, X } from 'lucide-react';
import type { SavedSnapshot } from '../types/studio';

interface HistoryDrawerProps {
  open: boolean;
  snapshots: SavedSnapshot[];
  onClose: () => void;
  onRestore: (snapshot: SavedSnapshot) => void;
  onDelete: (id: string) => void;
  onClearAll: () => void;
}

export const HistoryDrawer: React.FC<HistoryDrawerProps> = ({
  open,
  snapshots,
  onClose,
  onRestore,
  onDelete,
  onClearAll,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#141418]/35 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="flex h-full w-full max-w-md flex-col border-l border-[#141418]/10 bg-white/95 shadow-2xl backdrop-blur-md"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#141418]/10 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#eceaf2] text-[#141418]">
              <Clock className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-[#141418]">Snapshot History</h2>
              <p className="font-mono-tech text-[11px] text-[#6d6d7b]">
                {snapshots.length} saved in browser storage
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {snapshots.length > 0 && (
              <button
                type="button"
                onClick={onClearAll}
                className="rounded-full px-2.5 py-1 text-[11px] font-medium text-red-600 transition-colors hover:bg-red-50"
              >
                Clear All
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-full text-[#4a4a59] transition-colors hover:bg-[#eceaf2] hover:text-[#141418]"
              aria-label="Close snapshot history"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Snapshot cards */}
        <div className="thin-scrollbar flex-1 space-y-3 overflow-y-auto p-5">
          {snapshots.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#141418]/15 bg-[#f7f6fb] px-6 py-14 text-center">
              <Clock className="h-8 w-8 text-[#9a9aa8]" />
              <p className="mt-3 text-sm font-medium text-[#1b1b22]">No snapshots saved yet</p>
              <p className="mt-1 text-xs text-[#6d6d7b]">
                Click Save Snapshot in the studio header to archive a composition for instant recall.
              </p>
            </div>
          ) : (
            snapshots.map((snap) => (
              <div
                key={snap.id}
                className="group flex items-center gap-3.5 rounded-2xl border border-[#141418]/10 bg-[#faf9fd] p-3 transition-all hover:border-[#141418]/25 hover:bg-white hover:shadow-sm"
              >
                <img
                  src={snap.thumbnailDataUrl}
                  alt={snap.name}
                  className="h-16 w-16 shrink-0 rounded-xl border border-[#141418]/10 object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-[#141418]">{snap.name}</p>
                  <p className="mt-0.5 font-mono-tech text-[10px] text-[#5e5e6d]">
                    {snap.engine} / {snap.aspectRatio} / {snap.paletteName}
                  </p>
                  <p className="mt-0.5 font-mono-tech text-[10px] text-[#8d8d9b]">
                    {new Date(snap.createdAt).toLocaleString()}
                  </p>
                </div>
                <div className="flex flex-col gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      onRestore(snap);
                      onClose();
                    }}
                    title="Restore snapshot"
                    className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#141418] text-white transition-transform hover:scale-105"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(snap.id)}
                    title="Delete snapshot"
                    className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#141418]/10 bg-white text-[#6a6a78] transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
