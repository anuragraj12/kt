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
  candy:{name:'Candy',bg:'#f7a8c4',fg:'#2b1635',a:'#7b2cbf',b:'#ff4d6d',ink:'#ffffff',hide:1}
};
/* Templates. No words on the pictures. Each one shows the same plan (what lands on which beat) in its own way:
   a sequence of "units", each a layout and how many pictures it takes, repeated through the reel. */
const TPL={
  cuts:{name:'Reel cuts',hint:'Fast cuts, collages, side strips',pal:'neon',music:'festival',seq:[['full',1],['full',1],['collage',4],['inset',1],['full',1],['slices',4],['inset',1],['collage',3],['full',1],['full',1],['collage',2],['slices',3]]},
  frames:{name:'Framed',hint:'Photos in frames over a blur',pal:'sunset',music:'amapiano',seq:[['inset',1],['inset',1],['collage',2],['inset',1],['full',1],['inset',1],['collage',3]]},
  pile:{name:'Polaroid pile',hint:'Prints stack up',pal:'neon',music:'pop',seq:[['stack',99],['full',1],['full',1],['swipe',99]]},
  film:{name:'Film roll',hint:'A film strip rolls by',pal:'film',music:'synthwave',hero:'film',seq:[['strip',99],['full',1],['full',1]]},
  booth:{name:'Photo booth',hint:'Four-shot strips, camera flash',pal:'candy',music:'phonk',seq:[['booth',4],['full',1],['full',1]]},
  shapes:{name:'Colour shapes',hint:'Arches, circles, colour wipes',pal:'bold',music:'phonk',seq:[['arch',1],['arch',1],['full',1],['arch',1]]}
};
const COLS=['#ff4d6d','#ffd23f','#3bceac','#7b5cff','#ff8c42','#2ec4ff'],BOOTH=['#f7a8c4','#a8d8f7','#ffe08a','#b8f0c8'];
let items=[],tpl='cuts',pal='neon',pace=1,music='festival',chosenMusic=false,song=null,run=0,uid=0,result=null;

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
  list.forEach((x,i)=>x.score=.42*sh[i]+.18*co[i]+.18*cl[i]+.22*x.f.expo+(x.vfile?.2:0));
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
/* a light touch on every picture: stretch the tones so nothing looks flat or washed out, a soft S-curve and a little colour */
function autoLevel(c){
  const x=c.getContext('2d',{willReadFrequently:true}),im=x.getImageData(0,0,c.width,c.height),d=im.data,h=new Uint32Array(256),n=d.length/4;
  for(let i=0;i<d.length;i+=16)h[(.299*d[i]+.587*d[i+1]+.114*d[i+2])|0]++;
  const tot=h.reduce((a,b)=>a+b,0);let lo=0,hi=255,acc=0;
  for(let i=0;i<256;i++){acc+=h[i];if(acc>=tot*.005){lo=i;break}}acc=0;
  for(let i=255;i>=0;i--){acc+=h[i];if(acc>=tot*.005){hi=i;break}}
  const span=Math.max(60,hi-lo),sc=Math.min(1.4,255/span),lut=new Uint8ClampedArray(256);
  for(let i=0;i<256;i++){let v=Math.min(1,Math.max(0,(i-lo*.9)*sc/255));v=v*.65+v*v*(3-2*v)*.35;lut[i]=v*255}
  for(let i=0;i<d.length;i+=4){const r=lut[d[i]],g=lut[d[i+1]],b=lut[d[i+2]],l=.299*r+.587*g+.114*b;d[i]=l+(r-l)*1.12;d[i+1]=l+(g-l)*1.12;d[i+2]=l+(b-l)*1.12}
  x.putImageData(im,0,0);
}
async function load(file){
  const src=file.type.startsWith('video/')?await videoFrame(file):await createImageBitmap(file,{imageOrientation:'from-image'});
  const s=Math.min(1,1280/Math.max(src.width,src.height)),c=canvas(Math.max(1,Math.round(src.width*s)),Math.max(1,Math.round(src.height*s)));
  c.getContext('2d').drawImage(src,0,0,c.width,c.height);if(src.close)src.close();
  const blob=await new Promise(r=>c.toBlob(r,'image/jpeg',.9)),f=analyse(c);autoLevel(c);
  /* a tiny copy, stretched up, makes a soft backdrop (canvas blur filters are missing on Safari) */
  const k=24/Math.max(c.width,c.height),sm=canvas(Math.max(2,Math.round(c.width*k)),Math.max(2,Math.round(c.height*k)));sm.getContext('2d').drawImage(c,0,0,sm.width,sm.height);
  return {img:c,soft:sm,f,blob};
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
    try{const r=await load(f);items.push({id:++uid,name:f.name,time:(await taken(f))||f.lastModified||0,star:false,vfile:f.type.startsWith('video/')?f:null,...r})}catch(e){skipped++}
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
  const L=layout(list),T=TPL[opt.tpl],segs=[],TB=b<.55?8:4;
  let seq=0,fi=0,gi=0,sp=0,prevIt=null;
  const top=[...list].sort((x,y)=>(y.score||0)-(x.score||0));
  if(opt.digits)segs.push({k:'title',dur:TB*b,b});
  else{/* no year: the build-up is a run of flashes that speeds up */
    const pat=TB===8?[1.5,1.5,1,1,1,.5,.5,.5,.5]:[1,1,.5,.5,.5,.5];
    pat.forEach((d,i)=>segs.push({k:'flash',it:top[i%top.length],dur:d*b,tr:fi++%6,first:false}));
  }
  L.phrases.forEach(ph=>{
    const c=ph.cards.length,units=ph.R>=c?1:2,tot=ph.R*units;let j=0;
    while(j<c){
      let [sty,want]=T.seq[sp++%T.seq.length];
      /* a clip plays full screen on its own; other layouts stop before the next clip */
      let nv=j;while(nv<c&&!ph.cards[nv].vfile)nv++;
      if(ph.cards[j].vfile){sty='full';want=1}else want=Math.min(want,nv-j);
      const n=Math.min(want,c-j),mem=[],key=++gi;
      for(let m=0;m<n;m++,j++){
        const it=ph.cards[j];mem.push(it);
        /* the beats of the phrase are shared out between its pictures: never less than half a beat, never more than 4 */
        const dur=Math.min(4,(Math.floor((j+1)*tot/c)-Math.floor(j*tot/c))/units)*b,base={it,dur,id:++seq,first:j===0,prev:prevIt};
        if(sty==='full')segs.push({...base,k:'flash',tr:fi++%6});
        else segs.push({...base,k:'card',style:sty,grp:{key,slot:m,size:n,members:mem.slice()}});
        prevIt=it;
      }
    }
    ph.heroes.forEach((it,i)=>segs.push({k:'hero',it,dur:4*b,pan:i%2?-1:1,id:++seq}));
  });
  if(list.length>=4)segs.push({k:'grid',dur:Math.max(4,Math.round(3.4/b))*b});
  segs.push({k:'outro',dur:Math.max(4,Math.round(2.4/b))*b,b});
  let t=0;for(const s of segs){s.start=Math.round(t*FPS)/FPS;t+=s.dur;s.end=t}
  const total=Math.round(t*FPS);segs.forEach(s=>{s.f0=Math.round(s.start*FPS);s.f1=s===segs[segs.length-1]?total:Math.round(s.end*FPS)});
  return {segs,total,list,opt,hero:L.heroes,top};
}

/* ---------- drawing ---------- */
const ease=p=>1-(1-Math.min(1,Math.max(0,p)))**4;
const rnd=i=>{const x=Math.sin(i*12.9898+4.1)*43758.5453;return x-Math.floor(x)};
const backOut=a=>{const c1=.55,c3=c1+1;a=Math.min(1,Math.max(0,a));return 1+c3*(a-1)**3+c1*(a-1)**2};
function cover(g,img,x,y,w,h,zoom=1,px=0){const s=Math.max(w/img.width,h/img.height)*zoom,iw=img.width*s,ih=img.height*s;g.save();g.beginPath();g.rect(x,y,w,h);g.clip();g.drawImage(img,x+(w-iw)/2+px,y+(h-ih)/2,iw,ih);g.restore()}
const rr=(g,x,y,w,h,r)=>{g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()};
const flash=(g,lt,len,a)=>{if(lt<len){g.setTransform(1,0,0,1,0,0);g.fillStyle='#fff';g.globalAlpha=(1-lt/len)*a;g.fillRect(0,0,W,H);g.globalAlpha=1}};

/* the year, made of pictures: every digit is filled with a small collage */
function digitCanvases(P){
  if(P.dig)return P.dig;
  const str=P.opt.year.slice(0,4),cw=500,ch=720,pool=P.top;
  const tiles=[[[0,0,1,.55],[0,.55,.55,.45],[.55,.55,.45,.45]],[[0,0,.5,1],[.5,0,.5,.5],[.5,.5,.5,.5]],[[0,0,1,.34],[0,.34,1,.33],[0,.67,1,.33]],[[0,0,.5,.5],[.5,0,.5,.5],[0,.5,.5,.5],[.5,.5,.5,.5]]];
  P.dig=[...str].map((d,di)=>{
    const c=canvas(cw,ch),x=c.getContext('2d');x.font=FONT(1000);const m=x.measureText(d),asc=m.actualBoundingBoxAscent,desc=m.actualBoundingBoxDescent,bw=m.actualBoundingBoxLeft+m.actualBoundingBoxRight;
    const k=Math.min(ch*.97/Math.max(1,asc+desc),cw*.98/Math.max(1,bw)),size=1000*k;
    x.font=FONT(size);x.textAlign='left';x.fillStyle='#000';x.fillText(d,cw/2-bw*k/2+m.actualBoundingBoxLeft*k,ch/2+(asc-desc)*k/2);
    x.globalCompositeOperation='source-in';
    tiles[di%4].forEach((r,t)=>{const it=pool[(di*4+t)%pool.length];cover(x,it.img,r[0]*cw,r[1]*ch,r[2]*cw,r[3]*ch,1.05)});
    x.globalCompositeOperation='source-over';return c;
  });
  return P.dig;
}
function drawDigits(g,P,lt,dur,b,mode){
  const dg=digitCanvases(P),n=dg.length,p=lt/dur;
  const pos=k=>n<=2?[W/2+(k-(n-1)/2)*540,H/2]:[W/2+(k%2?1:-1)*270*(n===3&&k===2?0:1),H/2+(k<2?-390:390)];
  const zoom=mode==='in'?1+ease((p-.88)/.12)**2*7:1;
  g.save();g.translate(W/2,H/2);g.scale(zoom,zoom);g.translate(-W/2,-H/2);
  dg.forEach((c,k)=>{
    const t0=mode==='in'?k*b*.75:0,a=(lt-t0)/(b*.7);if(a<=0)return;
    const e=backOut(a),[x,y]=pos(k),pu=1+.03*(1-((lt/b)%1))**3,sc=(.55+.45*e)*pu;
    g.save();g.globalAlpha=Math.min(1,a*4);g.translate(x+(k%2?1:-1)*(1-e)*520,y);g.scale(sc,sc);g.drawImage(c,-c.width/2,-c.height/2);g.restore();
  });
  g.restore();
}

/* a print on the table */
function print(g,it,x,y,rot,sc,al){
  const k=Math.min(880/it.img.width,1180/it.img.height)*sc,w=it.img.width*k,h=it.img.height*k,bd=24;
  g.save();g.translate(x,y);g.rotate(rot);g.globalAlpha=al;g.shadowColor='rgba(0,0,0,.5)';g.shadowBlur=36;g.shadowOffsetY=16;g.fillStyle='#fff';
  rr(g,-w/2-bd,-h/2-bd,w+2*bd,h+2*bd+34,8);g.fill();g.shadowColor='transparent';g.drawImage(it.img,-w/2,-h/2,w,h);g.restore();
}
function shape(g,kind,x,y,w,h){
  if(kind===2){rr(g,x-w/2,y-h/2,w,h,80);return}
  g.beginPath();
  if(kind===0){const r=w/2;g.moveTo(x-w/2,y+h/2);g.lineTo(x-w/2,y-h/2+r);g.arc(x,y-h/2+r,r,Math.PI,0);g.lineTo(x+w/2,y+h/2);g.closePath()}
  else g.ellipse(x,y,w/2,w/2,0,0,7);
}
/* colour wipe, then the picture rises inside an arch, circle or rounded shape */
function arch(g,it,id,lt){
  const col=COLS[id%COLS.length],old=COLS[(id+COLS.length-1)%COLS.length],kind=id%3,dir=id%2?1:-1;
  g.fillStyle=old;g.fillRect(0,0,W,H);g.fillStyle=col;g.beginPath();g.arc(W/2,H/2,ease(lt/.2)*1500,0,7);g.fill();
  const w=kind===1?840:790,h=kind===1?840:1080,e=backOut(lt/.28),y=H/2+30+(1-e)*1200;
  g.save();g.translate(W/2,y);g.rotate((1-e)*.25*dir+Math.sin(lt*1.4+id)*.012);
  g.save();g.translate(0,18);g.fillStyle='rgba(23,21,14,.28)';shape(g,kind,0,0,w,h);g.fill();g.restore();
  g.save();shape(g,kind,0,0,w,h);g.clip();cover(g,it.img,-w/2,-h/2,w,h,1+.06*Math.min(1,lt/2));g.restore();
  g.lineWidth=14;g.strokeStyle='#fff';shape(g,kind,0,0,w,h);g.stroke();g.restore();
}
/* film roll: frames slide up as each new one arrives */
function film(g,slot,lt,frames,single){
  const FW=single?880:820,FH=single?1180:620,step=FH+40,e=ease(lt/.22),pos=single?lt*40:slot*step-(1-e)*step;
  g.fillStyle='#0d0b09';g.fillRect(0,0,W,H);
  g.save();g.translate(W/2,H/2);g.rotate(single?0:-.05);g.translate(-W/2,-H/2);
  g.fillStyle='#1b1712';g.fillRect(W/2-FW/2-95,-200,FW+190,H+400);
  for(const x of [W/2-FW/2-52,W/2+FW/2+52]){g.fillStyle='#efe3c0';for(let k=-2;k<H/60+3;k++){rr(g,x-14,k*60-pos%60,28,36,7);g.fill()}}
  frames.forEach((f,k)=>{
    const y=single?H/2:H/2-k*step+(1-e)*step;
    g.save();g.fillStyle='#000';g.fillRect(W/2-FW/2-12,y-FH/2-12,FW+24,FH+24);
    g.beginPath();g.rect(W/2-FW/2,y-FH/2,FW,FH);g.clip();cover(g,f.img,W/2-FW/2,y-FH/2,FW,FH,1.04+.03*Math.min(1,lt));
    g.fillStyle='rgba(255,170,60,'+(.06+.05*rnd(Math.floor(lt*24)+k))+')';g.fillRect(W/2-FW/2,y-FH/2,FW,FH);g.restore();
  });
  g.restore();
  for(let i=0;i<10;i++){const f=Math.floor(lt*24);g.fillStyle='rgba(255,255,255,'+(.2+.4*rnd(f*7+i))+')';g.fillRect(rnd(f+i*3)*W,rnd(f*2+i*5)*H,2+rnd(i+f)*3,2+rnd(i*9+f)*9)}
  const v=g.createRadialGradient(W/2,H/2,H*.25,W/2,H/2,H*.75);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(0,0,0,.6)');g.fillStyle=v;g.fillRect(0,0,W,H);
  if(lt<.12){g.fillStyle='rgba(255,150,40,'+(.5*(1-lt/.12))+')';g.fillRect(0,0,W,H)}
}
/* photo booth: a paper strip fills with four shots */
function booth(g,items,x,rot){
  g.save();g.translate(W/2+x,H/2);g.rotate(rot);g.shadowColor='rgba(0,0,0,.35)';g.shadowBlur=40;g.shadowOffsetY=20;g.fillStyle='#fff';rr(g,-290,-790,580,1580,10);g.fill();g.shadowColor='transparent';
  for(let k=0;k<4;k++){const y=-760+k*385;g.fillStyle='#e9e2e8';g.fillRect(-260,y,520,355);const f=items[k];if(f){g.save();g.beginPath();g.rect(-260,y,520,355);g.clip();cover(g,f.img,-260,y,520,355);g.restore()}}
  g.restore();
}
/* collage and strip layouts: each new picture fills the next panel */
const LAY={
  1:[[[0,0,1,1]]],
  2:[[[0,0,1,.5],[0,.5,1,.5]],[[0,0,.5,1],[.5,0,.5,1]]],
  3:[[[0,0,1,.5],[0,.5,.5,.5],[.5,.5,.5,.5]],[[0,0,.5,.5],[.5,0,.5,.5],[0,.5,1,.5]],[[0,0,1/3,1],[1/3,0,1/3,1],[2/3,0,1/3,1]]],
  4:[[[0,0,.5,.5],[.5,0,.5,.5],[0,.5,.5,.5],[.5,.5,.5,.5]],[[0,0,.6,.4],[.6,0,.4,.4],[0,.4,.4,.6],[.4,.4,.6,.6]],[[0,0,1,.4],[0,.4,.5,.3],[.5,.4,.5,.3],[0,.7,1,.3]]]
};
function collage(g,s,lt){
  const gr=s.grp,sets=LAY[Math.min(4,gr.size)],set=sets[gr.key%sets.length],gap=10;
  gr.members.forEach((it,i)=>{
    const r=set[i];if(!r)return;const x=r[0]*W+gap/2,y=r[1]*H+gap/2,w=r[2]*W-gap,h=r[3]*H-gap;
    if(i<gr.slot){cover(g,it.img,x,y,w,h,1.08);return}
    const e=backOut(lt/.22),sc=.78+.22*e;g.save();g.globalAlpha=Math.min(1,lt*10);g.translate(x+w/2,y+h/2);g.scale(sc,sc);g.translate(-w/2,-h/2);cover(g,it.img,0,0,w,h,1.08+.05*Math.min(1,lt));g.restore();
  });
}
function slices(g,s,lt){
  const gr=s.grp,n=gr.size,cw=W/n;
  gr.members.forEach((it,i)=>{
    const e=i<gr.slot?1:backOut(lt/.26),dy=(1-e)*(i%2?-1:1)*H*.9;
    g.save();g.beginPath();g.rect(i*cw+4,0,cw-8,H);g.clip();g.translate(0,dy);cover(g,it.img,i*cw+4,0,cw-8,H,1.15+(i<gr.slot?0:.05*Math.min(1,lt)));g.restore();
  });
}
/* a framed picture over a blurred copy of itself, the last one peeking out behind */
function inset(g,C,s,lt,dir){
  const it=s.it;cover(g,it.soft,0,0,W,H,1.3);g.fillStyle='rgba(0,0,0,.35)';g.fillRect(0,0,W,H);
  const frame=(f,x,y,rot,sc)=>{const k=Math.min(940/f.img.width,1150/f.img.height)*sc,w=f.img.width*k,h=f.img.height*k,bd=14;
    g.save();g.translate(x,y);g.rotate(rot);g.shadowColor='rgba(0,0,0,.55)';g.shadowBlur=40;g.shadowOffsetY=18;g.fillStyle='#fff';rr(g,-w/2-bd,-h/2-bd,w+2*bd,h+2*bd,6);g.fill();g.shadowColor='transparent';g.drawImage(f.img,-w/2,-h/2,w,h);g.restore()};
  if(s.prev)frame(s.prev,W/2-90*dir,H/2-150,-.05*dir,.78);
  const e=backOut(lt/.24);frame(it,W/2+(1-e)*dir*W*.9+60*dir,H/2+90,(1-e)*.2*dir+.02*dir,1+.03*Math.min(1,lt));
}

function drawSeg(g,P,s,lt,tr){
  const {list,opt}=P,C=PAL[opt.pal],p=lt/s.dur,T=TPL[opt.tpl];
  g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';
  if(s.k==='title'){g.fillStyle=C.bg;g.fillRect(0,0,W,H);drawDigits(g,P,lt,s.dur,s.b,'in');if(p>.94){g.fillStyle='#fff';g.globalAlpha=(p-.94)/.06*.8;g.fillRect(0,0,W,H);g.globalAlpha=1}return}
  if(s.k==='flash'){
    const pic=s.it.live||s.it.img,dir=s.id%2?1:-1;
    /* one cut: the new picture comes in over the last frame; e runs 0 to 1 */
    const draw=e=>{
      const base=(sc=1,dx=0,dy=0,rot=0,al=1)=>{g.save();g.globalAlpha*=al;g.translate(W/2+dx,H/2+dy);g.rotate(rot);g.scale(sc,sc);g.translate(-W/2,-H/2);cover(g,pic,0,0,W,H,1+.08*p,dir*p*-26);g.restore()};
      const old=(sc=1,dx=0,dy=0,al=1)=>{if(!tr){return}g.save();g.globalAlpha*=al;g.translate(W/2+dx,H/2+dy);g.scale(sc,sc);g.translate(-W/2,-H/2);tr();g.restore()};
      g.fillStyle=C.bg;g.fillRect(0,0,W,H);
      switch(s.tr){
        case 0:old(1+.5*e,0,0,1-e);base(1.35-.35*e,0,0,0,Math.min(1,e*3));break;                       /* zoom through */
        case 1:old(1,-W*e,0,1);base(1,W*(1-e));break;                                                   /* whip left */
        case 2:base(1.12-.12*e);g.fillStyle='#fff';g.globalAlpha=(1-e)*.9;g.fillRect(0,0,W,H);g.globalAlpha=1;break; /* flash */
        case 3:old(1,0,-H*e,1);base(1,0,H*(1-e));break;                                                 /* whip up */
        case 4:old(1.15*e+1,0,0,1-e);base(1.2-.2*e,0,0,(1-e)*.07*dir,Math.min(1,e*3));break;           /* turn and zoom */
        default:old(1,0,0,1);base(1.08-.08*e,0,0,0,e);                                                   /* soft dissolve */
      }
    };
    const len=Math.min(.22,s.dur*.8);
    if(lt<len+.06&&tr){/* motion blur: average a few moments just before this one */
      for(let j=0;j<5;j++){g.globalAlpha=1/(j+1);draw(ease((lt-j*.014)/len))}g.globalAlpha=1;
    }else draw(1);
    if(s.first)flash(g,lt,.2,.6);
    return;
  }
  if(s.k==='card'){
    const sty=s.style,gr=s.grp,dir=s.id%2?1:-1;
    g.fillStyle=C.bg;g.fillRect(0,0,W,H);
    if(sty==='collage'||sty==='slices'){cover(g,gr.members[0].soft,0,0,W,H,1.3);g.fillStyle='rgba(0,0,0,.5)';g.fillRect(0,0,W,H)}
    if(sty==='collage')collage(g,s,lt);
    else if(sty==='slices')slices(g,s,lt);
    else if(sty==='inset')inset(g,C,s,lt,dir);
    else if(sty==='arch')arch(g,s.it,s.id,lt);
    else if(sty==='strip')film(g,gr.slot,lt,[s.it,...gr.members.slice(0,-1).slice(-2).reverse()]);
    else if(sty==='booth'){
      g.fillStyle=BOOTH[gr.key%4];g.fillRect(0,0,W,H);g.fillStyle='rgba(255,255,255,.35)';for(let y=0;y<H;y+=90)for(let x=(y/90%2)*45;x<W;x+=90){g.beginPath();g.arc(x,y,9,0,7);g.fill()}
      const e=ease(lt/.2),show=gr.members.slice();if(lt<.08)show.pop();
      booth(g,show,gr.slot===0&&gr.key>1?(1-e)*W*1.1:0,(rnd(gr.key)-.5)*.1);
    }else{/* prints on a table: a white-bordered pile, or swiped in from the sides */
      g.save();g.globalAlpha=.55;cover(g,gr.members[0].soft,0,0,W,H,1.25);g.restore();g.fillStyle=C.bg;g.globalAlpha=.3;g.fillRect(0,0,W,H);g.globalAlpha=1;
      const sh=Math.max(0,1-lt/(s.first?.2:.1))*(s.first?1:.35);g.translate(Math.sin(lt*110)*26*sh,Math.cos(lt*95)*20*sh);
      const pose=i=>({rot:(rnd(i)-.5)*.22,x:W/2+(rnd(i+.5)-.5)*200,y:H/2+(rnd(i+1.3)-.5)*280-30});
      gr.members.slice(0,-1).slice(-7).forEach((it,i,a)=>{const o=pose(s.id-(a.length-i));print(g,it,o.x,o.y,o.rot,1,1)});
      const o=pose(s.id),e=backOut(lt/.24);
      if(sty==='swipe')print(g,s.it,o.x+(1-e)*dir*W*1.1,o.y,o.rot+(1-e)*dir*.4,1,Math.min(1,lt*20));
      else print(g,s.it,o.x,o.y+(1-e)*-H*.9,o.rot+(1-e)*.35*dir,1+(1-e)*.05,Math.min(1,lt*25));
      g.setTransform(1,0,0,1,0,0);
    }
    if(s.first)flash(g,lt,.22,.85);else if(sty==='booth')flash(g,lt,.12,.8);
    return;
  }
  if(s.k==='hero'){
    if(T.hero==='film'){film(g,0,lt,[s.it],true);return}
    const it=s.it,pic=it.live||it.img,wide=pic.width/pic.height>.85,e=ease(p*6);
    g.fillStyle=C.bg;g.fillRect(0,0,W,H);
    g.save();
    /* the picture opens up from the middle */
    g.beginPath();g.arc(W/2,H/2,e*1250,0,7);g.clip();
    if(wide){
      cover(g,it.soft,0,0,W,H,1.15);g.fillStyle=C.bg;g.globalAlpha=.35;g.fillRect(0,0,W,H);g.globalAlpha=1;
      const bw=W-110,bh=Math.min(1250,bw*pic.height/pic.width),z=1+.07*p,x=(W-bw)/2,y=(H-bh)/2;
      g.save();g.shadowColor='rgba(0,0,0,.5)';g.shadowBlur=50;g.shadowOffsetY=18;g.fillStyle='#000';rr(g,x,y,bw,bh,22);g.fill();g.restore();
      g.save();rr(g,x,y,bw,bh,22);g.clip();cover(g,pic,x,y,bw,bh,z,s.pan*p*-18);g.restore();
    }else cover(g,pic,0,0,W,H,1+.12*p,s.pan*p*-30);
    g.restore();
    return;
  }
  if(s.k==='grid'){
    g.fillStyle=C.bg;g.fillRect(0,0,W,H);
    const n=list.length,cols=n<=6?2:n<=12?3:n<=20?4:n<=30?5:6,rows=Math.ceil(n/cols),gap=10,cell=Math.floor((W-gap*(cols+1))/cols),
      gw=cols*cell+gap*(cols-1),gh=rows*cell+gap*(rows-1),x0=(W-gw)/2,y0=(H-gh)/2;
    list.forEach((it,i)=>{
      const c=i%cols,r=Math.floor(i/cols),w0=(i/n)*.62,e=ease((p-w0)/.14);if(e<=0)return;
      /* last row is centred */
      const inRow=r===rows-1?n-r*cols:cols,off=(cols-inRow)*(cell+gap)/2,x=x0+c*(cell+gap)+(r===rows-1?off:0),y=y0+r*(cell+gap);
      g.save();g.translate(x+cell/2,y+cell/2);g.scale(e,e);g.translate(-cell/2,-cell/2);rr(g,0,0,cell,cell,10);g.clip();cover(g,it.img,0,0,cell,cell);g.restore();
    });
    return;
  }
  /* the end: the year again, then black; or the last picture fading out */
  g.fillStyle=C.bg;g.fillRect(0,0,W,H);
  if(opt.digits)drawDigits(g,P,lt,s.dur,s.b,'out');else cover(g,list[list.length-1].img,0,0,W,H,1+.08*p);
  g.fillStyle='#000';g.globalAlpha=ease((p-.55)/.45);g.fillRect(0,0,W,H);g.globalAlpha=1;
}
/* the finishing: a colour grade, a soft vignette and a little film grain over the whole frame, so every template feels like one film */
const GRADE={
  cine:{name:'Cinematic',top:'#1f6b8f',bot:'#ff9a4d',a:.38,vig:.4,grain:.07},
  warm:{name:'Warm',top:'#ffb066',bot:'#ff8a3d',a:.3,vig:.3,grain:.06},
  clean:{name:'Clean',top:'#ffffff',bot:'#ffffff',a:0,vig:.18,grain:.04},
  moody:{name:'Moody',top:'#27475a',bot:'#5a3a2a',a:.5,vig:.55,grain:.09}
};
let GR=null,VG=null;
function finish(g,opt,f){
  const G=GRADE[opt.grade]||GRADE.cine;g.setTransform(1,0,0,1,0,0);
  if(G.a){const k=g.createLinearGradient(0,0,0,H);k.addColorStop(0,G.top);k.addColorStop(1,G.bot);g.globalCompositeOperation='soft-light';g.globalAlpha=G.a;g.fillStyle=k;g.fillRect(0,0,W,H);g.globalAlpha=1}
  g.globalCompositeOperation='source-over';
  if(!VG){VG=g.createRadialGradient(W/2,H/2,H*.28,W/2,H/2,H*.68);VG.addColorStop(0,'rgba(0,0,0,0)');VG.addColorStop(1,'rgba(0,0,0,1)')}
  g.globalAlpha=G.vig;g.fillStyle=VG;g.fillRect(0,0,W,H);g.globalAlpha=1;
  if(!GR){GR=canvas(256,256);const x=GR.getContext('2d'),im=x.createImageData(256,256);for(let i=0;i<im.data.length;i+=4){const v=128+(Math.random()-.5)*255;im.data[i]=im.data[i+1]=im.data[i+2]=v;im.data[i+3]=255}x.putImageData(im,0,0)}
  g.globalCompositeOperation='overlay';g.globalAlpha=G.grain;
  const ox=Math.floor(rnd(f*3+1)*256),oy=Math.floor(rnd(f*7+2)*256);
  for(let y=-oy;y<H;y+=256)for(let x=-ox;x<W;x+=256)g.drawImage(GR,x,y);
  g.globalAlpha=1;g.globalCompositeOperation='source-over';
}
/* a line or two of words, if the person wants them: they rise in a word at a time */
function words(g,str,y,t,fadeOut){
  if(!str)return;const lines=[];let cur='';g.font=`italic 400 100px "Instrument Serif",Georgia,serif`;
  for(const w of str.split(/\s+/)){const tryl=cur?cur+' '+w:w;if(g.measureText(tryl).width>900&&cur){lines.push(cur);cur=w}else cur=tryl}if(cur)lines.push(cur);
  g.save();g.textAlign='center';g.fillStyle='#fff';g.shadowColor='rgba(0,0,0,.55)';g.shadowBlur=30;
  let i=0;lines.forEach((l,li)=>{const ws=l.split(' ');let x=W/2-g.measureText(l).width/2;g.textAlign='left';
    ws.forEach(w=>{const a=ease((t-i*.12)/.5)*(fadeOut===undefined?1:1-fadeOut);g.globalAlpha=Math.max(0,a);g.fillText(w,x,y+li*112+(1-ease((t-i*.12)/.5))*40);x+=g.measureText(w+' ').width;i++})});
  g.restore();
}
function frame(g,P,f){
  const segs=P.segs;let i=segs.findIndex(s=>f<s.f1);if(i<0)i=segs.length-1;
  const s=segs[i],prev=segs[i-1],lt=Math.max(0,(f-s.f0)/FPS);
  drawSeg(g,P,s,Math.min(lt,s.dur),prev?()=>drawSeg(g,P,prev,prev.dur,null):null);
  const o=P.opt;g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;
  if(o.open){const wEnd=o.digits?segs[0].end:(segs[Math.min(2,segs.length-1)].end),t=f/FPS;if(t<wEnd)words(g,o.open,H-150,t+.1,Math.max(0,(t-(wEnd-.4))/.4))}
  if(o.close&&s.k==='outro')words(g,o.close,H-150,lt,Math.max(0,(lt/s.dur-.8)/.2));
  finish(g,o,f);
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
/* a video clip plays inside the reel: its frames are pulled one at a time as the reel is made */
async function openClip(M,file){
  const input=new M.Input({source:new M.BlobSource(file),formats:M.ALL_FORMATS}),track=await input.getPrimaryVideoTrack();
  if(!track||!await track.canDecode()){try{input.dispose()}catch(e){}return null}
  const k=Math.min(1,1280/Math.max(track.displayWidth,track.displayHeight)),sink=new M.CanvasSink(track,{width:Math.round(track.displayWidth*k),height:Math.round(track.displayHeight*k),fit:'fill'});
  return {input,sink,t0:await track.getFirstTimestamp(),dur:await track.computeDuration()};
}
async function encode(P,cfg,track,tick,stopped){
  const M=await bunny(),c=canvas(W,H),g=c.getContext('2d'),total=P.total;
  const out=new M.Output({format:new M.Mp4OutputFormat({fastStart:'in-memory'}),target:new M.BufferTarget()}),vid=new M.EncodedVideoPacketSource('avc');out.addVideoTrack(vid,{frameRate:FPS});
  const aud=track?new M.AudioBufferSource({codec:'aac',bitrate:128000}):null;if(aud)out.addAudioTrack(aud);
  await out.start();let bad=null,adding=Promise.resolve(),done=false,lastSeg=-1;const clips=new Map();
  const enc=new VideoEncoder({output:(k,meta)=>{adding=adding.then(()=>vid.add(M.EncodedPacket.fromEncodedChunk(k),meta)).catch(e=>bad=e)},error:e=>bad=e});enc.configure(cfg);
  try{
    if(aud){await aud.add(await TlogMusic.mix(track,total/FPS));aud.close()}
    for(let n=0;n<total;n++){
      if(bad)throw bad;if(stopped())return null;
      let si=P.segs.findIndex(x=>n<x.f1);if(si<0)si=P.segs.length-1;
      const sg=P.segs[si];
      if(si!==lastSeg){if(clips.has(P.segs[lastSeg]?.it)){const c=clips.get(P.segs[lastSeg].it);try{c&&c.input.dispose()}catch(e){}clips.delete(P.segs[lastSeg].it)}lastSeg=si}
      if(sg.it&&sg.it.vfile&&(sg.k==='flash'||sg.k==='hero')){
        let c=clips.get(sg.it);if(c===undefined){c=await openClip(M,sg.it.vfile).catch(()=>null);clips.set(sg.it,c)}
        if(c){const span=Math.max(.3,c.dur-.3),t=Math.min(c.t0+c.dur-.05,c.t0+.15+(((n-sg.f0)/FPS)%span));try{const r=await c.sink.getCanvas(t);if(r)sg.it.live=r.canvas}catch(e){}}
      }
      frame(g,P,n);
      const vf=new VideoFrame(c,{timestamp:Math.round(n*1e6/FPS),duration:Math.round(1e6/FPS)});enc.encode(vf,{keyFrame:n%60===0});vf.close();
      while(enc.encodeQueueSize>4)await new Promise(r=>setTimeout(r,4));
      if(n%5===0){tick(n/total);await new Promise(r=>setTimeout(r,0))}
    }
    await enc.flush();await adding;if(bad)throw bad;vid.close();await out.finalize();done=true;
    return new Blob([out.target.buffer],{type:'video/mp4'});
  }finally{for(const c of clips.values())try{c&&c.input.dispose()}catch(e){}for(const x of P.list)x.live=null;if(enc.state!=='closed')enc.close();if(!done)out.cancel().catch(()=>{})}
}

async function make(){
  const me=++run,err=$('err');err.textContent='';
  $('make').disabled=true;$('out').hidden=true;$('video').hidden=true;$('video').pause();
  try{
    const cfg=await videoConfig();if(!cfg){$('status').textContent='This browser cannot make videos. Use the latest Safari or Chrome.';return}
    $('status').textContent='Making your reel. Keep this page open.';$('bar').hidden=false;$('fill').style.width='0';
    await Promise.all([document.fonts.load(FONT(100),'2026 A'),document.fonts.load('600 20px Hind','a'),document.fonts.load('italic 400 100px "Instrument Serif"','a')]).catch(()=>{});
    const list=ordered();
    const track=music==='own'?song:music?await TlogMusic.beat(music):null,b=track&&track.bpm?60/track.bpm*(60/track.bpm<.36?2:1):.5;
    const year=($('year').value.replace(/\D/g,'').slice(0,4))||'2026',P=plan(list,b,{tpl,pal,year,grade:$('grade').value,open:$('open').value.trim(),close:$('close').value.trim(),digits:$('digits').checked&&list.length>=2});
    const blob=await encode(P,cfg,track,x=>$('fill').style.width=Math.round(x*100)+'%',()=>me!==run);
    if(me!==run||!blob)return;
    if(result)URL.revokeObjectURL(result.url);
    madeSaved=false;result={blob,url:URL.createObjectURL(blob),file:new File([blob],'tlog-'+year+'-wrapped.mp4',{type:'video/mp4'})};
    const v=$('video');v.hidden=false;v.src=result.url;v.muted=!track;v.play().catch(()=>{v.muted=true;v.play().catch(()=>{})});
    $('bar').hidden=true;$('out').hidden=false;keepResult();
    $('status').textContent=Math.round(P.total/FPS)+' seconds, '+list.length+' pictures.'+(track?' Tap the video to hear the music.':'');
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
  sp.textContent=t.name;sm.textContent=t.hint;b.style.background='linear-gradient(135deg,'+c.bg+' 0 45%,'+c.a+' 45% 70%,'+c.b+' 70%)';b.style.color=['clean','candy','bold'].includes(t.pal)?'#17150e':'#fff';b.append(sp,sm);b.onclick=()=>pickTpl(id,true);return b}));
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
  await K.put('draft',{v:1,tpl,pal,pace,music:music==='own'?'':music,year:$('year').value,digits:$('digits').checked,grade:$('grade').value,open:$('open').value,close:$('close').value,byDate:$('byDate').checked,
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
    if(typeof d.year==='string')$('year').value=d.year;if(typeof d.digits==='boolean')$('digits').checked=d.digits;if(GRADE[d.grade])$('grade').value=d.grade;if(typeof d.open==='string')$('open').value=d.open;if(typeof d.close==='string')$('close').value=d.close;$('byDate').checked=d.byDate!==false;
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
drawMusic();pickTpl('cuts',false);restore();
$('grade').replaceChildren(...Object.entries(GRADE).map(([k,v])=>{const o=document.createElement('option');o.value=k;o.textContent=v.name;return o}));
window.TlogWrapped={plan,frame,PAL,W,H,FPS,items:()=>items,setItems:a=>{items=a;draw()}};
})();
