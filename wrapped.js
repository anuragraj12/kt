/* tlog wrap-up: up to 40 photos and clips become a fast-then-slow year-in-review reel. Everything stays on the device. */
(()=>{
'use strict';
const $=id=>document.getElementById(id),W=1080,H=1920,FPS=30,MAX=40,MAXSTAR=10;
const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const FONT=s=>`700 ${s}px Khand,"Arial Narrow",system-ui,sans-serif`;
const PAL={
  neon:{name:'Night',bg:'#0b0b10',fg:'#ffffff',a:'#ffd21e',b:'#ff3d81',ink:'#17150e'},
  sunset:{name:'Sunset',bg:'#2a0f2e',fg:'#fff4e0',a:'#ff8a3d',b:'#ffd166',ink:'#2a0f2e'},
  clean:{name:'Paper',bg:'#f6f1e7',fg:'#17150e',a:'#1d4e9e',b:'#e0462f',ink:'#ffffff'}
};
const LINES=['Core memory','Peak of the year','The one you replay','Pure joy','Main character','Still smiling','Best day, maybe','You had to be there'];
let items=[],pal='neon',pace=1,music='festival',song=null,run=0,uid=0,result=null;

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
async function add(files){
  const err=$('err');err.textContent='';let skipped=0,over=0;
  for(const f of files){
    if(items.length>=MAX){over++;continue}
    if(!/^(image|video)\//.test(f.type)&&!/\.(jpe?g|png|webp|heic|heif|gif|mp4|mov|m4v)$/i.test(f.name)){skipped++;continue}
    $('count').textContent='Opening '+(items.length+1)+' of '+Math.min(MAX,items.length+files.length);
    try{const r=await load(f);items.push({id:++uid,name:f.name,time:f.lastModified||0,star:false,...r})}catch(e){skipped++}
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
  const L=layout(list),segs=[],STY=['stack','full','swipe'];
  /* the title is the build-up before the first drop */
  segs.push({k:'title',dur:(b<.55?8:4)*b,b});
  let fi=0,hn=0,seq=0;
  L.phrases.forEach((ph,pi)=>{
    const c=ph.cards.length,sty=STY[pi%3],pile=[],units=ph.R>=c?1:2,tot=ph.R*units;
    ph.cards.forEach((it,j)=>{
      /* the beats of the phrase are shared out between its pictures: 1 beat each at most, never less than half a beat */
      const d=Math.min(4,(Math.floor((j+1)*tot/c)-Math.floor(j*tot/c))/units),no=list.indexOf(it)+1;
      if(sty==='full')segs.push({k:'flash',it,dur:d*b,tr:fi++%6,no,first:j===0});
      else{const id=++seq;segs.push({k:'card',it,dur:d*b,style:sty,idx:j,first:j===0,pile:pile.slice(-7),bg:ph.cards[0],id,no});pile.push({it,id})}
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
    const rnd=i=>{const x=Math.sin(i*12.9898+4.1)*43758.5453;return x-Math.floor(x)};
    const pose=q=>({rot:(rnd(q.id)-.5)*.34,x:W/2+(rnd(q.id+.5)-.5)*200,y:H/2+(rnd(q.id+1.3)-.5)*280-30});
    g.fillStyle=C.bg;g.fillRect(0,0,W,H);
    g.save();g.globalAlpha=.55;cover(g,s.bg.soft,0,0,W,H,1.25);g.restore();
    g.fillStyle=C.bg;g.globalAlpha=.3;g.fillRect(0,0,W,H);g.globalAlpha=1;
    /* the whole scene jolts when a new pile lands */
    const sh=Math.max(0,1-lt/(s.first?.2:.1))*(s.first?1:.35);g.translate(Math.sin(lt*110)*26*sh,Math.cos(lt*95)*20*sh);
    const draw1=(it,po,x,y,rot,sc,al)=>{
      const k=Math.min(880/it.img.width,1180/it.img.height)*sc,w=it.img.width*k,h=it.img.height*k,bd=24;
      g.save();g.translate(x,y);g.rotate(rot);g.globalAlpha=al;g.shadowColor='rgba(0,0,0,.5)';g.shadowBlur=36;g.shadowOffsetY=16;g.fillStyle='#fff';rr(g,-w/2-bd,-h/2-bd,w+2*bd,h+2*bd+34,8);g.fill();g.shadowColor='transparent';g.drawImage(it.img,-w/2,-h/2,w,h);g.restore();
    };
    for(const q of s.pile){const o=pose(q);draw1(q.it,o,o.x,o.y,o.rot,1,1)}
    const o=pose(s),a=Math.min(1,lt/.24),c1=1.5,c3=c1+1,e=1+c3*(a-1)**3+c1*(a-1)**2,dir=s.idx%2?1:-1;
    if(s.style==='swipe')draw1(s.it,o,o.x+(1-e)*dir*W*1.1,o.y,o.rot+(1-e)*dir*.4,1,Math.min(1,a*5));
    else draw1(s.it,o,o.x,o.y+(1-e)*-H*.9,o.rot+(1-e)*.55*dir,1+(1-e)*.08,Math.min(1,a*6));
    g.setTransform(1,0,0,1,0,0);
    if(s.first){g.fillStyle='#fff';g.globalAlpha=Math.max(0,1-lt/.22)*.85;g.fillRect(0,0,W,H);g.globalAlpha=1}
    g.save();g.shadowColor='rgba(0,0,0,.6)';g.shadowBlur=14;text(g,String(s.no).padStart(2,'0'),W-70,H-90,120,'#fff','right',.9);g.restore();
    text(g,opt.year,70,H-90,64,C.a,'left');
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
  if(s.k==='hero'){
    const it=s.it,wide=it.img.width/it.img.height>.85,e=ease(p*6);
    g.fillStyle=C.bg;g.fillRect(0,0,W,H);
    g.save();
    /* the picture opens up from the middle */
    g.beginPath();g.arc(W/2,H/2,e*1250,0,7);g.clip();
    if(wide){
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
    await Promise.all([document.fonts.load(FONT(100),'2026 A'),document.fonts.load('600 20px Hind','a')]).catch(()=>{});
    const list=ordered();
    const track=music==='own'?song:music?await TlogMusic.beat(music):null,b=track&&track.bpm?60/track.bpm*(60/track.bpm<.36?2:1):.5;
    const year=($('year').value.replace(/\D/g,'').slice(0,4))||'2026',P=plan(list,b,{pal,year,who:$('who').value.trim()});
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
$('looks').replaceChildren(...Object.entries(PAL).map(([id,c])=>{const b=document.createElement('button'),i=document.createElement('i'),s=document.createElement('span');b.type='button';
  i.style.background='linear-gradient(90deg,'+c.bg+' 55%,'+c.a+' 55% 80%,'+c.b+' 80%)';s.textContent=c.name;b.append(i,s);b.dataset.id=id;b.setAttribute('aria-pressed',id===pal);
  b.onclick=()=>{pal=id;for(const x of $('looks').children)x.setAttribute('aria-pressed',x===b)};return b}));
function drawMusic(){
  const o=(v,t)=>{const e=document.createElement('option');e.textContent=t;e.value=v;return e},sets={};
  for(const [k,b] of Object.entries(TlogMusic.BEATS).sort((x,y)=>(y[1].set==='Trending')-(x[1].set==='Trending'))){if(!sets[b.set]){sets[b.set]=document.createElement('optgroup');sets[b.set].label=b.set}sets[b.set].append(o(k,b.name))}
  $('music').replaceChildren(...Object.values(sets),...(song?[o('own',song.name)]:[]),o('pick',song?'Choose another song from my phone':'Use a song from my phone'),o('','No music'));
  $('music').value=music;
  $('musicNote').textContent=music==='own'?'Use songs you have the right to use. Instagram may mute or block others.':'';
}
$('music').onchange=()=>{const v=$('music').value;if(v==='pick'){$('music').value=music;$('songFile').click();return}music=v;drawMusic()};
$('songFile').onchange=async e=>{
  const f=e.target.files[0];e.target.value='';if(!f)return;$('musicNote').textContent='Opening your song';
  try{song=await TlogMusic.own(f);music='own';drawMusic()}catch(x){drawMusic();$('musicNote').textContent=x.message}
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
  await K.put('draft',{v:1,pal,pace,music:music==='own'?'':music,year:$('year').value,who:$('who').value,byDate:$('byDate').checked,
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
    if(PAL[d.pal]){pal=d.pal;for(const b of $('looks').children)b.setAttribute('aria-pressed',b.dataset.id===pal)}
    if(typeof d.pace==='number'&&[...$('pace').options].some(o=>+o.value===d.pace)){pace=d.pace;$('pace').value=String(d.pace)}
    if(d.music&&TlogMusic.BEATS[d.music])music=d.music;drawMusic();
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
drawMusic();restore();
window.TlogWrapped={plan,frame,PAL,W,H,FPS,items:()=>items,setItems:a=>{items=a;draw()}};
})();
