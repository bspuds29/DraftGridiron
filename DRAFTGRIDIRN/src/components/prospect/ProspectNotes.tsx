"use client";

import { useEffect, useRef, useState } from "react";
import { PencilIcon } from "@/components/ui/icons";

const MAX_CHARS = 500;

interface Note {
  text: string;
  updatedAt: string;
}

const noteKey = (id: string) => `dg_note_${id}`;

function readNote(id: string): Note | null {
  try {
    const raw = localStorage.getItem(noteKey(id));
    return raw ? (JSON.parse(raw) as Note) : null;
  } catch {
    return null;
  }
}

function writeNote(id: string, note: Note | null) {
  try {
    if (note) localStorage.setItem(noteKey(id), JSON.stringify(note));
    else localStorage.removeItem(noteKey(id));
  } catch { /* storage unavailable */ }
}

const savedAtFormat = new Intl.DateTimeFormat("en-US", {
  month: "short", day: "numeric", hour: "numeric", minute: "2-digit",
});

interface Props {
  prospectId: string;
  prospectName: string;
}

/** Private notes on a prospect, kept in this browser. Mount with key={prospectId}. */
export default function ProspectNotes({ prospectId, prospectName }: Props) {
  const [note, setNote] = useState<Note | null>(null);
  const [draft, setDraft] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const editing = draft !== null;

  useEffect(() => setNote(readNote(prospectId)), [prospectId]);
  useEffect(() => { if (editing) textareaRef.current?.focus(); }, [editing]);

  const startEdit = () => setDraft(note?.text ?? "");

  function commit() {
    if (draft === null) return;
    const text = draft.trim();
    if (text !== (note?.text ?? "")) {
      const next = text ? { text, updatedAt: new Date().toISOString() } : null;
      writeNote(prospectId, next);
      setNote(next);
    }
    setDraft(null);
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Escape") setDraft(null);
    else if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) commit();
  }

  return (
    <section aria-label="My notes">
      <div className="flex items-center justify-between mb-3" style={{ color: "var(--gold)" }}>
        <h3 className="flex items-center gap-2 text-xs uppercase tracking-widest font-semibold">
          <PencilIcon /> My Notes
        </h3>
        {!editing && note && (
          <button onClick={startEdit} className="note-button">Edit</button>
        )}
      </div>

      {editing ? (
        <div>
          <textarea
            ref={textareaRef}
            value={draft}
            maxLength={MAX_CHARS}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={handleKeyDown}
            onBlur={commit}
            aria-label={`Notes on ${prospectName}`}
            placeholder={`Notes on ${prospectName}…`}
            rows={4}
            className="w-full rounded px-3 py-2 text-sm leading-relaxed resize-none"
            style={{ background: "rgba(255,215,0,0.05)", border: "1px solid rgba(255,215,0,0.35)", color: "var(--text)" }}
          />
          <div className="flex items-center justify-between gap-2 mt-1.5">
            <span className="text-[11px]" style={{ color: "var(--text3)" }}>
              {draft.length}/{MAX_CHARS} · ⌘↵ to save · Esc to cancel
            </span>
            {/* preventDefault on mousedown keeps focus, so the blur handler does not save first */}
            <div className="flex gap-1.5" onMouseDown={(e) => e.preventDefault()}>
              <button onClick={() => setDraft(null)} className="note-button">Cancel</button>
              <button onClick={commit} className="note-button">Save</button>
            </div>
          </div>
        </div>
      ) : (
        <button
          onClick={startEdit}
          className="w-full text-left rounded px-3 py-2.5 transition hover:brightness-125"
          style={{ background: "rgba(255,215,0,0.04)", border: `1px ${note ? "solid" : "dashed"} rgba(255,215,0,0.2)` }}
        >
          {note ? (
            <>
              <span className="block text-sm leading-relaxed whitespace-pre-wrap break-words" style={{ color: "var(--text2)" }}>
                {note.text}
              </span>
              <span className="block text-[11px] mt-1.5" style={{ color: "var(--text3)" }}>
                Saved {savedAtFormat.format(new Date(note.updatedAt))}
              </span>
            </>
          ) : (
            <span className="text-sm italic" style={{ color: "var(--text3)" }}>Add a note on {prospectName}…</span>
          )}
        </button>
      )}
    </section>
  );
}
