/* tlog keep: a tiny IndexedDB store, so pictures, settings and the made video survive the phone unloading this page. Stays on the device. */
(()=>{
const NAME='tlog-keep',STORE='kv';
let open=null;
const db=()=>open||(open=new Promise((res,rej)=>{
  if(!window.indexedDB)return rej(Error('no storage'));
  const r=indexedDB.open(NAME,1);
  r.onupgradeneeded=()=>r.result.createObjectStore(STORE);
  r.onsuccess=()=>{r.result.onclose=r.result.onversionchange=()=>{open=null};res(r.result)};
  r.onerror=()=>rej(r.error);r.onblocked=()=>rej(Error('blocked'));
}).catch(e=>{open=null;throw e}));
const run=(mode,fn)=>db().then(d=>new Promise((res,rej)=>{
  const t=d.transaction(STORE,mode),s=t.objectStore(STORE);let out;
  try{out=fn(s)}catch(e){try{t.abort()}catch(x){}return rej(e)}
  t.oncomplete=()=>res(out&&'result' in out?out.result:undefined);t.onerror=t.onabort=()=>rej(t.error||Error('storage'));
}));
window.TlogKeep={
  get:(k,ns='')=>run('readonly',s=>s.get(ns+k)),
  put:(k,v,ns='')=>run('readwrite',s=>s.put(v,ns+k)),
  del:(k,ns='')=>run('readwrite',s=>s.delete(ns+k)),
  /* every key that starts with the prefix */
  keys:(prefix='')=>run('readonly',s=>s.getAllKeys()).then(a=>(a||[]).filter(k=>String(k).startsWith(prefix))),
  /* forget everything with the prefix */
  clear:async(prefix='')=>{const ks=await TlogKeep.keys(prefix);if(ks.length)await run('readwrite',s=>{ks.forEach(k=>s.delete(k))})},
  /* ask the browser not to throw this away when the phone is short of space */
  persist:()=>{try{return navigator.storage&&navigator.storage.persist?navigator.storage.persist().catch(()=>false):Promise.resolve(false)}catch(e){return Promise.resolve(false)}},
  /* blob from a data: address, without fetch */
  blobOf:u=>{const m=/^data:([^;,]+)(;base64)?,(.*)$/.exec(u);if(!m)return null;const b=m[2]?atob(m[3]):decodeURIComponent(m[3]),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return new Blob([a],{type:m[1]})}
};
})();
