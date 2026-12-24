import { useRouter } from "@tanstack/react-router";
import { ChevronDown, Globe } from "lucide-react";

import { saveLanguageChoice, type LanguageChoice } from "@/lib/i18n/language";
import { useLanguage } from "@/lib/i18n/useLanguage";

/** Przełącznik języka w rogu każdej strony; działa bez przeładowania. */
export function LanguageSwitch() {
  const { choice, t } = useLanguage();
  const router = useRouter();

  return (
    <div
      className="absolute right-3 z-10 flex items-center rounded-lg font-mono text-[10px] tracking-[0.08em] text-muted-foreground transition-colors duration-300 focus-within:text-foreground hover:text-foreground sm:right-5 sm:text-[11px]"
      style={{ top: "max(0.5rem, env(safe-area-inset-top))" }}
    >
      <Globe
        aria-hidden
        className="pointer-events-none absolute left-2 size-3.5"
        strokeWidth={1.5}
      />
      <select
        aria-label={t("language.label")}
        value={choice}
        onChange={(e) => {
          saveLanguageChoice(e.target.value as LanguageChoice);
          // `beforeLoad` w __root.tsx czyta język od nowa; stan ekranu zostaje.
          void router.invalidate();
        }}
        className="min-h-9 cursor-pointer appearance-none rounded-lg bg-transparent pl-7 pr-6 outline-none focus-visible:ring-2 focus-visible:ring-primary/50 [&>option]:bg-background [&>option]:text-foreground"
      >
        <option value="system">{t("language.system")}</option>
        <option value="pl">Polski</option>
        <option value="en">English</option>
      </select>
      <ChevronDown
        aria-hidden
        className="pointer-events-none absolute right-2 size-3"
        strokeWidth={1.5}
      />
    </div>
  );
}
