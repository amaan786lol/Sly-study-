# Lemonade film engine

Blocky 3D story videos from a text script. Season 1, Episode 2: "The Orange Juice War" (`script_e02.txt`).

| File | Job |
|---|---|
| `script_e02.txt` | Dialogue + shot directions. New episode = new script file |
| `make_refs.py` | Makes the synthetic character voices (from Chatterbox's built-in voices) |
| `voices.py` | Chatterbox Turbo speech, resumable |
| `align.py` | Checks each take against the text, gets word timings |
| `sound.py`, `moods.json`, `build.py` | Music, effects, timeline, final mix |
| `chars.js`, `world.js`, `main.js` | Characters, sets, cameras, captions (three.js) |
| `render.mjs`, `render_all.sh` | Frames to MP4 (720p by default; pass `1920 1080` for 1080p) |

Python deps are managed with `uv` (`uv sync` for the voices; `align.py`/`build.py` need `faster-whisper librosa scipy soundfile`).
Order: `make_refs` → `voices` → `align` → `build` → `render_all.sh`.
