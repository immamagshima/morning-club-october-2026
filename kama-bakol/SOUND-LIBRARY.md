# Daily instrumental soundtrack library

Approved and deployed 2026-11-02. A compact modal offers five instruments, nine takes, silence and random choice. Weekday choices persist locally, separately for writing and gratitude. Gratitude includes an independent six-minute playback timer. Switching preserves the remaining time and fades the previous take before starting the next.

Nine 120-second MP3 loops are deployed on the existing Cloudflare app under assets/audio/loops/. AUDIO-SOURCES.json records original Suno links, delivered hashes, loudness and seam measurements. Audio binaries are hosted on the existing runtime, as with the prior dashboard assets.

Production: https://kama-bakol-morning-room.immamagshima.workers.dev/
Cloudflare version: 85eba2e9-4d87-45d2-b592-10bc6c6783ce

Validation: five responsive viewports (320x568, 390x844, 768x1024, 1024x768, 1440x900); nine decoded loops at 120 seconds; loudness -16.28 to -16.24 LUFS; true peak at most -2.18 dBTP; complete six-minute browser playback; switching, pause, reset, silence, keyboard dismissal, reload persistence and deployed source/audio hash readback. No physical-device listening test is claimed.


## Approved ambient addition, 2026-12-02

Added `מתחת למילים · אמביינט עמוק` to both conscious draining and gratitude. The approved five-minute Suno take is hosted unchanged at `assets/audio/loops/below-the-words-a.mp3`; the existing player repeats it for the selected practice timer and keeps its fade behavior. The theta comparison was initially a local listening draft; its subsequent approval and addition are recorded below. Source and checksum are recorded in AUDIO-SOURCES.json.


## Writing spaces library, 2026-12-02

Keren requested the 6 Hz binaural comparison alongside approved take A in both practice music selectors. The new `מרחבי כתיבה` group contains the ambient original and `מתחת למילים · תטא 6 הרץ · לאוזניות`. The theta version preserves the music and duration, adding separate 250 Hz left and 256 Hz right tones; stereo headphones are required for dichotic presentation. The actual practice timer continues when switching. Existing play, pause, fade and storage behavior is retained. The music files remain hosted on the existing Cloudflare runtime; source/checksums are recorded in AUDIO-SOURCES.json.


## Alpha comparison, 2026-12-02

Added `מתחת למילים · אלפא 10 הרץ · לאוזניות` to `מרחבי כתיבה` in both selectors at Keren's explicit request. All three comparisons use the same approved 299.84-second Suno ambient. Alpha adds separate 250 Hz left / 260 Hz right tones, matching the theta version's tone level and fade envelope. The original music gain is unchanged. No measured brain-wave change or writing improvement is claimed. Switching music preserves the practice timer and starts the selected music at its beginning. Both binaural choices require stereo headphones.



## Three new writing ambients, 2026-12-08

At Keren's request, added three Suno v6 instrumentals in the approved deep organic ambient family to both selectors under `מרחבי כתיבה`: `מרווח מבפנים`, `אור בין השורות` and `קרקע שקטה`. Each is approximately five minutes. Actual audio was assessed with Suno audio-listen, gain-aligned to the existing approved ambient and rendered with a 15-second fade. Sources, durations and delivered hashes are in AUDIO-SOURCES.json. Existing original / theta / alpha selections remain. No new binaural layers were added. The existing practice timers, playback fades and local selection behavior are retained.
