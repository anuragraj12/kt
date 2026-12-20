/* tlog music: ready-made beats, or a song file from the phone. Everything stays on the device. */
(()=>{
'use strict';
/* from: where the beat gets going, so a reel starts on the good part.
   sec: a full song with sections, laid out in bars: the reel picks which bars to play, so the drops land on the big moments */
const SECTIONS={intro:[0,4],build:[4,8],drop:[8,16],rest:[16,20],build2:[20,24],drop2:[24,32],outro:[32,36]},TAIL=2.5;
const BEATS={
  sunday:{name:'Sunday drive',bpm:98,bar:4,set:'Easy trip'},seaside:{name:'Seaside',bpm:104,bar:4,set:'Easy trip'},hills:{name:'Morning in the hills',bpm:80,bar:0,set:'Easy trip'},backwaters:{name:'Backwaters',bpm:82,bar:4,set:'Easy trip'},sunset:{name:'Sunset',bpm:88,bar:4,set:'Easy trip'},cloud:{name:'Cloud nine',bpm:108,bar:4,set:'Easy trip'},train:{name:'Slow train',bpm:92,bar:4,set:'Easy trip'},firefly:{name:'Fireflies',bpm:76,bar:4,set:'Easy trip'},
  story:{name:'Story groove (steady build)',bpm:120,bar:0,n:84,bars:21,sec:1,set:'Trending'},anthem:{name:'Year anthem (big drop)',bpm:128,bar:0,n:144,sec:1,set:'Trending'},cinema:{name:'Cinema trap',bpm:140,bar:0,n:144,sec:1,set:'Trending'},club:{name:'Club house',bpm:124,bar:0,n:144,sec:1,set:'Trending'},
  phonk:{name:'Phonk drift',bpm:130,bar:0,n:128,set:'Trending'},dembow:{name:'Reggaeton',bpm:96,bar:0,set:'Trending'},amapiano:{name:'Amapiano',bpm:112,bar:0,n:128,set:'Trending'},festival:{name:'Festival drop',bpm:128,bar:0,n:128,set:'Trending'},pop:{name:'Pop punch',bpm:118,bar:0,n:128,set:'Trending'},slowed:{name:'Slowed + reverb',bpm:70,bar:0,set:'Trending'},
  dhol:{name:'Dhol',bpm:100,bar:4,set:'Desi'},baraat:{name:'Baraat',bpm:112,bar:4,set:'Desi'},garba:{name:'Garba',bpm:132,bar:4,set:'Desi'},qawwali:{name:'Qawwali claps',bpm:108,bar:0,set:'Desi'},tabla:{name:'Tabla and sitar',bpm:88,bar:4,set:'Desi'},filmi:{name:'Filmi',bpm:118,bar:4,set:'Desi'},
  road:{name:'Road trip',bpm:112,bar:4,set:'Upbeat'},birthday:{name:'Birthday',bpm:124,bar:0,set:'Upbeat'},house:{name:'House party',bpm:124,bar:4,set:'Upbeat'},disco:{name:'Disco',bpm:116,bar:4,set:'Upbeat'},afro:{name:'Afro',bpm:106,bar:4,set:'Upbeat'},trap:{name:'Trap',bpm:140,bar:0,set:'Upbeat'},synthwave:{name:'Night drive',bpm:100,bar:4,set:'Upbeat'},
  chill:{name:'Chill',bpm:84,bar:4,set:'Calm'},lofi:{name:'Lo-fi',bpm:74,bar:4,set:'Calm'},campfire:{name:'Campfire guitar',bpm:92,bar:4,set:'Calm'},monsoon:{name:'Monsoon flute',bpm:76,bar:0,set:'Calm'},jazz:{name:'Jazz café',bpm:126,bar:4,set:'Calm'},
  soft:{name:'Soft piano',bpm:72,bar:0,set:'Emotional'},epic:{name:'Big film moment',bpm:88,bar:4,set:'Emotional'}
};
for(const [k,b] of Object.entries(BEATS)){b.url='music/'+k+'.mp3';b.from=b.bar*4*60/b.bpm;b.len=(b.n||64)*60/b.bpm}
const RATE=48000,decode=data=>new OfflineAudioContext(2,1,RATE).decodeAudioData(data);
const cache={};
async function beat(id){const b=BEATS[id];if(!cache[id])cache[id]=fetch(b.url).then(r=>{if(!r.ok)throw Error('music');return r.arrayBuffer()}).then(decode).catch(e=>{delete cache[id];throw e});return {...b,buffer:await cache[id],loop:true}}
/* tempo and first beat of a song: how well its loudness jumps line up with a steady pulse */
function pulse(buf){
  const hop=512,x=buf.getChannelData(0),a=Math.min(x.length,RATE*20)|0,off=Math.min(Math.max(0,x.length-RATE*60),(x.length*.2)|0),n=Math.floor(Math.min(RATE*60,x.length-off)/hop),e=new Float32Array(n);
  let low=0;for(let i=0;i<n;i++){let s=0;for(let j=0;j<hop;j++){const v=x[off+i*hop+j];low+=(v-low)*.03;s+=low*low*3+(v-low)*(v-low)*.6}e[i]=Math.log(1e-5+s/hop)}
  const f=new Float32Array(n);let m=0;for(let i=1;i<n;i++){f[i]=Math.max(0,e[i]-e[i-1]);m+=f[i]/n}for(let i=0;i<n;i++)f[i]-=m;
  const fr=RATE/hop;let best=0,bpm=0;
  for(let b=70;b<=150;b+=.25){let s=0;for(const k of [1,2,4]){const lag=fr*60/b*k,l=Math.floor(lag),w=lag-l;let c=0;for(let i=0;i+l+1<n;i++)c+=f[i]*(f[i+l]*(1-w)+f[i+l+1]*w);s+=c/(n-l)}s*=Math.exp(-.5*((Math.log2(b/108))/.75)**2);if(s>best){best=s;bpm=b}}
  if(!bpm)return null;
  const P=fr*60/bpm;let top=-1e9,ph=0;for(let p=0;p<P;p+=1){let s=0;for(let t=p;t<n-1;t+=P)s+=f[Math.round(t)]||0;if(s>top){top=s;ph=p}}
  return {bpm,first:((off+ph*hop)/RATE)%(60/bpm)};
}
async function own(file){
  let buffer;try{buffer=await decode(await file.arrayBuffer())}catch(e){throw Error('That file could not be opened. Try an MP3 or M4A song.')}
  if(buffer.duration<5)throw Error('That song is too short.');
  const p=pulse(buffer);return {name:file.name.replace(/\.[^.]+$/,'').slice(0,40),buffer,bpm:p?p.bpm:0,first:p?p.first:0,len:buffer.duration,from:0,url:URL.createObjectURL(file),loop:true};
}
/* start on a beat, so cuts and music agree */
const snap=(t,at)=>{if(!t.bpm||t.first===undefined)return at;const b=60/t.bpm;return Math.max(0,t.first+Math.round((at-t.first)/b)*b)};
/* an arrangement is a list of [fromBar,toBar] pieces of a sectioned song, played one after another */
function arrSeconds(t,arr){const bar=240/t.bpm,nb=t.bars||36;return arr.reduce((a,[f,e])=>a+(e-f)*bar+(e>=nb?TAIL:0),0)}
async function mix(t,seconds,arr){
  if(t.sec&&arr&&arr.length){
    const bar=240/t.bpm,nb=t.bars||36,c=new OfflineAudioContext(2,Math.ceil(seconds*RATE),RATE),m=c.createGain();m.connect(c.destination);let at=0;
    arr.forEach(([f,e],i)=>{
      const d=(e-f)*bar+(e>=nb?TAIL:0),s=c.createBufferSource(),g=c.createGain();s.buffer=t.buffer;s.connect(g).connect(m);
      g.gain.setValueAtTime(i?0:1,at);if(i)g.gain.linearRampToValueAtTime(1,at+.008);g.gain.setValueAtTime(1,at+d-.012);g.gain.linearRampToValueAtTime(0,at+d);
      s.start(at,f*bar,d);at+=d;
    });
    const end=Math.min(seconds,at),fade=Math.min(1.5,end/3);
    m.gain.setValueAtTime(1,Math.max(0,end-fade));m.gain.linearRampToValueAtTime(0,end);
    return c.startRendering();
  }
  const c=new OfflineAudioContext(2,Math.ceil(seconds*RATE),RATE),s=c.createBufferSource(),g=c.createGain(),fade=Math.min(1.2,seconds/4);
  s.buffer=t.buffer;s.loop=t.loop;s.loopEnd=Math.min(t.len,t.buffer.duration);s.connect(g).connect(c.destination);
  g.gain.setValueAtTime(0,0);g.gain.linearRampToValueAtTime(.95,.015);g.gain.setValueAtTime(.95,seconds-fade);g.gain.linearRampToValueAtTime(0,seconds);
  s.start(0,snap(t,t.from));return c.startRendering();
}
window.TlogMusic={BEATS,SECTIONS,beat,own,mix,arrSeconds,pulse,snap};
})();
