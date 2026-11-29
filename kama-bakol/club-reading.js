(() => {
  // Keren, 2026-11-30: robotic reading disabled. A replacement requires her listening approval.
  const liveReadingApproved = false;
  if (!liveReadingApproved) return;
  const endpoint = 'http://127.0.0.1:8767';
  let current;
  function reader(kind, buttonId, statusId, eventName) {
    const button = document.getElementById(buttonId), status = document.getElementById(statusId);
    if (!button || !status) return;
    const music = new Audio('assets/audio/loops/muses-01.m4a');
    music.loop = true;
    const voice = new Audio();
    let entries = [], queue = [], run, draining = false, fade, idle, cap, lastNewAt = 0;
    const seen = new Set();
    const heard = new Set();
    const prepared = new Set();
    const audioAhead = new Map();
    let canPrepare = false, preparing = false, prepareTimer, playingId;
    const speechPayload = item => {
      const siblings = (run ? queue : entries).filter(x => item.pairId && x.pairId === item.pairId);
      return {word:item.word, phase:kind === 'movement' ? item.phase : undefined,
        context:kind === 'movement' ? siblings.map(x => x.word).join(' ').slice(0,350) : 'כוונה להיום, מפי אישה במפגש בוקר.'};
    };
    async function prefetch() {
      if (!canPrepare || preparing) return;
      const candidates=(run ? queue.filter(x => !heard.has(x.id)) : entries).map(speechPayload);
      const batch=candidates.filter(x => !prepared.has(JSON.stringify(x))).slice(0,64);
      if (!batch.length) return;
      preparing=true;
      try {
        const response=await fetch(endpoint+'/prepare',{method:'POST',headers:{'Content-Type':'application/json'},
          body:JSON.stringify({items:batch}),signal:AbortSignal.timeout(5000)});
        if (!response.ok) throw Error('prepare');
        for (const item of batch) prepared.add(JSON.stringify(item));
      } catch (_) { clearTimeout(prepareTimer); prepareTimer=setTimeout(prefetch,1000); }
      finally { preparing=false; }
    }
    // Remember successful access on this same origin. This lets the next
    // meeting prepare new shares as they arrive, before playback is clicked.
    try { canPrepare=localStorage.getItem('club-reading-local-access')==='granted'; } catch (_) {}
    // Also use the browser's current permission when available.
    navigator.permissions?.query({name:'local-network-access'}).then(permission => {
      if (permission.state === 'granted') { canPrepare=true; void prefetch(); }
    }).catch(()=>{});
    const label = kind === 'focus' ? 'לשמוע את הכוונות' : 'לשמוע איך נכנסתי ואיך אני יוצאת';
    button.textContent = '🔊 ' + label;
    Object.assign(button.style, {padding: '.65rem 1rem', minHeight:'44px', maxWidth:'100%', whiteSpace:'normal', lineHeight:'1.35'});
    function stop(message = '') {
      run?.abort(); run = null; playingId=null; audioAhead.clear();
      clearTimeout(idle); clearTimeout(cap); cancelAnimationFrame(fade);
      voice.pause(); voice.onended = voice.onerror = null;
      button.setAttribute('aria-pressed', 'false'); button.textContent = '🔊 ' + label;
      status.textContent = message;
      if (current === stop) current = null;
      const start = performance.now(), level = music.volume;
      const tick = now => {
        const p = Math.min(1, (now - start) / 2200);
        music.volume = level * (1 - p);
        if (p < 1) fade = requestAnimationFrame(tick);
        else { music.pause(); music.currentTime = 0; }
      };
      if (!music.paused) fade = requestAnimationFrame(tick);
    }
    const wait = (ms, signal) => new Promise(resolve => {
      const done = () => { clearTimeout(timer); signal.removeEventListener('abort', done); resolve(); };
      const timer = setTimeout(done, ms);
      signal.addEventListener('abort', done, {once:true});
      if (signal.aborted) done();
    });
    // Keep only the current and next audio in RAM. The next synthesis overlaps
    // actual playback, so preparation adds no extra pause inside a ready pair.
    function prepareAudio(item, signal) {
      if (audioAhead.has(item.id)) return audioAhead.get(item.id);
      const pending = (async () => {
        while (!signal.aborted) {
          const response = await fetch(endpoint + '/speak', {
            method:'POST', headers:{'Content-Type':'application/json'},
            signal:AbortSignal.any([signal,AbortSignal.timeout(30000)]),
            body:JSON.stringify(speechPayload(item))
          });
          if ([425,429,503].includes(response.status)) {
            await wait(350,signal); continue;
          }
          if (response.status === 422) return {status:422};
          if (!response.ok) throw Error('speech');
          return {blob:await response.blob()};
        }
        return {};
      })().catch(error => ({error}));
      audioAhead.set(item.id,pending);
      return pending;
    }
    async function drain() {
      if (!run || draining) return;
      const signal = run.signal; draining = true;
      try {
        while (!signal.aborted) {
          const item = queue.find(x => !heard.has(x.id));
          if (!item) {
            status.textContent = heard.size ? 'מרווח לנשימה…' : 'מחכה לשיתוף מהחדר…';
            idle ??= setTimeout(() => stop('ההקראה הסתיימה. אפשר להפעיל שוב.'), Math.max(0, 20000 - (performance.now() - lastNewAt)));
            break;
          }
          clearTimeout(idle); idle = null;
          status.textContent = 'מכינה את ההקראה…';
          const result = await prepareAudio(item, signal);
          audioAhead.delete(item.id);
          if (result.error) throw result.error;
          if (signal.aborted) break;
          if (result.status === 422) {
            stop('המשפט הבא מחכה לדיוק לשוני. השיתופים נשארו על המסך.'); break;
          }
          if (!result.blob) throw Error('speech');
          const url = URL.createObjectURL(result.blob);
          try {
            if (signal.aborted) break;
            voice.src = url; music.volume = .10;
            await new Promise((resolve,reject) => {
              const finish = error => {
                if (playingId === item.id) playingId=null;
                signal.removeEventListener('abort', abort); voice.onended = voice.onerror = null;
                error ? reject(error) : resolve();
              };
              const abort = () => finish();
              signal.addEventListener('abort', abort, {once:true});
              voice.onended = () => { heard.add(item.id); void prefetch(); finish(); };
              voice.onerror = () => finish(Error('playback'));
              status.textContent = 'מקשיבות…';
              playingId=item.id;
              voice.play().catch(finish);
              const next = queue.find(x => x.id !== item.id && !heard.has(x.id));
              if (next) void prepareAudio(next, signal);
              if (signal.aborted) abort();
            });
          } finally { URL.revokeObjectURL(url); }
          if (signal.aborted) break;
          music.volume = .23;
          if (queue.some(x => !heard.has(x.id))) {
            const gap = kind === 'movement' ? (item.phase === 'entry' ? 450 : 1200) : 4500;
            status.textContent = kind === 'movement' ? 'מקשיבות…' : 'שתי נשימות…';
            await wait(gap, signal);
          }
        }
      } catch (_) {
        if (!signal.aborted) stop('לא התחברנו לקול שבמחשב. בדקי שמנוע ההקראה פועל ושאושרה לדפדפן גישה לרשת המקומית.');
      } finally {
        draining = false;
        if (run && run.signal !== signal) void drain();
      }
    }
    button.addEventListener('click', async () => {
      if (run) return stop();
      current?.(); cancelAnimationFrame(fade);
      run = new AbortController(); const signal = run.signal; current = stop;
      heard.clear(); seen.clear(); queue = []; lastNewAt = performance.now();
      for (const item of entries) { if (!seen.has(item.id)) { seen.add(item.id); queue.push(item); } }
      button.setAttribute('aria-pressed','true'); button.textContent = '■ לעצור את ההקראה';
      status.textContent = 'בודקת את מנוע ההקראה…';
      // Unlock the background on the user gesture, but keep it silent until health succeeds.
      music.volume = 0;
      const unlocked = music.play().then(()=>({ok:true}),()=>({ok:false}));
      try {
        const response = await fetch(endpoint + '/health', {signal:AbortSignal.any([signal,AbortSignal.timeout(5000)])});
        if (!response.ok) throw Error('health');
        const audioAccess=await unlocked;
        if (!audioAccess.ok) throw Error('music');
        if (signal.aborted) return;
        music.volume = .23; canPrepare=true;
        try { localStorage.setItem('club-reading-local-access','granted'); } catch (_) {}
        void prefetch();
        if (kind !== 'movement') cap = setTimeout(() => stop('שלוש דקות הסתיימו.'),180000);
        void drain();
      } catch (error) { if (!signal.aborted) stop(error.message === 'music' ? 'המוזיקה לא נפתחה. לחצי שוב על כפתור ההקראה כשהדשבורד פתוח מולך.' : 'לא התחברנו לקול שבמחשב. בדקי שמנוע ההקראה פועל ושאושרה לדפדפן גישה לרשת המקומית.'); }
    });
    window.addEventListener(eventName, event => {
      entries = (Array.isArray(event.detail) ? event.detail : []).map((x,i) => ({id:String(x?.id ?? i),word:typeof x === 'string' ? x : x?.word,phase:x?.phase,pairId:x?.pairId})).filter(x => x.word);
      if (run) {
        let added = false;
        for (const item of entries) {
          if (!seen.has(item.id)) { seen.add(item.id); queue.push(item); added = true; }
        }
        if (added) { lastNewAt = performance.now(); clearTimeout(idle); idle = null; }
      }
      void prefetch();
      if (run && playingId) {
        const next=queue.find(x => x.id !== playingId && !heard.has(x.id));
        if (next) void prepareAudio(next,run.signal);
      }
      void drain();
    });
    window.addEventListener(kind + '-voice-stop', () => stop());
    window.addEventListener('pagehide', () => {canPrepare=false;clearTimeout(prepareTimer);stop();});
  }
  reader('focus','playFocusVoice','focusVoiceStatus','focus-voice-words');
  reader('movement','playMovementVoice','movementVoiceStatus','movement-voice-words');
})();
