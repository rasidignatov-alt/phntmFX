"use strict";
const $=s=>document.querySelector(s);
const cv=$('#c'),cx=cv.getContext('2d'),oc=document.createElement('canvas'),ox=oc.getContext('2d',{willReadFrequently:true});
oc.width=cv.width;oc.height=cv.height;
const S={media:[],v:[],a:[],sel:null,t:0,play:false,z:60,tab:'media',exp:false,rec:null};
let uid=1,AC,DEST;
const G0=()=>({b:0,c:0,s:0,w:0,t:0});
const LOOKS=[['Cinematic',{b:-5,c:25,s:-10,w:12,t:-5}],['Neon Pop',{b:5,c:30,s:60,w:-10,t:15}],['Vintage',{b:8,c:-15,s:-35,w:30,t:8}],['Noir B&W',{b:0,c:40,s:-100,w:0,t:0}],['Golden Hour',{b:10,c:10,s:20,w:45,t:0}],['Arctic',{b:5,c:15,s:-5,w:-40,t:-5}],['Punchy',{b:0,c:35,s:35,w:0,t:0}],['Faded',{b:15,c:-25,s:-20,w:5,t:0}]];
const FXP=[['Light shake',{shake:2}],['Earthquake',{shake:8}],['Fade in',{tr:'fade'}],['Slide in',{tr:'slide'}],['Zoom punch',{tr:'zoom',shake:3}],['Wipe',{tr:'wipe'}]];
let custom=[];try{custom=JSON.parse(localStorage.getItem('phntmfx-cc')||'[]')}catch(e){}
const saveCustom=()=>{try{localStorage.setItem('phntmfx-cc',JSON.stringify(custom))}catch(e){}};
const fmt=t=>Math.floor(t/60)+':'+(t%60).toFixed(1).padStart(4,'0');
function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(toast.h);toast.h=setTimeout(()=>t.classList.remove('on'),1800)}

/* ---------- audio graph (needed for export audio) ---------- */
function audio(){if(!AC){AC=new(window.AudioContext||window.webkitAudioContext)();DEST=AC.createMediaStreamDestination()}if(AC.state!=='running')AC.resume()}
function wire(m){if(m.wired||m.kind==='image')return;m.wired=1;const s=AC.createMediaElementSource(m.el);s.connect(DEST);s.connect(AC.destination)}

/* ---------- model ---------- */
const total=()=>Math.max(0,...[S.v,S.a].map(tr=>tr.length?tr[tr.length-1].start+tr[tr.length-1].dur:0));
function layout(){[S.v,S.a].forEach(tr=>{let x=0;tr.forEach(c=>{c.start=x;x+=c.dur})})}
const trackOf=c=>S.v.includes(c)?S.v:S.a;
function addClip(m){audio();S.media.forEach(wire);
  const c={id:uid++,m,in:0,dur:m.kind==='image'?5:m.len,g:G0(),shake:0,tr:'none'};
  (m.kind==='audio'?S.a:S.v).push(c);S.sel=c;layout();ui();toast('Added to timeline')}
function split(){const c=curClip();if(!c)return toast('Move the playhead over a clip');
  const lt=S.t-c.start;if(lt<.1||c.dur-lt<.1)return toast('Playhead is too close to the clip edge');
  const n={...c,id:uid++,g:{...c.g},in:c.in+lt,dur:c.dur-lt,tr:'none'};c.dur=lt;
  const tr=trackOf(c);tr.splice(tr.indexOf(c)+1,0,n);S.sel=n;layout();ui()}
function curClip(){return [...S.v,...S.a].find(c=>S.t>=c.start&&S.t<c.start+c.dur&&(!S.sel||true)&&(c===S.sel||!S.sel||!(S.sel.start<=S.t&&S.t<S.sel.start+S.sel.dur)))||null}
function del(){const c=S.sel;if(!c)return toast('Select a clip first');const tr=trackOf(c);tr.splice(tr.indexOf(c),1);S.sel=null;layout();ui()}
function move(d){const c=S.sel;if(!c)return toast('Select a clip first');const tr=trackOf(c),i=tr.indexOf(c),j=i+d;if(j<0||j>=tr.length)return;[tr[i],tr[j]]=[tr[j],tr[i]];layout();ui()}

/* ---------- import ---------- */
$('#imp').onclick=()=>$('#file').click();
$('#file').onchange=async e=>{
  for(const f of e.target.files){
    const url=URL.createObjectURL(f),k=f.type.startsWith('image')?'image':f.type.startsWith('audio')?'audio':'video';
    const m={id:uid++,kind:k,url,name:f.name,len:5};
    if(k==='image'){m.el=new Image();m.el.src=url;await m.el.decode().catch(()=>{})}
    else{const el=document.createElement(k==='video'?'video':'audio');el.playsInline=true;el.preload='auto';el.src=url;
      await new Promise(r=>{el.onloadedmetadata=r;el.onerror=r});m.len=isFinite(el.duration)?el.duration:5;m.el=el}
    S.media.push(m)}
  e.target.value='';S.tab='media';ui()};

/* ---------- rendering ---------- */
function fit(c2,el,w,h){const iw=el.videoWidth||el.naturalWidth,ih=el.videoHeight||el.naturalHeight;if(!iw)return;
  const s=Math.max(w/iw,h/ih);c2.drawImage(el,(w-iw*s)/2,(h-ih*s)/2,iw*s,ih*s)}
function grade(g){if(!(g.b||g.c||g.s||g.w||g.t))return;
  const w=oc.width,h=oc.height,im=ox.getImageData(0,0,w,h),d=im.data,B=g.b*2.55,cc=g.c*1.5,f=259*(cc+255)/(255*(259-cc)),sa=1+g.s/100,W=g.w*.6,T=g.t*.5;
  for(let i=0;i<d.length;i+=4){let r=d[i]+W,gg=d[i+1]-T,b=d[i+2]-W;const y=.3*r+.59*gg+.11*b;
    r=y+(r-y)*sa;gg=y+(gg-y)*sa;b=y+(b-y)*sa;d[i]=f*(r+B-128)+128;d[i+1]=f*(gg+B-128)+128;d[i+2]=f*(b+B-128)+128}
  ox.putImageData(im,0,0)}
function draw(){const w=cv.width,h=cv.height;cx.fillStyle='#000';cx.fillRect(0,0,w,h);
  const c=S.v.find(c=>S.t>=c.start&&S.t<c.start+c.dur);if(!c)return;
  const el=c.m.el;if(c.m.kind==='video'&&el.readyState<2)return;
  ox.clearRect(0,0,w,h);fit(ox,el,w,h);grade(c.g);
  const lt=S.t-c.start,p=c.tr==='none'?1:Math.min(1,lt/.6),e=1-(1-p)*(1-p);
  cx.save();
  if(c.shake){const a=c.shake*h/270,k=S.t*40;
    cx.translate(Math.sin(k*1.3)*a+(Math.random()-.5)*a,Math.cos(k*1.7)*a+(Math.random()-.5)*a);
    const s=1.02+c.shake*.01;cx.translate(w/2,h/2);cx.scale(s,s);cx.translate(-w/2,-h/2)}
  if(c.tr==='fade')cx.globalAlpha=e;
  if(c.tr==='slide')cx.translate((1-e)*w,0);
  if(c.tr==='zoom'){cx.globalAlpha=e;const s=1+(1-e)*.6;cx.translate(w/2,h/2);cx.scale(s,s);cx.translate(-w/2,-h/2)}
  if(c.tr==='wipe'){cx.beginPath();cx.rect(0,0,w*e,h);cx.clip()}
  cx.drawImage(oc,0,0);cx.restore()}
function sync(){const act=new Set();
  for(const tr of [S.v,S.a]){const c=tr.find(c=>S.t>=c.start&&S.t<c.start+c.dur);if(!c||c.m.kind==='image')continue;
    const el=c.m.el,want=c.in+S.t-c.start;act.add(el);
    if(S.play){if(el.paused){el.currentTime=want;el.play().catch(()=>{})}else if(Math.abs(el.currentTime-want)>.35)el.currentTime=want}
    else{if(!el.paused)el.pause();if(Math.abs(el.currentTime-want)>.04)el.currentTime=want}}
  S.media.forEach(m=>{if(m.kind!=='image'&&!act.has(m.el)&&!m.el.paused)m.el.pause()})}
let last=0;
function tick(ts){const dt=Math.min(.1,(ts-last)/1000);last=ts;
  if(S.play){S.t+=dt;const T=total();
    if(S.t>=T){S.t=T;pause();if(S.exp)finish()}
    else if(S.exp)$('#exp').textContent='Exporting '+Math.round(S.t/T*100)+'%'}
  sync();draw();
  $('#ph').style.left=S.t*S.z+'px';$('#tc').textContent=fmt(S.t)+' / '+fmt(total());
  if(S.play){const sc=$('#sc'),x=S.t*S.z;if(x>sc.scrollLeft+sc.clientWidth-40||x<sc.scrollLeft)sc.scrollLeft=x-40}
  requestAnimationFrame(tick)}
requestAnimationFrame(tick);

/* ---------- transport ---------- */
function playNow(){audio();S.media.forEach(wire);if(S.t>=total()-.05)S.t=0;S.play=true;$('#play').textContent='⏸'}
function pause(){S.play=false;$('#play').textContent='▶'}
$('#play').onclick=()=>S.play?pause():playNow();
$('#back').onclick=()=>{S.t=0;$('#sc').scrollLeft=0};
addEventListener('keydown',e=>{if(e.code==='Space'&&!/INPUT|SELECT/.test(e.target.tagName)){e.preventDefault();$('#play').click()}});
$('#res').onchange=e=>{const h=+e.target.value,w=Math.round(h*16/9/2)*2;cv.width=oc.width=w;cv.height=oc.height=h};
$('#split').onclick=split;$('#del').onclick=del;$('#ml').onclick=()=>move(-1);$('#mr').onclick=()=>move(1);
$('#zi').onclick=()=>{S.z=Math.min(240,S.z*1.4);tl()};$('#zo').onclick=()=>{S.z=Math.max(12,S.z/1.4);tl()};

/* ---------- timeline ---------- */
function tl(){const z=S.z,T=Math.max(total()+8,20);
  $('#inner').style.width=T*z+'px';
  const step=z>=100?1:z>=40?2:z>=20?5:10;let r='';
  for(let s=0;s<T;s+=step)r+=`<i style="left:${s*z}px">${s}s</i>`;$('#ruler').innerHTML=r;
  const mk=tr=>tr.map(c=>`<div class="cl${c===S.sel?' sel':''}" data-id="${c.id}" style="left:${c.start*z}px;width:${Math.max(8,c.dur*z-2)}px">${c.m.name}</div>`).join('');
  $('#tv').innerHTML=mk(S.v);$('#ta').innerHTML=mk(S.a)}
$('#inner').addEventListener('click',e=>{const el=e.target.closest('.cl');if(!el)return;
  S.sel=[...S.v,...S.a].find(c=>c.id==el.dataset.id);tl();if(S.tab==='clip'||S.tab==='color')panel()});
const ruler=$('#ruler');
function scrub(e){const r=ruler.getBoundingClientRect();S.t=Math.max(0,Math.min(total(),(e.clientX-r.left)/S.z));if(S.play)pause()}
ruler.onpointerdown=e=>{ruler.setPointerCapture(e.pointerId);scrub(e);ruler.onpointermove=scrub};
ruler.onpointerup=ruler.onpointercancel=()=>{ruler.onpointermove=null};

/* ---------- side panel ---------- */
const sl=(l,k,min,max,v,st=1)=>`<label>${l}<span>${+(+v).toFixed(2)}</span><input type="range" data-k="${k}" min="${min}" max="${max}" step="${st}" value="${v}"></label>`;
function panel(){document.querySelectorAll('#tabs button').forEach(b=>b.classList.toggle('on',b.dataset.t===S.tab));
  const c=S.sel,pb=$('#pb');let h='';
  if(S.tab==='media'){
    h=S.media.length?'<div class="grid">'+S.media.map(m=>`<button class="card" data-add="${m.id}">${m.kind==='video'?`<video src="${m.url}#t=0.1" muted playsinline preload="metadata"></video>`:m.kind==='image'?`<img src="${m.url}" alt="">`:''}<span>${m.kind==='audio'?'♪ ':''}${m.name}</span></button>`).join('')+'</div><div class="hint">Tap a file to add it to the timeline.</div>'
    :'<div class="hint">No media yet. Tap Import to add videos, photos or audio from your device.</div>'}
  else if(!c&&S.tab!=='presets')h='<div class="hint">Tap a clip on the timeline to edit it.</div>';
  else if(S.tab==='clip'){const max=c.m.kind==='image'?30:c.m.len;
    h=(c.m.kind==='image'?'':sl('Trim start (s)','in',0,Math.max(0,c.m.len-.2),c.in,.05))+sl('Duration (s)','dur',.2,max-(c.m.kind==='image'?0:c.in),c.dur,.05)
    +`<label>Transition in<select data-k="tr">${['none','fade','slide','zoom','wipe'].map(t=>`<option${c.tr===t?' selected':''}>${t}</option>`).join('')}</select></label>`+sl('Shake','shake',0,10,c.shake,.5)}
  else if(S.tab==='color'){
    h=sl('Brightness','g.b',-100,100,c.g.b)+sl('Contrast','g.c',-100,100,c.g.c)+sl('Saturation','g.s',-100,100,c.g.s)+sl('Warmth','g.w',-100,100,c.g.w)+sl('Tint','g.t',-100,100,c.g.t)
    +'<div class="row"><button id="rst">Reset</button><button id="svp" class="solid">Save as preset</button></div>'}
  else if(S.tab==='presets'){
    h='<h4>Color looks</h4><div class="grid">'+LOOKS.map((p,i)=>`<button class="card txt" data-look="${i}"><span>${p[0]}</span></button>`).join('')+'</div>'
    +'<h4>My presets</h4><div class="grid">'+(custom.length?custom.map((p,i)=>`<button class="card txt" data-cus="${i}"><span>${p[0]}</span><button class="x" data-xc="${i}" aria-label="Delete preset">✕</button></button>`).join(''):'<div class="hint">Save your own in the Color tab.</div>')+'</div>'
    +'<h4>Effects and transitions</h4><div class="grid">'+FXP.map((p,i)=>`<button class="card txt" data-fx="${i}"><span>${p[0]}</span></button>`).join('')+'</div>'}
  pb.innerHTML=h}
$('#tabs').onclick=e=>{const t=e.target.dataset.t;if(t){S.tab=t;panel()}};
$('#pb').addEventListener('input',e=>{const c=S.sel,k=e.target.dataset.k;if(!c||!k)return;const v=e.target.tagName==='SELECT'?e.target.value:+e.target.value;
  if(k.startsWith('g.'))c.g[k[2]]=v;else c[k]=v;
  if(k==='in'&&c.m.kind!=='image'){c.dur=Math.min(c.dur,c.m.len-c.in);panel()}
  if(k==='dur'||k==='in'){layout();tl()}
  if(e.target.type==='range')e.target.previousElementSibling.textContent=+(+v).toFixed(2)});
$('#pb').addEventListener('click',e=>{const t=e.target,c=S.sel,need=()=>{if(!c)toast('Select a clip first');return !c};
  const q=n=>t.closest(`[data-${n}]`)?.dataset[n];
  if(t.dataset.xc){custom.splice(+t.dataset.xc,1);saveCustom();return panel()}
  if(q('add')){return addClip(S.media.find(m=>m.id==q('add')))}
  if(q('look')){if(need())return;c.g={...G0(),...LOOKS[q('look')][1]};toast('Look applied')}
  else if(q('cus')){if(need())return;c.g={...G0(),...custom[q('cus')][1]};toast('Preset applied')}
  else if(q('fx')){if(need())return;Object.assign(c,{shake:0,tr:'none'},FXP[q('fx')][1]);toast('Effect applied')}
  else if(t.id==='rst'){c.g=G0();return panel()}
  else if(t.id==='svp'){const n=prompt('Name this preset');if(n){custom.push([n,{...c.g}]);saveCustom();toast('Preset saved')}}
});
function ui(){tl();panel()}

/* ---------- export ---------- */
$('#exp').onclick=()=>{if(S.exp)return;if(!total())return toast('Add clips first');
  audio();S.media.forEach(wire);pause();S.t=0;$('#sc').scrollLeft=0;
  const mt=['video/mp4;codecs=avc1','video/mp4','video/webm;codecs=vp9,opus','video/webm'].find(t=>window.MediaRecorder&&MediaRecorder.isTypeSupported(t));
  if(!window.MediaRecorder)return toast('Export is not supported in this browser');
  const st=cv.captureStream(30);DEST.stream.getAudioTracks().forEach(t=>st.addTrack(t));
  const ch=[];const rec=new MediaRecorder(st,{mimeType:mt,videoBitsPerSecond:8e6});
  rec.ondataavailable=e=>e.data.size&&ch.push(e.data);
  rec.onstop=()=>{const type=rec.mimeType||mt||'video/webm',b=new Blob(ch,{type}),a=document.createElement('a');
    a.href=URL.createObjectURL(b);a.download='phntmFX.'+(type.includes('mp4')?'mp4':'webm');document.body.appendChild(a);a.click();a.remove();
    S.exp=false;$('#exp').textContent='Export';toast('Export saved')};
  S.rec=rec;S.exp=true;rec.start(500);toast('Exporting in real time. Keep this tab open.');playNow()};
function finish(){setTimeout(()=>{if(S.rec&&S.rec.state!=='inactive')S.rec.stop()},400)}
ui();
