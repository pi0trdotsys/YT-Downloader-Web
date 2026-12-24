import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { parseSync } from "vite";
import { describe, expect, it } from "vitest";

import * as worker from "../../../worker/src/messages";
import {
  choiceFromCookies,
  languageOfHeader,
  requestLanguage,
  translate,
  type LanguageChoice,
} from "./language";
import { messages } from "./messages";

const ROOT = join(import.meta.dirname, "../../..");
const params = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

describe.each([
  ["aplikacja", messages],
  ["worker", worker.messages],
])("słownik: %s", (_name, { pl, en }) => {
  const polish: Record<string, string> = pl;
  const english: Record<string, string> = en;

  it("ma te same klucze w obu językach", () => {
    expect(Object.keys(english).sort()).toEqual(Object.keys(polish).sort());
  });

  it("nie ma pustych tekstów, a parametry są te same", () => {
    for (const key of Object.keys(polish)) {
      expect(polish[key]?.trim(), key).toBeTruthy();
      expect(english[key]?.trim(), key).toBeTruthy();
      expect(params(english[key] ?? ""), key).toEqual(params(polish[key] ?? ""));
    }
  });

  it("nie ma polskich liter w angielskich tekstach", () => {
    expect(Object.values(english).filter((text) => POLISH.test(text))).toEqual([]);
  });
});

describe("wybór języka", () => {
  it.each([
    ["pl-PL,pl;q=0.9,en;q=0.8", "pl"],
    ["pl", "pl"],
    ["en-US,en;q=0.9,pl;q=0.8", "en"],
    ["en;q=0.5, pl;q=0.9", "pl"],
    ["de-DE,de;q=0.9", "en"],
    ["", "pl"],
    [null, "pl"],
  ])("nagłówek %j daje %s", (header, lang) => {
    expect(languageOfHeader(header)).toBe(lang);
  });

  it.each<[string | null, LanguageChoice]>([
    ["ytdl.lang=en", "en"],
    ["session=abc; ytdl.lang=pl", "pl"],
    ["ytdl.lang=xx", "system"],
    ["other.ytdl.lang=en", "system"],
    [null, "system"],
  ])("ciasteczko %j daje %s", (cookie, choice) => {
    expect(choiceFromCookies(cookie)).toBe(choice);
  });

  it("wybór użytkownika wygrywa z językiem przeglądarki", () => {
    const headers = { "accept-language": "pl-PL", cookie: "ytdl.lang=en" };
    expect(requestLanguage(new Request("http://localhost/", { headers }))).toEqual({
      lang: "en",
      choice: "en",
    });
  });

  it("wstawia parametry", () => {
    expect(translate("en", "queue.active", { count: 2 })).toBe("2 active");
  });
});

// --- teksty wpisane poza słownikiem ------------------------------------------

const POLISH = /[ąćęłńóśźż]/i;
const TEXT_ATTRIBUTES = new Set(["aria-label", "title", "alt", "placeholder", "label", "hint"]);
/** Nazwy własne, podpis studia i kawałki adresów: takie same w obu językach. */
const NAMES = new Set([
  "Downloader",
  "YT",
  "NullPointer Studio",
  "Crafted with",
  "by",
  "Polski",
  "English",
  "MP3",
  "MP4",
  "https://www.youtube.com/watch?v=...",
  "watch · shorts · playlist",
]);

type Node = { type: string; [key: string]: unknown };

/** Teksty widoczne dla użytkownika, które omijają słownik. Logi serwera
 *  (`console.*`) i komentarze się nie liczą. */
function hardCodedTexts(file: string, code: string): string[] {
  const found: string[] = [];
  const add = (value: unknown) => {
    const text = String(value).replace(/\s+/g, " ").trim();
    if (/\p{L}{2}/u.test(text) && !NAMES.has(text)) found.push(text);
  };
  const visit = (value: unknown): void => {
    if (Array.isArray(value)) return value.forEach(visit);
    if (!value || typeof value !== "object" || !("type" in value)) return;
    const node = value as Node;
    if (node.type === "CallExpression") {
      const callee = node["callee"] as Node;
      const owner = (callee["object"] as Node | undefined)?.["name"];
      if (owner === "console") return;
      const first = (node["arguments"] as Node[])[0];
      if (owner === "toast" && first?.type === "Literal") add(first["value"]);
    }
    if (node.type === "JSXText") add(node["value"]);
    if (node.type === "JSXAttribute") {
      const name = (node["name"] as Node)["name"];
      const literal = node["value"] as Node | null;
      if (TEXT_ATTRIBUTES.has(String(name)) && literal?.type === "Literal") add(literal["value"]);
    }
    if (node.type === "Literal" && POLISH.test(String(node["value"]))) add(node["value"]);
    if (node.type === "TemplateElement") {
      const { raw } = node["value"] as unknown as { raw: string };
      if (POLISH.test(raw)) add(raw);
    }
    Object.values(node).forEach(visit);
  };
  const { program, errors } = parseSync(file, code);
  expect(errors, file).toEqual([]);
  visit(program);
  return found;
}

/** Zapis w historii sprzed słownika, tłumaczony przy wyświetlaniu. */
const STORED = new Set(["Nieobsługiwany link (playlista)"]);

describe("teksty poza słownikiem", () => {
  it("wykrywa tekst w JSX, atrybucie, powiadomieniu i zwykłym napisie", () => {
    const code = `
      console.error("Błąd zapisu");
      toast.error("Failed");
      const a = "Usuń";
      const b = \`Hasło \${a}\`;
      const c = <p title="Close me" className="flex">Hello there {a}</p>;
    `;
    expect(new Set(hardCodedTexts("x.tsx", code))).toEqual(
      new Set(["Failed", "Usuń", "Hasło", "Close me", "Hello there"]),
    );
  });

  const files = ["src", "worker/src"].flatMap((dir) =>
    readdirSync(join(ROOT, dir), { recursive: true, encoding: "utf8" })
      .filter(
        (f) =>
          /\.tsx?$/.test(f) && !/\.test\.tsx?$|messages\.ts$|routeTree|components\/ui\//.test(f),
      )
      .map((f) => join(dir, f)),
  );

  it.each(files)("%s", (file) => {
    const texts = hardCodedTexts(file, readFileSync(join(ROOT, file), "utf8"));
    expect(texts.filter((text) => !STORED.has(text))).toEqual([]);
  });
});
