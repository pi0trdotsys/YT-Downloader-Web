<div align="center">

<img src="public/icon-192.png" width="96" alt="">

# YT Downloader Web

**Własny downloader z YouTube w przeglądarce: MP3 lub MP4, osobne konta, bez reklam i bez plików zostających na serwerze.**

[🇬🇧 English](README.md) · 🇵🇱 Polski

[![CI](https://github.com/pi0trdotsys/YT-Downloader-Web/actions/workflows/ci.yml/badge.svg)](https://github.com/pi0trdotsys/YT-Downloader-Web/actions/workflows/ci.yml)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
[![License](https://img.shields.io/github/license/pi0trdotsys/YT-Downloader-Web)](LICENSE)

[Przewodnik wdrożenia](docs/DEPLOY.md) · [Zgłoś problem](https://github.com/pi0trdotsys/YT-Downloader-Web/issues)

</div>

Publiczne strony typu „yt-to-mp3” są zaśmiecone reklamami, dają mało kontroli nad jakością i oddają Twoje linki cudzemu serwerowi. YT Downloader Web robi to samo, ale w całości na Twoim sprzęcie: jeden mały zestaw kontenerów Dockera na Ubuntu, za tunelem Cloudflare, z prawdziwym ekranem logowania. Wklejasz link, wybierasz format i jakość, a plik trafia prosto do przeglądarki.

## Zrzuty ekranu

| Panel pobierania | Logowanie i panel admina |
|:---:|:---:|
| <img src="docs/screenshots/pl/app.png" width="400" alt="Panel pobierania: wklejony link, MP4 w 1080p, transfer na 64% z prędkością i pozostałym czasem oraz kolejka trzech filmów"> | <img src="docs/screenshots/pl/login.png" width="400" alt="Ekran logowania z trzema profilami do wyboru"><br><br><img src="docs/screenshots/pl/admin.png" width="400" alt="Panel admina: lista kont z przyciskami edycji, zmiany hasła i usuwania"> |

## Funkcje

- **MP3 lub MP4:** 128, 192 lub 320 kbps dla dźwięku oraz 480p, 720p, 1080p, 1440p lub 2160p dla wideo.
- **Postęp na żywo:** procent, prędkość i pozostały czas. Gdy połączenie się zerwie, strona sama łączy się ponownie.
- **Osobne konta:** ekran logowania to wybór profilu, jak na macOS czy PS5. Jedno konto nie widzi, nie anuluje i nie pobierze plików drugiego.
- **Panel admina:** konta dodajesz i usuwasz w przeglądarce, tam też zmieniasz nazwy, role, hasła i avatary, bez logowania przez SSH.
- **Playlisty:** link do playlisty zamienia się w serię pobrań, do limitu, który ustawisz.
- **Nic nie zostaje na serwerze:** yt-dlp i ffmpeg wysyłają wynik strumieniem prosto do przeglądarki, więc nie ma czego sprzątać.
- **Kolejka z historią:** przeglądarka pamięta wcześniejsze pobrania, osobno dla każdego konta, a nieudane można ponowić.
- **Sposób na blokady:** jeśli YouTube nie chce wydać filmu bez logowania, możesz dać workerowi plik `cookies.txt`.
- **Po polsku i po angielsku:** aplikacja wybiera język przeglądarki, a przełączysz go w rogu każdej strony.
- **Wystarczy Docker:** yt-dlp, ffmpeg i deno są częścią obrazów, a yt-dlp aktualizuje się sam przy każdym starcie workera.

## Jak zacząć

### Instalacja

Potrzebujesz serwera z Dockerem (przewodnik zakłada Ubuntu) i domeny w Cloudflare. Całość krok po kroku opisuje [`docs/DEPLOY.md`](docs/DEPLOY.md).

```bash
git clone https://github.com/pi0trdotsys/YT-Downloader-Web.git
cd YT-Downloader-Web
cp .env.example .env        # uzupełnij konta, sekrety i token tunelu
docker compose up -d --build
```

Aplikacja działa pod adresem `127.0.0.1:3000`, za ekranem logowania. Port nie jest widoczny w sieci: pod Twoją domeną udostępnia ją tunel Cloudflare.

### Aktualizacja

```bash
git pull
docker compose up -d --build
docker compose restart cloudflared
```

Ostatnie polecenie jest ważne: bez niego tunel czasem dalej szuka starego kontenera aplikacji.

### Uruchomienie lokalne

```bash
bun install
bun run dev          # http://localhost:8080
```

Żeby naprawdę pobierać, uruchom też workera. Poza Dockerem potrzebuje on na komputerze programów `yt-dlp`, `ffmpeg` i `deno`:

```bash
cd worker && bun install
WORKER_TOKEN=dev bun run src/index.ts      # http://localhost:8081
```

Serwer deweloperski przekazuje `/api/*` do workera, gdy ustawisz `WORKER_URL=http://127.0.0.1:8081` i `WORKER_TOKEN=dev`. Do sprawdzenia logowania ustaw też `SESSION_SECRET`, `AUTH_USER_1` i `AUTH_PASSWORD_SHA256_1`. Szczegóły są w [`docs/DEPLOY.md`](docs/DEPLOY.md#rozwój-lokalny-bez-dockera).

## Obsługa

1. Wybierz swój profil i wpisz hasło.
2. Wklej link z YouTube: film, Short albo playlistę (`watch`, `shorts`, `playlist`, `youtu.be`).
3. Wybierz MP3 lub MP4 oraz jakość i rozpocznij pobieranie.
4. Przeglądarka zapisze plik jak każde inne pobranie. Kolejka poniżej pokazuje, co jest gotowe, i pozwala ponowić nieudaną pozycję.

Kafelek profilu pokazuje inicjały albo emoji, jeśli je ustawisz, na czerwonym (`primary`) lub niebieskim (`navy`) tle.

## Konfiguracja

Wszystkie ustawienia są w pliku `.env`. Plik przykładowy objaśnia każde z nich.

| Zmienna | Co ustawia |
|---|---|
| `AUTH_USER_1..3`, `AUTH_PASSWORD_SHA256_1..3` | loginy i skróty haseł trzech początkowych kont |
| `AUTH_NAME_1..3`, `AUTH_AVATAR_1..3`, `AUTH_ACCENT_1..3` | wyświetlana nazwa, emoji i kolor kafelka profilu |
| `ADMIN_USER` | które konto zostaje adminem (domyślnie pierwsze) |
| `SESSION_SECRET`, `WORKER_TOKEN` | długie losowe sekrety, na przykład z `openssl rand -hex 32` |
| `TUNNEL_TOKEN` | token Twojego tunelu Cloudflare |
| `MAX_CONCURRENT_STREAMS` | liczba pobrań naraz (2) |
| `MAX_PLAYLIST_ITEMS` | ile filmów wziąć z jednej playlisty (25) |
| `MAX_DURATION_SEC` | najdłuższy film w sekundach (21600, czyli 6 godzin) |
| `STREAM_TICKET_TTL_SEC` | po ilu sekundach wygasa nieużyty bilet pobrania (120) |
| `COOKIES_FILE` | opcjonalny `cookies.txt` dla yt-dlp; odkomentuj też jego wolumen w `docker-compose.yml` |

Zmienne `AUTH_*` działają tylko przy pierwszym starcie. Potem konta są w pliku `./data/users.json`, a zmieniasz je w panelu admina.

## Architektura

```
 przeglądarka  https://yt.twojadomena.pl
    │
    ▼
 cloudflared   Cloudflare Tunnel (Zero Trust)
    │
    ▼
 app           127.0.0.1:3000   strony, logowanie, gateway /api/public/*
    │                           wolumen ./data → konta
    ▼
 worker        8081, wewnętrzny yt-dlp · ffmpeg · deno
                                odsyła plik strumieniem, nic nie zapisuje
```

| Część | Co robi |
|---|---|
| **app** | TanStack Start z renderowaniem po stronie serwera, logowanie i sesje |
| **gateway** | przekazuje `/api/public/*` do workera i mówi mu, kto pyta |
| **worker** | uruchamia yt-dlp, ffmpeg i deno, wysyła postęp na żywo (SSE) i pilnuje limitów |
| **cloudflared** | łączy aplikację z Twoją subdomeną |

deno jest potrzebne, bo yt-dlp używa środowiska JavaScript do odczytania sygnatur YouTube. Jedyne, co worker tworzy na dysku, to nazwany potok (FIFO) dla plików MP4, usuwany zaraz po transferze.

## Bezpieczeństwo

- **Logowanie:** sesja to podpisane (HMAC) ciasteczko `HttpOnly`, ważne 30 dni. Konto przyjmuje najwyżej pięć błędnych haseł w ciągu pięciu minut.
- **Hasła:** zapisane jako skróty PBKDF2. Skróty SHA-256 z pliku `.env` są zamieniane przy pierwszym udanym logowaniu.
- **Izolacja:** worker zna właściciela każdego pobrania (nagłówek `X-User-Id` z gatewaya) i odrzuca żądania innych kont.
- **Worker:** przyjmuje tylko żądania z `WORKER_TOKEN`, a jego port nie jest publikowany.
- **Bilety pobrania:** podpisane HMAC (SHA-256) i ważne na jedno pobranie.
- **Limity:** równoległe pobrania, długość playlisty i długość filmu.
- **Dodatkowa ochrona:** przed domeną możesz postawić Cloudflare Access.

## Prywatność

- Linki i konta zostają na Twoim serwerze. Serwer łączy się z YouTube, żeby pobierać filmy, i z Cloudflare, żeby działał tunel.
- Historia pobrań jest w Twojej przeglądarce (`localStorage`), a nie na serwerze. Wybrany język zapisuje się w ciasteczku.
- Strony pobierają czcionki z Google Fonts.
- Plik `cookies.txt` zawiera Twoją sesję YouTube, więc traktuj go jak hasło.

## Technologie

- **Frontend:** TanStack Start, React, Tailwind CSS, shadcn/ui
- **Serwer:** Nitro (`node-server`) na Bunie, z zod do sprawdzania danych
- **Worker:** Bun, yt-dlp, ffmpeg, deno
- **Wdrożenie:** Docker Compose, cloudflared

## Dla deweloperów

```bash
bun run lint
bun run test         # aplikacja (Vitest) i worker (bun test)
bun run build
```

GitHub Actions uruchamia te trzy polecenia w każdym pull requeście. Interfejs tylko wyświetla stan: kolejka, postęp i sesja pochodzą z warstwy logiki w `src/lib`, opisanej w [kontrakcie implementacyjnym](docs/CLAUDE_CONTRACT.md). Wszystkie teksty są w `src/lib/i18n/messages.ts` i `worker/src/messages.ts`, a test sprawdza, czy oba języki są kompletne.

## Status projektu

Aktywny.

## Licencja

MIT, zobacz [LICENSE](LICENSE).

<div align="center">

`localhost · 127.0.0.1 · ~/Downloads`

built with ☾ · by <a href="https://github.com/pi0trdotsys">piotr</a>

</div>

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
