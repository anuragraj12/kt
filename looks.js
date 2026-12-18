/* tlog looks: each look turns a story into pages made of separate pieces.
   The same pieces draw a still slide or move in a reel. Pieces may cross the edge of a slide, so a carousel reads as one long picture. */
(()=>{
'use strict';
const W=1080;
const rnd=seed=>()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c};
const deva=t=>/[ऀ-ॿ]/.test(t);
const F={note:s=>`700 ${s}px Caveat,Kalam,cursive`,pen:s=>`500 ${s}px Caveat,Kalam,cursive`,
  ser:s=>`400 ${s}px "Instrument Serif","Tiro Devanagari Hindi",serif`,ital:s=>`italic 400 ${s}px "Instrument Serif","Tiro Devanagari Hindi",serif`,bod:s=>`600 ${s}px "Bodoni Moda","Rozha One",serif`,sans:s=>`400 ${s}px Jost,Hind,sans-serif`,sansb:s=>`600 ${s}px Jost,Hind,sans-serif`,
  sign:s=>`700 ${s}px Khand,sans-serif`,body:s=>`400 ${s}px Hind,sans-serif`,bold:s=>`600 ${s}px Hind,sans-serif`,hand:s=>`700 ${s}px Kalam,cursive`,
  head:s=>`400 ${s}px "Rozha One",serif`,paint:s=>`400 ${s}px "Yatra One",serif`,news:s=>`400 ${s}px Martel,serif`,stamp:s=>`400 ${s}px VT323,monospace`};
const TALL={note:1.3,pen:1.35,ser:1.2,ital:1.2,bod:1.15,sign:1.25,head:1.15,paint:1.1};
function lines(g,text,max){
  const out=[];for(const para of String(text).split(/\n+/)){let cur='';for(const w of para.split(/\s+/)){const t=cur?cur+' '+w:w;if(cur&&g.measureText(t).width>max){out.push(cur);cur=w}else cur=t}if(cur)out.push(cur)}return out;
}
const pen=canvas(4,4).getContext('2d');
/* largest size that fits the box; trims only when the smallest size still overflows */
function fit(text,f,maxW,maxH,size,min,lead=1.2){
  if(deva(text))lead*=TALL[f]||1;
  for(let s=size;;s-=2){pen.font=F[f](s);const l=lines(pen,text,maxW);
    if((l.length*s*lead<=maxH&&l.every(x=>pen.measureText(x).width<=maxW))||s<=min){const n=Math.max(1,Math.floor(maxH/(s*lead)));
      if(l.length>n){l.length=n;let t=l[n-1];while(t&&pen.measureText(t+'…').width>maxW)t=t.slice(0,-1);l[n-1]=t.replace(/[\s,.;:]+$/,'')+'…'}
      return {l,s,f,lead,h:l.length*s*lead,w:Math.max(0,...l.map(x=>pen.measureText(x).width))}}}
}
function put(g,t,x,y,color,align='left',each){g.font=F[t.f](t.s);g.fillStyle=color;g.textAlign=align;g.textBaseline='alphabetic';t.l.forEach((s,i)=>{const by=y+t.s*t.lead*(i+.5)+t.s*.33;if(each)each(s,x,by);g.fillText(s,x,by)});return y+t.h}
/* where the highest face lands when a photo is cropped this way */
function faceTop(p,w,h,aim){const fs=p.faces||[];if(!fs.length)return 0;const k=Math.max(w/p.w,h/p.h),sh=h/k,m=p.focus||fs,t=Math.min(...m.map(f=>f.y)),b=Math.max(...m.map(f=>f.y+f.h)),cy=(t+b)/2+.06,off=Math.max(0,Math.min(p.h-sh,cy*p.h-sh*aim));return Math.min(...m.map(f=>(f.y*p.h-off)*k))}
/* crop that keeps the faces in view; a clip being filmed shows its current frame (p.live) */
let used=null;
function cover(g,p,x,y,w,h,aim=.5,zoom=1,layer=null){
  const k=Math.max(w/p.w,h/p.h)*zoom,sw=w/k,sh=h/k;let cx=.5,cy=.5;const fs=p.focus||p.faces||[];
  if(fs.length){const l=Math.min(...fs.map(f=>f.x)),r=Math.max(...fs.map(f=>f.x+f.w)),t=Math.min(...fs.map(f=>f.y)),b=Math.max(...fs.map(f=>f.y+f.h));cx=(l+r)/2;cy=(t+b)/2+.06}
  const c=(v,m)=>Math.max(0,Math.min(m,v));if(used&&p.clip)used.add(p);const src=layer||p.live||p.img,q=layer?layer.width/p.w:1;g.drawImage(src,c(cx*p.w-sw/2,p.w-sw)*q,c(cy*p.h-sh*aim,p.h-sh)*q,sw*q,sh*q,x,y,w,h);
}
const round=(g,x,y,w,h,r)=>{g.beginPath();g.roundRect?g.roundRect(x,y,w,h,r):g.rect(x,y,w,h)};
function torn(g,w,h,seed,rough=9,sides='tblr'){
  const r=rnd(seed),a=[],st=26,j=()=>r()*rough;g.beginPath();
  for(let x=0;x<=w;x+=st)a.push([x,sides.includes('t')?j():0]);for(let y=0;y<=h;y+=st)a.push([w-(sides.includes('r')?j():0),y]);
  for(let x=w;x>=0;x-=st)a.push([x,h-(sides.includes('b')?j():0)]);for(let y=h;y>=0;y-=st)a.push([sides.includes('l')?j():0,y]);
  a.forEach((q,i)=>i?g.lineTo(...q):g.moveTo(...q));g.closePath();
}
const shadow=(g,b,y,a)=>{g.shadowColor='rgba(0,0,0,'+a+')';g.shadowBlur=b;g.shadowOffsetY=y};
const noShadow=g=>{g.shadowColor='transparent';g.shadowBlur=g.shadowOffsetY=0};
let grainTile=null;
function grain(g,x,y,w,h,a){
  if(!grainTile){grainTile=canvas(256,256);const q=grainTile.getContext('2d'),d=q.createImageData(256,256),r=rnd(7);for(let i=0;i<d.data.length;i+=4){const v=r()*255;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=255}q.putImageData(d,0,0)}
  g.save();g.globalAlpha=a;g.globalCompositeOperation='overlay';g.fillStyle=g.createPattern(grainTile,'repeat');g.fillRect(x,y,w,h);g.restore();
}
/* a piece: centre, size, tilt, and how it enters a reel */
const piece=(x,y,w,h,r,draw,o={})=>({x,y,w,h,r:r*Math.PI/180,draw,enter:'pop',...o});

/* ---------- hand-cut stickers ---------- */
const D={
  star(g,s,c){g.beginPath();for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,r=i%2?s*.2:s*.46;g.lineTo(Math.cos(a)*r,Math.sin(a)*r)}g.closePath();return c||'#ffd21e'},
  heart(g,s){g.beginPath();g.moveTo(0,s*.4);g.bezierCurveTo(-s*.7,-s*.05,-s*.35,-s*.55,0,-s*.2);g.bezierCurveTo(s*.35,-s*.55,s*.7,-s*.05,0,s*.4);return '#ff4d6d'},
  plane(g,s){g.beginPath();g.moveTo(s*.48,-s*.4);g.lineTo(-s*.48,-s*.04);g.lineTo(-s*.1,s*.1);g.lineTo(s*.02,s*.46);g.closePath();return '#fff'},
  sun(g,s){g.beginPath();for(let i=0;i<24;i++){const a=i*Math.PI/12,r=i%2?s*.32:s*.47;g.lineTo(Math.cos(a)*r,Math.sin(a)*r)}g.closePath();return '#ffb224'},
  balloon(g,s){g.beginPath();g.ellipse(0,-s*.1,s*.3,s*.36,0,0,7);g.moveTo(-s*.06,s*.33);g.lineTo(0,s*.24);g.lineTo(s*.06,s*.33);g.closePath();return '#3ec6ff'},
  diya(g,s){g.beginPath();g.moveTo(-s*.45,s*.02);g.quadraticCurveTo(0,s*.75,s*.45,s*.02);g.quadraticCurveTo(0,s*.2,-s*.45,s*.02);g.closePath();g.moveTo(0,s*.06);g.quadraticCurveTo(-s*.24,-s*.16,0,-s*.46);g.quadraticCurveTo(s*.24,-s*.16,0,s*.06);return '#ff8a1f'},
  flower(g,s){g.beginPath();for(let i=0;i<=72;i++){const a=i/72*Math.PI*2,r=s*(.37+.08*Math.cos(a*12));g.lineTo(Math.cos(a)*r,Math.sin(a)*r)}g.closePath();return '#ff9d0a'},
  splat(g,s){const r=rnd(5);g.beginPath();for(let i=0;i<18;i++){const a=i/18*Math.PI*2,q=s*(i%2?.2+.08*r():.34+.12*r());g.lineTo(Math.cos(a)*q,Math.sin(a)*q)}g.closePath();return '#29d3a8'},
  kite(g,s){g.beginPath();g.moveTo(0,-s*.46);g.lineTo(s*.34,-s*.06);g.lineTo(0,s*.4);g.lineTo(-s*.34,-s*.06);g.closePath();return '#ff4d6d'},
  cake(g,s){g.beginPath();g.moveTo(-s*.42,s*.4);g.lineTo(-s*.42,-s*.02);g.lineTo(-s*.06,-s*.02);g.lineTo(-s*.06,-s*.28);g.quadraticCurveTo(-s*.1,-s*.36,0,-s*.48);g.quadraticCurveTo(s*.1,-s*.36,s*.06,-s*.28);g.lineTo(s*.06,-s*.02);g.lineTo(s*.42,-s*.02);g.lineTo(s*.42,s*.4);g.closePath();return '#ff8fb3'},
  gift(g,s){g.beginPath();g.rect(-s*.38,-s*.16,s*.76,s*.58);g.moveTo(0,-s*.16);g.bezierCurveTo(-s*.4,-s*.5,-s*.34,-s*.02,0,-s*.16);g.bezierCurveTo(s*.34,-s*.02,s*.4,-s*.5,0,-s*.16);g.closePath();return '#3ec6ff'},
  bolt(g,s){g.beginPath();[[.1,-.46],[-.28,.06],[-.02,.06],[-.1,.46],[.28,-.1],[.02,-.1]].forEach(q=>g.lineTo(q[0]*s,q[1]*s));g.closePath();return '#ffe14d'}
};
function sticker(name,x,y,s,r,color){
  return piece(x,y,s*1.2,s*1.2,r,(g,w,h)=>{g.translate(w/2,h/2);g.lineJoin='round';let c=D[name](g,s);c=color||c;shadow(g,10,5,.3);g.strokeStyle='#fff';g.lineWidth=s*.12;g.stroke();noShadow(g);g.fillStyle=c;g.fill();
    g.strokeStyle='rgba(0,0,0,.75)';g.lineWidth=Math.max(3,s*.022);
    if(name==='plane'){g.fillStyle='#d4dde6';g.beginPath();g.moveTo(s*.48,-s*.4);g.lineTo(-s*.1,s*.1);g.lineTo(s*.02,s*.46);g.closePath();g.fill();D.plane(g,s);g.stroke()}
    else if(name==='flower'){for(const q of [.27,.16]){g.beginPath();for(let i=0;i<=48;i++){const a=i/48*Math.PI*2,z=s*(q+.04*Math.cos(a*8));g.lineTo(Math.cos(a)*z,Math.sin(a)*z)}g.strokeStyle='#d96a00';g.stroke()}}
    else if(name==='diya'){g.fillStyle='#ffe14d';g.beginPath();g.moveTo(0,s*.02);g.quadraticCurveTo(-s*.13,-s*.14,0,-s*.32);g.quadraticCurveTo(s*.13,-s*.14,0,s*.02);g.fill();g.fillStyle='#b0302b';g.beginPath();g.moveTo(-s*.45,s*.02);g.quadraticCurveTo(0,s*.75,s*.45,s*.02);g.quadraticCurveTo(0,s*.2,-s*.45,s*.02);g.fill()}
    else if(name==='kite'){g.beginPath();g.moveTo(0,-s*.46);g.lineTo(0,s*.4);g.moveTo(-s*.34,-s*.06);g.lineTo(s*.34,-s*.06);g.stroke()}
    else if(name==='cake'){g.fillStyle='#fff6e6';g.fillRect(-s*.42,s*.14,s*.84,s*.26);g.fillStyle='#ffd21e';g.beginPath();g.ellipse(0,-s*.37,s*.055,s*.095,0,0,7);g.fill();g.fillStyle='#fff';g.fillRect(-s*.06,-s*.27,s*.12,s*.25);g.strokeStyle='#e0457b';g.beginPath();for(let i=0;i<=40;i++)g.lineTo(-s*.42+s*.84*i/40,s*.14+Math.abs(Math.sin(i/40*Math.PI*5))*s*.08);g.stroke()}
    else if(name==='gift'){g.fillStyle='#ff4d6d';g.fillRect(-s*.06,-s*.16,s*.12,s*.58);g.fillRect(-s*.38,s*.06,s*.76,s*.1)}
    else if(name==='balloon'){g.fillStyle='rgba(255,255,255,.7)';g.beginPath();g.ellipse(-s*.12,-s*.24,s*.05,s*.1,.5,0,7);g.fill()}
  });
}
const SETS={trip:['plane','sun','star','bolt','heart'],festival:['flower','diya','star','flower','heart'],event:['star','heart','balloon','bolt','star'],holi:['splat','star','splat','sun','heart'],kites:['kite','sun','kite','star','bolt'],wedding:['flower','heart','flower','star','heart'],birthday:['balloon','cake','gift','heart','star'],anniversary:['heart','flower','star','heart','flower']};
const stickersFor=S=>{const o=(S.occasion||'').toLowerCase();return SETS[/holi\b/.test(o)?'holi':/sankranti|lohri|pongal|uttarayan/.test(o)?'kites':/wedding|shaadi|sangeet|mehendi|haldi|engagement|reception/.test(o)?'wedding':/birth/.test(o)?'birthday':S.kind]||SETS.trip};

/* shared close: one page that sends people to the site */
const zone=H=>H>1400?{t:210,b:1600}:{t:70,b:H-70};

/* ============ 1. Scrapbook: cut-out people, cut-paper letters, polaroids, tape ============ */
const PAPER={trip:{bg:'#14796f',line:'#2b938a',tape:['#ffd21e','#ff7f5c','#f7a8c4']},festival:{bg:'#b5164f',line:'#cf3d72',tape:['#ffb224','#ff7f2a','#7fd6c2']},event:{bg:'#4c35a8',line:'#674fc6',tape:['#ff7ab8','#ffd21e','#6fe0d2']},birthday:{bg:'#1f6fd6',line:'#3f87e4',tape:['#ffd21e','#ff7ab8','#7fe3c0']},anniversary:{bg:'#8e1230',line:'#a82f4c',tape:['#f7c3d6','#ffd21e','#f2a07b']}};
const CHIPS=[['#fff','#17150e'],['#17150e','#fff'],['#ffd21e','#17150e'],['#ff5a4e','#fff'],['#bfe8ff','#17150e'],['#f7a8c4','#17150e']],CHIPF=['sign','head','paint','hand','sign','head'];
/* each letter on its own scrap of paper; Hindi goes word by word so letters stay joined */
function ransom(text,x,y,maxW,maxH,seed){
  const r=rnd(seed),units=w=>deva(w)?[w]:[...w];
  for(let s=230;;s-=6){
    const rows=[[]];let cw=0;
    for(const word of text.split(/\s+/).filter(Boolean)){const ch=units(word).map((c,i)=>{const k=Math.floor(rnd(seed+c.charCodeAt(0)*31+i*7)()*6);pen.font=F[CHIPF[k]](s*.8);return {c,k,w:Math.max(s*.5,pen.measureText(c).width+s*.26)}}),w=ch.reduce((a,q)=>a+q.w*.96,0);
      if(cw&&cw+s*.4+w>maxW){rows.push([]);cw=0}if(cw)cw+=s*.4;rows[rows.length-1].push({ch,at:cw,w});cw+=w}
    const lh=s*(deva(text)?1.35:1.14);
    if((rows.length*lh<=maxH&&rows.every(q=>q[q.length-1].at+q[q.length-1].w<=maxW))||s<46){
      const out=[];let last=-1;rows.forEach((row,ri)=>{const total=row[row.length-1].at+row[row.length-1].w,x0=x-total/2;
        for(const word of row){let cx=x0+word.at;for(const q of word.ch){let k=q.k%CHIPS.length;if(k===last)k=(k+1)%CHIPS.length;last=k;const [bg,fg]=CHIPS[k],hh=lh*.93,sd=Math.floor(r()*999);
          out.push(piece(cx+q.w/2,y+lh*(ri+.5)+(r()-.5)*s*.09,q.w+12,hh+12,(r()-.5)*11,(g,w,h)=>{g.translate(6,6);torn(g,w-12,h-12,sd,5);shadow(g,8,4,.35);g.fillStyle=bg;g.fill();noShadow(g);g.font=F[CHIPF[q.k]](s*.8);g.fillStyle=fg;g.textAlign='center';g.textBaseline='alphabetic';g.fillText(q.c,(w-12)/2,(h-12)/2+s*.27)},{enter:'pop',quick:true}));cx+=q.w*.96}}});
      return {items:out,h:rows.length*lh};
    }}
}
const tape=(x,y,w,r,c,seed=1)=>piece(x,y,w,62,r,(g,w,h)=>{const q=rnd(seed);g.beginPath();for(let i=0;i<=6;i++)g.lineTo(q()*9,h*i/6);for(let i=6;i>=0;i--)g.lineTo(w-q()*9,h*i/6);g.closePath();g.globalAlpha=.88;g.fillStyle=c;g.fill();g.clip();g.globalAlpha=.28;g.fillStyle='#fff';for(let i=-2;i<w/30;i++){g.beginPath();g.moveTo(i*34,h);g.lineTo(i*34+14,h);g.lineTo(i*34+14+h*.6,0);g.lineTo(i*34+h*.6,0);g.fill()}},{enter:'fade'});
const polaroid=(p,x,y,w,h,r,note)=>piece(x,y,w+60,h+60,r,(g,W2,H2)=>{const foot=note?118:74;g.translate(30,26);shadow(g,26,12,.42);g.fillStyle='#fdfcf8';g.fillRect(0,0,w,h);noShadow(g);cover(g,p,26,26,w-52,h-26-foot);g.strokeStyle='rgba(0,0,0,.12)';g.lineWidth=2;g.strokeRect(26,26,w-52,h-26-foot);
  if(note)put(g,fit(note,'hand',w-70,foot-24,56,28,1.1),w/2,h-foot+14+(foot-24-fit(note,'hand',w-70,foot-24,56,28,1.1).h)/2,'#1c2c5e','center')});
const note=(text,x,y,w,maxH,r,o={})=>{const t=fit(text,o.font||'hand',w-110,maxH-90,o.size||58,28,1.28),h=t.h+90;return piece(x,y,w+40,h+40,r,g=>{g.translate(20,16);torn(g,w,h,o.seed||3,12,'tb');shadow(g,16,8,.35);g.fillStyle=o.bg||'#fffdf4';g.fill();noShadow(g);g.save();g.clip();
    if(!o.plain){g.strokeStyle='#b9d4ea';g.lineWidth=2;const step=t.s*t.lead;for(let q=45+step*.93;q<h;q+=step){g.beginPath();g.moveTo(0,q);g.lineTo(w,q);g.stroke()}g.strokeStyle='#f2a3a3';g.beginPath();g.moveTo(40,0);g.lineTo(40,h);g.stroke()}g.restore();
    put(g,t,o.center?w/2:62,45,o.color||'#1b2340',o.center?'center':'left')},{enter:'drop',textH:h})};
const postmark=(text,x,y,r)=>{const [a,b]=text.split('|');return piece(x,y,250,250,r,(g,w)=>{g.translate(w/2,w/2);g.globalAlpha=.92;g.fillStyle='#fffdf4';g.beginPath();g.arc(0,0,112,0,7);shadow(g,10,5,.3);g.fill();noShadow(g);g.strokeStyle=g.fillStyle='#b92d1c';g.lineWidth=6;g.beginPath();g.arc(0,0,104,0,7);g.stroke();g.lineWidth=3;g.beginPath();g.arc(0,0,92,0,7);g.stroke();
    const t=fit(a,'sign',156,b?84:120,58,22,.95);put(g,t,0,b?-t.h/2-16:-t.h/2,'#b92d1c','center');if(b){g.font=F.sign(44);g.textAlign='center';g.fillText(b,0,62)}})};
/* a person cut out of the photo with a white paper edge */
function cutout(cut,x,y,maxW,maxH,r){const k=Math.min(maxW/cut.width,maxH/cut.height),w=cut.width*k,h=cut.height*k;return piece(x,y-h/2,w,h,r,g=>g.drawImage(cut,0,0,w,h))}
const scrapbook={name:'Scrapbook',fonts:['sign','head','paint','hand','body'],
  bg(g,i,H,S){const c=PAPER[S.kind]||PAPER.trip;g.fillStyle=c.bg;g.fillRect(0,0,W,H);g.strokeStyle=c.line;g.lineWidth=2;for(let x=54-(i*W)%54;x<W;x+=54){g.beginPath();g.moveTo(x,0);g.lineTo(x,H);g.stroke()}for(let y=30;y<H;y+=54){g.beginPath();g.moveTo(0,y);g.lineTo(W,y);g.stroke()}grain(g,0,0,W,H,.16);
    if(H<1400){g.strokeStyle='#fff';g.lineWidth=9;g.lineCap='round';g.setLineDash([2,30]);g.lineDashOffset=0;g.beginPath();const step=4;for(let x=-step;x<=W+step;x+=step){const q=x+i*W,y=H*.5+Math.sin(q/W*Math.PI*2)*H*.43;x<0?g.moveTo(x,y):g.lineTo(x,y)}g.stroke();g.setLineDash([])}},
  page(p,H,S){const z=zone(H),c=PAPER[S.kind]||PAPER.trip,st=stickersFor(S),n=p.i,tall=H>1400,mid=W/2,A=[];
    if(p.type==='cover'){
      const room=z.b-z.t,tH=room*.36,rm=ransom(S.title,mid,0,W-110,tH,S.title.length+3),ty=z.b-rm.h-(S.hook?150:10),ph=ty-z.t+60;
      if(S.cut){A.push(polaroid(S.photos.find(q=>q!==S.star&&!(q.faces||[]).length)||S.photos.find(q=>q!==S.star)||S.star,mid+40,z.t+ph*.46,W-230,ph*.92,4));A.push(cutout(S.cut,mid-30,ty+70,W-60,ph+30,-1.5))}
      else{const alt=S.photos.filter(q=>q!==S.star);if(alt[0])A.push(polaroid(alt[0],mid+170,z.t+ph*.36,620,ph*.66,7));if(alt[1]&&ph>620)A.push(polaroid(alt[1],mid-230,z.t+ph*.33,560,ph*.6,-9));A.push(polaroid(S.star,mid-20,z.t+ph*.53,760,ph*.82,-3));A.push(tape(mid-20,z.t+ph*.12,230,-5,c.tape[0]))}
      A.push(...ransom(S.title,mid,ty,W-110,tH,S.title.length+3).items);
      if(S.hook)A.push(note(S.hook,mid,z.b-62,880,170,-1.5,{size:46,center:true,plain:true,seed:9}));
      if(S.mark)A.push(postmark(S.mark,W-150,z.t+(tall?60:96),12));A.push(sticker(st[0],120,z.t+(tall?90:100),170,-14));if(!tall)A.push(sticker(st[1],W,H*.64,150,10));
    }else if(p.type==='part'){
      const P=p.photos,txt=p.text,flip=n%2,tH=txt?Math.min(430,150+txt.length*1.5):0,free=z.b-z.t-tH+(txt?40:0);
      const top=flip&&txt?z.t+tH-40:z.t,cy=top+free/2,h=free-20;
      if(P.length<2&&P[0]){const land=P[0].w>P[0].h*1.15,w=Math.min(W-130,land?950:h*.86),hh=land?Math.min(h,w*.9):h;A.push(polaroid(P[0],mid+(flip?18:-18),cy,w,hh,flip?2.5:-2.5,p.heading));A.push(tape(mid+(flip?200:-200),cy-hh/2+8,240,flip?9:-8,c.tape[n%3],n))}
      else if(P.length===2){A.push(polaroid(P[1],W-330,cy+h*.12,600,h*.72,6));A.push(polaroid(P[0],345,cy-h*.1,630,h*.76,-5,p.heading));A.push(tape(330,cy-h*.48,220,-9,c.tape[n%3],n));A.push(tape(W-300,cy-h*.23,200,8,c.tape[(n+1)%3],n+3))}
      else if(P.length){A.push(polaroid(P[1],W-290,cy-h*.2,520,h*.54,7));A.push(polaroid(P[2],W-330,cy+h*.23,560,h*.52,-4));A.push(polaroid(P[0],310,cy-h*.02,560,h*.8,-5,p.heading));A.push(tape(300,cy-h*.42,210,-8,c.tape[n%3],n))}
      if(txt){const q=note(txt,mid,0,W-130,tH+30,flip?-1.2:1.4,{seed:n+20,size:54});q.y=flip?z.t+q.textH/2:z.b-q.textH/2;A.push(q)}
      if(p.mark)A.push(postmark(p.mark,flip?150:W-150,flip?z.b-120:z.t+110,flip?-10:12));
      if(!tall)A.push(sticker(st[(n+2)%st.length],W,H*(flip?.1:.62),150,n*23%40-20));else A.push(sticker(st[(n+2)%st.length],flip?W-130:140,flip?z.b-60:z.t+40,170,n*23%40-20));
    }else if(p.type==='awards'){
      const r=ransom(p.heading,mid,z.t,W-120,250,5);A.push(...r.items);const each=Math.min(300,(z.b-z.t-r.h-30)/S.awards.length);
      S.awards.forEach((a,i)=>{const y=z.t+r.h+50+each*(i+.45),w=860,x=mid+(i%2?40:-40);A.push(piece(x,y,w+40,each*.86+40,i%2?1.6:-1.6,(g)=>{const h=each*.86;g.translate(20,16);torn(g,w,h,i+40,11,'tb');shadow(g,16,8,.35);g.fillStyle=['#fffdf4','#ffd21e','#bfe8ff','#f7c3d6'][i%4];g.fill();noShadow(g);const b=fit(a.who,'hand',w-260,h*.42,82,34,1.05),t=fit(a.title,'bold',w-260,h*.46,42,24,1.2),y0=(h-b.h-t.h)/2;put(g,b,200,y0,'#b92d1c');put(g,t,200,y0+b.h,'#17150e')},{enter:'drop'}));A.push(sticker(['star','heart','bolt','sun'][i%4],x-w/2+100,y,130,i*13-15))});
    }else{
      const r=ransom(p.heading,mid,z.t+(tall?150:40),W-130,430,11);A.push(...r.items);A.push(note(S.tag,mid,z.t+(tall?150:40)+r.h+190,860,290,-2,{center:true,plain:true,size:60,seed:8,bg:'#ffd21e'}));
      if(S.url)A.push(note(S.url,mid,z.b-150,960,170,1,{font:'bold',center:true,plain:true,size:50,seed:12}));A.push(sticker(st[0],150,z.b-330,190,-16));A.push(sticker(st[1],W-160,z.b-350,200,14));
    }
    return A},
};

/* ============ 2. Film roll ============ */
const film={name:'Film roll',fonts:['stamp','hand','sign','bold'],push:true,
  bg(g,i,H,S){g.fillStyle={trip:'#e4572e',festival:'#d81e5b',event:'#2f3fd1',birthday:'#1b7fc4',anniversary:'#9c1f3a'}[S.kind]||'#e4572e';g.fillRect(0,0,W,H);const a=g.createRadialGradient(W/2,H*.4,100,W/2,H*.5,H*.8);a.addColorStop(0,'rgba(255,220,160,.35)');a.addColorStop(1,'rgba(0,0,0,.28)');g.fillStyle=a;g.fillRect(0,0,W,H);grain(g,0,0,W,H,.3)},
  page(p,H,S){const z=zone(H),tall=H>1400,A=[],sh=tall?1010:800,y0=tall?z.t+20:150,n=p.i;
    const strip=(y,h,small)=>piece(W/2,y+h/2,W+2,h,0,(g,w)=>{g.fillStyle='#0d0b0a';g.fillRect(0,0,w,h);const s=small?26:40;for(let x=(W/18-s)/2;x<w;x+=W/18){for(const q of [small?14:24,h-(small?14:24)-s*1.1]){round(g,x,q,s,s*1.1,7);g.fillStyle=({trip:'#f3a184',festival:'#ef8fb0',event:'#8e98ee',birthday:'#8cc4ea',anniversary:'#d98a9c'})[S.kind]||'#f3a184';g.fill()}}
      g.font=F.stamp(small?28:36);g.fillStyle='#ffb43a';g.textAlign='left';g.fillText('TLOG 400',60,small?60:104);g.fillText((n+1)+'A',w-110,small?60:104)},{enter:'none'});
    const frame=(q,x,y,w,h,stampText)=>piece(x+w/2,y+h/2,w,h,0,g=>{round(g,0,0,w,h,10);g.clip();cover(g,q,0,0,w,h);g.fillStyle='rgba(255,170,80,.10)';g.fillRect(0,0,w,h);const l=g.createLinearGradient(0,0,w*.35,0);l.addColorStop(0,'rgba(255,90,20,.42)');l.addColorStop(1,'rgba(255,90,20,0)');g.globalCompositeOperation='screen';g.fillStyle=l;g.fillRect(0,0,w*.35,h);g.globalCompositeOperation='source-over';grain(g,0,0,w,h,.3);
      if(stampText){g.font=F.stamp(72);g.textAlign='right';g.shadowColor='#ff5a00';g.shadowBlur=14;g.fillStyle='#ffb43a';g.fillText(stampText,w-32,h-34);noShadow(g)}},{enter:'flash',zoom:true});
    const frames=(P,y,h,st)=>{const m=44,gp=26;if(P.length===1)A.push(frame(P[0],m,y,W-2*m,h,st));else{const w=(W-2*m-gp*(P.length-1))/P.length;P.forEach((q,i)=>A.push(frame(q,m+i*(w+gp),y,w,h,i===P.length-1?(P.length>2?'':st):'')))}};
    if(p.type==='cover'){const sh2=tall?900:800;A.push(strip(y0,sh2));frames([S.star],y0+118,sh2-236,S.stampDate);const t=fit(S.title,'sign',W-130,tall?280:230,190,70,.92),ty=y0+sh2+(tall?36:24);A.push(piece(W/2,ty+t.h/2,W,t.h+20,0,g=>put(g,t,64,10,'#fff'),{enter:'drop'}));if(S.hook){const k=fit(S.hook,'hand',W-140,130,50,30,1.2);A.push(piece(W/2,ty+t.h+k.h/2+6,W,k.h+20,0,g=>put(g,k,66,10,'#ffe9c9'),{enter:'fade'}))}}
    else if(p.type==='part'){A.push(strip(y0,sh));frames(p.photos.length?p.photos:[S.star],y0+118,sh-236,p.stampDate);let y=y0+sh+26;const left=z.b-y+(tall?0:20);if(p.heading){const t=fit(p.heading,'sign',W-130,110,96,50,1);A.push(piece(W/2,y+t.h/2,W,t.h+20,0,g=>put(g,t,64,10,'#fff'),{enter:'drop'}));y+=t.h+4}if(p.text){const k=fit(p.text,'hand',W-130,z.b-y+(tall?0:40),50,27,1.24);A.push(piece(W/2,y+k.h/2,W,k.h+20,0,g=>put(g,k,66,10,'#ffe9c9'),{enter:'fade'}))}}
    else if(p.type==='awards'){const t=fit(p.heading,'sign',W-120,160,150,70,1);A.push(piece(W/2,z.t+t.h/2,W,t.h+20,0,g=>put(g,t,64,10,'#fff'),{enter:'drop'}));const e=Math.min(290,(z.b-z.t-t.h-20)/S.awards.length);S.awards.forEach((a,i)=>{const y=z.t+t.h+20+i*e,h=e-22,ph=S.photoOf(a.who);A.push(strip(y,h,true));if(ph)A.push(piece(64+(h-104)/2,y+h/2,h-104,h-104,0,(g,w)=>{g.beginPath();g.rect(0,0,w,w);g.clip();S.face(g,ph,w)},{enter:'flash'}));const x=ph?h-104+96:64,w=W-x-60;A.push(piece(x+w/2,y+h/2,w,h-100,0,(g)=>{const b=fit(a.who,'sign',w,(h-100)*.5,86,34,.95),k=fit(a.title,'bold',w,(h-100)*.48,40,24,1.15),o=(h-100-b.h-k.h)/2;put(g,b,0,o,'#ffb43a');put(g,k,0,o+b.h,'#fff')},{enter:'fade'}))})}
    else{const t=fit(p.heading,'sign',W-120,300,220,90,.92),y=z.t+(tall?120:40);A.push(piece(W/2,y+t.h/2,W,t.h+20,0,g=>put(g,t,64,10,'#fff'),{enter:'drop'}));const h=430,y2=y+t.h+40;A.push(strip(y2,h));A.push(piece(W/2,y2+h/2,W-88,h-236,0,(g,w,hh)=>{g.fillStyle='#e9dcc6';round(g,0,0,w,hh,10);g.fill();const k=fit(S.tag,'hand',w-60,hh-20,58,30,1.2);put(g,k,w/2,(hh-k.h)/2,'#17150e','center')},{enter:'flash'}));const u=fit(S.url,'bold',W-130,110,50,30,1.2);if(S.url)A.push(piece(W/2,y2+h+90,W,u.h+20,0,g=>put(g,u,64,10,'#fff')))}
    return A}
};

/* ============ 3. Front page ============ */
const INK='#191613';
const front={name:'Front page',fonts:['head','news','sign'],
  bg(g,i,H){g.fillStyle='#e9e6df';g.fillRect(0,0,W,H);grain(g,0,0,W,H,.35)},
  page(p,H,S){const z=zone(H),tall=H>1400,A=[],m=56,w0=W-2*m,n=p.i,red='#c5221c';
    const print=(q,x,y,w,h,color)=>piece(x+w/2,y+h/2,w,h,0,g=>{g.beginPath();g.rect(0,0,w,h);g.clip();cover(g,q,0,0,w,h);if(!color){g.globalCompositeOperation='saturation';g.fillStyle='#808080';g.fillRect(0,0,w,h);g.globalCompositeOperation='overlay';g.fillStyle='rgba(128,120,105,.35)';g.fillRect(0,0,w,h);g.globalCompositeOperation='multiply';g.fillStyle='#f1ead9';g.fillRect(0,0,w,h);
      g.globalCompositeOperation='soft-light';g.fillStyle='#000';for(let yy=0;yy<h;yy+=7)for(let xx=(yy/7%2)*3.5;xx<w;xx+=7)g.fillRect(xx,yy,3,3)}g.globalCompositeOperation='source-over';grain(g,0,0,w,h,.3);g.strokeStyle=INK;g.lineWidth=4;g.strokeRect(2,2,w-4,h-4)},{enter:'fade',zoom:true});
    const text=(t,x,y,w,color=INK,align='left',o={})=>piece(x+w/2,y+t.h/2,w+20,t.h+20,0,(g,ww)=>put(g,t,align==='center'?ww/2:10,10,color,align),{enter:'fade',...o});
    const rule=(y,h=4)=>piece(W/2,y,w0,h,0,(g,w,hh)=>{g.fillStyle=INK;g.fillRect(0,0,w,hh)},{enter:'none'});
    const head=(y,small)=>{const t=fit(S.paper,'head',w0,small?70:170,small?58:168,30,1);if(small){A.push(text(t,m,y,w0*.7));const k=fit(S.date||S.kindName,'news',w0*.4,50,32,20,1.2);A.push(piece(W-m-w0*.2,y+t.h/2+4,w0*.4,k.h+10,0,(g,w)=>put(g,k,w,5,INK,'right'),{enter:'none'}))}else A.push(text(t,m,y,w0,INK,'center'));y+=t.h+12;A.push(rule(y,8));y+=12;if(!small){const k=fit([S.date,S.place,S.price].filter(Boolean).join('    '),'news',w0,44,30,18,1.3);A.push(text(k,m,y,w0,INK,'center',{enter:'none'}));y+=k.h+6;A.push(rule(y,3));y+=10}return y+10};
    const columns=(txt,y,maxH)=>{const cw=(w0-40)/2;for(let s=44;;s-=2){pen.font=F.news(s);const l=lines(pen,txt,cw),k=Math.ceil(l.length/2),lh=s*(deva(txt)?1.65:1.42);if(k*lh<=maxH||s<=26){const show=l.slice(0,Math.max(2,Math.floor(maxH/lh)*2));const half=Math.ceil(show.length/2);A.push(piece(W/2,y+half*lh/2,w0,half*lh+10,0,g=>{g.font=F.news(s);g.fillStyle=INK;show.forEach((t,i)=>g.fillText(t,i<half?0:cw+40,(i%half+.5)*lh+s*.3));if(show.length>1){g.fillStyle='#8d877c';g.fillRect(cw+19,6,2,half*lh-6)}},{enter:'fade'}));return}}};
    if(p.type==='cover'){let y=head(z.t-(tall?0:20));const t=fit(S.title,'head',w0,tall?330:270,200,70,.98);A.push(text(t,m-6,y,w0,red,'center',{enter:'stamp'}));y+=t.h+16;const sub=S.hook?fit(S.hook,'news',w0-40,120,46,28,1.35):null,bottom=z.b-(sub?sub.h+34:0)+(tall?0:20);A.push(print(S.star,m,y,w0,bottom-y,true));if(sub)A.push(text(sub,m,bottom+20,w0,INK,'center'))}
    else if(p.type==='part'){let y=head(z.t-(tall?0:20),true);if(p.heading){const t=fit(p.heading,'head',w0,n%2?170:220,n%2?110:150,50,1);A.push(text(t,m-8,y,w0,INK,'left',{enter:'stamp'}));y+=t.h+14}const th=p.text?Math.min(330,90+p.text.length*1.35):0,b=z.b+(tall?0:20),h=b-y-th-(th?24:0),P=p.photos.length?p.photos:[S.star];
      if(P.length===1)A.push(print(P[0],m,y,w0,h,n%3===0));else if(P.length===2){const w=(w0-20)*.56;A.push(print(P[0],m,y,w,h));A.push(print(P[1],m+w+20,y,w0-w-20,h,true))}else{const w=(w0-20)*.6,hh=(h-20)/2;A.push(print(P[0],m,y,w,h,true));A.push(print(P[1],m+w+20,y,w0-w-20,hh));A.push(print(P[2],m+w+20,y+hh+20,w0-w-20,hh))}
      if(p.text)columns(p.text,y+h+20,th)}
    else if(p.type==='awards'){let y=head(z.t-(tall?0:20),true);const t=fit(p.heading,'head',w0,180,150,60,1);A.push(text(t,m-8,y,w0,red,'left',{enter:'stamp'}));y+=t.h+20;const L=S.awards,cols=L.length>2?2:1,rows=Math.ceil(L.length/cols),cw=(w0-24*(cols-1))/cols,ch=Math.min(tall?520:430,(z.b-y)/rows-24);L.forEach((a,i)=>{const wide=L.length===3&&i===2,x=m+(i%cols)*(cw+24),w=wide?w0:cw,yy=y+Math.floor(i/cols)*(ch+24);A.push(piece(x+w/2,yy+ch/2,w,ch,0,g=>{g.strokeStyle=INK;g.lineWidth=5;g.strokeRect(3,3,w-6,ch-6);g.lineWidth=2;g.strokeRect(12,12,w-24,ch-24);const b=fit(a.who,'head',w-70,ch*.34,100,40,1),k=fit(a.title,'news',w-80,ch*.46,46,24,1.4),o=(ch-b.h-k.h-10)/2;put(g,b,w/2,o,INK,'center');put(g,k,w/2,o+b.h+10,INK,'center')},{enter:'pop'}))})}
    else{let y=head(z.t-(tall?0:20));const t=fit(p.heading,'head',w0,360,230,90,.98);A.push(text(t,m,y+20,w0,red,'center',{enter:'stamp'}));y+=t.h+60;const k=fit(S.tag,'news',w0-80,260,62,34,1.4);A.push(text(k,m,y,w0,INK,'center'));y+=k.h+50;const u=fit(S.url,'sign',w0-60,120,66,34,1.1);if(S.url)A.push(piece(W/2,y+90,w0,u.h+70,0,(g,w,h)=>{g.fillStyle=INK;g.fillRect(0,0,w,h);put(g,u,w/2,35,'#fff','center')}))}
    return A}
};

/* ============ 4. Filmi: painted poster, then stills with subtitles ============ */
const HOT={trip:['#0b3a53','#ff6a3d','#ffd23f'],festival:['#4a0d3f','#e8256b','#ffc21a'],event:['#1b1464','#c92a8f','#ffd23f'],birthday:['#12306e','#ff4f8b','#ffd23f'],anniversary:['#3d0a1e','#c81d3c','#ffc46b']};
const filmi={name:'Filmi',fonts:['paint','bold','sign'],
  bg(g,i,H,S){const c=HOT[S.kind]||HOT.trip;g.fillStyle=c[1];g.fillRect(0,0,W,H);g.save();g.translate(W/2,H*.4);for(let k=0;k<20;k++){g.rotate(Math.PI/10);g.beginPath();g.moveTo(0,0);g.lineTo(H,-H*.08);g.lineTo(H,H*.08);g.closePath();g.fillStyle=c[2];g.globalAlpha=.85;g.fill()}g.restore();grain(g,0,0,W,H,.35)},
  page(p,H,S){const z=zone(H),tall=H>1400,A=[],c=HOT[S.kind]||HOT.trip,mid=W/2;
    const paint=(text,y,maxH,size,fill,tilt=-4,deep=1)=>{const t=fit(text,'paint',W-150,maxH,size,60,.98);return piece(mid,y+t.h/2,W,t.h+120,tilt,(g,w)=>{g.lineJoin='round';const d=Math.max(8,t.s*.1*deep);for(let k=Math.round(d);k>=0;k-=2){put(g,t,w/2+k,50+k,k>d-3?'#17150e':c[0],'center',(s,x,y)=>{g.strokeStyle=k?c[0]:'#17150e';g.lineWidth=t.s*.11;g.strokeText(s,x,y)})}put(g,t,w/2,50,fill,'center',(s,x,y)=>{g.strokeStyle='#fff';g.lineWidth=t.s*.05;g.strokeText(s,x,y)})},{enter:'stamp',textH:t.h})};
    const full=q=>piece(mid,H/2,W,H,0,g=>{cover(g,q,0,0,W,H,tall?.42:.45);g.globalCompositeOperation='soft-light';const l=g.createLinearGradient(0,0,W,H);l.addColorStop(0,c[2]);l.addColorStop(1,c[0]);g.globalAlpha=.55;g.fillStyle=l;g.fillRect(0,0,W,H);g.globalAlpha=1;g.globalCompositeOperation='source-over';const b=g.createLinearGradient(0,H*.55,0,H);b.addColorStop(0,'rgba(0,0,0,0)');b.addColorStop(1,'rgba(0,0,0,.72)');g.fillStyle=b;g.fillRect(0,H*.55,W,H*.45);grain(g,0,0,W,H,.28)},{enter:'none',zoom:true});
    if(p.type==='cover'){
      const cast=S.names.length?S.starring+' '+S.names.slice(0,5).join(', '):'',cr=fit([cast,S.credit].filter(Boolean).join('\n'),'bold',W-160,150,44,24,1.3),tt=paint(S.title,0,tall?400:330,250,c[2]),ty=z.b-cr.h-tt.textH-40-(S.hook?84:0);
      const ph=ty-z.t+(S.cut?70:0);
      if(S.cut)A.push(cutout(S.cut,mid,ty+90,W+20,ph+(tall?40:60),0));else A.push(piece(mid,z.t+ph/2-10,W-150,ph-30,2,(g,w,h)=>{g.fillStyle='#fff';shadow(g,30,14,.5);g.fillRect(14,14,w-28,h-28);noShadow(g);cover(g,S.star,30,30,w-60,h-60);grain(g,30,30,w-60,h-60,.3)},{enter:'pop'}));
      if(S.hook){const h=fit(S.hook,'bold',W-230,64,44,22,1.1);A.push(piece(mid,z.b-cr.h-58,h.w+70,h.h+30,-2,(g,w)=>{g.fillStyle='#17150e';g.fillRect(0,0,w,h.h+30);put(g,h,w/2,15,'#fff','center')},{enter:'drop'}))}
      A.push(paint(S.title,ty,tall?400:330,250,c[2]));if(cr.l.length)A.push(piece(mid,z.b-cr.h/2+16,W,cr.h+30,0,(g,w,h)=>{g.fillStyle=c[0];g.fillRect(0,0,w,h);put(g,cr,w/2,15,'#fff','center')},{enter:'fade'}));
    }else if(p.type==='part'){const P=p.photos.length?p.photos:[S.star];A.push(full(P[0]));
      P.slice(1,3).forEach((q,i)=>A.push(piece(W-250,z.t+190+i*330,400,310,i?-4:5,(g,w,h)=>{g.fillStyle='#fff';shadow(g,18,8,.5);g.fillRect(12,12,w-24,h-24);noShadow(g);cover(g,q,24,24,w-48,h-48)})));
      const t=fit(p.line||p.text,'bold',W-150,tall?300:260,62,36,1.28);let b=z.b+(tall?0:20);if(t.l.length)A.push(piece(mid,b-t.h/2,W,t.h+30,0,(g,w)=>{g.lineJoin='round';put(g,t,w/2,15,'#ffe45c','center',(s,x,y)=>{g.strokeStyle='#000';g.lineWidth=t.s*.2;g.strokeText(s,x,y)})},{enter:'cut'}));
      const s=fit([S.scene+' '+p.no,p.mark&&p.mark.replace('|',', ')].filter(Boolean).join(': '),'sign',W-380,60,52,26,1);A.push(piece(56+s.w/2+20,z.t+20,s.w+44,s.h+24,0,(g,w,h)=>{g.fillStyle=c[2];g.fillRect(0,0,w,h);put(g,s,22,12,'#17150e')},{enter:'drop'}));
    }else if(p.type==='awards'){const t=paint(p.heading,z.t,230,170,'#fff',-3);A.push(t);const y=z.t+t.textH+60,e=Math.min(290,(z.b-y)/S.awards.length);S.awards.forEach((a,i)=>A.push(piece(mid,y+e*(i+.5),W-110,e-24,i%2?1:-1,(g,w,h)=>{g.fillStyle='#17150e';g.fillRect(0,0,w,h);g.strokeStyle=c[2];g.lineWidth=6;g.strokeRect(12,12,w-24,h-24);const k=fit(a.title,'bold',w-90,(h-50)*.44,44,24,1.15),b=fit(a.who,'paint',w-90,(h-50)*.54,100,40,1.05),o=(h-k.h-b.h)/2;put(g,k,w/2,o,'#fff','center');put(g,b,w/2,o+k.h,c[2],'center')},{enter:'drop'})))}
    else{const t=paint(p.heading,z.t+(tall?170:60),440,260,c[2]);A.push(t);const k=fit(S.tag,'bold',W-240,230,62,34,1.25);A.push(piece(mid,z.t+(tall?170:60)+t.textH+200,W-120,k.h+70,2,(g,w)=>{g.fillStyle='#17150e';g.fillRect(0,0,w,k.h+70);put(g,k,w/2,35,'#fff','center')},{enter:'drop'}));const u=fit(S.url,'bold',W-120,130,50,30,1.2);if(S.url)A.push(piece(mid,z.b-70,W,u.h+50,0,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);put(g,u,w/2,25,'#17150e','center')}))}
    return A}
};

/* ============ 5. Station board ============ */
const Y='#ffd21e',K='#17150e',B='#1d4e9e',SKY='#d9e9f5';
const station={name:'Station',fonts:['sign','body','bold'],
  bg(g,i,H,S,p){g.fillStyle=p.type==='awards'?Y:p.type==='part'?'#fff':SKY;g.fillRect(0,0,W,H)},
  page(p,H,S){const z=zone(H),tall=H>1400,A=[],mid=W/2;
    const route=(a,b,at)=>{if(tall)return;A.push(piece((a+b)/2,H-62,b-a+2,60,0,(g,w)=>{g.fillStyle='#fff';g.fillRect(0,17,w,26);g.fillStyle=B;g.fillRect(0,22,w,16);g.beginPath();g.arc(at-a,30,27,0,7);g.fill();g.beginPath();g.arc(at-a,30,15,0,7);g.fillStyle='#fff';g.fill()},{enter:'none'}))};
    const board=(title,sub,bottom)=>{const t=fit(title,'sign',820,330,190,64,.92),s=sub?fit(sub,'bold',820,110,42,28,1.25):{h:0,l:[]},h=t.h+s.h+(sub?20:0)+84,y=bottom-h;return {y,h,add(){A.push(piece(mid,(bottom+H)/2,W-400,H-bottom+20,0,(g,w,hh)=>{g.fillStyle=K;g.fillRect(30,0,30,hh);g.fillRect(w-60,0,30,hh)},{enter:'none'}));A.push(piece(mid,y+h/2,W-140,h,0,(g,w)=>{round(g,0,0,w,h,16);g.fillStyle=K;g.fill();round(g,12,12,w-24,h-24,8);g.fillStyle=Y;g.fill();const q=put(g,t,w/2,44,K,'center');if(sub)put(g,s,w/2,q+14,K,'center')},{enter:'drop'}))}}};
    const pic=(q,x,y,w,h,aim)=>A.push(piece(x+w/2,y+h/2,w,h,0,g=>cover(g,q,0,0,w,h,aim),{enter:'none',zoom:true}));
    if(p.type==='cover'){const low=tall?z.b-60:H-150,b=board(S.title,S.hook||S.names.join(', '),low),ph=b.y+b.h*.6;pic(S.star,0,0,W,ph,b.y/2/ph);b.add();route(mid,W,mid)}
    else if(p.type==='part'){const end=tall?z.b:H-(p.mark?164:150),len=p.text.length+p.heading.length*2,ph=len?end-(len<130?330:len<240?410:520):end,P=p.photos,gp=8;
      if(P.length===1)pic(P[0],0,0,W,ph);else if(P.length===2){const w=(W-gp)/2;pic(P[0],0,0,w,ph);pic(P[1],w+gp,0,w,ph)}else if(P.length){const w=Math.round(W*.6),r=W-w-gp,h=(ph-gp)/2;pic(P[0],0,0,w,ph);pic(P[1],w+gp,0,r,h);pic(P[2],w+gp,h+gp,r,h)}
      const t=p.heading?fit(p.heading,'sign',940,170,tall?120:92,56,.95):{h:0},k=p.text?fit(p.text,'body',940,end-ph-t.h-44,tall?64:48,28,1.32):{h:0};let y=ph+Math.max(22,(end-ph-t.h-k.h-10)/2);if(p.heading){A.push(piece(mid,y+t.h/2,W,t.h+20,0,g=>put(g,t,70,10,K),{enter:'drop'}));y+=t.h+10}if(p.text)A.push(piece(mid,y+k.h/2,W,k.h+20,0,g=>put(g,k,70,10,K),{enter:'fade'}));
      route(0,W,97);if(p.mark){const s=fit(p.mark.replace('|',', '),'bold',900,44,34,24,1.2);A.push(piece(mid,tall?z.b+40:H-118,W,60,0,g=>put(g,s,70,8,B),{enter:'fade'}))}}
    else if(p.type==='awards'){const t=fit(p.heading,'sign',940,170,150,80,1);A.push(piece(mid,z.t+t.h/2,W,t.h+20,0,g=>put(g,t,70,10,K),{enter:'drop'}));const y=z.t+t.h+20,e=Math.min(300,((tall?z.b:H-140)-y)/S.awards.length);S.awards.forEach((a,i)=>A.push(piece(mid,y+e*(i+.5),940,e,0,(g,w)=>{g.fillStyle=K;g.fillRect(0,0,w,6);const n=fit(a.who,'bold',940,76,58,30,1.2),k=fit(a.title,'sign',940,e-n.h-40,90,40,.98);put(g,n,0,put(g,k,0,20,K)+2,B)},{enter:'fade'})));route(0,W,97)}
    else{const t=fit(S.tag,'sign',900,400,118,60,.95);A.push(piece(mid,z.t+40+t.h/2,W,t.h+20,0,(g,w)=>put(g,t,w/2,10,K,'center'),{enter:'fade'}));board(p.heading,S.url,tall?z.b-60:H-190).add();route(0,mid,mid)}
    return A}
};

/* ---------- the quieter looks share these ---------- */
const label=(A,t,x,y,w,color,align='left',enter='fade')=>A.push(piece(x+w/2,y+t.h/2,w+40,t.h+40,0,(g,ww)=>put(g,t,align==='center'?ww/2:align==='right'?ww-20:20,20,color,align),{enter}));
const shot=(A,q,x,y,w,h,o={})=>A.push(piece(x+w/2,y+h/2,w,h,0,g=>{g.beginPath();g.rect(0,0,w,h);g.clip();cover(g,q,0,0,w,h,o.aim)},{enter:o.enter||'fade',zoom:true}));
const bar=(A,x,y,w,h,c)=>A.push(piece(x+w/2,y+h/2,w,h,0,g=>{g.fillStyle=c;g.fillRect(0,0,w,h)},{enter:'fade'}));
/* photos side by side, sized by their shape */
function tiles(A,P,x,y,w,h,gap=14,put1=shot){
  if(P.length===1)return put1(A,P[0],x,y,w,h);
  if(P.length===2){if(P.every(p=>p.w>p.h)){const k=(h-gap)/2;put1(A,P[0],x,y,w,k);put1(A,P[1],x,y+k+gap,w,k)}else{const k=(w-gap)/2;put1(A,P[0],x,y,k,h);put1(A,P[1],x+k+gap,y,k,h)}return}
  const a=Math.round((w-gap)*.6),k=(h-gap)/2;put1(A,P[0],x,y,a,h);put1(A,P[1],x+a+gap,y,w-gap-a,k);put1(A,P[2],x+a+gap,y+k+gap,w-gap-a,k);
}
/* awards and last page in a given type and colour */
function listPage(A,p,S,z,o){
  const m=o.m||100,w=W-2*m,t=fit(p.heading,o.head,w,210,o.size||150,64,1);label(A,t,m,z.t+20,w,o.ink,o.align);let y=z.t+20+t.h+50;const e=Math.min(250,(z.b-y)/S.awards.length);
  S.awards.forEach((a,i)=>{bar(A,m,y,w,o.rule||2,o.line);const k=fit(a.title,o.body,w,e*.36,42,26,1.2),b=fit(a.who,o.name||o.head,w,e*.44,84,40,1);label(A,b,m,y+18,w,o.accent,o.align);label(A,k,m,y+22+b.h,w,o.ink,o.align);y+=e});
}
function lastPage(A,p,S,z,o,mid=(z.t+z.b)/2){
  const w=W-200,t=fit(p.heading,o.head,w,460,o.size||190,80,.98),k=S.tag?fit(S.tag,o.body,w,120,50,30,1.25):{h:0},u=S.url?fit(S.url,o.body,w,70,40,26,1.2):{h:0},gap=36,all=t.h+(k.h?gap+k.h:0)+(u.h?gap+u.h:0);let y=mid-all/2;
  label(A,t,100,y,w,o.ink,'center');y+=t.h+gap;if(k.h){label(A,k,100,y,w,o.accent,'center');y+=k.h+gap}if(u.h)label(A,u,100,y,w,o.ink,'center');
}
const spot=(p,sep=', ')=>p.mark?p.mark.replace('|',sep):'';

/* ============ 6. Magazine: the title sits behind the person's head ============ */
const MAG={trip:'#c8401f',festival:'#a8123e',event:'#3a2bb0',birthday:'#0d5fa8',anniversary:'#8e1230'};
const magazine={name:'Magazine',fonts:['bod','ser','ital','sans'],
  bg(g,i,H){g.fillStyle='#fff';g.fillRect(0,0,W,H)},
  page(p,H,S){const z=zone(H),tall=H>1400,A=[],c=MAG[S.kind]||MAG.trip,o={head:'bod',body:'sans',ink:'#141414',accent:c,line:'#141414',size:130};
    if(p.type==='cover'){const body=S.star.body;
      A.push(piece(W/2,H/2,W,H,0,g=>{cover(g,S.star,0,0,W,H,.56);let l=g.createLinearGradient(0,0,0,H*.36);l.addColorStop(0,'rgba(0,0,0,.42)');l.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=l;g.fillRect(0,0,W,H*.36);l=g.createLinearGradient(0,H*.55,0,H);l.addColorStop(0,'rgba(0,0,0,0)');l.addColorStop(1,'rgba(0,0,0,.62)');g.fillStyle=l;g.fillRect(0,H*.55,W,H*.45)},{enter:'none'}));
      const t=fit(S.title,'bod',W-90,tall?430:360,330,84,.9);const ty=tall?z.t-20:34,head=faceTop(S.star,W,H,.56),clash=S.star.faces&&S.star.faces.length&&head<ty+t.h*.62;if(!clash)label(A,t,45,ty,W-90,'#fff','center','drop');
      if(body&&!clash)A.push(piece(W/2,H/2,W,H,0,g=>cover(g,S.star,0,0,W,H,.56,1,body),{enter:'none'}));
      const h=S.hook?fit(S.hook,'ital',W-240,210,76,40,1.05):{h:0},d=fit([S.date,S.place].filter(Boolean).join(', ')||S.kindName,'sans',W-160,50,34,24,1.2),b=z.b-(tall?20:0);
      label(A,d,80,b-d.h,W-160,'#fff','center');if(h.h)label(A,h,120,b-d.h-24-h.h,W-240,'#fff','center');
      /* a face where the title would go: the title moves down instead */
      if(clash){const q=fit(S.title,'bod',W-90,250,210,70,.92);label(A,q,45,b-d.h-24-h.h-q.h-24,W-90,'#fff','center','drop')}
    }else if(p.type==='part'){const P=p.photos.length?p.photos:[S.star],n=p.i%3,land=P.length===1&&P[0].w>P[0].h;
      const t=p.heading?fit(p.heading,'bod',n===1?620:W-160,n===1?330:200,n===1?120:128,56,.95):{h:0},k=p.text?fit(p.text,'sans',n===1?430:W-260,n===1?520:230,tall?50:40,26,1.4):{h:0},f=fit(spot(p)||S.title,'ital',600,50,36,24,1.2);
      if(n===1&&P.length===1&&!land){const x=W-620;shot(A,P[0],x,0,620,z.b-(tall?120:150));if(p.heading)label(A,t,60,z.t+60,620,c);if(p.text)label(A,k,60,z.t+110+t.h,430,'#141414')}
      else{const below=(t.h?t.h+24:0)+(k.h?k.h+30:0)+110,hh=(tall?z.b:H-20)-below-40;tiles(A,P,n===2?80:0,n===2?z.t:0,n===2?W-160:W,n===2?hh-z.t:hh,12);let y=hh+40;if(t.h){label(A,t,80,y,W-160,c);y+=t.h+24}if(k.h)label(A,k,80,y,W-260,'#141414')}
      const fy=(tall?z.b-20:H-84);bar(A,80,fy-12,W-160,2,'#141414');label(A,f,80,fy,600,'#141414');label(A,fit(String(p.i+1),'bod',200,50,38,24,1.2),W-280,fy,200,'#141414','right')
    }else if(p.type==='awards')listPage(A,p,S,z,o);else{lastPage(A,p,S,z,{...o,size:200});bar(A,W/2-60,z.t+60,120,8,c)}
    return A}
};

/* ============ 7. Gallery: framed prints on a lit wall, with a small wall label ============ */
const WALL={trip:['#2f4a43','#203630'],festival:['#7a2430','#561722'],event:['#3b3f57','#282b3f'],birthday:['#b9573a','#94412a'],anniversary:['#54303c','#3a1f29']};
const gallery={name:'Gallery',fonts:['ser','ital','sans'],
  bg(g,i,H,S){const c=WALL[S.kind]||WALL.trip;g.fillStyle=c[0];g.fillRect(0,0,W,H);const l=g.createRadialGradient(W/2,H*.1,60,W/2,H*.34,H*.72);l.addColorStop(0,'rgba(255,240,210,.34)');l.addColorStop(.6,'rgba(255,240,210,.06)');l.addColorStop(1,'rgba(0,0,0,.3)');g.fillStyle=l;g.fillRect(0,0,W,H);grain(g,0,0,W,H,.14);
    const f=H-(H>1400?170:76);g.fillStyle='#e9e3d8';g.fillRect(0,f-26,W,26);g.fillStyle='#8a6a4c';g.fillRect(0,f,W,H-f);const s=g.createLinearGradient(0,f,0,H);s.addColorStop(0,'rgba(0,0,0,.35)');s.addColorStop(1,'rgba(0,0,0,.05)');g.fillStyle=s;g.fillRect(0,f,W,H-f)},
  page(p,H,S){const z=zone(H),tall=H>1400,A=[],cream='#f6efe2',floor=H-(tall?196:102),o={head:'ser',name:'ital',body:'sans',ink:cream,accent:'#f0c987',line:'rgba(246,239,226,.35)'};
    const framed=(A,q,x,y,w,h)=>{const r=q.w/q.h;let iw=w,ih=h;const want=Math.max(.72,Math.min(1.4,r));if(w/h>want)iw=h*want;else ih=w/want;const b=Math.max(12,iw*.024),mat=iw*.085,cx=x+w/2,cy=y+h/2;
      A.push(piece(cx,cy,iw+80,ih+100,0,g=>{g.translate(40,40);shadow(g,34,22,.5);g.fillStyle='#1b1512';g.fillRect(0,0,iw,ih);noShadow(g);const l=g.createLinearGradient(0,0,iw,ih);l.addColorStop(0,'#5a4130');l.addColorStop(.5,'#2a1d15');l.addColorStop(1,'#6b4e39');g.fillStyle=l;g.fillRect(0,0,iw,ih);g.fillStyle='#faf7f0';g.fillRect(b,b,iw-2*b,ih-2*b);const a=b+mat;g.fillStyle='rgba(0,0,0,.22)';g.fillRect(a-4,a-4,iw-2*a+8,ih-2*a+8);cover(g,q,a,a,iw-2*a,ih-2*a)},{enter:'fade'}))};
    const card=(h,t,y)=>{const w=640,a=h?fit(h,'ital',w-80,90,60,34,1.05):{h:0},b=t?fit(t,'sans',w-80,230,34,23,1.36):{h:0},d=spot(p)?fit(spot(p),'sans',w-80,40,26,20,1.2):{h:0},hh=a.h+b.h+d.h+56+(a.h&&b.h?10:0)+(d.h?10:0);return {hh,add(){A.push(piece(W/2,y()+hh/2,w+40,hh+40,0,g=>{g.translate(20,14);shadow(g,12,6,.35);g.fillStyle='#fbf9f4';g.fillRect(0,0,w,hh);noShadow(g);let q=28;if(a.h)q=put(g,a,40,q,'#1d1a17')+10;if(b.h)q=put(g,b,40,q,'#3b3630')+10;if(d.h)put(g,d,40,q,'#8b8072')},{enter:'fade'}))}}};
    if(p.type==='cover'){const t=fit(S.title,'ser',W-160,tall?330:250,200,80,.92),h=S.hook?fit(S.hook,'ital',W-260,110,50,32,1.12):{h:0};let y=z.t+(tall?20:0);label(A,t,80,y,W-160,cream,'center');y+=t.h+14;if(h.h){label(A,h,130,y,W-260,'#f0c987','center');y+=h.h+10}framed(A,S.star,70,y+20,W-140,floor-y-70)}
    else if(p.type==='part'){const P=p.photos.length?p.photos:[S.star];let y0=0;const k=card(p.heading,p.text,()=>y0),has=p.heading||p.text;y0=floor-k.hh-30;const top=z.t-(tall?0:20),h=(has?y0-34:floor-40)-top;
      if(P.length===1)framed(A,P[0],70,top,W-140,h);else if(P.length===2){framed(A,P[0],40,top,500,h*.94);framed(A,P[1],550,top+h*.06,490,h*.94)}else{framed(A,P[0],30,top,560,h);framed(A,P[1],610,top,440,h*.48);framed(A,P[2],610,top+h*.52,440,h*.48)}if(has)k.add()}
    else if(p.type==='awards')listPage(A,p,S,{t:z.t,b:floor-20},{...o,align:'center'});else lastPage(A,p,S,z,o,(z.t+floor)/2);
    return A}
};

/* ============ 8. Jharokha: photos seen through a carved arch ============ */
const JH={trip:['#0e4547','#d9b36a'],festival:['#7b1230','#e6b75c'],event:['#27235c','#d8b571'],birthday:['#8a3417','#f0c67a'],anniversary:['#4f0d22','#dfae6c']};
function arch(g,x,y,w,h){const r=w/2,k=h>w*1.05?r*1.02:h*.5,sy=y+k;g.beginPath();g.moveTo(x,y+h);g.lineTo(x,sy);
  /* five lobes rising to a point */
  const pts=[[0,0],[.1,-.42],[.28,-.72],[.5,-1]];for(let i=1;i<4;i++){const a=pts[i-1],b=pts[i];g.quadraticCurveTo(x+w*(a[0]-(i===1?0:.005)),sy+k*(b[1]-.02*i),x+w*b[0],sy+k*b[1])}
  for(let i=3;i>0;i--){const a=pts[i],b=pts[i-1];g.quadraticCurveTo(x+w*(1-b[0]+(i===1?0:.005)),sy+k*(a[1]-.02*i),x+w*(1-b[0]),sy+k*b[1])}g.lineTo(x+w,y+h);g.closePath()}
const jharokha={name:'Jharokha',fonts:['ser','ital','sans'],
  bg(g,i,H,S){const c=JH[S.kind]||JH.trip;g.fillStyle=c[0];g.fillRect(0,0,W,H);g.save();g.globalAlpha=.13;g.strokeStyle=c[1];g.lineWidth=2;const s=90;for(let y=0;y<=H+s;y+=s)for(let x=0;x<=W+s;x+=s){g.beginPath();for(let k=0;k<8;k++){const a=k*Math.PI/4;g.moveTo(x,y);g.quadraticCurveTo(x+Math.cos(a-.35)*26,y+Math.sin(a-.35)*26,x+Math.cos(a)*42,y+Math.sin(a)*42);g.quadraticCurveTo(x+Math.cos(a+.35)*26,y+Math.sin(a+.35)*26,x,y)}g.stroke()}g.restore();const l=g.createRadialGradient(W/2,H*.45,200,W/2,H*.5,H*.75);l.addColorStop(0,'rgba(0,0,0,0)');l.addColorStop(1,'rgba(0,0,0,.4)');g.fillStyle=l;g.fillRect(0,0,W,H);grain(g,0,0,W,H,.16)},
  page(p,H,S){const z=zone(H),tall=H>1400,A=[],c=JH[S.kind]||JH.trip,cream='#fbf1dd',o={head:'ser',name:'ital',body:'sans',ink:cream,accent:c[1],line:c[1],align:'center'};
    const window_=(A,q,x,y,w,h)=>A.push(piece(x+w/2,y+h/2,w+60,h+60,0,g=>{g.translate(30,30);g.save();shadow(g,36,18,.5);arch(g,0,0,w,h);g.fillStyle=c[1];g.fill();g.restore();const a=Math.max(7,w*.014);g.save();arch(g,a,a*1.3,w-2*a,h-a*2.3);g.fillStyle=c[0];g.fill();g.restore();g.save();arch(g,a*2.6,a*3.4,w-5.2*a,h-a*6);g.clip();cover(g,q,0,0,w,h,.46);g.restore();g.lineWidth=2;g.strokeStyle=c[1];arch(g,a*2.6,a*3.4,w-5.2*a,h-a*6);g.stroke()},{enter:'fade'}));
    const gem=(y)=>A.push(piece(W/2,y,300,30,0,g=>{g.fillStyle=c[1];g.fillRect(0,14,120,2);g.fillRect(180,14,120,2);g.translate(150,15);g.rotate(Math.PI/4);g.fillRect(-8,-8,16,16)},{enter:'fade'}));
    if(p.type==='cover'){const t=fit(S.title,'ser',W-160,tall?300:230,190,80,.92),h=S.hook?fit(S.hook,'ital',W-240,104,48,30,1.12):{h:0},b=z.b-(tall?0:-10),y=b-t.h-(h.h?h.h+14:0)-50,top=z.t-(tall?10:20),ah=y-top-20;window_(A,S.star,W/2-Math.min(820,ah*.86)/2,top,Math.min(820,ah*.86),ah);gem(y+12);label(A,t,80,y+40,W-160,cream,'center');if(h.h)label(A,h,120,y+54+t.h,W-240,c[1],'center')}
    else if(p.type==='part'){const P=p.photos.length?p.photos:[S.star],t=p.heading?fit(p.heading,'ital',W-180,120,92,46,1):{h:0},k=p.text?fit(p.text,'sans',W-220,240,tall?46:38,26,1.38):{h:0},d=spot(p)?fit(spot(p),'sans',W-200,40,30,22,1.2):{h:0},tot=t.h+k.h+d.h+(k.h?16:0)+(d.h?14:0),y=z.b+(tall?0:20)-tot,top=z.t-(tall?0:24),ah=y-top-34;
      if(P.length===1){const w=Math.min(W-150,P[0].w>P[0].h?ah*1.1:ah*.84);window_(A,P[0],W/2-w/2,top,w,ah)}else if(P.length===2){window_(A,P[0],50,top,475,ah);window_(A,P[1],555,top,475,ah)}else{window_(A,P[0],340,top,400,ah);window_(A,P[1],36,top+ah*.16,284,ah*.84);window_(A,P[2],760,top+ah*.16,284,ah*.84)}
      let q=y;if(d.h){label(A,d,100,q,W-200,c[1],'center');q+=d.h+14}if(t.h){label(A,t,90,q,W-180,cream,'center');q+=t.h+16}if(k.h)label(A,k,110,q,W-220,cream,'center')}
    else if(p.type==='awards')listPage(A,p,S,z,o);else{gem(z.t+60);lastPage(A,p,S,z,o);gem(z.b-60)}
    return A}
};

/* ============ 9. Stamps ============ */
const ST={trip:['#cfdcd6','#1f4b43','#c0442b'],festival:['#f0d3c4','#7b1230','#b5351f'],event:['#d5d3e8','#2a2560','#b03a6c'],birthday:['#cfe1ee','#17446b','#d1492e'],anniversary:['#eccfd2','#5c1026','#a6283c']};
const stamps={name:'Stamps',fonts:['ser','ital','sans','sign'],
  bg(g,i,H,S){const c=ST[S.kind]||ST.trip;g.fillStyle=c[0];g.fillRect(0,0,W,H);grain(g,0,0,W,H,.3)},
  page(p,H,S){const z=zone(H),tall=H>1400,A=[],c=ST[S.kind]||ST.trip,o={head:'ser',name:'ital',body:'sans',ink:c[1],accent:c[2],line:c[1]},yr=String((S.date.match(/\d{4}/)||['5'])[0]).slice(-2);
    const stamp=(q,x,y,w,h,r,cap)=>A.push(piece(x+w/2,y+h/2,w+70,h+70,r,g=>{g.translate(35,30);const n=Math.max(8,Math.round(w/44)),s=w/n,nv=Math.round(h/s),sv=h/nv,rad=s*.27;shadow(g,22,12,.35);g.fillStyle='#fdfbf5';g.beginPath();g.moveTo(0,0);for(let i=0;i<n;i++){g.lineTo(i*s+s/2-rad,0);g.arc(i*s+s/2,0,rad,Math.PI,0,true)}g.lineTo(w,0);for(let i=0;i<nv;i++){g.lineTo(w,i*sv+sv/2-rad);g.arc(w,i*sv+sv/2,rad,-Math.PI/2,Math.PI/2,true)}g.lineTo(w,h);for(let i=n-1;i>=0;i--){g.lineTo(i*s+s/2+rad,h);g.arc(i*s+s/2,h,rad,0,Math.PI,true)}g.lineTo(0,h);for(let i=nv-1;i>=0;i--){g.lineTo(0,i*sv+sv/2+rad);g.arc(0,i*sv+sv/2,rad,Math.PI/2,-Math.PI/2,true)}g.closePath();g.fill();noShadow(g);
      const m=s*.82,foot=cap?Math.min(120,h*.13):0;g.save();g.beginPath();g.rect(m,m,w-2*m,h-2*m-foot);g.clip();cover(g,q,m,m,w-2*m,h-2*m-foot);g.restore();g.strokeStyle=c[1];g.lineWidth=2;g.strokeRect(m,m,w-2*m,h-2*m-foot);if(cap){const t=fit(cap,'ser',w-2*m-110,foot-14,70,24,.95);put(g,t,m,h-m-foot+10+(foot-10-t.h)/2,c[1]);const d=fit(yr,'sign',100,foot-10,70,30,1);put(g,d,w-m,h-m-foot+10+(foot-10-d.h)/2,c[2],'right')}},{enter:'drop'}));
    const cancel=(text,x,y,r)=>{const [a,b]=text.split('|');A.push(piece(x,y,620,240,r,g=>{g.globalAlpha=.78;g.strokeStyle=g.fillStyle='#22262b';g.lineWidth=5;g.beginPath();g.arc(120,120,104,0,7);g.stroke();g.lineWidth=2.5;g.beginPath();g.arc(120,120,78,0,7);g.stroke();const t=fit(a,'sign',136,b?64:90,46,18,.95);put(g,t,120,120-(b?t.h/2+16:t.h/2),'#22262b','center');if(b){g.font=F.sign(34);g.textAlign='center';g.fillText(b,120,156)}g.lineWidth=5;for(let i=0;i<5;i++){g.beginPath();for(let q=0;q<=340;q+=10)g.lineTo(236+q,56+i*32+Math.sin(q/34)*9);g.stroke()}},{enter:'stamp'}))};
    if(p.type==='cover'){const h=S.hook?fit(S.hook,'ital',W-200,120,54,34,1.12):{h:0},b=z.b-(h.h?h.h+30:0),top=z.t-(tall?0:10);stamp(S.star,110,top,W-220,b-top-20,-1.5,S.title);if(S.mark)cancel(S.mark,W-270,top+150,-12);if(h.h)label(A,h,100,b+20,W-200,c[1],'center')}
    else if(p.type==='part'){const P=p.photos.length?p.photos:[S.star],t=p.heading?fit(p.heading,'ser',W-180,120,104,50,.96):{h:0},k=p.text?fit(p.text,'sans',W-240,240,tall?46:40,27,1.36):{h:0},tot=t.h+k.h+(t.h&&k.h?14:0),y=z.b+(tall?0:16)-tot,top=z.t-(tall?0:14),h=y-top-40,f=p.i%2;
      if(P.length===1){const land=P[0].w>P[0].h,w=Math.min(W-150,land?h*1.28:h*.8),hh=land?Math.min(h,w*.84):h;stamp(P[0],W/2-w/2,top+(h-hh)/2,w,hh,f?1.6:-1.6)}else if(P.length===2){stamp(P[0],70,top,500,h*.8,-3);stamp(P[1],510,top+h*.2,500,h*.8,2.5)}else{stamp(P[0],50,top,540,h*.78,-2.5);stamp(P[1],610,top+h*.02,420,h*.46,3);stamp(P[2],540,top+h*.48,480,h*.52,-1)}
      if(p.mark)cancel(p.mark,f?300:W-290,top+(f?h-110:120),f?9:-11);if(t.h)label(A,t,90,y,W-180,c[2]);if(k.h)label(A,k,90,y+t.h+(t.h?14:0),W-240,c[1])}
    else if(p.type==='awards')listPage(A,p,S,z,o);else{lastPage(A,p,S,z,o);if(S.mark)cancel(S.mark,W-300,z.t+150,-10)}
    return A}
};

/* ============ 10. Cinema: widescreen stills on black ============ */
const cinema={name:'Cinema',fonts:['ser','ital','sans'],
  bg(g,i,H){g.fillStyle='#000';g.fillRect(0,0,W,H)},
  page(p,H,S){const z=zone(H),tall=H>1400,A=[],gold='#e8c58a',o={head:'ser',name:'ital',body:'sans',ink:'#f4f1ea',accent:gold,line:'rgba(244,241,234,.25)',align:'center'};
    const grade=(A,q,x,y,w,h)=>A.push(piece(x+w/2,y+h/2,w,h,0,g=>{g.beginPath();g.rect(0,0,w,h);g.clip();cover(g,q,0,0,w,h);g.globalCompositeOperation='soft-light';const l=g.createLinearGradient(0,0,0,h);l.addColorStop(0,'rgba(255,170,90,.5)');l.addColorStop(1,'rgba(0,70,90,.6)');g.fillStyle=l;g.fillRect(0,0,w,h);g.globalCompositeOperation='source-over';grain(g,0,0,w,h,.2)},{enter:'fade',zoom:true}));
    if(p.type==='cover'){const t=fit(S.title,'ser',W-140,300,200,84,.92),h=S.hook?fit(S.hook,'ital',W-240,120,50,32,1.15):{h:0},ph=tall?820:690,tot=ph+50+t.h+(h.h?20+h.h:0);let y=(z.t+z.b-tot)/2;grade(A,S.star,0,y,W,ph);y+=ph+50;label(A,t,70,y,W-140,'#f4f1ea','center');if(h.h)label(A,h,120,y+t.h+20,W-240,gold,'center')}
    else if(p.type==='part'){const P=p.photos.length?p.photos:[S.star],k=p.text?fit(p.text,'ital',W-200,tall?320:250,tall?62:54,32,1.2):{h:0},d=[p.heading,spot(p)].filter(Boolean).join(', '),t=d?fit(d,'sans',W-240,44,30,22,1.2):{h:0},port=P.length===1&&P[0].h>P[0].w,room=z.b-z.t-k.h-t.h-90,ph=Math.min(room,P.length===1?(port?1180:720):P.length*500),tot=t.h+(t.h?30:0)+ph+(k.h?44+k.h:0);let y=(z.t+z.b-tot)/2;
      if(t.h){label(A,t,120,y,W-240,gold,'center');y+=t.h+30}if(P.length===1){const w=port?Math.min(W,ph*.8):W;grade(A,P[0],(W-w)/2,y,w,ph)}else{const hh=(ph-12*(P.length-1))/P.length;P.forEach((q,i)=>grade(A,q,0,y+i*(hh+12),W,hh))}if(k.h)label(A,k,100,y+ph+44,W-200,'#f4f1ea','center')}
    else if(p.type==='awards')listPage(A,p,S,z,o);else lastPage(A,p,S,z,o);
    return A}
};

/* ============ 11. Big type: colour, one huge word, and the person in front of it ============ */
const BT={trip:['#ff5a2c','#ffe9d6','#2b0f06'],festival:['#e6006f','#ffd9ec','#3a001c'],event:['#3b2cff','#dfe0ff','#0b0738'],birthday:['#00a37a','#d6fff0','#00281d'],anniversary:['#c3122f','#ffdfe0','#2c0009']};
const bigtype={name:'Big type',fonts:['sign','sans','sansb'],
  bg(g,i,H,S,p){const c=BT[S.kind]||BT.trip;g.fillStyle=p.type==='part'&&p.i%2?c[1]:c[0];g.fillRect(0,0,W,H)},
  page(p,H,S){const z=zone(H),tall=H>1400,A=[],c=BT[S.kind]||BT.trip,alt=p.type==='part'&&p.i%2,ink=alt?c[0]:c[1],small=alt?c[2]:'#fff';
    /* each line of the word stretches to the full width */
    const huge=(text,y,maxH,color,w=W-70)=>{const ws=deva(text)?[text]:text.split(/\s+/),rows=[];for(const q of ws){const l=rows[rows.length-1];if(l&&(l+' '+q).length<=Math.max(7,text.length/3.2))rows[rows.length-1]+=' '+q;else rows.push(q)}const lead=deva(text)?1.25:.8,f=rows.map(r=>{pen.font=F.sign(100);return Math.min(520,100*w/pen.measureText(r).width)}),k=Math.min(1,maxH/(f.reduce((a,b)=>a+b,0)*lead));let yy=y;rows.forEach((r,i)=>{const s=f[i]*k,h=s*lead;A.push(piece(W/2,yy+h/2,W,s*1.35,0,(g,ww,hh)=>{g.font=F.sign(s);g.fillStyle=color;g.textAlign='center';g.textBaseline='alphabetic';pen.font=F.sign(s);const sx=deva(r)?1:Math.min(1.35,w/pen.measureText(r).width);g.translate(ww/2,hh/2+s*.33);g.scale(sx,1);g.fillText(r,0,0)},{enter:'stamp'}));yy+=h});return yy};
    if(p.type==='cover'){const h=S.hook?fit(S.hook,'sansb',W-140,130,48,30,1.18):{h:0},b=z.b-(h.h?h.h+20:0);
      if(S.cutClean){const top=z.t-(tall?20:30),end=huge(S.title,top,(b-top)*.62,c[1]),cut=S.cutClean,k=Math.min((W+60)/cut.width,(b-top)*.78/cut.height),w=cut.width*k,hh=cut.height*k;A.push(piece(W/2,(h.h?b-10:H)-hh/2,w,hh,0,g=>g.drawImage(cut,0,0,w,hh)))}
      else{const top=z.t-(tall?20:30),end=huge(S.title,top,(b-top)*.46,c[1]);shot(A,S.star,90,end+10,W-180,b-end-40,{enter:'pop'})}
      if(h.h){bar(A,0,b-10,W,H-b+10,c[0]);label(A,h,70,b+6,W-140,'#fff','left')}}
    else if(p.type==='part'){const P=p.photos.length?p.photos:[S.star],k=p.text?fit(p.text,'sans',W-160,250,tall?52:43,28,1.34):{h:0},d=spot(p)?fit(spot(p),'sansb',W-160,40,32,22,1.2):{h:0},b=z.b+(tall?0:20)-k.h-(d.h?d.h+12:0),top=z.t-(tall?20:36),end=p.heading?huge(p.heading,top,tall?430:340,ink):top+40;tiles(A,P,80,end+(p.heading?12:0),W-160,b-end-(p.heading?12:0)-30,16);let y=b;if(d.h){label(A,d,80,y,W-160,ink);y+=d.h+12}if(k.h)label(A,k,80,y,W-160,small)}
    else if(p.type==='awards')listPage(A,p,S,z,{head:'sign',body:'sans',ink:'#fff',accent:c[1],line:c[1],rule:5,m:80,size:210});
    else{const k=fit(S.tag||' ','sansb',W-140,120,56,32,1.2),u=S.url?fit(S.url,'sans',W-140,70,42,28,1.2):{h:0},b=z.b-k.h-u.h-30;huge(p.heading,z.t-20,(b-z.t)*.9,c[1]);label(A,k,70,b,W-140,'#fff');if(u.h)label(A,u,70,b+k.h+16,W-140,c[1])}
    return A}
};

/* ---------- drawing tools for the sketched looks ---------- */
const kept=new WeakMap();
/* a photo redrawn: 'pencil' is grey strokes on white, 'ink' is flat tones with dark lines. Kept, so it is worked out once */
function redraw(q,w,h,kind,zoom=1,at=null){
  const key=[kind,w|0,h|0,zoom,at?at.x.toFixed(2)+at.y.toFixed(2):''].join(),all=kept.get(q)||kept.set(q,{}).get(q);if(all[key]&&all.big===q.big)return all[key];if(all.big!==q.big){for(const k in all)delete all[k];all.big=q.big}
  const k=Math.min(1,(kind==='pencil'?760:820)/Math.max(w,h)),cw=Math.round(w*k),ch=Math.round(h*k),c=canvas(cw,ch),g=c.getContext('2d',{willReadFrequently:true}),hold=used;used=null;
  cover(g,at?{...q,live:null,faces:[],focus:[{x:at.x,y:at.y-.06,w:0,h:0}]}:{...q,live:null},0,0,cw,ch,.5,zoom);used=hold;
  const d=g.getImageData(0,0,cw,ch),a=d.data,n=cw*ch,L=new Float32Array(n),B=new Float32Array(n),T=new Float32Array(n);
  for(let i=0;i<n;i++)L[i]=.3*a[i*4]+.59*a[i*4+1]+.11*a[i*4+2];
  const R=kind==='pencil'?5:3,box=(src,dst)=>{for(let y=0;y<ch;y++){let sum=0;const o=y*cw;for(let x=-R;x<=R;x++)sum+=src[o+Math.min(cw-1,Math.max(0,x))];for(let x=0;x<cw;x++){T[o+x]=sum/(2*R+1);sum+=src[o+Math.min(cw-1,x+R+1)]-src[o+Math.max(0,x-R)]}}
    for(let x=0;x<cw;x++){let sum=0;for(let y=-R;y<=R;y++)sum+=T[Math.min(ch-1,Math.max(0,y))*cw+x];for(let y=0;y<ch;y++){dst[y*cw+x]=sum/(2*R+1);sum+=T[Math.min(ch-1,y+R+1)*cw+x]-T[Math.max(0,y-R)*cw+x]}}};
  box(L,B);box(B,B);const r=rnd(9);
  for(let i=0;i<n;i++){let e=Math.min(1,(L[i]+6)/(B[i]+6));const x=i%cw,y=(i/cw)|0;
    if(kind==='pencil'){let v=Math.pow(e,2.6);/* hatching falls into the shadows */const dark=1-B[i]/255;if(dark>.45&&((x+y)%7<2))v*=1-(dark-.45)*.75;if(dark>.68&&((x-y+9999)%7<2))v*=1-(dark-.68)*.8;v=Math.min(1,v+(r()-.5)*.07);const t=60+v*195;a[i*4]=t;a[i*4+1]=t+1;a[i*4+2]=t+4;a[i*4+3]=255}
    else{const v5=B[i]/255*6,f5=v5-Math.floor(v5),s5=(Math.floor(v5)+(f5<.3?0:f5>.7?1:(f5-.3)/.4))/6,m=Math.min(1.5,(Math.min(.97,s5*.94+.04)*255+(L[i]-B[i])*.8)/Math.max(14,L[i])),line=e<.86?Math.max(0,1-(.86-e)*5):1;for(let j=0;j<3;j++){const v=a[i*4+j];a[i*4+j]=Math.min(255,(v+(L[i]-v)*.28)*m*1.04+6)*line}}}
  g.putImageData(d,0,0);return all[key]=c;
}
/* dry brush strokes: the shape the colour is painted through */
function brushes(g,w,h,seed,grown=1){
  const r=rnd(seed),n=Math.max(5,Math.round(h/130)),bh=h*.8/n;g.lineCap='round';g.strokeStyle='#000';
  for(let b=0;b<n;b++){const u=Math.max(0,Math.min(1,grown*(n*.55+1)-b*.55));if(!u)break;const y0=h*.05+b*bh,dir=b%2,l0=w*(.05+r()*.07),l1=w*(.84+r()*.1),tilt=(r()-.5)*bh*.3,m=Math.ceil(bh/7)+3;
    for(let i=0;i<m;i++){const y=y0+i*7-6,a=l0+(r()**2)*w*.09-(i%5?0:w*.02),z=l1-(r()**2)*w*.1+(i%4?0:w*.02),e=a+(z-a)*(1-(1-u)**2);g.globalAlpha=.75+r()*.25;g.lineWidth=7+r()*5;g.beginPath();if(dir){g.moveTo(w-a,y);g.lineTo(w-e,y+tilt)}else{g.moveTo(a,y);g.lineTo(e,y+tilt)}g.stroke()}}
  g.globalAlpha=1;
}
/* a wobbly hand-drawn line through points */
function wobble(g,pts,seed=1,amt=3){const r=rnd(seed);g.beginPath();pts.forEach((p,i)=>{const x=p[0]+(r()-.5)*amt,y=p[1]+(r()-.5)*amt;if(!i)g.moveTo(x,y);else{const q=pts[i-1];g.quadraticCurveTo((q[0]+p[0])/2+(r()-.5)*amt*2.4,(q[1]+p[1])/2+(r()-.5)*amt*2.4,x,y)}})}
const pencilBox=(g,x,y,w,h,c,seed=1)=>{g.strokeStyle=c;g.lineCap='round';for(let k=0;k<2;k++){g.lineWidth=k?2:3.5;g.globalAlpha=k?.5:.85;const o=10;wobble(g,[[x-o*k,y],[x+w/2,y-3],[x+w+o,y+2]],seed+k,6);g.stroke();wobble(g,[[x+w,y-o],[x+w+2,y+h/2],[x+w,y+h+o*k]],seed+k+3,6);g.stroke();wobble(g,[[x+w+o*k,y+h],[x+w/2,y+h+3],[x-o,y+h]],seed+k+5,6);g.stroke();wobble(g,[[x,y+h+o],[x-2,y+h/2],[x,y-o*k]],seed+k+7,6);g.stroke()}g.globalAlpha=1};
/* a path that runs on from slide to slide, drawn from left to right in a reel */
const ribbon=(H,paint,o={})=>piece(W/2,H/2,W,H,0,(g,w,h,grown=1)=>{g.beginPath();g.rect(0,0,w*grown,h);g.clip();paint(g)},{enter:'none',grow:o.grow||1.5});

/* ============ 12. Sketchbook: a pencil drawing that fills with colour ============ */
const SK={trip:'#2b5d8a',festival:'#b0294b',event:'#5a3d9e',birthday:'#0f7c74',anniversary:'#a3273f'};
const DOOD={plane:g=>[[[-50,8],[50,-30],[6,40],[-6,16],[-50,8]],[[-6,16],[50,-30]]],sun:()=>[[...Array(13)].map((_,i)=>[Math.cos(i/12*6.283)*22,Math.sin(i/12*6.283)*22]),...[...Array(8)].map((_,i)=>[[Math.cos(i*.785)*32,Math.sin(i*.785)*32],[Math.cos(i*.785)*50,Math.sin(i*.785)*50]])],hill:()=>[[[-60,30],[-20,-34],[4,4],[22,-18],[60,30]],[[-32,-14],[-20,-6],[-10,-18]]],wave:()=>[[[-60,0],[-40,-16],[-20,0],[0,-16],[20,0],[40,-16],[60,0]],[[-40,20],[-20,6],[0,20],[20,6],[40,20]]],heart:()=>[[[0,36],[-38,0],[-34,-26],[-12,-30],[0,-12],[12,-30],[34,-26],[38,0],[0,36]]],star:()=>[[[0,-40],[11,-12],[40,-10],[17,9],[25,38],[0,21],[-25,38],[-17,9],[-40,-10],[-11,-12],[0,-40]]],diya:()=>[[[-44,6],[-20,34],[20,34],[44,6],[0,14],[-44,6]],[[0,10],[-12,-12],[0,-40],[12,-12],[0,10]]],balloon:()=>[[[0,18],[-24,-6],[-18,-34],[0,-42],[18,-34],[24,-6],[0,18]],[[0,18],[6,32],[-4,46],[2,58]]]};
const DSET={trip:['plane','sun','hill','wave','star'],festival:['diya','star','heart','diya','sun'],event:['star','heart','balloon','star','sun'],birthday:['balloon','star','heart','balloon','sun'],anniversary:['heart','star','heart','sun','heart']};
const doodle=(name,x,y,s,r,c,seed)=>piece(x,y,150*s,150*s,r,(g,w,h,grown=1)=>{g.translate(w/2,h/2);g.scale(s,s);g.strokeStyle=c;g.lineWidth=4.2;g.lineCap=g.lineJoin='round';const L=DOOD[name]();L.forEach((q,i)=>{if(i/L.length>grown)return;wobble(g,q,seed+i,3);g.stroke()})},{enter:'none',grow:.7});
const scrawl=(x,y,w,c,seed)=>piece(x+w/2,y,w+20,40,0,(g,ww,h,grown=1)=>{g.beginPath();g.rect(0,0,ww*grown,h);g.clip();g.strokeStyle=c;g.lineWidth=5;g.lineCap='round';wobble(g,[[10,16],[w*.3,10],[w*.7,20],[w,12]],seed,7);g.stroke();wobble(g,[[w*.2,28],[w*.5,24],[w*.84,30]],seed+4,6);g.stroke()},{enter:'none',grow:.5});
const sketchbook={name:'Sketchbook',fonts:['note','pen'],push:true,
  bg(g,i,H){g.fillStyle='#f4f5f1';g.fillRect(0,0,W,H);grain(g,0,0,W,H,.34);g.fillStyle='rgba(40,50,60,.05)';const r=rnd(i+3);for(let k=0;k<50;k++)g.fillRect(r()*W,r()*H,2+r()*3,2)},
  page(p,H,S){const z=zone(H),tall=H>1400,A=[],c=SK[S.kind]||SK.trip,ink='#2c3138',ds=DSET[S.kind]||DSET.trip,n=p.i;
    const art=(q,x,y,w,h,r,sd)=>A.push(piece(x+w/2,y+h/2,w+40,h+40,r,(g,ww,hh,grown=1)=>{g.translate(20,20);g.drawImage(redraw(q,w,h,'pencil'),0,0,w,h);const m=canvas(w,h),k=m.getContext('2d');brushes(k,w,h,sd,grown);k.globalCompositeOperation='source-in';cover(k,q,0,0,w,h);g.drawImage(m,0,0);pencilBox(g,0,0,w,h,ink,sd)},{enter:'fade',grow:1.3}));
    if(p.type==='cover'){const t=fit(S.title,'note',W-130,tall?330:270,230,90,.84),h=S.hook?fit(S.hook,'pen',W-200,120,58,36,1.05):{h:0},b=z.b-(tall?0:-20),y=b-t.h-h.h-40;art(S.star,70,z.t-(tall?0:16),W-140,y-z.t-(tall?20:6),-.8,4);label(A,t,70,y,W-140,c);A.push(scrawl(76,y+t.h+12,Math.min(W-200,t.w),c,3));if(h.h)label(A,h,74,y+t.h+34,W-160,ink);if(t.w<W-390)A.push(doodle(ds[0],W-150,y+t.h*.5,1.25,8,ink,2));else if(h.h&&h.w<W-360)A.push(doodle(ds[0],W-140,y+t.h+70,.95,8,ink,2))}
    else if(p.type==='part'){const P=p.photos.length?p.photos:[S.star],flip=n%2,t=p.heading?fit(p.heading,'note',W-330,130,118,60,.9):{h:0,w:0},k=p.text?fit(p.text,'pen',W-200,290,tall?66:58,36,1.06):{h:0},d=spot(p)?fit(spot(p),'note',500,44,40,28,1):{h:0},th=t.h+k.h+d.h+46,top=z.t-(tall?0:26),bot=z.b+(tall?0:26),y=flip?top:bot-th,py=flip?top+th+20:top,ph=bot-top-th-30;
      if(P.length===1)art(P[0],70,py,W-140,ph,flip?.9:-.9,n+5);else if(P.length===2){art(P[0],50,py,500,ph*.86,-1.4,n+5);art(P[1],580,py+ph*.14,450,ph*.86,1.4,n+9)}else{art(P[0],46,py,560,ph,-1,n+5);art(P[1],636,py,400,ph*.47,1.4,n+9);art(P[2],636,py+ph*.53,400,ph*.47,-1.2,n+13)}
      let q=y+14;if(t.h){label(A,t,80,q,W-330,c);q+=t.h;A.push(scrawl(84,q+8,Math.max(120,t.w*.9),c,n));q+=24}if(k.h){label(A,k,80,q,W-200,ink);q+=k.h+4}if(d.h)label(A,d,80,q,600,c);A.push(doodle(ds[n%ds.length],W-140,y+72,1.15,n*17%24-12,ink,n+2))}
    else if(p.type==='awards')listPage(A,p,S,z,{head:'note',body:'pen',ink,accent:c,line:'rgba(44,49,56,.4)',rule:3,m:90,size:170});
    else{lastPage(A,p,S,z,{head:'note',body:'pen',ink:c,accent:ink,size:230});A.push(doodle(ds[0],W/2-170,z.t+120,1.6,-8,ink,4));A.push(doodle(ds[1],W/2+10,z.t+90,1.6,6,ink,5));A.push(doodle(ds[2],W/2+190,z.t+130,1.6,4,ink,6))}
    return A}
};

/* ============ 13. One line: a single pen line that never lifts, from the first slide to the last ============ */
const OL={trip:['#eef3f2','#12343b','#e2703a'],festival:['#fbf0ee','#5a1027','#e08a1e'],event:['#f1effa','#271f5c','#d94f70'],birthday:['#eef5fb','#123a63','#e2574c'],anniversary:['#faf0f1','#5c1026','#c98a3a']};
/* each shape starts and ends on the ground line, 1080 wide */
const SHAPES={
  hills:(g,y)=>{g.lineTo(150,y);g.lineTo(330,y-190);g.lineTo(420,y-96);g.lineTo(560,y-250);g.lineTo(760,y-20);g.quadraticCurveTo(800,y,850,y)},
  sun:(g,y)=>{g.lineTo(330,y);g.arc(540,y,170,Math.PI,0);g.lineTo(860,y)},
  waves:(g,y)=>{for(let i=0;i<4;i++){const x=110+i*215;g.bezierCurveTo(x+40,y,x+60,y-130,x+140,y-120);g.bezierCurveTo(x+200,y-112,x+170,y-40,x+130,y-58);g.bezierCurveTo(x+150,y,x+190,y,x+215,y)}},
  palm:(g,y)=>{g.lineTo(430,y);g.bezierCurveTo(500,y-40,520,y-140,540,y-230);g.bezierCurveTo(470,y-300,380,y-270,350,y-200);g.bezierCurveTo(420,y-240,480,y-250,540,y-230);g.bezierCurveTo(500,y-320,580,y-350,640,y-330);g.bezierCurveTo(590,y-310,560,y-280,540,y-230);g.bezierCurveTo(620,y-300,710,y-270,740,y-190);g.bezierCurveTo(670,y-240,610,y-250,540,y-230);g.bezierCurveTo(560,y-140,560,y-60,640,y)},
  loop:(g,y)=>{g.bezierCurveTo(420,y,760,y-60,700,y-210);g.bezierCurveTo(650,y-310,440,y-290,430,y-180);g.bezierCurveTo(424,y-60,700,y,860,y)},
  town:(g,y)=>{for(const q of [[180,y],[180,y-110],[250,y-170],[320,y-110],[320,y],[380,y],[380,y-200],[490,y-200],[490,y-60],[560,y-60]])g.lineTo(...q);g.bezierCurveTo(560,y-190,620,y-190,630,y-250);g.bezierCurveTo(640,y-190,700,y-190,700,y-60);g.lineTo(770,y-60);g.lineTo(770,y)},
  heart:(g,y)=>{g.lineTo(380,y);g.bezierCurveTo(480,y,540,y-20,540,y-40);g.bezierCurveTo(400,y-130,400,y-270,480,y-270);g.bezierCurveTo(520,y-270,540,y-230,540,y-210);g.bezierCurveTo(540,y-230,560,y-270,600,y-270);g.bezierCurveTo(680,y-270,680,y-130,540,y-40);g.bezierCurveTo(540,y-20,600,y,700,y)},
  lamp:(g,y)=>{g.lineTo(380,y);g.bezierCurveTo(330,y-30,310,y-70,300,y-110);g.bezierCurveTo(420,y-70,480,y-76,540,y-90);g.bezierCurveTo(470,y-150,500,y-210,540,y-270);g.bezierCurveTo(580,y-210,610,y-150,540,y-90);g.bezierCurveTo(600,y-76,660,y-70,780,y-110);g.bezierCurveTo(770,y-70,750,y-30,700,y)}
};
const OSET={trip:['sun','hills','waves','palm','town','loop'],festival:['lamp','town','heart','lamp','loop','sun'],event:['loop','heart','town','loop','sun','heart'],birthday:['loop','heart','sun','loop','town','heart'],anniversary:['heart','loop','town','sun','heart','waves']};
const oneline={name:'One line',fonts:['ser','ital','sans'],push:true,
  bg(g,i,H,S){g.fillStyle=(OL[S.kind]||OL.trip)[0];g.fillRect(0,0,W,H)},
  page(p,H,S){const z=zone(H),tall=H>1400,A=[],[,ink,acc]=OL[S.kind]||OL.trip,y=tall?z.b-30:H-120,set=OSET[S.kind]||OSET.trip,last=p.i===S.count-1,o={head:'ser',name:'ital',body:'sans',ink,accent:acc,line:'rgba(0,0,0,.18)',align:'center'};
    const line=name=>A.push(ribbon(H,g=>{g.strokeStyle=ink;g.lineWidth=7;g.lineCap=g.lineJoin='round';g.beginPath();g.moveTo(p.i?-10:120,y);SHAPES[name](g,y);g.lineTo(last?940:W+10,y);g.stroke();if(!p.i||last){g.fillStyle=acc;g.beginPath();g.arc(p.i?940:120,y,17,0,7);g.fill()}},{grow:1.7}));
    const soft=(A,q,x,y,w,h)=>A.push(piece(x+w/2,y+h/2,w,h,0,g=>{round(g,0,0,w,h,Math.min(w,h)*.5);g.clip();cover(g,q,0,0,w,h)},{enter:'fade',zoom:true})),plain=(A,q,x,y,w,h)=>A.push(piece(x+w/2,y+h/2,w,h,0,g=>{round(g,0,0,w,h,26);g.clip();cover(g,q,0,0,w,h)},{enter:'fade',zoom:true}));
    const room=y-330;
    if(p.type==='cover'){const t=fit(S.title,'ser',W-180,tall?280:220,190,80,.92),h=S.hook?fit(S.hook,'ital',W-260,110,50,32,1.12):{h:0},top=z.t-(tall?0:14),ph=room-top-t.h-h.h-50;soft(A,S.star,W/2-Math.min(860,ph*1.25)/2,top,Math.min(860,ph*1.25),ph);label(A,t,90,top+ph+24,W-180,ink,'center');if(h.h)label(A,h,130,top+ph+34+t.h,W-260,acc,'center');line(set[0])}
    else if(p.type==='part'){const P=p.photos.length?p.photos:[S.star],t=p.heading?fit(p.heading,'ser',W-200,110,96,50,.96):{h:0},k=p.text?fit(p.text,'sans',W-240,210,tall?46:39,27,1.36):{h:0},d=spot(p)?fit(spot(p),'sans',W-240,36,28,22,1.2):{h:0},top=z.t-(tall?0:24),ph=room-top-t.h-k.h-d.h-54;tiles(A,P,80,top,W-160,ph,16,plain);let q=top+ph+24;if(d.h){label(A,d,120,q,W-240,acc,'center');q+=d.h+8}if(t.h){label(A,t,100,q,W-200,ink,'center');q+=t.h+12}if(k.h)label(A,k,120,q,W-240,ink,'center');line(set[p.i%set.length])}
    else if(p.type==='awards'){listPage(A,p,S,{t:z.t,b:room+60},o);line(set[p.i%set.length])}else{lastPage(A,p,S,z,o,(z.t+room)/2+30);line(set[p.i%set.length])}
    return A}
};

/* ============ 14. Day to night: the sun crosses the sky as the story goes on ============ */
const SKY5=[['#f5b7a3','#fde6cf','#8b6f7e'],['#86c7e6','#eaf6f3','#3f7f74'],['#f3a24e','#fde0a4','#8a5a3a'],['#6d4a94','#f08c6c','#3d2a56'],['#0c1437','#33437f','#0a1029']];
const mixc=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('');
const skyAt=u=>{const k=Math.min(3.999,Math.max(0,u*4)),i=k|0;return [0,1,2].map(j=>mixc(SKY5[i][j],SKY5[i+1][j],k-i))};
const daylight={name:'Day to night',fonts:['ser','ital','sans'],push:true,
  bg(g,i,H,S,p){const n=Math.max(1,S.count),a=skyAt(i/n),b=skyAt((i+1)/n),strips=54;for(let x=0;x<strips;x++){const t=x/strips,l=g.createLinearGradient(0,0,0,H*.86);l.addColorStop(0,mixc(a[0],b[0],t));l.addColorStop(1,mixc(a[1],b[1],t));g.fillStyle=l;g.fillRect(x*W/strips,0,W/strips+1,H)}
    const u=(i+.5)/n,tall=H>1400,top=tall?150:0;if(u>.7){const r=rnd(i+20);g.fillStyle='#fff';for(let k=0;k<90;k++){g.globalAlpha=(u-.7)/.3*(.3+r()*.6);const q=r()<.1?3.4:1.7;g.beginPath();g.arc(r()*W,top+r()*H*.5,q,0,7);g.fill()}g.globalAlpha=1}
    /* the sun rises, crosses and sets; the moon takes over */
    const orb=(x,y,r,c,glow)=>{const l=g.createRadialGradient(x,y,r*.6,x,y,r*3.2);l.addColorStop(0,glow);l.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=l;g.fillRect(x-r*3.2,y-r*3.2,r*6.4,r*6.4);g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,7);g.fill()};
    const whole=n*W;for(const [from,to,c,glow] of [[0,.8,'#fff3cf','rgba(255,226,140,.6)'],[.78,1.25,'#f5f1e2','rgba(200,212,255,.4)']]){for(let k=i;k<=i;k++){const v=((k+.8)/n-from)/(to-from);if(v>0&&v<1&&p.type!=='awards')p.type==='end'?orb(W/2,top+H*.075,54,c,glow):orb(.8*W,top+H*(.46-Math.sin(v*Math.PI)*.37),62,c,glow)}}
    /* three ranges of hills, one drawing across all slides */
    for(let j=0;j<3;j++){const y0=H*(.7+j*.085),t0=j/2;for(let x=0;x<W;x+=4){const t=x/W,q=x+i*W,base=mixc(a[2],b[2],t),col=mixc(mixc(a[1],b[1],t),base,.36+t0*.64),y=y0-Math.sin(q/(330-j*60)+j*2)*44-Math.sin(q/(130-j*20)+j)*16;g.fillStyle=col;g.fillRect(x,y,5,H-y)}}
    if(u>.6){const r=rnd(77+i);g.fillStyle='#ffd98a';for(let k=0;k<9;k++){const x=r()*W,y=H*(.83+r()*.05);g.globalAlpha=Math.min(1,(u-.6)*3);g.fillRect(x,y,7,9)}g.globalAlpha=1}
    const sh=g.createLinearGradient(0,H*.68,0,H);sh.addColorStop(0,'rgba(8,12,24,0)');sh.addColorStop(.45,'rgba(8,12,24,.36)');sh.addColorStop(1,'rgba(8,12,24,.5)');g.fillStyle=sh;g.fillRect(0,H*.68,W,H*.32);grain(g,0,0,W,H,.2)},
  page(p,H,S){const z=zone(H),tall=H>1400,A=[],n=Math.max(1,S.count),u=(p.i+.5)/n,dark=skyAt(u),top=z.t-(tall?0:10),lum=c=>parseInt(c.slice(1,3),16)*.3+parseInt(c.slice(3,5),16)*.59+parseInt(c.slice(5,7),16)*.11,onSky=lum(dark[0])>150?mixc(dark[2],'#000000',.45):'#fff',o={head:'ser',name:'ital',body:'sans',ink:onSky,accent:onSky,line:onSky==='#fff'?'rgba(255,255,255,.35)':'rgba(0,0,0,.25)',align:'center'};
    const card=(A,q,x,y,w,h)=>A.push(piece(x+w/2,y+h/2,w+60,h+60,0,g=>{g.translate(30,24);shadow(g,34,16,.34);g.fillStyle='#fffdf8';round(g,0,0,w,h,22);g.fill();noShadow(g);round(g,13,13,w-26,h-26,13);g.clip();cover(g,q,13,13,w-26,h-26)},{enter:'drop'}));
    const land=H*.82,bt=tall?z.b:H-40;
    if(p.type==='cover'){const t=fit(S.title,'ser',W-160,tall?330:270,220,90,.9),h=S.hook?fit(S.hook,'ital',W-240,120,54,34,1.12):{h:0};label(A,t,80,top+10,W-160,onSky,'center');if(h.h)label(A,h,120,top+24+t.h,W-240,onSky,'center');const y=top+t.h+h.h+60,hh=bt-y-(tall?40:30),w=Math.min(W-180,S.star.w>S.star.h?hh*1.3:hh*.86);card(A,S.star,W/2-w/2,y,w,hh)}
    else if(p.type==='part'){const P=p.photos.length?p.photos:[S.star],t=p.heading?fit(p.heading,'ser',W-160,120,104,54,.96):{h:0},k=p.text?fit(p.text,'sans',W-200,220,tall?48:40,28,1.36):{h:0},d=p.mark||p.clock?fit([p.clock,spot(p)].filter(Boolean).join(', '),'ital',W-200,50,44,28,1.1):{h:0},th=t.h+k.h+d.h+30,ty=bt-th,ph=ty-top-(d.h?0:10)-20;
      const g1=(A,q,x,y,w,h)=>card(A,q,x,y,w,h);if(P.length===1){const w=Math.min(W-130,P[0].w>P[0].h?ph*1.36:ph*.84),hh=Math.min(ph,P[0].w>P[0].h?w*.86:ph);card(A,P[0],W/2-w/2,top+(ph-hh)/2,w,hh)}else tiles(A,P,60,top,W-120,ph,20,g1);
      let q=ty;if(d.h){label(A,d,90,q,W-180,'#ffe6b0');q+=d.h+6}if(t.h){label(A,t,90,q,W-160,'#fff');q+=t.h+12}if(k.h)label(A,k,90,q,W-200,'#fff')}
    else if(p.type==='awards')listPage(A,p,S,{t:z.t,b:Math.min(z.b,land)},o);else lastPage(A,p,S,z,o,(z.t+H*.66)/2);
    return A}
};

/* ============ 15. Route map: every stop pinned along one hand-drawn road ============ */
const RM={trip:['#dfe7d2','#b9d8e2','#c8402a'],festival:['#f3ddcb','#e9bfb2','#a3123c'],event:['#dfdcee','#c3cbe8','#b5327a'],birthday:['#d9e9e6','#f3d9bd','#d1492e'],anniversary:['#f0dcdc','#e3c3c9','#8e1230']};
const routeY=(x,H)=>H*(H>1400?.5:.52)+Math.sin(x/W*Math.PI*1.5+.6)*H*.2+Math.sin(x/W*4.1)*H*.035;
const routemap={name:'Route map',fonts:['note','pen'],push:true,
  bg(g,i,H,S){const c=RM[S.kind]||RM.trip;g.fillStyle=c[0];g.fillRect(0,0,W,H);
    /* contour lines and water, one map across all slides */
    const f=(x,y)=>Math.sin(x/310+Math.sin(y/260))*1.1+Math.sin(y/230+x/900)+Math.sin((x+y)/170)*.35;g.fillStyle=c[1];for(let y=0;y<H;y+=6)for(let x=0;x<W;x+=6)if(f(x+i*W,y)>1.32)g.fillRect(x,y,7,7);
    g.fillStyle='rgba(60,70,60,.16)';for(let y=0;y<H;y+=3)for(let x=0;x<W;x+=3){const v=f(x+i*W,y);if(v<=1.32){const k=v*3.2,q=Math.abs(k-Math.round(k));if(q<.035)g.fillRect(x,y,3,3)}}
    g.strokeStyle='rgba(50,60,70,.12)';g.lineWidth=2;for(let x=180-(i*W)%270;x<W;x+=270){g.beginPath();g.moveTo(x,0);g.lineTo(x,H);g.stroke()}for(let y=150;y<H;y+=270){g.beginPath();g.moveTo(0,y);g.lineTo(W,y);g.stroke()}
    /* small sketched trees and peaks */
    const r=rnd(i*13+5);g.strokeStyle='rgba(44,58,50,.62)';g.lineWidth=3;g.lineCap='round';for(let k=0;k<16;k++){const x=r()*W,y=60+r()*(H-120);if(f(x+i*W,y)>1.15)continue;if(k%3){for(let q=0;q<3;q++){wobble(g,[[x-16+q*2,y-q*13],[x,y-18-q*13],[x+16-q*2,y-q*13]],k+q,3);g.stroke()}wobble(g,[[x,y],[x,y+12]],k,1);g.stroke()}else{wobble(g,[[x-40,y+16],[x-8,y-32],[x+8,y-10],[x+20,y-22],[x+46,y+16]],k,4);g.stroke()}}grain(g,0,0,W,H,.26)},
  page(p,H,S){const z=zone(H),tall=H>1400,A=[],c=RM[S.kind]||RM.trip,ink='#26302b',n=p.i,last=n===S.count-1;
    const x0=n?-10:W*.5,x1=last?W*.5:W+10;A.push(ribbon(H,g=>{for(const [col,w,d] of [['rgba(255,255,255,.85)',20,[]],[c[2],9,[26,20]]]){g.strokeStyle=col;g.lineWidth=w;g.lineCap='round';g.setLineDash(d);g.lineDashOffset=0;g.beginPath();for(let x=x0;x<=x1;x+=6)x===x0?g.moveTo(x,routeY(x+n*W,H)):g.lineTo(x,routeY(x+n*W,H));g.stroke()}g.setLineDash([])},{grow:1.6}));
    const pin=(x,y,t)=>A.push(piece(x,y-44,120,130,0,g=>{g.translate(60,108);shadow(g,8,5,.3);g.fillStyle=c[2];g.beginPath();g.moveTo(0,0);g.bezierCurveTo(-14,-30,-42,-42,-42,-66);g.arc(0,-66,42,Math.PI,0);g.bezierCurveTo(42,-42,14,-30,0,0);g.fill();noShadow(g);g.fillStyle='#fff';g.beginPath();g.arc(0,-66,27,0,7);g.fill();g.font=F.note(44);g.fillStyle=c[2];g.textAlign='center';g.fillText(t,0,-51)},{enter:'drop'}));
    const print=(A,q,x,y,w,h,r=0)=>A.push(piece(x+w/2,y+h/2,w+50,h+50,r,g=>{g.translate(25,20);shadow(g,20,10,.34);g.fillStyle='#fffdf7';g.fillRect(0,0,w,h);noShadow(g);cover(g,q,16,16,w-32,h-32);g.strokeStyle='rgba(38,48,43,.5)';g.lineWidth=2;g.strokeRect(16,16,w-32,h-32)},{enter:'drop'}));
    const flag=(t,k,d,x,y,w)=>{const h=t.h+k.h+d.h+46;A.push(piece(x+w/2,y+h/2,w+40,h+40,0,g=>{g.translate(20,14);torn(g,w,h,n+31,9,'tb');shadow(g,12,6,.28);g.fillStyle='#fffdf7';g.fill();noShadow(g);let q=20;if(t.h)q=put(g,t,36,q,c[2])+2;if(k.h)q=put(g,k,36,q,ink)+2;if(d.h)put(g,d,36,q,'#6c7a70')},{enter:'fade'}))};
    if(p.type==='cover'){const t=fit(S.title,'note',W-220,tall?330:270,220,90,.86),h=S.hook?fit(S.hook,'pen',W-230,130,58,36,1.05):{h:0},hh=t.h+h.h+46,y=z.b-hh+(tall?0:24);const top=z.t-(tall?0:14),ph=y-top-50,w=Math.min(W-170,S.star.w>S.star.h?ph*1.28:ph*.88);print(A,S.star,W/2-w/2,top,w,ph,-2);flag(t,h,{h:0},80,y,W-160);A.push(piece(W-140,top+90,170,170,8,g=>{g.translate(85,85);g.strokeStyle=g.fillStyle=ink;g.lineWidth=3;g.beginPath();g.arc(0,0,66,0,7);g.fillStyle='rgba(255,253,247,.92)';g.fill();g.stroke();for(let k=0;k<4;k++){g.rotate(Math.PI/2);g.beginPath();g.moveTo(0,-60);g.lineTo(11,0);g.lineTo(-11,0);g.closePath();g.fillStyle=k===3?c[2]:ink;g.fill()}},{enter:'stamp'}))}
    else if(p.type==='part'){const P=p.photos.length?p.photos:[S.star],t=p.heading?fit(p.heading,'note',W-300,120,104,56,.9):{h:0},k=p.text?fit(p.text,'pen',W-270,270,tall?62:54,35,1.06):{h:0},d=spot(p)?fit(spot(p),'note',W-300,42,38,28,1):{h:0},hh=t.h+k.h+d.h+46,flip=n%2,top=z.t-(tall?0:22),bot=z.b+(tall?0:24),fy=flip?bot-hh:top,py=flip?top:top+hh+28,ph=bot-top-hh-34;
      if(P.length===1){const land=P[0].w>P[0].h,w=Math.min(W-150,land?ph*1.3:ph*.86),h2=land?Math.min(ph,w*.82):ph;print(A,P[0],flip?60:W-60-w,py+(ph-h2)/2,w,h2,flip?-1.8:1.8)}else if(P.length===2){print(A,P[0],50,py,520,ph*.84,-2.2);print(A,P[1],520,py+ph*.18,510,ph*.82,2.4)}else{print(A,P[0],44,py,570,ph*.9,-1.8);print(A,P[1],640,py,400,ph*.48,2.2);print(A,P[2],600,py+ph*.5,440,ph*.5,-1.4)}
      flag(t,k,d,flip?130:60,fy,W-190);const px=flip?W-110:110;pin(px,Math.min(bot-10,Math.max(top+120,routeY(px+n*W,H))),String(p.no))}
    else if(p.type==='awards'){A.push(piece(W/2,(z.t+z.b)/2,W-90,z.b-z.t+60,0,(g,w,h)=>{g.translate(20,20);torn(g,w-40,h-40,n+31,9,'tb');shadow(g,14,7,.28);g.fillStyle='#fffdf7';g.fill();noShadow(g)},{enter:'fade'}));listPage(A,p,S,{t:z.t+40,b:z.b-30},{head:'note',body:'pen',ink,accent:c[2],line:'rgba(38,48,43,.4)',rule:3,m:120,size:170})}
    else{const w=W-240,t=fit(p.heading,'note',w-60,360,220,90,.86),k=S.tag?fit(S.tag,'pen',w-60,100,64,36,1.05):{h:0},d=S.url?fit(S.url,'pen',w-60,60,48,30,1.05):{h:0};flag(t,k,d,120,(z.t+z.b)/2-(t.h+k.h+d.h)/2+60,w);pin(W/2,(z.t+z.b)/2-(t.h+k.h+d.h)/2+40,'★')}
    return A}
};

/* ============ 16. Graphic novel: one photo told in panels, wide, then closer ============ */
const GN={trip:['#f3d48a','#1f3a4d'],festival:['#f7b65c','#5a1027'],event:['#f5a3b5','#271f5c'],birthday:['#ffd06b','#123a63'],anniversary:['#f2b8a6','#5c1026']};
const novel={name:'Graphic novel',fonts:['note','pen','sign'],
  bg(g,i,H){g.fillStyle='#fbfaf6';g.fillRect(0,0,W,H);grain(g,0,0,W,H,.2)},
  page(p,H,S){const z=zone(H),tall=H>1400,A=[],[tone,deep]=GN[S.kind]||GN.trip,ink='#14161a',m=46,gap=20,top=tall?z.t-10:m,bot=tall?z.b:H-m,n=p.i;
    /* at picks the part of the photo to move in on */
    const panel=(q,x,y,w,h,o={})=>A.push(piece(x+w/2,y+h/2,w+12,h+12,0,g=>{g.translate(6,6);g.save();g.beginPath();g.rect(0,0,w,h);g.clip();if(q.clip&&!o.at)cover(g,q,0,0,w,h);else{g.drawImage(redraw(q,w,h,'ink',o.zoom||1,o.at),0,0,w,h);if(o.at&&used&&q.clip)used.delete(q)}g.globalCompositeOperation='soft-light';g.fillStyle=o.tint||tone;g.globalAlpha=.5;g.fillRect(0,0,w,h);g.globalAlpha=.16;g.globalCompositeOperation='multiply';g.fillStyle=deep;for(let yy=0;yy<h;yy+=11)for(let xx=(yy/11%2)*5.5;xx<w;xx+=11){g.beginPath();g.arc(xx,yy,2.4,0,7);g.fill()}g.restore();g.strokeStyle=ink;g.lineWidth=8;g.lineJoin='round';g.strokeRect(0,0,w,h)},{enter:'fade'}));
    const says=(t,x,y,w,o={})=>{const h=t.h+30;A.push(piece(x+w/2,y+h/2,w+20,h+20,o.r||0,g=>{g.translate(10,10);g.fillStyle=o.bg||'#fffbe9';g.fillRect(0,0,w,h);g.strokeStyle=ink;g.lineWidth=5;g.strokeRect(0,0,w,h);put(g,t,o.center?w/2:22,15,o.color||ink,o.center?'center':'left')},{enter:'drop'}));return h};
    /* where to look closer: a face, or a third of the picture */
    const near=(q,k)=>{const L=q.focus?.length>1||!q.faces?.length?q.focus||[]:q.faces,f=L[k%Math.max(1,L.length)],wide=L.length<2&&k;return f?{x:f.x+f.w/2,y:f.y+f.h/2,z:Math.max(1.6,Math.min(3.2,.3/f.h))*(wide?.62:1)}:{x:k?.72:.28,y:k?.6:.42,z:2}};
    if(p.type==='cover'){const t=fit(S.title,'sign',W-260,tall?360:300,230,90,.86),h=S.hook?fit(S.hook,'note',W-300,120,56,34,1.02):{h:0,w:0},y=bot-t.h-(h.h?h.h+22:0)-34;panel(S.star,m,top,W-2*m,y+46-top);says(t,90,y,Math.min(W-180,t.w+50),{bg:tone,r:-1.4});if(h.h)says(h,W-90-Math.min(W-220,h.w+46),y+t.h+30,Math.min(W-220,h.w+46),{r:.6})}
    else if(p.type==='part'){const P=p.photos.length?p.photos:[S.star],w=W-2*m,t=p.heading?fit([p.heading,p.mark?p.mark.split('|').pop():''].filter(Boolean).join(', '),'note',W-320,60,54,34,1):null,k=p.text?fit(p.text,'note',W-210,260,tall?64:56,34,1.04):null,h=bot-top,a=n%3;
      if(P.length===1){const q=P[0],c1=near(q,0),c2=near(q,1),big=h*.6-gap/2,sm=h*.4-gap/2;
        if(a===0){panel(q,m,top,w,big);panel(q,m,top+big+gap,w*.42,sm,{at:c1,zoom:c1.z,tint:'#f7c98a'});panel(q,m+w*.42+gap,top+big+gap,w*.58-gap,sm,{at:c2,zoom:Math.max(1.5,c2.z*.8),tint:'#9cc4d4'})}
        else if(a===1){panel(q,m,top,w*.56,sm,{at:c1,zoom:c1.z,tint:'#9cc4d4'});panel(q,m+w*.56+gap,top,w*.44-gap,sm,{at:c2,zoom:c2.z,tint:'#f7c98a'});panel(q,m,top+sm+gap,w,big)}
        else{panel(q,m,top,w*.64,h);panel(q,m+w*.64+gap,top,w*.36-gap,h*.5-gap/2,{at:c1,zoom:c1.z,tint:'#f7c98a'});panel(q,m+w*.64+gap,top+h*.5+gap/2,w*.36-gap,h*.5-gap/2,{at:c2,zoom:c2.z,tint:'#9cc4d4'})}}
      else if(P.length===2){panel(P[0],m,top,w,h*.52-gap/2);panel(P[1],m,top+h*.52+gap/2,w,h*.48-gap/2)}else{panel(P[0],m,top,w,h*.5-gap/2);panel(P[1],m,top+h*.5+gap/2,w*.5-gap/2,h*.5-gap/2);panel(P[2],m+w*.5+gap/2,top+h*.5+gap/2,w*.5-gap/2,h*.5-gap/2)}
      if(t)says(t,m+22,top+22,t.w+46,{bg:tone});if(k){const kw=Math.min(W-150,k.w+50);says(k,W-m-24-kw,bot-k.h-54,kw)}}
    else if(p.type==='awards')listPage(A,p,S,z,{head:'sign',body:'note',ink,accent:deep,line:ink,rule:6,m:90,size:180});
    else{A.push(piece(W/2,(top+bot)/2,W-2*m+12,bot-top+12,0,(g,w,h)=>{g.beginPath();g.rect(6,6,w-12,h-12);g.save();g.clip();g.fillStyle=tone;g.fillRect(0,0,w,h);g.translate(w/2,h/2);g.fillStyle='rgba(255,255,255,.45)';for(let k=0;k<26;k++){g.rotate(Math.PI/13);g.beginPath();g.moveTo(0,0);g.lineTo(h,-h*.045);g.lineTo(h,h*.045);g.fill()}g.restore();g.beginPath();g.rect(6,6,w-12,h-12);g.strokeStyle=ink;g.lineWidth=8;g.stroke()},{enter:'none'}));lastPage(A,p,S,z,{head:'sign',body:'note',ink,accent:deep,size:230})}
    return A}
};
/* ============ 17. Postcard: airmail edge, a stamp and a handwritten note ============ */
const POST={trip:['#c8402f','#27508a'],festival:['#b0294b','#27508a'],event:['#5a3d9e','#27508a'],birthday:['#0f7c74','#27508a'],anniversary:['#a3273f','#27508a']};
const stamp=(A,x,y,w,h,txt,c,r=4)=>A.push(piece(x,y,w+30,h+30,r,g=>{g.translate(15,15);shadow(g,8,4,.25);g.fillStyle='#fffaf0';g.fillRect(0,0,w,h);noShadow(g);
  g.globalCompositeOperation='destination-out';g.fillStyle='#000';for(let i=0;i<=w;i+=18){for(const y of [0,h]){g.beginPath();g.arc(i,y,6,0,7);g.fill()}}for(let j=0;j<=h;j+=18){for(const x of [0,w]){g.beginPath();g.arc(x,j,6,0,7);g.fill()}}g.globalCompositeOperation='source-over';
  g.strokeStyle=c;g.lineWidth=3;g.strokeRect(16,16,w-32,h-32);const t=fit(txt||'tlog','sign',w-60,h-70,44,18,1.05);put(g,t,w/2,(h-t.h)/2,c,'center')},{enter:'stamp'}));
const postcard={name:'Postcard',fonts:['note','pen','sign'],
  bg(g,i,H,S){const c=POST[S.kind]||POST.trip;g.fillStyle='#f5eddb';g.fillRect(0,0,W,H);grain(g,0,0,W,H,.2);g.save();g.beginPath();g.rect(0,0,W,H);g.rect(30,30,W-60,H-60);g.clip('evenodd');g.translate(W/2,H/2);g.rotate(-.6);for(let x=-H-W;x<H+W;x+=44){g.fillStyle=(x/44)%2?c[0]:c[1];g.fillRect(x,-H-W,22,2*(H+W))}g.restore();g.strokeStyle='rgba(0,0,0,.12)';g.lineWidth=2;g.strokeRect(30,30,W-60,H-60)},
  page(p,H,S){const z=zone(H),tall=H>1400,A=[],c=POST[S.kind]||POST.trip,ink=c[1],o={head:'note',name:'pen',body:'pen',ink,accent:c[0],line:'rgba(39,80,138,.3)',align:'center',m:110};
    const snap=(q,x,y,w,h,r)=>A.push(piece(x+w/2,y+h/2,w+60,h+60,r,g=>{g.translate(30,30);shadow(g,22,12,.35);g.fillStyle='#fff';g.fillRect(0,0,w,h);noShadow(g);cover(g,q,14,14,w-28,h-28)},{enter:'pop'}));
    const zt=z.t+(tall?0:10),zb=z.b-(tall?0:10);
    if(p.type==='cover'){const t=fit(S.title,'note',W-420,tall?300:220,190,80,.92),h=S.hook?fit(S.hook,'pen',W-200,110,56,34,1.1):{h:0};label(A,t,90,zt+10,W-420,ink,'left');stamp(A,W-170,zt+110,190,230,S.place||S.date||'tlog',c[0],5);
      const y=zt+Math.max(t.h+30,260),hh=zb-y-(h.h?h.h+40:20);snap(S.star,100,y,W-200,hh,-2);if(h.h)label(A,h,100,zb-h.h,W-200,c[0],'center')}
    else if(p.type==='part'){const P=p.photos.length?p.photos:[S.star],hd=fit(p.heading||'','note',W-460,120,96,50,1),tx=fit(p.text||'','pen',W-200,tall?330:240,52,32,1.12),has=!!(p.heading||p.text),th=(has?hd.h+tx.h+30:0),ph=zb-zt-th-50;
      if(P.length===1)snap(P[0],110,zt+10,W-220,ph,-2);else if(P.length===2){snap(P[0],70,zt+10,560,ph*.92,-3);snap(P[1],450,zt+10+ph*.08,560,ph*.92,3)}else{snap(P[0],60,zt+10,600,ph,-2);snap(P[1],560,zt+10,460,ph*.5,3);snap(P[2],560,zt+10+ph*.5+10,460,ph*.5,-2)}
      if(spot(p))stamp(A,W-130,zt+40,150,150,spot(p,'\n'),c[0],6);
      if(has){let y=zt+ph+34;if(hd.h){label(A,hd,100,y,W-460,c[0],'left');y+=hd.h}label(A,tx,100,y,W-200,ink,'left')}}
    else if(p.type==='awards')listPage(A,p,S,{t:zt,b:zb},o);else lastPage(A,p,S,{t:zt,b:zb},o);
    return A}
};
/* ============ 18. Boarding pass: every page is a ticket ============ */
const TIX={trip:['#1d4e89','#f2b705'],festival:['#8a1c3c','#f4c542'],event:['#3b2a7a','#ffcf56'],birthday:['#0b6e66','#ffd166'],anniversary:['#8a1c3c','#f2c46d']};
const barcode=(g,x,y,w,h,seed,c)=>{const r=rnd(seed);g.fillStyle=c;for(let q=x;q<x+w;){const b=2+Math.floor(r()*4);g.fillRect(q,y,b,h);q+=b+2+Math.floor(r()*4)}};
const ticket=(A,q,band,right,fields,title,body,S,seed,tall,y0,y1)=>{const cc=TIX[S.kind]||TIX.trip,w=W-120,h=y1-y0,photoH=Math.round(h*.46),stubY=photoH+96;
  A.push(piece(W/2,y0+h/2,w+60,h+60,0,g=>{g.translate(30,30);shadow(g,28,14,.3);g.fillStyle='#fdfcf8';round(g,0,0,w,h,26);g.fill();noShadow(g);g.save();round(g,0,0,w,h,26);g.clip();
    g.fillStyle=cc[0];g.fillRect(0,0,w,86);g.fillStyle='#fff';g.font=F.sign(38);g.textAlign='left';g.fillText(band,36,57);g.textAlign='right';g.fillStyle=cc[1];g.fillText(right,w-36,57);
    cover(g,q,0,86,w,photoH);g.restore();
    /* the tear-off line, with a notch on each side */
    g.fillStyle=mixc(cc[0],'#ffffff',.06);g.beginPath();g.arc(0,stubY-14,26,0,7);g.fill();g.beginPath();g.arc(w,stubY-14,26,0,7);g.fill();g.strokeStyle='rgba(20,30,50,.35)';g.lineWidth=3;g.setLineDash([2,12]);g.lineCap='round';g.beginPath();g.moveTo(34,stubY-14);g.lineTo(w-34,stubY-14);g.stroke();g.setLineDash([]);
    let y=stubY+22;const t=fit(title,'sign',w-80,tall?190:140,100,50,1),b=body?fit(body,'body',w-80,Math.max(60,h-stubY-t.h-190),38,24,1.3):{h:0};y=put(g,t,40,y,'#14233c')+6;if(b.h)y=put(g,b,40,y,'#3b3f4a')+8;
    const fy=h-120;fields.forEach(([k,v],i)=>{const fx=40+i*((w-80)/fields.length);g.fillStyle='#8b93a1';g.font=F.sansb(22);g.textAlign='left';g.fillText(k,fx,fy);g.fillStyle='#14233c';g.font=F.sign(38);g.fillText(String(v||'-').slice(0,14).toUpperCase(),fx,fy+42)});
    barcode(g,40,h-36,w-80,16,seed,'#14233c')},{enter:'drop'}))};
const boarding={name:'Boarding pass',fonts:['sign','body','sansb'],
  bg(g,i,H,S){const c=TIX[S.kind]||TIX.trip;g.fillStyle=c[0];g.fillRect(0,0,W,H);const l=g.createLinearGradient(0,0,W,H);l.addColorStop(0,'rgba(255,255,255,.16)');l.addColorStop(1,'rgba(0,0,0,.28)');g.fillStyle=l;g.fillRect(0,0,W,H);g.strokeStyle='rgba(255,255,255,.07)';g.lineWidth=2;for(let x=-H;x<W;x+=70){g.beginPath();g.moveTo(x,H);g.lineTo(x+H,0);g.stroke()}grain(g,0,0,W,H,.1)},
  page(p,H,S){const z=zone(H),tall=H>1400,A=[],c=TIX[S.kind]||TIX.trip,y0=z.t+(tall?0:6),y1=z.b-(tall?20:10),o={head:'sign',name:'sign',body:'body',ink:'#fdfcf8',accent:c[1],line:'rgba(255,255,255,.3)',align:'center'};
    if(p.type==='cover')ticket(A,S.star,'TLOG AIRWAYS · BOARDING PASS',S.kindName.toUpperCase(),[['FROM',S.place||S.date],['DATE',S.stampDate||S.date],['PASSENGER',S.names[0]||S.credit||'YOU']],S.title,S.hook,S,3,tall,y0,y1);
    else if(p.type==='part')ticket(A,p.photos[0]||S.star,'GATE '+p.no+' · '+(p.heading||'').slice(0,18).toUpperCase(),'SEAT '+(10+p.no)+'A',[['PLACE',spot(p,' · ')||'-'],['TIME',p.clock||p.stampDate||'-'],['FLIGHT','TL '+(100+p.no)]],p.heading,p.line||p.text,S,p.no+5,tall,y0,y1);
    else if(p.type==='awards')listPage(A,p,S,{t:z.t,b:z.b},o);else lastPage(A,p,S,z,o);
    return A}
};
/* ============ 19. Palette: every page takes its colours from the photo ============ */
function palette(q){
  if(q.pal)return q.pal;const d0=['#d9cfc0','#a89a84','#6b5d4b','#2b2620'];
  try{const cv=canvas(24,24),g=cv.getContext('2d');g.drawImage(q.live||q.img,0,0,24,24);const d=g.getImageData(0,0,24,24).data,bins={};
    for(let i=0;i<d.length;i+=4){const r=d[i],gg=d[i+1],b=d[i+2],k=(r>>6)+','+(gg>>6)+','+(b>>6),mx=Math.max(r,gg,b),sat=mx?(mx-Math.min(r,gg,b))/mx:0,e=bins[k]||(bins[k]={n:0,r:0,g:0,b:0,s:0});e.n++;e.r+=r;e.g+=gg;e.b+=b;e.s+=sat}
    const list=Object.values(bins).map(e=>({c:[e.r/e.n,e.g/e.n,e.b/e.n],w:e.n*(1+e.s/e.n*1.5)})).sort((a,b)=>b.w-a.w),out=[];
    for(const e of list){if(out.every(o=>Math.hypot(o[0]-e.c[0],o[1]-e.c[1],o[2]-e.c[2])>70))out.push(e.c);if(out.length===4)break}
    while(out.length<4)out.push(out[out.length-1]||[200,190,170]);
    return q.pal=out.map(c=>'#'+c.map(v=>Math.round(v).toString(16).padStart(2,'0')).join(''))}catch(e){return q.pal=d0}
}
const lum=h=>{const v=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);return .2126*v[0]+.7152*v[1]+.0722*v[2]};
const paletteLook={name:'Palette',fonts:['ser','ital','sans','sansb'],
  bg(g,i,H,S,p){const q=(p&&p.photos&&p.photos[0])||S.star,c=palette(q),k=lum(c[0])>.62?c[0]:mixc(c[0],'#f4efe6',.55);g.fillStyle=k;g.fillRect(0,0,W,H);grain(g,0,0,W,H,.1)},
  page(p,H,S){const z=zone(H),tall=H>1400,A=[],q=(p.photos&&p.photos[0])||S.star,c=palette(q),back=lum(c[0])>.62?c[0]:mixc(c[0],'#f4efe6',.55),dark=lum(back)<.45,ink=dark?'#fbf6ec':'#241f1a',acc=dark?c[1]:c[2],o={head:'ser',name:'ital',body:'sans',ink,accent:acc,line:dark?'rgba(255,255,255,.3)':'rgba(0,0,0,.2)',align:'center'};
    const zt=z.t+(tall?0:10),zb=z.b-(tall?0:10);
    const dots=(y)=>A.push(piece(W/2,y,640,110,0,(g,w)=>{c.forEach((h,i)=>{const x=80+i*160;g.fillStyle=h;g.beginPath();g.arc(x,34,30,0,7);g.fill();g.strokeStyle=dark?'rgba(255,255,255,.5)':'rgba(0,0,0,.25)';g.lineWidth=2;g.stroke();g.fillStyle=ink;g.globalAlpha=.7;g.font=F.sansb(20);g.textAlign='center';g.fillText(h.toUpperCase(),x,96);g.globalAlpha=1})},{enter:'fade'}));
    const frame=(A,q,x,y,w,h)=>A.push(piece(x+w/2,y+h/2,w+60,h+60,0,g=>{g.translate(30,30);shadow(g,30,16,.3);g.fillStyle='#000';round(g,0,0,w,h,34);g.fill();noShadow(g);g.save();round(g,0,0,w,h,34);g.clip();cover(g,q,0,0,w,h);g.restore()},{enter:'pop'}));
    if(p.type==='cover'){const t=fit(S.title,'ser',W-160,tall?300:220,190,80,.92),h=S.hook?fit(S.hook,'ital',W-240,110,48,30,1.12):{h:0},ph=zb-zt-t.h-(h.h?h.h+14:0)-170;label(A,t,80,zt,W-160,ink,'center');let y=zt+t.h+14;if(h.h){label(A,h,120,y,W-240,acc,'center');y+=h.h+10}frame(A,S.star,90,y+10,W-180,ph);dots(zb-50)}
    else if(p.type==='part'){const P=p.photos.length?p.photos:[S.star],hd=fit(p.heading||'','ser',W-160,100,80,44,1),tx=fit(p.text||'','sans',W-200,tall?300:200,38,26,1.34),th=hd.h+tx.h+(hd.h&&tx.h?12:0),ph=zb-zt-th-150;
      if(P.length===1)frame(A,P[0],90,zt,W-180,ph);else if(P.length===2){frame(A,P[0],50,zt,480,ph);frame(A,P[1],550,zt,480,ph)}else{frame(A,P[0],50,zt,560,ph);frame(A,P[1],630,zt,400,ph/2-8);frame(A,P[2],630,zt+ph/2+8,400,ph/2-8)}
      let y=zt+ph+24;if(hd.h){label(A,hd,80,y,W-160,ink,'center');y+=hd.h+6}if(tx.h)label(A,tx,100,y,W-200,ink,'center');dots(zb-50)}
    else if(p.type==='awards')listPage(A,p,S,{t:zt,b:zb},o);else lastPage(A,p,S,{t:zt,b:zb},o);
    return A}
};
const LOOKS={filmi,postcard,boarding,paletteLook,scrapbook,jharokha,gallery,front,station,stamps,daylight,routemap,oneline};

/* ---------- drawing ---------- */
function drawStill(g,a,dx=0){g.save();g.translate(a.x+dx,a.y);g.rotate(a.r);g.translate(-a.w/2,-a.h/2);a.draw(g,a.w,a.h);g.restore()}
const loadFonts=look=>Promise.all([...new Set([...LOOKS[look].fonts,'sign','note'])].flatMap(f=>['A','अ'].map(t=>document.fonts.load(F[f](40),t)))).catch(()=>{});
/* one still page; carousel pages also draw what spills over from their neighbours */
function still(g,look,pages,i,H,S,seam){
  const L=LOOKS[look];g.save();g.beginPath();g.rect(0,0,W,H);g.clip();if(pages[i].type==='journey'){journeyStill(g,pages[i],H,look);g.restore();return}
  L.bg(g,i,H,S,pages[i]);
  for(const j of seam&&look==='scrapbook'?[i-1,i,i+1]:[i]){if(!pages[j]||pages[j].type==='journey')continue;for(const a of L.page(pages[j],H,S)){const dx=(j-i)*W,r=Math.hypot(a.w,a.h)/2;if(a.x+dx+r>0&&a.x+dx-r<W)if(j===i||a.x<=20||a.x>=W-20)drawStill(g,a,dx)}}
  g.restore();
}
/* prepared pieces for one page of a reel; frame(t) draws the page t seconds in */
function moving(look,p,H,S){
  if(p.type==='journey')return journeyMoving(p,H,look);
  const L=LOOKS[look],bg=canvas(W,H);L.bg(bg.getContext('2d'),p.i,H,S,p);let at=0;
  const items=L.page(p,H,S).map(a=>{const c=canvas(a.w,a.h);used=new Set();a.draw(c.getContext('2d'),a.w,a.h);const it={...a,c,at,live:p.type==='part'&&used.size>0};used=null;if(a.enter!=='none')at+=a.quick?.045:.16;return it});
  const speed=at>1.1?1.1/at:1;
  return (g,t,dur)=>{
    g.drawImage(bg,0,0);
    for(const [n,a] of items.entries()){
      const raw=t-a.at*speed;if(a.enter!=='none'&&raw<0)continue;
      const grown=a.grow?Math.min(1,Math.max(0,raw/a.grow)):1;
      if(a.live||(a.grow&&a.last!==1)){a.last=grown;const q=a.c.getContext('2d');q.setTransform(1,0,0,1,0,0);q.clearRect(0,0,a.c.width,a.c.height);q.save();a.draw(q,a.w,a.h,grown);q.restore()}
      /* stop-motion: pieces move 12 times a second, like paper */
      const tt=look==='scrapbook'?Math.floor(raw*12)/12:raw,u=Math.min(1,tt/.22),e=1-(1-u)**3;let s=1,dy=0,al=1,r=a.r;
      if(a.enter==='pop'){s=1.35-.35*e;al=Math.min(1,u*3)}else if(a.enter==='drop'){dy=(1-e)*-70;al=Math.min(1,u*2)}else if(a.enter==='fade')al=e;else if(a.enter==='stamp'){s=2-e;al=Math.min(1,u*2)}else if(a.enter==='flash')al=1;
      if(look==='scrapbook'&&!a.quick)r+=Math.sin(Math.floor(t*4)*2.1+n)*.007;
      g.save();g.globalAlpha=al;g.translate(a.x,a.y+dy);g.rotate(r);g.scale(s,s);
      if(a.zoom){const z=1+.07*Math.min(1,t/dur),zw=a.w/z,zh=a.h/z;g.drawImage(a.c,(a.w-zw)/2,(a.h-zh)/2,zw,zh,-a.w/2,-a.h/2,a.w,a.h)}else g.drawImage(a.c,-a.w/2,-a.h/2);
      if(a.enter==='flash'&&u<1){g.globalAlpha=(1-e)*.9;g.fillStyle='#fff';g.fillRect(-a.w/2,-a.h/2,a.w,a.h)}
      g.restore();
    }
  };
}
/* ---------- reel: 1080x1920 mp4, made on the device ---------- */
async function reelConfig(){
  if(!('VideoEncoder' in window)||!('VideoFrame' in window))return null;
  for(const codec of ['avc1.640028','avc1.4d0028','avc1.42e028']){const c={codec,width:1080,height:1920,bitrate:9e6,framerate:30};try{if((await VideoEncoder.isConfigSupported(c)).supported)return c}catch(e){}}
  return null;
}
let bunny=null;
const getBunny=()=>bunny||(bunny=(async()=>{
  const M=await import('./lib/mediabunny.min.mjs');
  return M;
})().catch(e=>{bunny=null;throw e}));
/* older iPhones can't make AAC sound themselves, so they get a small encoder */
let sound=null;
const canSound=M=>sound||(sound=setSound(M).catch(e=>{sound=null;throw e}));
async function setSound(M){
  if(await M.canEncodeAudio('aac',{numberOfChannels:2,sampleRate:48000,bitrate:128000}))return;
  window.Mediabunny=M;window[Symbol.for('@mediabunny/aac-encoder:workerUrl')]=new URL('lib/mediabunny-aac-encoder.worker.js',location.href).href;
  await new Promise((res,rej)=>{const s=document.createElement('script');s.src='lib/mediabunny-aac-encoder.min.js';s.onload=res;s.onerror=()=>rej(Error('sound'));document.head.append(s)});
  MediabunnyAacEncoder.registerAacEncoder();
}
async function reel(look,pages,S,cfg,tick,stopped,track){
  const H=1920,fps=30,M=await getBunny();if(track)await canSound(M);
  const c=canvas(W,H),g=c.getContext('2d'),clips=p=>p.type==='part'?p.photos.filter(q=>q.clip):[],secs=p=>clips(p).length?Math.max(2.2,Math.min(3.6,Math.max(...clips(p).map(q=>q.clip.room())))):p.type==='journey'?p.secs||Math.min(8,1.8+(p.stops.length-1)*1.5):p.type==='cover'?2.6:p.type==='awards'?1.4+S.awards.length*.7:p.type==='end'?2.4:p.photos.length>1?2.6:2.2;
  /* with music, every page lasts a whole number of beats, so it changes on the beat */
  const beat=track&&track.bpm?60/track.bpm:0,unit=beat?beat*(beat<.62?2:1):0,ends=[];let sum=0;
  for(const p of pages){const s=secs(p);sum+=unit?Math.max(1,Math.round(s/unit))*unit:s;ends.push(Math.round(sum*fps))}
  const total=ends[ends.length-1],out=new M.Output({format:new M.Mp4OutputFormat({fastStart:'in-memory'}),target:new M.BufferTarget()}),vid=new M.EncodedVideoPacketSource('avc');out.addVideoTrack(vid,{frameRate:fps});
  const aud=track?new M.AudioBufferSource({codec:'aac',bitrate:128000}):null;if(aud)out.addAudioTrack(aud);
  await out.start();let bad=null,adding=Promise.resolve();
  if(aud){await aud.add(await TlogMusic.mix(track,total/fps));aud.close()}
  const enc=new VideoEncoder({output:(k,meta)=>{adding=adding.then(()=>vid.add(M.EncodedPacket.fromEncodedChunk(k),meta)).catch(e=>bad=e)},error:e=>bad=e});enc.configure(cfg);
  let n=0,prev=null,done=false;
  try{for(const [pi,p] of pages.entries()){const frames=ends[pi]-n,draw=moving(look,p,H,S),C=clips(p);let every=1,spent=0,steps=0;
    for(let i=0;i<frames;i++){
      if(bad)throw bad;if(stopped())return null;
      const t=i/fps;
      /* step each clip to this moment; slower phones use every second frame */
      if(C.length&&i%every===0){const t0=performance.now();for(const q of C)q.live=await q.clip.at(t);spent+=performance.now()-t0;if(++steps===8&&spent/8>45)every=2}
      if(LOOKS[look].push&&prev&&i<9){const e=1-(1-i/9)**3;g.drawImage(prev,-W*e,0);g.save();g.translate(W*(1-e),0);draw(g,Math.max(t,.6),frames/fps);g.restore()}else draw(g,LOOKS[look].push&&prev?t+.6:t,frames/fps);
      const f=new VideoFrame(c,{timestamp:Math.round(n*1e6/fps),duration:Math.round(1e6/fps)});enc.encode(f,{keyFrame:n%60===0});f.close();n++;
      while(enc.encodeQueueSize>4)await new Promise(r=>setTimeout(r,4));
      if(n%5===0){tick(n/total);await new Promise(r=>setTimeout(r,0))}
    }
    for(const q of C)q.live=null;
    prev=canvas(W,H);prev.getContext('2d').drawImage(c,0,0);
  }
  await enc.flush();await adding;if(bad)throw bad;vid.close();await out.finalize();done=true;return new Blob([out.target.buffer],{type:'video/mp4'})}
  finally{for(const p of pages)for(const q of p.photos)q.live=null;if(enc.state!=='closed')enc.close();if(!done)out.cancel().catch(()=>{})}
}
/* ============ Route page: a soft little map in the look's own style, with a small vehicle moving between the stops ============ */
const MAPS={
  soft:{paper:'#f7f1e5',sea:'#d9e8eb',halo:'#e8f2f3',land:'#f4ecd6',coast:'#cdbd96',river:'#b3d0da',border:'rgba(150,120,90,.4)',net:'rgba(120,96,70,.2)',ink:'#4a3f35',accent:'#c4673a',line:'#c4673a',title:'ser',kick:'note',frame:'soft',grain:.12},
  kraft:{paper:'#d8be92',sea:'#c3d3cd',halo:'#d3e0da',land:'#f1e3c0',coast:'#8c6a3e',river:'#9db8bd',border:'rgba(110,80,45,.45)',net:'rgba(90,64,34,.2)',ink:'#3b2a17',accent:'#b0294b',line:'#b0294b',title:'note',kick:'pen',frame:'tape',grain:.3},
  news:{paper:'#ece8de',sea:'#dedbd2',halo:'#e7e4dc',land:'#faf8f2',coast:'#555',river:'#c3c8c9',border:'rgba(60,60,60,.45)',net:'rgba(40,40,40,.18)',ink:'#1c1c1c',accent:'#8a1c1c',line:'#8a1c1c',title:'bod',kick:'news',frame:'rule',grain:.2},
  night:{paper:'#0f1629',sea:'#17233f',halo:'#1d2d50',land:'#2a3552',coast:'#d8b45a',river:'#3d5886',border:'rgba(216,180,90,.35)',net:'rgba(240,220,170,.16)',ink:'#f1e6c8',accent:'#f2c14e',line:'#f2c14e',title:'sign',kick:'sans',frame:'gold',grain:.1},
  poster:{paper:'#f2d9a8',sea:'#e8c88f',halo:'#efd7a6',land:'#f9ebc9',coast:'#a3341f',river:'#d9a46a',border:'rgba(163,52,31,.4)',net:'rgba(120,50,30,.18)',ink:'#4b1d12',accent:'#c43a1f',line:'#c43a1f',title:'paint',kick:'note',frame:'double',grain:.22},
  royal:{paper:'#5a1426',sea:'#6a2236',halo:'#7a2d44',land:'#f0d9a0',coast:'#c89b3c',river:'#b78b9a',border:'rgba(120,70,30,.4)',net:'rgba(100,60,20,.22)',ink:'#f6e3b4',accent:'#e6b84a',line:'#8a1c3c',title:'head',kick:'ser',frame:'double',grain:.15},
  board:{paper:'#1d4a93',sea:'#2a62b8',halo:'#3a74c8',land:'#eef3fa',coast:'#ffffff',river:'#9ec0ea',border:'rgba(30,74,147,.35)',net:'rgba(30,74,147,.2)',ink:'#ffffff',accent:'#ffd21f',line:'#d7261e',title:'sign',kick:'sans',frame:'double',grain:.06}};
const MAPOF={sketchbook:'soft',oneline:'soft',magazine:'soft',gallery:'soft',bigtype:'soft',daylight:'soft',routemap:'soft',stamps:'poster',scrapbook:'kraft',front:'news',novel:'news',cinema:'night',film:'night',filmi:'poster',jharokha:'royal',station:'board'};
const J_WORD={flight:'By air',train:'By train',bus:'By bus',car:'By car',scooter:'By scooter',walk:'On foot'};
const rr=(g,x,y,w,h,r)=>{g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()};
/* small vehicles seen from above, facing right, so they can turn to any heading; light bodies, thin outlines */
const SPRITE={
  flight:(g,c,ink)=>{g.fillStyle='#fff';g.strokeStyle=ink;g.lineWidth=3;g.lineJoin='round';
    g.beginPath();g.ellipse(0,0,58,10,0,0,7);g.fill();g.stroke();
    for(const s of [-1,1]){g.beginPath();g.moveTo(6,s*9);g.lineTo(-24,s*56);g.lineTo(-8,s*56);g.lineTo(26,s*9);g.closePath();g.fill();g.stroke();
      g.beginPath();g.moveTo(-40,s*5);g.lineTo(-56,s*22);g.lineTo(-46,s*22);g.lineTo(-26,s*5);g.closePath();g.fill();g.stroke()}
    g.fillStyle=c;g.beginPath();g.ellipse(38,0,9,5,0,0,7);g.fill()},
  train:(g,c,ink)=>{g.strokeStyle=ink;g.lineWidth=3;g.lineJoin='round';
    for(const x of [-76,-4,68]){g.fillStyle=x===68?c:'#fff';rr(g,x-33,-15,x===68?72:66,30,10);g.fill();g.stroke();
      g.fillStyle=x===68?'#fff':c;g.globalAlpha=.85;for(let k=0;k<3;k++)g.fillRect(x-24+k*20,-6,12,12);g.globalAlpha=1}},
  bus:(g,c,ink)=>{g.strokeStyle=ink;g.lineWidth=3;g.lineJoin='round';g.fillStyle=c;rr(g,-54,-20,108,40,10);g.fill();g.stroke();
    g.fillStyle='#fff';for(let k=0;k<4;k++)g.fillRect(-42+k*20,-12,14,24);g.fillStyle='#d6ecff';g.fillRect(40,-14,10,28)},
  scooter:(g,c,ink)=>{g.strokeStyle=ink;g.lineWidth=3;g.lineJoin='round';g.fillStyle=c;rr(g,-30,-9,60,18,9);g.fill();g.stroke();g.fillStyle='#fff';g.beginPath();g.arc(-2,0,10,0,7);g.fill();g.stroke();g.fillStyle=ink;g.fillRect(24,-12,5,24)},
  walk:(g,c,ink)=>{g.strokeStyle=ink;g.lineWidth=3;g.fillStyle=c;g.beginPath();g.ellipse(0,0,10,22,0,0,7);g.fill();g.stroke();g.fillStyle='#fff';g.beginPath();g.arc(4,0,11,0,7);g.fill();g.stroke()},
  car:(g,c,ink)=>{g.strokeStyle=ink;g.lineWidth=3;g.lineJoin='round';g.fillStyle=c;rr(g,-34,-16,68,32,12);g.fill();g.stroke();
    g.fillStyle='#fff';rr(g,-12,-11,22,22,6);g.fill();g.fillStyle='#d6ecff';g.fillRect(14,-12,10,24)}};
const ease3=u=>u<.5?4*u**3:1-(-2*u+2)**3/2;
const clamp01=u=>Math.max(0,Math.min(1,u));
/* even spacing along a wandering line, then a gentle smoothing */
function resample(pts,n){
  for(let r=0;r<2;r++){const o=[pts[0]];for(let i=0;i+1<pts.length;i++){const a=pts[i],b=pts[i+1];o.push({x:a.x*.75+b.x*.25,y:a.y*.75+b.y*.25},{x:a.x*.25+b.x*.75,y:a.y*.25+b.y*.75})}o.push(pts[pts.length-1]);pts=o}
  const cum=[0];for(let i=1;i<pts.length;i++)cum.push(cum[i-1]+Math.hypot(pts[i].x-pts[i-1].x,pts[i].y-pts[i-1].y));
  const out=[],T=cum[cum.length-1];let j=0;
  for(let i=0;i<=n;i++){const d=T*i/n;while(j<pts.length-2&&cum[j+1]<d)j++;const q=pts[j],r=pts[j+1],t=cum[j+1]>cum[j]?(d-cum[j])/(cum[j+1]-cum[j]):0;out.push({x:q.x+(r.x-q.x)*t,y:q.y+(r.y-q.y)*t})}
  return out;
}
/* text on a colour: dark ink on light, light ink on dark */
const ink2=t=>t.land.length===7&&parseInt(t.land.slice(1,3),16)+parseInt(t.land.slice(3,5),16)+parseInt(t.land.slice(5,7),16)>420?'#2d261f':'#f4ead0';
function journeyBuild(p,H,look){
  const th=MAPS[MAPOF[look]||'soft'],top=350,bot=H-330,mx=64,mw=W-2*mx,mh=bot-top,{la0,la1,ln0,ln1}=p.box,k=Math.cos((la0+la1)/2*Math.PI/180);
  const sc=Math.min(mw/((ln1-ln0)*k),mh/(la1-la0)),ox=mx+(mw-(ln1-ln0)*k*sc)/2,oy=top+(mh-(la1-la0)*sc)/2;
  const pt=(la,ln)=>({x:ox+(ln-ln0)*k*sc,y:oy+(la1-la)*sc}),P=p.stops.map(s=>pt(s.lat,s.lng));
  /* each leg is a list of points: a flight arcs through the air, a train or bus follows the real line when we have it */
  const legs=[];
  for(let i=0;i+1<P.length;i++){
    const a=P[i],b=P[i+1],mode=p.modes[i],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)||1,nx=-dy/len,ny=dx/len,side=ny>0?-1:1;let pts=[];
    const real=p.paths&&p.paths[i];
    if(real&&real.length>1&&mode!=='flight')pts=resample(real.map(q=>pt(q[0],q[1])),160);
    else for(let j=0;j<=160;j++){const t=j/160;let off=0;
      if(mode==='flight')off=side*Math.min(.26,.1+len/6000)*len*Math.sin(Math.PI*t);
      else off=len*(.02*Math.sin(Math.PI*t*2+i)+.01*Math.sin(Math.PI*t*5+i*2))*Math.sin(Math.PI*t)**.5;
      pts.push({x:a.x+dx*t+nx*off,y:a.y+dy*t+ny*off})}
    let px=0;for(let j=1;j<pts.length;j++)px+=Math.hypot(pts[j].x-pts[j-1].x,pts[j].y-pts[j-1].y);
    legs.push({pts,mode,km:p.km[i],px,real:!!real&&mode!=='flight'});
  }
  const maxPx=Math.max(...legs.map(l=>l.px)),wt=legs.map(l=>.6+l.px/maxPx),sum=wt.reduce((a,b)=>a+b,0);let at=0;
  legs.forEach((l,i)=>{l.s=at/sum;at+=wt[i];l.e=at/sum;l.move=i===legs.length-1?1:.84});
  /* ---- the map, drawn once ---- */
  const base=canvas(W,H),b=base.getContext('2d'),geo=p.geo||{};
  b.fillStyle=th.paper;b.fillRect(0,0,W,H);grain(b,0,0,W,H,th.grain);
  b.save();rr(b,mx,top,mw,mh,th.frame==='rule'?4:28);b.clip();b.fillStyle=th.sea;b.fillRect(mx,top,mw,mh);
  const X=(lo)=>ox+(lo-ln0)*k*sc,Y=(la)=>oy+(la1-la)*sc,vis=[mx-80,top-80,mx+mw+80,bot+80];
  const rings=(L,fn)=>{if(!L)return;for(const r of L){let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(let i=0;i<r.length;i+=2){const x=X(r[i]),y=Y(r[i+1]);if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
    if(x1<vis[0]||x0>vis[2]||y1<vis[1]||y0>vis[3])continue;fn(r)}};
  const trace1=r=>{b.moveTo(X(r[0]),Y(r[1]));for(let i=2;i<r.length;i+=2)b.lineTo(X(r[i]),Y(r[i+1]))};
  const land=new Path2D();rings(p.local&&geo.coast?geo.coast:geo.land,r=>{land.moveTo(X(r[0]),Y(r[1]));for(let i=2;i<r.length;i+=2)land.lineTo(X(r[i]),Y(r[i+1]));land.closePath()});
  b.lineJoin='round';b.strokeStyle=th.halo;b.lineWidth=26;b.globalAlpha=.55;b.stroke(land);b.lineWidth=12;b.globalAlpha=.9;b.stroke(land);b.globalAlpha=1;
  b.fillStyle=th.land;b.fill(land,'evenodd');grain(b,mx,top,mw,mh,th.grain*.6);
  b.save();b.clip(land,'evenodd');
  b.strokeStyle=th.river;b.lineWidth=3;b.lineCap='round';rings(geo.rivers,r=>{b.beginPath();trace1(r);b.stroke()});
  b.setLineDash([2,7]);b.strokeStyle=th.border;b.lineWidth=2.5;rings(geo.borders,r=>{b.beginPath();trace1(r);b.stroke()});b.setLineDash([]);
  /* the real lines under the route, faint */
  b.strokeStyle=th.net;b.lineWidth=1.6;rings(geo.road,r=>{b.beginPath();trace1(r);b.stroke()});
  b.lineWidth=2.4;b.setLineDash([9,6]);rings(geo.rail,r=>{b.beginPath();trace1(r);b.stroke()});b.setLineDash([]);
  b.restore();
  b.strokeStyle=th.coast;b.lineWidth=2.4;b.globalAlpha=.9;b.stroke(land);b.globalAlpha=1;
  b.restore();

  /* around-town extras: a few soft drawings of the landscape and the names of nearby places */
  if(p.local){
    const r=rnd(11+p.stops.length*7),words=(p.words||'').toLowerCase(),has=re=>re.test(words),placed=P.map(q=>[q.x,q.y,130]);
    const sea=has(/beach|sea|coast|ocean|surf|island|boat|sunset|shack|goa|kerala|konkan|andaman|lakshadweep/),draws={
      palm:(g)=>{g.beginPath();g.moveTo(0,30);g.quadraticCurveTo(6,6,0,-18);g.stroke();for(const a of [-2.6,-2,-1.2,-.5]){g.beginPath();g.moveTo(0,-18);g.quadraticCurveTo(Math.cos(a)*18,-18+Math.sin(a)*16-8,Math.cos(a)*34,-18+Math.sin(a)*8+12);g.stroke()}},
      hill:(g)=>{g.beginPath();g.moveTo(-34,20);g.lineTo(-8,-20);g.lineTo(8,2);g.lineTo(20,-12);g.lineTo(40,20);g.stroke();g.beginPath();g.moveTo(-8,-20);g.lineTo(-14,-8);g.lineTo(-4,-10);g.stroke()},
      house:(g)=>{g.beginPath();g.moveTo(-22,22);g.lineTo(-22,-4);g.arc(0,-4,22,Math.PI,0);g.lineTo(22,22);g.closePath();g.stroke();g.beginPath();g.moveTo(0,-26);g.lineTo(0,-38);g.stroke();g.beginPath();g.arc(0,12,7,Math.PI,0);g.lineTo(7,22);g.lineTo(-7,22);g.closePath();g.stroke()},
      wave:(g)=>{for(const y of [0,14]){g.beginPath();g.moveTo(-30,y);for(let i=0;i<4;i++)g.quadraticCurveTo(-30+i*15+4,y-10,-30+i*15+8,y);g.stroke()}},
      boat:(g)=>{g.beginPath();g.moveTo(-24,6);g.lineTo(24,6);g.lineTo(14,20);g.lineTo(-14,20);g.closePath();g.stroke();g.beginPath();g.moveTo(0,4);g.lineTo(0,-28);g.lineTo(18,0);g.closePath();g.stroke()}};
    const want=[['wave',sea?6:3,0],['boat',has(/boat|cruise|dolphin|ferry|sail/)?2:1,0],['palm',sea?7:2,1],['hill',has(/hill|mountain|trek|fort|waterfall|ghat|valley/)?4:2,1],['house',has(/temple|church|fort|mandir|cathedral|basilica|mosque|palace|dargah|chapel/)?3:0,1]];
    b.save();rr(b,mx,top,mw,mh,10);b.clip();b.strokeStyle=th.coast;b.lineWidth=3.2;b.lineCap='round';b.lineJoin='round';b.globalAlpha=.75;
    for(const [name,n,onLand] of want)for(let k=0;k<n;k++)for(let tries=0;tries<80;tries++){
      const x=mx+90+r()*(mw-180),y=top+90+r()*(mh-180);
      if(b.isPointInPath(land,x,y,'evenodd')!==!!onLand)continue;if(placed.some(([a,c,d])=>Math.hypot(a-x,c-y)<d))continue;
      placed.push([x,y,95]);b.save();b.translate(x,y);b.scale(.85,.85);draws[name](b);b.restore();break}
    b.restore();
    /* nearby places, small and quiet */
    const names=p.labelsIn?p.labelsIn(la1-(bot-oy)/sc,la1+(oy-top)/sc,ln0-(ox-mx)/(k*sc),ln0+(mx+mw-ox)/(k*sc)):[],used=P.map(q=>[q.x,q.y,150]);let shown=0;
    b.fillStyle=th.ink;b.textAlign='center';
    for(const [nm,la,ln] of names){if(shown>=7)break;const q=pt(la,ln);if(q.x<mx+110||q.x>mx+mw-110||q.y<top+60||q.y>bot-60)continue;if(used.some(([a,c,d])=>Math.hypot(a-q.x,c-q.y)<d))continue;
      used.push([q.x,q.y,200]);shown++;b.globalAlpha=.5;b.beginPath();b.arc(q.x,q.y,4.5,0,7);b.fillStyle=th.ink;b.fill();b.font=F.note(32);b.fillText(nm,q.x,q.y-12);b.globalAlpha=1}
  }
  /* frame */
  const fr=th.frame;
  if(fr==='tape'){b.strokeStyle='rgba(60,40,20,.5)';b.lineWidth=3;rr(b,mx,top,mw,mh,10);b.stroke();for(const [x,y,r] of [[mx+30,top+6,-.5],[mx+mw-30,top+6,.5],[mx+30,bot-6,.5],[mx+mw-30,bot-6,-.5]]){b.save();b.translate(x,y);b.rotate(r);b.fillStyle='rgba(247,226,150,.82)';b.fillRect(-60,-18,120,36);b.restore()}}
  else if(fr==='double'||fr==='gold'){b.strokeStyle=th.accent;b.lineWidth=fr==='gold'?3:6;rr(b,mx,top,mw,mh,fr==='gold'?10:6);b.stroke();if(fr==='double'){b.lineWidth=2;rr(b,mx+12,top+12,mw-24,mh-24,4);b.stroke()}}
  else if(fr==='rule'){b.strokeStyle=th.ink;b.lineWidth=5;b.strokeRect(mx,top,mw,mh);b.lineWidth=1.5;b.strokeRect(mx+9,top+9,mw-18,mh-18)}
  else{b.strokeStyle=th.ink;b.globalAlpha=.55;b.lineWidth=3;rr(b,mx,top,mw,mh,28);b.stroke();b.globalAlpha=1}
  /* a tiny compass */
  b.save();b.translate(mx+mw-60,top+64);b.strokeStyle=th.ink;b.fillStyle=th.accent;b.globalAlpha=.8;b.lineWidth=2.5;b.beginPath();b.moveTo(0,-26);b.lineTo(8,6);b.lineTo(0,0);b.lineTo(-8,6);b.closePath();b.fill();b.stroke();b.fillStyle=th.ink;b.font=F.sans(22);b.textAlign='center';b.fillText('N',0,30);b.restore();
  /* heading */
  const first=p.stops[0].name||'Start',last=p.stops[p.stops.length-1].name||'Finish',title=p.title||(p.stops.length>2&&first===last?first+' and back':first+' to '+last),TT=th.title==='sign'||th.title==='bod'||th.title==='head'?title.toUpperCase():title;
  b.textAlign='center';b.fillStyle=th.accent;b.font=F[th.kick](th.kick==='note'||th.kick==='pen'?56:34);b.fillText(p.kicker||'The route',W/2,126);
  let s=th.title==='ser'?150:th.title==='note'?140:120;for(;s>56;s-=4){pen.font=F[th.title](s);if(pen.measureText(TT).width<=W-140)break}
  b.fillStyle=th.ink;b.font=F[th.title](s);b.fillText(TT,W/2,126+s*.92+10);
  b.font=F.note(44);b.globalAlpha=.7;b.fillText(p.sub||'',W/2,top-30);b.globalAlpha=1;
  /* little facts under the map */
  if(p.chips&&p.chips.length){const cw=(mw-18*(p.chips.length-1))/p.chips.length;p.chips.forEach((c,i)=>{const x=mx+i*(cw+18),y=H-148;b.fillStyle=th.land;b.globalAlpha=.92;rr(b,x,y,cw,64,32);b.fill();b.globalAlpha=1;b.strokeStyle=th.coast;b.lineWidth=2;b.stroke();b.fillStyle=ink2(th);b.font=F.sansb(27);b.textAlign='center';b.fillText(c,x+cw/2,y+42)})}
  const total=legs.reduce((a,l)=>a+l.km,0);
  const trace=(g,l,f,from=0)=>{const n=l.pts.length-1,x=f*n,i=Math.floor(x);g.beginPath();const s0=Math.floor(from*n);g.moveTo(l.pts[s0].x,l.pts[s0].y);for(let j=s0+1;j<=i;j++)g.lineTo(l.pts[j].x,l.pts[j].y);if(i<n&&x>i){const q=l.pts[i],r=l.pts[i+1],t=x-i;g.lineTo(q.x+(r.x-q.x)*t,q.y+(r.y-q.y)*t)}};
  const at1=(l,f)=>{const n=l.pts.length-1,x=Math.min(n-.001,f*n),i=Math.floor(x),t=x-i,q=l.pts[i],r=l.pts[Math.min(n,i+1)],q2=l.pts[Math.max(0,i-3)],r2=l.pts[Math.min(n,i+4)];return {x:q.x+(r.x-q.x)*t,y:q.y+(r.y-q.y)*t,a:Math.atan2(r2.y-q2.y,r2.x-q2.x)}};
  /* the route: planned part is faint dots, the part travelled is a soft solid line */
  const route=(g,l,f,faint)=>{g.save();g.lineCap='round';g.lineJoin='round';
    if(faint){g.globalAlpha=.55;g.strokeStyle=th.line;g.lineWidth=4;g.setLineDash([1,14]);trace(g,l,1);g.stroke()}
    else{g.strokeStyle=th.line;g.globalAlpha=.9;
      if(l.mode==='flight'){g.lineWidth=4;g.setLineDash([2,12]);trace(g,l,f);g.stroke()}
      else if(l.mode==='train'){g.lineWidth=6;trace(g,l,f);g.stroke();g.strokeStyle=th.paper;g.globalAlpha=.9;g.lineWidth=3;g.setLineDash([3,10]);g.lineCap='butt';trace(g,l,f);g.stroke()}
      else{g.lineWidth=6;trace(g,l,f);g.stroke();g.strokeStyle=th.paper;g.lineWidth=1.6;g.globalAlpha=.9;g.setLineDash([8,8]);trace(g,l,f);g.stroke()}}
    g.restore()};
  const lab=name=>{const cut=p.local?12:16,nm=name.length>cut?name.slice(0,cut-1)+'…':name;return th.title==='sign'||th.title==='bod'||th.title==='head'||th.title==='paint'?nm.toUpperCase():nm},lfont=()=>th.title==='ser'||th.title==='note'?F[th.title](p.local?42:50):F.sansb(p.local?28:32);
  const pin=(g,q,name,date,up,age,no)=>{if(age<=0)return;const z=Math.min(1,age/.3),e=1+.35*Math.sin(z*Math.PI)*(1-z);
    g.save();g.translate(q.x,q.y);
    if(age<1.1){g.globalAlpha=(1-age/1.1)*.6;g.strokeStyle=th.accent;g.lineWidth=3;g.beginPath();g.arc(0,0,10+age*46,0,7);g.stroke();g.globalAlpha=1}
    g.scale(z*e,z*e);g.fillStyle=th.paper;g.strokeStyle=th.accent;g.lineWidth=4;g.beginPath();g.arc(0,0,p.local?16:11,0,7);g.fill();g.stroke();g.fillStyle=th.accent;if(p.local&&no){g.font=F.sansb(22);g.textAlign='center';g.fillText(no,0,8)}else{g.beginPath();g.arc(0,0,4.5,0,7);g.fill()}g.restore();
    if(!up){return}const fsz=p.local?30:46;g.save();g.globalAlpha=z;g.textAlign='center';g.lineJoin='round';const u=lab(name);if(up.lead){g.strokeStyle=th.accent;g.globalAlpha=z*.6;g.lineWidth=2;g.beginPath();g.moveTo(q.x,q.y);g.lineTo(up.x,up.y+(up.y<q.y?6:-fsz));g.stroke();g.globalAlpha=z}
    g.font=lfont();const x=up.x,y=up.y;
    g.strokeStyle=th.land;g.lineWidth=9;g.globalAlpha=z*.9;g.strokeText(u,x,y);g.globalAlpha=z;g.fillStyle=ink2(th);g.fillText(u,x,y);
    if(date){g.font=F.note(p.local?30:34);g.strokeText(date,x,y+up.dy);g.fillStyle=th.line;g.fillText(date,x,y+up.dy)}g.restore()};
  /* name labels: try above, below, right, left, and take the first spot that does not sit on another label or pin */
  const ups=[],boxes=[];
  P.forEach((q,i)=>{pen.font=lfont();const nm=lab(p.stops[i].name||'Stop '+(i+1)),w=Math.max(pen.measureText(nm).width,p.stops[i].date?(pen.font=F.note(p.local?30:34),pen.measureText(p.stops[i].date).width):0)+14,fs=p.local?30:46,dh=p.local?-32:-36;
    const cand=[];
    for(const e of [0,50,100]){
      cand.push({x:q.x,y:q.y-26-e,dy:dh,lead:e>0,r:[q.x-w/2,q.y-26-e-fs-44,w,fs+50]},{x:q.x,y:q.y+52+e,dy:34,lead:e>0,r:[q.x-w/2,q.y+52+e-fs,w,fs+46]},
        {x:q.x+22+w/2+e,y:q.y+8,dy:34,lead:e>0,r:[q.x+22+e,q.y+8-fs,w,fs+46]},{x:q.x-22-w/2-e,y:q.y+8,dy:34,lead:e>0,r:[q.x-22-w-e,q.y+8-fs,w,fs+46]})}
    const ok=c=>{const [x,y,ww,hh]=c.r;if(x<mx+8||x+ww>mx+mw-8||y<top+8||y+hh>bot-8)return false;if(boxes.some(([a,b,cw,ch])=>x<a+cw&&x+ww>a&&y<b+ch&&y+hh>b))return false;return !P.some((o,j)=>j!==i&&o.x>x-16&&o.x<x+ww+16&&o.y>y-16&&o.y<y+hh+16)};
    const pick=cand.find(ok);if(pick){boxes.push(pick.r);ups.push(pick)}else ups.push(null)});
  const where=u=>{let i=legs.findIndex(l=>u<=l.e);if(i<0)i=legs.length-1;const l=legs[i],f=ease3(clamp01((u-l.s)/((l.e-l.s)*l.move)));return {i,l,f}};
  /* the photo from a stop pops out beside its pin for a moment */
  const polaroid=(g,q,st,age,hold)=>{const im=st.pic&&st.pic.img;if(!im||age<=0)return;const out=hold?0:Math.max(0,(age-2.3)/.5);if(out>=1)return;
    const z=Math.min(1,age/.35),e=1-(1-z)**3,sx=q.x>W/2?-1:1,cx=Math.min(mx+mw-100,Math.max(mx+100,q.x+sx*125)),cy=Math.min(bot-120,Math.max(top+120,q.y-36)),w=170,h=200;
    g.save();g.globalAlpha=(1-out)*Math.min(1,z*2);g.translate(cx,cy);g.rotate(sx*.07+(1-e)*sx*.3);const k=(.6+.4*e)*(1-out*.3);g.scale(k,k);
    g.shadowColor='rgba(0,0,0,.3)';g.shadowBlur=14;g.shadowOffsetY=6;g.fillStyle='#fff';g.fillRect(-w/2,-h/2,w,h);g.shadowColor='transparent';
    const m=Math.min(im.width||st.pic.w,im.height||st.pic.h),iw=im.width||st.pic.w,ih=im.height||st.pic.h;g.drawImage(im,(iw-m)/2,(ih-m)/2,m,m,-w/2+10,-h/2+10,w-20,w-20);
    g.fillStyle=ink2({land:'#ffffff'});g.font=F.note(30);g.textAlign='center';g.fillText(st.date||'',0,h/2-14);g.restore()};
  function draw(g,u,still,t=0){
    g.drawImage(base,0,0);
    let cur,f,ci=0;
    if(still){ci=legs.reduce((m,l,j)=>l.px>legs[m].px?j:m,0);cur=legs[ci];f=.5;legs.forEach(l=>route(g,l,1))}
    else{const w=where(u);cur=w.l;f=w.f;ci=w.i;legs.forEach((l,j)=>{if(j<w.i)route(g,l,1);else if(j===w.i){route(g,l,1,true);route(g,l,f)}else route(g,l,1,true)})}
    const secs=p.dur||5;
    P.forEach((q,i)=>{const reached=i===0?0:legs[i-1].s+(legs[i-1].e-legs[i-1].s)*legs[i-1].move;const age=still?9:i===0?Math.min(9,u*secs+.3):(u-reached)*secs;pin(g,q,p.stops[i].name||'Stop '+(i+1),p.stops[i].date,ups[i],age,i+1);if(p.local&&!still)polaroid(g,q,p.stops[i],age,false)});
    const v=at1(cur,f),fly=cur.mode==='flight'?Math.sin(Math.PI*f):0,bob=still?0:Math.sin(t*7)*1.4,sc2=.54*(1+.35*fly);
    g.save();g.translate(v.x,v.y+bob);g.rotate(v.a);g.scale(sc2,sc2);g.shadowColor='rgba(0,0,0,.28)';g.shadowBlur=10;g.shadowOffsetY=8+18*fly;SPRITE[cur.mode](g,th.accent,th.ink===th.paper?'#222':ink2({land:th.paper}));g.restore();
    const done=still?total:legs.reduce((a,l,j)=>a+(j<ci?l.km:j===ci?l.km*f:0),0);
    g.save();g.translate(mx+34,H-196+14);g.scale(.3,.3);g.shadowColor='rgba(0,0,0,.2)';g.shadowBlur=6;SPRITE[cur.mode](g,th.accent,ink2({land:th.paper}));g.restore();
    g.textAlign='left';g.fillStyle=th.accent;g.font=F.sans(40);g.fillText((J_WORD[cur.mode]||'').toUpperCase(),mx+96,H-181);
    g.textAlign='right';g.fillStyle=th.ink;g.font=F.sansb(46);g.fillText((done<10?String(Math.round(done*10)/10):Math.round(done).toLocaleString('en-IN'))+' km',W-mx,H-181);
    if(p.foot){g.textAlign='center';g.globalAlpha=.6;g.font=F.note(40);g.fillText(p.foot,W/2,H-46);g.globalAlpha=1}
  }
  return {H,look,draw};
}
const journeyOf=(p,H,look)=>p._j&&p._j.H===H&&p._j.look===look?p._j:(p._j=journeyBuild(p,H,look));
const journeyStill=(g,p,H,look)=>journeyOf(p,H,look).draw(g,1,true);
function journeyMoving(p,H,look){const j=journeyOf(p,H,look);return (g,t,dur)=>{p.dur=dur;j.draw(g,clamp01((t-.4)/Math.max(.5,dur-1)),false,t)}}
window.TlogLooks={LOOKS,W,still,moving,loadFonts,reel,reelConfig,canvas};
})();
