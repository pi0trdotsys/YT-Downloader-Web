// @vitest-environment jsdom
import { act, fireEvent } from "@testing-library/react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { SplashScreen } from "./SplashScreen";

/** Wstawia HTML z serwera i uruchamia wbudowany skrypt, tak jak przeglądarka przy wczytaniu strony. */
function loadPage({ reducedMotion = false } = {}): HTMLElement {
  vi.stubGlobal("matchMedia", () => ({ matches: reducedMotion }));
  document.body.innerHTML = `<div id="root">${renderToString(<SplashScreen />)}</div>`;
  const splash = document.getElementById("splash") as HTMLElement;
  expect(splash.hidden).toBe(true); // bez skryptu ekran nigdy się nie pokaże
  new Function(document.querySelector("script")?.textContent ?? "")();
  return splash;
}

const animationEnd = () => new Event("animationend", { bubbles: true });

describe("SplashScreen", () => {
  beforeEach(() => sessionStorage.clear());
  afterEach(() => vi.unstubAllGlobals());

  it("pokazuje się raz na sesję karty", () => {
    expect(loadPage().hidden).toBe(false);
    expect(loadPage().hidden).toBe(true);
  });

  it("znika po własnej animacji, a nie po animacji jednej z warstw", () => {
    const splash = loadPage();
    splash.querySelector(".splash-tile")?.dispatchEvent(animationEnd());
    expect(splash.hidden).toBe(false);
    splash.dispatchEvent(animationEnd());
    expect(splash.hidden).toBe(true);
  });

  it("zamyka się po kliknięciu", () => {
    const splash = loadPage();
    fireEvent.click(splash);
    expect(splash.hidden).toBe(true);
  });

  it("zamyka się po naciśnięciu klawisza", () => {
    const splash = loadPage();
    fireEvent.keyDown(document.body, { key: "a" });
    expect(splash.hidden).toBe(true);
  });

  it("nie pokazuje się przy ograniczonym ruchu", () => {
    expect(loadPage({ reducedMotion: true }).hidden).toBe(true);
  });

  it("działa, gdy przeglądarka blokuje sessionStorage", () => {
    vi.stubGlobal("sessionStorage", {
      getItem: () => {
        throw new DOMException("zablokowane", "SecurityError");
      },
    });
    expect(loadPage().hidden).toBe(false);
  });

  it("nie psuje hydracji i nie znika przez nią przed czasem", async () => {
    const errors = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const splash = loadPage();
    const root = await act(async () =>
      hydrateRoot(document.getElementById("root") as HTMLElement, <SplashScreen />),
    );
    expect(document.getElementById("splash")).toBe(splash);
    expect(splash.hidden).toBe(false);
    expect(errors).not.toHaveBeenCalled();
    await act(async () => root.unmount());
  });
});
