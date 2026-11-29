/* כל הזכויות שמורות © 2026, קרן בן עמי, אמא מגשימה */
(() => {
  'use strict';
  const panel = document.querySelector('#groupFocusPanel');
  if (!panel || document.getElementById('intentionLightButton')) return;
  const home = panel.querySelector('.group-focus-copy');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let words = [], snapshot = [], running = false, paused = false, frame, elapsed = 0, last = 0, musicFrame, request = 0, musicFading = false;
  const music = new Audio('assets/audio/loops/muses-07.m4a');
  music.loop = true; music.volume = .2;
  let resumeMusic = false;
  const controls = document.createElement('div');
  controls.className = 'intention-light-controls';
  const musicButton = document.createElement('button');
  musicButton.id = 'intentionMusicButton'; musicButton.type = 'button';
  musicButton.className = 'opening-color-choice closing-gold-choice intention-music-button';
  musicButton.innerHTML = '<span aria-hidden="true">♫</span>';
  musicButton.title = 'נעימת המוזות · שקט בין הגלים';
  const launch = document.createElement('button');
  launch.id = 'intentionLightButton'; launch.type = 'button'; launch.className = 'primary-button intention-light-button';
  launch.textContent = 'מעלות יחד אל האור';
  const status = document.createElement('span'); status.className = 'intention-light-status'; status.setAttribute('role', 'status');
  controls.append(musicButton, launch, status); home.append(controls);
  const dialog = document.createElement('dialog'); dialog.className = 'intention-light-dialog';
  dialog.setAttribute('aria-labelledby', 'intentionLightTitle');
  dialog.innerHTML = `<div class="light-shell">
    <header class="light-header"><span>קרן בן עמי <small>אמא מגשימה</small></span><button type="button" class="secondary-button" data-light-close>לחזור לכוונות</button></header>
    <div class="light-heading"><p>טקס הכוונות המשותף</p><h2 id="intentionLightTitle">מעלות יחד אל האור</h2><p data-light-caption role="status">כל כוונה היא כנף. יחד אנחנו להקה.</p></div>
    <ul class="light-accessible-words"></ul><div class="light-sky" aria-hidden="true"><div class="light-source"></div><svg class="light-threads" width="100%" height="100%"></svg><svg class="light-heart" viewBox="0 0 100 100" preserveAspectRatio="none"><path/></svg><div class="light-flock"></div></div>
    <div class="light-landing ritual-coda" role="status"><span>כל הכוונות שלנו נפגשות באור אחד.</span><small>מכאן אנחנו יוצאות לתת להן חיים.</small></div>
    <footer class="light-footer"><div class="light-playback"><button type="button" class="secondary-button" data-light-pause>להשהות</button><button type="button" class="secondary-button" data-light-music>♫ נעימת רקע</button><button type="button" class="secondary-button" data-light-replay hidden>להעלות שוב</button></div><small>כל הזכויות שמורות © 2026, קרן בן עמי, אמא מגשימה</small></footer>
  </div>`;
  document.body.append(dialog);
  const sky = dialog.querySelector('.light-sky'), flock = dialog.querySelector('.light-flock');
  const caption = dialog.querySelector('[data-light-caption]'), pauseButton = dialog.querySelector('[data-light-pause]');
  const replayButton = dialog.querySelector('[data-light-replay]'), dialogMusic = dialog.querySelector('[data-light-music]');
  let birds = [], total = 30000, captionPhase = -1, heartLayout=[], heartKey="", heartSpacing=100;
  function setWords(entries) {
    words = (Array.isArray(entries) ? entries : []).map(e => typeof e === 'string' ? e : e?.word).filter(v => typeof v === 'string' && v.trim());
    launch.disabled = !words.length;
    launch.title = words.length ? '' : 'אחרי שתעלה הכוונה הראשונה נוכל להעלות אותה יחד';
    status.textContent = words.length ? '' : 'מחכות לכוונה הראשונה';
  }
  window.addEventListener('focus-voice-words', e => setWords(e.detail));
  setWords([...panel.querySelectorAll('.group-word')].map(e => e.textContent));
  function syncMusic() {
    const playing = !music.paused;
    musicButton.setAttribute('aria-pressed', String(playing));
    musicButton.setAttribute('aria-label', playing ? 'לעצור את נעימת הרקע' : 'לנגן נעימת רקע משירת המוזות');
    dialogMusic.setAttribute('aria-pressed', String(playing));
    dialogMusic.textContent = playing ? 'Ⅱ לעצור נעימה' : '♫ נעימת רקע';
  }
  function fadeMusic(duration = 1000) {
    musicWanted=false; ++request; cancelAnimationFrame(musicFrame);
    if (music.paused) {musicFading=false;return;}
    musicFading=true;
    const began = performance.now(), from = music.volume;
    function fade(now) { const p = Math.min(1, (now - began) / duration); music.volume = from * (1 - p); if (p < 1) musicFrame = requestAnimationFrame(fade); else { music.pause(); music.volume = .2; musicFading=false; } }
    musicFrame = requestAnimationFrame(fade);
  }
  let musicWanted=false;
  async function playMusic() {
    musicWanted=true;
    window.dispatchEvent(new Event('focus-voice-stop'));
    window.dispatchEvent(new CustomEvent('morning-ritual-audio',{detail:'intentions'}));
    cancelAnimationFrame(musicFrame); musicFading=false; const token = ++request;
    music.volume = .2;
    // Other players keep their own stop/fade behavior.
    document.querySelectorAll('audio').forEach(a => window.KAMA_AUDIO_FADE.pause(a));
    try { await music.play(); if (token !== request) { if(!musicWanted&&!musicFading)fadeMusic(); return; } syncMusic(); }
    catch (_) { status.textContent = 'הנעימה לא נפתחה. אפשר לנסות שוב או להמשיך בשקט.'; }
  }
  function toggleMusic() { if (!music.paused) fadeMusic(); else playMusic(); }
  musicButton.addEventListener('click', toggleMusic); dialogMusic.addEventListener('click', toggleMusic);
  music.addEventListener('play', syncMusic); music.addEventListener('pause', syncMusic); syncMusic();
  music.addEventListener('error', () => { status.textContent = 'הנעימה אינה זמינה כרגע. הטקס זמין גם בשקט.'; });
  const mix = (a,b,p) => a + (b-a) * p;
  const progress = (t,a,b) => { const p = Math.min(1,Math.max(0,(t-a)/(b-a))); return p*p*(3-2*p); };
  function build() {
    flock.replaceChildren(); birds = [];
    const count = snapshot.length, cols = Math.min(innerWidth < 600 ? 3 : 6, Math.max(1, Math.ceil(Math.sqrt(count * 1.7))));
    const rows = Math.ceil(count / cols);
    const list=dialog.querySelector('.light-accessible-words');list.replaceChildren();
    snapshot.forEach(word=>{const li=document.createElement('li');li.textContent=word;list.append(li);});
    snapshot.forEach((word,i) => {
      const node = document.createElement('div'); node.className = 'light-bird'; node.setAttribute('data-intention-index', String(i));
      const chars = Array.from(word), middle = Math.ceil(chars.length/2);
      const right = document.createElement('span'), left = document.createElement('span'), body = document.createElement('i');
      right.className = 'light-wing wing-right'; left.className = 'light-wing wing-left';
      const boundary = word.includes(' ') ? [...word.matchAll(/ /g)].reduce((best,m)=>Math.abs(m.index-middle)<Math.abs(best-middle)?m.index:best,word.indexOf(' '))+1 : middle;
      right.textContent = word.slice(0,boundary); left.textContent = word.slice(boundary);
      const whole=document.createElement('span');whole.className='light-whole';whole.textContent=word;const wings=document.createElementNS('http://www.w3.org/2000/svg','svg');wings.setAttribute('viewBox','0 0 180 80');wings.classList.add('light-dragonfly-wings');wings.innerHTML='<path class="upper-veins" d="M90 12 C66 -19 7 -35 5 -11 C7 6 61 18 90 12 M90 12 C114 -19 173 -35 175 -11 C173 6 119 18 90 12"/><path d="M90 12 C62 19 8 34 13 48 C20 61 66 43 90 18 M90 12 C118 19 172 34 167 48 C160 61 114 43 90 18"/>';node.append(wings,right,left,body,whole); flock.append(node);
      const rank = Math.ceil(i/2), side = i===0 ? 0 : i%2 ? -1 : 1;
      birds.push({node,right,left,whole,cols,rows,i,rank,side,x: (i%cols+.5)/cols*86+7,y: 23+(Math.floor(i/cols)+.5)/rows*67});
    });
    const threads = dialog.querySelector('.light-threads'); threads.replaceChildren();
    birds.slice(1).forEach((b,i) => {
      const line = document.createElementNS('http://www.w3.org/2000/svg','line');
      const previous = birds[Math.max(0,i-1)];
      line.setAttribute('x1', b.x+'%'); line.setAttribute('y1', b.y+'%'); line.setAttribute('x2', previous.x+'%'); line.setAttribute('y2', previous.y+'%'); threads.append(line);
    });
  }
  function fitHeart(width,height){
    const key=width+':'+height+':'+birds.length;if(key===heartKey)return;heartKey=key;
    // Actual contributions fill the heart body in compact staggered rows.
    const count=birds.length;
    const compactWidth=Math.min(width*.65,height*(.42+Math.sqrt(count)*.1)),compactHeight=compactWidth*.88;
    let rows=count===12?[2,4,3,2,1]:count===30?[4,6,6,5,4,3,2]:count===1?[1]:count===2?[2]:count===3?[2,1]:null;
    if(!rows){const r=Math.max(2,Math.ceil(Math.sqrt(count*1.4)));const weights=Array.from({length:r},(_,i)=>Math.max(.15,Math.sin((i+.8)/r*Math.PI))),sum=weights.reduce((a,b)=>a+b,0);rows=weights.map(w=>Math.max(1,Math.floor(w/sum*count)));while(rows.reduce((a,b)=>a+b,0)>count){const largest=rows.indexOf(Math.max(...rows));rows[largest]--;}let extra=count-rows.reduce((a,b)=>a+b,0);for(let i=0;extra;i=(i+1)%r){rows[i]++;extra--;}}
    const maxRow=Math.max(...rows);heartLayout=[];
    rows.forEach((n,row)=>{for(let j=0;j<n;j++){let x=(j-(n-1)/2)*.8/Math.max(1,maxRow-1);if(row===0&&n===2&&count>3)x=j===0?-.26:.26;heartLayout.push({x:50+x*compactWidth/width*100,y:47+((rows.length===1?.45:row/(rows.length-1))-.4)*compactHeight/height*65});}});
    heartSpacing=count<2?compactWidth*.4:Math.min(...heartLayout.flatMap((p,i)=>heartLayout.slice(i+1).map(q=>Math.hypot((p.x-q.x)*width/100,(p.y-q.y)*height/100))));
    const outline=[];for(let i=0;i<=180;i++){const a=2*Math.PI*i/180;outline.push({x:50+Math.pow(Math.sin(a),3)*compactWidth/width*45,y:47-(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a))*compactHeight/height*2.35});}
    dialog.querySelector('.light-heart path').setAttribute('d',outline.map((p,i)=>(i?'L':'M')+p.x.toFixed(2)+','+p.y.toFixed(2)).join(' ')+' Z');
  }
  function draw(ms) {
    const t = ms / total * 30, fold = progress(t,3,8), gather = progress(t,7,12), heart = progress(t,12,17), rise = progress(t,21,27);
    dialog.style.setProperty('--heart-open',String(heart*(1-rise)));
    dialog.style.setProperty('--light-open', String(progress(t,8,27)));
    dialog.style.setProperty('--sunrise',String(progress(t,19,28)));
    dialog.style.setProperty('--light-trace', String(progress(t,28,30)));
    dialog.classList.toggle('has-coda',t>=28);
    dialog.style.setProperty('--light-burst', String(Math.sin(Math.PI*progress(Math.min(t,27.8),25,30))));
    
    const width = Math.max(260, sky.clientWidth), height = Math.max(150, sky.clientHeight);fitHeart(width,height);
    birds.forEach(b => {
      const rankScale = Math.max(1, Math.ceil((birds.length-1)/2));
      const flockRow=Math.floor(Math.sqrt(b.i)), rowStart=flockRow*flockRow, slot=b.i-rowStart, rowWidth=2*flockRow+1;
      const flockRows=Math.ceil(Math.sqrt(birds.length));
      const vx=50+(slot-(rowWidth-1)/2)*64/Math.max(3,flockRows*2-1),vy=23+flockRow*48/Math.max(1,flockRows-1);
      let x = mix(b.x,vx,gather), y = mix(b.y,vy,gather);
      const {x:hx,y:hy}=heartLayout[b.i];
      x=mix(x,hx,heart);y=mix(y,hy,heart);
      if(!reduced.matches){const sweep=Math.sin(Math.PI*gather)*(1-heart);x+=Math.sin(b.i*.83+t*.45)*13*sweep;y+=Math.cos(b.i*.61+t*.37)*8*sweep;x+=Math.sin(t*.6)*1.4*gather*(1-rise);y+=Math.cos(t*.45)*.8*gather*(1-rise);}
      x = mix(x,50+(hx-50)*.18,rise); y = mix(y,-24+(hy-25)*.12,rise);
      const flap = reduced.matches ? 0 : Math.sin(t*4-b.i*.28)*15*fold;
      const flockScale=Math.min(.48,.48*Math.sqrt(12/birds.length));
      const heartScale=Math.min(flockScale,heartSpacing/(Math.min(width/b.cols*.92,160)*1.25));
      const scale = mix(1,mix(flockScale,heartScale,heart),gather)*mix(1,.35,rise);
      b.node.style.left = x+'%'; b.node.style.top = y+'%';
      const layoutKey=width+':'+height;
      if(b.layoutKey!==layoutKey){b.layoutKey=layoutKey;
      b.node.style.width = Math.min(width/b.cols*.92,160)+'px';
      const cellHeight=height*.67/b.rows;
      let font=Math.min(18,cellHeight*.36);
      b.node.style.fontSize=font+'px';
      while((b.node.offsetHeight>cellHeight*.85 || b.right.scrollWidth>b.right.clientWidth+1 || b.left.scrollWidth>b.left.clientWidth+1)&&font>4){font-=.5;b.node.style.fontSize=font+'px';}
      let wholeFont=Math.min(20,cellHeight*.44);b.whole.style.fontSize=wholeFont+'px';
      while(b.whole.offsetHeight>cellHeight*.85&&wholeFont>4){wholeFont-=.5;b.whole.style.fontSize=wholeFont+'px';}
      }
      b.node.style.transform = `translate(-50%,-50%) scale(${scale}) rotate(${mix(0,-9,rise)+(reduced.matches?0:Math.sin(t*1.15+b.i)*3*fold)}deg)`;
      b.node.style.opacity = String(1-progress(t,25.2,27.8));
      b.whole.style.opacity=String(1-progress(t,3,6));b.right.style.opacity=b.left.style.opacity=String(progress(t,3,6));
      b.node.style.setProperty('--wing-fold', fold);
      b.node.style.setProperty('--wing-tip', (fold*40)+'%');
      b.right.style.transform = `rotate(${-fold*22+flap}deg) skewY(${-fold*10}deg)`;
      b.left.style.transform = `rotate(${fold*22-flap}deg) skewY(${fold*10}deg)`;
    });
    const phase = t<4 ? 0 : t<9 ? 1 : t<17 ? 2 : t<21 ? 3 : t<28 ? 4 : 5;
    if (phase !== captionPhase) {
      captionPhase=phase; caption.textContent = ['כל כוונה היא כנף. יחד אנחנו להקה.','כל מה שהנחנו כאן מקבל כנפיים.','הכוונות שלנו נפגשות. הכוח שלנו מתחבר.','לב אחד. בכוח של כולנו יחד.','אל מקור האור הגבוה ביותר.','שייפתחו בנו הדרכים לתת לכוונות חיים.'][phase];
    }
  }
  function updateMusic(ms){if(music.paused||paused||musicFading)return;const t=ms/total*30;const swell=.2+.13*progress(t,20,27);music.volume=swell*(1-progress(t,28,30)*.65);}
  function tick(now) {
    if (!running || paused) return;
    elapsed = Math.min(total,elapsed+(now-last)); last=now; updateMusic(elapsed);draw(elapsed);
    if (elapsed < total) frame=requestAnimationFrame(tick); else finish();
  }
  function finish() {
    running=false; dialog.classList.add('is-landed'); pauseButton.hidden=true; replayButton.hidden=false; fadeMusic(1600);
    caption.textContent='';
  }
  function start() {
    if (running || !words.length) return;
    snapshot=[...words]; total=30000;
    running=true; paused=false; elapsed=0; captionPhase=-1;
    dialog.classList.remove('is-landed'); dialog.classList.toggle('is-reduced', reduced.matches);
    pauseButton.hidden=false; pauseButton.textContent='להשהות'; replayButton.hidden=true;
    build(); if (!dialog.open) dialog.showModal();
    // Reduced motion preserves the ritual duration with a quiet static composition.
    if (reduced.matches) { draw(total*2/3); }
    else draw(0);
    playMusic();
    if (!music.paused) music.volume=.2;
    last=performance.now();
    if(reduced.matches) {
      const quietTick = now => { if(!running||paused)return; elapsed=Math.min(total,elapsed+now-last);last=now;updateMusic(elapsed); if(elapsed>=total) {draw(total);finish();} else frame=requestAnimationFrame(quietTick); };
      frame=requestAnimationFrame(quietTick);
    } else frame=requestAnimationFrame(tick);
  }
  function close() {
    running=false; paused=false; cancelAnimationFrame(frame); fadeMusic();
    if(dialog.open)dialog.close(); launch.focus();
  }
  launch.addEventListener('click',start); replayButton.addEventListener('click',start);
  dialog.querySelector('[data-light-close]').addEventListener('click',close);
  dialog.addEventListener('cancel', e=>{e.preventDefault();close();});
  pauseButton.addEventListener('click',()=>{
    paused=!paused; pauseButton.textContent=paused?'להמשיך':'להשהות';
    if(paused){cancelAnimationFrame(frame);resumeMusic=!music.paused;fadeMusic(1200);}
    else {last=performance.now();if(resumeMusic)playMusic();frame=requestAnimationFrame(reduced.matches ? quietResume : tick);}
  });
  function quietResume(now){if(!running||paused)return;elapsed=Math.min(total,elapsed+now-last);last=now;updateMusic(elapsed);if(elapsed>=total){draw(total);finish();}else frame=requestAnimationFrame(quietResume);}
  window.addEventListener('focus-voice-stop',()=>{ if(!dialog.open)fadeMusic(); });
  window.addEventListener('pagehide',close);
  window.addEventListener('resize',()=>{if(dialog.open)draw(reduced.matches&&running?total*2/3:elapsed);});
  window.addEventListener('morning-ritual-audio',e=>{if(e.detail!=='intentions')fadeMusic();});
  document.addEventListener('play',e=>{if(e.target instanceof HTMLMediaElement&&!dialog.open)fadeMusic();},true);
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&running&&!paused)pauseButton.click();});
  window.KEREN_INTENTION_LIGHT={setWords,stop:close};
})();
