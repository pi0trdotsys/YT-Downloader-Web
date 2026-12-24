import { translate, type Lang } from "../i18n/language";
import { messages, type MessageKey } from "../i18n/messages";

/**
 * Błąd z kodem HTTP — ten sam, sprawdzony wzorzec co `httpError()` w
 * `worker/src/streams.ts`. Rzucany przez `users.store.server.ts`, łapany w
 * `admin.gateway.server.ts`/`gateway.server.ts` i mapowany na JSON w języku
 * żądania (`message` jest po polsku i służy logom).
 */
export interface HttpError extends Error {
  statusCode: number;
  key: MessageKey;
}

export function httpError(statusCode: number, key: MessageKey): HttpError {
  return Object.assign(new Error(messages.pl[key]), { statusCode, key });
}

export function errorStatus(error: unknown): number {
  const err = error as { statusCode?: unknown };
  return typeof err.statusCode === "number" ? err.statusCode : 500;
}

export function errorMessage(error: unknown, fallback: MessageKey, lang: Lang): string {
  const key = (error as Partial<HttpError> | null)?.key;
  if (key) return translate(lang, key);
  return error instanceof Error && error.message ? error.message : translate(lang, fallback);
}
