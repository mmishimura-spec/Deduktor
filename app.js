'use strict';
const $=id=>document.getElementById(id), key='deduktor-v1';
const defaults=['Podejrzani','Narzędzia','Miejsca','Motywy'], symbols=[['🛢️','👗','📕','🎩','🧤'],['📖','⚗️','🍾','🔑','🪶'],['🏛️','💺','🪟','🌳','🏠'],['💰','❤️','⚖️','❓','⭐']];
function fresh(){return {id:crypto.randomUUID?crypto.randomUUID():String(Date.now()),name:'Nowa sprawa',n:3,k:3,groups:defaults.map((name,g)=>({name,items:symbols[g].map((icon,i)=>({icon,name:String(i+1),img:''}))})),marks:{},answers:['','','',''],notes:'',done:false}}
let db;try{db=JSON.parse(localStorage.getItem(key))}catch{}const hadSavedCases=!!db?.cases?.length;if(!db||!db.cases?.length){const c=fresh();db={cases:[c],current:c.id,dark:false}}let mode='g',undo=[],redo=[],draft;
const current=()=>db.cases.find(c=>c.id===db.current)||db.cases[0];const clone=x=>JSON.parse(JSON.stringify(x));
function save(touch=true){if(touch)current().modified=Date.now();try{localStorage.setItem(key,JSON.stringify(db));$('status').textContent='Zapis lokalny · v1.0.8'}catch{$('status').textContent='Błąd zapisu! Wyeksportuj kopię.'}}
function el(tag,cls,txt){const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e}
function record(){undo.push(clone(current().marks));if(undo.length>200)undo.shift();redo=[]}
function mark(k){record();const m=current().marks;if(!mode||m[k]===mode)delete m[k];else m[k]=mode;save();drawBoard()}
function deductions(c,level){
 const m={...c.marks}, automatic={}, conflicts=new Set();
 const key=(a,i,b,j)=>a<b?`${a}:${i}:${b}:${j}`:`${b}:${j}:${a}:${i}`;
 const get=(a,i,b,j)=>m[key(a,i,b,j)]; let changed=false;
 function put(k,v){if(m[k]&&m[k]!=='y'){if(m[k]!==v)conflicts.add(k);return}if(c.marks[k]){if(c.marks[k]==='y')return;}m[k]=v;automatic[k]=v;changed=true}
 if(level==='off')return {automatic,conflicts};
 do{changed=false;
 for(let a=0;a<c.k;a++)for(let b=a+1;b<c.k;b++)for(let i=0;i<c.n;i++)for(let j=0;j<c.n;j++)if(get(a,i,b,j)==='g')for(let z=0;z<c.n;z++){if(z!==j)put(key(a,i,b,z),'r');if(z!==i)put(key(a,z,b,j),'r')}
 if(level==='full'){
 for(let a=0;a<c.k;a++)for(let b=0;b<c.k;b++)if(a!==b)for(let i=0;i<c.n;i++){const free=Array.from({length:c.n},(_,j)=>j).filter(j=>get(a,i,b,j)!=='r');if(free.length===1)put(key(a,i,b,free[0]),'g');if(!free.length)for(let j=0;j<c.n;j++)conflicts.add(key(a,i,b,j));}
 for(let a=0;a<c.k;a++)for(let b=0;b<c.k;b++)if(a!==b)for(let d=0;d<c.k;d++)if(d!==a&&d!==b)for(let i=0;i<c.n;i++)for(let j=0;j<c.n;j++)if(get(a,i,b,j)==='g')for(let z=0;z<c.n;z++){const v=get(a,i,d,z);if(v==='g'||v==='r')put(key(b,j,d,z),v);}
 }
 }while(changed);
 return {automatic,conflicts};
}
const colors={g:'#168b50',r:'#d33b43',y:'#d9a51b'};
function drawBoard(){const c=current(),b=$('board'),n=c.n,cols=[0,2,...(c.k===4?[3]:[])],rows=[1,...(c.k===4?[3]:[]),2];b.replaceChildren();const level=db.auto||'basic', result=deductions(c,level);$('automation').value=level;$('conflicts').textContent=result.conflicts.size?'Uwaga: sprzeczne oznaczenia. Sprawdź zaznaczone pola.':'';const available=b.parentElement.clientWidth-8,label=72, vertical=25, top=26, head=62;const viewport=window.visualViewport?.height||window.innerHeight;const size=Math.max(24,Math.floor(Math.min((available-label-vertical)/(cols.length*n),(viewport-b.getBoundingClientRect().top-top-head-55)/(rows.length*n))));b.style.setProperty('--cell',size+'px');b.style.gridTemplateColumns=`${vertical}px ${label}px repeat(${cols.length*n},${size}px)`;b.style.gridTemplateRows=`${top}px ${head}px repeat(${rows.length*n},${size}px)`;
const place=(e,r,col,span=1)=>{e.style.gridRow=r;e.style.gridColumn=`${col+1} / span ${span}`;b.append(e)};
function header(g,i){const item=c.groups[g].items[i],k=`h:${g}:${i}`,e=el('button','head');e.type='button';e.title=item.name;e.setAttribute('aria-label',c.groups[g].name+' '+item.name);if(item.img){const im=el('img');im.src=item.img;e.append(im)}else e.append(el('span','symbol',item.icon));e.append(el('span','',item.name));if(c.marks[k])e.style.background=colors[c.marks[k]]+'77';e.onclick=()=>mark(k);return e}
cols.forEach((g,j)=>{place(el('div','group',c.groups[g].name),1,2+j*n,n);for(let i=0;i<n;i++)place(header(g,i),2,2+j*n+i)});
rows.forEach((g,j)=>{const side=el('div','sidegroup',c.groups[g].name);side.style.gridColumn='1';side.style.gridRow=`${3+j*n} / span ${n}`;b.append(side);for(let i=0;i<n;i++){const h=header(g,i);place(h,3+j*n+i,1);cols.forEach((cg,l)=>{if(l>=cols.length-j)return;for(let z=0;z<n;z++){const k=g<cg?`${g}:${i}:${cg}:${z}`:`${cg}:${z}:${g}:${i}`,e=el('button','cell');e.setAttribute('aria-label',`${c.groups[g].items[i].name} / ${c.groups[cg].items[z].name}`);if(z===0)e.style.borderLeft='2px solid var(--blockline)';if(i===0)e.style.borderTop='2px solid var(--blockline)';if(z===n-1)e.style.borderRight='2px solid var(--blockline)';if(i===n-1)e.style.borderBottom='2px solid var(--blockline)';const manual=c.marks[k],auto=result.automatic[k],v=manual||auto;if(v){const s=el('span',manual?'':'automatic',v==='g'?'✓':v==='r'?'×':'?');s.style.setProperty('--mark',colors[v]);s.style.background=manual?colors[v]:colors[v]+'35';e.append(s)}if(result.conflicts.has(k))e.classList.add('conflict');e.onclick=()=>mark(k);place(e,3+j*n+i,2+l*n+z)}})}});const star=el('button','star','☆');if(c.marks.star)star.style.background=colors[c.marks.star];star.onclick=()=>mark('star');place(star,3+(cols.length-1)*n+Math.floor(n/2),2+(cols.length-1)*n+Math.floor(n/2));$('undo').disabled=!undo.length;$('redo').disabled=!redo.length}
function render(){const c=current();document.body.classList.toggle('dark',db.dark);$('cases').textContent=`Biblioteka (${db.cases.length})`;$('title').textContent=`${c.name} · ${c.n} × ${c.n} · ${c.k} kategorie`;$('answers').replaceChildren();['KTO?','CZYM?','GDZIE?','DLACZEGO?'].slice(0,c.k).forEach((q,i)=>{const d=el('div','answer'),inp=el('input');inp.value=c.answers[i]||'';inp.setAttribute('aria-label',q);inp.oninput=()=>{c.answers[i]=inp.value;save()};d.append(inp,el('label','',q));$('answers').append(d)});$('notes').value=c.notes;$('done').checked=c.done;drawBoard();save(false)}
function switchTo(id){db.current=id;undo=[];redo=[];render()}
$('cases').onclick=openLibrary;$('new').onclick=()=>{const c=fresh();c.modified=Date.now();let i=db.cases.length+1;while(db.cases.some(x=>x.name==='Nowa sprawa '+i))i++;c.name='Nowa sprawa '+i;db.cases.push(c);switchTo(c.id);openEdit()};$('theme').onclick=()=>{db.dark=!db.dark;render()};$('notes').oninput=e=>{current().notes=e.target.value;save()};$('done').onchange=e=>{current().done=e.target.checked;save();render()};document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{mode=b.dataset.mode;document.querySelectorAll('[data-mode]').forEach(x=>{x.classList.toggle('active',x===b);x.setAttribute('aria-pressed',String(x===b))})});document.querySelector('[data-mode=g]').click();$('undo').onclick=()=>{redo.push(clone(current().marks));current().marks=undo.pop();drawBoard();save()};$('redo').onclick=()=>{undo.push(clone(current().marks));current().marks=redo.pop();drawBoard();save()};$('clear').onclick=()=>{if(confirm('Wyczyścić oznaczenia macierzy?')){record();current().marks={};drawBoard();save()}};
function openEdit(){draft=clone(current());$('ename').value=draft.name;$('en').value=draft.n;$('ek').value=draft.k;fields();$('editor').showModal()}
function fields(){$('fields').replaceChildren();draft.groups.slice(0,+$('ek').value).forEach((g,j)=>{const title=el('input');title.value=g.name;title.oninput=()=>g.name=title.value;$('fields').append(el('hr'),title);g.items.slice(0,+$('en').value).forEach((it,i)=>{const row=el('div','editrow'),icon=el('input'),name=el('input'),file=el('input'),pick=el('button','','Obraz'),remove=el('button','','×');icon.value=it.icon;icon.setAttribute('aria-label','Symbol');icon.oninput=()=>it.icon=icon.value;name.value=it.name;name.setAttribute('aria-label','Nazwa elementu');name.oninput=()=>it.name=name.value;file.type='file';file.accept='image/*';file.hidden=true;pick.onclick=()=>file.click();file.onchange=()=>{const f=file.files[0];if(!f)return;const reader=new FileReader();reader.onload=()=>{const im=new Image();im.onload=()=>{const cv=document.createElement('canvas');const scale=Math.min(1,128/Math.max(im.width,im.height));cv.width=Math.max(1,im.width*scale);cv.height=Math.max(1,im.height*scale);cv.getContext('2d').drawImage(im,0,0,cv.width,cv.height);it.img=cv.toDataURL('image/png');fields()};im.src=reader.result};reader.readAsDataURL(f)};remove.onclick=()=>{it.img='';fields()};row.append(icon,name,pick,file);if(it.img){const im=el('img');im.src=it.img;row.append(im,remove)}$('fields').append(row)})})}
$('edit').onclick=openEdit;$('en').onchange=fields;$('ek').onchange=fields;$('cancel').onclick=()=>$('editor').close();$('saveedit').onclick=()=>{const n=+$('en').value,k=+$('ek').value;if(n!==draft.n||k!==draft.k){if(Object.keys(draft.marks).length&&!confirm('Zmiana rozmiaru usunie oznaczenia. Kontynuować?'))return;draft.marks={}}draft.n=n;draft.k=k;draft.name=$('ename').value.trim()||'Nowa sprawa';draft.modified=Date.now();db.cases[db.cases.findIndex(x=>x.id===draft.id)]=draft;$('editor').close();switchTo(draft.id)};$('delete').onclick=()=>{if(!confirm('Usunąć tę sprawę?'))return;db.cases=db.cases.filter(x=>x.id!==current().id);if(!db.cases.length)db.cases.push(fresh());$('editor').close();switchTo(db.cases[0].id)};
function libraryProgress(c){const total=c.k*(c.k-1)/2*c.n*c.n;return {total,filled:Object.keys(c.marks).filter(k=>/^\d+:\d+:\d+:\d+$/.test(k)&&['g','r'].includes(c.marks[k])).length};}
function openLibrary(){drawLibrary();$('library').showModal();}
function drawLibrary(){const search=$('libsearch').value.trim().toLocaleLowerCase('pl'),filter=$('libfilter').value,sort=$('libsort').value;let cases=db.cases.filter(c=>(!search||c.name.toLocaleLowerCase('pl').includes(search))&&(filter==='all'||(filter==='done'?c.done:!c.done)));const order=new Map(db.cases.map((c,i)=>[c.id,i]));if(sort==='recent')cases.sort((a,b)=>(b.modified||0)-(a.modified||0)||order.get(b.id)-order.get(a.id));else if(sort==='number'||sort==='name')cases.sort((a,b)=>a.name.localeCompare(b.name,'pl',{numeric:sort==='number',sensitivity:'base'}));$('libcount').textContent=`${cases.length} / ${db.cases.length} spraw · zakończone: ${db.cases.filter(c=>c.done).length}`;const list=$('liblist');list.replaceChildren();if(!cases.length){list.append(el('p','','Brak spraw spełniających kryteria.'));return}for(const c of cases){const row=el('div','librow'+(c.id===current().id?' current':'')),info=el('div','libinfo'),actions=el('div','libactions');const {total,filled}=libraryProgress(c);info.append(el('strong','',c.name),el('div','muted',`${c.done?'✓ Zakończona':'W toku'} · ${c.n} × ${c.n} · ${c.k} kategorie${c.id===current().id?' · Otwarta':''}`),el('div','muted',`${filled}/${total} pól oznaczonych ręcznie${c.modified?' · '+new Date(c.modified).toLocaleDateString('pl-PL'):''}`));const bar=el('div','libprogress'),fill=el('div');fill.style.width=Math.min(100,filled/total*100)+'%';bar.append(fill);info.append(bar);const open=el('button','','Otwórz'),rename=el('button','','Zmień nazwę'),del=el('button','','Usuń');open.onclick=()=>{$('library').close();switchTo(c.id)};rename.onclick=()=>{const name=prompt('Nazwa sprawy',c.name);if(name===null||!name.trim())return;c.name=name.trim();c.modified=Date.now();render();drawLibrary()};del.onclick=()=>{if(!confirm('Usunąć sprawę „'+c.name+'”? Tej operacji nie można cofnąć.'))return;db.cases=db.cases.filter(x=>x.id!==c.id);if(!db.cases.length)db.cases.push(fresh());if(db.current===c.id)switchTo(db.cases[0].id);else render();drawLibrary()};actions.append(open,rename,del);row.append(info,actions);list.append(row)}}
$('libsearch').oninput=drawLibrary;$('libfilter').onchange=drawLibrary;$('libsort').onchange=drawLibrary;$('libclose').onclick=()=>$('library').close();$('libnew').onclick=()=>{$('library').close();$('new').click()};
$('export').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(db,null,2)],{type:'application/json'})),a=el('a');a.href=url;a.download='deduktor-kopia.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)};$('import').onclick=()=>$('importfile').click();$('importfile').onchange=async e=>{try{const d=JSON.parse(await e.target.files[0].text());if(!Array.isArray(d.cases)||!d.cases.length||!d.cases.every(c=>typeof c.id==='string'&&typeof c.name==='string'&&[3,4,5].includes(c.n)&&[3,4].includes(c.k)&&c.groups?.length===4&&c.groups.every(g=>typeof g.name==='string'&&g.items?.length===5&&g.items.every(i=>typeof i.name==='string'&&typeof i.icon==='string'&&typeof i.img==='string'&&(!i.img||i.img.startsWith('data:image/'))))&&c.marks&&Array.isArray(c.answers)))throw Error();if(confirm('Zastąpić wszystkie lokalne sprawy kopią?')){db=d;switchTo(current().id)}}catch{alert('Nieprawidłowy plik kopii.')}e.target.value=''};$('automation').onchange=e=>{db.auto=e.target.value;save();drawBoard()};render();window.addEventListener('resize',drawBoard);window.visualViewport?.addEventListener('resize',drawBoard);
const VERSION='1.0.8';
let registration, checking=false, reloading=false;
const updateButton=$('update');
function reloadUpdated(){if(reloading)return;reloading=true;location.reload()}
if('serviceWorker' in navigator){
 const hadController=!!navigator.serviceWorker.controller;
 navigator.serviceWorker.addEventListener('controllerchange',()=>{if(hadController||checking)reloadUpdated()});
 navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(reg=>{registration=reg;reg.update().catch(()=>{});document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!checking)reg.update().catch(()=>{})});}).catch(()=>{$('status').textContent='Zapis lokalny · tryb offline niedostępny'});
}
function waitForWorker(reg){return new Promise((resolve,reject)=>{
 let timer=setTimeout(()=>finish(new Error('timeout')),25000),worker;
 function finish(error){clearTimeout(timer);reg.removeEventListener('updatefound',inspect);if(worker)worker.removeEventListener('statechange',inspect);error?reject(error):resolve()}
 function inspect(){const next=reg.installing||reg.waiting||worker;if(next&&next!==worker){if(worker)worker.removeEventListener('statechange',inspect);worker=next;worker.addEventListener('statechange',inspect)}if(reg.waiting)reg.waiting.postMessage({type:'SKIP_WAITING'});if(worker?.state==='redundant')finish(new Error('install'));else if(worker?.state==='activated'||(!worker&&!reg.installing&&!reg.waiting))finish()}
 reg.addEventListener('updatefound',inspect);inspect();
})}
updateButton.onclick=async()=>{
 if(checking)return;checking=true;updateButton.disabled=true;updateButton.textContent='Sprawdzanie…';
 try{
  if(!navigator.onLine)throw new Error('offline');
  localStorage.setItem(key,JSON.stringify(db));
  if(!('serviceWorker' in navigator))throw new Error('unsupported');
  const reg=registration||await navigator.serviceWorker.getRegistration();if(!reg)throw new Error('registration');
  const response=await fetch('./version.json?t='+Date.now(),{cache:'no-store',signal:AbortSignal.timeout?AbortSignal.timeout(12000):undefined});if(!response.ok)throw new Error('network');const remote=await response.json();if(typeof remote.version!=='string')throw new Error('version');
  await reg.update();
  if(reg.installing||reg.waiting){updateButton.textContent='Instalowanie…';await waitForWorker(reg);reloadUpdated();return}
  if(remote.version!==VERSION){alert('Wykryto wersję '+remote.version+'. Serwer nie udostępnił jeszcze nowego pakietu. Spróbuj ponownie po zakończeniu publikacji na GitHub.');}
  else alert('Masz aktualną wersję Deduktora: '+VERSION);
 }catch(e){alert(e.message==='offline'?'Brak połączenia z internetem.':'Nie udało się sprawdzić aktualizacji. Sprawdź połączenie i spróbuj ponownie.');}
 finally{checking=false;updateButton.disabled=false;updateButton.textContent='↻ Aktualizacja'}
};

// Confirm only after the new application code has loaded and rendered.
function announceInstalledVersion(){
 try{
  const versionKey='deduktor-installed-version';
  const previous=localStorage.getItem(versionKey);
  if(previous===VERSION)return;
  localStorage.setItem(versionKey,VERSION);
  if(previous||hadSavedCases){
   const message='Aktualizacja zakończona pomyślnie. Deduktor działa w wersji '+VERSION+'.';
   $('updateMessage').textContent=message;
   $('updateNotice').showModal();
  }
 }catch(e){console.warn('Nie można zapisać informacji o wersji',e)}
}
$('updateOK').onclick=()=>$('updateNotice').close();
announceInstalledVersion();
