/* tlog wrap-up: up to 40 photos and clips become a fast-then-slow year-in-review reel. Everything stays on the device. */
(()=>{
'use strict';
const $=id=>document.getElementById(id),W=1080,H=1920,FPS=30,MAX=40,MAXSTAR=10;
const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const FONT=s=>`700 ${s}px Khand,"Arial Narrow",system-ui,sans-serif`;
const PAL={
  neon:{name:'Night',bg:'#0b0b10',fg:'#ffffff',a:'#ffd21e',b:'#ff3d81',ink:'#17150e'},
  sunset:{name:'Sunset',bg:'#2a0f2e',fg:'#fff4e0',a:'#ff8a3d',b:'#ffd166',ink:'#2a0f2e'},
  clean:{name:'Paper',bg:'#f6f1e7',fg:'#17150e',a:'#1d4e9e',b:'#e0462f',ink:'#ffffff'},
  bold:{name:'Bold',bg:'#ffd23f',fg:'#17150e',a:'#ff4d6d',b:'#7b5cff',ink:'#ffffff',hide:1},
  film:{name:'Film',bg:'#0d0b09',fg:'#f3e6c8',a:'#f0a830',b:'#d6452b',ink:'#17150e',hide:1},
  candy:{name:'Candy',bg:'#f7a8c4',fg:'#2b1635',a:'#7b2cbf',b:'#ff4d6d',ink:'#ffffff',hide:1},
  vhs:{name:'VHS',bg:'#050510',fg:'#e8f0ff',a:'#00e5ff',b:'#ff2bd6',ink:'#050510',hide:1},
  paper:{name:'Scrap',bg:'#efe6d2',fg:'#2a1f14',a:'#d1495b',b:'#00798c',ink:'#ffffff',hide:1}
};
/* templates: each one is a different way of showing the same plan (what lands on which beat stays the same) */
const TPL={
  pile:{name:'Polaroid pile',hint:'Prints stack up',pal:'neon',music:'festival',sty:['stack','swipe','full']},
  bold:{name:'Bold colour',hint:'Loud colour blocks, big words',pal:'bold',music:'pop',sty:['arch','full','arch'],hero:'bold'},
  film:{name:'Film roll',hint:'A film strip rolls by',pal:'film',music:'synthwave',sty:['strip','full','strip'],hero:'film'},
  booth:{name:'Photo booth',hint:'Four-shot strips, camera flash',pal:'candy',music:'amapiano',sty:['booth','swipe','booth']},
  vhs:{name:'Retro tape',hint:'Camcorder glitch and date stamp',pal:'vhs',music:'phonk',sty:['glitch','full','glitch'],hero2:'vhs'},
  scrap:{name:'Scrapbook',hint:'Taped prints, month by month',pal:'paper',music:'pop',sty:['tape','stack','tape'],hero2:'scrap'}
};
const COLS=['#ff4d6d','#ffd23f','#3bceac','#7b5cff','#ff8c42','#2ec4ff'],BOOTH=['#f7a8c4','#a8d8f7','#ffe08a','#b8f0c8'];
const WORDS=['PEAK','JOY','WOW','YES','MOOD','VIBES','GOLD','CORE','SO GOOD','REAL'];
const MONTHS=['JANUARY','FEBRUARY','MARCH','APRIL','MAY','JUNE','JULY','AUGUST','SEPTEMBER','OCTOBER','NOVEMBER','DECEMBER'];
const LINES=['Core memory','Peak of the year','The one you replay','Pure joy','Main character','Still smiling','Best day, maybe','You had to be there'];
let items=[],tpl='pile',pal='neon',pace=1,music='festival',chosenMusic=false,song=null,run=0,uid=0,result=null;

/* ---------- judging pictures: which ones deserve more time ---------- */
/* sharpness, contrast, colour and exposure on a small copy, plus a tiny fingerprint to spot near-duplicates */
function analyse(c){
  const k=160/Math.max(c.width,c.height),w=Math.max(8,Math.round(c.width*k)),h=Math.max(8,Math.round(c.height*k)),a=canvas(w,h),x=a.getContext('2d',{willReadFrequently:true});
  x.drawImage(c,0,0,w,h);const d=x.getImageData(0,0,w,h).data,L=new Float32Array(w*h);
  let sl=0,sl2=0,srg=0,srg2=0,syb=0,syb2=0;
  for(let i=0;i<w*h;i++){const r=d[i*4],g=d[i*4+1],b=d[i*4+2],l=.299*r+.587*g+.114*b;L[i]=l;sl+=l;sl2+=l*l;const rg=r-g,yb=.5*(r+g)-b;srg+=rg;srg2+=rg*rg;syb+=yb;syb2+=yb*yb}
  const n=w*h,m=sl/n,sd=Math.sqrt(Math.max(0,sl2/n-m*m));
  let lap=0,cnt=0;/* the middle of the picture counts most, since that is where the subject is */
  for(let y=1;y<h-1;y++)for(let xx=1;xx<w-1;xx++){const i=y*w+xx,v=Math.abs(4*L[i]-L[i-1]-L[i+1]-L[i-w]-L[i+w]),wt=1.6-Math.hypot((xx/w-.5)*2,(y/h-.5)*2)*.6;lap+=v*wt;cnt+=wt}
  const vr=srg2/n-(srg/n)**2,vy=syb2/n-(syb/n)**2,color=Math.sqrt(Math.max(0,vr)+Math.max(0,vy))+.3*Math.hypot(srg/n,syb/n);
  const t=canvas(8,8),tx=t.getContext('2d',{willReadFrequently:true});tx.drawImage(c,0,0,8,8);const td=tx.getImageData(0,0,8,8).data,tl=[];let tm=0;
  for(let i=0;i<64;i++){const l=.299*td[i*4]+.587*td[i*4+1]+.114*td[i*4+2];tl.push(l);tm+=l/64}
  return {sharp:lap/cnt,contrast:sd,color,expo:1-Math.min(1,Math.abs(m-120)/120),hash:tl.map(l=>l>tm?1:0)};
}
const dist=(a,b)=>{let n=0;for(let i=0;i<64;i++)n+=a[i]!==b[i];return n};
/* give every picture a 0 to 1 score, relative to the rest of the set */
function rate(list){
  const pct=key=>{const o=list.map((x,i)=>[x.f[key],i]).sort((a,b)=>a[0]-b[0]),r=[];o.forEach(([,i],k)=>r[i]=list.length>1?k/(list.length-1):.5);return r};
  const sh=pct('sharp'),co=pct('contrast'),cl=pct('color');
  list.forEach((x,i)=>x.score=.42*sh[i]+.18*co[i]+.18*cl[i]+.22*x.f.expo);
}
/* The reel is built in phrases of 16 beats, like a song: a run of pictures that land one on each beat or two, then a favourite that stays for 4 beats while the music breaks, then the next drop.
   This splits the pictures into phrases and picks the favourite(s) of each: starred ones first, otherwise the best-looking one that is not a lookalike of another favourite. */
function layout(list){
  const n=list.length;
  if(n<2)return {phrases:[{cards:list.slice(),heroes:[],R:16}],heroes:[]};
  rate(list);
  const stars=list.filter(x=>x.star);
  for(let P=Math.max(1,Math.ceil(n/13));P<=n;P++){
    const out=[],chosen=[];let ok=true;
    for(let i=0;i<P;i++){
      const ch=list.slice(Math.floor(i*n/P),Math.floor((i+1)*n/P));
      let h=stars.length?Math.min(3,ch.filter(x=>x.star).length):pace>1.2?2:pace<.8?(i%2?0:1):1;
      h=Math.max(0,Math.min(h,ch.length-1));
      const pool=(stars.length?ch.filter(x=>x.star):ch).slice().sort((x,y)=>y.score-x.score),heroes=[];
      for(const x of pool)if(heroes.length<h&&chosen.every(o=>dist(o.f.hash,x.f.hash)>=10))heroes.push(x);
      for(const x of pool)if(heroes.length<h&&!heroes.includes(x))heroes.push(x);
      chosen.push(...heroes);heroes.sort((x,y)=>ch.indexOf(x)-ch.indexOf(y));
      const cards=ch.filter(x=>!heroes.includes(x)),R=16-4*heroes.length;
      if(cards.length>2*R){ok=false;break}
      out.push({cards,heroes,R});
    }
    if(ok)return {phrases:out,heroes:out.flatMap(q=>q.heroes)};
  }
}
const autoPick=list=>layout(list).heroes;
const ordered=()=>{const l=items.slice();if($('byDate').checked&&l.every(x=>x.time))l.sort((a,b)=>a.time-b.time);return l};

/* ---------- picking pictures ---------- */
/* A video becomes one still picture. Reading it must never hang: the first way reads only the bytes it needs, the second asks the page's own video player, and both give up after a few seconds. */
const timeout=(p,ms)=>new Promise((res,rej)=>{const t=setTimeout(()=>rej(Error('video')),ms);p.then(v=>{clearTimeout(t);res(v)},e=>{clearTimeout(t);rej(e)})});
async function decoderFrame(file){
  const M=await import('./lib/mediabunny.min.mjs'),input=new M.Input({source:new M.BlobSource(file),formats:M.ALL_FORMATS});
  try{
    const track=await input.getPrimaryVideoTrack();if(!track||!await track.canDecode())throw Error('video');
    const k=Math.min(1,1280/Math.max(track.displayWidth,track.displayHeight)),sink=new M.CanvasSink(track,{width:Math.round(track.displayWidth*k),height:Math.round(track.displayHeight*k),fit:'fill'});
    const t0=await track.getFirstTimestamp(),r=await sink.getCanvas(t0+.4)||await sink.getCanvas(t0);if(!r)throw Error('video');
    return r.canvas;
  }finally{try{input.dispose()}catch(e){}}
}
function playerFrame(file){return new Promise((res,rej)=>{
  const v=document.createElement('video'),u=URL.createObjectURL(file);let fin=false,tm=0;
  const end=(f,x)=>{if(fin)return;fin=true;clearTimeout(tm);v.pause();v.removeAttribute('src');v.load();URL.revokeObjectURL(u);f(x)};
  const grab=force=>{if(!v.videoWidth||(v.readyState<2&&!force))return false;try{const c=canvas(v.videoWidth,v.videoHeight);c.getContext('2d').drawImage(v,0,0);end(res,c);return true}catch(e){end(rej,e);return true}};
  tm=setTimeout(()=>{if(!grab(true))end(rej,Error('video'))},9000);
  /* phones only show a frame once the video has played a moment */
  v.muted=true;v.playsInline=true;v.setAttribute('playsinline','');v.preload='metadata';
  v.onerror=()=>end(rej,Error('video'));
  v.onloadedmetadata=()=>{try{v.currentTime=Math.min(.5,(v.duration||1)/2)}catch(e){}v.play().catch(()=>{})};
  v.onseeked=()=>grab();v.onplaying=()=>{if(!grab())v.addEventListener('timeupdate',()=>grab(),{once:true})};
  v.src=u;
})}
const videoFrame=file=>timeout(decoderFrame(file),9000).catch(()=>playerFrame(file));
async function load(file){
  const src=file.type.startsWith('video/')?await videoFrame(file):await createImageBitmap(file,{imageOrientation:'from-image'});
  const s=Math.min(1,1280/Math.max(src.width,src.height)),c=canvas(Math.max(1,Math.round(src.width*s)),Math.max(1,Math.round(src.height*s)));
  c.getContext('2d').drawImage(src,0,0,c.width,c.height);if(src.close)src.close();
  /* a tiny copy, stretched up, makes a soft backdrop (canvas blur filters are missing on Safari) */
  const k=24/Math.max(c.width,c.height),sm=canvas(Math.max(2,Math.round(c.width*k)),Math.max(2,Math.round(c.height*k)));sm.getContext('2d').drawImage(c,0,0,sm.width,sm.height);
  return {img:c,soft:sm,f:analyse(c),blob:await new Promise(r=>c.toBlob(r,'image/jpeg',.9))};
}
/* the day a photo was taken is written inside it; fall back to the day the file was saved */
async function taken(file){
  try{const t=new TextDecoder('latin1').decode(await file.slice(0,131072).arrayBuffer()),m=/(\d{4}):(\d\d):(\d\d) (\d\d):(\d\d):(\d\d)/.exec(t);
    if(m&&+m[1]>=2000&&+m[1]<=2100&&+m[2]>=1&&+m[2]<=12){const d=new Date(+m[1],+m[2]-1,+m[3],+m[4],+m[5],+m[6]);if(!isNaN(d))return d.getTime()}}catch(e){}
  return 0;
}
async function add(files){
  const err=$('err');err.textContent='';let skipped=0,over=0;
  for(const f of files){
    if(items.length>=MAX){over++;continue}
    if(!/^(image|video)\//.test(f.type)&&!/\.(jpe?g|png|webp|heic|heif|gif|mp4|mov|m4v)$/i.test(f.name)){skipped++;continue}
    $('count').textContent='Opening '+(items.length+1)+' of '+Math.min(MAX,items.length+files.length);
    try{const r=await load(f);items.push({id:++uid,name:f.name,time:(await taken(f))||f.lastModified||0,star:false,...r})}catch(e){skipped++}
  }
  if(over)err.textContent='Only the first '+MAX+' were added.';
  if(skipped)err.textContent=(err.textContent?err.textContent+' ':'')+skipped+' could not be opened here. HEIC photos only open in Safari, and some videos can not be read. Try JPG, PNG or an MP4 clip.';
  draw();
}
function draw(){
  const g=$('grid');g.replaceChildren();
  const auto=items.length>1?autoPick(ordered()):[],hasStar=items.some(z=>z.star);
  items.forEach((it,i)=>{
    const d=document.createElement('div'),c=canvas(160,160),x=c.getContext('2d'),s=Math.max(160/it.img.width,160/it.img.height);d.className='t';
    x.drawImage(it.img,(160-it.img.width*s)/2,(160-it.img.height*s)/2,it.img.width*s,it.img.height*s);
    const n=document.createElement('span'),rm=document.createElement('button'),st=document.createElement('button');
    n.className='n';n.textContent=i+1;rm.className='x';rm.type='button';rm.textContent='×';rm.setAttribute('aria-label','Remove photo '+(i+1));
    st.className='s';st.type='button';st.textContent='★';st.setAttribute('aria-label','Favourite');st.setAttribute('aria-pressed',it.star);if(!hasStar&&auto.includes(it)){st.classList.add('auto');st.setAttribute('aria-label','Chosen by tlog. Tap to choose your own favourites')}
    rm.onclick=()=>{items=items.filter(z=>z!==it);draw()};
    st.onclick=()=>{if(!it.star&&items.filter(z=>z.star).length>=MAXSTAR){$('err').textContent='Pick up to '+MAXSTAR+' favourites.';return}$('err').textContent='';it.star=!it.star;draw()};
    d.append(c,n,rm,st);g.append(d);
  });
  const n=items.length;
  $('count').textContent=n?n+' of '+MAX+' added. Choose more to add to them.':'Up to '+MAX+'. Clips are used as one still picture.';
  $('pickL').textContent=n?'Add more':'Choose photos and clips';
  $('startOver').hidden=!n;keep();
  $('starNote').hidden=!n;$('starNote').textContent=items.some(z=>z.star)?'Your '+items.filter(z=>z.star).length+' favourites stay on screen longer. The rest flash by.':'The outlined ★ are the ones tlog chose to stay on screen longer: the sharpest, brightest, most colourful from each part of the year. Tap ★ to choose your own.';$('setup').hidden=$('go').hidden=n<2;
  if(n===1)$('err').textContent='Add at least 2 to make a reel.';
}

/* ---------- the timeline: when each picture shows, and how it arrives ---------- */
/* every length is a whole number of beats or half beats, so cuts land on the music */
function plan(list,b,opt){
  const L=layout(list),segs=[],STY=TPL[opt.tpl].sty;
  /* the title is the build-up before the first drop */
  segs.push({k:'title',dur:(b<.55?8:4)*b,b});
  let fi=0,hn=0,seq=0;
  L.phrases.forEach((ph,pi)=>{
    const c=ph.cards.length,sty=STY[pi%STY.length],pile=[],units=ph.R>=c?1:2,tot=ph.R*units;
    ph.cards.forEach((it,j)=>{
      /* the beats of the phrase are shared out between its pictures: 1 beat each at most, never less than half a beat */
      const d=Math.min(4,(Math.floor((j+1)*tot/c)-Math.floor(j*tot/c))/units),no=list.indexOf(it)+1;
      if(sty==='full')segs.push({k:'flash',it,dur:d*b,tr:fi++%6,no,first:j===0});
      else{const id=++seq;segs.push({k:'card',it,dur:d*b,style:sty,idx:j,first:j===0,pile:pile.slice(-7),bg:ph.cards[0],id,no});pile.push({it,id,idx:j})}
    });
    ph.heroes.forEach(it=>{segs.push({k:'hero',it,dur:4*b,no:hn+1,line:LINES[hn%LINES.length],pan:hn%2?-1:1});hn++});
  });
  if(list.length>=4)segs.push({k:'grid',dur:Math.max(4,Math.round(3.4/b))*b});
  segs.push({k:'outro',dur:Math.max(4,Math.round(2.4/b))*b});
  let t=0;for(const s of segs){s.start=Math.round(t*FPS)/FPS;t+=s.dur;s.end=t}
  const total=Math.round(t*FPS);segs.forEach(s=>{s.f0=Math.round(s.start*FPS);s.f1=s===segs[segs.length-1]?total:Math.round(s.end*FPS)});
  return {segs,total,list,opt,hero:L.heroes};
}

/* ---------- drawing ---------- */
const ease=p=>1-(1-Math.min(1,Math.max(0,p)))**3;
function cover(g,img,x,y,w,h,zoom=1,px=0){const s=Math.max(w/img.width,h/img.height)*zoom,iw=img.width*s,ih=img.height*s;g.save();g.beginPath();g.rect(x,y,w,h);g.clip();g.drawImage(img,x+(w-iw)/2+px,y+(h-ih)/2,iw,ih);g.restore()}
const rr=(g,x,y,w,h,r)=>{g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()};
function text(g,s,x,y,size,color,align='center',alpha=1){g.save();g.globalAlpha=alpha;g.font=FONT(size);g.textAlign=align;g.textBaseline='alphabetic';g.fillStyle=color;g.fillText(s,x,y);g.restore()}
function shadowText(g,s,x,y,size,color,align){g.save();g.shadowColor='rgba(0,0,0,.55)';g.shadowBlur=18;text(g,s,x,y,size,color,align);g.restore()}


/* ---------- template pieces ---------- */
const rnd=i=>{const x=Math.sin(i*12.9898+4.1)*43758.5453;return x-Math.floor(x)};
const backOut=a=>{const c1=1.5,c3=c1+1;a=Math.min(1,Math.max(0,a));return 1+c3*(a-1)**3+c1*(a-1)**2};
const monthOf=(it,opt)=>{if(!it.time)return '';const d=new Date(it.time);return d.getFullYear()===+opt.year?MONTHS[d.getMonth()]:''};
const dayOf=(it,opt)=>{if(!it.time)return '';const d=new Date(it.time);return d.getFullYear()===+opt.year?d.getDate()+' '+MONTHS[d.getMonth()].slice(0,3):''};
const HAND=s=>`700 ${s}px Caveat,Kalam,cursive`;
let TMP=null,SCAN=null;
const tmp=()=>TMP||(TMP=canvas(W,H));
function scan(g){if(!SCAN){const c=canvas(4,6),x=c.getContext('2d');x.fillStyle='rgba(0,0,0,.22)';x.fillRect(0,0,4,2);SCAN=g.createPattern(c,'repeat')}g.fillStyle=SCAN;g.fillRect(0,0,W,H)}
function fitText(g,str,max,size){g.font=FONT(100);return Math.min(size,100*max/Math.max(1,g.measureText(str).width))}
function shape(g,kind,x,y,w,h){
  if(kind===2){rr(g,x-w/2,y-h/2,w,h,80);return}
  g.beginPath();
  if(kind===0){const r=w/2;g.moveTo(x-w/2,y+h/2);g.lineTo(x-w/2,y-h/2+r);g.arc(x,y-h/2+r,r,Math.PI,0);g.lineTo(x+w/2,y+h/2);g.closePath()}
  else g.ellipse(x,y,w/2,w/2,0,0,7);
}
/* a print on the table: white-bordered, or a plain photo with tape */
function print(g,it,x,y,rot,sc,al,tape){
  const k=Math.min(880/it.img.width,1180/it.img.height)*sc,w=it.img.width*k,h=it.img.height*k,bd=tape?10:24;
  g.save();g.translate(x,y);g.rotate(rot);g.globalAlpha=al;g.shadowColor='rgba(0,0,0,.5)';g.shadowBlur=tape?22:36;g.shadowOffsetY=tape?10:16;g.fillStyle='#fff';
  rr(g,-w/2-bd,-h/2-bd,w+2*bd,h+2*bd+(tape?bd:34),tape?4:8);g.fill();g.shadowColor='transparent';g.drawImage(it.img,-w/2,-h/2,w,h);
  if(tape){g.fillStyle='rgba(255,226,120,.8)';for(const sx of [-1,1]){g.save();g.translate(sx*(w/2-20),-h/2-6);g.rotate(sx*.6);g.fillRect(-80,-22,160,44);g.restore()}}
  g.restore();
}
/* big coloured shape with the picture cut into it, a giant outlined word behind and a round sticker */
function bold(g,C,opt,it,id,lt,big,prevAt){
  const col=COLS[id%COLS.length],old=COLS[(id+COLS.length-1)%COLS.length],kind=id%3,dir=id%2?1:-1;
  g.fillStyle=old;g.fillRect(0,0,W,H);g.fillStyle=col;g.beginPath();g.arc(W/2,H/2,ease(lt/.2)*1500,0,7);g.fill();
  const word=WORDS[id%WORDS.length],sz=fitText(g,word,980,440);
  g.save();g.translate(W/2+Math.sin(lt*2+id)*30,big?560:620);g.rotate(-.05*dir);g.font=FONT(sz);g.textAlign='center';g.lineWidth=7;g.strokeStyle='rgba(23,21,14,.6)';g.strokeText(word,0,0);g.restore();
  const w=big?(kind===1?900:880):(kind===1?820:780),h=big?(kind===1?900:1200):(kind===1?820:1060),a=ease(lt/.28),e=backOut(lt/.28),y=H/2+(big?20:70)+(1-e)*1200;
  g.save();g.translate(W/2,y);g.rotate((1-e)*.25*dir+Math.sin(lt*1.4+id)*.012);
  g.save();g.translate(0,18);g.fillStyle='rgba(23,21,14,.28)';shape(g,kind,0,0,w,h);g.fill();g.restore();
  g.save();shape(g,kind,0,0,w,h);g.clip();cover(g,it.img,-w/2,-h/2,w,h,1+.06*Math.min(1,lt/2));g.restore();
  g.lineWidth=14;g.strokeStyle='#fff';shape(g,kind,0,0,w,h);g.stroke();
  g.restore();
  /* sticker */
  const st=ease((lt-.15)/.2),lab=monthOf(it,opt).slice(0,3)||String(id%99+1).padStart(2,'0');
  g.save();g.translate(W/2+(w/2-30)*(dir),H/2-(h/2)+(big?120:150));g.rotate(.25*dir*st);g.scale(st,st);g.fillStyle=COLS[(id+2)%COLS.length];g.beginPath();g.arc(0,0,96,0,7);g.fill();g.lineWidth=8;g.strokeStyle='#17150e';g.stroke();
  g.font=FONT(78);g.textAlign='center';g.fillStyle='#17150e';g.fillText(lab,0,26);g.restore();
}
function sprockets(g,x,pos,color){g.fillStyle=color;for(let k=-2;k<H/60+3;k++){const y=k*60-pos%60;rr(g,x-14,y,28,36,7);g.fill()}}
/* film roll: frames slide up as each new one arrives */
function film(g,C,s,lt,frames,single){
  const FW=single?880:820,FH=single?1180:620,step=FH+40,e=ease(lt/.22),pos=single?lt*40:s.idx*step-(1-e)*step;
  g.fillStyle='#0d0b09';g.fillRect(0,0,W,H);
  g.save();g.translate(W/2,H/2);g.rotate(single?0:-.05);g.translate(-W/2,-H/2);
  g.fillStyle='#1b1712';g.fillRect(W/2-FW/2-95,-200,FW+190,H+400);
  sprockets(g,W/2-FW/2-52,pos,'#efe3c0');sprockets(g,W/2+FW/2+52,pos,'#efe3c0');
  frames.forEach((f,k)=>{ /* k=0 newest */
    const y=single?H/2:H/2-k*step+(1-e)*step*(k===0?1:1);
    g.save();g.fillStyle='#000';g.fillRect(W/2-FW/2-12,y-FH/2-12,FW+24,FH+24);
    g.beginPath();g.rect(W/2-FW/2,y-FH/2,FW,FH);g.clip();cover(g,f.img,W/2-FW/2,y-FH/2,FW,FH,1.04+.03*Math.min(1,lt));
    const fl=Math.floor(lt*24)+k;g.fillStyle='rgba(255,170,60,'+(.06+.05*rnd(fl))+')';g.fillRect(W/2-FW/2,y-FH/2,FW,FH);g.restore();
    if(!single){g.font=FONT(34);g.textAlign='left';g.fillStyle='#f0a830';g.fillText('▶ '+(s.no-k>0?s.no-k:'')+'A',W/2-FW/2,y+FH/2+34)}
  });
  g.restore();
  for(let i=0;i<10;i++){const f=Math.floor(lt*24);g.fillStyle='rgba(255,255,255,'+(.2+.4*rnd(f*7+i))+')';g.fillRect(rnd(f+i*3)*W,rnd(f*2+i*5)*H,2+rnd(i+f)*3,2+rnd(i*9+f)*9)}
  const v=g.createRadialGradient(W/2,H/2,H*.25,W/2,H/2,H*.75);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(0,0,0,.6)');g.fillStyle=v;g.fillRect(0,0,W,H);
  if(lt<.12){g.fillStyle='rgba(255,150,40,'+(.5*(1-lt/.12))+')';g.fillRect(0,0,W,H)}
}
/* photo booth: four shots down a paper strip, a flash for each */
function strip(g,items,x,rot,n){
  g.save();g.translate(W/2+x,H/2);g.rotate(rot);g.shadowColor='rgba(0,0,0,.35)';g.shadowBlur=40;g.shadowOffsetY=20;g.fillStyle='#fff';rr(g,-290,-790,580,1580,10);g.fill();g.shadowColor='transparent';
  for(let k=0;k<4;k++){const y=-760+k*385+0;g.fillStyle='#e9e2e8';g.fillRect(-260,y,520,355);const f=items[k];if(f){g.save();g.beginPath();g.rect(-260,y,520,355);g.clip();cover(g,f.img,-260,y,520,355);g.restore()}}
  g.font=FONT(70);g.textAlign='center';g.fillStyle='#17150e';g.fillText('2026',0,-790+1580-18);g.restore();
}
/* camcorder: colour split, scan lines, REC and a date stamp */
function glitch(g,C,opt,it,lt,s){
  const t=tmp(),x=t.getContext('2d'),split=3+24*(1-ease(lt/.3)),f=Math.floor(lt*30);
  g.globalCompositeOperation='source-over';g.fillStyle='#000';g.fillRect(0,0,W,H);
  g.globalCompositeOperation='lighter';
  [['#ff0000',-split],['#00ff00',0],['#0000ff',split]].forEach(([c,dx])=>{
    x.globalCompositeOperation='source-over';x.fillStyle='#000';x.fillRect(0,0,W,H);cover(x,it.img,dx,0,W,H,1.06+.04*Math.min(1,lt));
    x.globalCompositeOperation='multiply';x.fillStyle=c;x.fillRect(0,0,W,H);g.drawImage(t,0,0)});
  g.globalCompositeOperation='source-over';
  if(lt<.35)for(let i=0;i<3;i++){const y=rnd(f*3+i+s.id)*H,h=30+rnd(f+i)*120;g.drawImage(g.canvas,0,y,W,h,(rnd(f*5+i)-.5)*160,y,W,h)}
  scan(g);
  const v=g.createRadialGradient(W/2,H/2,H*.3,W/2,H/2,H*.8);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(0,0,0,.55)');g.fillStyle=v;g.fillRect(0,0,W,H);
  g.font='700 58px VT323,Khand,monospace';g.textAlign='left';g.fillStyle='#fff';g.shadowColor='#000';g.shadowBlur=8;
  if(Math.floor(lt*3)%2===0||lt<.5){g.fillStyle='#ff2b2b';g.beginPath();g.arc(84,112,18,0,7);g.fill();g.fillStyle='#fff'}
  g.fillText('REC',120,130);g.textAlign='right';g.fillText('PLAY ▶',W-70,130);
  g.textAlign='left';g.fillText((dayOf(it,opt)||('SCENE '+String(s.no).padStart(2,'0')))+' '+opt.year,70,H-120);g.shadowBlur=0;
}

function drawSeg(g,P,s,lt,tr){
  const {list,opt}=P,C=PAL[opt.pal],p=lt/s.dur;
  g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;
  if(s.k==='title'){
    g.fillStyle=C.bg;g.fillRect(0,0,W,H);
    const f=list[0];g.save();g.globalAlpha=.32;cover(g,f.soft,0,0,W,H,1.1);g.restore();
    g.fillStyle=C.bg;g.globalAlpha=.45;g.fillRect(0,0,W,H);g.globalAlpha=1;
    const e=ease(p*2.2),e2=ease(p*2.2-.35),e3=ease(p*2.2-.7);
    if(opt.who)text(g,opt.who.toUpperCase()+"'S",W/2,700+(1-e)*40,86,C.a,'center',e);
    const pu=(1-((lt/s.b)%1))**3,sc=(.6+.4*e2)*(1+.05*pu);g.save();g.translate(W/2,H/2+60);g.scale(sc,sc);text(g,opt.year,0,170,460,C.fg,'center',e2);g.restore();
    text(g,'WRAPPED',W/2,1390+(1-e3)*50,150,C.b,'center',e3);
    /* the build-up: a bar fills, then a white flash into the drop */
    g.fillStyle=C.a;g.fillRect(0,H-26,W*p,26);if(p>.94){g.fillStyle='#fff';g.globalAlpha=(p-.94)/.06*.7;g.fillRect(0,0,W,H);g.globalAlpha=1}
    return;
  }
  if(s.k==='card'){
    const sty=s.style,tp=opt.tpl;
    if(sty==='arch'){bold(g,C,opt,s.it,s.id,lt,false);g.setTransform(1,0,0,1,0,0);if(s.first){g.fillStyle='#fff';g.globalAlpha=Math.max(0,1-lt/.16)*.7;g.fillRect(0,0,W,H);g.globalAlpha=1}return}
    if(sty==='strip'){film(g,C,s,lt,[s.it,...s.pile.slice(-2).reverse().map(q=>q.it)]);return}
    if(sty==='glitch'){glitch(g,C,opt,s.it,lt,s);if(s.first){g.fillStyle='#fff';g.globalAlpha=Math.max(0,1-lt/.16)*.8;g.fillRect(0,0,W,H);g.globalAlpha=1}return}
    if(sty==='booth'){
      const slot=s.idx%4,grp=Math.floor(s.idx/4),bg=BOOTH[grp%4],cur=[...s.pile.filter(q=>Math.floor(q.idx/4)===grp).map(q=>q.it),s.it],e=ease(lt/.2);
      g.fillStyle=bg;g.fillRect(0,0,W,H);
      /* dots, like a curtain print */
      g.fillStyle='rgba(255,255,255,.35)';for(let y=0;y<H;y+=90)for(let x=(y/90%2)*45;x<W;x+=90){g.beginPath();g.arc(x,y,9,0,7);g.fill()}
      if(slot===0&&s.idx>0){strip(g,s.pile.filter(q=>Math.floor(q.idx/4)===grp-1).map(q=>q.it),-e*W*1.1,-(rnd(grp*4)-.5)*.1-e*.2,0)}
      const show=cur.slice();if(lt<.08)show.pop();
      strip(g,show,slot===0&&s.idx>0?(1-e)*W*1.1:0,(rnd(grp*4+4)-.5)*.1);
      g.fillStyle='#fff';g.globalAlpha=Math.max(0,1-lt/.14)*.85;g.fillRect(0,0,W,H);g.globalAlpha=1;
      return;
    }
    /* prints on a table: a white-bordered pile, a swipe from the sides, or taped to paper */
    const tape=sty==='tape';
    if(tape){
      g.fillStyle=C.bg;g.fillRect(0,0,W,H);g.strokeStyle='rgba(120,100,70,.18)';g.lineWidth=2;for(let y=60;y<H;y+=60){g.beginPath();g.moveTo(0,y);g.lineTo(W,y);g.stroke()}for(let x=60;x<W;x+=60){g.beginPath();g.moveTo(x,0);g.lineTo(x,H);g.stroke()}
      const mo=monthOf(s.it,opt);if(mo){g.save();g.translate(W/2,300);g.rotate(-.06);g.font=FONT(fitText(g,mo,980,330));g.textAlign='center';g.fillStyle=C.a;g.globalAlpha=.22;g.fillText(mo,0,0);g.restore()}
    }else{
      g.fillStyle=C.bg;g.fillRect(0,0,W,H);
      g.save();g.globalAlpha=.55;cover(g,s.bg.soft,0,0,W,H,1.25);g.restore();
      g.fillStyle=C.bg;g.globalAlpha=.3;g.fillRect(0,0,W,H);g.globalAlpha=1;
    }
    const sh=Math.max(0,1-lt/(s.first?.2:.1))*(s.first?1:.35);g.translate(Math.sin(lt*110)*26*sh,Math.cos(lt*95)*20*sh);
    const pose=q=>({rot:(rnd(q.id)-.5)*.34,x:W/2+(rnd(q.id+.5)-.5)*200,y:H/2+(rnd(q.id+1.3)-.5)*280-30});
    for(const q of s.pile){const o=pose(q);print(g,q.it,o.x,o.y,o.rot,1,1,tape)}
    const o=pose(s),a=Math.min(1,lt/.24),e=backOut(a),dir=s.idx%2?1:-1;
    if(sty==='swipe')print(g,s.it,o.x+(1-e)*dir*W*1.1,o.y,o.rot+(1-e)*dir*.4,1,Math.min(1,a*5),false);
    else print(g,s.it,o.x,o.y+(1-e)*-H*.9,o.rot+(1-e)*.55*dir,1+(1-e)*.08,Math.min(1,a*6),tape);
    g.setTransform(1,0,0,1,0,0);
    if(tape){const dl=dayOf(s.it,opt);if(dl){g.save();g.translate(W/2+160,H-250);g.rotate(-.05);g.font=HAND(110);g.textAlign='center';g.fillStyle=C.b;g.fillText(dl,0,0);g.restore()}}
    if(s.first){g.fillStyle='#fff';g.globalAlpha=Math.max(0,1-lt/.22)*.85;g.fillRect(0,0,W,H);g.globalAlpha=1}
    if(!tape){g.save();g.shadowColor='rgba(0,0,0,.6)';g.shadowBlur=14;text(g,String(s.no).padStart(2,'0'),W-70,H-90,120,'#fff','right',.9);g.restore();text(g,opt.year,70,H-90,64,C.a,'left')}
    return;
  }
  if(s.k==='flash'){
    const base=(dx=0,dy=0,sc=1,rot=0)=>{g.save();g.translate(W/2+dx,H/2+dy);g.rotate(rot);g.scale(sc,sc);g.translate(-W/2,-H/2);
      cover(g,s.it.img,0,0,W,H,1+.07*p);g.restore()};
    g.fillStyle=C.bg;g.fillRect(0,0,W,H);
    const tp=Math.min(1,lt/Math.min(.2,s.dur*.8)),e=ease(tp);
    switch(s.tr){
      case 0:base(0,0,1+.3*(1-e));break;
      case 1:if(tr){g.save();g.translate(-W*e,0);tr();g.restore();g.save();g.translate(W*(1-e),0);base();g.restore()}else base();break;
      case 2:base();g.fillStyle='#fff';g.globalAlpha=1-e;g.fillRect(0,0,W,H);g.globalAlpha=1;break;
      case 3:if(tr){g.save();g.translate(0,-H*e);tr();g.restore();g.save();g.translate(0,H*(1-e));base();g.restore()}else base();break;
      case 4:base(0,0,1+.18*(1-e),(1-e)*.12);break;
      default:/* two halves slide in from opposite sides */
        g.save();g.beginPath();g.rect(0,0,W,H/2);g.clip();g.translate(-W*(1-e),0);base();g.restore();
        g.save();g.beginPath();g.rect(0,H/2,W,H/2);g.clip();g.translate(W*(1-e),0);base();g.restore();
    }
    if(s.first){g.fillStyle='#fff';g.globalAlpha=Math.max(0,1-lt/.22)*.85;g.fillRect(0,0,W,H);g.globalAlpha=1}
    /* a small counter, so the quick ones still feel counted */
    g.save();g.shadowColor='rgba(0,0,0,.6)';g.shadowBlur=14;text(g,String(s.no).padStart(2,'0'),W-70,H-90,120,'#fff','right',.9);g.restore();
    text(g,opt.year,70,H-90,64,C.a,'left');
    return;
  }
  if(s.k==='hero'&&TPL[opt.tpl].hero==='bold'){
    bold(g,C,opt,s.it,50+s.no*7,lt,true);g.setTransform(1,0,0,1,0,0);
    const e2=ease((lt-.25)*3);g.save();g.globalAlpha=e2;g.font=FONT(92);const lw=g.measureText(s.line.toUpperCase()).width+70;g.fillStyle='#17150e';g.translate(0,(1-e2)*50);rr(g,W/2-lw/2,H-250,lw,130,14);g.fill();g.restore();
    text(g,s.line.toUpperCase(),W/2,H-152,92,'#fff','center',e2);return;
  }
  if(s.k==='hero'&&TPL[opt.tpl].hero==='film'){
    film(g,C,s,lt,[s.it],true);g.setTransform(1,0,0,1,0,0);
    const e2=ease((lt-.25)*3);text(g,s.line,W/2,H-120+(1-e2)*40,120,'#f3e6c8','center',e2);
    text(g,String(s.no).padStart(2,'0')+' / '+String(P.hero.length).padStart(2,'0'),W-70,140,64,'#f0a830','right',e2);return;
  }
  if(s.k==='hero'){
    const it=s.it,wide=it.img.width/it.img.height>.85,e=ease(p*6);
    g.fillStyle=C.bg;g.fillRect(0,0,W,H);
    g.save();
    /* the picture opens up from the middle */
    g.beginPath();g.arc(W/2,H/2,e*1250,0,7);g.clip();
    const hv=TPL[opt.tpl].hero2;
    if(hv==='vhs')glitch(g,C,opt,it,lt,{id:s.no*3,no:s.no});
    else if(hv==='scrap'){
      g.fillStyle=C.bg;g.fillRect(0,0,W,H);g.strokeStyle='rgba(120,100,70,.18)';g.lineWidth=2;for(let y=60;y<H;y+=60){g.beginPath();g.moveTo(0,y);g.lineTo(W,y);g.stroke()}for(let x=60;x<W;x+=60){g.beginPath();g.moveTo(x,0);g.lineTo(x,H);g.stroke()}
      const mo=monthOf(it,opt)||opt.year;g.save();g.translate(W/2,330);g.rotate(-.06);g.font=FONT(fitText(g,mo,980,360));g.textAlign='center';g.fillStyle=C.a;g.globalAlpha=.25;g.fillText(mo,0,0);g.restore();
      print(g,it,W/2,H/2+40,s.pan*.04,1.12+.05*p,1,true);
      const dl=dayOf(it,opt);if(dl){g.save();g.translate(W/2+200,H-330);g.rotate(-.05);g.font=HAND(130);g.textAlign='center';g.fillStyle=C.b;g.fillText(dl,0,0);g.restore()}
    }
    else if(wide){
      cover(g,it.soft,0,0,W,H,1.15);g.fillStyle=C.bg;g.globalAlpha=.35;g.fillRect(0,0,W,H);g.globalAlpha=1;
      const bw=W-110,bh=Math.min(1250,bw*it.img.height/it.img.width*1.0),z=1+.07*p,x=(W-bw)/2,y=(H-bh)/2-30;
      g.save();g.shadowColor='rgba(0,0,0,.5)';g.shadowBlur=50;g.shadowOffsetY=18;g.fillStyle='#000';rr(g,x,y,bw,bh,22);g.fill();g.restore();
      g.save();rr(g,x,y,bw,bh,22);g.clip();cover(g,it.img,x,y,bw,bh,z,s.pan*p*-18);g.restore();
    }else cover(g,it.img,0,0,W,H,1+.12*p,s.pan*p*-30);
    const grad=g.createLinearGradient(0,H-560,0,H);grad.addColorStop(0,'rgba(0,0,0,0)');grad.addColorStop(1,'rgba(0,0,0,.7)');g.fillStyle=grad;g.fillRect(0,H-560,W,560);
    g.restore();
    const e2=ease((lt-.25)*3);
    g.save();g.globalAlpha=e2;g.fillStyle=C.a;g.font=FONT(92);const tw=g.measureText(s.line.toUpperCase()).width+70;
    g.translate(0,(1-e2)*50);rr(g,70,H-330,tw,130,14);g.fill();g.restore();
    text(g,s.line.toUpperCase(),105,H-232,92,C.ink==='#ffffff'?'#fff':C.ink,'left',e2);
    text(g,String(s.no).padStart(2,'0')+' / '+String(P.hero.length).padStart(2,'0'),W-70,H-120,64,'#fff','right',e2);
    return;
  }
  if(s.k==='grid'){
    g.fillStyle=C.bg;g.fillRect(0,0,W,H);
    const n=list.length,cols=n<=6?2:n<=12?3:n<=20?4:n<=30?5:6,rows=Math.ceil(n/cols),gap=10,cell=Math.floor((W-gap*(cols+1))/cols),
      gw=cols*cell+gap*(cols-1),gh=rows*cell+gap*(rows-1),x0=(W-gw)/2,y0=(H-gh)/2+10;
    text(g,opt.year,W/2,y0-110,200,C.fg,'center',ease(p*6));
    list.forEach((it,i)=>{
      const c=i%cols,r=Math.floor(i/cols),w0=(i/n)*.62,e=ease((p-w0)/.14);if(e<=0)return;
      /* last row is centred */
      const inRow=r===rows-1?n-r*cols:cols,off=(cols-inRow)*(cell+gap)/2,x=x0+c*(cell+gap)+(r===rows-1?off:0),y=y0+r*(cell+gap);
      g.save();g.translate(x+cell/2,y+cell/2);g.scale(e,e);g.translate(-cell/2,-cell/2);rr(g,0,0,cell,cell,10);g.clip();cover(g,it.img,0,0,cell,cell);g.restore();
    });
    text(g,'WRAPPED',W/2,y0+gh+150,130,C.b,'center',ease((p-.7)*5));
    return;
  }
  /* outro */
  g.fillStyle=C.bg;g.fillRect(0,0,W,H);
  const e=ease(p*3),e2=ease(p*3-.8),e3=ease(p*3-1.5),pic=list[list.length-1];
  g.save();g.globalAlpha=.28;cover(g,pic.soft,0,0,W,H,1.1);g.restore();
  text(g,"THAT'S A WRAP",W/2,H/2-60+(1-e)*40,170,C.fg,'center',e);
  text(g,opt.year,W/2,H/2+190,300,C.a,'center',e2);
  text(g,'see you in '+(+opt.year+1||''),W/2,H/2+330+(1-e3)*30,84,C.b,'center',e3);
  if(opt.who)text(g,'made by '+opt.who,W/2,H-200,60,C.fg,'center',e3*.8);
}
function frame(g,P,f){
  const segs=P.segs;let i=segs.findIndex(s=>f<s.f1);if(i<0)i=segs.length-1;
  const s=segs[i],prev=segs[i-1],lt=Math.max(0,(f-s.f0)/FPS);
  drawSeg(g,P,s,Math.min(lt,s.dur),prev?()=>drawSeg(g,P,prev,prev.dur,null):null);
}

/* ---------- making the mp4 ---------- */
async function bunny(){
  const M=await import('./lib/mediabunny.min.mjs');
  if(!await M.canEncodeAudio('aac',{numberOfChannels:2,sampleRate:48000,bitrate:128000})){
    window.Mediabunny=M;window[Symbol.for('@mediabunny/aac-encoder:workerUrl')]=new URL('lib/mediabunny-aac-encoder.worker.js',location.href).href;
    await new Promise((res,rej)=>{const s=document.createElement('script');s.src='lib/mediabunny-aac-encoder.min.js';s.onload=res;s.onerror=()=>rej(Error('sound'));document.head.append(s)});
    MediabunnyAacEncoder.registerAacEncoder();
  }
  return M;
}
async function videoConfig(){
  if(!('VideoEncoder' in window)||!('VideoFrame' in window))return null;
  for(const codec of ['avc1.640028','avc1.4d0028','avc1.42e028']){const c={codec,width:W,height:H,bitrate:9e6,framerate:FPS};try{if((await VideoEncoder.isConfigSupported(c)).supported)return c}catch(e){}}
  return null;
}
async function encode(P,cfg,track,tick,stopped){
  const M=await bunny(),c=canvas(W,H),g=c.getContext('2d'),total=P.total;
  const out=new M.Output({format:new M.Mp4OutputFormat({fastStart:'in-memory'}),target:new M.BufferTarget()}),vid=new M.EncodedVideoPacketSource('avc');out.addVideoTrack(vid,{frameRate:FPS});
  const aud=track?new M.AudioBufferSource({codec:'aac',bitrate:128000}):null;if(aud)out.addAudioTrack(aud);
  await out.start();let bad=null,adding=Promise.resolve(),done=false;
  const enc=new VideoEncoder({output:(k,meta)=>{adding=adding.then(()=>vid.add(M.EncodedPacket.fromEncodedChunk(k),meta)).catch(e=>bad=e)},error:e=>bad=e});enc.configure(cfg);
  try{
    if(aud){await aud.add(await TlogMusic.mix(track,total/FPS));aud.close()}
    for(let n=0;n<total;n++){
      if(bad)throw bad;if(stopped())return null;
      frame(g,P,n);
      const vf=new VideoFrame(c,{timestamp:Math.round(n*1e6/FPS),duration:Math.round(1e6/FPS)});enc.encode(vf,{keyFrame:n%60===0});vf.close();
      while(enc.encodeQueueSize>4)await new Promise(r=>setTimeout(r,4));
      if(n%5===0){tick(n/total);await new Promise(r=>setTimeout(r,0))}
    }
    await enc.flush();await adding;if(bad)throw bad;vid.close();await out.finalize();done=true;
    return new Blob([out.target.buffer],{type:'video/mp4'});
  }finally{if(enc.state!=='closed')enc.close();if(!done)out.cancel().catch(()=>{})}
}

async function make(){
  const me=++run,err=$('err');err.textContent='';
  $('make').disabled=true;$('out').hidden=true;$('video').hidden=true;$('video').pause();
  try{
    const cfg=await videoConfig();if(!cfg){$('status').textContent='This browser cannot make videos. Use the latest Safari or Chrome.';return}
    $('status').textContent='Making your reel. Keep this page open.';$('bar').hidden=false;$('fill').style.width='0';
    await Promise.all([document.fonts.load(FONT(100),'2026 A'),document.fonts.load('600 20px Hind','a'),document.fonts.load(HAND(60),'a'),document.fonts.load('700 50px VT323','R')]).catch(()=>{});
    const list=ordered();
    const track=music==='own'?song:music?await TlogMusic.beat(music):null,b=track&&track.bpm?60/track.bpm*(60/track.bpm<.36?2:1):.5;
    const year=($('year').value.replace(/\D/g,'').slice(0,4))||'2026',P=plan(list,b,{tpl,pal,year,who:$('who').value.trim()});
    const blob=await encode(P,cfg,track,x=>$('fill').style.width=Math.round(x*100)+'%',()=>me!==run);
    if(me!==run||!blob)return;
    if(result)URL.revokeObjectURL(result.url);
    madeSaved=false;result={blob,url:URL.createObjectURL(blob),file:new File([blob],'tlog-'+year+'-wrapped.mp4',{type:'video/mp4'})};
    const v=$('video');v.hidden=false;v.src=result.url;v.muted=!track;v.play().catch(()=>{v.muted=true;v.play().catch(()=>{})});
    $('bar').hidden=true;$('out').hidden=false;keepResult();
    $('status').textContent=Math.round(P.total/FPS)+' seconds, '+list.length+' pictures, '+P.hero.length+' slow ones.'+(track?' Tap the video to hear the music.':'');
  }catch(e){$('status').textContent='';err.textContent='Could not make the reel. Try fewer or smaller photos. ('+(e&&e.message||e)+')'}
  finally{if(me===run){$('make').disabled=false;$('bar').hidden=true}}
}

/* ---------- screen wiring ---------- */
$('files').onchange=e=>{const f=[...e.target.files];e.target.value='';add(f)};
$('looks').replaceChildren(...Object.entries(PAL).filter(([,c])=>!c.hide).map(([id,c])=>{const b=document.createElement('button'),i=document.createElement('i'),s=document.createElement('span');b.type='button';
  i.style.background='linear-gradient(90deg,'+c.bg+' 55%,'+c.a+' 55% 80%,'+c.b+' 80%)';s.textContent=c.name;b.append(i,s);b.dataset.id=id;b.setAttribute('aria-pressed',id===pal);
  b.onclick=()=>{pal=id;pickColours()};return b}));
const pickColours=()=>{for(const x of $('looks').children)x.setAttribute('aria-pressed',x.dataset.id===pal)};
/* a template brings its own colours and a matching beat; both can still be changed after */
const pickTpl=(id,fresh)=>{tpl=id;if(fresh){pal=TPL[id].pal;if(!chosenMusic&&TlogMusic.BEATS[TPL[id].music]){music=TPL[id].music;drawMusic()}}
  for(const x of $('tpls').children)x.setAttribute('aria-pressed',x.dataset.id===id);pickColours()};
$('tpls').replaceChildren(...Object.entries(TPL).map(([id,t])=>{const b=document.createElement('button'),sp=document.createElement('span'),sm=document.createElement('small'),c=PAL[t.pal];b.type='button';b.dataset.id=id;
  sp.textContent=t.name;sm.textContent=t.hint;b.style.background='linear-gradient(135deg,'+c.bg+' 0 45%,'+c.a+' 45% 70%,'+c.b+' 70%)';b.style.color=['paper','clean','candy','bold'].includes(t.pal)?'#17150e':'#fff';b.append(sp,sm);b.onclick=()=>pickTpl(id,true);return b}));
function drawMusic(){
  const o=(v,t)=>{const e=document.createElement('option');e.textContent=t;e.value=v;return e},sets={};
  for(const [k,b] of Object.entries(TlogMusic.BEATS).sort((x,y)=>(y[1].set==='Trending')-(x[1].set==='Trending'))){if(!sets[b.set]){sets[b.set]=document.createElement('optgroup');sets[b.set].label=b.set}sets[b.set].append(o(k,b.name))}
  $('music').replaceChildren(...Object.values(sets),...(song?[o('own',song.name)]:[]),o('pick',song?'Choose another song from my phone':'Use a song from my phone'),o('','No music'));
  $('music').value=music;
  $('musicNote').textContent=music==='own'?'Use songs you have the right to use. Instagram may mute or block others.':'';
}
$('music').onchange=()=>{const v=$('music').value;if(v==='pick'){$('music').value=music;$('songFile').click();return}music=v;chosenMusic=true;drawMusic()};
$('songFile').onchange=async e=>{
  const f=e.target.files[0];e.target.value='';if(!f)return;$('musicNote').textContent='Opening your song';
  try{song=await TlogMusic.own(f);music='own';chosenMusic=true;drawMusic()}catch(x){drawMusic();$('musicNote').textContent=x.message}
};
$('pace').onchange=()=>{pace=+$('pace').value;draw()};$('byDate').onchange=draw;
$('make').onclick=make;
$('dl').onclick=()=>{if(!result)return;const a=document.createElement('a');a.href=result.url;a.download=result.file.name;a.click()};
$('share').onclick=async()=>{if(!result)return;try{if(navigator.canShare&&navigator.canShare({files:[result.file]}))await navigator.share({files:[result.file]});else $('dl').click()}catch(e){if(e&&e.name!=='AbortError')$('dl').click()}};
/* ---------- keep the work: photos, settings and the made reel are saved on the device, so a phone unloading this page loses nothing ---------- */
const K=window.TlogKeep,NS='w:';let restoring=false,timer=0,chain=Promise.resolve(),madeSaved=false;
function keep(now){if(!K||restoring)return;clearTimeout(timer);timer=setTimeout(()=>{chain=chain.then(save).catch(()=>{})},now?0:700)}
async function save(){
  if(restoring)return;
  const list=items.filter(x=>x.blob);
  if(!list.length){await K.clear(NS);madeSaved=false;return}
  const ok=new Set();
  for(const x of list){if(!x.kept){try{await K.put('i:'+x.id,{blob:x.blob},NS);x.kept=true}catch(e){}}if(x.kept)ok.add(x.id)}
  await K.put('draft',{v:1,tpl,pal,pace,music:music==='own'?'':music,year:$('year').value,who:$('who').value,byDate:$('byDate').checked,
    items:list.filter(x=>ok.has(x.id)).map(x=>({id:x.id,name:x.name,time:x.time,star:x.star}))},NS);
  for(const k of await K.keys(NS+'i:'))if(!ok.has(+k.slice(NS.length+2)))await K.del(k);
  K.persist();
}
async function keepResult(){
  if(!K||restoring||!result||madeSaved)return;madeSaved=true;
  try{await K.put('result',{blob:result.blob,name:result.file.name,text:$('status').textContent},NS)}catch(e){madeSaved=false}
}
for(const ev of ['input','change','click'])document.addEventListener(ev,()=>keep(),true);
document.addEventListener('visibilitychange',()=>{if(document.hidden)keep(true)});addEventListener('pagehide',()=>keep(true));
$('startOver').onclick=async()=>{
  if(!confirm('Start over? This removes your photos and reel saved on this phone.'))return;
  clearTimeout(timer);restoring=true;try{await K.clear(NS)}catch(e){}location.reload();
};
async function restore(){
  if(!K)return;let d;try{d=await K.get('draft',NS)}catch(e){return}
  if(!d||d.v!==1||!Array.isArray(d.items)||!d.items.length)return;
  restoring=true;const err=$('err');
  try{
    if(TPL[d.tpl])tpl=d.tpl;
    if(PAL[d.pal])pal=d.pal;
    pickTpl(tpl,false);
    if(typeof d.pace==='number'&&[...$('pace').options].some(o=>+o.value===d.pace)){pace=d.pace;$('pace').value=String(d.pace)}
    if(d.music&&TlogMusic.BEATS[d.music]){music=d.music;chosenMusic=true}drawMusic();
    if(typeof d.year==='string')$('year').value=d.year;if(typeof d.who==='string')$('who').value=d.who;$('byDate').checked=d.byDate!==false;
    let n=0;const total=d.items.length;
    for(const m of d.items){
      $('count').textContent='Picking up where you left off ('+(++n)+' of '+total+')';
      try{const r=await K.get('i:'+m.id,NS);if(!r)continue;const f=await load(r.blob);items.push({id:m.id,name:m.name,time:m.time,star:!!m.star,...f,kept:true});uid=Math.max(uid,m.id)}catch(e){}
    }
    draw();
    if(items.length)err.textContent='Your photos are back. Nothing was lost.';
    const r=await K.get('result',NS);
    if(r&&r.blob&&items.length){const url=URL.createObjectURL(r.blob);result={blob:r.blob,url,file:new File([r.blob],r.name,{type:'video/mp4'})};madeSaved=true;
      const v=$('video');v.hidden=false;v.src=url;v.muted=true;$('out').hidden=false;$('status').textContent=r.text||''}
  }catch(e){console.error(e)}
  finally{restoring=false;keep()}
}
drawMusic();pickTpl('pile',false);restore();
window.TlogWrapped={plan,frame,PAL,W,H,FPS,items:()=>items,setItems:a=>{items=a;draw()}};
})();
