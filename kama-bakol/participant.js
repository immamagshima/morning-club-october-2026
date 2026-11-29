(() => {
  "use strict";

  const roomParams = new URLSearchParams(window.location.search);
  const roomId = roomParams.get("room") || "kama-bakol-club-2026";
  const apiUrl = (path) => {
    const url = new URL(path, window.location.origin);
    url.searchParams.set("room", roomId);
    return url.href;
  };
  const WORDS_KEY = `kerenMorningClubFocusWordsV1:${roomId}`;
  const PARTICIPANT_KEY = `kerenMorningClubParticipantV1:${roomId}`;
  const participantId = localStorage.getItem(PARTICIPANT_KEY) || (crypto.randomUUID?.() || `${Date.now()}-${Math.random()}`);
  localStorage.setItem(PARTICIPANT_KEY, participantId);
  const status = document.getElementById("participantStatus");
  const inspiration=window.KAMA_SUPPLEMENT_STUDIO?.create(document.getElementById('participantInspiration'));
  const steps = {
    waiting: document.getElementById("participantWaiting"),
    supplements: document.getElementById("participantSupplements"),
    notebook: document.getElementById("participantNotebook"),
    focus: document.getElementById("participantFocus"),
    celebration: document.getElementById("participantCelebration"),
    closing: document.getElementById("participantExit")
  };
  let personal = { focusWord: "", entryPhrase: "", exitPhrase: "" };
  let visibleStep = "";
  let roomResetHandled = false;
  let generation = localStorage.getItem(`${PARTICIPANT_KEY}:generation`) || null;

  function clearPreviousMorningDraft() {
    if (roomResetHandled) return;
    roomResetHandled = true;
    personal = { focusWord: "", entryPhrase: "", exitPhrase: "" };
    inspiration?.reset();
    document.querySelectorAll("[data-celebration-choice]").forEach(b=>b.setAttribute("aria-pressed","false"));
    localStorage.removeItem(`${PARTICIPANT_KEY}:state`);
    localStorage.removeItem(WORDS_KEY);
    const entry = document.getElementById("participantEntryPhrase");
    const exit = document.getElementById("participantExitPhrase");
    if (entry) entry.value = "";
    if (exit) exit.value = "";
    document.getElementById('participantWord').value = '';
    document.getElementById('intentionReuseConsent').checked = false;
    document.getElementById('personalShift').hidden = true;
    document.getElementById('personalShift').textContent = '';
    status.textContent = "החדר נפתח לבוקר חדש. כל מה שנשאר מאתמול נוקה.";
  }

  if ("BroadcastChannel" in window) {
    const resetChannel = new BroadcastChannel("kerenMorningClubFocusWall");
    resetChannel.addEventListener("message", (event) => {
      if (event.data?.type !== "room-reset" || event.data?.roomId !== roomId) return;
      roomResetHandled = false;
      clearPreviousMorningDraft();
      showStep("threshold");
    });
  }

  function showStep(sceneId) {
    const notebookScenes = {
      "threshold": ["קמה", "בקול.", "מתחילות יחד. הקישור מתקדם אוטומטית עם המסך של קרן."],
      "opening-song": ["רגע לפני", "הבוקר.", "הניחי לטלפון והקשיבי יחד איתנו."],
      "arrival-sleep": ["איך", "ישנתי?", "תני במחברת מקום לאיכות השינה שלך הלילה."],
      "arrival-energy": ["איך", "קמתי?", "כתבי במחברת איך את נכנסת לבוקר הזה."],
      "arrival-add": ["מה אני", "מוסיפה?", "כתבי במחברת עד שקרן תפתח את השאלה הבאה."],
      "arrival-release": ["מה אני", "מורידה?", "כתבי במחברת עד שקרן תפתח את השאלה הבאה."],
      "arrival-preserve": ["מה עבד,", "ואני משמרת?", "כתבי במחברת עד שקרן תפתח את הפעימה הבאה."],
      "drain": ["נותנת למילים", "לצאת.", "כתבי במחברת את מה שעולה, בלי לערוך ובלי להסביר. הכתיבה נשארת אצלך."],
      "supplements-example": ["איך מחזקות", "את הכוונה?", "הביטי בדוגמה שעל המסך. זרם ההשראה ייפתח כאן אוטומטית בשלב הכתיבה."],
      "gratitude-technique": ["נותנת מקום", "להודיה.", "הקשיבי להנחיה שעל מסך הקבוצה."],
      "gratitude-practice": ["על מה אני", "מודה היום?", "כתבי במחברת את ההודיות שלך. הכתיבה נשארת אצלך."],
      "shower": ["מקלחת", "פנימית.", "הטלפון יכול לנוח. הצטרפי להנחיה שעל המסך."],
      "protection": ["הגנה", "אנרגטית.", "הטלפון יכול לנוח. הצטרפי להנחיה שעל המסך."],
      "planning": ["הבוקר פוגש", "את היום שלי.", "תני במחברת מקום למה שחשוב לך לקחת אל היום."],
      
      "selfie": ["רגע", "למזכרת.", "הצטרפי לרגע המזכרת שעל המסך, רק אם מתאים לך."],
      "whatsapp-share": ["לוקחת את הבוקר", "אל החיים.", "אפשר לשתף בקבוצת המועדון איך היה לך ואיך את מתחילה את היום, במילים שלך."]
    };
    const active = sceneId === "supplements-flow" ? "supplements"
      : ["focus", "focus-intention", "focus-collective"].includes(sceneId) ? "focus"
      : sceneId === "closing-song" ? "celebration"
      : sceneId === "closing" ? "closing"
      : notebookScenes[sceneId] ? "notebook" : "waiting";
    if (active !== visibleStep) {
      visibleStep = active;
      status.textContent = "";
    }
    if (notebookScenes[sceneId]) {
      const [firstLine, emphasis, lead] = notebookScenes[sceneId];
      document.getElementById("participantNotebookTitle").innerHTML = `${firstLine}<br><em>${emphasis}</em>`;
      document.getElementById("participantNotebookLead").textContent = lead;
    }
    if(active==='supplements')inspiration?.prefill(personal.focusWord);
    Object.entries(steps).forEach(([key, element]) => { element.hidden = key !== active; });
  }

  async function sendParticipantState(update) {
    personal = { ...personal, ...update };
    localStorage.setItem(`${PARTICIPANT_KEY}:state`, JSON.stringify(personal));
    const response = await fetch(apiUrl("/api/participant-state"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ participantId, generation, ...update })
    });
    if (!response.ok) throw new Error("Live room is unavailable");
  }

  try {
    const stored = JSON.parse(localStorage.getItem(`${PARTICIPANT_KEY}:state`));
    if (stored && typeof stored === "object") personal = { ...personal, ...stored };
  } catch (_) {}

  const entryPhrase = document.getElementById("participantEntryPhrase");
  const exitPhrase = document.getElementById("participantExitPhrase");
  entryPhrase.value = personal.entryPhrase || "";
  exitPhrase.value = personal.exitPhrase || "";

  function saveLocalWord(word) {
    let words = [];
    try {
      const parsed = JSON.parse(localStorage.getItem(WORDS_KEY));
      if (Array.isArray(parsed)) words = parsed;
    } catch (_) {}
    words.push({ word, createdAt: new Date().toISOString() });
    localStorage.setItem(WORDS_KEY, JSON.stringify(words.slice(-40)));
    if ("BroadcastChannel" in window) {
      const channel = new BroadcastChannel("kerenMorningClubFocusWall");
      channel.postMessage({ type: "new-word" });
      channel.close();
    }
  }

  const wordForm = document.getElementById("participantWordForm");
  const wordInput = document.getElementById("participantWord");
  const reuseConsent = document.createElement("input");
  reuseConsent.type = "checkbox";
  reuseConsent.id = "intentionReuseConsent";
  reuseConsent.setAttribute("aria-describedby", "intentionReuseHelp");
  const reuseLabel = document.createElement("label");
  reuseLabel.htmlFor = reuseConsent.id;
  reuseLabel.style.cssText = "display:flex;align-items:flex-start;gap:.6rem;text-align:start;cursor:pointer";
  reuseConsent.style.cssText = "flex:none;width:1.3rem;height:1.3rem;accent-color:#163fad";
  reuseLabel.append(reuseConsent, "כן, אני מסכימה שתשתמשו בכוונה שלי בעילום שם ליצירה במועדון ובשגרת הבוקר.");
  const reuseHelp = document.createElement("p");
  reuseHelp.id = "intentionReuseHelp";
  reuseHelp.textContent = "הכוונה שלך יכולה לתת למישהי אחרת מילים שהיא חיפשה. מדי פעם נבחר כוונה אחת שתהפוך למנטרה, לשיר או לתרגול. כל כוונה מוזמנת למסך המשותף, גם אם לא בחרת לתת רשות להמשך יצירה.";
  wordForm.querySelector("button").before(reuseHelp, reuseLabel);
  wordForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const word = wordInput.value.trim().replace(/\s+/g, " ");
    if (!word || reuseConsent.disabled) return;
    const button = wordForm.querySelector("button");
    button.disabled = true;
    reuseConsent.disabled = true;
    const creativeConsent = reuseConsent.checked;
    status.dataset.kind="pending";
    status.textContent = "שולחת...";

    try {
      await sendParticipantState({ focusWord: word, creativeConsent });
      reuseConsent.checked = false;
      wordInput.value = "";
      status.dataset.kind="success";
      status.textContent = creativeConsent
        ? "הכוונה עלתה למסך המשותף. תודה שנתת לה אפשרות להפוך ליצירה בעילום שם."
        : "הכוונה עלתה למסך המשותף.";
    } catch (_) {
      saveLocalWord(word);
      status.dataset.kind="error";
      status.textContent = `המילה „${word}” נשמרה רק אצלך ולא עלתה לחדר. נסי שוב.`;
    }

    reuseConsent.disabled = false;
    button.disabled = false;
    wordInput.focus();
  });

  document.getElementById("participantExitForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    const enteredWith = entryPhrase.value.trim().replace(/\s+/g, " ");
    const leavingWith = exitPhrase.value.trim().replace(/\s+/g, " ");
    if (!enteredWith || !leavingWith) return;
    try {
      await sendParticipantState({ entryPhrase: enteredWith, exitPhrase: leavingWith });
      const personalShift = document.getElementById("personalShift");
      personalShift.hidden = false;
      personalShift.textContent = `נכנסתי עם ${enteredWith}. אני יוצאת עם ${leavingWith}.`;
      status.dataset.kind="success";
      status.textContent = "שני המשפטים שלך נכנסו בעילום שם אל גל התנועה של החדר.";
    } catch (_) {
      status.dataset.kind="error";
      status.textContent = "המשפטים לא נשלחו. השאירי את הקישור פתוח ונסי שוב בעוד רגע.";
    }
  });

  let voteSending = false;
  document.querySelectorAll('[data-celebration-choice]').forEach(button=>button.addEventListener('click',async()=>{
    if(voteSending || !generation)return;
    voteSending=true;
    const buttons=[...document.querySelectorAll('[data-celebration-choice]')];buttons.forEach(b=>b.disabled=true);
    status.dataset.kind='pending';status.textContent='שולחת את הבחירה שלך...';
    try {
      const response=await fetch(apiUrl('/api/closing-votes'),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({participantId,generation,choice:button.dataset.celebrationChoice})});
      if(!response.ok)throw new Error('vote_unavailable');
      buttons.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
      status.dataset.kind='success';status.textContent='הבחירה שלך הצטרפה למסך המשותף. אפשר לשנות אותה.';
    } catch (_) {status.dataset.kind='error';status.textContent='הבחירה לא נשלחה. נסי שוב בעוד רגע.';}
    finally {voteSending=false;buttons.forEach(b=>b.disabled=false);}
  }));
  let sessionPollRunning = false;
  async function refreshSession() {
    if (sessionPollRunning) return;
    sessionPollRunning = true;
    try {
      const response = await fetch(apiUrl("/api/session-state"), { cache: "no-store", signal: AbortSignal.timeout(8000) });
      if (!response.ok) throw new Error("Room unavailable");
      const room = await response.json();
      document.getElementById("roomConnection").textContent = "מחוברת לחדר החי";
      if (room.generation && generation !== room.generation) {
        roomResetHandled = false; clearPreviousMorningDraft(); generation = room.generation;
        localStorage.setItem(`${PARTICIPANT_KEY}:generation`, generation);
      }
      showStep(room.sceneId);
    } catch (_) {
      document.getElementById("roomConnection").textContent = "מחכה לחיבור לחדר";
      // Keep the current form and unsent writing visible while reconnecting.
    } finally {
      sessionPollRunning = false;
    }
  }
  refreshSession();
  window.setInterval(refreshSession, 1500);
  window.addEventListener("online", refreshSession);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") refreshSession();
  });
})();
