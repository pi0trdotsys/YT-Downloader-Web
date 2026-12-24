import { createIsomorphicFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";

import { browserLanguage, requestLanguage } from "./language";

/** Język bieżącej strony: na serwerze z żądania, w przeglądarce z ciasteczka. */
export const currentLanguage = createIsomorphicFn()
  .server(() => requestLanguage(getRequest()))
  .client(() => browserLanguage());
