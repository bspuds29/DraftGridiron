"use client";

import { useRef, useState } from "react";
import { CloseIcon, ShareIcon } from "@/components/ui/icons";
import type { Picture } from "@/lib/share-picture";

export interface PictureChoice {
  label: string;
  /** Called when the picture is asked for, so nothing is prepared for people who never share. */
  picture: () => Picture;
}

interface Props {
  choices: PictureChoice[];
  /** The words that go with the picture in a post. */
  message: string;
  /** Prepares an address that opens the whole thing. Null when there is none. */
  link?: () => Promise<string | null>;
  /** What the link opens. */
  whole?: keyof typeof WHOLE;
  className?: string;
  style?: React.CSSProperties;
}

const WHOLE = {
  draft: "The link opens every pick.",
  board: "The link opens your list and your boldest picks.",
};

type Result = { file: File; url: string };

const SITE = "https://www.draftgridiron.com";

const isPhone = () => window.matchMedia("(pointer: coarse)").matches;

/** Phones hand the picture to the app of choice. Computers copy it, since few share sheets there reach X. */
function canShareFile(file: File) {
  return isPhone() && !!navigator.canShare?.({ files: [file] });
}

/** A button that turns a mock draft or a board into a picture to post. */
export default function SharePicture({ choices, message, link, whole = "draft", className, style }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  /** Counts requests, so a slow picture cannot replace the one chosen after it. */
  const request = useRef(0);
  const [chosen, setChosen] = useState(0);
  const [result, setResult] = useState<Result | null>(null);
  const [failed, setFailed] = useState(false);
  const [note, setNote] = useState("");
  const [toApp, setToApp] = useState(false);
  const [address, setAddress] = useState<string | null>(null);
  const [linkNote, setLinkNote] = useState("");

  async function draw(index: number) {
    const id = ++request.current;
    setChosen(index);
    setFailed(false);
    setNote("");
    if (result) URL.revokeObjectURL(result.url);
    setResult(null);
    try {
      const { drawPicture } = await import("@/lib/share-picture");
      const { picture, label } = choices[index];
      const blob = await drawPicture(picture());
      if (id !== request.current) return;
      const file = new File([blob], `draft-gridiron-${label.toLowerCase().replaceAll(" ", "-")}.png`, { type: "image/png" });
      setToApp(canShareFile(file));
      setResult({ file, url: URL.createObjectURL(blob) });
    } catch {
      if (id === request.current) setFailed(true);
    }
  }

  function open() {
    dialog.current?.showModal();
    draw(0);
    setAddress(null);
    setLinkNote("");
    // Ready before the button is pressed: Safari only copies right after a tap.
    link?.().then(setAddress, () => setAddress(null));
  }

  const close = () => dialog.current?.close();

  async function shareLink(url: string) {
    if (isPhone() && navigator.share) {
      try {
        await navigator.share({ text: message, url });
      } catch { /* closed the share sheet */ }
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setLinkNote("Link copied. Paste it anywhere.");
    } catch {
      setLinkNote("This browser can't copy the link.");
    }
  }

  async function share(file: File) {
    try {
      await navigator.share({ files: [file], text: `${message} ${SITE}` });
    } catch { /* closed the share sheet */ }
  }

  async function copy(file: File) {
    try {
      await navigator.clipboard.write([new ClipboardItem({ "image/png": file })]);
      setNote("Copied. Now paste it into your post.");
    } catch {
      setNote("This browser can't copy pictures. Save it instead.");
    }
  }

  const button = "flex min-h-[48px] flex-1 items-center justify-center rounded-lg px-4 text-lg font-bold disabled:opacity-40";
  const primary = { background: "var(--accent)", color: "var(--bg)" };
  const secondary = { border: "1px solid var(--border)", color: "var(--text)" };

  return (
    <>
      <button type="button" onClick={open} className={className} style={style}>
        <ShareIcon size={16} /> Share
      </button>
      <dialog
        ref={dialog}
        aria-label="Share"
        // The box itself is filled by its content, so a click on the dialog element is on the backdrop.
        onClick={(e) => { if (e.target === e.currentTarget) close(); }}
        className="m-auto max-h-[94dvh] w-[calc(100%-24px)] max-w-[460px] overflow-y-auto overscroll-contain rounded-xl backdrop:bg-black/80"
        style={{ background: "var(--panel)", color: "var(--text)", border: "1px solid var(--border)", fontFamily: "var(--font-barlow, sans-serif)" }}
      >
        <div className="p-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-2xl font-bold">{link ? `Share your ${whole}` : "Share a picture"}</h2>
            <button type="button" onClick={close} aria-label="Close" className="icon-button flex !h-11 !w-11"><CloseIcon size={16} /></button>
          </div>

          {choices.length > 1 && (
            choices.length <= 3 ? (
              <div className="segmented mt-3" role="group" aria-label="What to show">
                {choices.map(({ label }, i) => (
                  <button key={label} type="button" aria-pressed={i === chosen} onClick={() => draw(i)}>{label}</button>
                ))}
              </div>
            ) : (
              <select
                aria-label="What to show"
                value={chosen}
                onChange={(e) => draw(Number(e.target.value))}
                className="mt-3 h-11 w-full rounded-lg px-3 text-[17px]"
                style={{ background: "var(--bg2)", border: "1px solid var(--border)", color: "var(--text)" }}
              >
                {choices.map(({ label }, i) => <option key={label} value={i}>{label}</option>)}
              </select>
            )
          )}

          <div className={`mx-auto mt-3 flex aspect-[4/5] ${link ? "max-h-[46dvh]" : "max-h-[58dvh]"} items-center justify-center overflow-hidden rounded-lg`} style={{ background: "var(--bg)" }}>
            {result ? (
              <img src={result.url} alt={`Preview: ${choices[chosen]?.label ?? "picture"}`} className="h-full w-full object-contain" />
            ) : (
              <p role="status" className="px-6 text-center text-lg" style={{ color: "var(--text2)" }}>
                {failed ? "The picture could not be made. Check your connection and try again." : "Making your picture…"}
              </p>
            )}
          </div>

          <div className="mt-3 flex gap-2">
            {failed ? (
              <button type="button" onClick={() => draw(chosen)} className={button} style={primary}>Try again</button>
            ) : (
              <>
                <button
                  type="button"
                  disabled={!result}
                  onClick={() => { if (result) (toApp ? share : copy)(result.file); }}
                  className={button}
                  style={primary}
                >
                  {toApp ? "Share" : "Copy picture"}
                </button>
                {result && <a href={result.url} download={result.file.name} className={button} style={secondary}>Save picture</a>}
              </>
            )}
          </div>
          {!toApp && result && (
            <p className="mt-3 text-center text-[17px]" style={{ color: "var(--text2)" }}>
              <span role="status">{note || "Copy it, then paste it into your post."}</span>{" "}
              <a
                href={`https://x.com/intent/post?text=${encodeURIComponent(message)}&url=${encodeURIComponent(address ?? SITE)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold underline underline-offset-4"
                style={{ color: "var(--accent)" }}
              >
                Write a post on X
              </a>
            </p>
          )}

          {address && (
            <div className="mt-4 flex items-center gap-4 border-t pt-4" style={{ borderColor: "var(--border)" }}>
              <p className="min-w-0 flex-1 text-[17px] leading-snug" style={{ color: "var(--text2)" }}>
                <b className="block text-lg" style={{ color: "var(--text)" }}>Send the whole {whole}</b>
                <span role="status">{linkNote || WHOLE[whole]}</span>
              </p>
              <button type="button" onClick={() => shareLink(address)} className="min-h-[48px] flex-shrink-0 rounded-lg px-5 text-lg font-bold" style={secondary}>
                {isPhone() ? "Share link" : "Copy link"}
              </button>
            </div>
          )}
        </div>
      </dialog>
    </>
  );
}
