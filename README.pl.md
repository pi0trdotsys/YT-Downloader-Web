<!--
  future-tech minimal  ·  dark / oklch / aurora
  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
-->

<!--╔════════════════════════════════════════╗-->
<!--║  ██╗  ██╗████████╗    ██████╗ ██╗   ██╗  ║-->
<!--║  ╚██╗██╔╝╚══██╔══╝    ██╔══██╗╚██╗ ██╔╝  ║-->
<!--║   ╚███╔╝    ██║       ██████╔╝ ╚████╔╝   ║-->
<!--║  ██╔██╗    ██║       ██╔══██╗  ╚██╔╝    ║-->
<!--║  ██╔╝ ██╗  ██║       ██████╔╝   ██║     ║-->
<!--║  ╚═╝  ╚═╝  ╚═╝       ╚═════╝    ╚═╝     ║-->
<!--║       viewer · downloader · self-host   ║-->
<!--╚════════════════════════════════════════╝-->

# YT Downloader Web

**Self-hosted YouTube video/audio downloader web app · Self-hostowana aplikacja webowa do pobierania wideo i audio z YouTube**

[🇬🇧 English](README.md) · 🇵🇱 Polski

[![License](https://img.shields.io/github/license/pi0trdotsys/YT-Downloader-Web)](LICENSE)
[![CI](https://github.com/pi0trdotsys/YT-Downloader-Web/actions/workflows/ci.yml/badge.svg)](https://github.com/pi0trdotsys/YT-Downloader-Web/actions/workflows/ci.yml)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)

> prywatna, samodzielnie hostowana usługa pobierania z YouTube -
> dark minimal UI, 3 osobne konta, backend na własnym Ubuntu

<div align="center">

`localhost · 127.0.0.1 · ~/Downloads`

</div>

## Zrzuty ekranu

<div align="center">

**panel pobierania**

<img src="docs/screenshots/app.png" alt="Główny panel - wklejony link, MP4 1080p, pobieranie na 64% z prędkością i czasem do końca, kolejka" width="640" />

<table>
<tr>
<td align="center"><b>logowanie - profile picker</b><br/><img src="docs/screenshots/login.png" alt="Ekran logowania - trzy profile użytkowników" width="390" /></td>
<td align="center"><b>panel admina - konta</b><br/><img src="docs/screenshots/admin.png" alt="Panel admina - lista kont z przyciskami edycji, hasła i usuwania" width="390" /></td>
</tr>
</table>

</div>

## Funkcje

Publiczne strony typu „yt-to-mp3” są zaśmiecone reklamami, nie dają
kontroli nad jakością/formatem i oddają Twoje linki cudzemu serwerowi.
**YT Downloader Web** to ten sam pomysł, ale w całości na Twojej
infrastrukturze: jeden mały stack Dockera na Ubuntu, za tunelem
Cloudflare, z realnym ekranem logowania zamiast okienka Basic Auth.

- **3 osobne konta** - ekran logowania w formie profile pickera (jak
  macOS/PS5); worker filtruje zadania per użytkownik na poziomie API, więc
  jedno konto nie widzi ani nie steruje pobraniami drugiego
- **MP3 / MP4** z wyborem jakości - `128–320 kbps` / `480p–2160p`
- **Live postęp** przez SSE (prędkość, ETA, %) z automatycznym fallbackiem
  do pollingu przy zerwanym połączeniu
- **Playlisty** traktowane jako batch wielu zadań, z konfigurowalnym
  limitem długości
- **yt-dlp + ffmpeg + deno** w osobnym, izolowanym workerze (Bun) - deno
  jest wymagany przez yt-dlp do deszyfrowania sygnatur YouTube (n-param);
  opcjonalne wsparcie `cookies.txt`, gdy YouTube blokuje pobieranie
- **Bez trwałego magazynu plików** - plik NIGDY nie trafia na dysk serwera:
  yt-dlp/ffmpeg strumieniują wynik prosto do odpowiedzi HTTP przeglądarki
  (jedyny "dotyk dysku" to FIFO w katalogu tymczasowym, sprzątane od razu po
  zakończeniu transferu); nieużyty bilet pobrania wygasa po `STREAM_TICKET_TTL_SEC`
- Zero zależności runtime poza Dockerem - wszystko wbudowane w obrazy,
  `git pull && docker compose up -d --build` i gotowe

Frontend jest prezentacyjny i bezstanowy - cały stan (kolejka, postęp,
sesja) płynie z warstwy logiki opisanej kontraktem w
[`docs/CLAUDE_CONTRACT.md`](docs/CLAUDE_CONTRACT.md); UI jedynie go
renderuje.

## Technologie

| warstwa  | stack                                         |
| -------- | --------------------------------------------- |
| frontend | TanStack Start · React · Tailwind · shadcn/ui |
| logika   | silnik SSE + polling fallback, zod DTO        |
| backend  | Nitro (`node-server`) · Bun                   |
| worker   | yt-dlp · ffmpeg · deno · Bun · Node Streams   |
| devops   | Docker · docker compose · cloudflared         |

## Jak zacząć

### Lokalnie

```bash
bun install
bun run dev          # http://localhost:8080
```

> `vite dev` proxy `/api/*` do workera, jeśli on jest uruchomiony
> (`WORKER_URL=http://127.0.0.1:8081` · `WORKER_TOKEN=dev`). Żeby
> przetestować logowanie lokalnie, dopisz też `SESSION_SECRET` oraz
> `AUTH_USER_1`/`AUTH_PASSWORD_SHA256_1` - szczegóły w
> [`docs/DEPLOY.md`](docs/DEPLOY.md#rozwój-lokalny-bez-dockera).

### Na Ubuntu Server

pełny przewodnik: [`docs/DEPLOY.md`](./docs/DEPLOY.md)

```bash
git clone https://github.com/pi0trdotsys/YT-Downloader-Web
cd YT-Downloader-Web
cp .env.example .env        # AUTH_USER_1..3 · AUTH_PASSWORD_SHA256_1..3 · SESSION_SECRET · WORKER_TOKEN · TUNNEL_TOKEN
docker compose up -d --build
```

aplikacja pod `127.0.0.1:3000` (za ekranem logowania). Pliki trafiają do
`./downloads/` tylko na czas przetwarzania - patrz sekcja niżej.

## Architektura

```
   ┌──────────────────────────────────────────┐
   │                      domena               │
   │              https://yt.twojadomena.pl     │
   └──────────────┬──────────────────┬───────┘
                  ▼                  ▼
            cloudflared        tunel Cloudflare
                  │                  (Zero Trust)
   ┌──────────────┴──────────────────┴─────────┐
   │  app  (port 3000, 127.0.0.1)              │
   │  ├── logowanie (profile picker, 3 konta)   │
   │  ├── gateway /api/public/*                 │
   │  └── proxy ──────────────────────►   worker │
   │        yt-dlp · ffmpeg · deno (port 8081) │
   └──────────────────────────────────────────┘
       wolumen ./downloads → pobrane pliki
```

| warstwa     | opis                                                          |
| ----------- | ------------------------------------------------------------- |
| **app**     | TanStack Start · SSR · `node-server` · logowanie (sesja)      |
| **gateway** | `/api/public/*` → reverse proxy do workera, izolacja per-user |
| **worker**  | yt-dlp + ffmpeg + deno · Bun · SSE + limity                   |
| **tunel**   | Cloudflare Tunnel → Twoja poddomena                           |

## Interfejs

- pole - wklej adres YouTube (`watch` · `shorts` · `playlist`)
- format - `mp3` / `mp4`, jakość 480p → 2160p / 128k → 320k
- pasek transferu - pobieranie · konwersja · gotowe
- kolejka - historia w `localStorage` (osobna per konto); pobieraj plik lub ponów
- kafelek profilu - inicjały domyślnie, albo emoji z `AUTH_AVATAR_n` +
  kolor z `AUTH_ACCENT_n` (`primary` / `navy`)

## Bezpieczeństwo

- **logowanie** - ekran typu profile picker, 3 osobne konta (`AUTH_USER_1..3`),
  sesja w podpisanym (HMAC) ciasteczku `HttpOnly` ważnym 30 dni
- **izolacja per-user** - worker zna właściciela każdego zadania (nagłówek
  `X-User-Id` z gatewaya); jedno konto nie widzi, nie anuluje ani nie
  pobiera plików drugiego
- **pliki nigdy nie trafiają na dysk serwera** - yt-dlp/ffmpeg strumieniują
  wynik prosto do przeglądarki; nieużyty bilet pobrania wygasa po
  `STREAM_TICKET_TTL_SEC` (domyślnie 120 s)
- **WORKER_TOKEN** - app → worker, port workera nie publikowany
- **token biletu** - HMAC (SHA-256), jednorazowy; chroni SSE i pobieranie
- **limity** - równoległe zadania, długość playlisty, długość filmu,
  rate-limit prób logowania
- **COOKIES_FILE** (opcjonalnie) - plik cookies.txt dla yt-dlp, gdy YouTube
  blokuje pobieranie bez zalogowanej sesji przeglądarki
- opcjonalnie: **Cloudflare Access** przed domeną

## Status projektu

Aktywny (Active)

## Licencja

MIT - zobacz [LICENSE](LICENSE).

<div align="center">

built with ☾ · by <a href="https://github.com/pi0trdotsys">piotr</a>

<!-- aurora: primary oklch(0.628 0.258 29.2) -->
</div>
