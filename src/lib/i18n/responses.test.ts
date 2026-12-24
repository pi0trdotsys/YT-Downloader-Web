import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { renderErrorPage } from "../error-page";

/** Odpowiedzi serwera w języku żądania. */
describe("komunikaty serwera", () => {
  let dir: string;
  let cookie: string;

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), "ytdl-i18n-"));
    vi.resetModules();
    vi.stubEnv("USERS_FILE", join(dir, "users.json"));
    vi.stubEnv("SESSION_SECRET", "sekret-tylko-do-testow-0123456789");
    vi.stubEnv("ADMIN_USER", "alice");
    const { createAccount } = await import("../auth/users.store.server");
    const { createSessionCookieHeader } = await import("../auth/session.server");
    await createAccount({ id: "alice", name: "Alice", password: "haslo-testowe", role: "admin" });
    cookie = createSessionCookieHeader("alice").split(";")[0] ?? "";
  });

  afterEach(async () => {
    vi.unstubAllEnvs();
    await rm(dir, { recursive: true, force: true });
  });

  async function call(path: string, method: string, body: unknown, lang?: string) {
    const { handleAuthApi } = await import("../auth/gateway.server");
    const { handleAdminApi } = await import("../auth/admin.gateway.server");
    const headers = new Headers({ cookie, "content-type": "application/json" });
    if (lang) headers.set("accept-language", lang);
    const init: RequestInit = { method, headers };
    if (body !== undefined) init.body = JSON.stringify(body);
    const request = new Request(`http://localhost${path}`, init);
    const response = (await handleAuthApi(request)) ?? (await handleAdminApi(request));
    return ((await response?.json()) as { error?: string }).error;
  }

  const wrongPassword = { userId: "alice", password: "zle" };
  const duplicate = { id: "alice", name: "Alice", password: "haslo-testowe" };

  it("logowanie", async () => {
    expect(await call("/api/auth/login", "POST", wrongPassword, "en-US")).toBe(
      "Wrong login or password",
    );
    expect(await call("/api/auth/login", "POST", wrongPassword, "pl-PL")).toBe(
      "Nieprawidłowy login lub hasło",
    );
    expect(await call("/api/auth/login", "POST", wrongPassword)).toBe(
      "Nieprawidłowy login lub hasło",
    );
  });

  it("błąd z magazynu kont", async () => {
    expect(await call("/api/admin/users", "POST", duplicate, "en")).toBe(
      "An account with this login already exists",
    );
    expect(await call("/api/admin/users", "POST", duplicate, "pl")).toBe(
      "Konto o tym loginie już istnieje",
    );
    expect(await call("/api/admin/users/alice", "DELETE", undefined, "en")).toBe(
      "You cannot delete the account you are signed in to",
    );
  });

  it("walidacja pól", async () => {
    const badLogin = { ...duplicate, id: "Ala ma kota" };
    expect(await call("/api/admin/users", "POST", badLogin, "en")).toBe(
      "Allowed: letters a-z, digits, hyphen, underscore",
    );
    expect(await call("/api/admin/users", "POST", badLogin, "pl")).toBe(
      "Dozwolone: litery a-z, cyfry, myślnik, podkreślenie",
    );
    const short = { password: "abc" };
    const path = "/api/admin/users/alice/password";
    expect(await call(path, "PUT", short, "en")).toMatch(/^Too small/);
    expect(await call(path, "PUT", short, "pl")).toMatch(/^Za mała/);
  });

  it("strona błędu", () => {
    const page = (lang: string) =>
      renderErrorPage(new Request("http://localhost/", { headers: { "accept-language": lang } }));
    expect(page("en")).toContain('<html lang="en">');
    expect(page("en")).toContain("This page didn't load");
    expect(page("pl")).toContain('<html lang="pl">');
    expect(page("pl")).toContain("Strona się nie wczytała");
  });
});
