import type { MessageKey } from "@/lib/i18n/messages";
import { JOB_ERROR_CODES } from "./types.shared";

/** Zapis w historii sprzed dodania angielskiego; zostaje w localStorage bez
 *  zmian, tłumaczy się dopiero przy wyświetlaniu. */
export const NESTED_PLAYLIST_ERROR = "Nieobsługiwany link (playlista)";

/** Klucz komunikatu dla błędu zadania (kontrakt §8) albo `undefined`, gdy
 *  zostaje dosłowny tekst z `error`. */
export function errorKey(job: {
  error?: string | undefined;
  errorCode?: string | undefined;
}): MessageKey | undefined {
  const code = JOB_ERROR_CODES.find((c) => c === job.errorCode);
  if (code) return `job.${code}`;
  return job.error === NESTED_PLAYLIST_ERROR ? "job.nestedPlaylist" : undefined;
}
