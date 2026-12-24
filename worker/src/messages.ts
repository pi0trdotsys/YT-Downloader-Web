/** Komunikaty workera w obu językach; język przysyła gateway w `Accept-Language`. */
const pl = {
  internal: "Błąd wewnętrzny workera",
  badMetadata: "Nie udało się sparsować metadanych: {detail}",
  badJson: "Nieprawidłowy JSON",
  tooLarge: "Payload too large",
  badUrl: "Nieprawidłowy adres URL",
  badFormat: "Format musi być mp3 lub mp4",
  badQuality: "Niedozwolona jakość dla wybranego formatu",
  emptyPlaylist: "Playlista jest pusta lub niedostępna",
  tooLong: "Film przekracza limit długości ({seconds} s)",
  ticketNotFound: "Nie znaleziono biletu",
  badToken: "Nieprawidłowy token",
  linkUsed: "Ten link już został użyty",
  linkExpired: "Link wygasł — uruchom pobieranie ponownie",
  tooManyStreams: "Za dużo aktywnych pobrań — spróbuj za chwilę",
} as const;

export type MessageKey = keyof typeof pl;
export type MessageParams = Record<string, string | number>;

const en: Record<MessageKey, string> = {
  internal: "Internal worker error",
  badMetadata: "Could not parse the metadata: {detail}",
  badJson: "Invalid JSON",
  tooLarge: "Payload too large",
  badUrl: "Invalid URL",
  badFormat: "The format must be mp3 or mp4",
  badQuality: "This quality is not available for the chosen format",
  emptyPlaylist: "The playlist is empty or unavailable",
  tooLong: "The video is over the length limit ({seconds} s)",
  ticketNotFound: "Ticket not found",
  badToken: "Invalid token",
  linkUsed: "This link has already been used",
  linkExpired: "The link has expired — start the download again",
  tooManyStreams: "Too many active downloads — try again in a moment",
};

export const messages = { pl, en };
export type Lang = keyof typeof messages;

/** Bez nagłówka (starszy gateway) zostaje polski. */
export function languageOf(request: Request): Lang {
  const header = request.headers.get("accept-language");
  return !header || /^pl\b/i.test(header) ? "pl" : "en";
}

export function translate(lang: Lang, key: MessageKey, params: MessageParams = {}): string {
  return messages[lang][key].replace(/\{(\w+)\}/g, (match, name: string) =>
    String(params[name] ?? match),
  );
}

/** Błąd z komunikatem ze słownika: `message` po polsku do logów, `key` i
 *  `params` do odpowiedzi w języku żądania (`errorResponse` w `app.ts`). */
export interface LocalizedError extends Error {
  key: MessageKey;
  params: MessageParams;
}

export function localizedError(key: MessageKey, params: MessageParams = {}): LocalizedError {
  return Object.assign(new Error(translate("pl", key, params)), { key, params });
}
