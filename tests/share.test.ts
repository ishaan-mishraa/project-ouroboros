import { expect, it } from "vitest";
import { nextStep, PLACES } from "@/lib/share";

const [text, url] = ["I vote like Côte & Co? 100%", "https://ouroboros.ishaanm.dev/vote/yyyynyyyayay"];

it("puts the link in every app's address, and the text where the app takes it", () => {
  for (const p of PLACES) {
    const href = new URL(p.href(text, url));
    const said = [...href.searchParams.values()].join(" ");
    expect(href.protocol, p.id).toBe("https:");
    expect(said, p.id).toContain(url);
    if (p.takesText) expect(said, p.id).toContain(text);
  }
});

it("tells the visitor what is left to do", () => {
  const [whatsapp, linkedin] = [PLACES.find((p) => p.id === "whatsapp")!, PLACES.find((p) => p.id === "linkedin")!];
  expect(nextStep(whatsapp, "photo")).toBe("WhatsApp is open with your text and link. The photo is copied: paste it in.");
  expect(nextStep(linkedin, "photo")).toContain("come back and copy the text");
  expect(nextStep(linkedin, "text")).toContain("The text is copied");
  expect(nextStep(whatsapp, null)).toContain("Save the photo");
});
