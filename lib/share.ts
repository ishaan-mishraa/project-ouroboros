export type Place = { id: string; name: string; takesText: boolean; href: (text: string, url: string) => string };

const q = encodeURIComponent;

/** Where a result can be sent from a web page. None of them accept a photo in the link, so it is copied to be pasted. */
export const PLACES: Place[] = [
  { id: "whatsapp", name: "WhatsApp", takesText: true, href: (text, url) => `https://wa.me/?text=${q(`${text} ${url}`)}` },
  { id: "x", name: "X", takesText: true, href: (text, url) => `https://twitter.com/intent/tweet?text=${q(text)}&url=${q(url)}` },
  { id: "linkedin", name: "LinkedIn", takesText: false, href: (_, url) => `https://www.linkedin.com/sharing/share-offsite/?url=${q(url)}` },
  { id: "reddit", name: "Reddit", takesText: true, href: (text, url) => `https://www.reddit.com/submit?title=${q(text)}&url=${q(url)}` },
  { id: "telegram", name: "Telegram", takesText: true, href: (text, url) => `https://t.me/share/url?url=${q(url)}&text=${q(text)}` },
  { id: "facebook", name: "Facebook", takesText: false, href: (_, url) => `https://www.facebook.com/sharer/sharer.php?u=${q(url)}` },
];

/** What to tell the visitor once an app has been opened. */
export function nextStep(place: Pick<Place, "name" | "takesText">, copied: "photo" | "text" | null) {
  if (copied === "photo") return place.takesText ? `${place.name} is open with your text and link. The photo is copied: paste it in.` : `${place.name} is open with your link. The photo is copied: paste it in. For the words, come back and copy the text.`;
  if (copied === "text") return `${place.name} is open with your link. The text is copied: paste it in, and add the photo after saving it here.`;
  return `${place.name} is open with your link. Save the photo here to add it.`;
}
