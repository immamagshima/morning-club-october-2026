/* כל הזכויות שמורות © 2026, קרן בן עמי, אמא מגשימה */
(() => {
  'use strict';
  const instruments = [['flute','חליל'],['handpan','האנדפאן'],['guitar','גיטרה'],['violin','כינור'],['piano','פסנתר']];
  const days = ['ראשון','שני','שלישי','רביעי','חמישי','שישי','שבת'];
  const defaults = ['flute-a','handpan-a','guitar-a','violin-a','piano-a','flute-a','piano-b'];
  const key = 'kamaSoundWeekV1';
  const museTracks = {
    "muses-01": "המים זוכרים",
    "muses-02": "מותר לבכות",
    "muses-03": "כשהידיים נפתחות",
    "muses-04": "חוף מבפנים",
    "muses-05": "להישען על המים",
    "muses-06": "מה שהרוח לוקחת",
    "muses-07": "שקט בין הגלים",
    "muses-08": "איפה שהדמעות נחות",
    "muses-09": "חוט של בית",
    "muses-10": "כל המים נפגשים"
};
  const gratitudeTracks = {"01-breath": "תודה על הנשימה", "02-floor": "הרגליים על הרצפה", "03-hand": "היד שעזרה לי", "04-dawn": "תודה על השחר", "05-coffee": "תודה על הקפה", "06-laughter": "תודה על הצחוק", "07-music": "תודה על המוזיקה", "08-tears": "תודה על דמעות", "11-home": "תודה על הבית"};
  const drainGoldTracks = ['drain-gold-1', 'drain-gold-2'];
  const ambientTracks = {
    'below-the-words-a': 'מתחת למילים · אמביינט עמוק',
    'below-the-words-theta-6hz': 'מתחת למילים · תטא 6 הרץ · לאוזניות',
    'below-the-words-alpha-10hz': 'מתחת למילים · אלפא 10 הרץ · לאוזניות',
    'writing-ambient-inner-space': 'מרווח מבפנים · אמביינט עמוק',
    'writing-ambient-between-lines': 'אור בין השורות · אמביינט עמוק',
    'writing-ambient-quiet-ground': 'קרקע שקטה · אמביינט עמוק'
  };
  let prefs = {};
  try { prefs = JSON.parse(localStorage.getItem(key)) || {}; } catch (_) {}
  const channels = new Map();
  // Preserve today's approved flute on first installation; later mornings use the weekly choices.
  if (!prefs.installed) { prefs.drain ||= {}; prefs.gratitude ||= {}; prefs.firstDate = '2026-11-2'; prefs.installed = true; try { localStorage.setItem(key,JSON.stringify(prefs)); } catch (_) {} }
  let dateKey = localDate(), day = new Date().getDay(), editedDay = day, editedChannel = 'drain', revision = 0;
  function localDate(){const d=new Date();return `${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}`;}
  function selected(context,d=day){return prefs[context]?.[d] || (d===day&&prefs.firstDate===localDate()?'flute-a':defaults[d]);}
  function title(id){if(ambientTracks[id])return ambientTracks[id];if(gratitudeTracks[id])return gratitudeTracks[id];if(museTracks[id])return museTracks[id];if(drainGoldTracks.includes(id))return `הדף יכול להחזיק · גולדן ${drainGoldTracks.indexOf(id)+1}`;if(id==='gratitude-gold')return 'תודה, בלחש';if(id==='silent')return 'ללא מוזיקה';const [name,version]=id.split('-');return `${instruments.find(i=>i[0]===name)?.[1]||'חליל'}${name==='flute'?'':version==='a'?' א׳':' ב׳'}`;}
  function path(id){if(gratitudeTracks[id])return `assets/audio/gratitude/${id}.m4a`;if(museTracks[id])return `assets/audio/loops/${id}.m4a`;if(drainGoldTracks.includes(id))return `assets/audio/loops/${id}-mobile.m4a`;return `assets/audio/loops/${id}.mp3`;}
  function save(){try{localStorage.setItem(key,JSON.stringify(prefs));}catch(_) { status.textContent='הבחירה פעילה. הדפדפן אינו מאפשר לשמור אותה לפעם הבאה.'; }}
  const dialog=document.createElement('dialog');dialog.className='sound-drawer';dialog.id='soundDrawer';dialog.setAttribute('aria-labelledby','soundDrawerTitle');
  dialog.innerHTML=`<div class="sound-drawer-head"><h2 id="soundDrawerTitle">פסקול הבוקר</h2><button type="button" data-close aria-label="סגירת בחירת הפסקול">×</button></div><label class="sound-day-label">לבוקר של <select id="soundDay">${days.map((d,i)=>`<option value="${i}">${d}</option>`).join('')}</select></label><p class="sound-drawer-note">כלי אחר לכל יום. תמיד אפשר להחליף.</p><div class="sound-options">${instruments.map(([id,label])=>`<div class="sound-instrument"><span>${label}</span>${(id==='flute'?['a']:['a','b']).map(v=>`<button type="button" data-track="${id}-${v}" aria-pressed="false">${id==='flute'?'בחירה':v==='a'?'א׳':'ב׳'}<span class="sr-only"> ${label}</span></button>`).join('')}</div>`).join('')}</div><div class="sound-drawer-actions"><button type="button" data-track="silent">ללא מוזיקה</button><button type="button" id="soundSurprise">הפתיעי אותי</button></div><p id="soundChoiceStatus" role="status"></p>`;
  document.body.append(dialog);
  const status=dialog.querySelector('#soundChoiceStatus');
  const daySelect=dialog.querySelector('#soundDay');
  function render(){
    daySelect.value=String(editedDay);
    dialog.querySelectorAll('[data-track]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.track===selected(editedChannel,editedDay))));
    channels.forEach((c,context)=>{(context === 'drain' ? document : c.colors)?.querySelectorAll(context === 'drain' ? '.drain-sound-picker [data-sound-color]' : '[data-sound-color]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.soundColor===selected(context)&&(context==='drain'||!c.audio.paused))));c.button.textContent=context==='drain'? `♫ ${title(selected(context))} ▾` : '▶';c.button.setAttribute('aria-label',`בחירת שמע ${context==='drain'?'לניקוז תודעתי':'להודיות'}, ${title(selected(context))}`);});
  }
  function open(context){checkDay();editedChannel=context;editedDay=day;status.textContent='';dialog.querySelector('h2').textContent=context==='drain'?'פסקול הבוקר':'פסקול להודיות';render();dialog.showModal();}
  function checkDay(){if(dateKey===localDate())return;dateKey=localDate();day=new Date().getDay();channels.forEach((c,ctx)=>{if(c.audio.paused)configure(ctx);});render();}
  daySelect.addEventListener('change',()=>{editedDay=Number(daySelect.value);render();});
  dialog.querySelector('[data-close]').onclick=()=>dialog.close();
  dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});
  async function choose(id){
    prefs[editedChannel] ||= {};prefs[editedChannel][editedDay]=id;save();render();
    if(editedDay===day){const c=channels.get(editedChannel);const playing=!c.audio.paused;const seconds=c.context==='gratitude'&&c.deadline>0?Math.max(0,(c.deadline-Date.now())/1000):360;const stamp=++revision;await fade(c.audio);if(stamp!==revision)return;configure(editedChannel);if(playing&&id!=='silent')try{await play(c.audio,seconds);}catch(_){c.note.textContent='הניגון לא נפתח. אפשר להפעיל שוב או לבחור שקט.';}}
    dialog.close();
  }
  dialog.querySelectorAll('[data-track]').forEach(b=>b.onclick=()=>choose(b.dataset.track));
  dialog.querySelector('#soundSurprise').onclick=()=>{const ids=Array.from(dialog.querySelectorAll('.sound-options [data-track]')).map(b=>b.dataset.track).filter(id=>id!==selected(editedChannel,editedDay));choose(ids[Math.floor(Math.random()*ids.length)]);};
  function configure(context){const c=channels.get(context);const id=selected(context);if(id!=='silent'){c.audio.src=path(id);c.audio.loop=!drainGoldTracks.includes(id);c.audio.volume=.22;c.audio.load();}c.note.textContent='';}
  const fades=new WeakMap();
  function fade(audio,rewind=false,duration=1200){
    const c=Array.from(channels.values()).find(c=>c.audio===audio);
    if(c){c.request++;c.want=false;clearInterval(c.limit);c.limit=null;}
    const pending=fades.get(audio);if(pending){pending.rewind ||= rewind;return pending.promise;}
    if(audio.paused){if(rewind)audio.currentTime=0;return Promise.resolve();}
    const volume=audio.volume,start=performance.now();let resolve;
    const promise=new Promise(r=>resolve=r);const id=setInterval(()=>{const p=Math.min(1,(performance.now()-start)/duration);audio.volume=volume*Math.cos(p*Math.PI/2);if(p===1){clearInterval(id);audio.pause();if(fades.get(audio)?.rewind)audio.currentTime=0;audio.volume=volume;fades.delete(audio);resolve();}},20);
    fades.set(audio,{id,volume,promise,resolve,rewind});return promise;
  }
  async function play(audio,limitSeconds=360){
    checkDay();const c=Array.from(channels.values()).find(c=>c.audio===audio);if(!c)return audio.play();
    const request=++c.request;c.want=true;
    const pending=fades.get(audio);if(pending){clearInterval(pending.id);audio.volume=pending.volume;fades.delete(audio);pending.resolve();}
    if(selected(c.context)==='silent'){c.note.textContent='נבחר שקט. אפשר להחליף כלי בכל רגע.';return;}
    await Promise.all(Array.from(channels.values()).filter(other=>other!==c).map(other=>fade(other.audio)));
    if(request!==c.request)return;
    audio.volume=audio.paused ? 0 : audio.volume;const initialVolume=audio.volume;try{await audio.play();}catch(error){if(request!==c.request)return;throw error;}
    if(request!==c.request){if(!c.want)audio.pause();return;}
    c.note.textContent='';
    clearInterval(c.limit);
    if(c.context==='drain'||c.context==='gratitude'){
      const parts=document.querySelector(c.context==='drain'?'.timer-readout':'#gratitudeTimerReadout').textContent.trim().split(':').map(Number);
      limitSeconds=parts[0]*60+parts[1];
    }
    const startedAt=Date.now();
    c.deadline=startedAt+limitSeconds*1000;
    c.limit=setInterval(()=>{
      const left=Math.max(0,(c.deadline-Date.now())/1000);
      const fadeIn = Math.min(1, (Date.now()-startedAt)/800);
      audio.volume=(initialVolume+(.22-initialVolume)*fadeIn)*Math.min(1,left/8);
      if(left<=0){clearInterval(c.limit);c.limit=null;audio.pause();audio.volume=.22;}
    },40);
  }
  function attach(context,audio,host){
    const button=document.createElement('button');button.type='button';button.className='sound-choice-button';button.setAttribute('aria-haspopup','dialog');button.setAttribute('aria-controls','soundDrawer');button.onclick=()=>open(context);
    const note=document.createElement('span');note.className='sound-choice-note';note.setAttribute('role','status');
    host.append(button,note);channels.set(context,{context,audio,button,note,request:0,limit:null,deadline:0});
    audio.addEventListener('error',()=>{note.textContent='הקובץ לא נטען. אפשר לבחור כלי אחר או להמשיך בשקט.';});
    audio.addEventListener('pause',()=>{if(!audio.paused)return;const c=channels.get(context);clearInterval(c.limit);c.limit=null;});configure(context);
  }
  const drainHost=document.createElement('div');drainHost.className='sound-choice-row drain-sound-choices';document.querySelector('.timer-field').append(drainHost);
  attach('drain',document.getElementById('drainSoundtrack'),drainHost);
  attach('gratitude',document.getElementById('gratitudeMusic'),document.querySelector('.gratitude-music-controls'));
  const colorTracks=['flute-a','handpan-a','handpan-b','guitar-a','guitar-b','violin-a','violin-b','piano-a','piano-b'];
  function attachColors(context,host){
    const colors=document.createElement('div');colors.className=`opening-color-choices ${context}-color-choices`;
    colors.setAttribute('role','group');const length=context==='drain'?'עשרים':'שש';colors.setAttribute('aria-label',`בחירת צבע למוזיקה ותחילת ${length} דקות`);
    let picker;
    function addChoice(button, track){
      button.dataset.soundColor=track;
      button.setAttribute('aria-pressed','false');
      button.onclick=async()=>{
        const c=channels.get(context);
        picker?.close();
        if(context==='gratitude'&&selected(context)===track&&!c.audio.paused){
          document.querySelector('#gratitudeTimerToggle').click();
          render();
          return;
        }
        const stamp=++revision;
        checkDay();
        prefs[context] ||= {};
        prefs[context][day]=track;
        save();
        render();
        await fade(c.audio,true);
        const scene=context==='drain'?'drain':'gratitude-practice';
        if(stamp!==revision || !document.querySelector(`.scene.is-active[data-scene-id="${scene}"]`))return;
        configure(context);
        document.querySelector(context==='drain'?'.timer-field':'.timed-harvest').dispatchEvent(new CustomEvent(`kama:${context}-color`));
        render();
      };
      colors.append(button);
    }
    if(context==='drain'){
      picker = document.createElement('dialog');
      picker.className = 'sound-drawer drain-sound-picker';
      picker.setAttribute('aria-labelledby', 'drainSoundTitle');
      picker.innerHTML = '<header class="sound-drawer-head"><h2 id="drainSoundTitle">שמע</h2><button type="button" data-close aria-label="סגירת אפשרויות שמע">×</button></header><div class="drain-sound-tracks"></div><h3>נעימות המוזות</h3><div class="muse-library-tracks"></div>';
      document.body.append(picker);
      const trigger = channels.get(context).button;
      trigger.setAttribute('aria-controls', 'drainSoundPicker');
      picker.id = 'drainSoundPicker';
      trigger.onclick = () => picker.showModal();
      picker.querySelector('[data-close]').onclick = () => picker.close();
      const ambientHeading = document.createElement('h3');
      ambientHeading.textContent = 'מרחבי כתיבה';
      const ambientChoices = document.createElement('div');
      ambientChoices.className = 'drain-sound-tracks';
      for (const track of Object.keys(ambientTracks)) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'sound-choice-button';
        button.textContent = title(track);
        addChoice(button, track);
      }
      ambientChoices.append(...colors.children);
      const ambientNote = document.createElement('p');
      ambientNote.className = 'sound-drawer-note';
      ambientNote.textContent = 'אפשר להחליף תוך כדי כתיבה. לתטא ולאלפא: אוזניות סטריאו.';
      picker.querySelector('h3').before(ambientHeading, ambientNote, ambientChoices);
      for (const [track, name] of Object.entries(museTracks)) {
        const choice = document.createElement('button');
        choice.type = 'button';
        choice.className = 'sound-choice-button';
        choice.textContent = name;
        addChoice(choice, track);
        picker.querySelector('.muse-library-tracks').append(choice);
      }
      const stop = document.createElement('button');
      stop.type = 'button';
      stop.dataset.soundColor = 'silent';
      stop.className = 'sound-choice-button';
      stop.textContent = 'ללא מוזיקה';
      stop.onclick = () => {
        revision++;
        checkDay();
        prefs.drain ||= {};
        prefs.drain[day] = 'silent';
        save();
        render();
        picker.close();
        document.querySelector('.timer-field').dispatchEvent(new CustomEvent('kama:drain-mute'));
      };
      picker.querySelector('.drain-sound-tracks').append(stop);
      drainGoldTracks.forEach(track=>{
        const gold=document.createElement('button');
        gold.type='button';
        gold.setAttribute('aria-label',`${title(track)}, להתחיל עשרים דקות ניקוז`);
        gold.textContent=title(track);
        gold.className='sound-choice-button';
        addChoice(gold,track);
      });
    }
    if (context === 'gratitude') {
      picker = document.createElement('dialog');
      picker.className = 'sound-drawer drain-sound-picker';
      picker.setAttribute('aria-labelledby', 'gratitudeSoundTitle');
      picker.innerHTML = '<header class="sound-drawer-head"><h2 id="gratitudeSoundTitle">מוזיקה להודיות</h2><button type="button" data-close aria-label="סגירת אפשרויות שמע">×</button></header>';
      document.body.append(picker);
      picker.querySelector('[data-close]').onclick = () => picker.close();
      const channel = channels.get(context);
      channel.button.onclick = () => picker.showModal();
      channel.button.setAttribute('aria-haspopup', 'dialog');
      channel.button.removeAttribute('aria-controls');
      channel.colors = picker;
      for (const [label, tracks] of [
        ['מרחבי כתיבה', Object.keys(ambientTracks)],
        ['הודיות בקול', ['gratitude-gold', ...Object.keys(gratitudeTracks)]],
        ['נעימות בלי קול', colorTracks]
      ]) {
        const heading = document.createElement('h3');
        heading.textContent = label;
        colors.className = 'drain-sound-tracks';
        picker.append(heading, colors.cloneNode(false));
        if (label === 'מרחבי כתיבה') {
          const note = document.createElement('p');
          note.className = 'sound-drawer-note';
          note.textContent = 'אפשר להחליף תוך כדי כתיבה. לתטא ולאלפא: אוזניות סטריאו.';
          heading.after(note);
        }
        for (const track of tracks) {
          const button = document.createElement('button');
          button.type = 'button';
          button.className = 'sound-choice-button';
          button.textContent = title(track);
          addChoice(button, track);
        }
        picker.lastElementChild.append(...colors.children);
      }
      channel.audio.addEventListener('play', render);
      channel.audio.addEventListener('pause', render);
      return;
    }
    document.querySelectorAll('.opening-color-palette .opening-color-choice').forEach((original,i)=>{
      const button=original.cloneNode(true);
      button.removeAttribute('data-demo-sound');
      button.removeAttribute('data-audio-src');
      button.setAttribute('aria-label',original.getAttribute('aria-label').replace('לנגן דקה',`להתחיל ${length} דקות ${context==='drain'?'ניקוז':'הודיות'}`));
      if (context === 'drain') {
        button.className = 'sound-choice-button';
        button.textContent = title(colorTracks[i]);
      }
      addChoice(button,colorTracks[i]);
    });
    if (picker) {
      picker.querySelector('.drain-sound-tracks').prepend(...colors.children);
    } else {
      host.prepend(colors);
    }
    const c=channels.get(context);c.colors=colors;c.button.hidden=context!=='drain';c.audio.addEventListener('play',render);c.audio.addEventListener('pause',render);
  }
  attachColors('drain',drainHost);
  attachColors('gratitude',document.querySelector('.gratitude-music-controls'));
  document.getElementById('gratitudeMusicToggle').hidden=true;
  render();setInterval(()=>{checkDay();const c=channels.get('gratitude');const b=document.getElementById('gratitudeMusicToggle');if(!c.audio.paused&&c.limit){const left=Math.max(0,Math.ceil((c.deadline-Date.now())/1000));b.textContent=`לעצור מוזיקה · ${String(Math.floor(left/60)).padStart(2,'0')}:${String(left%60).padStart(2,'0')}`;}},1000);
  window.addEventListener('storage',e=>{if(e.key!==key)return;try{prefs=JSON.parse(e.newValue)||{};channels.forEach((c,ctx)=>{if(c.audio.paused)configure(ctx);});render();}catch(_){}});
  window.MorningSound={has:audio=>Array.from(channels.values()).some(c=>c.audio===audio),play,fade};
})();
