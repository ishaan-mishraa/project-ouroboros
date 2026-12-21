// Reports name the same actor many ways ("Moscow", "the Kremlin", "Russian Federation").
// Everything is folded onto one canonical name, so an actor's record stays in one place.

export const ACTOR_ALIASES: Record<string, string[]> = {
  "United States": ["us", "usa", "u s", "u s a", "united states of america", "america", "washington", "white house", "the white house", "pentagon", "state department", "trump administration"],
  "United Kingdom": ["uk", "u k", "britain", "great britain", "england", "london", "downing street", "no 10"],
  Russia: ["russian federation", "moscow", "kremlin", "the kremlin"],
  Ukraine: ["kyiv", "kiev"],
  China: ["prc", "people s republic of china", "peoples republic of china", "beijing"],
  "European Union": ["eu", "e u", "brussels", "european commission", "european council"],
  Iran: ["tehran", "islamic republic of iran", "islamic republic", "irgc", "revolutionary guards", "revolutionary guard"],
  Israel: ["israeli government", "idf"],
  Palestine: ["palestinian authority", "state of palestine"],
  "North Korea": ["dprk", "pyongyang", "democratic people s republic of korea"],
  "South Korea": ["rok", "seoul", "republic of korea", "korea"],
  Japan: ["tokyo"],
  India: ["new delhi", "delhi"],
  Pakistan: ["islamabad"],
  France: ["paris"],
  Germany: ["berlin"],
  Turkey: ["turkiye", "ankara"],
  Taiwan: ["taipei", "republic of china"],
  "Saudi Arabia": ["riyadh", "ksa"],
  "United Arab Emirates": ["uae", "u a e", "abu dhabi"],
  "United Nations": ["un", "u n", "un security council", "un general assembly"],
  NATO: ["north atlantic treaty organization", "north atlantic treaty organisation"],
  "International Criminal Court": ["icc"],
  "Republic of the Congo": ["congo brazzaville"],
  "Ivory Coast": ["cote d ivoire"],
  Myanmar: ["burma", "myanmar burma"],
  Czechia: ["czech republic"],
  Eswatini: ["swaziland"],
  "Antigua and Barbuda": ["antigua barbuda"],
  "Bosnia and Herzegovina": ["bosnia herzegovina", "bosnia"],
  "East Timor": ["timor leste"],
  Micronesia: ["micronesia federated states of", "federated states of micronesia"],
  "Saint Kitts and Nevis": ["st kitts nevis", "st kitts and nevis"],
  "Saint Lucia": ["st lucia"],
  "Saint Vincent and the Grenadines": ["st vincent grenadines", "st vincent and the grenadines"],
  "Sao Tome and Principe": ["sao tome principe"],
  "Trinidad and Tobago": ["trinidad tobago"],
  "DR Congo": ["congo kinshasa", "drc", "democratic republic of the congo", "democratic republic of congo"],
};

const key = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/^the (?=.)/, "");

const LOOKUP = new Map<string, string>();
for (const [name, aliases] of Object.entries(ACTOR_ALIASES)) {
  for (const alias of [name, ...aliases]) LOOKUP.set(key(alias), name);
}

export const slugify = (s: string) => key(s).replace(/ /g, "-");

export function canonicalActor(raw: string): { slug: string; name: string } | null {
  const k = key(raw);
  if (!k) return null;
  const name = LOOKUP.get(k) ?? raw.trim().replace(/^the\s+/i, "");
  return { slug: slugify(name), name };
}
