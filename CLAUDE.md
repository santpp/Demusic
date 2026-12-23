# Demusic: project context

Read this before working on the project. The look and behaviour of the interface are in [DESIGN.md](DESIGN.md).

**Status:** planning. No application code exists yet. Anything marked _proposed_ can still change.

## What it is

A private music player for one person. It streams the owner's music files from their own server to an Android app and an iPhone PWA.

### Must have

- Music only: no video anywhere in the interface.
- Our own player controls and design.
- Playback continues with the screen locked, with lock-screen and headphone controls.
- No ads.
- The same library, playlists, favourites and history on both phones.

### Not in scope

- Multiple users, social features or public sign-up.
- App store release. Android is installed as an APK, iPhone through Add to Home Screen.
- Capturing, extracting or restreaming audio from YouTube or YouTube Music, or bypassing their ads or background-play limits. Do not add this through a library, a proxy or a headless browser.

## Music sources

| Source | Phase | How it plays |
|---|---|---|
| Owner's files | 1 | Streamed from the server |
| Apple Music | Later, optional | Directly on each phone through MusicKit, never through the server |

Apple Music needs a subscription and a paid Apple developer account. The server would sign the developer token; the private key must never reach a client.

Every track carries a `source`, and each source has its own playback adapter. The queue and interface must not depend on which source a track uses.

## Architecture (proposed)

```text
Music folder (read-only) ──> Server ──HTTPS──> iPhone PWA
                              │  └───HTTPS──> Android app
                           SQLite + artwork cache
```

| Part | Choice | Why |
|---|---|---|
| `server/` | Node 22, TypeScript, Fastify, SQLite | Small, easy to run and back up for one user |
| Audio tools | FFmpeg | Converts formats a phone cannot play |
| `web/` | React, TypeScript, Vite | PWA, served by the server from the same origin |
| `android/` | Kotlin, Jetpack Compose, Media3 | Reliable background playback through a media service |
| Deployment | Docker Compose behind an HTTPS reverse proxy | One command to run and update |

### Server responsibilities

- Scan the music folder, read tags and extract artwork.
- Stream audio with HTTP range requests, which seeking and iOS both need.
- Store playlists, favourites, history and the current queue.
- Serve search and the PWA.

### Data model

- `tracks`: id, source, source_id, title, artist, album, album_artist, track_no, disc_no, duration_ms, artwork_id, added_at
- `files`: track_id, relative_path, format, size, modified_at
- `playlists` and `playlist_items`: ordered track references
- `favourites`: track_id, created_at
- `plays`: track_id, played_at, device
- `queue_state`: items, current index, position, updated_at

### API outline

| Method | Path | Purpose |
|---|---|---|
| POST | `/api/session` | Sign in |
| GET | `/api/tracks`, `/api/albums`, `/api/artists` | Browse, paginated |
| GET | `/api/search?q=` | Search the library |
| GET | `/api/tracks/:id/stream` | Audio, with range support |
| GET | `/api/artwork/:id?size=` | Artwork |
| GET, POST, PATCH, DELETE | `/api/playlists` | Manage playlists |
| PUT, DELETE | `/api/favourites/:trackId` | Add or remove a favourite |
| POST | `/api/plays` | Record a play |
| GET, PUT | `/api/queue` | Sync the queue |
| POST | `/api/library/scan` | Start a scan |

## Platform rules

### iPhone PWA

- Use one persistent `<audio>` element. Change its `src` for the next track instead of creating another element.
- Start playback from a tap; iOS blocks autoplay.
- Do not route audio through the Web Audio API. It can stop when the phone locks.
- Set Media Session metadata and handlers for play, pause, next, previous and seek.
- Advance the queue directly in the `ended` handler. Have the next track's URL ready, with no network request in between.
- Test locked playback and track changes on a real iPhone. A simulator or desktop browser is not proof.
- Treat offline storage as removable by iOS. Offline downloads are an Android feature first.

### Android

- Playback lives in a Media3 `MediaSessionService`, not in an activity.
- Declare the media playback foreground service type and handle audio focus and unplugged headphones.
- Test with the screen locked for at least 30 minutes, with battery optimisation on.

## Security

- Every route except sign-in, the PWA shell and a health check needs authentication, including audio and artwork.
- The PWA uses an HttpOnly, Secure, SameSite session cookie. Android uses a revocable token in encrypted storage.
- Store the password only as an Argon2id hash. Rate-limit sign-in.
- Look files up by track id. Never accept a file path from a client.
- Mount the music folder read-only. The app never edits or deletes music files.
- Keep secrets in environment variables. Commit only `.env.example`.

## Build order

1. **Server:** scan, browse, search, stream and sign in.
2. **PWA player:** library, queue and lock-screen controls. Test on a real iPhone before going further.
3. **Library features:** playlists, favourites, history and queue sync.
4. **Android app:** the same features, plus offline downloads.
5. **Optional:** Apple Music, synced lyrics, sleep timer, Android Auto.

## Working agreements

- Develop in small steps that run. Add tests with each server feature.
- Cover range requests, authentication, scanning and queue logic with automated tests.
- Say plainly what was tested on a real phone and what was not.
- Update this file when a decision changes, and add build and test commands once they exist.

## Open questions

- What does the server run, and is Docker available?
- Is there a domain with HTTPS? The PWA needs it.
- How big is the music collection, and in which formats?
- Is Apple Music wanted?
