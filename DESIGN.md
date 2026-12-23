# Demusic: design

The product scope and technical rules are in [CLAUDE.md](CLAUDE.md). This is a first proposal: nothing here has been tested on a phone yet.

## Direction

**A hi-fi receiver in a dark room.** Deep petrol surfaces, with one amber light showing what is live. Artwork brings the rest of the colour.

1. **Music first.** Artwork, title and controls lead. No video, banners or promotional content.
2. **Amber means active.** Use it for the playing track, progress, the main play button and switched-on controls. Never as decoration.
3. **One hand, little attention.** Main controls sit in the lower half of the screen.
4. **Always know what is playing.** The mini player stays visible while browsing.
5. **Same on both phones.** Layout and names match; back gestures and system sheets follow each platform.

## Colour

Dark is the default. Light follows the system setting.

| Token | Dark | Light | Use |
|---|---|---|---|
| `bg` | `#0E1716` | `#F1F5F4` | Page |
| `surface` | `#172322` | `#FFFFFF` | Mini player, sheets |
| `raised` | `#213130` | `#E3EAE8` | Pressed rows, inputs |
| `text` | `#EDF3F1` | `#12201E` | Titles, body |
| `muted` | `#9DB0AC` | `#4C5E5A` | Artist, time, secondary text |
| `control` | `#6B807B` | `#6F827D` | Control outlines, unplayed progress on `bg` and `surface` |
| `accent` | `#F2B84B` | `#8A5200` | Active state |
| `on-accent` | `#1D1503` | `#FFFFFF` | Icon or text on accent |
| `error` | `#FF8A7A` | `#B3261E` | Errors |

Do not take text or control colours from artwork: contrast would become unpredictable.

## Type

Use the system font on each platform (San Francisco on iPhone, Roboto on Android). It loads instantly and supports text scaling.

| Role | Size / line | Weight |
|---|---|---|
| Screen title | 28 / 34 | 700 |
| Now playing title | 22 / 28 | 600 |
| Section title | 18 / 24 | 600 |
| Track title, body | 16 / 22 | 400 |
| Artist, details | 14 / 20 | 400 |
| Tab label | 12 / 16 | 500 |

Use tabular figures for times. Sizes scale with the phone's text setting. Long titles wrap to two lines on Now Playing and truncate to one line in lists.

## Space and shape

- Spacing steps: 4, 8, 12, 16, 24, 32, 48. Screen margin: 16.
- Track row: at least 64 high, with 48 artwork.
- Touch target: at least 48 × 48.
- Corners: 4 for list artwork, 8 for large artwork, 16 for the top of sheets. Only the play button is a circle.
- Separate areas with surface colour, not shadows or boxes around every item.

## Navigation

Three tabs: **Home**, **Search**, **Library**. The mini player sits above them and opens Now Playing. Settings opens from Home.

## Screens

### Now Playing

```text
┌──────────────────────────┐
│  ⌄                    ⋯  │
│  ┌────────────────────┐  │
│  │                    │  │
│  │      Artwork       │  │
│  │                    │  │
│  └────────────────────┘  │
│  Track title          ♡  │
│  Artist                  │
│  ━━━━━━━●──────────────  │
│  1:24              3:52  │
│                          │
│  ⤨    ⏮    ( ▶ )   ⏭   ↻ │
│                          │
│  Queue                   │
└──────────────────────────┘
```

- Play button 72, previous and next 56, other controls 48.
- Artwork shrinks before the controls do on short screens or with large text.
- Previous restarts the track after 3 seconds; before that, it goes to the previous track.
- The time updates while dragging, and playback seeks on release.
- Swipe down to close. The arrow does the same.

### Home

- Continue: the last queue, ready to resume.
- Recently played.
- Recently added.

Hide a section when it has nothing in it.

### Search

- Searches as you type and groups results into tracks, albums and artists.
- Shows recent searches before typing, with a way to clear them.

### Library

- Playlists, Albums, Artists, Tracks and Favourites. Android adds Downloads.
- Play and Shuffle at the top of every album and playlist.

### Queue

- Opens as a sheet from Now Playing, with the current track first.
- Drag the handle to reorder, or use Move up and Move down in the track menu.
- Removing a track or clearing the queue offers Undo.

### Settings

- Server connection, library scan and its last result, theme, and Sign out.
- Android adds download storage and downloading on Wi-Fi only.

## Track row

Tap plays the track and queues the rest of the list. The `⋯` menu has Play next, Add to queue, Add to playlist, Add to favourites, Go to album and Go to artist.

The playing track has an amber title **and** a small level icon, so colour is not the only signal.

## Lock screen

The phone draws the lock screen; we supply the content:

- Title, artist, album and square artwork (512 × 512).
- Play or pause, previous, next and seek position.

Metadata changes at the same moment as the track. Missing artwork uses the Demusic placeholder, never the previous track's image.

## States and wording

| Situation | What the user sees |
|---|---|
| Empty library | "No music yet. Add files to your music folder, then scan." **Scan library** |
| Scanning | "Scanning. 240 tracks found." The library stays usable |
| Buffering | Ring around the play button after 300 ms. Pause still works |
| Server unreachable | "Can't reach your server." **Try again** |
| Track can't play | "Couldn't play [title]. Skipped to the next track." Stop after 3 failures in a row |
| No search results | "Nothing found for '[search]'." |

Buttons say what they do: **Create playlist**, not OK. Ask for confirmation only when an action cannot be undone, such as deleting a playlist.

## Motion

- Press feedback: 100 ms. Sheets and Now Playing: 250 ms, ease-out.
- Animate only position and opacity.
- With reduced motion on, use a short fade and a still level icon.

## Accessibility

- Text contrast is at least 4.5:1; meaningful icons and control outlines are at least 3:1.
- Every icon button has a spoken label that includes its state, such as "Shuffle, on".
- The progress bar is a slider that announces time, such as "1 minute 24 of 3 minutes 52".
- Everything works at 200% text size and with a keyboard in the PWA.
- Every gesture has a visible button that does the same thing.

## Check before calling a screen done

- iPhone at 375 wide and Android at 360 wide, dark and light.
- Largest text setting, long titles and missing artwork.
- Slow connection and no connection.
- iPhone safe areas: controls clear the notch and home indicator.
