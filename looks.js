/* tlog looks: each look turns a story into pages made of separate pieces.
   The same pieces draw a still slide or move in a reel. Pieces may cross the edge of a slide, so a carousel reads as one long picture. */
(()=>{
'use strict';
const W=1080;
const rnd=seed=>()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c};
const deva=t=>/[ऀ-ॿ]/.test(t);
const F={sign:s=>`700 ${s}px Khand,sans-serif`,body:s=>`400 ${s}px Hind,sans-serif`,bold:s=>`600 ${s}px Hind,sans-serif`,hand:s=>`700 ${s}px Kalam,cursive`,
  head:s=>`400 ${s}px "Rozha One",serif`,paint:s=>`400 ${s}px "Yatra One",serif`,news:s=>`400 ${s}px Martel,serif`,stamp:s=>`400 ${s}px VT323,monospace`};
const TALL={sign:1.25,head:1.15,paint:1.1};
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
/* crop that keeps the faces in view; a clip being filmed shows its current frame (p.live) */
let used=null;
function cover(g,p,x,y,w,h,aim=.5,zoom=1){
  const k=Math.max(w/p.w,h/p.h)*zoom,sw=w/k,sh=h/k;let cx=.5,cy=.5;const fs=p.focus||p.faces||[];
  if(fs.length){const l=Math.min(...fs.map(f=>f.x)),r=Math.max(...fs.map(f=>f.x+f.w)),t=Math.min(...fs.map(f=>f.y)),b=Math.max(...fs.map(f=>f.y+f.h));cx=(l+r)/2;cy=(t+b)/2+.06}
  const c=(v,m)=>Math.max(0,Math.min(m,v));if(used&&p.clip)used.add(p);g.drawImage(p.live||p.img,c(cx*p.w-sw/2,p.w-sw),c(cy*p.h-sh*aim,p.h-sh),sw,sh,x,y,w,h);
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
      A.push(note(S.url,mid,z.b-150,960,170,1,{font:'bold',center:true,plain:true,size:50,seed:12}));A.push(sticker(st[0],150,z.b-330,190,-16));A.push(sticker(st[1],W-160,z.b-350,200,14));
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
    else{const t=fit(p.heading,'sign',W-120,300,220,90,.92),y=z.t+(tall?120:40);A.push(piece(W/2,y+t.h/2,W,t.h+20,0,g=>put(g,t,64,10,'#fff'),{enter:'drop'}));const h=430,y2=y+t.h+40;A.push(strip(y2,h));A.push(piece(W/2,y2+h/2,W-88,h-236,0,(g,w,hh)=>{g.fillStyle='#e9dcc6';round(g,0,0,w,hh,10);g.fill();const k=fit(S.tag,'hand',w-60,hh-20,58,30,1.2);put(g,k,w/2,(hh-k.h)/2,'#17150e','center')},{enter:'flash'}));const u=fit(S.url,'bold',W-130,110,50,30,1.2);A.push(piece(W/2,y2+h+90,W,u.h+20,0,g=>put(g,u,64,10,'#fff')))}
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
    else{let y=head(z.t-(tall?0:20));const t=fit(p.heading,'head',w0,360,230,90,.98);A.push(text(t,m,y+20,w0,red,'center',{enter:'stamp'}));y+=t.h+60;const k=fit(S.tag,'news',w0-80,260,62,34,1.4);A.push(text(k,m,y,w0,INK,'center'));y+=k.h+50;const u=fit(S.url,'sign',w0-60,120,66,34,1.1);A.push(piece(W/2,y+90,w0,u.h+70,0,(g,w,h)=>{g.fillStyle=INK;g.fillRect(0,0,w,h);put(g,u,w/2,35,'#fff','center')}))}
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
    else{const t=paint(p.heading,z.t+(tall?170:60),440,260,c[2]);A.push(t);const k=fit(S.tag,'bold',W-240,230,62,34,1.25);A.push(piece(mid,z.t+(tall?170:60)+t.textH+200,W-120,k.h+70,2,(g,w)=>{g.fillStyle='#17150e';g.fillRect(0,0,w,k.h+70);put(g,k,w/2,35,'#fff','center')},{enter:'drop'}));const u=fit(S.url,'bold',W-120,130,50,30,1.2);A.push(piece(mid,z.b-70,W,u.h+50,0,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);put(g,u,w/2,25,'#17150e','center')}))}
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
const LOOKS={scrapbook,filmi,film,front,station};

/* ---------- drawing ---------- */
function drawStill(g,a,dx=0){g.save();g.translate(a.x+dx,a.y);g.rotate(a.r);g.translate(-a.w/2,-a.h/2);a.draw(g,a.w,a.h);g.restore()}
const loadFonts=look=>Promise.all(LOOKS[look].fonts.flatMap(f=>['A','अ'].map(t=>document.fonts.load(F[f](40),t)))).catch(()=>{});
/* one still page; carousel pages also draw what spills over from their neighbours */
function still(g,look,pages,i,H,S,seam){
  const L=LOOKS[look];g.save();g.beginPath();g.rect(0,0,W,H);g.clip();L.bg(g,i,H,S,pages[i]);
  for(const j of seam&&look==='scrapbook'?[i-1,i,i+1]:[i]){if(!pages[j])continue;for(const a of L.page(pages[j],H,S)){const dx=(j-i)*W,r=Math.hypot(a.w,a.h)/2;if(a.x+dx+r>0&&a.x+dx-r<W)if(j===i||a.x<=20||a.x>=W-20)drawStill(g,a,dx)}}
  g.restore();
}
/* prepared pieces for one page of a reel; frame(t) draws the page t seconds in */
function moving(look,p,H,S){
  const L=LOOKS[look],bg=canvas(W,H);L.bg(bg.getContext('2d'),p.i,H,S,p);let at=0;
  const items=L.page(p,H,S).map(a=>{const c=canvas(a.w,a.h);used=new Set();a.draw(c.getContext('2d'),a.w,a.h);const it={...a,c,at,live:p.type==='part'&&used.size>0};used=null;if(a.enter!=='none')at+=a.quick?.045:.16;return it});
  const speed=at>1.1?1.1/at:1;
  return (g,t,dur)=>{
    g.drawImage(bg,0,0);
    for(const [n,a] of items.entries()){
      const raw=t-a.at*speed;if(a.enter!=='none'&&raw<0)continue;
      if(a.live){const q=a.c.getContext('2d');q.setTransform(1,0,0,1,0,0);q.clearRect(0,0,a.c.width,a.c.height);q.save();a.draw(q,a.w,a.h);q.restore()}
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
  const c=canvas(W,H),g=c.getContext('2d'),clips=p=>p.type==='part'?p.photos.filter(q=>q.clip):[],secs=p=>clips(p).length?Math.max(2.2,Math.min(3.6,Math.max(...clips(p).map(q=>q.clip.room())))):p.type==='cover'?2.6:p.type==='awards'?1.4+S.awards.length*.7:p.type==='end'?2.4:p.photos.length>1?2.6:2.2;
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
window.TlogLooks={LOOKS,W,still,moving,loadFonts,reel,reelConfig,canvas};
})();
