/* כל הזכויות שמורות © 2026, קרן בן עמי, אמא מגשימה */
(() => {
  'use strict';
  const wall=document.getElementById('movementShareWall');
  if(!wall||document.getElementById('journeyHeartButton'))return;
  const host=wall.querySelector('.movement-field-toolbar')||wall;
  const launch=document.createElement('button');launch.type='button';launch.id='journeyHeartButton';launch.className='primary-button';launch.textContent='אוספות את הדרך אל הלב';host.append(launch);
  const notice=document.createElement('span');notice.className='journey-notice';notice.setAttribute('role','status');host.append(notice);
  const music=new Audio('assets/audio/loops/muses-09.m4a');music.loop=true;music.volume=.2;
  const media=matchMedia('(prefers-reduced-motion: reduce)');
  const dialog=document.createElement('dialog');dialog.className='intention-light-dialog journey-dialog';dialog.setAttribute('aria-labelledby','journeyHeartTitle');
  dialog.innerHTML=`<div class="light-shell"><header class="light-header"><span>קרן בן עמי <small>אמא מגשימה</small></span><button type="button" class="secondary-button" data-journey-close>לחזור לשיתופים</button></header>
    <div class="light-heading"><p>חוטי הדרך של כולנו</p><h2 id="journeyHeartTitle">מהכניסה אל הלב</h2><p data-journey-caption role="status">כל אחת באה עם משהו. כל אחת נושאת איתה דרך.</p></div>
    <ul class="light-accessible-words journey-accessible"></ul>
    <div class="light-sky journey-sky" aria-hidden="true"><div class="journey-heart-paper"></div><svg class="journey-threads" viewBox="0 0 1000 700" preserveAspectRatio="none"></svg><svg class="journey-heart-filaments" viewBox="200 150 600 430" preserveAspectRatio="xMidYMid meet"></svg><div class="journey-pairs"></div></div>
    <div class="journey-coda ritual-coda" role="status"><span>הדרך שעשינו נשארת איתנו.</span><small>מכאן, צעד אחד אל היום.</small></div><footer class="light-footer"><div class="light-playback"><button type="button" class="secondary-button" data-journey-pause>להשהות</button><button type="button" class="secondary-button" data-journey-music aria-pressed="false">♫ נעימת רקע</button><button type="button" class="secondary-button" data-journey-replay hidden>לפגוש שוב את הדרך</button></div><small>כל הזכויות שמורות © 2026, קרן בן עמי, אמא מגשימה</small></footer></div>`;
  document.body.append(dialog);
  const sky=dialog.querySelector('.journey-sky'),stage=dialog.querySelector('.journey-pairs'),lines=dialog.querySelector('.journey-threads');
  const filaments=dialog.querySelector('.journey-heart-filaments');
  for(const [side,d] of [['left','M500 535 C460 490 285 365 305 270 C320 170 445 180 500 245'],['right','M500 245 C555 180 680 170 695 270 C715 365 540 490 500 535']]){const path=document.createElementNS('http://www.w3.org/2000/svg','path');path.dataset.side=side;path.setAttribute('d',d);path.setAttribute('pathLength','1');filaments.append(path);}
  const steps=document.createElementNS('http://www.w3.org/2000/svg','svg');steps.setAttribute('viewBox','200 150 600 430');steps.classList.add('journey-step-traces');sky.append(steps);
  const stepDots=[];const colors=['#163fad','#c02d73','#e77f46','#9b7540','#75628d'];
  for(let i=0;i<18;i++){const path=filaments.children[i%2],point=path.getPointAtLength(path.getTotalLength()*(i/18));const dot=document.createElementNS('http://www.w3.org/2000/svg','g');dot.setAttribute('fill',colors[i%colors.length]);dot.innerHTML='<path d="M-4 11 C-9 5 -6 0 -7 -6 C-9 -15 4 -18 7 -10 C10 -3 3 0 4 6 C6 14 -1 17 -4 11Z"/><circle cx="-5" cy="-21" r="3.4"/><circle cx="1" cy="-22" r="2.7"/><circle cx="6" cy="-20" r="2.3"/><circle cx="10" cy="-17" r="1.9"/><circle cx="12" cy="-13" r="1.6"/>';steps.append(dot);stepDots.push({dot,x:point.x,y:point.y,i,size:.6+(i%5)*.12});}
  function letterInk(el){const words=el.textContent.split(/(\s+)/u);el.replaceChildren();const letters=[];for(const word of words){if(!word.trim()){el.append(document.createTextNode(word));continue;}const run=document.createElement('span');run.className='journey-ink-word';for(const char of Array.from(word)){const glyph=document.createElement('span');glyph.className='journey-ink-letter';glyph.textContent=char;run.append(glyph);letters.push(glyph);}el.append(run);}return letters;}
  const caption=dialog.querySelector('[data-journey-caption]'),pauseButton=dialog.querySelector('[data-journey-pause]'),musicButton=dialog.querySelector('[data-journey-music]'),replay=dialog.querySelector('[data-journey-replay]');
  let pairs=[],snapshot=[],nodes=[],running=false,paused=false,elapsed=0,last=0,frame,fadeFrame,fading=false,playRevision=0,resumeMusic=false,musicWanted=false,phase=-1;
  const duration=30000;
  const blend=(a,b,p)=>a+(b-a)*p;
  function ease(t,a,b){const p=Math.max(0,Math.min(1,(t-a)/(b-a)));return p*p*(3-2*p);}
  function setPairs(values){pairs=(Array.isArray(values)?values:[]).filter(p=>typeof p?.entryPhrase==='string'&&p.entryPhrase.trim()&&typeof p?.exitPhrase==='string'&&p.exitPhrase.trim()).map(p=>({entryPhrase:p.entryPhrase,exitPhrase:p.exitPhrase}));launch.disabled=!pairs.length;notice.textContent=pairs.length?'':'הטקס ייפתח אחרי שיתוף הכניסה והיציאה הראשון.';}
  function fromDOM(){setPairs([...wall.querySelectorAll('.movement-share')].map(n=>({entryPhrase:n.querySelector('.movement-entry')?.textContent||'',exitPhrase:n.querySelector('.movement-exit')?.textContent||''})));}
  fromDOM();
  new MutationObserver(fromDOM).observe(wall.querySelector('#movementFlowContent')||wall,{childList:true,subtree:true,characterData:true});
  window.addEventListener('movement-voice-words',event=>{
    const grouped=new Map();for(const entry of Array.isArray(event.detail)?event.detail:[]){if(!entry?.pairId)continue;const pair=grouped.get(entry.pairId)||{};if(entry.phase==='entry')pair.entryPhrase=entry.word;if(entry.phase==='exit')pair.exitPhrase=entry.word;grouped.set(entry.pairId,pair);}setPairs([...grouped.values()]);
  });
  function syncMusic(){musicButton.setAttribute('aria-pressed',String(!music.paused));musicButton.textContent=music.paused?'♫ נעימת רקע':'Ⅱ לעצור נעימה';}
  music.addEventListener('play',syncMusic);music.addEventListener('pause',syncMusic);
  function fadeMusic(ms=1200){musicWanted=false;++playRevision;cancelAnimationFrame(fadeFrame);if(music.paused){fading=false;return;}fading=true;const start=performance.now(),level=music.volume;function fade(now){const p=Math.min(1,(now-start)/ms);music.volume=level*(1-p);if(p<1)fadeFrame=requestAnimationFrame(fade);else{music.pause();music.volume=.2;fading=false;}}fadeFrame=requestAnimationFrame(fade);}
  async function playMusic(){window.dispatchEvent(new Event('movement-voice-stop'));window.dispatchEvent(new Event('focus-voice-stop'));window.dispatchEvent(new CustomEvent('morning-ritual-audio',{detail:'journey'}));document.querySelectorAll('audio').forEach(a=>window.KAMA_AUDIO_FADE.pause(a));cancelAnimationFrame(fadeFrame);fading=false;const version=++playRevision;musicWanted=true;music.volume=.2;try{await music.play();if(version!==playRevision&&!musicWanted&&!fading)fadeMusic();}catch(_){caption.textContent='אפשר לפגוש את הדרך גם בשקט. הנעימה לא נפתחה.';}}
  musicButton.addEventListener('click',()=>music.paused?playMusic():fadeMusic());
  window.addEventListener('morning-ritual-audio',e=>{if(e.detail!=='journey')fadeMusic();});
  window.addEventListener('movement-voice-stop',()=>{if(!dialog.open)fadeMusic();});
  music.addEventListener('error',()=>{notice.textContent='הנעימה אינה זמינה כרגע. הטקס זמין גם בשקט.';});
  function text(prefix,value){return /^(נכנסתי|אני יוצאת|נִכְנַסְתִּי|אֲנִי יוֹצֵאת)/u.test(value)?value:prefix+value;}
  function build(){
    stage.replaceChildren();lines.replaceChildren();nodes=[];const list=dialog.querySelector('.journey-accessible');list.replaceChildren();
    const n=snapshot.length,cols=Math.min(innerWidth<600?2:5,Math.max(1,Math.round(Math.sqrt(n*1.2)))),rows=Math.ceil(n/cols);
    const compact=n<6?.62:n<15?.8:1;
    let counts=n===12?[2,4,3,2,1]:n===30?[4,6,6,5,4,3,2]:null;
    if(!counts){const r=Math.max(1,Math.ceil(Math.sqrt(n*1.4)));const weights=Array.from({length:r},(_,i)=>Math.max(.16,Math.sin((i+.7)/r*Math.PI)));const sum=weights.reduce((a,b)=>a+b,0);counts=weights.map(w=>Math.max(1,Math.floor(w/sum*n)));while(counts.reduce((a,b)=>a+b,0)>n){const largest=counts.indexOf(Math.max(...counts));counts[largest]--;}let extra=n-counts.reduce((a,b)=>a+b,0);for(let i=0;extra;i=(i+1)%r){counts[i]++;extra--;}}
    const targets=[];const maxRow=Math.max(...counts);counts.forEach((count,row)=>{for(let j=0;j<count;j++)targets.push({x:50+(j-(count-1)/2)*62/maxRow*compact,y:14+(row+.5)*65/counts.length});});
    snapshot.forEach((pair,i)=>{
      const card=document.createElement('div');card.className='journey-pair';
      const entry=document.createElement('span'),exit=document.createElement('strong'),knot=document.createElement('i');entry.className='journey-entry';exit.className='journey-exit';entry.textContent=text('נכנסתי עם ',pair.entryPhrase);exit.textContent=text('אני יוצאת עם ',pair.exitPhrase);card.append(entry,knot,exit);stage.append(card);
      const li=document.createElement('li');li.textContent=entry.textContent+'. '+exit.textContent;list.append(li);
      const path=document.createElementNS('http://www.w3.org/2000/svg','path');path.setAttribute('pathLength','1');lines.append(path);
      // A full paper heart made of equal paired stories, never an emotion score.
      const hx=targets[i].x,hy=targets[i].y;
      const glyphs=[...letterInk(entry),...letterInk(exit)];
      nodes.push({card,entry,exit,path,glyphs,i,cols,rows,targetRows:counts.length,targetCols:maxRow,x:8+(i%cols+.5)*84/cols,y:12+(Math.floor(i/cols)+.5)*76/rows,hx,hy,fitKey:''});
    });
  }
  function draw(ms){
    const t=ms/duration*30,gather=ease(t,5,12),settle=ease(t,10,16),open=ease(t,18,24),land=ease(t,26,29);
    dialog.classList.toggle('has-coda',t>=26);
    const becomeSteps=ease(t,18,24),vanishSteps=ease(t,25,26);for(const d of stepDots){const tx=475+(d.i%2)*50,ty=180+d.i*19;d.dot.style.opacity=String(ease(t,17+d.i*.07,19+d.i*.07)*(1-vanishSteps));d.dot.setAttribute('transform',`translate(${blend(d.x,tx,becomeSteps)} ${blend(d.y,ty,becomeSteps)}) rotate(${d.i%2?18:-18}) scale(${d.size*(d.i%2?-1:1)} ${d.size})`);}
    dialog.style.setProperty('--journey-weave',gather);
    const left=filaments.querySelector('[data-side=left]'),right=filaments.querySelector('[data-side=right]');
    left.setAttribute('transform',`translate(${-410*open} ${-12*Math.sin(open*Math.PI)}) rotate(${-7*open} 500 350)`);right.setAttribute('transform',`translate(${410*open} ${-12*Math.sin(open*Math.PI)}) rotate(${7*open} 500 350)`);left.style.opacity=right.style.opacity=String(1-open);
    dialog.style.setProperty('--journey-heart',settle);dialog.style.setProperty('--journey-step',open);dialog.style.setProperty('--journey-land',land);
    const width=sky.clientWidth,height=sky.clientHeight;
    for(const n of nodes){
      const arc=media.matches?0:Math.sin(gather*Math.PI);const turn=n.i%2?1:-1;
      const x=blend(n.x,n.hx,gather)+turn*Math.sin(n.i*.71+gather*3.3)*arc*12,y=blend(n.y,n.hy,gather)+Math.cos(n.i*.83+gather*2.5)*arc*9;
      const key=width+':'+height;if(n.fitKey!==key){n.fitKey=key;n.card.style.width=Math.min(220,width*.84/n.cols*.91)+'px';let size=Math.min(23,height*.76/n.rows*.2);n.card.style.fontSize=size+'px';while(n.card.offsetHeight>height*.76/n.rows*.85&&size>5){size-=.5;n.card.style.fontSize=size+'px';}n.targetScale=Math.min(.7,width*.62/n.targetCols*.8/n.card.offsetWidth,height*.65/n.targetRows*.8/n.card.offsetHeight);}
      n.card.style.left=x+'%';n.card.style.top=y+'%';const scale=blend(1,n.targetScale,gather);
      n.card.style.transform=`translate(-50%,-50%) scale(${scale}) rotate(${Math.sin(n.i*1.4)*blend(2,.8,gather)}deg)`;n.card.style.opacity=1-ease(t,12,16);const ink=ease(t,6,12);for(let j=0;j<n.glyphs.length;j++){const g=n.glyphs[j];g.style.transform=`translate(${Math.sin(j*.65)*ink*8}px,${(j%2?1:-1)*ink*4}px) scale(${1+ink*.45},${1-ink*.9})`;g.style.opacity=String(1-ease(t,10,15));}n.card.style.setProperty('--ink-knot',settle);
      const sx=n.x*10,sy=n.y*7,ex=x*10,ey=y*7;n.path.setAttribute('d',`M${sx} ${sy} C${sx+Math.sin(n.i*.7)*140} ${sy-110} ${ex-120} ${ey+90} ${ex} ${ey}`);n.path.style.strokeDashoffset=1-ease(t,6,16);n.path.style.opacity=.85*(1-ease(t,14,18));
    }
        const current=t<6?0:t<12?1:t<18?2:t<26?3:4;
    if(current!==phase){phase=current;caption.textContent=['כל אחת באה עם משהו. כל אחת נושאת איתה דרך.','בין מה שבא איתנו לבין מה שאנחנו לוקחות, נפרש חוט של דרך.','הדרכים שלנו נפגשות. כל אחת נשארת היא.','מה שפגשנו כאן הולך איתנו אל היום.',''][phase];}
  }
  function updateMusic(){if(!music.paused&&!fading)music.volume=(.18+.1*ease(elapsed/1000,16,25))*(1-ease(elapsed/1000,28,30)*.6);}
  function tick(now){if(!running||paused)return;elapsed=Math.min(duration,elapsed+now-last);last=now;updateMusic();if(!media.matches)draw(elapsed);if(elapsed<duration)frame=requestAnimationFrame(tick);else{draw(duration);running=false;pauseButton.hidden=true;replay.hidden=false;fadeMusic(1800);}}
  function start(){if(running||!pairs.length)return;snapshot=pairs.map(p=>({...p}));running=true;paused=false;elapsed=0;phase=-1;replay.hidden=true;pauseButton.hidden=false;pauseButton.textContent='להשהות';build();if(!dialog.open)dialog.showModal();draw(media.matches?25000:0);playMusic();last=performance.now();frame=requestAnimationFrame(tick);}
  function close(){running=false;paused=false;cancelAnimationFrame(frame);fadeMusic();if(dialog.open)dialog.close();launch.focus();}
  launch.addEventListener('click',start);replay.addEventListener('click',start);dialog.querySelector('[data-journey-close]').addEventListener('click',close);dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
  pauseButton.addEventListener('click',()=>{paused=!paused;pauseButton.textContent=paused?'להמשיך':'להשהות';if(paused){cancelAnimationFrame(frame);resumeMusic=!music.paused;fadeMusic(1200);}else{if(resumeMusic)playMusic();last=performance.now();frame=requestAnimationFrame(tick);}});
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&running&&!paused)pauseButton.click();});window.addEventListener('pagehide',close);
  window.addEventListener('resize',()=>{if(dialog.open)draw(media.matches&&running?25000:elapsed);});
  window.KEREN_JOURNEY_HEART={setPairs,stop:close};
})();
