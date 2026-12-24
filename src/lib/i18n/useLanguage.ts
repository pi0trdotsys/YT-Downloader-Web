import { createContext, useContext, useMemo } from "react";

import { translate, type LanguageState, type Translate } from "./language";

/** Wartość daje `__root.tsx`. Kontekst, a nie zmienna modułu, bo na serwerze
 *  strony w różnych językach renderują się równocześnie. */
export const LanguageContext = createContext<LanguageState>({ lang: "pl", choice: "system" });

export function useLanguage(): LanguageState & { t: Translate } {
  const { lang, choice } = useContext(LanguageContext);
  return useMemo(
    () => ({ lang, choice, t: (key, params) => translate(lang, key, params) }),
    [lang, choice],
  );
}
