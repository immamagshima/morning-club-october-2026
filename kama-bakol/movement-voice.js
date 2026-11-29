(() => {
  const button = document.getElementById("playMovementVoice");
  const status = document.getElementById("movementVoiceStatus");
  if (!button || !status) return;
  const endpoint = "http://127.0.0.1:8767";
  const music = new Audio("assets/audio/focus-soft-a.mp3");
  music.loop = true;
  const musicLevel = .20;
  music.volume = musicLevel;
  let fadeFrame;
  const pronunciations = new Map([
    ["אני חוזרת אליי", "אֲנִי חוֹזֶרֶת אֵלַי"],
    ["אני שרה את הלב שלי", "אֲנִי שָׁרָה אֶת הַלֵּב שֶׁלִּי"]
  ]);
  function forSpeech(word) {
    const trimmed = word.trim();
    const known = pronunciations.get(trimmed.replace(/[.!?]+$/, ""));
    return known ?? trimmed
      .replace(/[<>]/g, "")
      .replace(/\bfocus\b/gi, "פוקוס");
  }
  const voice = new Audio();
  const storageKey = "movement-voice-heard:" + (new URLSearchParams(location.search).get("room") || "kama-bakol-club-2026");
  let heard;
  try { heard = new Set(JSON.parse(sessionStorage.getItem(storageKey) || "[]")); }
  catch (_) { heard = new Set(); }
  const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
  let words = [], active, cap, idle, draining = false, nextAt = 0, playedThisRun = false;

  function stop(message = "") {
    active?.abort();
    active = null;
    clearTimeout(cap);
    clearTimeout(idle);
    idle = null;
    voice.pause();
    cancelAnimationFrame(fadeFrame);
    if (!music.paused) {
      const start = performance.now();
      const volume = music.volume;
      const fade = now => {
        const progress = Math.min(1, (now - start) / 1800);
        music.volume = volume * (1 - progress);
        if (progress < 1) {
          fadeFrame = requestAnimationFrame(fade);
        } else {
          music.pause();
          music.currentTime = 0;
          music.volume = musicLevel;
        }
      };
      fadeFrame = requestAnimationFrame(fade);
    }
    button.setAttribute("aria-pressed", "false");
    button.ariaLabel = "להשמיע את שיתופי הכניסה והיציאה";
    status.textContent = message;
  }

  async function drain() {
    if (!active || draining) return;
    const signal = active.signal;
    draining = true;
    try {
      while (!signal.aborted) {
        const entry = words.find(item => item?.id && item.word && !heard.has(item.id));
        if (!entry) {
          if (!playedThisRun) {
            status.textContent = "מחכה לשיתוף חדש…";
            break;
          }
          idle ??= setTimeout(() => {
            stop("כבר 20 שניות בלי שיתוף חדש. אפשר להמשיך לפעימה הבאה.");
          }, 20_000);
          break;
        }
        clearTimeout(idle);
        idle = null;
        status.textContent = "";
        const response = await fetch(endpoint + "/speak", {
          method: "POST", signal: AbortSignal.any([signal, AbortSignal.timeout(20_000)]),
          headers: {"Content-Type": "application/json"},
          body: JSON.stringify({word: forSpeech(entry.word)})
        });
        if (!response.ok) throw new Error("Speech generation failed");
        const url = URL.createObjectURL(await response.blob());
        try {
          const delay = nextAt - performance.now();
          if (delay > 0) await pause(Math.ceil(delay));
          if (signal.aborted) break;
          voice.src = url;
          await new Promise((resolve, reject) => {
            function finish(error) {
              signal.removeEventListener("abort", abort);
              voice.onended = voice.onerror = null;
              error ? reject(error) : resolve();
            }
            const abort = () => finish();
            signal.addEventListener("abort", abort, {once: true});
            voice.onended = () => { nextAt = performance.now() + 2000; finish(); };
            voice.onerror = () => finish(new Error("Voice playback failed"));
            voice.play().then(() => {
              if (signal.aborted) return;
              playedThisRun = true;
              heard.add(entry.id);
              try { sessionStorage.setItem(storageKey, JSON.stringify([...heard].slice(-500))); } catch (_) {}
            }, finish);
          });
        } finally {
          URL.revokeObjectURL(url);
        }
      }
    } catch (_) {
      if (!signal.aborted) stop("מנוע הקול אינו זמין. פתחי את מנוע ההקראה במחשב ונסי שוב.");
    } finally {
      draining = false;
      if (active && active.signal !== signal) void drain();
    }
  }

  button.addEventListener("click", async () => {
    if (active) return stop();
    cancelAnimationFrame(fadeFrame);
    music.volume = musicLevel;
    playedThisRun = false;
    nextAt = 0;
    active = new AbortController();
    const signal = active.signal;
    button.setAttribute("aria-pressed", "true");
    button.ariaLabel = "לעצור את ההשמעה";
    status.textContent = "מתחברת למנוע ההקראה…";
    cap = setTimeout(() => stop("שלוש דקות הסתיימו."), 180_000);
    try {
      await music.play();
      const response = await fetch(endpoint + "/health", {
        signal: AbortSignal.any([signal, AbortSignal.timeout(8_000)])
      });
      if (!response.ok) throw new Error("Voice server unavailable");
      if (!signal.aborted) void drain();
    } catch (_) {
      if (!signal.aborted) stop("מנוע הקול אינו זמין. פתחי את מנוע ההקראה במחשב ונסי שוב.");
    }
  });

  window.addEventListener("movement-voice-words", event => {
    words = event.detail;
    if (words.some(item => item?.id && !heard.has(item.id))) {
      clearTimeout(idle);
      idle = null;
    }
    void drain();
  });
  window.addEventListener("movement-voice-stop", () => stop());
})();
