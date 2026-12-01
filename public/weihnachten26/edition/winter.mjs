import {largeScreenQuery,marketView,marketDoors} from './grossbild.mjs?v=1';
import {OPENED_KEY,un64,importKey,decipher,openedDoors,doorPositions} from './vault.mjs?v=7';
const $=s=>document.querySelector(s),el=(tag,cls,text)=>{const a=document.createElement(tag);if(cls)a.className=cls;if(text)a.textContent=text;return a;};
const loading=$('#loading'),cal=$('#calendar'),cover=$('#cover'),doors=$('#doors'),dialog=$('#experience'),art=$('#artwork'),pics=$('#pictures'),paper=$('#parchment'),letter=$('#letter'),sound=$('#sound'),credits=$('#credits');
const largeScreen = window.matchMedia(largeScreenQuery);
const mobile=()=>window.matchMedia('(max-width:700px) and (orientation:portrait)').matches;
const opened=openedDoors(safeGet(localStorage,OPENED_KEY)),urls=new Map(),painted=new Map();
let key,catalog,active,trigger,drawSeq=0,sceneSeq=0,trackAudio,coverKey,coverImg;
let releaseRecording;
const hint = cal.querySelector('footer span');
const defaultHint = 'Ein Türchen antippen';
let availableThrough = 0, releaseKnown = false, releaseTimer, pendingRelease;
function safeGet(store,k){try{return store.getItem(k)}catch{return null}}
function safeSet(store,k,v){try{if(v===null)store.removeItem(k);else store.setItem(k,v)}catch{}}
async function get(path){const r=await fetch(path,{cache:'no-store',credentials:'same-origin'});if(!r.ok)throw Error('HTTP '+r.status);return r;}

async function readReleases() {
  clearTimeout(releaseTimer);
  let nextCheck = null;
  try {
    const state = await (await get('./freigaben')).json();
    const received = performance.now();
    if (!Number.isInteger(state.availableThrough) || state.availableThrough < 0 || state.availableThrough > 24) {
      throw Error('Ungültiger Kalenderstand');
    }
    releaseKnown = true;
    availableThrough = state.availableThrough;
    const due = catalog.days.slice(0, availableThrough).filter(day => !day.title);
    const cards = await Promise.allSettled(due.map(async ({day}) => {
      const number = String(day).padStart(2, '0');
      const response = await get('./tage/' + number + '/karte.bin');
      const bytes = await decipher(key, 'karte-' + number + '.bin', await response.arrayBuffer());
      const card = JSON.parse(new TextDecoder().decode(bytes));
      if (card.day !== day || !card.title) throw Error('Ungültiges Türchen');
      catalog.days[day - 1] = card;
      stamp(painted.get(day), card);
    }));
    if (cards.some(card => card.status === 'rejected')) throw Error('Türchen konnte nicht geladen werden');
    hint.textContent = largeScreen.matches && availableThrough > 0
      ? 'Du kannst jetzt Türchen ' + availableThrough + ' öffnen.'
      : defaultHint;
    if (state.nextReleaseAt !== null) {
      nextCheck = Math.max(100, state.nextReleaseAt - state.serverNow - (performance.now() - received) + 60);
    }
  } catch {
    hint.textContent = 'Die Türchen werden geladen, sobald die Verbindung wieder da ist.';
    nextCheck = 5000;
  } finally {
    for (const day of catalog.days) stamp(painted.get(day.day), day);
    if (nextCheck !== null) releaseTimer = setTimeout(refreshReleases, Math.min(nextCheck, 86400000));
  }
}

function refreshReleases() {
  if (!catalog) return;
  pendingRelease ??= readReleases().finally(() => { pendingRelease = null; });
  return pendingRelease;
}

export async function startCalendar() {
  try {
    const edition = await (await get('./edition/edition.json')).json();
    if (edition.format !== 3) throw Error('Unbekannte Kalenderfassung');
    key = await importKey(un64(edition.editionKey));
    catalog = {covers: edition.covers, days: Array.from({length: 24}, (_, i) => ({day: i + 1}))};
    const prepareDesktop = largeScreen.matches;
    if (prepareDesktop) {
      renderBoard();
      await refreshReleases();
    }
    loading.hidden = true;
    cal.hidden = false;
    renderBoard();
    if (!largeScreen.matches) requestAnimationFrame(() => doors.querySelector('button')?.focus({preventScroll: true}));
    if (!prepareDesktop) await refreshReleases();
  } catch {
    loading.textContent = 'Der Adventskalender konnte nicht geladen werden. Bitte lade die Seite erneut.';
  }
}
async function imageURL(data){
  if(!data)return null;
  if(data.publicURL)return data.publicURL;
  const name=data.file;if(!/^[a-z0-9-]+\.bin$/.test(name))throw Error('Unbekanntes Motiv');
  if(!urls.has(name)){const localKey=key;
    const pending=(async()=>{const plain=await decipher(localKey,name,await(await get(data.assetURL || './edition/'+name)).arrayBuffer());return URL.createObjectURL(new Blob([plain],{type:data.mime||'image/webp'}));})();
    urls.set(name,pending);pending.catch(()=>{if(urls.get(name)===pending)urls.delete(name);});}
  return urls.get(name);
}
function isAvailable(day) { return day.day <= availableThrough && Boolean(day.title); }
function stamp(button, day) {
  const ready = isAvailable(day), seen = ready && opened.has(day.day);
  button.classList.toggle('opened', seen);
  button.setAttribute('aria-disabled', String(!ready));
  const label = ready ? (seen ? ', bereits geöffnet' : '') + ' – ' + day.title : ', noch geschlossen';
  button.setAttribute('aria-label', day.day + '. Dezember' + label);
  if (seen && day.thumb) button.style.setProperty('--peek', 'url(' + day.thumb + ')');
  else button.style.removeProperty('--peek');
}
function positions() {
  let coordinates;
  if (largeScreen.matches && cal.clientWidth && cal.clientHeight) {
    const view = marketView(cal.clientWidth, cal.clientHeight, catalog.covers);
    for (const [name, px] of Object.entries(view.board)) doors.style.setProperty('--market-' + name, px + 'px');
    coordinates = marketDoors(view, view.upright ? doorPositions(true) : []);
  } else {
    coordinates = doorPositions(mobile());
  }
  for (const {day, x, y, w, h} of coordinates) {
    const button = painted.get(day);
    if (button) Object.assign(button.style, {left: x+'%', top: y+'%', width: w+'%', height: h+'%'});
  }
}
function renderBoard(){
  if(!painted.size)for(const d of catalog.days){const b=el('button',d.day===24?'door tree':'door');b.type='button';b.dataset.day=String(d.day);
    if(d.day===24){const svg=document.createElementNS('http://www.w3.org/2000/svg','svg'),path=document.createElementNS(svg.namespaceURI,'path');svg.setAttribute('viewBox','0 0 100 100');svg.setAttribute('preserveAspectRatio','none');svg.setAttribute('aria-hidden','true');path.setAttribute('d','M50 1L68 26H60L80 47H70L98 77H60V98H40V77H2L30 47H20L40 26H32Z');svg.append(path);b.append(svg);}
    b.append(el('span','',String(d.day)));stamp(b,d);b.onclick=()=>openDoor(catalog.days[d.day-1],b);doors.append(b);painted.set(d.day,b);}
  positions();drawCover();
  if(!$('.snow').childElementCount){const box=$('.snow');for(let i=0;i<145;i++){const f=el('i'),s=1+(i*29%30)/10;Object.assign(f.style,{left:((i*397)%1000)/10+'%',width:s+'px',height:s+'px',animationDuration:(5+(i*23%100)/9)+'s',animationDelay:(-i*1.73)+'s'});box.append(f)}
    for(let i=0;i<9;i++){const g=el('span','glint','✦');Object.assign(g.style,{left:(10+i*43%81)+'%',top:(45+i*13%40)+'%',animationDelay:(i*-.58)+'s'});box.append(g);}}
}
async function drawCover(){
  if (!catalog || !cal.clientWidth || !cal.clientHeight) return;
  const gen = ++drawSeq;
  const view = largeScreen.matches ? marketView(cal.clientWidth, cal.clientHeight, catalog.covers) : null;
  const src = view ? view.source : catalog.covers[mobile() ? 'portrait' : 'landscape'];
  try{if(coverKey!==src.file){const im=new Image();im.src=await imageURL(src);await im.decode();if(gen!==drawSeq)return;coverImg=im;coverKey=src.file;}
    if(gen!==drawSeq||!coverImg)return;const w=cal.clientWidth,h=cal.clientHeight;if(!w||!h)return;
    const dpi=Math.min(devicePixelRatio||1,2),ctx=cover.getContext('2d');cover.width=Math.round(dpi*w);cover.height=Math.round(dpi*h);ctx.setTransform(dpi,0,0,dpi,0,0);
    if (view) {
      const image = view.image;
      ctx.drawImage(coverImg, image.x, image.y, image.w, image.h);
      return;
    }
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
function clearSound() {
  const audio = trackAudio;
  trackAudio = null;
  if (audio) {
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
    audio.remove();
  }
  releaseRecording?.();
  releaseRecording = null;
  sound.replaceChildren();
}
function closeStory(){if(credits.open)credits.close();sceneSeq++;clearSound();active=null;pics.replaceChildren();letter.replaceChildren();if(dialog.open)dialog.close();trigger?.focus({preventScroll:true});}
function outbound(label,href){const a=el('a',null,label);a.href=href;a.target='_blank';a.rel='noopener noreferrer';return a;}
// A four-millisecond silent WAV reserves playback on the opening tap while private audio decrypts.
const unlockSound = 'data:audio/wav;base64,UklGRkQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YSAAAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgA==';
function switchSound(day) {
  const track = day.music;
  if (track.kind !== 'audio') {
    sound.textContent = track.title + ' · Aufnahme fehlt';
    return;
  }

  const audio = document.createElement('audio');
  const control = el('button', null, '♪ ' + track.title);
  control.type = 'button';
  audio.preload = 'auto';
  audio.volume = track.volume ?? .64;
  audio.hidden = true;
  trackAudio = audio;
  sound.replaceChildren(audio, control);

  const request = new AbortController();
  let objectURL = '', loadingFile = false, triedFullFile = false;
  releaseRecording = () => {
    request.abort();
    if (objectURL) URL.revokeObjectURL(objectURL);
  };

  function show(action) {
    if (trackAudio === audio) control.textContent = '♪ ' + track.title + ' · ' + action;
  }

  // Some servers return the full MP3 for a byte-range request. WebKit rejects
  // that media response, but can play the same file from a local Blob URL.
  async function loadFullFile() {
    if (trackAudio !== audio || loadingFile) return;
    loadingFile = true;
    triedFullFile = true;
    show('Wird geladen …');
    try {
      const url = track.file ? track.assetURL : track.url;
      const response = await fetch(url, {signal: request.signal, credentials: 'same-origin'});
      if (!response.ok) throw new Error('HTTP ' + response.status);
      const file = track.file
        ? new Blob([await decipher(key, track.file, await response.arrayBuffer())], {type: 'audio/mpeg'})
        : await response.blob();
      if (trackAudio !== audio) return;
      objectURL = URL.createObjectURL(file);
      audio.src = objectURL;
      if (document.hidden) show('Abspielen');
      else play();
    } catch (error) {
      if (error.name !== 'AbortError') show('Erneut versuchen');
    } finally {
      loadingFile = false;
    }
  }

  function mediaError() {
    if (trackAudio !== audio || loadingFile) return;
    if (triedFullFile) show('Erneut versuchen');
    else loadFullFile();
  }

  function play() {
    audio.play().catch(error => {
      if (error.name === 'AbortError' || trackAudio !== audio || loadingFile) return;
      if (audio.error) mediaError();
      else show('Abspielen');
    });
  }

  control.onclick = () => {
    if (loadingFile) return;
    if ((track.file || audio.error) && !objectURL) loadFullFile();
    else if (audio.paused || audio.ended || audio.error) {
      if (audio.error) audio.load();
      play();
    }
    else audio.pause();
  };
  function showPlayback(action) {
    if (!track.file || objectURL) show(action);
  }
  audio.addEventListener('playing', () => showPlayback('Pause'));
  audio.addEventListener('pause', () => showPlayback('Abspielen'));
  audio.addEventListener('ended', () => showPlayback('Noch einmal'));
  audio.addEventListener('error', mediaError);
  audio.src = track.file ? unlockSound : track.url;
  play();
  if (track.file) loadFullFile();
}
function makeLetter(d){letter.replaceChildren();const date=el('div','date',d.day+'. Dezember 2026');const title=el('h2','',d.title);title.id='storytitle';letter.append(date,title);
  for(const [i,t] of d.text.entries())letter.append(el('p',i===d.text.length-1?'sign':null,t));if(d.missing)letter.append(el('p','notice',d.missing));}
const insetLetters = new Set([5, 6, 19, 20]);
const leftLetters = new Set([4, 5, 6, 13, 15, 19, 20, 23, 24]);

function layoutScene(day, ratio, portrait, roomWidth, roomHeight) {
  const zwinger = largeScreen.matches && day.day === 8;
  const inset = (insetLetters.has(day.day) && roomWidth >= 680 && roomHeight >= 390) ||
    (zwinger && roomWidth >= 510 && roomHeight >= 310);
  const left = leftLetters.has(day.day);
  art.className = ['composed', portrait ? 'portrait' : 'wide', inset ? 'inset-letter' : 'wing-letter',
    left ? 'paper-left' : 'paper-right', day.day === 20 ? 'aurora' : ''].join(' ');
  const style = art.style;
  const px = (name, value) => style.setProperty(name, Math.round(value) + 'px');

  if (portrait) {
    // Let the whole photo set its own aspect ratio. The note shares only its
    // bottom edge, away from faces, buildings and the lights in the sky.
    let width = roomWidth;
    letter.style.fontSize = Math.min(19, Math.max(16, window.innerWidth * .047)) + 'px';
    for (let attempt = 0; attempt < 5; attempt++) {
      px('--card-w', width);
      px('--photo-h', width / ratio);
      const overflow = art.offsetHeight - roomHeight;
      if (overflow <= 1) break;
      const next = Math.max(roomWidth * .70, width - overflow * ratio);
      if (width - next < 1) {
        letter.style.fontSize = Math.max(13, parseFloat(letter.style.fontSize) - 1) + 'px';
      }
      width = next;
    }
    return;
  }

  let photoWidth, paperWidth, overlap, cardWidth;
  if (inset) {
    photoWidth = Math.min(roomWidth, roomHeight * ratio);
    cardWidth = photoWidth;
    paperWidth = photoWidth * (zwinger ? .36 : day.day === 20 ? .43 : .31);
    overlap = 0;
  } else {
    paperWidth = Math.min(roomWidth * .40, Math.max(230, Math.min(380, roomWidth * .31)));
    overlap = Math.min(70, roomWidth * .055);
    // Keep an extra clear margin around the group portraits.
    if ([9, 10, 13, 24].includes(day.day)) overlap = Math.min(overlap, roomWidth * .024);
    photoWidth = Math.min(roomWidth - paperWidth + overlap, roomHeight * ratio);
    cardWidth = photoWidth + paperWidth - overlap;
  }
  const height = photoWidth / ratio;
  px('--card-w', cardWidth);
  px('--card-h', height);
  px('--photo-w', photoWidth);
  px('--paper-w', paperWidth);
  const maxPaperHeight = height * (zwinger && inset ? .45 : day.day === 20 && inset ? .42 : .90);
  const initialFont = Math.min(24, Math.max(17, paperWidth / 15));
  for (let font = initialFont; font >= 11; font -= .5) {
    letter.style.fontSize = font + 'px';
    if (paper.offsetHeight <= maxPaperHeight) break;
  }
}

function layout(){
  if(!active)return;const d=active,w=window.innerWidth,h=window.innerHeight,stack=mobile();
  const roomW=Math.min(stack?w*.94:w*.85,w-14,1480);
  const availableH=Math.max(stack?160:120,h-(stack?88:86));
  art.dataset.day=String(d.day);
  if (!d.baked && d.images.length) {
    const aspect = d.images.reduce((sum, image) => sum + image.w / image.h, 0);
    layoutScene(d, aspect, stack, Math.min(roomW, stack ? 520 : 1370), stack ? availableH : Math.min(availableH, h * .76));
    return;
  }
  art.className=[stack?'stacked':'',d.baked?'baked':'',d.images.length?'':'only-letter',d.day===20?'with-aurora':''].join(' ');
  const ratio=d.images.reduce((a,x)=>a+x.w/x.h,0)||1,rootStyle=art.style;
  const set=(name,px)=>rootStyle.setProperty(name,Math.round(px)+'px');
  if(d.baked&&!stack){const cw=Math.min(roomW,availableH*ratio);set('--card-w',cw);set('--card-h',cw/ratio);set('--photo-w',cw);return;}
  if(!d.images.length){set('--card-w',Math.min(roomW,530));set('--card-h',Math.min(availableH,stack?330:380));set('--photo-h',0);set('--photo-w',0);}
  else if(stack){const dense=d.text.join(' ').length>270;let fs=Math.max(13,Math.min(w*.045,18));if(h<660)fs=Math.min(fs,14.4);letter.style.fontSize=fs+'px';
    const bodyH=Math.min(availableH*.62,Math.max(95,fs*(3.3+Math.ceil(d.text.join(' ').length/(roomW/(fs*.51))))+(dense?28:20)));
    const pictureH=Math.min(roomW/ratio,availableH-bodyH);
    // A tall original sets the width of the whole object. There are no
    // letterbox strips next to a portrait; very short screens reflow text.
    const cw=Math.min(roomW,Math.max(roomW*.72,pictureH*ratio));
    set('--card-w',cw);set('--photo-w',cw);set('--photo-h',Math.min(cw/ratio,pictureH));set('--card-h',Math.min(availableH,Math.min(cw/ratio,pictureH)+bodyH));
  }else{const paperW=Math.min(roomW*.55,Math.max(220,roomW*(ratio<1?.43:.34)));const photoW=Math.min(roomW-paperW,availableH*ratio);
    const ch=Math.min(availableH,photoW/ratio);set('--photo-w',photoW);set('--card-w',photoW+paperW);set('--card-h',ch);}
  fitLetter(stack);
}
function fitLetter(stack){if(!active||paper.offsetHeight===0)return;
  let font=stack?Math.min(window.innerWidth*.045,18):Math.min(26,Math.max(16,art.offsetWidth*.022));
  const avail=()=>paper.clientHeight-parseFloat(getComputedStyle(paper).paddingTop)-parseFloat(getComputedStyle(paper).paddingBottom);
  for(;font>11;font-=.5){letter.style.fontSize=font+'px';if(letter.scrollHeight<=avail()+1)break;}
  if(letter.scrollHeight>avail()+1&&stack){const extra=letter.scrollHeight-avail()+1,old=pics.clientHeight;const nh=Math.max(38,old-extra);art.style.setProperty('--photo-h',nh+'px');}
}
function openDoor(d,b){
  if (!isAvailable(d)) {
    if (releaseKnown && d.day > availableThrough) hint.textContent = 'Dieses Türchen öffnet sich am ' + d.day + '. Dezember um 00:00 Uhr.';
    else { hint.textContent = 'Dein Türchen wird geladen …'; refreshReleases(); }
    return;
  }
  hint.textContent = defaultHint;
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
document.addEventListener('visibilitychange', () => {
  if (document.hidden) trackAudio?.pause();
  else refreshReleases();
});
window.addEventListener('pageshow', refreshReleases);
window.addEventListener('online', refreshReleases);
window.addEventListener('pagehide',()=>{if(active)closeStory()});
document.fonts?.ready.then(()=>{if(active)layout()});
let raf;window.addEventListener('resize',()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>{if(!catalog)return;positions();drawCover();layout()})});
