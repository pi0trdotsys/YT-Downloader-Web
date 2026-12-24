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

🇬🇧 English · [🇵🇱 Polski](README.pl.md)

[![License](https://img.shields.io/github/license/pi0trdotsys/YT-Downloader-Web)](LICENSE)
[![CI](https://github.com/pi0trdotsys/YT-Downloader-Web/actions/workflows/ci.yml/badge.svg)](https://github.com/pi0trdotsys/YT-Downloader-Web/actions/workflows/ci.yml)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)

> A private, self-hosted YouTube download service -
> dark minimal UI, 3 separate accounts, backend on your own Ubuntu

<div align="center">

`localhost · 127.0.0.1 · ~/Downloads`

</div>

## Screenshots

<div align="center">

**download panel**

<img src="docs/screenshots/app.png" alt="Main panel - pasted link, MP4 1080p, transfer at 64% with speed and ETA, queue" width="640" />

<table>
<tr>
<td align="center"><b>login - profile picker</b><br/><img src="docs/screenshots/login.png" alt="Login screen - three user profiles" width="390" /></td>
<td align="center"><b>admin panel - accounts</b><br/><img src="docs/screenshots/admin.png" alt="Admin panel - list of accounts with edit, password and delete buttons" width="390" /></td>
</tr>
</table>

</div>

## Features

Public "yt-to-mp3" sites are littered with ads, give you no control over quality/format and hand your links to someone else's server. **YT Downloader Web** is the same idea, entirely on your own infrastructure: one small Docker stack on Ubuntu, behind a Cloudflare tunnel, with a real login screen instead of a Basic Auth popup.

- **3 separate accounts** - the login screen is a profile picker (like macOS/PS5); the worker filters jobs per user at the API level, so one account can neither see nor control another's downloads
- **MP3 / MP4** with quality selection - `128–320 kbps` / `480p–2160p`
- **Live progress** over SSE (speed, ETA, %) with an automatic fallback to polling when the connection drops
- **Playlists** treated as a batch of many jobs, with a configurable length limit
- **yt-dlp + ffmpeg + deno** in a separate, isolated worker (Bun) - deno is required by yt-dlp to decrypt YouTube signatures (n-param); optional `cookies.txt` support when YouTube blocks downloads
- **No persistent file storage** - the file NEVER lands on the server disk: yt-dlp/ffmpeg stream the result straight into the browser's HTTP response (the only "disk touch" is a FIFO in the temp directory, cleaned up right after the transfer ends); an unused download ticket expires after `STREAM_TICKET_TTL_SEC`
- Zero runtime dependencies beyond Docker - everything is baked into the images, `git pull && docker compose up -d --build` and you're done

The frontend is presentational and stateless - all state (queue, progress, session) flows from the logic layer described by the contract in [`docs/CLAUDE_CONTRACT.md`](docs/CLAUDE_CONTRACT.md); the UI only renders it.

## Tech stack

| layer    | stack                                         |
| -------- | --------------------------------------------- |
| frontend | TanStack Start · React · Tailwind · shadcn/ui |
| logic    | SSE engine + polling fallback, zod DTOs       |
| backend  | Nitro (`node-server`) · Bun                   |
| worker   | yt-dlp · ffmpeg · deno · Bun · Node Streams   |
| devops   | Docker · docker compose · cloudflared         |

## Getting started

### Locally

```bash
bun install
bun run dev          # http://localhost:8080
```

> `vite dev` proxies `/api/*` to the worker if it is running
> (`WORKER_URL=http://127.0.0.1:8081` · `WORKER_TOKEN=dev`). To test the login locally, also add `SESSION_SECRET` and
> `AUTH_USER_1`/`AUTH_PASSWORD_SHA256_1` - details in
> [`docs/DEPLOY.md`](docs/DEPLOY.md#rozwój-lokalny-bez-dockera) (in Polish).

### On Ubuntu Server

Full guide: [`docs/DEPLOY.md`](./docs/DEPLOY.md) (in Polish)

```bash
git clone https://github.com/pi0trdotsys/YT-Downloader-Web
cd YT-Downloader-Web
cp .env.example .env        # AUTH_USER_1..3 · AUTH_PASSWORD_SHA256_1..3 · SESSION_SECRET · WORKER_TOKEN · TUNNEL_TOKEN
docker compose up -d --build
```

The app is available at `127.0.0.1:3000` (behind the login screen). Files land in `./downloads/` only for the duration of processing - see the section below.

## Architecture

```
   ┌──────────────────────────────────────────┐
   │                      domain               │
   │              https://yt.yourdomain.com     │
   └──────────────┬──────────────────┬───────┘
                  ▼                  ▼
            cloudflared        Cloudflare tunnel
                  │                  (Zero Trust)
   ┌──────────────┴──────────────────┴─────────┐
   │  app  (port 3000, 127.0.0.1)              │
   │  ├── login (profile picker, 3 accounts)    │
   │  ├── gateway /api/public/*                 │
   │  └── proxy ──────────────────────►   worker │
   │        yt-dlp · ffmpeg · deno (port 8081) │
   └──────────────────────────────────────────┘
       volume ./downloads → downloaded files
```

| layer       | description                                                       |
| ----------- | ----------------------------------------------------------------- |
| **app**     | TanStack Start · SSR · `node-server` · login (session)            |
| **gateway** | `/api/public/*` → reverse proxy to the worker, per-user isolation |
| **worker**  | yt-dlp + ffmpeg + deno · Bun · SSE + limits                       |
| **tunnel**  | Cloudflare Tunnel → your subdomain                                |

## Interface

- field - paste a YouTube URL (`watch` · `shorts` · `playlist`)
- format - `mp3` / `mp4`, quality 480p → 2160p / 128k → 320k
- transfer bar - downloading · converting · done
- queue - history in `localStorage` (separate per account); download the file or retry
- profile tile - initials by default, or an emoji from `AUTH_AVATAR_n` + a colour from `AUTH_ACCENT_n` (`primary` / `navy`)

## Security

- **login** - profile-picker screen, 3 separate accounts (`AUTH_USER_1..3`), session in a signed (HMAC) `HttpOnly` cookie valid for 30 days
- **per-user isolation** - the worker knows the owner of every job (`X-User-Id` header from the gateway); one account cannot see, cancel or download another's files
- **files never land on the server disk** - yt-dlp/ffmpeg stream the result straight to the browser; an unused download ticket expires after `STREAM_TICKET_TTL_SEC` (120 s by default)
- **WORKER_TOKEN** - app → worker, the worker port is not published
- **ticket token** - HMAC (SHA-256), single-use; protects SSE and downloads
- **limits** - parallel jobs, playlist length, video length, login-attempt rate limit
- **COOKIES_FILE** (optional) - a cookies.txt file for yt-dlp when YouTube blocks downloads without a logged-in browser session
- optional: **Cloudflare Access** in front of the domain

## Project status

Active

## License

MIT - see [LICENSE](LICENSE).

<div align="center">

built with ☾ · by <a href="https://github.com/pi0trdotsys">piotr</a>

<!-- aurora: primary oklch(0.628 0.258 29.2) -->
</div>
