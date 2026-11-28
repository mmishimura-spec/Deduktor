'use strict';
const $=id=>document.getElementById(id), key='deduktor-v1';
const defaults=['Podejrzani','Narzędzia','Miejsca','Motywy'], symbols=[['🛢️','👗','📕','🎩','🧤'],['📖','⚗️','🍾','🔑','🪶'],['🏛️','💺','🪟','🌳','🏠'],['💰','❤️','⚖️','❓','⭐']];
function fresh(){return {id:crypto.randomUUID?crypto.randomUUID():String(Date.now()),name:'Nowa sprawa',n:3,k:3,groups:defaults.map((name,g)=>({name,items:symbols[g].map((icon,i)=>({icon,name:String(i+1),img:''}))})),marks:{},answers:['','','',''],notes:'',done:false}}
let db;try{db=JSON.parse(localStorage.getItem(key))}catch{}const hadSavedCases=!!db?.cases?.length;if(!db||db.schema!==2){db={schema:2,books:[],cases:[],current:null,dark:!!db?.dark,auto:db?.auto||'basic'}}function cleanHeaders(data){for(const c of data.cases){for(const k of Object.keys(c.marks||{})){if(k.startsWith('h:'))delete c.marks[k]}}}cleanHeaders(db);let activeHeader=null;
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
let mode='g',undo=[],redo=[],draft;
const current=()=>db.cases.find(c=>c.id===db.current)||db.cases[0];const clone=x=>JSON.parse(JSON.stringify(x));
function save(touch=true){if(touch&&current())current().modified=Date.now();try{localStorage.setItem(key,JSON.stringify(db));$('status').textContent='Zapis lokalny'}catch{$('status').textContent='Błąd zapisu! Wyeksportuj kopię.'}}
function el(tag,cls,txt){const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e}
function record(){undo.push(clone(current().marks));if(undo.length>200)undo.shift();redo=[]}
function mark(k){const crimeMode=['crime','notcrime'].includes(mode),header=k.startsWith('h:');if(crimeMode!==header)return;if(header)k=k.replace('h:','crime:');record();const m=current().marks;if(!mode||m[k]===mode)delete m[k];else m[k]=mode;save();drawBoard()}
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
function drawBoard(){if(!current())return;const c=current(),b=$('board'),n=c.n,cols=[0,2,...(c.k===4?[3]:[])],rows=[1,...(c.k===4?[3]:[]),2];b.replaceChildren();const level=db.auto||'basic', result=deductions(c,level),crime=crimeDeductions(c,level,result);$('automation').value=level;$('conflicts').textContent=(result.conflicts.size||crime.conflicts.size)?'Uwaga: sprzeczne oznaczenia. Sprawdź zaznaczone pola.':'';const available=b.parentElement.clientWidth-8,label=72, vertical=25, top=26, head=62;const viewport=window.visualViewport?.height||window.innerHeight;const size=Math.max(24,Math.floor(Math.min((available-label-vertical)/(cols.length*n),(viewport-b.getBoundingClientRect().top-top-head-55)/(rows.length*n))));b.style.setProperty('--cell',size+'px');b.style.gridTemplateColumns=`${vertical}px ${label}px repeat(${cols.length*n},${size}px)`;b.style.gridTemplateRows=`${top}px ${head}px repeat(${rows.length*n},${size}px)`;
const place=(e,r,col,span=1)=>{e.style.gridRow=r;e.style.gridColumn=`${col+1} / span ${span}`;b.append(e)};
function header(g,i,axis){const item=c.groups[g].items[i],k=`h:${g}:${i}`,e=el('button','head');e.type='button';e.dataset.previewKey=axis+':'+g+':'+i;e.dataset.previewAxis=axis;e.title=item.name;e.setAttribute('aria-label',c.groups[g].name+' '+item.name);if(item.img){const im=el('img');im.src=item.img;e.append(im)}else e.append(el('span','symbol',item.icon));e.append(el('span','head-name',item.name));const ck=`crime:${g}:${i}`,cv=crime.m[ck];if(cv){const badge=el('span','crimebadge'+(crime.automatic[ck]?' inferred':''),cv==='crime'?'★':'⊘');e.append(badge);e.classList.add('crime-'+cv);e.setAttribute('aria-label',c.groups[g].name+' '+item.name+' – '+(cv==='crime'?'dotyczy zbrodni':'nie dotyczy zbrodni')+(crime.automatic[ck]?' (automatycznie)':''))}if(crime.conflicts.has(ck))e.classList.add('crimeconflict');e.removeAttribute('title');e.oncontextmenu=ev=>ev.preventDefault();e.onclick=()=>{if(['crime','notcrime'].includes(mode)){closeHeaderName();mark(k)}else toggleHeaderName(e,c.groups[g].name,item.name)};return e}
cols.forEach((g,j)=>{place(el('div','group',c.groups[g].name),1,2+j*n,n);for(let i=0;i<n;i++)place(header(g,i,'col'),2,2+j*n+i)});
rows.forEach((g,j)=>{const side=el('div','sidegroup',c.groups[g].name);side.style.gridColumn='1';side.style.gridRow=`${3+j*n} / span ${n}`;b.append(side);for(let i=0;i<n;i++){const h=header(g,i,'row');place(h,3+j*n+i,1);cols.forEach((cg,l)=>{if(l>=cols.length-j)return;for(let z=0;z<n;z++){const k=g<cg?`${g}:${i}:${cg}:${z}`:`${cg}:${z}:${g}:${i}`,e=el('button','cell');e.setAttribute('aria-label',`${c.groups[g].items[i].name} / ${c.groups[cg].items[z].name}`);if(z===0)e.style.borderLeft='2px solid var(--blockline)';if(i===0)e.style.borderTop='2px solid var(--blockline)';if(z===n-1)e.style.borderRight='2px solid var(--blockline)';if(i===n-1)e.style.borderBottom='2px solid var(--blockline)';const manual=c.marks[k],auto=result.automatic[k],v=manual||auto;const hi=crimeHighlight(crime,g,i,cg,z,j,l,n,cols.length,db.crimeHighlight===true,v,result.conflicts.has(k));if(hi.row||hi.col){e.classList.add('crime-track');if(hi.row&&hi.col)e.classList.add('crime-cross');for(const edge of ['left','right','top','bottom'])if(hi[edge])e.classList.add('track-'+edge);}if(v){const s=el('span',manual?'':'automatic',v==='g'?'✓':v==='r'?'×':'?');s.style.setProperty('--mark',colors[v]);s.style.background=manual?colors[v]:colors[v]+'35';e.append(s)}if(result.conflicts.has(k))e.classList.add('conflict');e.onclick=()=>mark(k);place(e,3+j*n+i,2+l*n+z)}})}});const star=el('button','star','☆');if(c.marks.star)star.style.background=colors[c.marks.star];star.onclick=()=>mark('star');place(star,3+(cols.length-1)*n+Math.floor(n/2),2+(cols.length-1)*n+Math.floor(n/2));syncAnswers(c,crime,result);refreshVerification(c);$('undo').disabled=!undo.length;$('redo').disabled=!redo.length;positionHeaderName()}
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
$('cases').onclick=openLibrary;$('new').onclick=()=>{openLibrary()};$('theme').onclick=()=>{db.dark=!db.dark;render()};$('notes').oninput=e=>{current().notes=e.target.value;save()};$('done').onchange=e=>{current().done=e.target.checked;save();render()};document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{mode=b.dataset.mode;if(['crime','notcrime'].includes(mode))closeHeaderName();document.querySelectorAll('[data-mode]').forEach(x=>{x.classList.toggle('active',x===b);x.setAttribute('aria-pressed',String(x===b))})});document.querySelector('[data-mode=g]').click();$('undo').onclick=()=>{redo.push(clone(current().marks));current().marks=undo.pop();drawBoard();save()};$('redo').onclick=()=>{undo.push(clone(current().marks));current().marks=redo.pop();drawBoard();save()};$('clear').onclick=()=>{if(confirm('Wyczyścić oznaczenia macierzy?')){record();current().marks={};drawBoard();save();closeConfiguration()}};
function openEdit(){draft=clone(current());$('ename').value=draft.name;$('en').value=draft.n;$('ek').value=draft.k;fields();$('editor').showModal()}
function fields(){$('fields').replaceChildren();draft.groups.slice(0,+$('ek').value).forEach((g,j)=>{const title=el('input');title.value=g.name;title.oninput=()=>g.name=title.value;$('fields').append(el('hr'),title);g.items.slice(0,+$('en').value).forEach((it,i)=>{const row=el('div','editrow'),icon=el('input'),name=el('input'),file=el('input'),pick=el('button','','Obraz'),remove=el('button','','×');icon.value=it.icon;icon.setAttribute('aria-label','Symbol');icon.oninput=()=>it.icon=icon.value;name.value=it.name;name.setAttribute('aria-label','Nazwa elementu');name.oninput=()=>it.name=name.value;file.type='file';file.accept='image/*';file.hidden=true;pick.onclick=()=>file.click();file.onchange=()=>{const f=file.files[0];if(!f)return;const reader=new FileReader();reader.onload=()=>{const im=new Image();im.onload=()=>{const cv=document.createElement('canvas');const scale=Math.min(1,128/Math.max(im.width,im.height));cv.width=Math.max(1,im.width*scale);cv.height=Math.max(1,im.height*scale);cv.getContext('2d').drawImage(im,0,0,cv.width,cv.height);it.img=cv.toDataURL('image/png');fields()};im.src=reader.result};reader.readAsDataURL(f)};remove.onclick=()=>{it.img='';fields()};row.append(icon,name,pick,file);if(it.img){const im=el('img');im.src=it.img;row.append(im,remove)}$('fields').append(row)})})}
$('edit').onclick=()=>{closeConfiguration();openEdit()};$('en').onchange=fields;$('ek').onchange=fields;$('cancel').onclick=()=>$('editor').close();$('saveedit').onclick=()=>{const n=+$('en').value,k=+$('ek').value;if(n!==draft.n||k!==draft.k){if(Object.keys(draft.marks).length&&!confirm('Zmiana rozmiaru usunie oznaczenia. Kontynuować?'))return;draft.marks={}}draft.n=n;draft.k=k;draft.name=$('ename').value.trim()||'Nowa sprawa';draft.modified=Date.now();db.cases[db.cases.findIndex(x=>x.id===draft.id)]=draft;$('editor').close();switchTo(draft.id)};$('delete').onclick=()=>{if(!confirm('Usunąć tę sprawę?'))return;db.cases=db.cases.filter(x=>x.id!==current().id);$('editor').close();switchTo(db.cases[0]?.id||null)};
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
const existing=db.cases.filter(c=>c.bookId===b.id),byNum=new Map(existing.map(c=>[c.number,c]));let nums=b.generate?Array.from({length:b.total},(_,i)=>i+1):existing.map(c=>c.number);nums=nums.filter(n=>{const c=byNum.get(n);return (!q||`${n} ${c?.name||'Zagadka '+n}`.toLocaleLowerCase('pl').includes(q))&&(filter==='all'||(filter==='done'?c?.done:filter==='new'?!c:!!c&&!c.done))});if(sort==='recent')nums.sort((a,z)=>(byNum.get(z)?.modified||0)-(byNum.get(a)?.modified||0)||a-z);else if(sort==='name')nums.sort((a,z)=>(byNum.get(a)?.name||'Zagadka '+a).localeCompare(byNum.get(z)?.name||'Zagadka '+z,'pl',{numeric:true}));else nums.sort((a,z)=>a-z);$('libcount').textContent=`Zakończone: ${existing.filter(c=>c.done).length} / ${b.total} · Wyniki: ${nums.length}`;for(const n of nums){const c=byNum.get(n),row=el('div','librow'+(c&&c.id===db.current?' current':'')),info=el('div','libinfo');info.append(el('strong','',c?`${n}. ${c.name}`:'Zagadka '+n),el('div','muted',c?(c.done?'✓ Zakończona':'W toku'):'Nierozpoczęta'));if(c){const {total,filled}=libraryProgress(c);info.append(el('div','muted',`${filled}/${total} pól ręcznie`));}row.append(info,action(c?'Otwórz':'Rozpocznij',()=>startCase(b,n)));if(c)row.append(action('Przenieś',()=>{const choices=db.books.filter(x=>x.id!==b.id);if(!choices.length){alert('Dodaj inną książkę.');return}const target=Number(prompt(choices.map((x,i)=>`${i+1}. ${bookLabel(x)}`).join('\n')+'\nWybierz numer książki'));const dest=choices[target-1];if(!dest)return;const num=Number(prompt('Numer zagadki w książce docelowej',String(c.number)));if(!Number.isInteger(num)||num<1||num>dest.total||db.cases.some(x=>x.bookId===dest.id&&x.number===num)){alert('Numer niedostępny.');return}c.bookId=dest.id;c.number=num;delete c.verification;render();drawLibrary()}),action('Usuń',()=>{if(!confirm('Usunąć postęp tej zagadki?'))return;db.cases=db.cases.filter(x=>x.id!==c.id);switchTo(current()?.id||null);drawLibrary()}));list.append(row)}}
$('libback').onclick=()=>{selectedBook=null;$('libsearch').value='';drawLibrary()};$('libsearch').oninput=drawLibrary;$('libfilter').onchange=drawLibrary;$('libsort').onchange=drawLibrary;$('libclose').onclick=()=>$('library').close();$('libnew').onclick=()=>{const b=db.books.find(x=>x.id===selectedBook);if(!b){editBook();return}const n=Number(prompt('Numer zagadki (1–'+b.total+')'));if(Number.isInteger(n)&&n>=1&&n<=b.total)startCase(b,n)};$('emptyopen').onclick=openLibrary;
function activeBook(){return db.books.find(b=>b.id===current()?.bookId)}
function refreshCaseNav(c){const b=activeBook(),numbered=!!b&&Number.isInteger(c.number)&&c.number>=1&&c.number<=b.total;$('title').hidden=numbered;$('title').textContent=`${bookLabel(b)} · ${c.name} · ${c.n} × ${c.n} · ${c.k} kategorie`;for(const id of ['casePrev','caseNext','casePickerOpen'])$(id).hidden=!numbered;if(!numbered)return;$('casePickerOpen').textContent=`${bookLabel(b)} · Zagadka ${c.number} / ${b.total} · ${c.n} × ${c.n} ▾`;$('casePrev').disabled=c.number<=1;$('caseNext').disabled=c.number>=b.total;}
function jumpCase(n){const b=activeBook(),c=current();if(!b||!Number.isInteger(n)||n<1||n>b.total)return;save(false);if(c.number===n){if($('casePicker').open)$('casePicker').close();return}startCase(b,n)}
function drawCasePicker(){const b=activeBook();if(!b)return;const byNum=new Map(db.cases.filter(c=>c.bookId===b.id).map(c=>[c.number,c])),filter=$('pickerFilter').value,grid=$('pickerGrid');grid.replaceChildren();let done=0,first=null;$('pickerBook').textContent=bookLabel(b);for(let n=1;n<=b.total;n++){const c=byNum.get(n),state=c?.done?'done':c?'started':'new';if(state==='done')done++;if(state==='new'&&first===null)first=n;if(filter!=='all'&&!(filter==='unsolved'&&state!=='done')&&filter!==state)continue;const button=action(String(n),()=>jumpCase(n));button.className='pick-'+state;button.setAttribute('aria-label',`Zagadka ${n}, ${state==='done'?'zakończona':state==='started'?'rozpoczęta':'nierozpoczęta'}`);button.title=c?.name||`Zagadka ${n}`;if(n===current()?.number)button.setAttribute('aria-current','true');grid.append(button)}$('pickerCount').textContent=`Zakończone: ${done} / ${b.total} (${Math.round(100*done/b.total)}%)`;$('pickerProgress').style.width=100*done/b.total+'%';$('pickerEmpty').hidden=!!grid.children.length;$('pickerFirst').disabled=first===null;$('pickerFirst').onclick=()=>{if(first!==null)jumpCase(first)}}
$('casePickerOpen').onclick=()=>{if(!activeBook())return;$('pickerFilter').value='all';drawCasePicker();$('casePicker').showModal();$('pickerGrid').scrollTop=0;$('pickerGrid').querySelector('[aria-current=true]')?.scrollIntoView({block:'nearest'})};$('pickerClose').onclick=()=>$('casePicker').close();$('pickerFilter').onchange=()=>{drawCasePicker();$('pickerGrid').scrollTop=0};$('casePrev').onclick=()=>jumpCase(current()?.number-1);$('caseNext').onclick=()=>jumpCase(current()?.number+1);
$('casePicker').addEventListener('click',e=>{if(e.target!==$('casePicker'))return;const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)$('casePicker').close()});
$('export').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(db,null,2)],{type:'application/json'})),a=el('a');a.href=url;a.download='deduktor-kopia.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)};$('import').onclick=()=>$('importfile').click();$('importfile').onchange=async e=>{try{const d=JSON.parse(await e.target.files[0].text());if(d.schema!==2||!Array.isArray(d.books)||!Array.isArray(d.cases)||!d.cases.every(c=>typeof c.id==='string'&&typeof c.name==='string'&&[3,4,5].includes(c.n)&&[3,4].includes(c.k)&&c.groups?.length===4&&c.groups.every(g=>typeof g.name==='string'&&g.items?.length===5&&g.items.every(i=>typeof i.name==='string'&&typeof i.icon==='string'&&typeof i.img==='string'&&(!i.img||i.img.startsWith('data:image/'))))&&c.marks&&Array.isArray(c.answers)))throw Error();if(confirm('Zastąpić wszystkie lokalne książki, sprawy i postępy danymi z kopii zapasowej?')){cleanHeaders(d);db=d;switchTo(current()?.id||null);closeConfiguration()}}catch{alert('Nieprawidłowy plik kopii.')}e.target.value=''};$('crimeHighlight').onchange=e=>{db.crimeHighlight=e.target.checked;save(false);drawBoard()};$('automation').onchange=e=>{db.auto=e.target.value;save();drawBoard()};$('autoAnswers').onchange=e=>{db.autoAnswers=e.target.checked;save(false);drawBoard()};setupVerification();render();window.addEventListener('resize',drawBoard);window.visualViewport?.addEventListener('resize',drawBoard);
const VERSION='1.1.11';$('appVersion').textContent='v'+VERSION;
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

function solutionEntry(c){return db.books.find(b=>b.id===c.bookId)?.solutionDatabase?.entries?.[String(c.number)]||null}
function normAnswer(v){return String(v||'').toLocaleLowerCase('pl').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ł/g,'l').replace(/[^a-z0-9]+/g,' ').trim()}
function matchAnswer(value,target){const a=normAnswer(value),b=normAnswer(target);if(!a||!b)return false;if(a===b)return true;const x=a.split(' '),y=b.split(' ');return a.length>=3&&x.every(t=>y.includes(t))}
function uniqueMatch(value,targets){const exact=targets.map((t,i)=>normAnswer(t)===normAnswer(value)&&normAnswer(value)?i:-1).filter(i=>i>=0);if(exact.length===1)return exact[0];const hits=targets.map((t,i)=>matchAnswer(value,t)?i:-1).filter(i=>i>=0);return hits.length===1?hits[0]:-1}
function answerValues(c){const r=deductions(c,db.auto||'basic'),crime=crimeDeductions(c,db.auto||'basic',r);return Array.from({length:solutionEntry(c)?.required.length||c.k},(_,i)=>c.answers[i]?.trim()||(db.autoAnswers!==false?answerCandidate(c,i,crime,r)?.name:'')||'')}
function verificationSignature(c,e){return JSON.stringify([e,answerValues(c)])}
function evaluate(c,e){const vals=answerValues(c);return e.required.map((t,i)=>{const options=e.rows?.map(r=>r[i]);if(options?.every(v=>typeof v==='string')){if(i===3)return normAnswer(vals[i])===normAnswer(t);const idx=uniqueMatch(vals[i],options);return idx>=0&&normAnswer(options[idx])===normAnswer(t)}return matchAnswer(vals[i],t)})}
function refreshVerification(c){const e=solutionEntry(c),v=c.verification; $('solutionStatus').textContent=e?'Baza odpowiedzi dostępna':'Brak bazy odpowiedzi dla tej zagadki';$('checkSolution').disabled=!e;$('checkMatrix').disabled=!e?.rows||c.n!==e.rows.length||c.k!==e.required.length;$('revealSolution').hidden=!e;$('revealedSolution').hidden=true;$('checkResult').textContent='';$('motiveResult').hidden=true;document.querySelectorAll('#answers input,#answers select').forEach(inp=>inp.classList.remove('verified-ok','verified-bad'));if(!e||!v)return;if(v.signature!==verificationSignature(c,e))return;const ok=evaluate(c,e);$('checkResult').textContent=ok.every(Boolean)?'✓ Zagadka rozwiązana!':'Rozwiązanie niepoprawne. Spróbuj ponownie.';if(ok.every(Boolean)&&e.required.length===3&&e.motive){$('motiveResult').textContent='DLACZEGO?\n'+e.motive;$('motiveResult').hidden=false}}
function validDatabase(d){return d?.format==='deduktor-solutions-v1'&&typeof d.title==='string'&&d.entries&&Object.keys(d.entries).length>0&&Object.entries(d.entries).every(([k,e])=>/^([1-9]\d*)$/.test(k)&&Array.isArray(e.required)&&[3,4].includes(e.required.length)&&e.required.every(x=>typeof x==='string'&&x.trim())&&(!e.motive||typeof e.motive==='string')&&(!e.rows||(Array.isArray(e.rows)&&[3,4,5].includes(e.rows.length)&&e.rows.every(r=>Array.isArray(r)&&r.length>=e.required.length&&r.every(x=>typeof x==='string')))))}
function updateDatabaseStatus(){const d=bookDraft.solutionDatabase;$('databaseStatus').textContent=d?d.title+' · '+Object.keys(d.entries).length+' odpowiedzi':'Nie przypisano bazy';$('databaseRemove').disabled=!d}
function matrixCheck(c,e){if(!e.rows)return null;const maps=Array.from({length:c.k},(_,g)=>Array.from({length:c.n},(_,i)=>uniqueMatch(c.groups[g].items[i].name,e.rows.map(r=>r[g]||''))));let good=0,bad=0,unknown=0,empty=0;const r=deductions(c,db.auto||'basic');for(let a=0;a<c.k;a++)for(let b=a+1;b<c.k;b++)for(let i=0;i<c.n;i++)for(let j=0;j<c.n;j++){const k=`${a}:${i}:${b}:${j}`,v=c.marks[k]||r.automatic[k];if(!v||v==='y'){empty++;continue}const x=maps[a][i],y=maps[b][j];if(x<0||y<0){unknown++;continue}if((v==='g')===(x===y))good++;else bad++}return {good,bad,unknown,empty}}
function setupVerification(){
 $('configureDatabase').onclick=()=>{const c=current(),e=solutionEntry(c);if(!completeEntry(e))return;if(!confirm('Wczytać układ z bazy? Zastąpi to nagłówki i usunie oznaczenia oraz odpowiedzi tej sprawy. Notatki pozostaną.'))return;c.marks={};c.answers=['','','',''];c.done=false;delete c.verification;undo=[];redo=[];applyDatabaseLayout(c,e);save();render();closeConfiguration()};
 $('databaseFile').onchange=async ev=>{try{const f=ev.target.files[0];if(!f)return;const d=JSON.parse(await f.text());if(!validDatabase(d))throw Error();if(!confirm('Przypisać bazę '+d.title+' do tej książki?'))return;bookDraft.solutionDatabase=d;updateDatabaseStatus()}catch{alert('Nieprawidłowy format bazy odpowiedzi.')}finally{ev.target.value=''}};
 $('databaseRemove').onclick=()=>{delete bookDraft.solutionDatabase;updateDatabaseStatus()};
 $('checkSolution').onclick=()=>{const c=current(),e=solutionEntry(c);if(!e)return;const r=deductions(c,db.auto||'basic'),cr=crimeDeductions(c,db.auto||'basic',r);if(r.conflicts.size||cr.conflicts.size){alert('Najpierw usuń sprzeczności.');return}if(answerValues(c).some(v=>!v.trim())){alert('Uzupełnij wszystkie wymagane odpowiedzi.');return}const ok=evaluate(c,e),all=ok.every(Boolean);const old=c.verification||{};c.verification={attempts:(old.attempts||0)+1,firstCorrect:old.firstCorrect??all,signature:verificationSignature(c,e),correct:all};if(all)c.done=true;$('done').checked=c.done;save();refreshVerification(c)};
 $('checkMatrix').onclick=()=>{const c=current(),e=solutionEntry(c),v=e&&matrixCheck(c,e);if(v)alert(`Macierz: poprawne ${v.good}, błędne ${v.bad}, puste/niepewne ${v.empty}, nierozpoznane ${v.unknown}.`)};
 $('revealSolution').onclick=()=>{const e=solutionEntry(current());if(e&&confirm('Pokazać prawidłowe odpowiedzi? To ujawni rozwiązanie zagadki.')){$('revealedSolution').textContent=e.required.join(' · ');$('revealedSolution').hidden=false}};
}

function completeEntry(e){return !!e&&Array.isArray(e.rows)&&[3,4,5].includes(e.rows.length)&&[3,4].includes(e.required?.length)&&e.rows.every(r=>r.length>=e.required.length&&r.slice(0,e.required.length).every(v=>typeof v==='string'&&v.trim()))&&e.required.every((_,g)=>new Set(e.rows.map(r=>normAnswer(r[g]))).size===e.rows.length);}
function answerLabels(c){const e=solutionEntry(c);return (e?.categoryLabels?.length===e?.required?.length&&e?.categoryLabels?e.categoryLabels:['KTO?','CZYM?','GDZIE?','DLACZEGO?']).slice(0,e?.required?.length||c.k).map(x=>x.toLocaleUpperCase('pl'));}
function shuffleOptions(values){const a=[...values];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a;}
function fourthOptions(c){const e=solutionEntry(c);if(e?.required?.length!==4||!completeEntry(e))return null;const values=e.rows.map(r=>r[3]);if(!Array.isArray(c.fourthOrder)||c.fourthOrder.length!==values.length||new Set(c.fourthOrder).size!==values.length||!c.fourthOrder.every(v=>values.includes(v)))c.fourthOrder=shuffleOptions(values);return c.fourthOrder;}
function configurePristine(c){const e=solutionEntry(c);if(!completeEntry(e))return false;const pristine=!c.done&&!c.notes?.trim()&&!Object.keys(c.marks||{}).length&&!c.answers?.some(v=>v?.trim())&&c.groups.every(g=>g.items.every((it,i)=>it.name===String(i+1)&&!it.img));if(!pristine)return false;return applyDatabaseLayout(c,e);}
function applyDatabaseLayout(c,e){if(!completeEntry(e))return false;c.n=e.rows.length;c.k=e.required.length;const labels=e.categoryLabels||defaults;for(let g=0;g<c.k;g++){c.groups[g].name=labels[g]||defaults[g];const names=shuffleOptions(e.rows.map(r=>r[g]));for(let i=0;i<c.n;i++)c.groups[g].items[i]={...c.groups[g].items[i],name:names[i]};}fourthOptions(c);return true;}

function layoutMatchesDatabase(c,e){
 if(!completeEntry(e)||c.n!==e.rows.length||c.k!==e.required.length)return false;
 return Array.from({length:c.k},(_,g)=>{
  const expected=e.rows.map(r=>normAnswer(r[g])).sort();
  const actual=c.groups[g].items.slice(0,c.n).map(it=>normAnswer(it.name)).sort();
  return JSON.stringify(expected)===JSON.stringify(actual);
 }).every(Boolean);
}
function refreshConfiguration(c){
 const e=solutionEntry(c),complete=completeEntry(e),matches=layoutMatchesDatabase(c,e);
 $('configureDatabase').hidden=!complete||matches;
 $('configInfo').textContent=`Macierz: ${c.n} × ${c.n} · Kategorie: ${c.k}`;
 $('configDatabaseInfo').textContent=!e?'Brak bazy odpowiedzi dla tej zagadki':!complete?'Baza odpowiedzi dostępna · brak pełnego układu':matches?'Układ zgodny z bazą odpowiedzi':'Dostępny układ z bazy odpowiedzi';
}
function closeConfiguration(){if($('configuration').open)$('configuration').close()}
$('configOpen').onclick=()=>{$('crimeHighlight').checked=db.crimeHighlight===true;const c=current();if(c)refreshConfiguration(c);$('configCase').hidden=!c;$('configDanger').hidden=!c;$('automation').value=db.auto||'basic';if(!$('configuration').open)$('configuration').showModal()};
$('configX').onclick=closeConfiguration;
$('configClose').onclick=closeConfiguration;
$('configuration').addEventListener('click',e=>{if(e.target!==$('configuration'))return;const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeConfiguration()});
