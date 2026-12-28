'use strict';
const $=id=>document.getElementById(id), key='deduktor-v1';
const defaults=['Podejrzani','Narzędzia','Miejsca','Motywy'], symbols=[['🛢️','👗','📕','🎩','🧤'],['📖','⚗️','🍾','🔑','🪶'],['🏛️','💺','🪟','🌳','🏠'],['💰','❤️','⚖️','❓','⭐']];
function fresh(){return {id:crypto.randomUUID?crypto.randomUUID():String(Date.now()),name:'Nowa sprawa',n:3,k:3,groups:defaults.map((name,g)=>({name,items:symbols[g].map((icon,i)=>({icon,name:String(i+1),img:''}))})),marks:{},answers:['','','',''],notes:'',done:false}}
let db;try{db=JSON.parse(localStorage.getItem(key))}catch{}const hadSavedCases=!!db?.cases?.length;if(!db||db.schema!==2){db={schema:2,books:[],cases:[],current:null,dark:!!db?.dark,auto:db?.auto||'basic'}}function cleanLegacyMarks(data){for(const c of data.cases){for(const k of Object.keys(c.marks||{})){if(k==='star'||k.startsWith('h:'))delete c.marks[k]}}}cleanLegacyMarks(db);let activeHeader=null;
function closeHeaderName(){activeHeader=null;$('headerNamePreview').hidden=true;}
function positionHeaderName(){
 const p=$('headerNamePreview');if(!activeHeader||p.hidden)return;
 const anchor=Array.from($('board').querySelectorAll('[data-preview-key]')).find(e=>e.dataset.previewKey===activeHeader);
 if(!anchor){closeHeaderName();return;}
 const v=window.visualViewport, left=v?.offsetLeft||0, top=v?.offsetTop||0, width=v?.width||window.innerWidth,height=v?.height||window.innerHeight, gap=8;
 const right=left+width,bottom=top+height,r=anchor.getBoundingClientRect();
 if(r.right<left||r.left>right||r.bottom<top||r.top>bottom){p.style.visibility='hidden';return;}
 p.style.visibility='visible';p.style.maxWidth=Math.max(1,Math.min(420,width-2*gap))+'px';p.style.maxHeight=Math.max(1,height-2*gap)+'px';
 const w=p.offsetWidth,h=p.offsetHeight,clamp=(n,lo,hi)=>Math.max(lo,Math.min(n,Math.max(lo,hi)));
 let x,y;
 if(anchor.dataset.previewAxis==='col'){x=r.left+(r.width-w)/2;y=r.top-h-gap;if(y<top+gap)y=r.bottom+gap;}
 else{x=r.right+gap;y=r.top+(r.height-h)/2;if(x+w>right-gap&&r.left-w-gap>=left+gap)x=r.left-w-gap;}
 p.style.left=clamp(x,left+gap,right-w-gap)+'px';p.style.top=clamp(y,top+gap,bottom-h-gap)+'px';
}
function toggleHeaderName(anchor,group,name){const k=anchor.dataset.previewKey;if(activeHeader===k){closeHeaderName();return;}activeHeader=k;$('headerNameTitle').textContent=group;$('headerNameText').textContent=name;$('headerNamePreview').hidden=false;positionHeaderName();}
window.addEventListener('scroll',positionHeaderName,{capture:true,passive:true});window.addEventListener('resize',positionHeaderName);window.visualViewport?.addEventListener('scroll',positionHeaderName);window.visualViewport?.addEventListener('resize',positionHeaderName);
let mode='cycle',undo=[],redo=[],draft;
const current=()=>db.cases.find(c=>c.id===db.current)||db.cases[0];const clone=x=>JSON.parse(JSON.stringify(x));
function save(touch=true){if(touch&&current())current().modified=Date.now();try{localStorage.setItem(key,JSON.stringify(db));$('status').textContent='Zapis lokalny'}catch{$('status').textContent='Błąd zapisu! Wyeksportuj kopię.'}}
function el(tag,cls,txt){const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e}
function record(){undo.push(clone(current().marks));if(undo.length>200)undo.shift();redo=[]}
function mark(k) {
 const crimeMode = mode === 'crime' || mode === 'notcrime';
 const header = k.startsWith('h:');
 if (header && !crimeMode) return;
 const c = current(), marks = c.marks;
 if (header) k = k.replace('h:', 'crime:');
 const previous = marks[k];
 let next = mode;
 if (!header && (mode === 'cycle' || crimeMode)) {
  if (previous === 'g') next = 'r';
  else if (previous === 'r') next = null;
  else next = 'g';
 }
 if (next === 'crime' && previous !== 'crime') {
  const [, group, index] = k.split(':');
  const items = c.groups[group].items;
  const selected = items.slice(0, c.n).findIndex((_, i) =>
   i !== Number(index) && marks[`crime:${group}:${i}`] === 'crime');
  if (selected >= 0) {
   alert(`W kategorii „${c.groups[group].name}” oznaczono już „${items[selected].name}”. Stuknij ten element ponownie w trybie „Zbrodnia”, aby zdjąć oznaczenie.`);
   return;
  }
 }
 record();
 if (!next || previous === next) delete marks[k];
 else marks[k] = next;
 save();
 drawBoard();
}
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
function crimeDeductions(c,level,relations){
 const m={},automatic={},conflicts=new Set();
 for(let a=0;a<c.k;a++)for(let i=0;i<c.n;i++){const k=`crime:${a}:${i}`;if(['crime','notcrime'].includes(c.marks[k]))m[k]=c.marks[k]}
 const key=(a,i)=>`crime:${a}:${i}`;
 for(let a=0;a<c.k;a++){const keys=Array.from({length:c.n},(_,i)=>key(a,i));const yes=keys.filter(k=>m[k]==='crime');if(yes.length>1)yes.forEach(k=>conflicts.add(k));if(keys.every(k=>m[k]==='notcrime'))keys.forEach(k=>conflicts.add(k))}
 return {m,automatic,conflicts};
}
function crimeHighlight(crime,g,i,cg,z,j,l,n,count,enabled,relation,relationConflict){
 if(!enabled)return {row:false,col:false,star:false};
 const a=`crime:${g}:${i}`,b=`crime:${cg}:${z}`;
 const row=crime.m[a]==='crime',col=crime.m[b]==='crime';
 return {row,col,left:(row&&l===0&&z===0)||col,right:(row&&l===count-j-1&&z===n-1)||col,top:row||(col&&j===0&&i===0),bottom:row||(col&&j===count-l-1&&i===n-1),star:row&&col&&relation==='g'&&!relationConflict&&!crime.conflicts.has(a)&&!crime.conflicts.has(b)};
}
const colors={g:'#168b50',r:'#d33b43',y:'#d9a51b'};
function validMatrixAxes(axes, count) {
 const length = count - 1;
 const validAxis = axis => Array.isArray(axis) && axis.length === length &&
  axis.every(group => Number.isInteger(group) && group >= 0 && group < count);
 if (!validAxis(axes?.rows) || !validAxis(axes?.columns)) return false;
 const pairs = new Set();
 // Each displayed block must cover a different pair of categories.
 for (const [row, group] of axes.rows.entries()) {
  for (const columnGroup of axes.columns.slice(0, length - row)) {
   const key = group < columnGroup ? `${group}:${columnGroup}` : `${columnGroup}:${group}`;
   if (group === columnGroup || pairs.has(key)) return false;
   pairs.add(key);
  }
 }
 return true;
}

function matrixAxes(c) {
 if (validMatrixAxes(c.matrixAxes, c.k)) return c.matrixAxes;
 return c.k === 4 ? {columns:[0, 2, 3], rows:[1, 3, 2]} : {columns:[0, 2], rows:[1, 2]};
}

function drawBoard(){if(!current())return;const c=current(),b=$('board'),n=c.n,{columns:cols,rows}=matrixAxes(c);b.replaceChildren();const level=db.auto||'basic', result=deductions(c,level),crime=crimeDeductions(c,level,result);$('automation').value=level;$('conflicts').textContent=(result.conflicts.size||crime.conflicts.size)?'Uwaga: sprzeczne oznaczenia. Sprawdź zaznaczone pola.':'';const available=b.parentElement.clientWidth-8,label=72, vertical=25, top=26, head=62;const viewport=window.visualViewport?.height||window.innerHeight;const size=Math.max(24,Math.floor(Math.min((available-label-vertical)/(cols.length*n),(viewport-b.getBoundingClientRect().top-top-head-55)/(rows.length*n))));b.style.setProperty('--cell',size+'px');b.style.gridTemplateColumns=`${vertical}px ${label}px repeat(${cols.length*n},${size}px)`;b.style.gridTemplateRows=`${top}px ${head}px repeat(${rows.length*n},${size}px)`;
const place=(e,r,col,span=1)=>{e.style.gridRow=r;e.style.gridColumn=`${col+1} / span ${span}`;b.append(e)};
function header(g,i,axis){const item=c.groups[g].items[i],k=`h:${g}:${i}`,e=el('button','head');e.type='button';e.dataset.previewKey=axis+':'+g+':'+i;e.dataset.previewAxis=axis;e.title=item.name;e.setAttribute('aria-label',c.groups[g].name+' '+item.name);if(item.img){const im=el('img');im.src=item.img;e.append(im)}else e.append(el('span','symbol',item.icon));e.append(el('span','head-name',item.name));const ck=`crime:${g}:${i}`,cv=crime.m[ck];if(cv){const badge=el('span','crimebadge'+(crime.automatic[ck]?' inferred':''),cv==='crime'?'★':'⊘');e.append(badge);e.classList.add('crime-'+cv);e.setAttribute('aria-label',c.groups[g].name+' '+item.name+' – '+(cv==='crime'?'dotyczy zbrodni':'nie dotyczy zbrodni')+(crime.automatic[ck]?' (automatycznie)':''))}if(crime.conflicts.has(ck))e.classList.add('crimeconflict');e.removeAttribute('title');e.oncontextmenu=ev=>ev.preventDefault();e.onclick=()=>{if(['crime','notcrime'].includes(mode)){closeHeaderName();mark(k)}else toggleHeaderName(e,c.groups[g].name,item.name)};return e}
cols.forEach((g,j)=>{place(el('div','group',c.groups[g].name),1,2+j*n,n);for(let i=0;i<n;i++)place(header(g,i,'col'),2,2+j*n+i)});
rows.forEach((g,j)=>{const side=el('div','sidegroup',c.groups[g].name);side.style.gridColumn='1';side.style.gridRow=`${3+j*n} / span ${n}`;b.append(side);for(let i=0;i<n;i++){const h=header(g,i,'row');place(h,3+j*n+i,1);cols.forEach((cg,l)=>{if(l>=cols.length-j)return;for(let z=0;z<n;z++){const k=g<cg?`${g}:${i}:${cg}:${z}`:`${cg}:${z}:${g}:${i}`,e=el('button','cell');e.setAttribute('aria-label',`${c.groups[g].items[i].name} / ${c.groups[cg].items[z].name}`);if(z===0)e.style.borderLeft='2px solid var(--blockline)';if(i===0)e.style.borderTop='2px solid var(--blockline)';if(z===n-1)e.style.borderRight='2px solid var(--blockline)';if(i===n-1)e.style.borderBottom='2px solid var(--blockline)';const manual=c.marks[k],auto=result.automatic[k],v=manual||auto;const hi=crimeHighlight(crime,g,i,cg,z,j,l,n,cols.length,db.crimeHighlight===true,v,result.conflicts.has(k));if(hi.row||hi.col){e.classList.add('crime-track');if(hi.row&&hi.col)e.classList.add('crime-cross');for(const edge of ['left','right','top','bottom'])if(hi[edge])e.classList.add('track-'+edge);}if(v){const s=el('span',manual?'':'automatic',v==='g'?'✓':v==='r'?'×':'?');s.style.setProperty('--mark',colors[v]);s.style.background=manual?colors[v]:colors[v]+'35';e.append(s)}if(result.conflicts.has(k))e.classList.add('conflict');e.onclick=()=>mark(k);place(e,3+j*n+i,2+l*n+z)}})}});const earned=c.solvedWithoutReveal===true;
const star=el('span',earned?'star star-earned':'star',earned?'★':'☆');
star.setAttribute('role','img');
star.setAttribute('aria-label',earned?'Złota gwiazdka za rozwiązanie bez podglądu':'Gwiazdka sprawy');
place(star,3+(cols.length-1)*n+Math.floor(n/2),2+(cols.length-1)*n+Math.floor(n/2));syncAnswers(c,crime,result);refreshVerification(c);$('undo').disabled=!undo.length;$('redo').disabled=!redo.length;$('clearMatrix').disabled=$('clear').disabled=Object.keys(c.marks).length===0;positionHeaderName()}
// Derived answers never overwrite or persist over manual answers.
function answerCandidate(c,i,crime,result){
 if(crime.conflicts.size||result.conflicts.size)return null;
 const yes=Array.from({length:c.n},(_,j)=>j).filter(j=>crime.m[`crime:${i}:${j}`]==='crime');
 return yes.length===1?c.groups[i].items[yes[0]]:null;
}
function syncAnswers(c,crime,result){
 const enabled=db.autoAnswers!==false;$('autoAnswers').checked=enabled;
 document.querySelectorAll('#answers .answer').forEach((d,i)=>{
  const inp=d.querySelector('input,select'),hint=d.querySelector('.crimehint'),symbol=d.querySelector('.answer-symbol');
  const manual=c.answers[i]||'',candidate=enabled?answerCandidate(c,i,crime,result):null;
  const derived=!!candidate&&!manual.trim();
  inp.classList.toggle('derived-answer',derived);inp.placeholder='';
  let value=derived?candidate.name:manual;
  if(inp.tagName==='SELECT'&&value){const opts=Array.from(inp.options).slice(1).map(o=>o.value);const ix=uniqueMatch(value,opts);value=ix>=0?opts[ix]:'';}
  if(inp.value!==value)inp.value=value;
  symbol.replaceChildren();symbol.hidden=!derived;
  if(derived){if(candidate.img){const im=el('img');im.src=candidate.img;im.alt='';symbol.append(im)}else symbol.textContent=candidate.icon||'★';}
  hint.textContent=derived?'★ Uzupełniono automatycznie':candidate&&manual.trim()&&manual.trim()!==candidate.name.trim()?'★ Oznaczenie zbrodni: '+candidate.name+' (zachowano wpis ręczny)':'';
 });
}
function render(){closeHeaderName();const c=current();if(c)configurePristine(c);document.body.classList.toggle('dark',db.dark);$('cases').textContent=`Biblioteka (${db.books.length})`;$('tools').hidden=!c;document.querySelector('.layout').hidden=!c;$('empty').hidden=!!c;$('edit').disabled=!c;$('configOpen').disabled=false;$('configCase').hidden=!c;$('configDanger').hidden=!c;if(!c){save(false);return;}refreshConfiguration(c);refreshCaseNav(c);$('answers').replaceChildren();answerLabels(c).forEach((q,i)=>{const d=el('div','answer'),opts=i===3?fourthOptions(c):null,inp=el(opts?'select':'input');if(opts){const blank=el('option','','Wybierz odpowiedź');blank.value='';inp.append(blank);for(const v of opts){const o=el('option','',v);o.value=v;inp.append(o)}}inp.value=c.answers[i]||'';inp.setAttribute('aria-label',q);inp.oninput=()=>{c.answers[i]=inp.value;refreshVerification(c);inp.classList.remove('derived-answer');d.querySelector('.answer-symbol').hidden=true;d.querySelector('.crimehint').textContent='';save()};inp.onblur=()=>{const result=deductions(c,db.auto||'basic');syncAnswers(c,crimeDeductions(c,db.auto||'basic',result),result)};const line=el('div','answer-line'),symbol=el('span','answer-symbol');symbol.hidden=true;line.append(symbol,inp);d.append(line,el('label','',q),el('div','crimehint'));$('answers').append(d)});$('notes').value=c.notes;$('done').checked=c.done;drawBoard();save(false)}
function switchTo(id){closeHeaderName();db.current=id;undo=[];redo=[];render()}
$('cases').onclick=openLibrary;$('new').onclick=()=>{openLibrary()};$('theme').onclick=()=>{db.dark=!db.dark;render()};$('notes').oninput=e=>{current().notes=e.target.value;save()};document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{mode=b.dataset.mode;if(['crime','notcrime'].includes(mode))closeHeaderName();document.querySelectorAll('[data-mode]').forEach(x=>{x.classList.toggle('active',x===b);x.setAttribute('aria-pressed',String(x===b))})});document.querySelector('[data-mode=cycle]').click();$('undo').onclick=()=>{redo.push(clone(current().marks));current().marks=undo.pop();drawBoard();save()};$('redo').onclick=()=>{undo.push(clone(current().marks));current().marks=redo.pop();drawBoard();save()};$('clear').onclick=clearMatrix;
$('clearMatrix').onclick=clearMatrix;
function clearMatrix() {
 const c = current();
 if (!c || !Object.keys(c.marks).length) return;
 if (!confirm(`Wyczyścić oznaczenia macierzy w sprawie „${c.name}”?`)) return;
 record();
 c.marks = {};
 save();
 drawBoard();
 closeConfiguration();
}

function openEdit(){draft=clone(current());$('ename').value=draft.name;$('en').value=draft.n;$('ek').value=draft.k;fields();$('editor').showModal()}
function moveHeader(group, from, to) {
 const items = draft.groups[group].items;
 [items[from], items[to]] = [items[to], items[from]];
 // Marks refer to item positions, so move both ends of a relation with their headers.
 const position = (g, i) => {
  if (Number(g) !== group) return i;
  if (Number(i) === from) return to;
  if (Number(i) === to) return from;
  return i;
 };
 draft.marks = Object.fromEntries(Object.entries(draft.marks).map(([key, value]) => {
  const cell = /^(\d+):(\d+):(\d+):(\d+)$/.exec(key);
  if (cell) {
   const [, a, i, b, j] = cell;
   return [`${a}:${position(a, i)}:${b}:${position(b, j)}`, value];
  }
  const header = /^crime:(\d+):(\d+)$/.exec(key);
  if (header) {
   const [, g, i] = header;
   return [`crime:${g}:${position(g, i)}`, value];
  }
  return [key, value];
 }));
 fields();
 const moved = $('fields').querySelector(`[data-header-item="${group}:${to}"]`);
 const direction = to < from ? 'up' : 'down';
 (moved.querySelector(`[data-move="${direction}"]:enabled`) || moved.querySelector('[data-move]:enabled')).focus();
}

function fields() {
 const container = $('fields');
 const count = Number($('en').value);
 container.replaceChildren();
 draft.groups.slice(0, Number($('ek').value)).forEach((group, g) => {
  const title = el('input');
  title.value = group.name;
  title.oninput = () => group.name = title.value;
  container.append(el('hr'), title);
  group.items.slice(0, count).forEach((item, i) => {
   const row = el('div', 'editrow');
   row.dataset.headerItem = `${g}:${i}`;
   const icon = el('input'), name = el('input'), file = el('input');
   const pick = el('button', '', 'Obraz'), remove = el('button', '', '×');
   icon.value = item.icon;
   icon.setAttribute('aria-label', 'Symbol');
   icon.oninput = () => item.icon = icon.value;
   name.value = item.name;
   name.setAttribute('aria-label', 'Nazwa elementu');
   name.oninput = () => item.name = name.value;
   file.type = 'file';
   file.accept = 'image/*';
   file.hidden = true;
   pick.onclick = () => file.click();
   file.onchange = () => {
    const f = file.files[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => {
     const im = new Image();
     im.onload = () => {
      const cv = document.createElement('canvas');
      const scale = Math.min(1, 128 / Math.max(im.width, im.height));
      cv.width = Math.max(1, im.width * scale);
      cv.height = Math.max(1, im.height * scale);
      cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
      item.img = cv.toDataURL('image/png');
      fields();
     };
     im.src = reader.result;
    };
    reader.readAsDataURL(f);
   };
   remove.onclick = () => {
    item.img = '';
    fields();
   };
   row.append(icon, name, pick, file);
   if (item.img) {
    const im = el('img');
    im.src = item.img;
    row.append(im, remove);
   }
   const order = el('div', 'edit-order');
   for (const [direction, offset, symbol, label] of [
    ['up', -1, '↑', 'Przesuń wyżej'],
    ['down', 1, '↓', 'Przesuń niżej']
   ]) {
    const button = el('button', '', symbol);
    button.type = 'button';
    button.dataset.move = direction;
    button.setAttribute('aria-label', `${label} element ${i + 1}`);
    const next = i + offset;
    button.disabled = next < 0 || next >= count;
    button.onclick = () => moveHeader(g, i, next);
    order.append(button);
   }
   row.append(order);
   container.append(row);
  });
 });
}
$('edit').onclick=()=>{closeConfiguration();openEdit()};$('en').onchange=fields;$('ek').onchange=fields;$('cancel').onclick=()=>$('editor').close();$('saveedit').onclick=()=>{const n=+$('en').value,k=+$('ek').value;if(n!==draft.n||k!==draft.k){if(Object.keys(draft.marks).length&&!confirm('Zmiana rozmiaru usunie oznaczenia. Kontynuować?'))return;draft.marks={}}if(k!==draft.k)delete draft.matrixAxes;draft.n=n;draft.k=k;draft.name=$('ename').value.trim()||'Nowa sprawa';draft.modified=Date.now();db.cases[db.cases.findIndex(x=>x.id===draft.id)]=draft;$('editor').close();switchTo(draft.id)};$('delete').onclick=()=>{if(!confirm('Usunąć tę sprawę?'))return;db.cases=db.cases.filter(x=>x.id!==current().id);$('editor').close();switchTo(db.cases[0]?.id||null)};
function libraryProgress(c){const total=c.k*(c.k-1)/2*c.n*c.n;return {total,filled:Object.keys(c.marks).filter(k=>/^\d+:\d+:\d+:\d+$/.test(k)&&['g','r'].includes(c.marks[k])).length};}
let selectedBook=null, bookDraft=null;
function bookLabel(b){return b?b.name+(b.volume?' · Tom '+b.volume:''):'Bez książki'}
function action(text,fn){const x=el('button','',text);x.onclick=fn;return x}
function openLibrary(){selectedBook=null;$('libsearch').value='';drawLibrary();if(!$('library').open)$('library').showModal()}
function editBook(b){bookDraft=b?clone(b):{id:crypto.randomUUID(),name:'Murdle',volume:'',total:100,color:'#31594a',cover:'',generate:true};for(const k of ['name','volume','total','color'])$('book'+k).value=bookDraft[k];$('bookgenerate').checked=bookDraft.generate;$('bookcoverpreview').src=bookDraft.cover||'';$('bookcoverpreview').hidden=!bookDraft.cover;updateDatabaseStatus();$('bookeditor').showModal()}
$('bookfile').onchange=async e=>{const f=e.target.files[0];if(!f)return;const reader=new FileReader();reader.onload=()=>{const im=new Image();im.onload=()=>{const cv=document.createElement('canvas'),scale=Math.min(1,320/Math.max(im.width,im.height));cv.width=Math.max(1,im.width*scale);cv.height=Math.max(1,im.height*scale);cv.getContext('2d').drawImage(im,0,0,cv.width,cv.height);bookDraft.cover=cv.toDataURL('image/jpeg',.8);$('bookcoverpreview').src=bookDraft.cover;$('bookcoverpreview').hidden=false};im.src=reader.result};reader.readAsDataURL(f);e.target.value=''};
$('bookremove').onclick=()=>{bookDraft.cover='';$('bookcoverpreview').hidden=true};$('bookcancel').onclick=()=>$('bookeditor').close();$('booksave').onclick=()=>{const b=bookDraft;for(const k of ['name','volume','color'])b[k]=$('book'+k).value.trim();b.total=Number($('booktotal').value);b.generate=$('bookgenerate').checked;if(!b.name||!Number.isInteger(b.total)||b.total<1||b.total>2000){alert('Wpisz tytuł i liczbę zagadek od 1 do 2000.');return}if(db.cases.some(c=>c.bookId===b.id&&c.number>b.total)){alert('Liczba zagadek jest mniejsza niż numer istniejącej sprawy.');return}const i=db.books.findIndex(x=>x.id===b.id);if(i<0)db.books.push(b);else db.books[i]=b;$('bookeditor').close();render();drawLibrary()};
function startCase(b,num){let c=db.cases.find(x=>x.bookId===b.id&&x.number===num);const isNew=!c;if(!c){c=fresh();c.bookId=b.id;c.number=num;c.name='Zagadka '+num;c.modified=Date.now();db.cases.push(c)}if($('library').open)$('library').close();if($('casePicker').open)$('casePicker').close();switchTo(c.id);if(isNew&&!completeEntry(solutionEntry(c)))openEdit()}
function drawLibrary(){const b=db.books.find(x=>x.id===selectedBook),q=$('libsearch').value.trim().toLocaleLowerCase('pl'),filter=$('libfilter').value,sort=$('libsort').value,list=$('liblist');list.replaceChildren();$('libheading').textContent=b?bookLabel(b):'Biblioteka książek';$('libback').hidden=!b;$('libfilter').hidden=!b;$('libsort').hidden=!b;$('libnew').textContent=b?'+ Sprawa':'+ Książka';$('libsearch').placeholder=b?'Szukaj numeru lub nazwy':'Szukaj książki lub tomu';
if(!b){$('libcount').textContent=db.books.length+' książek';for(const book of db.books.filter(x=>bookLabel(x).toLocaleLowerCase('pl').includes(q))){const row=el('div','librow'),info=el('div','libinfo'),cover=el('div','booktile','');cover.style.background=book.color;if(book.cover){const im=el('img');im.src=book.cover;cover.append(im)}else cover.textContent='📖';const done=db.cases.filter(c=>c.bookId===book.id&&c.done).length;info.append(el('strong','',bookLabel(book)),el('div','muted',`Zakończone: ${done} / ${book.total}`));const bar=el('div','libprogress'),fill=el('div');fill.style.width=100*done/book.total+'%';bar.append(fill);info.append(bar);row.append(cover,info,action('Otwórz',()=>{selectedBook=book.id;$('libsearch').value='';$('libfilter').value='all';$('libsort').value='number';drawLibrary()}),action('Edytuj',()=>editBook(book)),action('Usuń',()=>{if(!confirm('Usunąć książkę i wszystkie jej sprawy?'))return;db.books=db.books.filter(x=>x.id!==book.id);db.cases=db.cases.filter(c=>c.bookId!==book.id);switchTo(current()?.id||null);drawLibrary()}));list.append(row)}return}
const existing=db.cases.filter(c=>c.bookId===b.id),byNum=new Map(existing.map(c=>[c.number,c]));let nums=b.generate?Array.from({length:b.total},(_,i)=>i+1):existing.map(c=>c.number);nums=nums.filter(n=>{const c=byNum.get(n);return (!q||`${n} ${c?.name||'Zagadka '+n}`.toLocaleLowerCase('pl').includes(q))&&(filter==='all'||(filter==='done'?c?.done:filter==='new'?!c:!!c&&!c.done))});if(sort==='recent')nums.sort((a,z)=>(byNum.get(z)?.modified||0)-(byNum.get(a)?.modified||0)||a-z);else if(sort==='name')nums.sort((a,z)=>(byNum.get(a)?.name||'Zagadka '+a).localeCompare(byNum.get(z)?.name||'Zagadka '+z,'pl',{numeric:true}));else nums.sort((a,z)=>a-z);$('libcount').textContent=`Zakończone: ${existing.filter(c=>c.done).length} / ${b.total} · Wyniki: ${nums.length}`;for(const n of nums){const c=byNum.get(n),row=el('div','librow'+(c&&c.id===db.current?' current':'')),info=el('div','libinfo');info.append(el('strong','',c?`${n}. ${c.name}`:'Zagadka '+n),el('div','muted',c?(c.done?'✓ Zakończona':'W toku'):'Nierozpoczęta'));if(c){const {total,filled}=libraryProgress(c);info.append(el('div','muted',`${filled}/${total} pól ręcznie`));}row.append(info,action(c?'Otwórz':'Rozpocznij',()=>startCase(b,n)));if(c)row.append(action('Przenieś',()=>{const choices=db.books.filter(x=>x.id!==b.id);if(!choices.length){alert('Dodaj inną książkę.');return}const target=Number(prompt(choices.map((x,i)=>`${i+1}. ${bookLabel(x)}`).join('\n')+'\nWybierz numer książki'));const dest=choices[target-1];if(!dest)return;const num=Number(prompt('Numer zagadki w książce docelowej',String(c.number)));if(!Number.isInteger(num)||num<1||num>dest.total||db.cases.some(x=>x.bookId===dest.id&&x.number===num)){alert('Numer niedostępny.');return}c.bookId=dest.id;c.number=num;delete c.verification;delete c.solvedWithoutReveal;delete c.solutionRevealed;render();drawLibrary()}),action('Usuń',()=>{if(!confirm('Usunąć postęp tej zagadki?'))return;db.cases=db.cases.filter(x=>x.id!==c.id);switchTo(current()?.id||null);drawLibrary()}));list.append(row)}}
$('libback').onclick=()=>{selectedBook=null;$('libsearch').value='';drawLibrary()};$('libsearch').oninput=drawLibrary;$('libfilter').onchange=drawLibrary;$('libsort').onchange=drawLibrary;$('libclose').onclick=()=>$('library').close();$('libnew').onclick=()=>{const b=db.books.find(x=>x.id===selectedBook);if(!b){editBook();return}const n=Number(prompt('Numer zagadki (1–'+b.total+')'));if(Number.isInteger(n)&&n>=1&&n<=b.total)startCase(b,n)};$('emptyopen').onclick=openLibrary;
function activeBook(){return db.books.find(b=>b.id===current()?.bookId)}
function refreshCaseNav(c){const b=activeBook(),numbered=!!b&&Number.isInteger(c.number)&&c.number>=1&&c.number<=b.total;$('title').hidden=numbered;$('title').textContent=`${bookLabel(b)} · ${c.name} · ${c.n} × ${c.n} · ${c.k} kategorie`;for(const id of ['casePrev','caseNext','casePickerOpen'])$(id).hidden=!numbered;if(!numbered)return;$('casePickerOpen').textContent=`${bookLabel(b)} · Zagadka ${c.number} / ${b.total} · ${c.n} × ${c.n} ▾`;$('casePrev').disabled=c.number<=1;$('caseNext').disabled=c.number>=b.total;}
function jumpCase(n){const b=activeBook(),c=current();if(!b||!Number.isInteger(n)||n<1||n>b.total)return;save(false);if(c.number===n){if($('casePicker').open)$('casePicker').close();return}startCase(b,n)}
function drawCasePicker(){const b=activeBook();if(!b)return;const byNum=new Map(db.cases.filter(c=>c.bookId===b.id).map(c=>[c.number,c])),filter=$('pickerFilter').value,grid=$('pickerGrid');grid.replaceChildren();let done=0,first=null;$('pickerBook').textContent=bookLabel(b);for(let n=1;n<=b.total;n++){const c=byNum.get(n),state=c?.done?'done':c?'started':'new';if(state==='done')done++;if(state==='new'&&first===null)first=n;if(filter!=='all'&&!(filter==='unsolved'&&state!=='done')&&filter!==state)continue;const button=action(String(n),()=>jumpCase(n));button.className='pick-'+state;button.setAttribute('aria-label',`Zagadka ${n}, ${state==='done'?'zakończona':state==='started'?'rozpoczęta':'nierozpoczęta'}`);button.title=c?.name||`Zagadka ${n}`;if(n===current()?.number)button.setAttribute('aria-current','true');grid.append(button)}$('pickerCount').textContent=`Zakończone: ${done} / ${b.total} (${Math.round(100*done/b.total)}%)`;$('pickerProgress').style.width=100*done/b.total+'%';$('pickerEmpty').hidden=!!grid.children.length;$('pickerFirst').disabled=first===null;$('pickerFirst').onclick=()=>{if(first!==null)jumpCase(first)}}
$('casePickerOpen').onclick=()=>{if(!activeBook())return;$('pickerFilter').value='all';drawCasePicker();$('casePicker').showModal();$('pickerGrid').scrollTop=0;$('pickerGrid').querySelector('[aria-current=true]')?.scrollIntoView({block:'nearest'})};$('pickerClose').onclick=()=>$('casePicker').close();$('pickerFilter').onchange=()=>{drawCasePicker();$('pickerGrid').scrollTop=0};$('casePrev').onclick=()=>jumpCase(current()?.number-1);$('caseNext').onclick=()=>jumpCase(current()?.number+1);
$('casePicker').addEventListener('click',e=>{if(e.target!==$('casePicker'))return;const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)$('casePicker').close()});
$('export').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(db,null,2)],{type:'application/json'})),a=el('a');a.href=url;a.download='deduktor-kopia.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)};$('import').onclick=()=>$('importfile').click();$('importfile').onchange=async e=>{try{const d=JSON.parse(await e.target.files[0].text());if(d.schema!==2||!Array.isArray(d.books)||!Array.isArray(d.cases)||!d.cases.every(c=>typeof c.id==='string'&&typeof c.name==='string'&&[3,4,5].includes(c.n)&&[3,4].includes(c.k)&&c.groups?.length===4&&c.groups.every(g=>typeof g.name==='string'&&g.items?.length===5&&g.items.every(i=>typeof i.name==='string'&&typeof i.icon==='string'&&typeof i.img==='string'&&(!i.img||i.img.startsWith('data:image/'))))&&c.marks&&Array.isArray(c.answers)))throw Error();if(confirm('Zastąpić wszystkie lokalne książki, sprawy i postępy danymi z kopii zapasowej?')){cleanLegacyMarks(d);db=d;switchTo(current()?.id||null);closeConfiguration()}}catch{alert('Nieprawidłowy plik kopii.')}e.target.value=''};$('crimeHighlight').onchange=e=>{db.crimeHighlight=e.target.checked;save(false);drawBoard()};$('automation').onchange=e=>{db.auto=e.target.value;save();drawBoard()};$('autoAnswers').onchange=e=>{db.autoAnswers=e.target.checked;save(false);drawBoard()};setupVerification();render();window.addEventListener('resize',drawBoard);window.visualViewport?.addEventListener('resize',drawBoard);
const VERSION='1.1.22';$('appVersion').textContent='v'+VERSION;
let releaseCheck, availableVersion, dismissedVersion, installingUpdate=false;
const updateButton=$('update');
const updateAvailable=$('updateAvailable');
const installUpdate=$('installUpdate');

const registrationPromise='serviceWorker' in navigator
 ? navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(()=>{
  $('status').textContent='Zapis lokalny · tryb offline niedostępny';
  return null;
 })
 : Promise.resolve(null);

function newerRelease(version) {
 const installed=VERSION.split('.').map(Number), remote=version.split('.').map(Number);
 const firstDifference=remote.findIndex((part,i)=>part!==installed[i]);
 return firstDifference>=0 && remote[firstDifference]>installed[firstDifference];
}

async function checkForUpdate(manual=false) {
 if (installingUpdate) return;
 try {
  if (!navigator.onLine) throw Error('offline');
  releaseCheck ||= fetch('./version.json',{cache:'no-store',signal:AbortSignal.timeout?.(12000)})
   .then(response=>{
    if (!response.ok) throw Error('network');
    return response.json();
   }).finally(()=>{releaseCheck=null});
  const {version}=await releaseCheck;
  if (typeof version !== 'string' || !/^\d+\.\d+\.\d+$/.test(version)) throw Error('version');
  if (installingUpdate) return;
  if (newerRelease(version)) {
   availableVersion=version;
   if (manual || version!==dismissedVersion) {
    $('availableVersionMessage').textContent=`Dostępna jest wersja ${version}.`;
    updateAvailable.hidden=false;
   }
  } else {
   availableVersion=null;
   updateAvailable.hidden=true;
   if (manual) alert(`Masz aktualną wersję Deduktora: ${VERSION}.`);
  }
 } catch (error) {
  if (manual) alert(error.message==='offline'?'Brak połączenia z internetem.':'Nie udało się sprawdzić aktualizacji. Spróbuj ponownie.');
 }
}

function waitForInstallation(worker) {
 if (!worker || worker.state!=='installing') return Promise.resolve();
 return new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>finish(false),25000);
  function finish(success) {
   clearTimeout(timer);
   worker.removeEventListener('statechange',onChange);
   if (success) resolve();
   else reject(Error('install'));
  }
  function onChange() {
   if (worker.state!=='installing') finish(worker.state!=='redundant');
  }
  worker.addEventListener('statechange',onChange);
  onChange();
 });
}

function selectRelease(worker,version) {
 return new Promise((resolve,reject)=>{
  const channel=new MessageChannel();
  const timer=setTimeout(()=>finish(false),5000);
  function finish(success) {
   clearTimeout(timer);
   channel.port1.close();
   if (success) resolve();
   else reject(Error('release'));
  }
  channel.port1.onmessage=event=>finish(event.data?.selected===true);
  try {
   worker.postMessage({type:'SELECT_RELEASE',version},[channel.port2]);
  } catch {
   finish(false);
  }
 });
}

updateButton.onclick=()=>checkForUpdate(true);
$('dismissUpdate').onclick=()=>{
 dismissedVersion=availableVersion;
 updateAvailable.hidden=true;
};
installUpdate.onclick=async()=>{
 if (!availableVersion || installingUpdate) return;
 const version=availableVersion;
 installingUpdate=true;
 installUpdate.disabled=true;
 installUpdate.textContent='Aktualizowanie…';
 try {
  const registration=await registrationPromise;
  if (!registration) throw Error('registration');
  localStorage.setItem(key,JSON.stringify(db));
  await registration.update();
  await waitForInstallation(registration.installing);
  const worker=registration.waiting||registration.active;
  if (!worker) throw Error('worker');
  await selectRelease(worker,version);
  location.reload();
 } catch {
  $('availableVersionMessage').textContent=`Nie udało się włączyć wersji ${version}. Spróbuj ponownie.`;
  installingUpdate=false;
  installUpdate.disabled=false;
  installUpdate.textContent='Zaktualizuj';
 }
};

checkForUpdate();
document.addEventListener('visibilitychange',()=>{
 if (!document.hidden) checkForUpdate();
});
window.addEventListener('online',()=>checkForUpdate());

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

function solutionDatabase(c) {
 return db.books.find(book => book.id === c.bookId)?.solutionDatabase;
}

function solutionEntry(c) {
 return solutionDatabase(c)?.entries?.[String(c.number)] || null;
}

function validScannedLayout(layout, count) {
 return validMatrixAxes(layout, count) && Array.isArray(layout.labels) &&
  layout.labels.length === count && layout.labels.every(label => typeof label === 'string' && label.trim());
}

function validMatrixIcons(icons, order) {
 return Array.isArray(order) && Array.isArray(icons) && icons.length === order.length &&
  icons.every((group, index) => Array.isArray(group) && group.length === order[index]?.length &&
   group.every(icon => typeof icon === 'string' && icon.length <= 24 && !!icon.trim()));
}

function scannedLayout(c, entry) {
 const layout = solutionDatabase(c)?.matrixLayouts?.[String(c.number)];
 return validScannedLayout(layout, entry.required.length) ? layout : null;
}
function normAnswer(v){return String(v||'').toLocaleLowerCase('pl').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ł/g,'l').replace(/[^a-z0-9]+/g,' ').trim()}
function matchAnswer(value,target){const a=normAnswer(value),b=normAnswer(target);if(!a||!b)return false;if(a===b)return true;const x=a.split(' '),y=b.split(' ');return a.length>=3&&x.every(t=>y.includes(t))}
function uniqueMatch(value,targets){const exact=targets.map((t,i)=>normAnswer(t)===normAnswer(value)&&normAnswer(value)?i:-1).filter(i=>i>=0);if(exact.length===1)return exact[0];const hits=targets.map((t,i)=>matchAnswer(value,t)?i:-1).filter(i=>i>=0);return hits.length===1?hits[0]:-1}
function answerValues(c){const r=deductions(c,db.auto||'basic'),crime=crimeDeductions(c,db.auto||'basic',r);return Array.from({length:solutionEntry(c)?.required.length||c.k},(_,i)=>c.answers[i]?.trim()||(db.autoAnswers!==false?answerCandidate(c,i,crime,r)?.name:'')||'')}
function verificationSignature(c,e){return JSON.stringify([e,answerValues(c)])}
function evaluate(c,e){const vals=answerValues(c);return e.required.map((t,i)=>{const options=e.rows?.map(r=>r[i]);if(options?.every(v=>typeof v==='string')){if(i===3)return normAnswer(vals[i])===normAnswer(t);const idx=uniqueMatch(vals[i],options);return idx>=0&&normAnswer(options[idx])===normAnswer(t)}return matchAnswer(vals[i],t)})}
function refreshVerification(c){const e=solutionEntry(c),v=c.verification; $('solutionStatus').textContent=e?'Baza odpowiedzi dostępna':'Brak bazy odpowiedzi dla tej zagadki';$('checkSolution').disabled=!e;$('checkMatrix').disabled=!e?.rows||c.n!==e.rows.length||c.k!==e.required.length;$('revealSolution').hidden=!e;$('revealedSolution').hidden=true;$('checkResult').textContent='';$('motiveResult').hidden=true;document.querySelectorAll('#answers input,#answers select').forEach(inp=>inp.classList.remove('verified-ok','verified-bad'));if(!e||!v)return;if(v.signature!==verificationSignature(c,e))return;const ok=evaluate(c,e);$('checkResult').textContent=ok.every(Boolean)?'✓ Zagadka rozwiązana!':'Rozwiązanie niepoprawne. Spróbuj ponownie.';if(ok.every(Boolean)&&e.required.length===3&&e.motive){$('motiveResult').textContent='DLACZEGO?\n'+e.motive;$('motiveResult').hidden=false}}
function validDatabase(d) {
 if (d?.format !== 'deduktor-solutions-v1' || typeof d.title !== 'string' || !d.entries) return false;
 const entries = Object.entries(d.entries);
 if (Object.hasOwn(d, 'matrixLayouts')) {
  const layouts = d.matrixLayouts;
  if (!layouts || typeof layouts !== 'object' || Array.isArray(layouts)) return false;
  if (!Object.entries(layouts).every(([number, layout]) => {
   const entry = d.entries[number];
   return Object.hasOwn(d.entries, number) && validHeaderOrder(entry) && validScannedLayout(layout, entry.required.length) &&
    (!Object.hasOwn(layout, 'icons') || validMatrixIcons(layout.icons, entry.headerOrder));
  })) return false;
 }
 return entries.length > 0 && entries.every(([number, entry]) => {
  if (!/^([1-9]\d*)$/.test(number) || !Array.isArray(entry?.required) || ![3, 4].includes(entry.required.length)) return false;
  if (!entry.required.every(value => typeof value === 'string' && value.trim())) return false;
  if (entry.motive && typeof entry.motive !== 'string') return false;
  const rows = entry.rows;
  if (rows && (!Array.isArray(rows) || ![3, 4, 5].includes(rows.length) ||
      !rows.every(row => Array.isArray(row) && row.length >= entry.required.length && row.every(value => typeof value === 'string')))) return false;
  return !Object.hasOwn(entry, 'headerOrder') || validHeaderOrder(entry);
 });
}
function updateDatabaseStatus(){const d=bookDraft.solutionDatabase;$('databaseStatus').textContent=d?d.title+' · '+Object.keys(d.entries).length+' odpowiedzi':'Nie przypisano bazy';$('databaseRemove').disabled=!d}
function matrixCheck(c,e){if(!e.rows)return null;const maps=Array.from({length:c.k},(_,g)=>Array.from({length:c.n},(_,i)=>uniqueMatch(c.groups[g].items[i].name,e.rows.map(r=>r[g]||''))));let good=0,bad=0,unknown=0,empty=0;const r=deductions(c,db.auto||'basic');for(let a=0;a<c.k;a++)for(let b=a+1;b<c.k;b++)for(let i=0;i<c.n;i++)for(let j=0;j<c.n;j++){const k=`${a}:${i}:${b}:${j}`,v=c.marks[k]||r.automatic[k];if(!v||v==='y'){empty++;continue}const x=maps[a][i],y=maps[b][j];if(x<0||y<0){unknown++;continue}if((v==='g')===(x===y))good++;else bad++}return {good,bad,unknown,empty}}
function setupVerification(){
 $('configureDatabase').onclick=()=>{const c=current(),e=solutionEntry(c);if(!completeEntry(e))return;if(!confirm('Wczytać układ z bazy? Zastąpi to nagłówki i usunie oznaczenia oraz odpowiedzi tej sprawy. Notatki pozostaną.'))return;c.marks={};c.answers=['','','',''];c.done=false;delete c.verification;delete c.solvedWithoutReveal;undo=[];redo=[];applyDatabaseLayout(c,e);save();render();closeConfiguration()};
 $('loadMatrixIcons').onclick=()=>{
  const c = current();
  if (!c) return;
  const updates = matrixIconUpdates(c, solutionEntry(c));
  if (updates.length === 0) return;
  for (const {item, icon} of updates) item.icon = icon;
  save();
  drawBoard();
  refreshConfiguration(c);
  closeConfiguration();
 };
 $('databaseFile').onchange=async ev=>{try{const f=ev.target.files[0];if(!f)return;const d=JSON.parse(await f.text());if(!validDatabase(d))throw Error();if(!confirm('Przypisać bazę '+d.title+' do tej książki?'))return;bookDraft.solutionDatabase=d;updateDatabaseStatus()}catch{alert('Nieprawidłowy format bazy odpowiedzi.')}finally{ev.target.value=''}};
 $('databaseRemove').onclick=()=>{delete bookDraft.solutionDatabase;updateDatabaseStatus()};
 $('checkSolution').onclick=()=>{
  const c=current(),e=solutionEntry(c);
  if(!e)return;
  const r=deductions(c,db.auto||'basic'),crime=crimeDeductions(c,db.auto||'basic',r);
  if(r.conflicts.size||crime.conflicts.size){alert('Najpierw usuń sprzeczności.');return}
  if(answerValues(c).some(value=>!value.trim())){alert('Uzupełnij wszystkie wymagane odpowiedzi.');return}
  const correct=evaluate(c,e).every(Boolean);
  const old=c.verification||{};
  c.verification={
   attempts:(old.attempts||0)+1,
   firstCorrect:old.firstCorrect??correct,
   signature:verificationSignature(c,e),
   correct
  };
  if(correct){
   c.done=true;
   if(!c.solutionRevealed)c.solvedWithoutReveal=true;
  }
  $('done').checked=c.done;
  save();
  drawBoard();
 };
 $('checkMatrix').onclick=()=>{const c=current(),e=solutionEntry(c),v=e&&matrixCheck(c,e);if(v)alert(`Macierz: poprawne ${v.good}, błędne ${v.bad}, puste/niepewne ${v.empty}, nierozpoznane ${v.unknown}.`)};
 $('revealSolution').onclick=()=>{
  const c=current(),entry=solutionEntry(c);
  if(!entry||!confirm('Pokazać prawidłowe odpowiedzi? To ujawni rozwiązanie zagadki.'))return;
  c.solutionRevealed=true;
  save();
  $('revealedSolution').textContent=entry.required.join(' · ');
  $('revealedSolution').hidden=false;
 };
}

function completeEntry(e){return !!e&&Array.isArray(e.rows)&&[3,4,5].includes(e.rows.length)&&[3,4].includes(e.required?.length)&&e.rows.every(r=>r.length>=e.required.length&&r.slice(0,e.required.length).every(v=>typeof v==='string'&&v.trim()))&&e.required.every((_,g)=>new Set(e.rows.map(r=>normAnswer(r[g]))).size===e.rows.length);}
function answerLabels(c){const e=solutionEntry(c);return (e?.categoryLabels?.length===e?.required?.length&&e?.categoryLabels?e.categoryLabels:['KTO?','CZYM?','GDZIE?','DLACZEGO?']).slice(0,e?.required?.length||c.k).map(x=>x.toLocaleUpperCase('pl'));}
function shuffleOptions(values){const a=[...values];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a;}
function fourthOptions(c){const e=solutionEntry(c);if(e?.required?.length!==4||!completeEntry(e))return null;const values=e.rows.map(r=>r[3]);if(!Array.isArray(c.fourthOrder)||c.fourthOrder.length!==values.length||new Set(c.fourthOrder).size!==values.length||!c.fourthOrder.every(v=>values.includes(v)))c.fourthOrder=shuffleOptions(values);return c.fourthOrder;}
function configurePristine(c){const e=solutionEntry(c);if(!completeEntry(e))return false;const pristine=!c.done&&!c.notes?.trim()&&!Object.keys(c.marks||{}).length&&!c.answers?.some(v=>v?.trim())&&c.groups.every(g=>g.items.every((it,i)=>it.name===String(i+1)&&!it.img));if(!pristine)return false;return applyDatabaseLayout(c,e);}
function validHeaderOrder(entry) {
 const order = entry?.headerOrder;
 if (!completeEntry(entry) || !Array.isArray(order) || order.length !== entry.required.length) return false;
 return order.every((names, group) => {
  const values = entry.rows.map(row => row[group]);
  return Array.isArray(names) && names.length === values.length &&
   new Set(names).size === values.length && names.every(name => values.includes(name));
 });
}

function matrixIconUpdates(c, entry) {
 if (!entry || !validHeaderOrder(entry)) return [];
 const icons = scannedLayout(c, entry)?.icons;
 if (!validMatrixIcons(icons, entry.headerOrder)) return [];
 const updates = [];
 for (const [group, category] of c.groups.slice(0, c.k).entries()) {
  const names = entry.headerOrder[group];
  if (!names) continue;
  const byName = new Map(names.map((name, i) => [normAnswer(name), icons[group][i]]));
  for (const item of category.items.slice(0, c.n)) {
   const icon = byName.get(normAnswer(item.name));
   if (icon && !item.img && icon !== item.icon) updates.push({item, icon});
  }
 }
 return updates;
}

function applyDatabaseLayout(c, entry) {
 if (!completeEntry(entry)) return false;
 c.n = entry.rows.length;
 c.k = entry.required.length;
 const layout = scannedLayout(c, entry);
 const labels = layout?.labels || entry.categoryLabels || defaults;
 if (layout) c.matrixAxes = {columns:[...layout.columns], rows:[...layout.rows]};
 else delete c.matrixAxes;
 const order = entry.headerOrder && validHeaderOrder(entry) ? entry.headerOrder : null;
 for (let group = 0; group < c.k; group++) {
  c.groups[group].name = labels[group] || defaults[group];
  const names = order ? order[group] : shuffleOptions(entry.rows.map(row => row[group]));
  for (let i = 0; i < c.n; i++) c.groups[group].items[i] = {...c.groups[group].items[i], name: names[i]};
 }
 for (const {item, icon} of matrixIconUpdates(c, entry)) item.icon = icon;
 fourthOptions(c);
 return true;
}

function layoutMatchesDatabase(c, entry) {
 if (!completeEntry(entry) || c.n !== entry.rows.length || c.k !== entry.required.length) return false;
 const layout = scannedLayout(c, entry);
 if (layout) {
  const axes = matrixAxes(c);
  if (axes.columns.some((group, i) => group !== layout.columns[i]) ||
      axes.rows.some((group, i) => group !== layout.rows[i])) return false;
 }
 return Array.from({length:c.k}, (_, group) => {
  const actual = c.groups[group].items.slice(0, c.n).map(item => normAnswer(item.name));
  if (layout && validHeaderOrder(entry)) {
   return c.groups[group].name === layout.labels[group] &&
    actual.every((name, i) => name === normAnswer(entry.headerOrder[group][i]));
  }
  const expected = entry.rows.map(row => normAnswer(row[group])).sort();
  return JSON.stringify(expected) === JSON.stringify(actual.sort());
 }).every(Boolean);
}
function refreshConfiguration(c){
 const e=solutionEntry(c),complete=completeEntry(e),matches=layoutMatchesDatabase(c,e);
 $('configureDatabase').hidden=!complete||matches;
 $('loadMatrixIcons').hidden=matrixIconUpdates(c,e).length===0;
 $('configInfo').textContent=`Macierz: ${c.n} × ${c.n} · Kategorie: ${c.k}`;
 $('configDatabaseInfo').textContent=!e?'Brak bazy odpowiedzi dla tej zagadki':!complete?'Baza odpowiedzi dostępna · brak pełnego układu':matches?'Układ zgodny z bazą odpowiedzi':'Dostępny układ z bazy odpowiedzi';
}
function closeConfiguration(){if($('configuration').open)$('configuration').close()}
$('configOpen').onclick=()=>{$('crimeHighlight').checked=db.crimeHighlight===true;const c=current();if(c)refreshConfiguration(c);$('configCase').hidden=!c;$('configDanger').hidden=!c;$('automation').value=db.auto||'basic';if(!$('configuration').open)$('configuration').showModal()};
$('configX').onclick=closeConfiguration;
$('configClose').onclick=closeConfiguration;
$('configuration').addEventListener('click',e=>{if(e.target!==$('configuration'))return;const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeConfiguration()});
