/* כל הזכויות שמורות © 2026, קרן בן עמי, אמא מגשימה */
(()=>{'use strict';const scene=document.querySelector('[data-scene-id="closing-song"] .scene-inner');if(!scene)return;
const panel=document.createElement('section');panel.className='closing-votes';panel.setAttribute('aria-label','בחירות החדר לסיום');
const title=document.createElement('p');title.textContent='מה בא לכן עכשיו? בוחרות בלינק המשתתפת.';panel.append(title);
const field=document.createElement('div');field.className='closing-vote-field';panel.append(field);
const choices=[['song','שיר'],['mantra','מנטרה'],['inspiration','סרטון השראה'],['cards','קלפים']];const counters=new Map();
for(const [key,label]of choices){const card=document.createElement('div');card.className='closing-vote-paper';const name=document.createElement('span');name.textContent=label;const count=document.createElement('strong');count.textContent='0';card.append(name,count);field.append(card);counters.set(key,{card,count});}
const status=document.createElement('p');status.className='closing-vote-status';status.setAttribute('role','status');status.textContent='עוד אין בחירות בחדר.';panel.append(status);
const media=scene.querySelector('.closing-media');if(media)media.before(panel);else scene.append(panel);
const room=new URLSearchParams(location.search).get('room')||'kama-bakol-club-2026';let busy=false,last='';
async function refresh(){if(busy||document.hidden||document.body.dataset.scene!=='closing-song')return;busy=true;try{const response=await fetch('/api/closing-votes?room='+encodeURIComponent(room),{cache:'no-store',signal:AbortSignal.timeout(8000)});if(!response.ok)throw new Error();const data=await response.json();const signature=JSON.stringify(data);if(signature===last)return;last=signature;const max=Math.max(...Object.values(data.counts));for(const[key,{card,count}]of counters){count.textContent=String(data.counts[key]||0);card.classList.toggle('is-leading',max>0&&data.counts[key]===max);}status.textContent=data.total?`${data.total===1?"בחירה אחת":data.total+" בחירות"} בחדר. את בוחרת איך נסגור יחד.`:'עוד אין בחירות בחדר.';}catch(_){status.textContent='הספירה מחכה לחיבור. הבחירות שכבר התקבלו נשארות על המסך.';}finally{busy=false;}}
new MutationObserver(refresh).observe(document.body,{attributes:true,attributeFilter:['data-scene']});document.addEventListener('visibilitychange',refresh);setInterval(refresh,1500);refresh();
})();
