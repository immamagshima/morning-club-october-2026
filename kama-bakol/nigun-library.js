/* Approved wordless nigunim, separate from the shared mantra catalog. */
(() => {
  if (document.getElementById('arrivalNigunPanel')) return;
  const tracks = [{
    id: 'd0a40274-5c3e-4057-b7b6-9ecf5e38e69f',
    title: 'נִגּוּן לָשׁוּב',
    audio: new URL('assets/nigunim/nigun-lashuv.m4a', location.hostname === '127.0.0.1' || location.hostname === 'localhost' ? location.href : 'https://kama-bakol-morning-room.immamagshima.workers.dev/').href,
    duration: '3:04'
  }];
  const players = [];
  let ownTransition = false;
  const pause = audio => window.KAMA_AUDIO_FADE?.pause(audio) ?? audio.pause();
  const stopAll = () => players.forEach(item => pause(item.audio));
  const stopImmediately = () => players.forEach(item => item.audio.pause());
  const makePlayer = (id, compact = false) => {
    const panel = document.createElement('section');
    panel.id = id + 'NigunPanel';
    panel.className = 'nigun-panel';
    panel.setAttribute('aria-labelledby', id + 'NigunHeading');
    panel.innerHTML = `
      <p class="nigun-kicker">ניגון ללא מילים</p>
      <h2 id="${id}NigunHeading">נעימות וניגונים</h2>
      <label for="${id}NigunSelect">איזה ניגון תרצי לשמוע?</label>
      <select id="${id}NigunSelect"></select>
      <p class="nigun-invitation">אפשר להקשיב עם כל הגוף, להצטרף בהמהום או לשיר צליל אחד כשהמנגינה חוזרת.</p>
      <audio id="${id}NigunAudio" controls preload="none" aria-label="נגן נעימות וניגונים"></audio>
      <p class="nigun-message" role="status" aria-live="polite"></p>`;
    const select = panel.querySelector('select');
    const audio = panel.querySelector('audio');
    const status = panel.querySelector('[role="status"]');
    tracks.forEach(track => {
      const option = document.createElement('option');
      option.value = track.audio;
      option.textContent = `${track.title} · ${track.duration} · ניגון ללא מילים`;
      select.append(option);
    });
    audio.src = select.value;
    audio.volume = .72;
    let revision = 0;
    select.addEventListener('change', async () => {
      const next = ++revision;
      await pause(audio);
      if (next !== revision) return;
      audio.src = select.value;
      status.textContent = '';
      audio.load();
    });
    audio.addEventListener('play', () => {
      ownTransition = true;
      try {
        document.dispatchEvent(new Event('kama:play-surprise-film'));
      } finally { ownTransition = false; }
      document.querySelectorAll('audio, video').forEach(other => {
        if (other !== audio && !other.paused) other.pause();
      });
      status.textContent = 'ניגון לשוב · אפשר להצטרף בקול שלך.';
    });
    audio.addEventListener('pause', () => {
      if (!audio.ended) status.textContent = 'הנגינה מושהית.';
    });
    audio.addEventListener('ended', () => { status.textContent = 'עוד רגע של שקט, לפני שממשיכות.'; });
    audio.addEventListener('error', () => {
      status.textContent = 'הניגון לא נטען. אפשר לנסות שוב בנגן.';
    });
    players.push({ panel, audio });
    return panel;
  };
  const arrival = document.querySelector('#arrivalSongSelect')?.closest('.arrival-song');
  if (arrival) arrival.insertAdjacentElement('afterend', makePlayer('arrival'));

  const closingGroup = document.querySelector('.closing-media');
  if (closingGroup) {
    const dialog = document.createElement('dialog');
    dialog.id = 'closingNigunDialog';
    dialog.className = 'surprise-film mantra-dialog nigun-dialog';
    dialog.setAttribute('aria-labelledby', 'closingNigunHeading');
    dialog.innerHTML = '<header><span>לבחור צליל לסיום הבוקר</span><form method="dialog"><button class="secondary-button" type="submit">סגירה וחזרה</button></form></header>';
    dialog.append(makePlayer('closing', true));
    const stopDialog = () => dialog.querySelector('audio').pause();
    dialog.addEventListener('close', stopDialog);
    dialog.addEventListener('cancel', stopDialog);
    document.body.append(dialog);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'closing-tile nigun-tile';
    button.textContent = 'נעימות וניגונים';
    button.setAttribute('aria-haspopup', 'dialog');
    button.addEventListener('click', () => dialog.showModal());
    const mantraTile = Array.from(closingGroup.querySelectorAll('button')).find(item => item.textContent.trim() === 'מנטרות');
    if (mantraTile) mantraTile.insertAdjacentElement('afterend', button);
    else closingGroup.append(button);
  }

  document.addEventListener('play', event => {
    if (!players.some(item => item.audio === event.target)) stopImmediately();
  }, true);
  document.addEventListener('kama:play-surprise-film', () => {
    if (!ownTransition) stopAll();
  });
  new MutationObserver(() => {
    const scene = document.body.dataset.scene;
    players.forEach(item => {
      if (item.panel.id.startsWith('arrival') && scene !== 'threshold') item.audio.pause();
      if (item.panel.id.startsWith('closing') && scene !== 'closing-song') item.audio.pause();
    });
    if (scene !== 'closing-song') {
      const dialog = document.getElementById('closingNigunDialog');
      if (dialog?.open) dialog.close();
    }
  }).observe(document.body, { attributes: true, attributeFilter: ['data-scene'] });
  window.addEventListener('pagehide', stopAll);
})();
