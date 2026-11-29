(()=>{'use strict';
window.mountBodyAnimation=(figure,kind,options={})=>{
const canvas=figure.querySelector('canvas'),replay=figure.querySelector('.motion-replay'),pause=figure.querySelector('.motion-pause'),status=figure.querySelector('.motion-status');
const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches,duration=10000;let raf=0,started=0,elapsed=0,playing=false,disposed=false,first=true,observer;
const draw=()=>{window.drawBodyMotion(canvas,kind,Math.min(10,elapsed/1000),true);canvas.dataset.elapsed=String(Math.round(elapsed));};
function setState(state,message){figure.dataset.motionState=state;status.textContent=message;pause.disabled=state==='waiting'||state==='ended';pause.textContent=state==='paused'?'המשך':'השהיה';}
function frame(now){if(disposed||!playing)return;elapsed=Math.min(duration,now-started);draw();if(elapsed>=duration){playing=false;raf=0;setState('ended','ההמחשה הסתיימה');return;}raf=requestAnimationFrame(frame);}
function run(reset=false){if(disposed)return;cancelAnimationFrame(raf);if(reset||elapsed>=duration)elapsed=0;playing=true;started=performance.now()-elapsed;setState('playing','המחשה אחת, ואז מנוחה');raf=requestAnimationFrame(frame);}
function stop(){if(!playing)return;elapsed=Math.min(duration,performance.now()-started);playing=false;cancelAnimationFrame(raf);raf=0;draw();setState('paused','בהשהיה');}
const replayHandler=()=>{first=false;run(true);},pauseHandler=()=>playing?stop():run(false);
replay.addEventListener('click',replayHandler);pause.addEventListener('click',pauseHandler);
const hidden=()=>{if(document.hidden)stop();};document.addEventListener('visibilitychange',hidden);
setState('waiting',reduced?'להפעלת ההמחשה, בחרי הפעלה שוב':'ההמחשה תתחיל כשתופיע על המסך');draw();
if(!reduced){observer=new IntersectionObserver(entries=>{if(disposed)return;for(const entry of entries){if(entry.isIntersecting&&first){first=false;run(true);}else if(!entry.isIntersecting&&playing)stop();}},{threshold:.2});observer.observe(canvas);}
return()=>{disposed=true;playing=false;cancelAnimationFrame(raf);observer?.disconnect();replay.removeEventListener('click',replayHandler);pause.removeEventListener('click',pauseHandler);document.removeEventListener('visibilitychange',hidden);};
};
})();
