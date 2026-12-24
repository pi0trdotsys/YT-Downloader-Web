import type { z } from "zod";
import { en, pl } from "zod/locales";

import { translate, type Lang } from "../i18n/language";
import { messages, type MessageKey } from "../i18n/messages";

const LOCALES = { pl: pl(), en: en() };

/** Sprawdza dane wejściowe; w razie błędu zwraca pierwszy powód w języku żądania. */
export function validate<T extends z.ZodType>(
  schema: T,
  input: unknown,
  fallback: MessageKey,
  lang: Lang,
): { data: z.output<T>; error?: never } | { error: string } {
  const parsed = schema.safeParse(input, { error: LOCALES[lang].localeError });
  if (parsed.success) return { data: parsed.data };
  const message = parsed.error.issues[0]?.message;
  if (message === messages.pl["error.loginCharacters"]) {
    return { error: translate(lang, "error.loginCharacters") };
  }
  return { error: message ?? translate(lang, fallback) };
}
