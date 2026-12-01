# Daily instrumental soundtrack library

Approved and deployed 2026-11-02. A compact modal offers five instruments, nine takes, silence and random choice. Weekday choices persist locally, separately for writing and gratitude. Gratitude includes an independent six-minute playback timer. Switching preserves the remaining time and fades the previous take before starting the next.

Nine 120-second MP3 loops are deployed on the existing Cloudflare app under assets/audio/loops/. AUDIO-SOURCES.json records original Suno links, delivered hashes, loudness and seam measurements. Audio binaries are hosted on the existing runtime, as with the prior dashboard assets.

Production: https://kama-bakol-morning-room.immamagshima.workers.dev/
Cloudflare version: 85eba2e9-4d87-45d2-b592-10bc6c6783ce

Validation: five responsive viewports (320x568, 390x844, 768x1024, 1024x768, 1440x900); nine decoded loops at 120 seconds; loudness -16.28 to -16.24 LUFS; true peak at most -2.18 dBTP; complete six-minute browser playback; switching, pause, reset, silence, keyboard dismissal, reload persistence and deployed source/audio hash readback. No physical-device listening test is claimed.


## Approved ambient addition, 2026-12-02

Added `מתחת למילים · אמביינט עמוק` to both conscious draining and gratitude. The approved five-minute Suno take is hosted unchanged at `assets/audio/loops/below-the-words-a.mp3`; the existing player repeats it for the selected practice timer and keeps its fade behavior. The separate theta comparison is a local listening draft and is not included in the live library. Source and checksum are recorded in AUDIO-SOURCES.json.
