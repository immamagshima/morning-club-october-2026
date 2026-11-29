(()=>{
const paper='#f5eedf',ink='#39332d',blue='#163fad',pink='#ed0874',orange='#ff651b';
const TAU=Math.PI*2;
function smooth(x){return x*x*(3-2*x)}
function cycle(t){const u=(t%10+10)%10;if(u<.7||u>9.3)return 0;return Math.sin((u-.7)/8.6*TAU);}
function wave(t){const u=(t%10+10)%10;return u<.6||u>9.4?0:smooth(Math.min(1,(u-.6)/.6))*smooth(Math.min(1,(9.4-u)/.6));}
function draw(canvas,kind,t,energy=true){const c=canvas.getContext('2d'),W=canvas.width,H=canvas.height;c.save();c.scale(W/800,H/800);c.fillStyle=paper;c.fillRect(0,0,800,800);
// Quiet paper grain, deterministic and identical across all frames.
let seed=41;for(let i=0;i<1900;i++){seed=(seed*16807)%2147483647;const x=seed%800;seed=(seed*16807)%2147483647;const y=seed%800;c.fillStyle=i%2?'#735a3a08':'#ffffff30';c.fillRect(x,y,1.2,1.2);}
c.save();c.translate(413,375);c.rotate(-.055);c.fillStyle='#ffd0df66';c.beginPath();c.moveTo(-163,-169);c.lineTo(138,-158);c.lineTo(159,158);c.lineTo(-151,174);c.closePath();c.fill();c.restore();
const step=Math.max(0,Math.min(2,(t-.6)/4.4));const envelope=wave(t),a=(step<=1?step:2-step)*TAU,sw=Math.sin(a)*envelope,cw=Math.cos(a)*envelope;
let hipX=kind==='hips'?18*sw:0,hipY=kind==='hips'?6*cw:0;
const shoulderX=kind==='hips'?hipX*.12:0,sy=kind==='shoulders'?-11*cw:0,sx=kind==='shoulders'?6*sw:0;
const headTurn=kind==='head'?Math.sin(Math.max(0,Math.min(1,(t-.7)/8.6))*TAU)*envelope:0;
const headX=400+shoulderX,headY=177,hipL=[365+hipX,437+hipY],hipR=[435+hipX,437+hipY];
const sl=[333+shoulderX-sx,270+sy],sr=[467+shoulderX+sx,270+sy];
function path(points,color=ink,width=3.4){c.beginPath();for(const p of points){if(p[0]==='M')c.moveTo(p[1],p[2]);if(p[0]==='L')c.lineTo(p[1],p[2]);if(p[0]==='C')c.bezierCurveTo(...p.slice(1));if(p[0]==='Q')c.quadraticCurveTo(...p.slice(1));}c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.lineJoin='round';c.stroke();}
function curve(...v){path(v)}
// Stable ground and relaxed planted feet.
c.fillStyle='#39332d0a';c.beginPath();c.ellipse(400,691,144,12,0,0,TAU);c.fill();
path([['M',258,700],['Q',395,706,542,700]],'#163fad33',1.3);
// Outer legs, soft knees and feet.
const kl=352+hipX*.13,kr=448+hipX*.13;
curve(['M',...hipL],['C',345+hipX,468+hipY,337+hipX*.5,514,kl-7,551],['C',kl-8,591,343,635,337,671],['Q',319,681,316,688],['Q',337,695,365,688]);
curve(['M',...hipR],['C',455+hipX,468+hipY,462+hipX*.5,514,kr+7,551],['C',kr+8,591,457,635,463,671],['Q',481,681,484,688],['Q',463,695,435,688]);
curve(['M',400+hipX,467+hipY],['C',388+hipX,494,382+hipX*.3,523,379,552],['C',377,599,371,639,365,688]);
curve(['M',400+hipX,467+hipY],['C',412+hipX,494,418+hipX*.3,523,421,552],['C',423,599,429,639,435,688]);
// Torso, gently curved clothing seams and natural clavicles.
curve(['M',383+shoulderX,218],['Q',383+shoulderX,241,369+shoulderX,251],['Q',351+shoulderX,256,...sl],['C',340+shoulderX,302+sy,353+hipX*.3,336,355+hipX*.6,365],['C',355+hipX*.7,395,347+hipX,415,...hipL]);
curve(['M',417+shoulderX,218],['Q',417+shoulderX,241,431+shoulderX,251],['Q',449+shoulderX,256,...sr],['C',460+shoulderX,302+sy,447+hipX*.3,336,445+hipX*.6,365],['C',445+hipX*.7,395,453+hipX,415,...hipR]);
path([['M',370+shoulderX,258+sy*.2],['Q',399+shoulderX,280+sy*.4,430+shoulderX,258+sy*.2]],ink,2.5);
path([['M',369+hipX,426+hipY],['Q',400+hipX,439+hipY,431+hipX,426+hipY]],'#39332d88',2);
path([['M',386+hipX,460+hipY],['Q',400+hipX,452+hipY,414+hipX,460+hipY]],'#39332d66',1.8);
// Arms are attached to moving shoulder joints; wrists relax beside the thighs.
for(const side of [-1,1]){const s=side<0?sl:sr,x=s[0],y=s[1],el=400+side*100+shoulderX,wr=400+side*99+shoulderX;
curve(['M',x,y],['C',x+side*17,y+21,el+side*8,328+sy*.4,el,363+sy*.3],['C',el-side*2,403+sy*.3,wr+side*3,440,wr,465],['Q',wr-side*4,480,wr-side*8,480]);
curve(['M',x-side*12,y+27],['C',x+side*2,320+sy*.4,el-side*12,343,el-side*13,365],['C',el-side*15,401,wr-side*16,436,wr-side*14,458],['Q',wr-side*20,474,wr-side*16,478]);
path([['M',wr-side*7,463],['Q',wr-side*7,473,wr-side*8,480]],ink,2);}
// Warm human face with a small nose and a soft bob, not a stick figure.
const hw=32-6*Math.abs(headTurn),hx=headX+headTurn*3;
c.fillStyle=paper;c.beginPath();c.ellipse(hx,headY,hw,43,0,0,TAU);c.fill();
path([['M',hx-hw,175],['C',hx-hw-4,131,hx+hw+5,128,hx+hw,175],['C',hx+hw+2,204,hx+15,222,hx,223],['C',hx-18,221,hx-hw-1,202,hx-hw,175]],ink,3.1);
path([['M',hx-hw-1,175],['Q',hx-hw-8,199,hx-hw-4,219],['Q',hx-25,227,hx-20,215]],ink,2.8);
path([['M',hx+hw-1,171],['Q',hx+hw+8,200,hx+hw+4,216],['Q',hx+26,222,hx+23,214]],ink,2.8);
path([['M',hx-hw+1,169],['Q',hx-8+headTurn*7,163,hx+10+headTurn*7,148],['Q',hx+19,167,hx+hw,172]],ink,2.4);
const face=headTurn*10;
path([['M',hx+face-15,182],['Q',hx+face-11,184,hx+face-7,182]],ink,1.6);
path([['M',hx+face+6,182],['Q',hx+face+10,184,hx+face+14,182]],ink,1.6);
path([['M',hx+face+1,184],['L',hx+face+4+headTurn*2,195],['Q',hx+face+1,198,hx+face-2,196]],ink,1.5);
path([['M',hx+face-6,205],['Q',hx+face,208,hx+face+6,205]],ink,1.5);
// A loose cobalt contour records a direction; the warm thread is purely artistic.
if(energy){c.save();c.globalAlpha=.68;
if(kind==='head'){
path([['M',321,181],['C',335,151,464,151,480,181]],blue,1.7);path([['M',333,208],['C',366,229,439,227,467,208]],blue,1.3);
const x=400+83*headTurn,y=172+9*Math.abs(headTurn);c.fillStyle=orange;c.beginPath();c.arc(x,y,4,0,TAU);c.fill();
}else if(kind==='shoulders'){
for(const side of [-1,1]){c.save();c.translate(400+side*87,276);c.rotate(-side*.26);c.strokeStyle=blue;c.lineWidth=1.6;c.beginPath();c.ellipse(0,0,24,39,0,Math.PI*.18,Math.PI*1.75);c.stroke();const ang=a+side*.2;c.fillStyle=orange;c.beginPath();c.arc(24*Math.cos(ang),39*Math.sin(ang),4,0,TAU);c.fill();c.restore();}
}else{c.strokeStyle=blue;c.lineWidth=1.7;c.beginPath();c.ellipse(400+hipX*.25,438,107,34,-.06,0,TAU);c.stroke();c.fillStyle=orange;c.beginPath();c.arc(400+107*Math.sin(a),438+34*Math.cos(a),4,0,TAU);c.fill();}
const drift=t/10*TAU;
path([['M',257,635],['C',220+8*Math.sin(drift),546,256,477,239,393],['C',219,298,256,228,290,207]],'#ed087466',1.5);
path([['M',536,620],['C',575,548,541,474,560,395],['C',582,310,545,228,515,217]],'#ff651b66',1.5);
c.restore();}
c.restore();}
window.drawBodyMotion=draw;
})();
