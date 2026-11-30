import {OPENED_KEY,ITERATIONS,b64,un64,derive,importKey,decipher,openedDoors,doorPositions,embedUrl} from './vault.mjs';
const $=s=>document.querySelector(s),el=(tag,cls,text)=>{const a=document.createElement(tag);if(cls)a.className=cls;if(text)a.textContent=text;return a;};
const gate=$('#gate'),cal=$('#calendar'),unlock=$('#unlock'),pass=$('#pass'),gateState=$('#gateState'),cover=$('#cover'),doors=$('#doors'),dialog=$('#experience'),art=$('#artwork'),pics=$('#pictures'),paper=$('#parchment'),letter=$('#letter'),sound=$('#sound'),player=$('#playback'),credits=$('#credits');
const mobile=()=>window.matchMedia('(max-width:700px) and (orientation:portrait)').matches;
const opened=openedDoors(safeGet(localStorage,OPENED_KEY)),urls=new Map(),painted=new Map();
let descriptor,key,catalog,active,trigger,drawSeq=0,sceneSeq=0,trackAudio,yt,iframe,api,coverKey,coverImg,lastMode,invalidateSession=0;
const storageID=()=> 'emis:test:view:'+descriptor.salt;
function safeGet(store,k){try{return store.getItem(k)}catch{return null}}
function safeSet(store,k,v){try{if(v===null)store.removeItem(k);else store.setItem(k,v)}catch{}}
async function get(path){const r=await fetch('./edition/'+path,{cache:'no-store',credentials:'same-origin'});if(!r.ok)throw Error('HTTP '+r.status);return r;}
async function unlockWith(bits){
  const k=await importKey(bits);const bytes=await(await get(descriptor.catalog)).arrayBuffer();
  const decoded=JSON.parse(new TextDecoder().decode(await decipher(k,descriptor.catalog,bytes)));
  if(decoded.days?.length!==24)throw Error('Falsche Edition');
  key=k;safeSet(sessionStorage,storageID(),b64(bits));pass.value='';mountEdition(decoded);
}
// Presentation consumes already-decoded content. It cannot grant access to,
// fetch, or decrypt a private catalog without the independently derived key.
export function mountEdition(decoded){
  if(decoded.days?.length!==24)throw Error('Unvollständige Ausgabe');catalog=decoded;
  gate.hidden=true;cal.hidden=false;renderBoard();requestAnimationFrame(()=>doors.querySelector('button')?.focus({preventScroll:true}));
}
export async function startPrivate(){
  try{descriptor=await(await get('edition.json')).json();if(descriptor.format!==1||descriptor.iterations!==ITERATIONS)throw Error();
    const saved=safeGet(sessionStorage,storageID());if(saved)try{await unlockWith(un64(saved));}catch{safeSet(sessionStorage,storageID(),null)}
  }catch{gateState.textContent='Die Testfassung konnte nicht geladen werden. Bitte lade die Seite erneut.'}
}
unlock.addEventListener('submit',async e=>{e.preventDefault();if(!descriptor)return;const b=$('#submit');b.disabled=true;gateState.textContent='Kalender wird entschlüsselt …';try{await unlockWith(await derive(pass.value.trim(),descriptor.salt));gateState.textContent='';}catch{gateState.textContent='Öffnen nicht möglich. Prüfe das Passwort und die Verbindung.';pass.select()}finally{b.disabled=false}});
async function imageURL(data){
  if(!data)return null;
  if(data.publicURL)return data.publicURL;
  const name=data.file;if(!/^[a-z0-9-]+\.bin$/.test(name))throw Error('Unbekanntes Motiv');
  if(!urls.has(name)){const localKey=key,session=invalidateSession;
    const pending=(async()=>{const plain=await decipher(localKey,name,await(await get(name)).arrayBuffer());if(session!==invalidateSession)throw Error();return URL.createObjectURL(new Blob([plain],{type:data.mime||'image/webp'}));})();
    urls.set(name,pending);pending.catch(()=>{if(urls.get(name)===pending)urls.delete(name);});}
  return urls.get(name);
}
$('#lock').onclick=()=>{safeSet(sessionStorage,storageID(),null);invalidateSession++;location.reload()};
function stamp(b,d){b.classList.toggle('opened',opened.has(d.day));b.setAttribute('aria-label',d.day+'. Dezember'+(opened.has(d.day)?', bereits geöffnet':'')+' – '+d.title);if(opened.has(d.day)&&d.thumb)b.style.setProperty('--peek','url('+d.thumb+')');}
function positions(){for(const p of doorPositions(mobile())){const b=painted.get(p.day);if(b)Object.assign(b.style,{left:p.x+'%',top:p.y+'%',width:p.w+'%',height:p.h+'%'});}}
function renderBoard(){
  if(!painted.size)for(const d of catalog.days){const b=el('button',d.day===24?'door tree':'door');b.type='button';b.dataset.day=String(d.day);
    if(d.day===24){const svg=document.createElementNS('http://www.w3.org/2000/svg','svg'),path=document.createElementNS(svg.namespaceURI,'path');svg.setAttribute('viewBox','0 0 100 100');svg.setAttribute('preserveAspectRatio','none');svg.setAttribute('aria-hidden','true');path.setAttribute('d','M50 1L68 26H60L80 47H70L98 77H60V98H40V77H2L30 47H20L40 26H32Z');svg.append(path);b.append(svg);}
    b.append(el('span','',String(d.day)));stamp(b,d);b.onclick=()=>openDoor(d,b);doors.append(b);painted.set(d.day,b);}
  positions();drawCover();
  if(!$('.snow').childElementCount){const box=$('.snow');for(let i=0;i<145;i++){const f=el('i'),s=1+(i*29%30)/10;Object.assign(f.style,{left:((i*397)%1000)/10+'%',width:s+'px',height:s+'px',animationDuration:(5+(i*23%100)/9)+'s',animationDelay:(-i*1.73)+'s'});box.append(f)}
    for(let i=0;i<9;i++){const g=el('span','glint','✦');Object.assign(g.style,{left:(10+i*43%81)+'%',top:(45+i*13%40)+'%',animationDelay:(i*-.58)+'s'});box.append(g);}}
}
async function drawCover(){
  if(!catalog)return;const gen=++drawSeq,src=catalog.covers[mobile()?'portrait':'landscape'];
  try{if(coverKey!==src.file){const im=new Image();im.src=await imageURL(src);await im.decode();if(gen!==drawSeq)return;coverImg=im;coverKey=src.file;}
    if(gen!==drawSeq||!coverImg)return;const w=cal.clientWidth,h=cal.clientHeight;if(!w||!h)return;
    const dpi=Math.min(devicePixelRatio||1,2),ctx=cover.getContext('2d');cover.width=Math.round(dpi*w);cover.height=Math.round(dpi*h);ctx.setTransform(dpi,0,0,dpi,0,0);
    const iw=coverImg.naturalWidth,ih=coverImg.naturalHeight,scale=Math.min(w/iw,h/ih),dw=iw*scale,dh=ih*scale,x=(w-dw)/2,y=(h-dh)/2;
    // Preserve every original pixel in the central plate. Only the outermost
    // sky/snow/side margins extend to differently shaped displays.
    const swatch=document.createElement('canvas');swatch.width=16;swatch.height=16;
    const sc=swatch.getContext('2d',{willReadFrequently:true});sc.drawImage(coverImg,0,0,16,16);
    const colors=sc.getImageData(0,0,16,16).data;
    function wash(horizontal,side,rx,ry,rw,rh){
      const gradient=ctx.createLinearGradient(0,0,horizontal?w:0,horizontal?0:h);
      for(let i=0;i<16;i++){const ix=(horizontal?side*16+i:i*16+side)*4;gradient.addColorStop(i/15,'rgb('+colors[ix]+' '+colors[ix+1]+' '+colors[ix+2]+')');}
      ctx.fillStyle=gradient;ctx.fillRect(rx,ry,rw,rh);}
    if(y>.2){wash(true,0,0,0,w,y+1);wash(true,15,0,h-y-1,w,y+1);}
    if(x>.2){wash(false,0,0,0,x+1,h);wash(false,15,w-x-1,0,x+1,h);}
    ctx.drawImage(coverImg,x,y,dw,dh);
  }catch{if(gen===drawSeq){cal.querySelector('footer span').textContent='Deckblatt konnte nicht geladen werden · bitte neu laden.'}}
}
function clearSound(){const a=trackAudio;trackAudio=null;if(a){a.pause();a.removeAttribute('src');a.load();}
  const y=yt;yt=null;try{y?.destroy()}catch{}if(iframe)iframe.remove();iframe=null;player.replaceChildren();player.hidden=true;sound.replaceChildren();}
function closeStory(){if(credits.open)credits.close();sceneSeq++;clearSound();active=null;pics.replaceChildren();letter.replaceChildren();if(dialog.open)dialog.close();trigger?.focus({preventScroll:true});}
function outbound(label,href){const a=el('a',null,label);a.href=href;a.target='_blank';a.rel='noopener noreferrer';return a;}
function switchSound(d){
  const t=d.music;
  if(t.kind==='audio'){const a=new Audio(t.url);a.preload='auto';a.loop=false;a.volume=.64;trackAudio=a;
    const text=el('span',null,'♪ '+t.title);sound.append(text);
    function retry(){if(trackAudio!==a)return;const b=el('button',null,t.title+' abspielen');b.type='button';b.onclick=()=>a.play().catch(()=>{if(trackAudio===a)sound.replaceChildren(el('span',null,'Wiedergabe hier nicht möglich.'),outbound('Originalaufnahme',t.source));});sound.replaceChildren(b);}
    a.addEventListener('playing',()=>{if(trackAudio!==a)return;const b=el('button',null,'♪ '+t.title+' · Pause');b.onclick=()=>{a.pause();retry()};sound.replaceChildren(b);});
    a.addEventListener('error',()=>{if(trackAudio===a)sound.replaceChildren(el('span',null,'Audio kann nicht geladen werden.'),outbound('Originalaufnahme',t.source));});
    a.addEventListener('ended',retry);a.play().catch(retry);
  }else if(t.kind==='youtube'){
    const b=el('button',null,'♪ '+t.title+' · YouTube laden');b.type='button';b.title='Erst beim Antippen werden Daten an YouTube übertragen.';b.onclick=()=>loadPlayer(d);sound.append(b);
    if(t.embedCheck==='unavailable-at-test-location'){sound.prepend(el('span',null,'Einbettung beim Test gesperrt.'));sound.append(outbound('Original bei YouTube',t.source));}
  }else sound.append(el('span',null,'Keine freigegebene Aufnahme.'));
}
function playerAPI(){if(window.YT?.Player)return Promise.resolve(window.YT);if(api)return api;
  api=new Promise((resolve,reject)=>{let script=el('script');script.referrerPolicy='strict-origin-when-cross-origin';script.src='https://www.youtube.com/iframe_api';const tm=setTimeout(()=>reject(Error('Player-API nicht verfügbar')),10000);window.onYouTubeIframeAPIReady=()=>{clearTimeout(tm);resolve(window.YT)};script.onerror=()=>{clearTimeout(tm);reject(Error('Player-API nicht verfügbar'))};document.head.append(script)});return api;}
function loadPlayer(d){
  if(active!==d||iframe)return;const t=d.music,seq=sceneSeq;
  player.hidden=false;const frame=el('iframe');iframe=frame;frame.title=t.title+' · YouTube';frame.referrerPolicy='strict-origin-when-cross-origin';frame.allow='autoplay; encrypted-media; fullscreen; picture-in-picture';frame.allowFullscreen=true;
  const message=el('p',null,'Bei Bedarf im Player auf ▶ tippen.');player.append(frame,message);sound.replaceChildren(outbound(t.title+' · Original bei YouTube',t.source));
  layout();frame.src=embedUrl(t,location.origin);
  playerAPI().then(Y=>{if(active!==d||seq!==sceneSeq||iframe!==frame)return;
    yt=new Y.Player(frame,{events:{onStateChange:e=>{if(seq!==sceneSeq)return;if(e.data===1){message.textContent='';}if(e.data===0){clearSound();switchSound(d);layout();}},
      onAutoplayBlocked:()=>{if(seq===sceneSeq)message.textContent='Zum Starten im Player auf ▶ tippen.'},
      onError:()=>{if(seq===sceneSeq){message.textContent='YouTube erlaubt hier keine Wiedergabe. Nutze bei Bedarf den Originallink.'}}}});
  }).catch(()=>{if(seq===sceneSeq)message.textContent='Bei Bedarf im Player starten. Wenn YouTube die Wiedergabe sperrt, bleibt der Originallink.'});
}
function makeLetter(d){letter.replaceChildren();const date=el('div','date',d.day+'. Dezember 2026');const title=el('h2','',d.title);title.id='storytitle';letter.append(date,title);
  for(const [i,t] of d.text.entries())letter.append(el('p',i===d.text.length-1?'sign':null,t));if(d.missing)letter.append(el('p','notice',d.missing));}
function layout(){
  if(!active)return;const d=active,w=window.innerWidth,h=window.innerHeight,stack=mobile(),hasPlayer=!player.hidden;
  const pw=stack?Math.min(w*.90,362):Math.min(390,Math.max(210,w*.25)),ph=Math.max(200,Math.round(pw*9/16));
  player.style.setProperty('--player-w',pw+'px');player.style.setProperty('--player-h',ph+'px');
  const roomW=Math.min(stack?w*.94:w*(hasPlayer?.66:.85),w-(hasPlayer&&!stack?pw+35:14),1480);
  const availableH=Math.max(stack?160:120,h-(stack?88:86)-(stack&&hasPlayer?ph+32:0));
  art.dataset.day=String(d.day);
  art.className=[stack?'stacked':'',d.baked?'baked':'',d.images.length?'':'only-letter',d.day===20?'with-aurora':''].join(' ');
  const ratio=d.images.reduce((a,x)=>a+x.w/x.h,0)||1,rootStyle=art.style;
  const set=(name,px)=>rootStyle.setProperty(name,Math.round(px)+'px');
  if(d.baked&&!stack){const cw=Math.min(roomW,availableH*ratio);set('--card-w',cw);set('--card-h',cw/ratio);set('--photo-w',cw);return;}
  if(!d.images.length){set('--card-w',Math.min(roomW,530));set('--card-h',Math.min(availableH,stack?330:380));set('--photo-h',0);set('--photo-w',0);}
  else if(stack){const dense=d.text.join(' ').length>270;let fs=Math.max(13,Math.min(w*.045,18));if(hasPlayer||h<660)fs=Math.min(fs,14.4);letter.style.fontSize=fs+'px';
    const bodyH=Math.min(availableH*.62,Math.max(95,fs*(3.3+Math.ceil(d.text.join(' ').length/(roomW/(fs*.51))))+(dense?28:20)));
    const pictureH=Math.min(roomW/ratio,availableH-bodyH);
    // A tall original sets the width of the whole object. There are no
    // letterbox strips next to a portrait; very short screens reflow text.
    const cw=Math.min(roomW,Math.max(roomW*.72,pictureH*ratio));
    set('--card-w',cw);set('--photo-w',cw);set('--photo-h',Math.min(cw/ratio,pictureH));set('--card-h',Math.min(availableH,Math.min(cw/ratio,pictureH)+bodyH));
  }else{const paperW=Math.min(roomW*.55,Math.max(220,roomW*(ratio<1?.43:.34)));const photoW=Math.min(roomW-paperW,availableH*ratio);
    const ch=Math.min(availableH,photoW/ratio);set('--photo-w',photoW);set('--card-w',photoW+paperW);set('--card-h',ch);}
  fitLetter(stack,hasPlayer);
}
function fitLetter(stack,hasPlayer){if(!active||paper.offsetHeight===0)return;
  let font=stack?Math.min(window.innerWidth*.045,18):Math.min(26,Math.max(16,art.offsetWidth*.022));
  if(hasPlayer&&stack)font=Math.min(font,15);const avail=()=>paper.clientHeight-parseFloat(getComputedStyle(paper).paddingTop)-parseFloat(getComputedStyle(paper).paddingBottom);
  for(;font>11;font-=.5){letter.style.fontSize=font+'px';if(letter.scrollHeight<=avail()+1)break;}
  if(letter.scrollHeight>avail()+1&&stack){const extra=letter.scrollHeight-avail()+1,old=pics.clientHeight;const nh=Math.max(38,old-extra);art.style.setProperty('--photo-h',nh+'px');}
}
function openDoor(d,b){
  if(active)closeStory();const seq=++sceneSeq;active=d;trigger=b;opened.add(d.day);safeSet(localStorage,OPENED_KEY,JSON.stringify([...opened]));stamp(b,d);
  b.classList.remove('unfold');void b.offsetWidth;b.classList.add('unfold');makeLetter(d);pics.replaceChildren();
  for(const part of d.images){const img=el('img');img.alt=part.alt||d.title;img.dataset.editionImage='';if(d.day===4)img.dataset.sky='';if(d.images.length>1)img.style.width=(100*(part.w/part.h)/d.images.reduce((s,p)=>s+p.w/p.h,0))+'%';pics.append(img);
    imageURL(part).then(src=>{if(seq===sceneSeq)img.src=src}).catch(()=>{if(seq===sceneSeq)img.replaceWith(el('p',null,'Dieses Bild konnte nicht geladen werden. Bitte lade die Seite neu.'));});}
  if(!dialog.open)dialog.showModal();layout();art.focus({preventScroll:true});switchSound(d);requestAnimationFrame(layout);
}
art.onclick=closeStory;art.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();closeStory()}};
dialog.addEventListener('click',e=>{if(e.target===dialog)closeStory()});
dialog.addEventListener('cancel',e=>{e.preventDefault();closeStory()});
dialog.addEventListener('close',()=>{if(!dialog.open&&active)closeStory()});
$('#sources').onclick=()=>{if(!active)return;const box=$('#references');box.replaceChildren();for(const [heading,cr] of [['Bild',active.credit],['Ton',active.music]]){if(!cr)continue;
  box.append(el('h3',null,heading),el('p',null,cr.credit||cr.artist||''));const links=el('p');if(cr.source)links.append(outbound('Originalquelle',cr.source));if(cr.licenseUrl){if(cr.source)links.append(' · ');links.append(outbound(cr.license,cr.licenseUrl));}else if(cr.license)links.append(' '+cr.license);box.append(links);}
  if(active.reference){const ref=active.reference,details=el('details');details.append(el('summary',null,'Hochgeladene Bildvorlage ansehen'));details.ontoggle=async()=>{if(!details.open||details.querySelector('img'))return;try{const im=el('img');im.alt=ref.alt;im.style.cssText='max-width:100%;height:auto;max-height:38vh';im.src=await imageURL(ref);details.append(im)}catch{details.append('Die Vorlage ist nicht geladen.')}};box.append(details);}
  credits.showModal();};$('#back').onclick=()=>credits.close();
document.addEventListener('visibilitychange',()=>{if(document.hidden&&active){if(trackAudio){trackAudio.pause();trackAudio.dispatchEvent(new Event('ended'));}if(iframe){const d=active;clearSound();switchSound(d);layout()}}});
window.addEventListener('pagehide',()=>{if(active)closeStory()});
document.fonts?.ready.then(()=>{if(active)layout()});
let raf;window.addEventListener('resize',()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>{if(!catalog)return;positions();drawCover();layout()})});
