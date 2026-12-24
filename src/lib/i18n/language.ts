import { messages, type MessageKey } from "./messages";

/**
 * Wybór języka: ciasteczko `ytdl.lang` (`pl`/`en`), a gdy go nie ma, język
 * przeglądarki: polski dla polskiego, angielski dla każdego innego. Ciasteczko,
 * a nie localStorage, bo serwer renderuje stronę i musi znać język od razu.
 */
export type Lang = keyof typeof messages;
export type LanguageChoice = Lang | "system";
export interface LanguageState {
  lang: Lang;
  choice: LanguageChoice;
}

export type MessageParams = Record<string, string | number>;
export type Translate = (key: MessageKey, params?: MessageParams) => string;

export const LANGUAGE_COOKIE = "ytdl.lang";

function languageOfTag(tag: string): Lang {
  return /^pl\b/i.test(tag.trim()) ? "pl" : "en";
}

/** Pierwszy język z `Accept-Language` (z uwzględnieniem wag `q`). Bez nagłówka
 *  zostaje polski, tak jak przed dodaniem angielskiego. */
export function languageOfHeader(header: string | null | undefined): Lang {
  if (!header?.trim()) return "pl";
  const [first] = header
    .split(",")
    .map((part) => {
      const [tag = "", ...params] = part.split(";");
      const q = params.map((p) => /^\s*q=([\d.]+)/.exec(p)?.[1]).find(Boolean);
      return { tag, q: q === undefined ? 1 : Number(q) };
    })
    .sort((a, b) => b.q - a.q);
  return languageOfTag(first?.tag ?? "");
}

export function choiceFromCookies(cookies: string | null | undefined): LanguageChoice {
  for (const part of (cookies ?? "").split(";")) {
    const [name, value] = part.trim().split("=");
    if (name === LANGUAGE_COOKIE && (value === "pl" || value === "en")) return value;
  }
  return "system";
}

/** Język żądania (serwer). */
export function requestLanguage(request: Request): LanguageState {
  const choice = choiceFromCookies(request.headers.get("cookie"));
  const lang =
    choice === "system" ? languageOfHeader(request.headers.get("accept-language")) : choice;
  return { lang, choice };
}

/** Język karty (przeglądarka). */
export function browserLanguage(): LanguageState {
  const choice = choiceFromCookies(document.cookie);
  return { lang: choice === "system" ? languageOfTag(navigator.language) : choice, choice };
}

export function saveLanguageChoice(choice: LanguageChoice): void {
  const maxAge = choice === "system" ? 0 : 60 * 60 * 24 * 365;
  document.cookie = `${LANGUAGE_COOKIE}=${choice}; Path=/; Max-Age=${maxAge}; SameSite=Lax`;
}

export function translate(lang: Lang, key: MessageKey, params: MessageParams = {}): string {
  return messages[lang][key].replace(/\{(\w+)\}/g, (match, name: string) =>
    String(params[name] ?? match),
  );
}
