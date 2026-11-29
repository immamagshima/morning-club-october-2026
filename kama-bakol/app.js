(() => {
  "use strict";

  const roomParams = new URLSearchParams(window.location.search);
  const roomId = roomParams.get("room") || "kama-bakol-club-2026";
  const focusVoiceLink = document.getElementById("focusVoiceLink");
  if (focusVoiceLink) {
    const url = new URL(focusVoiceLink.href);
    url.searchParams.set("room", roomId);
    focusVoiceLink.href = url.href;
  }
  const facilitatorSessionKey = `kerenMorningFacilitator:${roomId}`;
  let facilitatorToken = roomParams.get("control") || "";
  try {
    if (facilitatorToken) sessionStorage.setItem(facilitatorSessionKey, facilitatorToken);
    else facilitatorToken = sessionStorage.getItem(facilitatorSessionKey) || localStorage.getItem(facilitatorSessionKey) || "";
    if (facilitatorToken) localStorage.setItem(facilitatorSessionKey, facilitatorToken);
  } catch (_) { /* The active tab can still use its original link. */ }
  if (roomParams.has("control")) {
    const cleanUrl = new URL(window.location.href);
    cleanUrl.searchParams.delete("control");
    history.replaceState(null, "", cleanUrl.href);
  }
  const isLocalPreview = ["127.0.0.1", "localhost"].includes(window.location.hostname);
  const STORAGE_KEY = `kerenMorningClubV5:${roomId}`;
  const CLOSING_DECK_KEY = `kerenMorningClubClosingDeckV3:${roomId}`;
  document.querySelectorAll(".morning-keepsake-link").forEach(link => { const url = new URL("keepsakes.html", location.href); url.search = ""; url.searchParams.set("room", roomId); link.href = url.href; });
  const apiUrl = (path) => {
    const url = new URL(path, window.location.origin);
    url.searchParams.set("room", roomId);
    return url.href;
  };
  const scenes = [...document.querySelectorAll(".scene")];
  const nextButton = document.getElementById("nextButton");
  const backButton = document.getElementById("backButton");
  const sceneNumber = document.getElementById("sceneNumber");
  const sceneTotal = document.getElementById("sceneTotal");
  const railItems = [...document.querySelectorAll("#moduleRail li")];
  const horizonFill = document.getElementById("horizonFill");
  const toast = document.getElementById("completionToast");
  const scrollCue = document.getElementById("scrollCue");

  const defaultState = {
    version: 4,
    sceneOrder: "shower-first",
    endingOrder: "selfie-first",
    skipClosingSongAfterSelfie: false,
    scene: 0,
    completedModules: [],
    sleep: 5,
    entryEnergy: 5,
    arrivalReflectionStep: 0,
    arrivalReflectionReached: 0,
    arrivalReflectionComplete: false,
    focus: "",
    supplement: "",
    supplements: [],
    customSupplements: [],
    fruits: [],
    gratitudeRemaining: 360,
    gratitudeDuration: 360,
    gratitudeRunning: false,
    drainRemaining: 1200,
    drainRunning: false,
    drainSoundEnabled: true,
    protectionLayers: 0,
    oneThing: "",
    closingSongId: "",
    finishedAt: null
  };

  let state = loadState();
  let currentScene = Math.min(Math.max(Number(state.scene) || 0, 0), scenes.length - 1);
  let timerInterval = null;
  let gratitudeTimerInterval = null;
  let activeTimerStop = null;
  let soundStop = null;
  let holdTimer = null;
  let holdCompleted = false;
  let closingSongAudio = null;
  let activeGuideAudio = null;
  let gratitudeMusic = null, gratitudeMusicEnabled = false;

  if (!Array.isArray(state.supplements)) state.supplements = state.supplement ? [state.supplement] : [];
  if (!Array.isArray(state.customSupplements)) state.customSupplements = [];

  function loadState() {
    try {
      const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (parsed && parsed.version === 4) {
        if(Number(parsed.gratitudeDuration||300)!==360){
          const previousDuration=Number(parsed.gratitudeDuration||300);
          const elapsed=previousDuration-Number(parsed.gratitudeRemaining??previousDuration);
          parsed.gratitudeRemaining=Math.max(0,Math.min(360,360-elapsed));parsed.gratitudeDuration=360;
        }
        if (parsed.sceneOrder !== "shower-first") {
          const previousIndex = Number(parsed.scene);
          if (previousIndex === 14) parsed.scene = 15;
          else if (previousIndex === 15) parsed.scene = 14;
          parsed.completedModules = (parsed.completedModules || []).map(id => id === 6 ? 7 : id === 7 ? 6 : id);
          parsed.sceneOrder = "shower-first";
        }
        if (parsed.endingOrder !== "selfie-first") {
          if (Number(parsed.scene) === 18) parsed.scene = 19;
          else if (Number(parsed.scene) === 19) parsed.scene = 18;
          parsed.endingOrder = "selfie-first";
        }
        return { ...defaultState, ...parsed };
      }
    } catch (_) {}
    return { ...defaultState };
  }

  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (_) {}
  }

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add("is-visible");
    window.setTimeout(() => toast.classList.remove("is-visible"), 2400);
  }

  const fullscreenToggle = document.getElementById("fullscreenToggle");
  fullscreenToggle.setAttribute("aria-label", "מסך מלא");
  fullscreenToggle.addEventListener("click", async () => {
    if (document.body.classList.contains('presentation-fallback')) {
      document.body.classList.remove('presentation-fallback');fullscreenToggle.setAttribute('aria-pressed','false');fullscreenToggle.setAttribute('aria-label','מסך מלא');fullscreenToggle.lastElementChild.textContent='מסך מלא';return;
    }
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch (_) {
      document.body.classList.add('presentation-fallback');fullscreenToggle.setAttribute('aria-pressed','true');fullscreenToggle.setAttribute('aria-label','לצאת ממסך מלא');fullscreenToggle.lastElementChild.textContent='לצאת ממסך מלא';showToast('תצוגה גדולה נפתחה בתוך הדפדפן.');
    }
  });
  document.addEventListener("fullscreenchange", () => {
    const active = Boolean(document.fullscreenElement) || document.body.classList.contains('presentation-fallback');
    fullscreenToggle.setAttribute("aria-pressed", String(active));
    fullscreenToggle.setAttribute("aria-label", active ? "לצאת ממסך מלא" : "מסך מלא");
    fullscreenToggle.lastElementChild.textContent = active ? "לצאת ממסך מלא" : "מסך מלא";
  });

  const newMorningButton = document.getElementById("newMorningButton");
  if (!facilitatorToken && !isLocalPreview) newMorningButton.hidden = true;

  async function resetMorningRoom() {
    if (!window.confirm("לפתוח בוקר חדש? כל הסימונים והנתונים הזמניים של החדר הזה יימחקו.")) return;
    try {
      resettingMorning = true;
      clearTimeout(sceneSyncRetry);
      await sceneSyncQueue.catch(() => {});
      clearTimeout(sceneSyncRetry);
      desiredScene = null;
      stopStageTimer(); stopAllTimers(); stopSound(); stopGuideAudio();
      await new Promise(resolve => setTimeout(resolve,1250));
      if (facilitatorToken || isLocalPreview) {
        const headers = facilitatorToken ? { "Authorization": `Bearer ${facilitatorToken}` } : {};
        const response = await fetch(apiUrl("/api/session-state"), {
          method: "DELETE",
          headers
        });
        if (!response.ok) throw new Error("room_reset_failed");
      }
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(`kerenMorningClubFocusWordsV1:${roomId}`);
      if ("BroadcastChannel" in window) {
        const channel = new BroadcastChannel("kerenMorningClubFocusWall");
        channel.postMessage({ type: "room-reset", roomId });
        channel.close();
      }
      window.location.reload();
    } catch (_) {
      resettingMorning = false;
      syncFacilitatorScene(scenes[currentScene].dataset.sceneId);
      showToast("החדר לא התאפס. בדקי את החיבור ונסי שוב לפני פתיחת הלייב.");
    }
  }
  newMorningButton.addEventListener("click", resetMorningRoom);

  function setScene(index, options = {}) {
    window.dispatchEvent(new CustomEvent("morning-ritual-audio",{detail:"scene-transition"}));
    closeExpandedFields();
    const filmDialog = document.getElementById("surpriseFilmDialog");
    if (filmDialog?.open) filmDialog.close();
    const nextIndex = Math.min(Math.max(index, 0), scenes.length - 1);
    stopStageTimer();
    stopAllTimers();
    stopSound();
    stopGuideAudio();

    const leaving = scenes[currentScene];
    if (leaving?.dataset.sceneId === "focus-collective" && scenes[nextIndex] !== leaving) window.dispatchEvent(new Event("focus-voice-stop"));
    if (leaving?.dataset.sceneId === "closing" && scenes[nextIndex] !== leaving) {
      window.dispatchEvent(new Event("movement-voice-stop"));
    }
    const leavingModule = Number(leaving?.dataset.module || 0);
    const enteringModule = Number(scenes[nextIndex]?.dataset.module || 0);
    if (nextIndex > currentScene && leavingModule && enteringModule !== leavingModule && !state.completedModules.includes(leavingModule)) {
      state.completedModules.push(leavingModule);
    }

    if (scenes[nextIndex].dataset.sceneId === "closing") state.skipClosingSongAfterSelfie = false;
    currentScene = nextIndex;
    state.scene = currentScene;
    saveState();

    scenes.forEach((scene, i) => {
      const active = i === currentScene;
      scene.classList.toggle("is-active", active);
      scene.setAttribute("aria-hidden", String(!active));
      if (active) scene.scrollTop = 0;
    });

    const activeScene = scenes[currentScene];
    document.body.dataset.scene = activeScene.dataset.sceneId;
    document.documentElement.dataset.theme = activeScene.dataset.theme || "paper";
    updateLiveParticipantLink(activeScene.dataset.sceneId);
    renderStageTimer();
    updateNavigation();
    updateRail();
    syncFacilitatorScene(activeScene.dataset.sceneId);
    window.requestAnimationFrame(updateScrollCue);
    if (options.focus !== false) document.getElementById("experience").focus({ preventScroll: true });
  }

  function updateScrollCue() {
    const activeScene = scenes[currentScene];
    const overflow = activeScene.scrollHeight - activeScene.clientHeight > 18;
    const moreBelow = activeScene.scrollHeight - activeScene.clientHeight - activeScene.scrollTop > 18;
    scrollCue.hidden = !(overflow && moreBelow);
  }

  scenes.forEach((scene) => scene.addEventListener("scroll", updateScrollCue, { passive: true }));
  window.addEventListener("resize", updateScrollCue);
  scrollCue.addEventListener("click", () => {
    const activeScene = scenes[currentScene];
    activeScene.scrollBy({
      top: Math.max(180, activeScene.clientHeight * .56),
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"
    });
  });

  function updateNavigation() {
    sceneNumber.textContent = String(currentScene + 1);
    sceneTotal.textContent = String(scenes.length);
    backButton.disabled = currentScene === 0;
    nextButton.disabled = currentScene === scenes.length - 1;
  const activeSceneId = scenes[currentScene]?.dataset.sceneId;
  nextButton.textContent = activeSceneId === "whatsapp-share"
    ? "הבוקר הסתיים"
    : activeSceneId === "closing"
      ? "לסלפי של הבוקר"
      : activeSceneId === "closing-song"
        ? "לתזכורת השיתוף"
        : activeSceneId === "selfie" ? (state.skipClosingSongAfterSelfie ? "לתזכורת השיתוף" : "לסיום הבוקר")
        : "המשך";
    const onDeep = scenes[currentScene].dataset.theme === "deep";
    document.querySelector(".navigation-dock").classList.toggle("after-deep", onDeep);
  }

  function updateRail() {
    const activeModule = Number(scenes[currentScene].dataset.module || 0);
    railItems.forEach((item) => {
      const module = Number(item.dataset.module);
      item.classList.toggle("is-current", module === activeModule);
      item.classList.toggle("is-complete", state.completedModules.includes(module));
    });
    const count = new Set(state.completedModules).size;
    horizonFill.style.width = `${Math.min(100, (count / 8) * 100)}%`;
  }

  function stopAllTimers() {
    if (activeTimerStop) activeTimerStop();
    activeTimerStop = null;
    if (timerInterval) window.clearInterval(timerInterval);
    timerInterval = null;
  }

  const mediaFades = new WeakMap();
  function resumeMedia(audio) {
    if(window.MorningSound?.has(audio))return window.MorningSound.play(audio);
    const pending = mediaFades.get(audio);
    if (pending) { clearInterval(pending.id); audio.volume = pending.volume; mediaFades.delete(audio); pending.resolve(); }
    return audio.play();
  }
  function fadeMedia(audio, rewind = false) {
    if(window.MorningSound?.has(audio))return window.MorningSound.fade(audio,rewind);
    if (!audio || audio.paused) return;
    const pending = mediaFades.get(audio);
    if (pending) return pending.finished;
    let resolve;
    const finished = new Promise(done => { resolve = done; });
    const volume = audio.volume;
    const started = performance.now();
    const id = setInterval(() => {
      const progress = Math.min(1, (performance.now() - started) / 1200);
      audio.volume = Math.max(0, volume * Math.cos(progress * Math.PI / 2));
      if (progress === 1) {
        clearInterval(id); audio.pause(); if (rewind) audio.currentTime = 0;
        audio.volume = volume; mediaFades.delete(audio); resolve();
      }
    }, 30);
    mediaFades.set(audio, { id, volume, finished, resolve });
    return finished;
  }
  window.KAMA_AUDIO_FADE = { pause: fadeMedia, play: resumeMedia };
  const arrivalSongAudio = document.getElementById("arrivalSongAudio");
  const arrivalSongButton = document.getElementById("arrivalSongButton");
  const arrivalSongSelect = document.getElementById("arrivalSongSelect");
  function updateArrivalSongButton() {
    const playing = !arrivalSongAudio.paused && !arrivalSongAudio.ended;
    arrivalSongButton.setAttribute("aria-pressed", String(playing));
    arrivalSongButton.setAttribute("aria-label", playing ? "להשהות את המנטרה" : "לנגן את המנטרה");
  }
  if (arrivalSongAudio && arrivalSongButton) {
    let selection = 0;
    let continuePlaying = false;
    const playArrivalSong = () => {
      stopSound();
      stopGuideAudio();
      resumeMedia(arrivalSongAudio).catch(error => {
        if (error.name !== "AbortError") showToast("לא הצלחנו לנגן את המנטרה. אפשר לנסות שוב.");
      });
    };
    ["play", "pause", "ended", "error"].forEach(event =>
      arrivalSongAudio.addEventListener(event, updateArrivalSongButton));
    arrivalSongSelect?.addEventListener("change", async () => {
      const currentSelection = ++selection;
      if (!mediaFades.has(arrivalSongAudio)) {
        continuePlaying = !arrivalSongAudio.paused && !arrivalSongAudio.ended;
      }
      await fadeMedia(arrivalSongAudio);
      if (currentSelection !== selection) return;
      arrivalSongAudio.src = arrivalSongSelect.value;
      if (continuePlaying && scenes[currentScene]?.dataset.sceneId === "threshold") playArrivalSong();
      continuePlaying = false;
    });
    arrivalSongButton.addEventListener("click", () => {
      if (!arrivalSongAudio.paused) {
        continuePlaying = false;
        fadeMedia(arrivalSongAudio);
        return;
      }
      playArrivalSong();
    });
  }

  const closingGoldAudio = document.getElementById("closingGoldAudio");
  const closingGoldButton = document.getElementById("closingGoldButton");
  if (closingGoldAudio && closingGoldButton) {
    closingGoldAudio.volume = .22;
    for (const event of ["play", "pause", "ended", "error"]) {
      closingGoldAudio.addEventListener(event, () => {
        closingGoldButton.setAttribute("aria-pressed", String(!closingGoldAudio.paused && !closingGoldAudio.ended));
      });
    }
    closingGoldButton.addEventListener("click", () => {
      if (!closingGoldAudio.paused) {
        fadeMedia(closingGoldAudio);
        return;
      }
      stopSound();
      stopGuideAudio();
      resumeMedia(closingGoldAudio).catch(error => {
        if (error.name !== "AbortError") showToast("לא הצלחנו לנגן את שירת הסיום. אפשר לנסות שוב.");
      });
    });
  }

  let demoSoundGeneration = 0;
  function stopSound() {
    fadeMedia(arrivalSongAudio);
    fadeMedia(closingGoldAudio);
    demoSoundGeneration++;
    if(gratitudeMusic && !gratitudeMusic.paused) fadeMedia(gratitudeMusic);
    stopYoutube();
    if (soundStop) soundStop();
    soundStop = null;
    if (closingSongAudio && !closingSongAudio.paused) { fadeMedia(closingSongAudio); document.getElementById("closingSongStatus").textContent = "השיר מושהה."; }
    document.querySelectorAll("[data-demo-sound]").forEach((button) => button.setAttribute("aria-pressed", "false"));
    const closingSongPlay = document.getElementById("closingSongPlay");
    if (closingSongPlay) {
      closingSongPlay.setAttribute("aria-pressed", "false");
      const label = closingSongPlay.querySelector(".sr-only");
      if (label) label.textContent = "להשמיע את השיר";
    }
  }

  document.addEventListener("kama:play-surprise-film", () => {
    window.dispatchEvent(new CustomEvent("morning-ritual-audio",{detail:"media-transition"}));
    stopSound();
    stopGuideAudio();
  });

  nextButton.addEventListener("click", () => setScene(currentScene + 1));
  backButton.addEventListener("click", () => setScene(currentScene - 1));
  document.querySelectorAll("[data-next]").forEach((button) => button.addEventListener("click", () => {
    const skipSong = scenes[currentScene].dataset.sceneId === "selfie" && state.skipClosingSongAfterSelfie;
    setScene(skipSong ? scenes.findIndex(scene => scene.dataset.sceneId === "whatsapp-share") : currentScene + 1);
  }));

  railItems.forEach((item) => {
    item.querySelector("button").addEventListener("click", () => {
      const module = Number(item.dataset.module);
      const index = scenes.findIndex((scene) => Number(scene.dataset.module) === module);
      if (index >= 0) setScene(index);
    });
  });

  const tinyScreen = window.matchMedia("(max-width: 380px)");
  function updateTinyRail() {
    railItems.forEach((item) => {
      const button = item.querySelector("button");
      if (tinyScreen.matches) {
        button.tabIndex = -1;
        button.setAttribute("aria-hidden", "true");
      } else {
        button.removeAttribute("tabindex");
        button.removeAttribute("aria-hidden");
      }
    });
  }
  tinyScreen.addEventListener?.("change", updateTinyRail);
  updateTinyRail();

  window.addEventListener("keydown", (event) => {
    if (["INPUT", "TEXTAREA", "BUTTON", "A"].includes(document.activeElement?.tagName)) return;
    if (event.key === "ArrowLeft") setScene(currentScene + 1);
    if (event.key === "ArrowRight") setScene(currentScene - 1);
  });

  // A practice day changes at 04:45 in Thailand, including after sleep or a background tab.
  let selfieDateTimer;
  function updateSelfiePracticeDate() {
    clearTimeout(selfieDateTimer);
    const now = Date.now(), offset = 7 * 60 * 60 * 1000, boundary = (4 * 60 + 45) * 60 * 1000;
    const practiceDay = Math.floor((now + offset - boundary) / 86400000);
    const stamp = new Date(practiceDay * 86400000 + 12 * 60 * 60 * 1000);
    const label = new Intl.DateTimeFormat("he-IL", {timeZone:"UTC",day:"numeric",month:"numeric",year:"2-digit"}).format(stamp);
    document.querySelectorAll("[data-selfie-date]").forEach(node => { node.textContent = label; });
    const next = (practiceDay + 1) * 86400000 + boundary - offset;
    selfieDateTimer = setTimeout(updateSelfiePracticeDate, Math.max(1000, next - now + 50));
  }
  updateSelfiePracticeDate();
  document.addEventListener("visibilitychange", () => { if (!document.hidden) updateSelfiePracticeDate(); });
  window.addEventListener("pageshow", updateSelfiePracticeDate);

  function updateClock() {

    const now = new Date();
    document.getElementById("liveClock").textContent = new Intl.DateTimeFormat("he-IL", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false
    }).format(now);
  }
  updateClock();
  window.setInterval(updateClock, 30000);

  document.querySelectorAll(".timer-field").forEach((field) => {
    const duration = Number(field.dataset.duration || 1200);
    const readout = field.querySelector(".timer-readout");
    const toggle = field.querySelector(".timer-toggle");
    const reset = field.querySelector(".timer-reset");
    const soundtrack = field.querySelector("#drainSoundtrack");
    const drainWordNodes = [...field.querySelectorAll(".drain-words span")];
    const drainWordPool = [
      "לא יודעת", "בא לי", "די", "ומה אם", "אני רוצה", "עייפתי", "מותר לי", "בלי סדר", "אמת", "עוד",
      "כועסת", "אולי", "פחות", "עכשיו", "אין לי מושג", "אני מפחדת ש...", "יש בי קול", "אני לא חייבת לדעת",
      "אני לא רוצה להיות חזקה עכשיו", "אין לי כוח לזה", "אני מתגעגעת לעצמי", "מה אם אני פשוט...", "לא רוצה לענות",
      "די עם הצריך", "בא לי שקט", "אני כועסת על...", "לא סיימתי", "מי אמר שחייבים", "אני רוצה כסף", "אני רוצה לנוח בלי אשמה",
      "לא בא לי להיות נחמדה", "אולי אני בכלל רוצה משהו אחר", "אם הייתי אומרת את האמת...", "זה לא שלי", "בא לי לצעוק",
      "אני רוצה מקום", "מה אני דוחה", "אני עייפה מלשכנע", "די לשפר אותי", "אני בוחרת בי", "הלוואי שמישהו...",
      "אני לא יכולה יותר ככה", "אני יכולה אחרת", "לא עכשיו", "למה שוב אני", "יש לי תלונה", "אני רוצה שיראו אותי",
      "אולי מותר להשתנות", "אני מקנאה", "לא נעים לי להודות", "נמאס לי להצטמצם", "אני רוצה יותר", "זה מה שיש בי"
    ];
    let remaining = Math.min(duration, Math.max(0, Number(state.drainRemaining ?? duration)));
    let running = false;
    let wordInterval = null;
    let drainDeadline = 0;
    soundtrack.volume = .22;
    if (state.drainRunning) {
      state.drainRunning = false;
      saveState();
    }

    function renderTimer() {
      const minutes = Math.floor(remaining / 60);
      const seconds = remaining % 60;
      readout.textContent = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
      field.style.setProperty("--mist-opacity", String(Math.max(.08, remaining / duration)));
      field.classList.toggle("is-running", running);
      field.classList.toggle("has-started", running || remaining < duration);
      toggle.textContent = running ? "לעצור לרגע" : remaining === duration ? "להתחיל לכתוב" : "להמשיך";
    }

    function refreshDrainWords(all = false) {
      const nodes = all ? drainWordNodes : [...drainWordNodes].sort(() => Math.random() - .5).slice(0, 6);
      const colors = ["#fffaf0", "#ff9a7a", "#ff651b", "#ed0874", "#f5eedf"];
      nodes.forEach((node) => {
        node.textContent = drainWordPool[Math.floor(Math.random() * drainWordPool.length)];
        node.style.color = colors[Math.floor(Math.random() * colors.length)];
        node.style.fontSize = `${16 + Math.floor(Math.random() * 24)}px`;
        node.style.fontFamily = Math.random() > .5 ? 'Barlev, Polin, sans-serif' : 'Polin, sans-serif';
        node.style.fontWeight = [400, 700, 900][Math.floor(Math.random() * 3)];
        node.style.animationName = ['drain-lift', 'drain-bloom', 'drain-drift'][Math.floor(Math.random() * 3)];
        node.style.animationDuration = `${3 + Math.random() * 4}s`;
      });
    }

    async function playSoundtrack() {
      if (!state.drainSoundEnabled) return;
      try {
        await resumeMedia(soundtrack);
      } catch (_) {
        showToast("הצליל לא נטען. אפשר לבחור נעימה אחרת ולנסות שוב.");
      }
    }

    function stop() {
      running = false;
      if (timerInterval) window.clearInterval(timerInterval);
      if (wordInterval) window.clearInterval(wordInterval);
      timerInterval = null;
      wordInterval = null;
      activeTimerStop = null;
      state.drainRemaining = remaining;
      state.drainRunning = false;
      fadeMedia(soundtrack);
      saveState();
      renderTimer();
    }

    toggle.addEventListener("click", () => {
      if (running) return stop();
      if (remaining <= 0) return showToast("הזמן הושלם. אפשר לאפס כדי להתחיל שוב.");
      running = true;
      drainDeadline = Date.now() + remaining * 1000;
      activeTimerStop = stop;
      state.drainRemaining = remaining;
      state.drainRunning = true;
      saveState();
      renderTimer();
      playSoundtrack();
      refreshDrainWords(true);
      wordInterval = window.setInterval(() => refreshDrainWords(false), 3600);
      timerInterval = window.setInterval(() => {
        remaining = Math.max(0, Math.ceil((drainDeadline - Date.now()) / 1000));
        state.drainRemaining = remaining;
        saveState();
        if (remaining <= 0) {
          remaining = 0;
          stop();
          showToast("עשרים הדקות הסתיימו, וזה הרגע להניח לעט ולתת למה שיצא לשקוע קצת לפני שממשיכות.");
        } else renderTimer();
      }, 1000);
    });

    reset.addEventListener("click", () => {
      stop();
      remaining = duration;
      state.drainRemaining = duration;
      fadeMedia(soundtrack,true);
      field.classList.remove("has-started", "is-running");
      saveState();
      renderTimer();
    });

    field.addEventListener("kama:drain-mute", () => {
      state.drainSoundEnabled = false;
      fadeMedia(soundtrack);
      saveState();
    });
    field.addEventListener("kama:drain-color", () => {
      if (scenes[currentScene]?.dataset.sceneId !== "drain") return;
      state.drainSoundEnabled = true;
      if (running) { playSoundtrack(); renderTimer(); }
      else { if(remaining<=0){remaining=duration;state.drainRemaining=duration;} toggle.click(); }
    });
    renderTimer();
  });

  const PARTICIPANT_WORDS_KEY = `kerenMorningClubFocusWordsV1:${roomId}`;
  const participantUrl = new URL("participant", window.location.href);
  participantUrl.search = "";
  participantUrl.searchParams.set("room", roomId);
  participantUrl.searchParams.set("v", "20261106-sync");
  participantUrl.hash = "";
  const liveParticipantLinkBar = document.getElementById("liveParticipantLinkBar");
  const liveParticipantLinkText = document.getElementById("liveParticipantLinkText");
  if (liveParticipantLinkText) liveParticipantLinkText.value = participantUrl.href;

  function updateLiveParticipantLink(sceneId) {
    if (!liveParticipantLinkBar) return;
    liveParticipantLinkBar.hidden = !["focus-intention", "focus-collective", "closing", "closing-song"].includes(sceneId);
    document.body.classList.toggle('has-live-link',!liveParticipantLinkBar.hidden);
    requestAnimationFrame(updateDockClearance);
  }

  async function copyParticipantRoomLink() {
    try {
      await navigator.clipboard.writeText(participantUrl.href);
      showToast(["127.0.0.1", "localhost"].includes(window.location.hostname)
        ? "קישור הסטייג׳ינג הועתק. עדיין לא לשלוח לקבוצה."
        : "קישור החדר הועתק. זה הקישור היחיד לכל הבוקר.");
    } catch (_) {
      liveParticipantLinkBar.hidden = false;
      liveParticipantLinkText.select();
      showToast("הקישור פתוח ומסומן להעתקה.");
    }
  }

  document.getElementById("closingCopyRoomLink")?.addEventListener("click", copyParticipantRoomLink);
  document.getElementById("copyLiveParticipantLink")?.addEventListener("click", copyParticipantRoomLink);

  function readLocalGroupWords() {
    try {
      const parsed = JSON.parse(localStorage.getItem(PARTICIPANT_WORDS_KEY));
      return Array.isArray(parsed) ? parsed.slice(-40) : [];
    } catch (_) {
      return [];
    }
  }

  let lastGroupWordSignature = null;
  function renderGroupWords(words) {
    const signature = JSON.stringify(words);
    if (signature === lastGroupWordSignature) return;
    lastGroupWordSignature = signature;
    window.dispatchEvent(new CustomEvent("focus-voice-words", {detail: words}));
    const wall = document.getElementById("groupWordWall");
    const cloud = wall.querySelector(".group-word-cloud");
    cloud.replaceChildren();
    const visibleWords = words;
    window.KEREN_INTENTION_FLOW?.setWords(visibleWords);
    wall.classList.remove("is-demo");
    wall.classList.toggle("is-empty", !visibleWords.length);
    if (!visibleWords.length) {
      return;
    }
    const colorFamilies = ["ink", "cobalt", "ink", "ink", "ink", "cobalt", "ink", "fuchsia", "ink", "ink", "cobalt", "ink"];
    visibleWords.forEach((entry, index) => {
      const word = document.createElement("span");
      word.className = "group-word";
      const value = typeof entry === "string" ? entry : entry.word;
      const lengthClass = value.length > 13 ? "phrase-long" : value.length > 7 ? "phrase-medium" : "phrase-short";
      word.classList.add(lengthClass, `word-${colorFamilies[index % colorFamilies.length]}`);
      word.textContent = value;
      if (value.length > 52) word.classList.add("phrase-spacious");
      word.style.setProperty("--word-index", String(index));
      word.style.setProperty("--word-tilt", `${[-2.4, 1.5, -0.8, 2.2, -1.3, 0.7][index % 6]}deg`);
      word.style.setProperty("--word-tilt-back", `${[1.1, -0.8, 0.5, -1.2, 0.8, -0.4][index % 6]}deg`);
      word.style.setProperty("--word-rise", `${[3, -4, 5, -2, 4, -3][index % 6]}px`);
      word.style.setProperty("--word-drift", `${10 + (index % 6) * 2}s`);
      word.style.animationDelay = `${Math.min(index * 45, 720)}ms, ${-(index % 7) * 1.3}s`;
      cloud.appendChild(word);
    });
  }

  const intentionPauseButton = document.getElementById("toggleIntentionMotion");
  intentionPauseButton.addEventListener("click", () => {
    const paused = intentionPauseButton.getAttribute("aria-pressed") !== "true";
    intentionPauseButton.setAttribute("aria-pressed", String(paused));
    intentionPauseButton.textContent = paused ? "להמשיך את תנועת הכוונות" : "לעצור את תנועת הכוונות";
    window.KEREN_INTENTION_FLOW?.setPaused(paused);
  });
  if (facilitatorToken) {
    const consentButton = document.createElement("button");
    consentButton.type = "button";
    consentButton.className = "secondary-button";
    consentButton.textContent = "כוונות שאושרו להמשך יצירה";
    intentionPauseButton.after(consentButton);

    const consentDialog = document.createElement("dialog");
    consentDialog.dir = "rtl";
    consentDialog.style.cssText = "width:min(34rem,90vw);max-height:80vh;padding:1.25rem;border-radius:1rem;color:#171614;background:#f5eedf";
    const heading = document.createElement("h2");
    heading.id = "intentionConsentHeading";
    heading.textContent = consentButton.textContent;
    consentDialog.setAttribute("aria-labelledby", heading.id);
    const message = document.createElement("p");
    message.setAttribute("role", "status");
    const list = document.createElement("ul");
    const close = document.createElement("button");
    close.type = "button";
    close.className = "secondary-button";
    close.textContent = "סגירה";
    close.addEventListener("click", () => consentDialog.close());
    const download = document.createElement("button");
    download.type = "button";
    download.className = "secondary-button";
    download.textContent = "להוריד כוונות שאושרו";
    download.disabled = true;
    let approvedIntentions = [];
    const date = new Intl.DateTimeFormat("he-IL", { dateStyle: "short", timeZone: "Asia/Jerusalem" });
    const formatIntention = intention => `${date.format(new Date(intention.consentedAt))} · ${intention.word}`;
    download.addEventListener("click", () => {
      if (!approvedIntentions.length) return;
      const documentText = ["כוונות שאושרו להמשך יצירה", "", ...approvedIntentions.map(formatIntention)].join("\n");
      const url = URL.createObjectURL(new Blob(["\uFEFF", documentText], { type: "text/plain;charset=utf-8" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = "קמה-איתי-כוונות-שאושרו.txt";
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    });
    consentDialog.append(heading, message, list, download, close);
    document.body.append(consentDialog);

    consentButton.addEventListener("click", async () => {
      list.replaceChildren();
      approvedIntentions = [];
      download.disabled = true;
      message.textContent = "טוענת כוונות שאושרו…";
      consentDialog.showModal();
      try {
        const response = await fetch(apiUrl("/api/intention-consents"), {
          headers: { Authorization: `Bearer ${facilitatorToken}` },
          cache: "no-store"
        });
        if (!response.ok) throw new Error("Consent list unavailable");
        const { intentions } = await response.json();
        message.textContent = intentions.length
          ? "הכוונות האחרונות שקיבלו אישור לשימוש בעילום שם במועדון ובשגרת הבוקר."
          : "עדיין אין כוונות שאושרו להמשך יצירה.";
        for (const intention of intentions) {
          const item = document.createElement("li");
          item.textContent = formatIntention(intention);
          list.append(item);
        }
        approvedIntentions = intentions;
        download.disabled = !approvedIntentions.length;
      } catch (_) {
        message.textContent = "רשימת הכוונות אינה זמינה כרגע. סגרי ופתחי שוב כדי לנסות מחדש.";
      }
    });
  }

  async function refreshGroupWords() {
    try {
      const response = await fetch(apiUrl("/api/focus-words"), { cache: "no-store" });
      if (!response.ok) throw new Error("No live endpoint");
      const payload = await response.json();
      renderGroupWords(Array.isArray(payload.words) ? payload.words : []);
    } catch (_) {
      renderGroupWords(readLocalGroupWords());
    }
  }
  window.addEventListener("storage", (event) => {
    if (event.key === PARTICIPANT_WORDS_KEY) refreshGroupWords();
  });
  if ("BroadcastChannel" in window) {
    const focusChannel = new BroadcastChannel("kerenMorningClubFocusWall");
    focusChannel.addEventListener("message", refreshGroupWords);
  }
  refreshGroupWords();
  window.setInterval(refreshGroupWords, 3000);

  let sceneSyncQueue = Promise.resolve();
  let resettingMorning = false;
  let desiredScene = null;
  let sceneSyncRunning = false;
  let sceneSyncRetry = null;
  const syncStatus = document.createElement('p');
  syncStatus.id = 'facilitatorSyncStatus';
  syncStatus.setAttribute('role', 'status');
  syncStatus.className = 'sr-only';
  document.querySelector('.site-header, header')?.append(syncStatus);
  function showSyncStatus(text, kind = 'pending') {
    syncStatus.textContent = text;
    syncStatus.dataset.kind = kind;
    syncStatus.style.color = kind === 'error' ? '#b82c49' : 'inherit';
  }
  if (!facilitatorToken && !isLocalPreview) showSyncStatus('מסך תצוגה בלבד. כדי שהמשתתפות יעברו איתך, פתחי את קישור המנחה האישי.', 'error');
  function flushFacilitatorScene() {
    if (sceneSyncRunning || !desiredScene || resettingMorning) return sceneSyncQueue;
    sceneSyncQueue = performSceneSync();
    return sceneSyncQueue;
  }
  async function performSceneSync() {
    sceneSyncRunning = true;
    clearTimeout(sceneSyncRetry);
    try {
      while (desiredScene) {
        const sceneId = desiredScene;
        showSyncStatus('מסנכרנת את השלב למשתתפות…');
        const response = await fetch(apiUrl('/api/session-state'), {
          method: 'POST',
          headers: {'Content-Type':'application/json', ...(facilitatorToken ? {Authorization:`Bearer ${facilitatorToken}`} : {})},
          body: JSON.stringify({sceneId}),
          signal: AbortSignal.timeout(8000)
        });
        if (!response.ok) throw new Error(response.status === 401 ? 'authorization' : 'connection');
        const confirmed = await response.json();
        if (confirmed.sceneId !== sceneId) throw new Error('confirmation');
        if (desiredScene === sceneId) {
          desiredScene = null;
          showSyncStatus('מחוברת למשתתפות · השלב מסונכרן', 'success');
        }
      }
    } catch (error) {
      showSyncStatus(error.message === 'authorization'
        ? 'חיבור המנחה לא אושר. פתחי את קישור המנחה האישי.'
        : 'השלב עדיין לא הסתנכרן. מתחברת מחדש אוטומטית…', 'error');
      if (error.message !== 'authorization') sceneSyncRetry = setTimeout(flushFacilitatorScene, 2000);
    } finally {
      sceneSyncRunning = false;
    }
  }
  function syncFacilitatorScene(sceneId) {
    if (resettingMorning || (!facilitatorToken && !isLocalPreview)) return Promise.resolve();
    desiredScene = sceneId;
    return flushFacilitatorScene();
  }
  window.addEventListener('online', () => syncFacilitatorScene(scenes[currentScene].dataset.sceneId));
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') syncFacilitatorScene(scenes[currentScene].dataset.sceneId);
  });



  const supplementLibrary = Array.isArray(window.KEREN_SUPPLEMENTS) ? window.KEREN_SUPPLEMENTS : [];
  const supplementRiver = document.getElementById("supplementRiver");
  const supplementIntentInput = document.getElementById("supplementIntentInput");
  const supplementContextLabel = document.getElementById("supplementContextLabel");
  const supplementThemes = [...new Set(supplementLibrary.map((item) => item.category))];
  const intentionFamilies = [
    { category: "אהבה ורכות", words: ["אהבה", "רכות", "חמלה", "לב", "עדינות"] },
    { category: "קול וגבולות", words: ["קול", "ביטוי", "גבול", "אמת", "נאמנות", "אישור"] },
    { category: "אמון ושקט", words: ["אמון", "שקט", "סבלנות", "התמסרות", "ודאות"] },
    { category: "יצירה ותנועה", words: ["אומץ", "יצירה", "תנועה", "התחלה", "פעולה", "לידה"] },
    { category: "גוף ונשימה", words: ["גוף", "נשימה", "מנוחה", "ביטחון", "בריאות"] },
    { category: "שחרור", words: ["שחרור", "להרפות", "פחות", "לשחרר", "פירוק"] },
    { category: "כוונה ובהירות", words: ["כוונה", "בהירות", "מיקוד", "דיוק", "כיוון"] },
    { category: "רגש והסכמה", words: ["רגש", "פחד", "כאב", "כעס", "הסכמה"] },
    { category: "זהות ונוכחות", words: ["נוכחות", "זהות", "עצמי", "להיות", "ערך"] },
    { category: "קשר ושייכות", words: ["קשר", "שייכות", "יחד", "קהילה", "משפחה"] }
  ];

  function normalizeHebrew(value) {
    return String(value || "").toLowerCase().normalize("NFD").replace(/[\u0591-\u05c7]/g, "").replace(/[^\u05d0-\u05ea\s]/g, " ").replace(/\s+/g, " ").trim();
  }

  function supplementScore(item, query) {
    const normalized = normalizeHebrew(query);
    if (!normalized) return 1;
    const haystack = normalizeHebrew(`${item.category} ${item.text}`);
    const tokens = normalized.split(" ").filter((token) => token.length > 1);
    let score = tokens.reduce((sum, token) => sum + (haystack.includes(token) ? 8 : 0), 0);
    intentionFamilies.forEach((family) => {
      if (family.words.some((word) => normalized.includes(normalizeHebrew(word))) && item.category === family.category) score += 12;
    });
    return score;
  }

  function selectSupplements(query) {
    if (!query) return supplementLibrary.slice(0, 64);
    const normalizedQuery = normalizeHebrew(query);
    const inspirationThemes = window.KAMA_INSPIRATION_THEMES || [];
    const exactTheme = inspirationThemes.find(theme => normalizeHebrew(theme.title) === normalizedQuery);
    const newThemes = inspirationThemes.filter(theme => ["energy-gentle-start", "self-intimacy", "social-ease"].includes(theme.id));
    const rankedNewThemes = newThemes.map(theme => ({ theme, score: theme.keywords.reduce((sum, word) => sum + (normalizedQuery.includes(normalizeHebrew(word)) ? word.length + 7 : 0), 0) })).sort((a, b) => b.score - a.score);
    const matchedTheme = exactTheme || (rankedNewThemes[0]?.score > 0 ? rankedNewThemes[0].theme : null);
    if (matchedTheme) return matchedTheme.items.map((text, index) => ({ id: `inspiration-${matchedTheme.id}-${index}`, category: matchedTheme.title, text }));
    const scored = supplementLibrary.map((item) => ({ item, score: supplementScore(item, query) })).sort((a, b) => b.score - a.score || a.item.id - b.item.id);
    const strong = scored.filter((entry) => entry.score > 0).slice(0, 64).map((entry) => entry.item);
    return strong.length >= 16 ? strong : scored.slice(0, 48).map((entry) => entry.item);
  }

  function renderSupplementRiver(query = "") {
    const selected = selectSupplements(query);
    supplementRiver.replaceChildren();
    const laneCount = 4;
    for (let laneIndex = 0; laneIndex < laneCount; laneIndex += 1) {
      const lane = document.createElement("div");
      lane.className = `supplement-lane lane-${laneIndex + 1}`;
      const track = document.createElement("div");
      track.className = "supplement-track";
      const laneItems = selected.filter((_, index) => index % laneCount === laneIndex).slice(0, 12);
      [...laneItems, ...laneItems].forEach((item, index) => {
        const phrase = document.createElement("span");
        phrase.textContent = item.text;
        if (index >= laneItems.length) phrase.setAttribute("aria-hidden", "true");
        track.appendChild(phrase);
      });
      lane.appendChild(track);
      supplementRiver.appendChild(lane);
    }
    const strongMatches = query ? selected.filter((item) => supplementScore(item, query) > 0).length : supplementLibrary.length;
    supplementContextLabel.textContent = query
      ? `זרם לפי „${query}” · ${strongMatches} תוספים קרובים מתוך ${supplementLibrary.length} במאגר. בקישור המשתתפות פתוחה גם השראה אישית.`
      : `${supplementLibrary.length} תוספי התודעה של קרן נעים עכשיו כהשראה. מי שרוצה יכולה לפתוח בקישור המשתתפות השראה אישית ולכתוב במחברת.`;
  }

  document.getElementById("supplementIntentForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const query = supplementIntentInput.value.trim();
    state.supplement = query;
    saveState();
    renderSupplementRiver(query);
  });
  document.getElementById("drawSupplementTheme").addEventListener("click", () => {
    const theme = supplementThemes[Math.floor(Math.random() * supplementThemes.length)] || "";
    supplementIntentInput.value = theme;
    state.supplement = theme;
    saveState();
    renderSupplementRiver(theme);
  });
  supplementIntentInput.value = state.supplement || "";
  renderSupplementRiver(state.supplement || "");

  const fruitField = document.getElementById("fruitField");
  const gratitudeFruits = [
    ["🍎", "תפוח"], ["🍊", "תפוז"], ["🍋", "לימון"], ["🍐", "אגס"], ["🍑", "אפרסק"],
    ["🍓", "תות"], ["🍒", "דובדבנים"], ["🫐", "אוכמניות"]
  ];
  gratitudeFruits.forEach(([symbol, name], index) => {
    const fruitMark = document.createElement("span");
    fruitMark.className = "fruit-button timed-fruit";
    fruitMark.dataset.fruit = String(index + 1);
    fruitMark.setAttribute("aria-label", `${name}, מסמן שעברו עוד 45 שניות`);
    fruitMark.setAttribute("role", "img");
    const fruit = document.createElement("span");
    fruit.textContent = symbol;
    fruit.setAttribute("aria-hidden", "true");
    fruitMark.appendChild(fruit);
    fruitField.appendChild(fruitMark);
  });
  const gratitudeDuration = 360;
  gratitudeMusic=document.getElementById('gratitudeMusic');gratitudeMusic.volume=.22;
  const gratitudeMusicToggle=document.getElementById('gratitudeMusicToggle');
  function updateGratitudeMusicButton(){const playing=!gratitudeMusic.paused;if(!playing)document.getElementById('gratitudeMusicStatus').textContent='';gratitudeMusicToggle.setAttribute('aria-pressed',String(playing));gratitudeMusicToggle.textContent=playing?'לעצור מוזיקה':'מוזיקה';}
  async function playGratitudeMusic(){
    gratitudeMusic.currentTime=0;
    try{await resumeMedia(gratitudeMusic);if(gratitudeMusic.paused){gratitudeMusicEnabled=false;updateGratitudeMusicButton();document.getElementById('gratitudeMusicStatus').textContent='נבחר שקט. אפשר לבחור כלי בכל רגע.';return;}updateGratitudeMusicButton();document.getElementById('gratitudeMusicStatus').textContent='';}catch(_){gratitudeMusicEnabled=false;document.getElementById('gratitudeMusicStatus').textContent='המוזיקה לא נפתחה. אפשר להמשיך בשקט או לנסות שוב.';}
  }
  gratitudeMusicToggle.addEventListener('click',()=>{if(!gratitudeMusic.paused){gratitudeMusicEnabled=false;fadeMedia(gratitudeMusic);}else{gratitudeMusicEnabled=true;playGratitudeMusic();}});
  gratitudeMusic.addEventListener('play',updateGratitudeMusicButton);gratitudeMusic.addEventListener('pause',updateGratitudeMusicButton);
  gratitudeMusic.addEventListener('ended',()=>{gratitudeMusicEnabled=false;updateGratitudeMusicButton();document.getElementById('gratitudeMusicStatus').textContent='שש דקות המוזיקה הושלמו.';});
  let gratitudeRemaining = Math.min(gratitudeDuration, Math.max(0, Number(state.gratitudeRemaining ?? gratitudeDuration)));
  let gratitudeRunning = false;
  let gratitudeDeadline = 0;
  if (state.gratitudeRunning) {
    state.gratitudeRunning = false;
    saveState();
  }
  function renderGratitudeTimer() {
    const elapsed = gratitudeDuration - gratitudeRemaining;
    const ripeCount = Math.min(gratitudeFruits.length, Math.floor(elapsed / 45));
    document.querySelectorAll(".timed-fruit").forEach((fruit, index) => fruit.classList.toggle("is-picked", index < ripeCount));
    document.getElementById("gratitudeTimerReadout").textContent = `${String(Math.floor(gratitudeRemaining / 60)).padStart(2, "0")}:${String(gratitudeRemaining % 60).padStart(2, "0")}`;
    document.getElementById("gratitudeTimerToggle").textContent = gratitudeRunning ? "לעצור לרגע" : gratitudeRemaining === gratitudeDuration ? "להתחיל את זמן ההודיות" : gratitudeRemaining === 0 ? "הזמן הושלם" : "להמשיך לכתוב";
    document.getElementById("gratitudeTimeNote").textContent = gratitudeRemaining === 0
      ? "שש דקות הכתיבה הושלמו. אין צורך לספור כמה יצא, רק להניח לעט ולתת לתודה להישאר בגוף."
      : ripeCount === 0
        ? `אין מספר שצריך להגיע אליו. הפרי הראשון יבשיל בעוד ${Math.max(0,45-elapsed)} שניות.`
        : `${ripeCount} פירות הבשילו כסימני זמן, והיד ממשיכה לכתוב בלי לספור הודיות.`;
  }
  function stopGratitudeTimer() {
    gratitudeRunning = false;
    if(gratitudeMusic&&!gratitudeMusic.paused)fadeMedia(gratitudeMusic);
    if (gratitudeTimerInterval) window.clearInterval(gratitudeTimerInterval);
    gratitudeTimerInterval = null;
    activeTimerStop = null;
    state.gratitudeRemaining = gratitudeRemaining;
    state.gratitudeRunning = false;
    saveState();
    renderGratitudeTimer();
  }
  document.getElementById("gratitudeTimerToggle").addEventListener("click", () => {
    if (gratitudeRunning || gratitudeRemaining === 0) return stopGratitudeTimer();
    gratitudeRunning = true;
    gratitudeDeadline = Date.now() + gratitudeRemaining * 1000;
    if(gratitudeMusicEnabled&&gratitudeMusic.paused)playGratitudeMusic();
    activeTimerStop = stopGratitudeTimer;
    state.gratitudeRunning = true;
    saveState();
    renderGratitudeTimer();
    gratitudeTimerInterval = window.setInterval(() => {
      gratitudeRemaining = Math.max(0, Math.ceil((gratitudeDeadline - Date.now()) / 1000));
      state.gratitudeRemaining = gratitudeRemaining;
      saveState();
      if (gratitudeRemaining === 0) { stopGratitudeTimer(); stopSound(); stopGuideAudio(); }
      else renderGratitudeTimer();
    }, 1000);
  });
  document.getElementById("gratitudeTimerReset").addEventListener("click", () => {
    stopGratitudeTimer();
    fadeMedia(gratitudeMusic,true);
    gratitudeRemaining = gratitudeDuration;
    state.gratitudeRemaining = gratitudeDuration;
    saveState();
    renderGratitudeTimer();
  });
  document.querySelector('.timed-harvest').addEventListener('kama:gratitude-color',()=>{
    if(scenes[currentScene]?.dataset.sceneId!=='gratitude-practice')return;
    gratitudeMusicEnabled=true;
    if(gratitudeRunning)playGratitudeMusic();
    else {if(gratitudeRemaining<=0){gratitudeRemaining=gratitudeDuration;state.gratitudeRemaining=gratitudeDuration;}document.getElementById('gratitudeTimerToggle').click();}
  });
  renderGratitudeTimer();

  const protectionField = document.querySelector(".protection-field");
  const protectionHold = document.getElementById("protectionHold");
  const protectionGuideTrack=document.querySelector('.protection-scene [data-guide-player] audio');
  let protectionPlayheadFrame=0;
  const protectionCueProgress=(time,start,end)=>Math.min(1,Math.max(0,(time-start)/(end-start)));
  function syncProtectionPlayhead(){
    if(protectionField.dataset.protectionPlayhead!=='true')return;
    const t=protectionGuideTrack.currentTime;
    const isNatureGuide = protectionGuideTrack.getAttribute("src") === "assets/audio/protection-voice-piano.mp3";
    const [heartStart, growthStart, bubbleStart, bubbleEnd, merkabaStart, merkabaEnd] = isNatureGuide
      ? [40, 52.5, 71.18, 101.26, 116.79, 132.2]
      : [34.7, 48, 71.4, 106.3, 109, 125];
    const bubble = t < bubbleStart
      ? protectionCueProgress(t, growthStart, bubbleStart) * .36
      : .36 + protectionCueProgress(t, bubbleStart, bubbleEnd) * .64;
    const merkaba = protectionCueProgress(t, merkabaStart, merkabaEnd);
    protectionField.style.setProperty('--bubble-progress',bubble.toFixed(4));
    protectionField.style.setProperty('--merkaba-progress',merkaba.toFixed(4));
    protectionField.style.setProperty('--heart-progress',protectionCueProgress(t,heartStart,growthStart).toFixed(4));
    const layers=merkaba>0?2:bubble>=.999?1:0;
    if(state.protectionLayers!==layers){state.protectionLayers=layers;saveState();renderProtection();}
    protectionHold.disabled=!protectionGuideTrack.paused&&!protectionGuideTrack.ended;
    document.getElementById('protectionStatus').textContent=t<heartStart?'נוחתות בגוף ומפנות מקום לאור':t<bubbleStart?'נקודת האור מתרחבת בתוך הגוף':t<merkabaStart?'בועת האור נבנית סביב הגוף':t<merkabaEnd?'מרכבת האור נפרסת סביב הבועה':'שתי שכבות האור נוכחות';
  }
  function beginProtectionPlayhead(){
    protectionField.dataset.protectionPlayhead='true';
    cancelAnimationFrame(protectionPlayheadFrame);
    const tick=()=>{syncProtectionPlayhead();if(!protectionGuideTrack.paused&&!protectionGuideTrack.ended)protectionPlayheadFrame=requestAnimationFrame(tick);};tick();
  }
  protectionGuideTrack.addEventListener('play',beginProtectionPlayhead);
  ['timeupdate','seeking','seeked','loadedmetadata'].forEach(type=>protectionGuideTrack.addEventListener(type,syncProtectionPlayhead));
  ['pause','ended'].forEach(type=>protectionGuideTrack.addEventListener(type,()=>{cancelAnimationFrame(protectionPlayheadFrame);syncProtectionPlayhead();protectionHold.disabled=false;}));
  function advanceProtection() {
    protectionField.removeAttribute('data-protection-playhead');
    ['--bubble-progress','--merkaba-progress','--heart-progress'].forEach(key=>protectionField.style.removeProperty(key));
    if (state.protectionLayers >= 2) state.protectionLayers = 0;
    else state.protectionLayers += 1;
    saveState();
    renderProtection();
    if (state.protectionLayers > 0) {
      showToast(state.protectionLayers === 1 ? "שכבה ראשונה נפתחה." : "שתי שכבות האור נוכחות.");
    }
  }
  function renderProtection() {
    protectionField.classList.toggle("has-one", state.protectionLayers >= 1);
    protectionField.classList.toggle("has-two", state.protectionLayers >= 2);
    const status = state.protectionLayers === 0 ? "בועת האור מחכה" : state.protectionLayers === 1 ? "בועת האור נוכחת. מרכבת האור מחכה" : "שתי שכבות האור נוכחות";
    document.getElementById("protectionStatus").textContent = status;
    protectionHold.querySelector("span").textContent = state.protectionLayers === 0
      ? "להפעיל את בועת האור"
      : state.protectionLayers === 1
        ? "להפעיל את מרכבת האור"
        : "להתחיל את ההגנה מחדש";
  }
  function beginHold(event) {
    event.preventDefault();
    if (holdTimer || event.repeat) return;
    holdCompleted = false;
    holdTimer = window.setTimeout(() => {
      holdCompleted = true;
      advanceProtection();
    }, 1400);
  }
  function cancelHold() { if (holdTimer) window.clearTimeout(holdTimer); holdTimer = null; }
  ["pointerdown", "keydown"].forEach((name) => protectionHold.addEventListener(name, (event) => {
    if (name === "keydown" && !["Enter", " "].includes(event.key)) return;
    beginHold(event);
  }));
  ["pointerup", "pointerleave", "pointercancel", "keyup"].forEach((name) => protectionHold.addEventListener(name, cancelHold));
  protectionHold.addEventListener("click", () => {
    if (!holdCompleted) advanceProtection();
    holdCompleted = false;
  });
  renderProtection();

  function stopGuideAudio() {
    if (!activeGuideAudio) return;
    const activePanel = activeGuideAudio.closest("[data-guide-player]");
    if (activePanel?.closest(".shower-scene")) {
      document.querySelector(".body-scan")?.classList.remove("is-scanning");
      const scanButton = document.getElementById("scanToggle");
      if (scanButton) {
        scanButton.setAttribute("aria-pressed", "false");
        scanButton.textContent = "להתחיל את המקלחת הפנימית";
      }
    }
    if (activePanel?.closest(".protection-scene")) protectionField.classList.add("is-guide-paused");
    fadeMedia(activeGuideAudio);
    document.querySelectorAll("[data-guide-player]").forEach((panel) => {
      const button = panel.querySelector(".voice-guide-button");
      if (!button) return;
      button.setAttribute("aria-pressed", "false");
      button.querySelector("span").textContent = "▶";
    });
    activeGuideAudio = null;
  }

  document.querySelectorAll("[data-guide-player]").forEach(async (panel) => {
    const button = panel.querySelector(".voice-guide-button");
    const audio = panel.querySelector("audio");
    const status = button.querySelector("small");
    const isProtection = audio === protectionGuideTrack;
    const choices = Array.from(panel.querySelectorAll(isProtection ? "[data-protection-guide]" : "[data-shower-guide]"));
    const choiceId = choice => isProtection ? choice.dataset.protectionGuide : choice.dataset.showerGuide;
    const guideSources = isProtection ? {
      original: panel.dataset.audioSrc,
      "nature-piano": "assets/audio/protection-voice-piano.mp3"
    } : {
      original: "assets/audio/02-מקלחת-פנימית-DASHBOARD-MIX.mp3",
      "three-washes": "assets/audio/inner-shower-three-washes-guitar-v1.mp3",
      "cello-marimba": "assets/audio/inner-shower-cello-marimba-v2.mp3"
    };
    const guideChoiceKey = `kerenMorning${isProtection ? "Protection" : "Shower"}Guide:${roomId}`;
    let guideChoice = "original";
    if (choices.length) {
      try {
        const saved = localStorage.getItem(guideChoiceKey);
        if (Object.hasOwn(guideSources, saved)) guideChoice = saved;
      } catch (_) {}
      panel.dataset.audioSrc = guideSources[guideChoice];
      renderGuideChoices();
    }
    function renderGuideChoices() {
      const playing = !audio.paused && !audio.ended;
      choices.forEach(choice => {
        const selected = choiceId(choice) === guideChoice;
        const active = selected && playing;
        const labels = { original: "ההנחיה הקלאסית", "cello-marimba": "ההנחיה עם צ׳לו ומרימבה" };
        const label = labels[choiceId(choice)] || "ההנחיה הנוספת";
        choice.setAttribute("aria-pressed", String(active));
        choice.setAttribute("aria-label", `${active ? "להשהות את" : "להשמיע את"} ${label}${isProtection ? " לשמירה עליי" : ""}`);
        choice.querySelector("span").textContent = active ? "Ⅱ" : "▶";
      });
    }
    ["play", "pause", "ended", "error"].forEach(type => audio.addEventListener(type, renderGuideChoices));
    panel.querySelector(".shower-record-link")?.addEventListener("click", () => {
      if (activeGuideAudio === audio) stopGuideAudio();
    });
    const showerStatus = panel.querySelector("[data-shower-status]");
    if (showerStatus) new MutationObserver(() => {
      showerStatus.textContent = status.textContent;
    }).observe(status, { childList: true, characterData: true, subtree: true });
    const source = panel.dataset.audioSrc;
    try {
      const response = await fetch(source, { method: "HEAD", cache: "no-store" });
      if (!response.ok && !choices.length) return;
      if (response.ok) {
        audio.src = source;
        button.disabled = false;
        status.textContent = "הקול והמוזיקה מוכנים";
      } else {
        status.textContent = "ההקלטה לא נטענה. אפשר לבחור הקלטה אחרת";
      }
    } catch (_) {}

    button.addEventListener("click", async () => {
      if (audio.paused) {
        stopGuideAudio();
        try {
          await resumeMedia(audio);
          activeGuideAudio = audio;
          button.setAttribute("aria-pressed", "true");
          button.querySelector("span").textContent = "Ⅱ";
          status.textContent = "קרן מחזיקה עכשיו את המרחב";
          if (panel.closest(".protection-scene")) {
            protectionField.classList.remove("is-guide-paused");
            beginProtectionPlayhead();
          }
          if (panel.closest(".shower-scene")) {
            document.querySelector(".body-scan")?.classList.add("is-scanning");
            const scanButton = document.getElementById("scanToggle");
            if (scanButton) {
              scanButton.setAttribute("aria-pressed", "true");
              scanButton.textContent = "לעצור את תנועת המים";
            }
          }
        } catch (_) {
          status.textContent = "ההקלטה לא הצליחה להיפתח";
          if (choices.length) {
            renderGuideChoices();
            showToast("ההנחיה לא נפתחה. לחצי שוב על הצבע להפעלה.");
          }
        }
      } else {
        stopGuideAudio();
        status.textContent = "הקול והמוזיקה מוכנים";
      }
    });
    audio.addEventListener("timeupdate", () => { if (audio.duration && audio.duration - audio.currentTime <= 1.2) fadeMedia(audio); });
    audio.addEventListener("ended", () => {
      stopGuideAudio();
      status.textContent = "אפשר להפעיל שוב";
    });
    audio.addEventListener("error", () => {
      button.disabled = true;
      status.textContent = "ההקלטה לא נטענה";
    });
    choices.forEach(choice => {
      choice.disabled = false;
      choice.addEventListener("click", async () => {
        const next = choiceId(choice);
        if (next === guideChoice && !button.disabled) { button.click(); return; }
        choices.forEach(item => item.disabled = true);
        const wasDisabled = button.disabled;
        button.disabled = true;
        status.textContent = "בודקת את ההקלטה שנבחרה";
        try {
          const response = await fetch(guideSources[next], { method: "HEAD", cache: "no-store" });
          if (!response.ok) throw new Error("missing guide");
          if (activeGuideAudio === audio) stopGuideAudio();
          // A pause also leaves a fade pending. Wait for either kind of fade
          // before replacing the source, so it cannot stop the next recording.
          if (mediaFades.has(audio)) {
            await new Promise(resolve => {
              const wait = window.setInterval(() => {
                if (!mediaFades.has(audio)) { window.clearInterval(wait); resolve(); }
              }, 40);
            });
          }
          if (isProtection && !panel.closest(".scene")?.classList.contains("is-active")) return;
          audio.pause();
          audio.src = guideSources[next];
          audio.load();
          panel.dataset.audioSrc = guideSources[next];
          guideChoice = next;
          renderGuideChoices();
          try { localStorage.setItem(guideChoiceKey, next); } catch (_) {}
          button.setAttribute("aria-pressed", "false");
          button.querySelector("span").textContent = "▶";
          button.disabled = false;
          status.textContent = "הקול והמוזיקה מוכנים";
          button.click();
        } catch (_) {
          button.disabled = wasDisabled;
          status.textContent = "ההקלטה שבחרת לא נטענה. אפשר לנסות שוב או להפעיל את הקיימת";
          const accessibleStatus = panel.querySelector("[data-shower-status]");
          if (accessibleStatus) accessibleStatus.textContent = status.textContent;
          showToast("ההנחיה לא נטענה. אפשר לנסות שוב או לבחור בצבע השני.");
        } finally {
          choices.forEach(item => item.disabled = false);
        }
      });
    });
  });

  const scanToggle = document.getElementById("scanToggle");
  const bodyScan = document.querySelector(".body-scan");
  scanToggle.addEventListener("click", () => {
    const isRunning = bodyScan.classList.toggle("is-scanning");
    scanToggle.setAttribute("aria-pressed", String(isRunning));
    scanToggle.textContent = isRunning ? "לעצור את תנועת המים" : "להמשיך את המקלחת הפנימית";
  });



  let lastMovementSignature = null;
  function renderMovementField(movements = []) {
    const actual = Array.isArray(movements)
      ? movements.filter((item) => item?.entryPhrase && item?.exitPhrase)
      : [];
    const wall = document.getElementById("movementShareWall");
    if (!wall) return;
    const content = document.getElementById("movementFlowContent");
    if (!content) return;
    const signature = JSON.stringify(actual.map(item => [item.entryPhrase, item.exitPhrase]));
    if (signature === lastMovementSignature) return;
    lastMovementSignature = signature;
    const occurrences = new Map();
    const words = actual.flatMap(({entryPhrase, exitPhrase}) => {
      const pair = JSON.stringify([entryPhrase, exitPhrase]);
      const occurrence = (occurrences.get(pair) || 0) + 1;
      occurrences.set(pair, occurrence);
      return [`נִכְנַסְתִּי עִם ${entryPhrase}`, `אֲנִי יוֹצֵאת עִם ${exitPhrase}`].map((word, index) => ({
        word, id: JSON.stringify([pair, occurrence, index]),
        pairId: JSON.stringify([pair, occurrence]), phase: index === 0 ? "entry" : "exit"
      }));
    });
    window.dispatchEvent(new CustomEvent("movement-voice-words", { detail: words }));
    wall.dataset.density = actual.length > 18 ? "many" : actual.length > 8 ? "medium" : "few";
    document.getElementById("movementShareCount").textContent = actual.length === 1 ? "שיתוף אחד בחדר" : actual.length ? `${actual.length} שיתופים בחדר` : "";
    if (!actual.length) {
      content.replaceChildren();
      const waiting = document.createElement("p");
      waiting.className = "movement-field-empty";
      waiting.textContent = "השיתופים יופיעו כאן אחרי שהמשתתפות ישלחו אותם.";
      content.appendChild(waiting);
    }
    content.querySelector(".movement-field-empty")?.remove();
    while (content.children.length > actual.length) content.lastElementChild.remove();
    actual.forEach((item, index) => {
      const previous = content.children[index];
      const entryText = `נכנסתי עם ${item.entryPhrase}`;
      const exitText = `אני יוצאת עם ${item.exitPhrase}`;
      if (previous?.firstElementChild?.textContent === entryText &&
          previous?.lastElementChild?.textContent === exitText) return;
      const pair = document.createElement("div");
      pair.className = "movement-share";
      pair.setAttribute("role", "listitem");
      const entry = document.createElement("span");
      entry.className = "movement-entry";
      entry.textContent = entryText;
      const exit = document.createElement("span");
      exit.className = "movement-exit";
      exit.textContent = exitText;
      pair.append(entry, exit);
      if (previous) previous.replaceWith(pair);
      else content.appendChild(pair);
    });
    const note = document.getElementById("movementFieldNote");
    if (note) note.textContent = actual.length
      ? `${actual.length} תנועות אנונימיות כבר נוכחות על המסך. אותו קישור נשאר פתוח לעוד משתתפות.`
      : "השיתופים יופיעו כאן אחרי שהמשתתפות ישלחו אותם. אפשר גם להישאר עם הדברים במחברת.";
  }

  function renderGroupSummary(summary) {
    renderMovementField(summary.movements);
  }

  async function refreshGroupSummary() {
    try {
      const response = await fetch(apiUrl("/api/group-summary"), { cache: "no-store" });
      if (!response.ok) throw new Error("No live summary");
      renderGroupSummary(await response.json());
    } catch (_) {
      renderGroupSummary({ sleepAverage: null, entryAverage: null, exitAverage: null, sleepCount: 0, entryCount: 0, exitCount: 0, movements: [] });
    }
  }
  refreshGroupSummary();
  window.setInterval(refreshGroupSummary, 3000);

  async function playDemoSound(type, button) {
    stopSound();
    const generation = demoSoundGeneration;
    if (button.dataset.audioSrc) {
      const audio = new Audio(button.dataset.audioSrc);
      audio.volume = .34;
      if (type === "opening") {
        const host = document.querySelector(".opening-choice-media");
        host.querySelectorAll("audio").forEach(previous => { previous.removeAttribute("id"); if(previous.paused)previous.remove(); });
        audio.id = "openingChoiceAudio";
        host.appendChild(audio);
        audio.addEventListener("pause", () => { if(audio.id !== "openingChoiceAudio")audio.remove(); });
      }
      try {
        await resumeMedia(audio);
        if (generation !== demoSoundGeneration) { fadeMedia(audio,true); return; }
        button.setAttribute("aria-pressed", "true");
        soundStop = () => {
          fadeMedia(audio, true);
        };
        audio.addEventListener("ended", () => { if (generation === demoSoundGeneration && soundStop) stopSound(); }, { once: true });
        return;
      } catch (_) {
        return showToast("הצליל לא נפתח. אפשר להמשיך את הפתיחה בשקט.");
      }
    }
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return showToast("הסאונד אינו זמין כאן. אפשר להמשיך בשקט.");
    const context = new AudioContext();
    const master = context.createGain();
    master.connect(context.destination);
    master.gain.setValueAtTime(0.0001, context.currentTime);
    master.gain.exponentialRampToValueAtTime(.09, context.currentTime + 1.1);
    master.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 8.2);
    const frequencies = type === "opening" ? [196, 293.66, 440] : [440, 329.63, 220];
    const oscillators = frequencies.map((frequency, index) => {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = index === 1 ? "sine" : "triangle";
      oscillator.frequency.value = frequency;
      gain.gain.value = .20 / (index + 1);
      oscillator.connect(gain).connect(master);
      oscillator.start(context.currentTime + index * .45);
      oscillator.stop(context.currentTime + 8.4);
      return oscillator;
    });
    button.setAttribute("aria-pressed", "true");
    soundStop = () => {
      master.gain.cancelScheduledValues(context.currentTime);
      master.gain.setTargetAtTime(0.0001, context.currentTime, .18);
      window.setTimeout(() => context.close(), 900);
      oscillators.forEach((oscillator) => { try { oscillator.stop(context.currentTime + .8); } catch (_) {} });
    };
    window.setTimeout(() => { if (soundStop) stopSound(); }, 8500);
  }
  document.querySelectorAll("[data-demo-sound]").forEach((button) => button.addEventListener("click", () => {
    if (button.getAttribute("aria-pressed") === "true") return stopSound();
    playDemoSound(button.dataset.demoSound, button);
  }));

  const closingDeckSource = window.KEREN_CLOSING_SONGS || { version: "empty", songs: [] };
  const closingSongCandidates = Array.isArray(closingDeckSource.songs) ? closingDeckSource.songs : [];
  const manualSongs = window.KEREN_YOUTUBE_LIBRARY?.songs || closingSongCandidates;
  const seenClosingSongIds = new Set();
  const closingSongs = closingSongCandidates.filter((song) => song.approved && (song.audio || /^[A-Za-z0-9_-]{11}$/.test(song.youtubeId || '')));
  const songDeck = document.getElementById("songDeck");
  const songDeckDots = document.getElementById("songDeckDots");
  const drawClosingSong = document.getElementById("drawClosingSong");
  const songDeckNote = document.getElementById("songDeckNote");
  const closingSongCard = document.getElementById("closingSongCard");
  const closingSongPlay = document.getElementById("closingSongPlay");
  const closingSongStatus = document.getElementById("closingSongStatus");
  const takeClosingSong = document.getElementById("takeClosingSong");
  const closingSongProgress = document.getElementById("closingSongProgress");
  closingSongAudio = document.getElementById("closingSongAudio");
  let songDrawing = false;
  let songSelection = 0;

  const songLibraryCards = document.getElementById("songLibraryCards");

  closingSongs.forEach((song, index) => {
    const dot = document.createElement("span");
    dot.style.setProperty("--dot-index", String(index));
    dot.dataset.songId = song.id;
    songDeckDots.appendChild(dot);
  });

  function loadClosingDeckBag() {
    const deckId = closingDeckSource.deckId || "kama-bakol-morning-cycle";
    try {
      const parsed = JSON.parse(localStorage.getItem(CLOSING_DECK_KEY));
      if (parsed && parsed.deckId === deckId && Array.isArray(parsed.remaining) && Array.isArray(parsed.used)) return parsed;
    } catch (_) {}
    return { deckId, cycle: 1, remaining: [], used: [], lastDrawnId: "" };
  }

  function saveClosingDeckBag(bag) {
    try { localStorage.setItem(CLOSING_DECK_KEY, JSON.stringify(bag)); } catch (_) {}
  }

  function randomIndex(length) {
    if (length <= 1) return 0;
    if (window.crypto?.getRandomValues) {
      const values = new Uint32Array(1);
      window.crypto.getRandomValues(values);
      return values[0] % length;
    }
    return Math.floor(Math.random() * length);
  }

  function shuffledIds(songs, excludedId = "") {
    const ids = songs.map((song) => song.id);
    for (let index = ids.length - 1; index > 0; index -= 1) {
      const swapIndex = randomIndex(index + 1);
      [ids[index], ids[swapIndex]] = [ids[swapIndex], ids[index]];
    }
    if (ids.length > 1 && ids[0] === excludedId) [ids[0], ids[1]] = [ids[1], ids[0]];
    return ids;
  }

  function reconcileClosingDeckBag() {
    const bag = loadClosingDeckBag();
    const validIds = new Set(closingSongs.map((song) => song.id));
    bag.used = bag.used.filter((id, index, values) => validIds.has(id) && values.indexOf(id) === index);
    bag.remaining = bag.remaining.filter((id, index, values) => validIds.has(id) && !bag.used.includes(id) && values.indexOf(id) === index);
    const knownIds = new Set([...bag.used, ...bag.remaining]);
    const newSongs = closingSongs.filter((song) => !knownIds.has(song.id));
    if (newSongs.length) bag.remaining.push(...shuffledIds(newSongs));
    saveClosingDeckBag(bag);
    return bag;
  }

  async function drawSongFromBag() {
    const bag = reconcileClosingDeckBag();
    if (facilitatorToken) {
      try {
        const response = await fetch(apiUrl("/api/song-deck"), {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${facilitatorToken}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            deckId: bag.deckId,
            songIds: closingSongs.map((song) => song.id),
            seedUsedIds: bag.used
          })
        });
        if (response.ok) {
          const shared = await response.json();
          const selected = closingSongs.find((song) => song.id === shared.selectedId);
          if (selected) {
            bag.cycle = Number(shared.cycle) || bag.cycle;
            bag.used = Array.isArray(shared.usedIds) ? shared.usedIds : bag.used;
            bag.remaining = Array.isArray(shared.remainingIds) ? shared.remainingIds : bag.remaining;
            bag.lastDrawnId = shared.selectedId;
            saveClosingDeckBag(bag);
            renderSongLibrary();
            return selected;
          }
        }
      } catch (_) {}
    }
    if (!bag.remaining.length && closingSongs.length) {
      bag.cycle += 1;
      bag.used = [];
      bag.remaining = shuffledIds(closingSongs, bag.lastDrawnId);
    }
    const selectedId = bag.remaining.shift();
    if (!selectedId) return null;
    bag.used.push(selectedId);
    bag.lastDrawnId = selectedId;
    saveClosingDeckBag(bag);
    renderSongLibrary();
    return closingSongs.find((song) => song.id === selectedId) || null;
  }

  const songLibrarySearch = document.getElementById('songLibrarySearch');
  const songsWithPublicLyrics = new Set(manualSongs.filter((song) => song.lyricWords?.length).map((song) => song.youtubeId)).size;
  let privateSongWordLists = {};
  let privateSongWordsRequest;

  document.getElementById('songLibraryReview').addEventListener('toggle', (event) => {
    if (!event.currentTarget.open || !facilitatorToken || privateSongWordsRequest) return;
    privateSongWordsRequest = fetch(apiUrl('/api/private-song-words'), {
      headers: { Authorization: `Bearer ${facilitatorToken}` }
    }).then(async (response) => {
      if (!response.ok) throw new Error('Private song words unavailable');
      privateSongWordLists = await response.json();
      renderSongLibrary();
    }).catch(() => { privateSongWordsRequest = undefined; });
  });

  const normaliseSongSearch = (text) => text.normalize('NFKD').toLowerCase()
    .replace(/\p{M}/gu, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

  function renderSongLibrary() {
    if (!songLibraryCards) return;
    const bag=reconcileClosingDeckBag();const remaining=new Set(bag.remaining);songDeckDots.querySelectorAll('span').forEach(dot=>dot.classList.toggle('is-used',!remaining.has(dot.dataset.songId)));
    const query = normaliseSongSearch(songLibrarySearch.value);
    const terms = query.split(' ').filter(Boolean);
    const songs = manualSongs.filter((song) => {
      if (!query || normaliseSongSearch(song.title).includes(query)) return true;
      const lyricWords = song.lyricWords || privateSongWordLists[song.youtubeId];
      return lyricWords && terms.every((term) => lyricWords.some((word) =>
        word === term || (term.length >= 3 && word.includes(term))
      ));
    });
    songLibraryCards.replaceChildren();
    songs.forEach(song=>{
      const card=document.createElement('article');card.className='song-library-card quality-חיבור';
      const number=document.createElement('small');number.textContent=String(song.playlistIndex||manualSongs.indexOf(song)+1).padStart(2,'0');
      const title=document.createElement('strong');title.textContent=song.title;
      const source=document.createElement('span');source.textContent=song.visibility==='private'?'שיר פרטי ביוטיוב · דורש התחברות לחשבון שלך':'ניגון מוטמע מתוך השירים שלי ביוטיוב';
      const choose=document.createElement('button');choose.type='button';choose.textContent='לבחור את השיר';choose.setAttribute('aria-label',`לבחור את השיר: ${song.title}`);
      choose.addEventListener('click',()=>{stopSound();renderClosingSong(song,true);});card.append(number,title,source,choose);songLibraryCards.appendChild(card);
    });
    const resultCount = songs.length === 1 ? 'תוצאה אחת' : `${songs.length} תוצאות`;
    const count = query ? `${resultCount} מתוך ${manualSongs.length} רשומות בפלייליסט` : `כל ${manualSongs.length} הרשומות בפלייליסט השירים שלי`;
    const songsWithLyricSearch = songsWithPublicLyrics + Object.keys(privateSongWordLists).length;
    document.getElementById('songLibraryCount').textContent = songsWithLyricSearch
      ? `${count} · חיפוש לפי מילים זמין ב־${songsWithLyricSearch} שירים`
      : count;
    if (!songs.length) {
      const empty = document.createElement('p');
      empty.textContent = 'לא נמצאו תוצאות. אפשר לנסות מילה אחרת או לחפש לפי שם השיר.';
      songLibraryCards.appendChild(empty);
    }
  }
  songLibrarySearch.addEventListener('input', renderSongLibrary);

  let youtubePlayer = null, youtubeReady = false, youtubeVideo = '', youtubeFade = null;
  let youtubeApiPromise = null, youtubeLoadSequence = 0, youtubeMetadataId = '';
  function ensureYoutubeApi() {
    if (window.YT?.Player) return Promise.resolve();
    if (youtubeApiPromise) return youtubeApiPromise;
    youtubeApiPromise = new Promise((resolve,reject) => {
      const previous = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => { if (typeof previous === 'function') previous(); resolve(); };
      const script = document.createElement('script');script.src='https://www.youtube.com/iframe_api';script.onerror=()=>reject(new Error('YouTube API unavailable'));document.head.appendChild(script);
    });
    return youtubeApiPromise;
  }
  function youtubeCommand(command,args=[]) {
    if (youtubeReady && typeof youtubePlayer?.[command] === 'function') youtubePlayer[command](...args);
  }
  function stopYoutube() {
    if (!youtubeVideo || !youtubeReady || youtubeFade) return;
    const initial = youtubePlayer.getVolume();const started=performance.now();
    youtubeFade=setInterval(()=>{const progress=Math.min(1,(performance.now()-started)/1200);youtubePlayer.setVolume(Math.max(0,initial*(1-progress)));if(progress===1){clearInterval(youtubeFade);youtubeFade=null;youtubePlayer.pauseVideo();youtubePlayer.setVolume(initial);}},30);
  }
  function updateYoutubeMetadata() {
    if (!youtubeReady || !youtubeVideo) return;
    const info=youtubePlayer.getVideoData?.()||{};const duration=youtubePlayer.getDuration();
    closingSongStatus.dataset.youtubeState=String(youtubePlayer.getPlayerState());
    if(info.video_id)closingSongStatus.dataset.videoId=info.video_id;
    // A stale player event must never replace the user's selected song.
    if(info.video_id && info.video_id !== youtubeVideo){
      closingSongPlay.disabled=true;
      if(youtubePlayer.getPlayerState()===1)youtubePlayer.pauseVideo();
      return;
    }
    if(info.video_id===youtubeVideo)closingSongPlay.disabled=false;
    if (duration>0 && info.video_id) {
      if (youtubeMetadataId !== info.video_id) {
        youtubeMetadataId=info.video_id;
        const song=manualSongs.find(s=>s.youtubeId===info.video_id);
        if(song){takeClosingSong.href='https://www.youtube.com/watch?v='+song.youtubeId;}
        closingSongPlay.disabled=false;
        closingSongStatus.textContent='השיר שבחרת מוכן. לחצי כדי להשמיע.';
        stageDurations['closing-song']=Math.ceil(duration);delete stageTimes['closing-song'];if(stageId()==='closing-song'&&!stageTick)renderStageTimer();
      }
      const current=youtubePlayer.getCurrentTime();closingSongProgress.style.setProperty('--song-progress',`${Math.min(100,current/duration*100)}%`);
      if(duration-current<=1.2 && youtubePlayer.getPlayerState()===1)stopYoutube();
    }
  }
  setInterval(updateYoutubeMetadata,300);
  async function loadYoutube(song) {
    const sequence=++youtubeLoadSequence;
    if(youtubeFade){clearInterval(youtubeFade);youtubeFade=null;}
    youtubeVideo=song.youtubeId||'';youtubeMetadataId='';
    const oldFrame=document.getElementById('closingYoutubeFrame');
    const frame=document.createElement('div');frame.id='closingYoutubeFrame';frame.title='נגן שיר הסגירה';frame.hidden=!youtubeVideo;
    oldFrame.replaceWith(frame);
    // Each choice owns a fresh player so an unfinished older load cannot stay visible.
    if(youtubePlayer){try{youtubePlayer.pauseVideo();youtubePlayer.destroy();}catch(_){} }
    youtubePlayer=null;youtubeReady=false;
    if(!youtubeVideo)return;
    closingSongPlay.disabled=true;closingSongStatus.textContent='טוענת את השיר מתוך רשימת השירים שלך...';
    try {
      await ensureYoutubeApi();if(sequence!==youtubeLoadSequence)return;
      const cue=()=>{
        if(sequence!==youtubeLoadSequence)return;
        youtubePlayer.setVolume(100);
        youtubePlayer.cueVideoById(song.youtubeId);
        closingSongPlay.disabled=true;closingSongStatus.textContent='טוענת את השיר שבחרת...';
      };
      youtubePlayer=new YT.Player('closingYoutubeFrame',{host:'https://www.youtube.com',width:'640',height:'360',videoId:song.youtubeId,
        playerVars:{enablejsapi:1,playsinline:1,rel:0,origin:location.origin},
        events:{onReady:event=>{if(sequence!==youtubeLoadSequence){event.target.pauseVideo();return;}youtubeReady=true;cue();},onStateChange:event=>{
          if(sequence!==youtubeLoadSequence||!youtubeVideo)return;
          const playing=event.data===1;closingSongPlay.setAttribute('aria-pressed',String(playing));closingSongPlay.querySelector('.sr-only').textContent=playing?'להשהות את השיר':'להשמיע את השיר';
          if(playing)closingSongStatus.textContent='השיר מתנגן.';else if(event.data===2)closingSongStatus.textContent='השיר מושהה.';else if(event.data===0)closingSongStatus.textContent='השיר הסתיים. אפשר לצאת איתו אל היום.';
          updateYoutubeMetadata();
        },onError:event=>{if(sequence!==youtubeLoadSequence)return;closingSongPlay.disabled=true;closingSongStatus.textContent=`יוטיוב לא מאפשר כרגע לנגן את הסרטון הזה כאן (${event.data}). אפשר לבחור שיר אחר או לפתוח אותו בקישור.`;}}});
    } catch(_) {if(sequence!==youtubeLoadSequence)return;closingSongPlay.disabled=true;closingSongStatus.textContent='נגן יוטיוב לא נטען. אפשר לנסות שוב או לפתוח את השיר בקישור.';}
  }

  async function renderClosingSong(song, moveFocus = false) {
    if (!song) return;
    const selection = ++songSelection;
    if(youtubeVideo && youtubeReady && youtubePlayer.getPlayerState()===1){stopYoutube();await new Promise(resolve=>setTimeout(resolve,1250));if(selection!==songSelection)return;}
    if (!closingSongAudio.paused) {
      fadeMedia(closingSongAudio);
      await new Promise(resolve=>setTimeout(resolve,1250));
      if (selection !== songSelection) return;
    }
    state.closingSongId = song.id;
    queueMicrotask(() => {
      if (selection !== songSelection) return;
      stageDurations['closing-song'] = Math.ceil(Number(song.duration) || 180);
      delete stageTimes['closing-song'];
      if(stageId()==='closing-song'){stopStageTimer();renderStageTimer();}
    });
    saveState();
    songDeck.classList.remove("is-drawing");
    songDeck.classList.add("is-revealed");
    document.getElementById("songDeckBack").hidden = true;
    closingSongCard.hidden = false;
    drawClosingSong.hidden = true;
    document.getElementById("closingSongName").textContent = song.title;
    document.getElementById("closingSongQuality").textContent = song.quality || "שיר סגירה";
    songDeckDots.querySelectorAll("span").forEach((dot) => dot.classList.toggle("is-selected", dot.dataset.songId === song.id));

    closingSongAudio.pause();
    closingSongAudio.removeAttribute("src");
    closingSongAudio.load();
    closingSongProgress.style.setProperty("--song-progress", "0%");
    closingSongPlay.setAttribute("aria-pressed", "false");
    loadYoutube({...song,youtubeId:song.audio ? '' : song.youtubeId});
    if (song.youtubeId && !song.audio) {
      closingSongPlay.disabled = !youtubeReady;
      closingSongStatus.textContent = 'טוענת נגן יוטיוב לבחירה מתוך כל השירים שלך...';
    } else if (song.audio) {
      closingSongAudio.src = song.audio;
      closingSongPlay.disabled = false;
      closingSongStatus.textContent = "השיר מוכן. לחצי כדי להשמיע.";
    } else {
      closingSongPlay.disabled = true;
      closingSongStatus.textContent = "השיר נבחר. קובץ האודיו עדיין לא נטען.";
    }
    if (song.listenUrl) {
      takeClosingSong.href = song.listenUrl;
      takeClosingSong.hidden = false;
    } else {
      takeClosingSong.hidden = true;
    }
    if (moveFocus) {
      closingSongCard.focus({ preventScroll: true });
      window.requestAnimationFrame(() => {
        const activeScene = closingSongCard.closest(".scene");
        if (activeScene && activeScene.scrollHeight - activeScene.clientHeight > 18) {
          let cardTop = 0;
          let offsetNode = closingSongCard;
          while (offsetNode && offsetNode !== activeScene) {
            cardTop += offsetNode.offsetTop;
            offsetNode = offsetNode.offsetParent;
          }
          activeScene.scrollTop = Math.max(0, cardTop - 12);
        }
        updateScrollCue();
      });
    } else {
      window.requestAnimationFrame(updateScrollCue);
    }
  }

  if (!closingSongs.length) {
    drawClosingSong.disabled = true;
    songDeckNote.textContent = "חפיסת 12 השירים מחכה לאישור שלך ולחיבור קובצי האודיו. רק שירים מאושרים ותקינים ייכנסו להגרלה.";
  } else {
    const bag = reconcileClosingDeckBag();
    songDeckNote.textContent = `זה בוקר ${Math.min(bag.used.length + 1, closingSongs.length)} בסבב. ${bag.remaining.length} שירים חדשים עדיין מחכים בחפיסה, ושיר שכבר נשמע לא ייבחר שוב.`;
    const savedSong = closingSongs.find((song) => song.id === state.closingSongId) || manualSongs.find((song) => song.id === state.closingSongId);
    if (savedSong) renderClosingSong(savedSong);
  }
  renderSongLibrary();

  drawClosingSong.addEventListener("click", () => {
    if (songDrawing || !closingSongs.length) return;
    songDrawing = true;
    drawClosingSong.disabled = true;
    drawClosingSong.textContent = "החפיסה נפתחת";
    songDeck.classList.add("is-drawing");
    const delay = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 920;
    window.setTimeout(async () => {
      const selectedSong = await drawSongFromBag();
      renderClosingSong(selectedSong, true);
      songDrawing = false;
    }, delay);
  });

  closingSongPlay.addEventListener("click", async () => {
    if (youtubeVideo) {
      if (youtubeFade) return;
      if (closingSongPlay.getAttribute('aria-pressed') === 'true') { stopYoutube(); closingSongPlay.setAttribute('aria-pressed','false'); }
      else { youtubeCommand('setVolume',[100]); youtubeCommand('playVideo'); closingSongStatus.textContent='פותחת את הנגן. אם ההשמעה לא מתחילה, לחצי על כפתור ההפעלה שבתוכו.'; }
      return;
    }
    if (!closingSongAudio.src || closingSongPlay.disabled) return;
    if (!closingSongAudio.paused) return stopSound();
    stopSound();
    try {
      await resumeMedia(closingSongAudio);
      closingSongPlay.setAttribute("aria-pressed", "true");
      closingSongPlay.querySelector(".sr-only").textContent = "להשהות את השיר";
      closingSongStatus.textContent = "השיר מתנגן.";
    } catch (_) {
      closingSongStatus.textContent = "הניגון לא נפתח. אפשר להמשיך את הסיום בשקט.";
    }
  });

  closingSongAudio.addEventListener('loadedmetadata', () => {
    if (!Number.isFinite(closingSongAudio.duration)) return;
    stageDurations['closing-song'] = Math.ceil(closingSongAudio.duration);
    delete stageTimes['closing-song'];
    if(stageId()==='closing-song' && !stageTick) renderStageTimer();
  });
  closingSongAudio.addEventListener("timeupdate", () => {
    const progress = closingSongAudio.duration ? (closingSongAudio.currentTime / closingSongAudio.duration) * 100 : 0;
    closingSongProgress.style.setProperty("--song-progress", `${Math.min(100, progress)}%`);
  });
  closingSongAudio.addEventListener("ended", () => {
    closingSongPlay.setAttribute("aria-pressed", "false");
    closingSongPlay.querySelector(".sr-only").textContent = "להשמיע שוב את השיר";
    closingSongStatus.textContent = "השיר הסתיים. אפשר לצאת איתו אל היום.";
  });
  closingSongAudio.addEventListener("error", () => {
    closingSongPlay.disabled = true;
    closingSongStatus.textContent = "קובץ השיר לא נטען. אפשר להמשיך את הסיום בשקט.";
  });

  function finishMorning() {
    const beforeSelfie = scenes[currentScene].dataset.sceneId === "closing";
    state.skipClosingSongAfterSelfie = beforeSelfie;
    state.finishedAt = new Date().toISOString();
    state.completedModules = [1,2,3,4,5,6,7,8];
    saveState();
    updateRail();
  setScene(scenes.findIndex(scene => scene.dataset.sceneId === (beforeSelfie ? "selfie" : "whatsapp-share")));
  showToast("הבוקר הושלם. התנופה ממשיכה איתך אל היום.");
  }
  document.getElementById("finishMorning").addEventListener("click", finishMorning);


  document.getElementById("resetMorning").addEventListener("click", resetMorningRoom);

  const expandedFieldHomes = new Map();
  function closeExpandedFields() {
    for (const [panel,marker] of expandedFieldHomes) { panel.classList.remove('is-expanded-field'); marker.replaceWith(panel); }
    expandedFieldHomes.clear();document.body.classList.remove('has-expanded-field');
  }
  document.querySelectorAll('[data-field-fullscreen]').forEach((button) => {
    button.addEventListener('click', async () => {
      const target = document.getElementById(button.dataset.fieldFullscreen);
      if (!target) return;
      if(expandedFieldHomes.has(target)) return;
      closeExpandedFields();const marker=document.createComment('expanded-field-home');target.before(marker);expandedFieldHomes.set(target,marker);document.body.appendChild(target);
      target.classList.add('is-expanded-field');document.body.classList.add('has-expanded-field');
      target.querySelector('.field-fullscreen-exit')?.focus();
    });
  });
  document.querySelectorAll('#groupFocusPanel,#movementShareWall,#showerMeditationArt,#protectionMeditationArt').forEach((panel) => {
    const exit = document.createElement('button'); exit.type='button';exit.className='field-fullscreen-exit';exit.textContent='לחזור לחדר';
    exit.addEventListener('click',closeExpandedFields);panel.appendChild(exit);
  });
  const showerFullscreenVoice=document.getElementById('showerFullscreenVoice');
  const showerFullscreenMotion=document.getElementById('showerFullscreenMotion');
  const showerGuideButton=document.querySelector('.shower-scene .voice-guide-button');
  const showerGuideMedia=document.querySelector('.shower-scene [data-guide-player] audio');
  function syncShowerFullscreen(){
    showerFullscreenVoice.disabled=showerGuideButton.disabled;
    showerFullscreenVoice.textContent=showerGuideMedia.paused?'להפעיל את ההנחיה':'להשהות את ההנחיה';
    showerFullscreenMotion.textContent=document.getElementById('showerMeditationArt').classList.contains('is-scanning')?'לעצור את תנועת האור':'להמשיך את תנועת האור';
  }
  showerFullscreenVoice.addEventListener('click',()=>{showerGuideButton.click();syncShowerFullscreen();});
  showerFullscreenMotion.addEventListener('click',()=>{document.getElementById('scanToggle').click();syncShowerFullscreen();});
  showerGuideMedia.addEventListener('play',syncShowerFullscreen);showerGuideMedia.addEventListener('pause',syncShowerFullscreen);
  new MutationObserver(syncShowerFullscreen).observe(showerGuideButton,{attributes:true,attributeFilter:['disabled','aria-pressed']});
  new MutationObserver(syncShowerFullscreen).observe(document.getElementById('showerMeditationArt'),{attributes:true,attributeFilter:['class']});
  syncShowerFullscreen();
  const protectionFullscreenVoice=document.getElementById('protectionFullscreenVoice');
  const protectionGuideButton=document.querySelector('.protection-scene .voice-guide-button');
  function syncProtectionFullscreen(){protectionFullscreenVoice.disabled=protectionGuideButton.disabled;protectionFullscreenVoice.textContent=protectionGuideTrack.paused?'להפעיל את ההנחיה':'להשהות את ההנחיה';}
  protectionFullscreenVoice.addEventListener('click',()=>{protectionGuideButton.click();syncProtectionFullscreen();});
  ['play','pause'].forEach(type=>protectionGuideTrack.addEventListener(type,syncProtectionFullscreen));
  new MutationObserver(syncProtectionFullscreen).observe(protectionGuideButton,{attributes:true,attributeFilter:['disabled','aria-pressed']});syncProtectionFullscreen();
  document.addEventListener('keydown',event=>{if(event.key==='Escape'){closeExpandedFields();document.body.classList.remove('presentation-fallback');if(!document.fullscreenElement){fullscreenToggle.setAttribute('aria-pressed','false');fullscreenToggle.setAttribute('aria-label','מסך מלא');fullscreenToggle.lastElementChild.textContent='מסך מלא';}}});
  function updateDockClearance() {
    const dock=document.querySelector('.navigation-dock');
    document.documentElement.style.setProperty('--navigation-clearance',`${Math.max(0,Math.ceil(innerHeight-dock.getBoundingClientRect().top+10))}px`);
    document.documentElement.style.setProperty('--live-link-height',`${Math.ceil(liveParticipantLinkBar.getBoundingClientRect().height)}px`);
  }
  if ('ResizeObserver' in window) {
    const dockObserver=new ResizeObserver(updateDockClearance);
    dockObserver.observe(document.querySelector('.navigation-dock'));dockObserver.observe(liveParticipantLinkBar);
  }
  window.addEventListener('resize',updateDockClearance);
  const stageDurations = { threshold:30, 'opening-song':60, 'arrival-sleep':60, 'arrival-energy':60,
    'arrival-add':90, 'arrival-release':90, 'arrival-preserve':90, drain:1200,
    'focus-intention':120, 'focus-collective':180, 'supplements-example':120, 'supplements-flow':240,
    'gratitude-technique':120, 'gratitude-practice':360, protection:180, shower:300, planning:180,
    closing:120, 'closing-song':180, selfie:60, 'whatsapp-share':60 };
  const stageTimes = {};
  let stageTick = null, stageDeadline = 0;
  function stageId() { return scenes[currentScene].dataset.sceneId; }
  function stopStageTimer() {
    if (stageTick) clearInterval(stageTick);
    stageTick = null;
  }
  function renderStageTimer() {
    const id = stageId();
    const custom = id === 'drain' ? document.querySelector('.timer-readout')
      : id === 'gratitude-practice' ? document.getElementById('gratitudeTimerReadout') : null;
    const seconds = stageTimes[id] ?? stageDurations[id] ?? 60;
    document.getElementById('stageTimerReadout').textContent = custom ? custom.textContent
      : `${String(Math.floor(seconds / 60)).padStart(2,'0')}:${String(seconds % 60).padStart(2,'0')}`;
    const running = id === 'drain' ? Boolean(document.querySelector('.timer-field.is-running'))
      : id === 'gratitude-practice' ? gratitudeRunning : Boolean(stageTick);
    document.getElementById('stageTimerToggle').textContent = running ? 'השהיית טיימר' : 'התחלת טיימר';
    document.getElementById('stageTimerToggle').setAttribute('aria-pressed', String(running));
  }
  document.getElementById('stageTimerToggle').addEventListener('click', () => {
    const id = stageId();
    if (id === 'drain') return document.querySelector('.timer-toggle').click();
    if (id === 'gratitude-practice') return document.getElementById('gratitudeTimerToggle').click();
    if (stageTick) { stopStageTimer(); renderStageTimer(); return; }
    stageDeadline = Date.now() + (stageTimes[id] ?? stageDurations[id] ?? 60) * 1000;
    stageTick = setInterval(() => {
      stageTimes[id] = Math.max(0, Math.ceil((stageDeadline - Date.now()) / 1000));
      if (!stageTimes[id]) { stopStageTimer(); stopSound(); stopGuideAudio(); showToast('זמן השלב הושלם. אפשר להמשיך כשאתן מוכנות.'); }
      renderStageTimer();
    }, 200);
    renderStageTimer();
  });
  document.getElementById('stageTimerReset').addEventListener('click', () => {
    const id = stageId(); stopStageTimer();
    if (id === 'drain') document.querySelector('.timer-reset').click();
    else if (id === 'gratitude-practice') document.getElementById('gratitudeTimerReset').click();
    else delete stageTimes[id];
    stopSound(); stopGuideAudio(); renderStageTimer();
  });
  setInterval(renderStageTimer, 500);

  setScene(currentScene, { focus: false });
})();

