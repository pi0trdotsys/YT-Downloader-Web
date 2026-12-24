<div align="center">

<img src="public/icon-192.png" width="96" alt="">

# YT Downloader Web

**Your own YouTube downloader in the browser: MP3 or MP4, separate accounts, no ads and no files left on the server.**

🇬🇧 English · [🇵🇱 Polski](README.pl.md)

[![CI](https://github.com/pi0trdotsys/YT-Downloader-Web/actions/workflows/ci.yml/badge.svg)](https://github.com/pi0trdotsys/YT-Downloader-Web/actions/workflows/ci.yml)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
[![License](https://img.shields.io/github/license/pi0trdotsys/YT-Downloader-Web)](LICENSE)

[Deployment guide (in Polish)](docs/DEPLOY.md) · [Report a problem](https://github.com/pi0trdotsys/YT-Downloader-Web/issues)

</div>

Public "yt-to-mp3" sites are littered with ads, give you little control over the quality and hand your links to someone else's server. YT Downloader Web does the same job entirely on your own machine: one small Docker stack on Ubuntu, behind a Cloudflare tunnel, with a real login screen. You paste a link, choose the format and quality, and the file goes straight to your browser.

## Screenshots

| Download panel | Login and admin panel |
|:---:|:---:|
| <img src="docs/screenshots/en/app.png" width="400" alt="Download panel: pasted link, MP4 in 1080p, transfer at 64% with speed and time left, and a queue of three videos"> | <img src="docs/screenshots/en/login.png" width="400" alt="Login screen with three profiles to choose from"><br><br><img src="docs/screenshots/en/admin.png" width="400" alt="Admin panel: list of accounts with buttons for editing, changing the password and deleting"> |

## Features

- **MP3 or MP4:** 128, 192 or 320 kbps for sound, and 480p, 720p, 1080p, 1440p or 2160p for video.
- **Live progress:** percentage, speed and time left. If the connection drops, the page reconnects by itself.
- **Separate accounts:** the login screen is a profile picker, like on macOS or a PS5. One account cannot see, cancel or download another's files.
- **Admin panel:** add and remove accounts, and change names, roles, passwords and avatars in the browser instead of over SSH.
- **Playlists:** a playlist link becomes a series of downloads, up to a limit you set.
- **Nothing stored on the server:** yt-dlp and ffmpeg stream the result straight to the browser, so there is nothing to clean up.
- **Queue with history:** the browser remembers past downloads, separately for each account, and a failed one can be repeated.
- **A way around blocks:** if YouTube refuses to serve a video without a login, you can give the worker a `cookies.txt` file.
- **English and Polish:** the app follows the language of your browser, and you can switch it in the corner of every page.
- **Only Docker needed:** yt-dlp, ffmpeg and deno are part of the images, and yt-dlp updates itself every time the worker starts.

## Getting started

### Install

You need a server with Docker (the guide uses Ubuntu) and a domain in Cloudflare. The full walkthrough is in [`docs/DEPLOY.md`](docs/DEPLOY.md) (in Polish).

```bash
git clone https://github.com/pi0trdotsys/YT-Downloader-Web.git
cd YT-Downloader-Web
cp .env.example .env        # fill in the accounts, secrets and tunnel token
docker compose up -d --build
```

The app listens on `127.0.0.1:3000`, behind the login screen. The port is not open to the network: the Cloudflare tunnel makes the app available under your domain.

### Update

```bash
git pull
docker compose up -d --build
docker compose restart cloudflared
```

The last command matters: without it the tunnel sometimes keeps looking for the old app container.

### Run it locally

```bash
bun install
bun run dev          # http://localhost:8080
```

For real downloads also start the worker. Outside Docker it needs `yt-dlp`, `ffmpeg` and `deno` on your computer:

```bash
cd worker && bun install
WORKER_TOKEN=dev bun run src/index.ts      # http://localhost:8081
```

The dev server passes `/api/*` on to the worker when `WORKER_URL=http://127.0.0.1:8081` and `WORKER_TOKEN=dev` are set. To test the login, also set `SESSION_SECRET`, `AUTH_USER_1` and `AUTH_PASSWORD_SHA256_1`. Details are in [`docs/DEPLOY.md`](docs/DEPLOY.md#rozwój-lokalny-bez-dockera).

## Usage

1. Choose your profile and enter the password.
2. Paste a YouTube link: a video, a Short or a playlist (`watch`, `shorts`, `playlist`, `youtu.be`).
3. Choose MP3 or MP4 and the quality, and start the download.
4. The file is saved by the browser like any other download. The queue below shows what is done and lets you repeat a failed item.

A profile tile shows initials, or an emoji if you set one, on a red (`primary`) or blue (`navy`) background.

## Configuration

All settings are in `.env`. The example file explains each of them (in Polish).

| Variable | What it sets |
|---|---|
| `AUTH_USER_1..3`, `AUTH_PASSWORD_SHA256_1..3` | logins and password hashes of the three starting accounts |
| `AUTH_NAME_1..3`, `AUTH_AVATAR_1..3`, `AUTH_ACCENT_1..3` | displayed name, emoji and colour of the profile tile |
| `ADMIN_USER` | which account becomes the admin (the first one by default) |
| `SESSION_SECRET`, `WORKER_TOKEN` | long random secrets, for example from `openssl rand -hex 32` |
| `TUNNEL_TOKEN` | token of your Cloudflare tunnel |
| `MAX_CONCURRENT_STREAMS` | downloads running at the same time (2) |
| `MAX_PLAYLIST_ITEMS` | videos taken from one playlist (25) |
| `MAX_DURATION_SEC` | longest video in seconds (21600, or 6 hours) |
| `STREAM_TICKET_TTL_SEC` | seconds after which an unused download ticket expires (120) |
| `COOKIES_FILE` | optional `cookies.txt` for yt-dlp; also uncomment its volume in `docker-compose.yml` |

The `AUTH_*` variables are used only on the first start. After that the accounts live in `./data/users.json` and you change them in the admin panel.

## Architecture

```
 browser      https://yt.yourdomain.com
    │
    ▼
 cloudflared  Cloudflare Tunnel (Zero Trust)
    │
    ▼
 app          127.0.0.1:3000   pages, login, gateway /api/public/*
    │                          volume ./data → accounts
    ▼
 worker       8081, internal   yt-dlp · ffmpeg · deno
                               streams the file back, stores nothing
```

| Part | What it does |
|---|---|
| **app** | TanStack Start with server-side rendering, login and sessions |
| **gateway** | passes `/api/public/*` to the worker and tells it who is asking |
| **worker** | runs yt-dlp, ffmpeg and deno, sends live progress (SSE) and enforces the limits |
| **cloudflared** | connects the app to your subdomain |

deno is there because yt-dlp needs a JavaScript runtime to decode YouTube signatures. The only thing the worker creates on disk is a named pipe (FIFO) for MP4 files, which is removed right after the transfer.

## Security

- **Login:** the session is a signed (HMAC) `HttpOnly` cookie, valid for 30 days. An account accepts at most five wrong passwords in five minutes.
- **Passwords:** stored as PBKDF2 hashes. The SHA-256 hashes from `.env` are replaced on the first successful login.
- **Isolation:** the worker knows the owner of every download (the `X-User-Id` header from the gateway) and refuses requests from other accounts.
- **Worker:** accepts only requests with `WORKER_TOKEN`, and its port is not published.
- **Download tickets:** signed with HMAC (SHA-256) and valid for a single download.
- **Limits:** parallel downloads, playlist length and video length.
- **Extra protection:** you can put Cloudflare Access in front of the domain.

## Privacy

- Your links and accounts stay on your server. The server connects to YouTube to download videos and to Cloudflare for the tunnel.
- The download history is kept in your browser (`localStorage`), not on the server. The language you pick is saved in a cookie.
- The pages load their fonts from Google Fonts.
- `cookies.txt` contains your YouTube session, so treat it like a password.

## Tech stack

- **Frontend:** TanStack Start, React, Tailwind CSS, shadcn/ui
- **Server:** Nitro (`node-server`) on Bun, with zod for checking data
- **Worker:** Bun, yt-dlp, ffmpeg, deno
- **Deployment:** Docker Compose, cloudflared

## Development

```bash
bun run lint
bun run test         # app (Vitest) and worker (bun test)
bun run build
```

GitHub Actions runs all three on every pull request. The interface only displays state: the queue, progress and session come from the logic layer in `src/lib`, described in the [implementation contract](docs/CLAUDE_CONTRACT.md) (in Polish). All texts are in `src/lib/i18n/messages.ts` and `worker/src/messages.ts`; a test checks that both languages are complete.

## Project status

Active.

## License

MIT, see [LICENSE](LICENSE).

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
