/* Facilitator only. No participant route, storage, network request, or scene timing is changed. */
(() => {
  "use strict";
  if (!document.body.classList.contains("minute-before") || !document.getElementById("experience")) return;
  const data = window.KAMA_FACILITATOR_HELP;
  if (!data || document.getElementById("facilitatorHelpDialog")) return;
  const dialog = document.createElement("dialog");
  dialog.id = "facilitatorHelpDialog";
  dialog.className = "facilitator-help-dialog";
  dialog.setAttribute("aria-labelledby", "facilitatorHelpTitle");
  dialog.innerHTML = '<div class="facilitator-help-shell"><div class="facilitator-help-head"><h2 id="facilitatorHelpTitle"></h2><button class="secondary-button facilitator-help-close" type="button" autofocus>סגירה וחזרה</button></div><div class="facilitator-help-scroll"><p class="facilitator-help-note"></p><div class="facilitator-help-tabs" aria-label="קטגוריות להרחבה"></div><div class="facilitator-help-content"></div></div></div>';
  document.body.append(dialog);
  const title = dialog.querySelector("h2"), note = dialog.querySelector(".facilitator-help-note");
  const tabs = dialog.querySelector(".facilitator-help-tabs"), content = dialog.querySelector(".facilitator-help-content");
  let opener = null, exampleIndex = 0;
  const ritualIndexes = {};
  function node(tag, text, className) { const el = document.createElement(tag); if (text) el.textContent = text; if (className) el.className = className; return el; }
  function paragraph(text) { content.append(node("p", text)); }
  function close() { if (dialog.open) dialog.close(); }
  dialog.querySelector(".facilitator-help-close").addEventListener("click", close);
  dialog.addEventListener("close", () => { if (opener) opener.setAttribute("aria-expanded", "false"); content.replaceChildren(); tabs.replaceChildren(); });
  dialog.addEventListener("click", event => { if (event.target === dialog) { const r = dialog.getBoundingClientRect(); if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) close(); } });
  document.addEventListener("keydown", event => {
    if (!dialog.open) return;
    if (["ArrowLeft", "ArrowRight", " "].includes(event.key)) event.stopPropagation();
  }, true);
  new MutationObserver(close).observe(document.body, { attributes: true, attributeFilter: ["data-scene"] });
  function choose(label, render) {
    const button = node("button", label, "secondary-button");
    button.type = "button"; button.setAttribute("aria-pressed", "false");
    button.addEventListener("click", () => {
      tabs.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", String(b === button)));
      content.replaceChildren(); render(); dialog.querySelector(".facilitator-help-scroll").scrollTop = 0;
    });
    tabs.append(button); return button;
  }
  function open(button, heading, hint, build) {
    close(); opener = button; title.textContent = heading; note.textContent = hint;
    tabs.replaceChildren(); content.replaceChildren(); build();
    dialog.showModal(); button.setAttribute("aria-expanded", "true");
  }
  function action(sceneId, label, handler) {
    const scene = document.querySelector('[data-scene-id="' + sceneId + '"] .scene-inner');
    if (!scene) return;
    let group = scene.querySelector(".facilitator-help-actions");
    if (!group) { group = node("div", "", "facilitator-help-actions"); (scene.querySelector(".lead") || scene.querySelector("h2")).insertAdjacentElement("afterend", group); }
    const button = node("button", label, "secondary-button");
    button.type = "button"; button.setAttribute("aria-haspopup", "dialog"); button.setAttribute("aria-expanded", "false"); button.setAttribute("aria-controls", dialog.id);
    button.addEventListener("click", () => handler(button)); group.append(button);
  }
  Object.entries(data.vocabulary).forEach(([sceneId, groups]) => action(sceneId, "+ עזרה בשיום", button => open(button, sceneId === "arrival-sleep" ? "מילים לתיאור השינה" : "מילים לתיאור הקימה", "בחרי מילה או צירוף שמתארים אותך. אפשר להרגיש כמה דברים יחד ולכתוב גם במילים שלך.", () => {
    const grid = node("div", "", "facilitator-vocabulary-grid");
    groups.forEach(([heading, ...words]) => {
      const section = node("section", "", "facilitator-vocabulary-category");
      section.append(node("h3", heading));
      const list = node("ul", "", "facilitator-word-list");
      words.forEach(word => list.append(node("li", word))); section.append(list); grid.append(section);
    });
    const examples = node("section", "", "facilitator-vocabulary-category facilitator-vocabulary-examples");
    examples.append(node("h3", "דוגמאות לניסוח"));
    (sceneId === "arrival-sleep" ? ["ישנתי מעט אבל ברצף.", "ישנתי הרבה, והשינה הרגישה קלה."] : ["קמתי כבדה בגוף וסקרנית לקראת היום.", "אני עוד מתעוררת, ובפנים יש שקט."]).forEach(text => examples.append(node("p", text)));
    grid.append(examples); content.append(grid);
  })));
  Object.entries({}).forEach(([sceneId, ideas]) => action(sceneId, "דוגמאות והשראה", button => open(button, { "arrival-add": "מה אפשר להוסיף?", "arrival-release": "מה אפשר להוריד?", "arrival-preserve": "מה כדאי לשמר?" }[sceneId], "אפשרויות להשראה, בלי חובה ובלי רשימת מטלות חדשה. בחרי מה שמתאים לחיים שלך, ואפשר גם להמציא משהו אחר.", () => {
    const renderIdeas = () => {
      const i = ritualIndexes[sceneId] || 0;
      [["בערב", ideas.evening[i % ideas.evening.length]], ["בבוקר", ideas.morning[i % ideas.morning.length]], ["עוד אפשרות לבוקר", ideas.morning[(i + 2) % ideas.morning.length]]].forEach(([label, text]) => { const p = node("p"); p.append(node("strong", label, "facilitator-example-label"), document.createTextNode(text)); content.append(p); });

    };
    renderIdeas();
  })));
  const keshevParts = [
    ["מודל קש״ב", "קש״ב: קולטת, שוהה, בוחרת הודיה", "ההודיה יכולה לפגוש את כל מה שחי בי. גם קושי יכול לגלות משהו יקר, בלי שאצטרך להודות על הפגיעה עצמה או להרגיש טוב בכוח."],
    ["קולטת", "קולטת", "מה חי בי כרגע בגוף, ברגש ובמחשבה? לאן תשומת הלב שלי נמשכת מעצמה?"],
    ["שוהה", "שוהה", "נותנת לזה רגע להיות כאן. מה אני מבחינה בו כשאני נשארת עם החוויה עוד נשימה?"],
    ["בוחרת הודיה", "בוחרת הודיה", "על מה בתוך המפגש הזה אני יכולה להודות בכנות? על תחושה נעימה, על צורך שהתגלה, על היכולת להרגיש, על תמיכה שזמינה לי או על עצם ההבחנה."],
    ["איך זה נשמע?", "דוגמאות להודיה מתוך מה שחי בי", "אני מרגישה עייפות. אני מודה שאני שומעת את הגוף שלי ומזהה שהוא זקוק למנוחה.", "עולה בי דאגה. אני מודה שאני מזהה כמה הדבר הזה יקר לי.", "האור בחלון משך את תשומת לבי. אני מודה על רגע היופי שזמין לי עכשיו.", "אין לי כרגע מילים. אני מודה שאני כאן, ומאפשרת לעצמי לפגוש את הבוקר בקצב שלי."],
    ["הודיות חדשות", "לפגוש הודיות שזמינות לי כאן ועכשיו", "שאלה אחת בכל פעם:", "מה תומך בי עכשיו?", "מה קיבלתי כמובן מאליו?", "מה התגלה בי ברגע הזה?"]
  ];
  ["gratitude-technique"].forEach(sceneId => action(sceneId, "איך לפגוש הודיה שזמינה לי עכשיו?", button => open(button, "מודל קש״ב", "קולטת. שוהה. בוחרת הודיה.", () => {
    choose("מודל קש״ב", () => {
      const diagram = node("section", "", "keshev-diagram");
      diagram.setAttribute("aria-label", "מודל קש״ב: קולטת, שוהה, בוחרת הודיה");
      const steps = [
        ["ק", "קולטת", "מה חי בי עכשיו?", "בגוף · ברגש · במחשבה", '<ellipse cx="100" cy="76" rx="67" ry="45" class="keshev-wash"/><path d="M36 76Q100 14 164 76Q100 138 36 76Z"/><circle cx="100" cy="76" r="22"/><circle cx="100" cy="76" r="7" class="keshev-fill"/><path d="M100 13v12M43 30l10 10M157 30l-10 10"/>'],
        ["ש", "שוהה", "מה מתגלה בעוד נשימה?", "נותנת למה שחי בי רגע להיות כאן", '<ellipse cx="100" cy="76" rx="67" ry="45" class="keshev-wash"/><path d="M37 72C62 40 80 40 100 72S140 104 163 72M37 98C62 66 80 66 100 98S140 130 163 98"/><path d="M91 31v21M109 31v21"/>'],
        ["ב", "בוחרת הודיה", "על מה כאן אני יכולה להודות?", "מוצאת משהו יקר בתוך המפגש", '<ellipse cx="100" cy="76" rx="67" ry="45" class="keshev-wash"/><path d="M100 101C82 85 53 67 64 46C76 27 95 40 100 49C106 38 125 28 137 47C148 66 121 86 100 101ZM100 102v24M100 118Q79 119 76 106Q94 102 100 118M100 113Q122 115 128 98Q108 95 100 113"/>']
      ];
      const flow = node("ol", "", "keshev-flow");
      steps.forEach(([letter, heading, question, hint, art]) => {
        const card = node("li", "", "keshev-step");
        const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        svg.setAttribute("viewBox", "0 0 200 145"); svg.setAttribute("aria-hidden", "true"); svg.innerHTML = art;
        card.append(svg, node("span", letter, "keshev-letter"), node("h3", heading), node("p", question, "keshev-question"), node("p", hint, "keshev-hint"));
        flow.append(card);
      });
      diagram.append(flow, node("p", "מה שחי בי ← רגע של נוכחות ← הודיה כנה", "keshev-anchor"));
      content.append(diagram); paragraph(keshevParts[0][2]);
    });
    keshevParts.slice(4).forEach(([label, heading, ...paragraphs]) => choose(label, () => { content.append(node("h3", heading)); paragraphs.forEach(paragraph); }));
    tabs.firstElementChild.click();
  })));
  function renderExample() {
    const e = data.examples[exampleIndex];
    content.append(node("h3", "הכוונה שלי: " + e.intention));
    [["חיבור ללמה שלי", e.why], ["דרך לפעול", e.way], ["רשות ואמון", e.permission]].forEach(([label, text]) => { const p = node("p"); p.append(node("strong", label, "facilitator-example-label"), document.createTextNode(text)); content.append(p); });
    const next = node("button", "להחליף דוגמה", "secondary-button"); next.type = "button"; next.onclick = () => { exampleIndex = (exampleIndex + 1) % data.examples.length; content.replaceChildren(); renderExample(); }; content.append(next);
  }
  function renderSupplementModel() {
    const e = data.examples[exampleIndex];
    const diagram = node("section", "", "supplement-diagram");
    diagram.setAttribute("aria-label", "מודל למ״ה: למה, מקום, הרשאה");
    const source = node("div", "", "supplement-source");
    source.append(node("small", "הכוונה שלי"), node("h3", e.intention)); diagram.append(source);
    const flow = node("ol", "", "keshev-flow supplement-prisms");
    [
      ["ל", "למה", "למה זה יקר לי?", "חיבור למשמעות ולמוטיבציה", e.why, '<circle cx="100" cy="73" r="48" class="keshev-wash"/><path d="M100 112C81 94 49 73 63 48C77 25 95 42 100 52C108 40 126 27 139 49C151 72 120 94 100 112Z"/><path d="M100 34V19M158 74h15M27 74h15"/>'],
      ["מ", "מקום", "איפה ואיך זה יתבטא היום?", "נותנת לכוונה מקום ברגע ממשי", e.way, '<ellipse cx="100" cy="78" rx="67" ry="45" class="keshev-wash"/><path d="M65 122V36Q100 19 135 36V122M65 122h70M101 36V122M112 77h9M30 122h120"/>'],
      ["ה", "הרשאה", "מה מותר לי, ובמה אני יכולה להאמין?", "רשות ואמון להמשיך גם כשקשה", e.permission, '<ellipse cx="100" cy="78" rx="67" ry="45" class="keshev-wash"/><path d="M48 82l31 28 72-73"/><path d="M41 113Q100 143 159 113M100 27V14M146 29l10-10M53 29L43 19"/>']
    ].forEach(([letter, heading, question, hint, example, art]) => {
      const card = node("li", "", "keshev-step");
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"); svg.setAttribute("viewBox", "0 0 200 145"); svg.setAttribute("aria-hidden", "true"); svg.innerHTML = art;
      card.append(svg, node("span", letter, "keshev-letter"), node("h3", heading), node("p", question, "keshev-question"), node("p", hint, "keshev-hint"), node("p", "״" + example + "״", "supplement-example")); flow.append(card);
    });
    diagram.append(flow, node("p", "כוונה אחת. שלוש עדשות. בוחרת את התוסף שנחוץ לי היום.", "keshev-anchor"));
    const next = node("button", "להחליף כוונה ודוגמאות", "secondary-button"); next.type = "button";
    next.onclick = () => { exampleIndex = (exampleIndex + 1) % data.examples.length; content.replaceChildren(); renderSupplementModel(); };
    diagram.append(next); content.append(diagram);
  }
  function model(button) { open(button, "מודל למ״ה", "למה · מקום · הרשאה: שלוש דרכים לחזק את הכוונה שלי.", () => {
    choose("מודל למ״ה", renderSupplementModel);
    choose("איך לבחור?", () => { content.append(node("h3", "מה יחזק אותי דווקא היום?")); ["אני מתחילה מהכוונה שלי ושואלת מה נחוץ לי כדי לחיות אותה היום.", "למה: כשאני רוצה להתחבר למשמעות ולמוטיבציה שלי.", "מקום: כשאני רוצה לראות איפה ואיך הכוונה תפגוש את החיים בפועל.", "הרשאה: כשאני זקוקה לרשות ולאמון בעצמי כדי להתקדם גם כשקשה.", "אני בוחרת משפט שנותן לי את התמיכה הזאת. אפשר לבחור תוסף אחד, ואפשר לשלב כמה."].forEach(paragraph); });
    const writing = data.model.find(part => part.title === "איך לכתוב בעצמי");
    if (writing) choose(writing.title, () => { content.append(node("h3", writing.title)); writing.paragraphs.forEach(paragraph); });
    tabs.firstElementChild.click();
  }); }
  action("supplements-example", "המודל לבחירה ולכתיבה", model);
  action("supplements-example", "דוגמאות מתחלפות", button => open(button, "כוונה אחת, כמה דרכים לחזק אותה", "בחרי משפט שנותן לך את התמיכה שנחוצה לך היום.", () => {
    choose("דוגמאות מהחיים", renderExample);
    choose("הדוגמה המוכרת: הקול שלי", () => { content.append(node("h3", "הכוונה שלי: להשמיע את הקול שלי")); ["אני מביאה את הקול שלי לעולם.", "אני נותנת כבוד לקול הפנימי שלי גם כשהוא שקט.", "אני מפנה מקום לאמת שלי בכל חדר שאליו אני נכנסת."].forEach(paragraph); });
    tabs.firstElementChild.click();
  }));
  action("supplements-flow", "תזכורת לבחירה ולכתיבה", model);
  action("supplements-flow", "נושאים לזרם המדויק", button => open(button, "איזה נושא יחזק את הכוונה?", "בחירת נושא מעדכנת את הזרם הקיים. המשתתפות ממשיכות לכתוב במחברת.", () => {
    (window.KAMA_INSPIRATION_THEMES || []).forEach(theme => choose(theme.title, () => {
      content.append(node("h3", theme.title)); paragraph(theme.description);
      const apply = node("button", "לפתוח זרם בנושא הזה", "primary-button"); apply.type = "button";
      apply.onclick = () => { document.getElementById("supplementIntentInput").value = theme.title; document.getElementById("supplementIntentForm").requestSubmit(); close(); }; content.append(apply);
    }));
    if (tabs.firstElementChild) tabs.firstElementChild.click();
  }));
})();


