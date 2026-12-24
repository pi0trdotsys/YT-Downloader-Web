// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { QueueList } from "@/components/downloader/QueueList";
import { TransferPanel } from "@/components/downloader/TransferPanel";
import { HttpDownloaderEngine } from "@/lib/downloader/engine";
import { LanguageContext } from "./useLanguage";

/** Historia zapisana w localStorage przed dodaniem angielskiego. */
const SAVED = [
  {
    id: "a",
    url: "https://www.youtube.com/watch?v=aaaaaaaaaaa",
    format: "mp4",
    quality: "1080p",
    status: "done",
    progress: 100,
    title: "Zachód słońca nad jeziorem",
    durationSec: 1200,
  },
  {
    id: "b",
    url: "https://www.youtube.com/watch?v=bbbbbbbbbbb",
    format: "mp3",
    quality: "320kbps",
    status: "error",
    progress: 0,
    error: "ERROR: Video unavailable",
    errorCode: "NOT_FOUND",
  },
  {
    id: "c",
    url: "https://www.youtube.com/playlist?list=cccccccccccc",
    format: "mp4",
    quality: "720p",
    status: "error",
    progress: 0,
    error: "Nieobsługiwany link (playlista)",
  },
];

describe("dane zapisane wcześniej", () => {
  it("historia wczytuje się i zapisuje bez zmian", () => {
    const engine = new HttpDownloaderEngine();
    engine.importDtos(SAVED);
    expect(JSON.parse(JSON.stringify(engine.exportDtos()))).toEqual(SAVED);
  });

  it("w angielskim tłumaczy się stan i błąd, a tytuł filmu zostaje", () => {
    const engine = new HttpDownloaderEngine();
    engine.importDtos(SAVED);
    const jobs = engine.snapshot();
    render(
      <LanguageContext value={{ lang: "en", choice: "en" }}>
        <QueueList jobs={jobs} />
        <TransferPanel job={jobs[1]} />
        <TransferPanel job={jobs[2]} />
      </LanguageContext>,
    );
    expect(screen.getByText("Zachód słońca nad jeziorem")).toBeInTheDocument();
    expect(screen.getByText(/mp4 · 1080p · 20:00 · Downloaded/)).toBeInTheDocument();
    expect(screen.getByText("No video found at this address")).toBeInTheDocument();
    expect(screen.getByText("Unsupported link (playlist)")).toBeInTheDocument();
  });

  it("po polsku błąd brzmi jak wcześniej", () => {
    const engine = new HttpDownloaderEngine();
    engine.importDtos(SAVED);
    render(<TransferPanel job={engine.snapshot()[1]} />);
    expect(screen.getByText("Nie znaleziono filmu pod tym adresem")).toBeInTheDocument();
  });
});
