"use client";

import { useEffect, useRef, useState } from "react";
import { nextStep, PLACES, type Place } from "@/lib/share";
import { AppLogo } from "./app-logo";

type Props = {
  text: string;
  photo: string; // address of the photo
  alt: string;
  filename: string;
  label?: string;
  extra?: { label: string; photo: string; note: string }; // a tick box that swaps in another photo
  quiet?: boolean;
};

/** A popup that sends the photo, the text and the link together where it can, and helps with the rest where it cannot. */
export function Share({ text, photo, alt, filename, label = "Share", extra, quiet }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [more, setMore] = useState(false);
  const [file, setFile] = useState<{ from: string; file: File; url: string } | null>(null);
  const [failed, setFailed] = useState(false);
  const [message, setMessage] = useState("");
  const [direct, setDirect] = useState(false); // the device can send a photo to its apps

  const wanted = more && extra ? extra.photo : photo;
  const ready = file?.from === wanted ? file : null;

  // The photo is fetched once the popup is open, so it is at hand when a button is pressed.
  useEffect(() => {
    if (!open) return;
    const stop = new AbortController();
    let url = "";
    fetch(wanted, { signal: stop.signal })
      .then((r) => (r.ok ? r.blob() : Promise.reject(new Error(String(r.status)))))
      .then((blob) => {
        const f = new File([blob], `${filename}.png`, { type: "image/png" });
        url = URL.createObjectURL(f);
        setDirect(Boolean(navigator.canShare?.({ files: [f] })) && window.matchMedia("(pointer: coarse)").matches);
        setFailed(false);
        setFile({ from: wanted, file: f, url });
      })
      .catch((e: Error) => { if (e.name !== "AbortError") setFailed(true); });
    return () => { stop.abort(); if (url) URL.revokeObjectURL(url); };
  }, [open, wanted, filename]);

  const link = () => `${window.location.origin}${window.location.pathname}`;
  const show = () => { setMessage(""); setOpen(true); dialog.current?.showModal(); };

  const copyPhoto = async () => {
    if (!ready || typeof ClipboardItem === "undefined") return false;
    try {
      await navigator.clipboard.write([new ClipboardItem({ "image/png": ready.file })]);
      return true;
    } catch { return false; }
  };
  const copyText = async (value: string) => {
    try { await navigator.clipboard.writeText(value); return true; } catch { return false; }
  };

  const sendDirect = async () => {
    if (!ready) return;
    const everything = `${text} ${link()}`; // some apps drop a separate link when there is a photo
    try { await navigator.share({ files: [ready.file], text: everything }); } catch (e) {
      if ((e as Error).name !== "AbortError") setMessage("That did not work here. Choose an app below, or save the photo.");
    }
  };
  const sendTo = async (place: Place) => {
    const copied = (await copyPhoto()) ? "photo" : !place.takesText && (await copyText(text)) ? "text" : null;
    const opened = window.open(place.href(text, link()), "_blank");
    if (opened) opened.opener = null;
    setMessage(opened ? nextStep(place, copied) : `Your browser blocked ${place.name}. Allow popups for this site, or copy the text and link.`);
  };

  return (
    <>
      <button type="button" className={quiet ? "button quiet" : "button"} onClick={show}>{label}</button>
      <dialog ref={dialog} className="share" aria-labelledby="share-title" onClose={() => setOpen(false)} onClick={(e) => { if (e.target === dialog.current) dialog.current.close(); }}>
        <div className="share-body">
          <div className="share-photo">
            {/* A local copy of a generated photo, so there is nothing for next/image to optimise. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {ready ? <img src={ready.url} alt={alt} /> : <p>{failed ? "The photo could not be made. You can still share the link." : "Making your photo…"}</p>}
          </div>
          <div className="share-side">
            <div className="share-head"><h2 id="share-title">Share</h2><button type="button" onClick={() => dialog.current?.close()}>Close</button></div>
            <p className="share-text">{text}</p>
            {extra && <label className="share-extra"><input type="checkbox" checked={more} onChange={(e) => setMore(e.target.checked)} /><span>{extra.label}<small>{extra.note}</small></span></label>}
            {direct && <button type="button" className="button share-direct" disabled={!ready} onClick={sendDirect}>Send photo and link</button>}
            <ul>{PLACES.map((p) => <li key={p.id}><button type="button" onClick={() => sendTo(p)}><AppLogo id={p.id} />{p.name}</button></li>)}</ul>
            <div className="share-tools">
              <button type="button" onClick={async () => setMessage((await copyText(`${text} ${link()}`)) ? "Text and link copied." : `Copy this link: ${link()}`)}>Copy text and link</button>
              <button type="button" disabled={!ready} onClick={async () => setMessage((await copyPhoto()) ? "Photo copied. Paste it anywhere." : "This browser cannot copy photos. Save it instead.")}>Copy photo</button>
              {ready && <a href={ready.url} download={ready.file.name} onClick={() => setMessage("Photo saved. Use it on Instagram, or anywhere else.")}>Save photo</a>}
            </div>
            <p className="share-message" role="status" data-on={message ? true : undefined}>{message}</p>
          </div>
        </div>
      </dialog>
    </>
  );
}
