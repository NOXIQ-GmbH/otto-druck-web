export const OPENED_KEY='emi-2026-test-opened';
export const ITERATIONS=600000;
export const b64=bytes=>btoa(String.fromCharCode(...new Uint8Array(bytes)));
export const un64=s=>Uint8Array.from(atob(s),x=>x.charCodeAt(0));
export async function derive(password,salt){
  const raw=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',salt:un64(salt),hash:'SHA-256',iterations:ITERATIONS},raw,256));
}
export const importKey=bits=>crypto.subtle.importKey('raw',bits,'AES-GCM',false,['decrypt']);
export async function decipher(key,path,bytes){
  const a=new Uint8Array(bytes);
  return crypto.subtle.decrypt({name:'AES-GCM',iv:a.subarray(0,12),additionalData:new TextEncoder().encode(path),tagLength:128},key,a.subarray(12));
}
export function openedDoors(value){try{const arr=JSON.parse(value||'[]');return new Set(Array.isArray(arr)?arr.filter(n=>Number.isInteger(n)&&n>=1&&n<=24):[])}catch{return new Set()}}
export function doorPositions(mobile){
  const order=[17,16,3,15,6,14,18,13,23,7,10,2,20,12,11,22,5,19,8,9,1,4,21];
  const wide=[[0,0],[1,0],[2,0],[3,0],[4,0],[0,1],[1,1],[3,1],[4,1],[0,2],[1,2],[3,2],[4,2],[0,3],[1,3],[2,3],[3,3],[4,3],[0,4],[1,4],[2,4],[3,4],[4,4]];
  const tall=[[0,0],[1,0],[2,0],[3,0],[0,1],[1,1],[2,1],[3,1],[0,2],[3,2],[0,3],[3,3],[0,4],[1,4],[2,4],[3,4],[0,5],[1,5],[2,5],[3,5],[0,6],[1,6],[3,6]];
  const [cols,rows,slots]=mobile?[4,7,tall]:[5,5,wide];
  const r=order.map((day,i)=>{const [col,row]=slots[i],w=mobile?18.9+(i*3%4):14.4+(i*7%3),h=mobile?9.65+(i%3)*.51:13.9+(i%3)*.8;
    return {day,x:col*100/cols+(100/cols-w)/2+((i*3)%5-2)*.34,y:row*100/rows+(100/rows-h)/2+((i*7)%5-2)*.52,w,h};});
  r.push(mobile?{day:24,x:34.5,y:29.4,w:30,h:26.3}:{day:24,x:40.6,y:22.3,w:18.8,h:34.8});
  return r;
}
export function embedUrl(track,origin){
  const id=new URL(track.source).searchParams.get('v');
  if(!/^[A-Za-z0-9_-]{11}$/.test(id||''))throw Error('Kein Originalvideo');
  const url=new URL('https://www.youtube-nocookie.com/embed/'+id);
  const params={autoplay:'1',playsinline:'1',controls:'1',rel:'0',loop:'0',enablejsapi:'1',origin};
  if(track.start)params.start=String(track.start);
  Object.entries(params).forEach(([k,v])=>url.searchParams.set(k,v));return url.href;
}
