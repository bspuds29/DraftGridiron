"use client";

import { useRef } from "react";
import { CloseIcon, DownloadIcon, MoreIcon, PencilIcon, UploadIcon } from "@/components/ui/icons";
import { GROUP_NAMES } from "@/lib/percentiles";
import { DEFENSE_POSITIONS, OFFENSE_POSITIONS, SPECIAL_POSITIONS } from "@/types";

const GROUPS = [
  ["OFFENSE", "Offense", OFFENSE_POSITIONS],
  ["DEFENSE", "Defense", DEFENSE_POSITIONS],
  ["SPECIAL", "Special teams", SPECIAL_POSITIONS],
] as const;

const capitalized = (text: string) => text[0].toUpperCase() + text.slice(1);

interface FilterProps {
  search: string;
  onSearch: (text: string) => void;
  /** A position, a side of the ball, or "ALL". */
  show: string;
  onShow: (value: string) => void;
}

/** Search and one menu for sides and positions, instead of the desktop's rows of buttons. */
export function PhoneFilters({ search, onSearch, show, onShow }: FilterProps) {
  // Anything under 16px makes iPhones zoom in when the field is tapped.
  const field = "h-11 min-w-0 rounded-lg px-3 text-[17px]";
  const colors = { background: "var(--panel)", border: "1px solid var(--border)", color: "var(--text)" };
  return (
    <>
      <input
        type="search"
        aria-label="Search players"
        placeholder="Search"
        value={search}
        onChange={(e) => onSearch(e.target.value)}
        className={`${field} flex-1`}
        style={colors}
      />
      <select aria-label="Positions to show" value={show} onChange={(e) => onShow(e.target.value)} className={`${field} w-[136px]`} style={colors}>
        <option value="ALL">All positions</option>
        {GROUPS.map(([key, label, positions]) => (
          <optgroup key={key} label={label}>
            <option value={key}>{key === "SPECIAL" ? "All special teams" : `All ${label.toLowerCase()}`}</option>
            {positions.map((p) => <option key={p} value={p}>{capitalized(GROUP_NAMES[p])}</option>)}
          </optgroup>
        ))}
      </select>
    </>
  );
}

interface MenuProps {
  /** Starting my board again, while it is open. */
  onStartOver?: () => void;
  onUpload: () => void;
  onDownload: () => void;
}

/** What is used now and then: files, and starting over. */
export function PhoneMenu({ onStartOver, onUpload, onDownload }: MenuProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const close = () => dialog.current?.close();
  const items = [
    ...(onStartOver ? [{ label: "Start over", note: "Pick a size and begin from our ranks", icon: <PencilIcon size={20} />, action: onStartOver }] : []),
    { label: "Upload a board", note: "A spreadsheet file (CSV) with player names", icon: <UploadIcon size={20} />, action: onUpload },
    { label: onStartOver ? "Download my board" : "Download this list", note: "Opens in any spreadsheet app", icon: <DownloadIcon size={20} />, action: onDownload },
  ];

  return (
    <>
      <button type="button" aria-label="More options" onClick={() => dialog.current?.showModal()} className="icon-button flex flex-shrink-0 !h-11 !w-11">
        <MoreIcon size={20} />
      </button>
      <dialog
        ref={dialog}
        aria-label="More options"
        // The box itself is filled by its content, so a tap on the dialog element is on the backdrop.
        onClick={(e) => { if (e.target === e.currentTarget) close(); }}
        className="mb-0 mt-auto mx-0 w-full max-w-none rounded-t-2xl backdrop:bg-black/70"
        style={{ background: "var(--panel)", color: "var(--text)" }}
      >
        <div className="px-4 pb-[calc(16px+env(safe-area-inset-bottom))] pt-3">
          <div className="flex justify-end">
            <button type="button" onClick={close} aria-label="Close" className="icon-button flex !h-11 !w-11"><CloseIcon size={16} /></button>
          </div>
          {items.map(({ label, note, icon, action }) => (
            <button key={label} type="button" onClick={() => { close(); action(); }} className="flex w-full items-center gap-4 py-3 text-left">
              <span style={{ color: "var(--accent)" }}>{icon}</span>
              <span className="leading-tight">
                <b className="block text-xl font-bold">{label}</b>
                <span className="text-base" style={{ color: "var(--text2)" }}>{note}</span>
              </span>
            </button>
          ))}
        </div>
      </dialog>
    </>
  );
}
