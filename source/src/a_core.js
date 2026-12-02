const PIN='1111';
const TITLE='الموجه الصحي المدرسي';
const $=(s,r=document)=>r.querySelector(s);
const $$=(s,r=document)=>Array.from(r.querySelectorAll(s));
function h(tag,props,...kids){
  const el=document.createElement(tag);
  if(props)for(const k in props){
    const v=props[k]; if(v==null||v===false)continue;
    if(k==='class')el.className=v;
    else if(k==='html')el.innerHTML=v;
    else if(k==='style'){ if(typeof v==='string')el.setAttribute('style',v); else Object.assign(el.style,v); }
    else if(k==='dataset')Object.assign(el.dataset,v);
    else if(k.slice(0,2)==='on')el.addEventListener(k.slice(2),v);
    else el.setAttribute(k,v===true?'':v);
  }
  for(const c of kids.flat(Infinity)){ if(c==null||c===false)continue; el.append(c.nodeType?c:document.createTextNode(String(c))); }
  return el;
}
const uid=(()=>{let n=0;return()=>'b'+Date.now().toString(36)+(n++).toString(36)+Math.random().toString(36).slice(2,4);})();
const clone=o=>JSON.parse(JSON.stringify(o));
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const PT=(()=>{const d=document.createElement('div');try{d.contentEditable='plaintext-only';}catch(e){return 'true';}return d.contentEditable==='plaintext-only'?'plaintext-only':'true';})();

/* ---------- icons ---------- */
const IC={
plus:'M12 5v14M5 12h14',minus:'M5 12h14',
trash:'M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3',
copy:'M9 9h10a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V10a1 1 0 0 1 1-1zM5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1',
dup:'M8 8h12v12H8zM4 16V4h12',
up:'M6 15l6-6 6 6',down:'M6 9l6 6 6-6',left:'M15 6l-6 6 6 6',right:'M9 6l6 6-6 6',
grip:'M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01',
image:'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M9 9.5h.01',
file:'M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5M9 13h6M9 17h6',
video:'M3 6h12a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1zM16 10l6-3v10l-6-3',
table:'M3 5h18v14H3zM3 10h18M3 15h18M9 5v14M15 5v14',
text:'M5 7V5h14v2M12 5v14M9 19h6',heading:'M6 4v16M18 4v16M6 12h12',
award:'M12 3a6 6 0 1 0 0 12 6 6 0 0 0 0-12zM9 14l-1 7 4-2 4 2-1-7',
palette:'M12 3a9 9 0 1 0 0 18c1.5 0 2-1 1.5-2.2-.5-1.3.3-2.3 1.7-2.3H17a4 4 0 0 0 4-4c0-5-4-9.5-9-9.5zM7.5 11h.01M10 7.5h.01M14.5 7.5h.01',
undo:'M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3',redo:'M15 14l5-5-5-5M20 9H10a6 6 0 0 0 0 12h3',
save:'M5 3h11l3 3v15H5zM8 3v5h7V3M8 21v-7h8v7',
lock:'M6 11h12v10H6zM8 11V7a4 4 0 0 1 8 0v4',
pencil:'M4 20h4L19 9l-4-4L4 16zM13 7l4 4',check:'M5 13l4 4L19 7',x:'M6 6l12 12M18 6L6 18',
paste:'M9 4h6v3H9zM7 5H5v16h14V5h-2M9 12h6M9 16h4',
download:'M12 4v11M7 11l5 5 5-5M5 20h14',upload:'M12 16V5M7 9l5-5 5 5M5 20h14',
link:'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
bold:'M7 5h6a3.5 3.5 0 0 1 0 7H7zM7 12h7a3.5 3.5 0 0 1 0 7H7z',italic:'M10 5h8M6 19h8M14 5l-4 14',underline:'M7 4v7a5 5 0 0 0 10 0V4M5 21h14',
list:'M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01',olist:'M10 6h10M10 12h10M10 18h10M4 5l1-1v4M4 13h2l-2 3h2',
alR:'M3 6h18M9 12h12M3 18h18',alC:'M3 6h18M7 12h10M3 18h18',alL:'M3 6h18M3 12h12M3 18h18',
settings:'M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0M14 4v4M8 10v4M16 16v4',
eye:'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
search:'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM21 21l-5-5',
book:'M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 19a2 2 0 0 0 2 2h13',
user:'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0',
users:'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2 20a7 7 0 0 1 14 0M16 4a3.5 3.5 0 0 1 0 7M18 14a7 7 0 0 1 4 6',
calendar:'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
heart:'M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z',
chart:'M4 20V10M10 20V4M16 20v-8M22 20H2',pulse:'M3 12h4l3-8 4 16 3-8h4',clip:'M5 4h14v17H5zM9 4V2h6v2M9 10h6M9 14h6',
spark:'M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z',leaf:'M5 19c0-8 5-14 14-14 0 9-6 14-14 14zM5 19l8-8',
expand:'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',collapse:'M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5',
chev:'M6 9l6 6 6-6',home:'M4 11l8-7 8 7v9H4zM10 20v-6h4v6'
};
const ico=(n,s=18)=>'<svg viewBox="0 0 24 24" width="'+s+'" height="'+s+'" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+(IC[n]||'')+'"/></svg>';
const TABICON={intro:'book',cv:'user',plan:'calendar',programs:'heart',committees:'users',meetings:'clip',activations:'spark',cases:'pulse',reports:'chart'};

/* ---------- state ---------- */
let S=JSON.parse($('#site-data').textContent);
S.media=S.media||{};
for(const k in S.media){const m=S.media[k];if(m&&m.aid)m.src='/_blob/'+m.aid;}
const BASE_MEDIA=new Set(Object.keys(S.media));
const UI={edit:false,sem:0,tab:0,sel:null,open:new Set(),shut:new Set(),clip:null,filter:''};
let dirty=false,hist=[],hidx=-1,histTimer=null,draftTimer=null,statusKind='saved';
const curSem=()=>S.sems[UI.sem]||S.sems[0];
const curTab=()=>{const s=curSem();return s.tabs[UI.tab]||s.tabs[0];};

/* ---------- sanitizer ---------- */
const OK_TAGS=new Set(['B','STRONG','I','EM','U','BR','P','DIV','SPAN','UL','OL','LI','A','FONT','H3','H4','MARK','SUB','SUP']);
const DROP_TAGS=new Set(['SCRIPT','STYLE','IFRAME','OBJECT','EMBED','LINK','META','SVG','FORM','INPUT','BUTTON','TEXTAREA','SELECT','IMG','VIDEO','AUDIO']);
const OK_PROPS=new Set(['color','background-color','background','font-size','font-weight','font-style','text-decoration','text-decoration-line','text-align']);
function cleanStyle(s){
  return s.split(';').map(x=>x.trim()).filter(Boolean).filter(d=>{
    const i=d.indexOf(':'); if(i<0)return false;
    const p=d.slice(0,i).trim().toLowerCase(), v=d.slice(i+1).trim();
    return OK_PROPS.has(p)&&/^[#\w\s.,()%\-]+$/.test(v)&&!/url|expression|javascript/i.test(v);
  }).join(';');
}
function clean(html){
  if(!html)return '';
  const doc=new DOMParser().parseFromString('<body>'+html,'text/html');
  (function walk(n){
    Array.from(n.childNodes).forEach(c=>{
      if(c.nodeType===3)return;
      if(c.nodeType!==1){c.remove();return;}
      if(DROP_TAGS.has(c.tagName)){c.remove();return;}
      if(!OK_TAGS.has(c.tagName)){walk(c);c.replaceWith(...c.childNodes);return;}
      Array.from(c.attributes).forEach(a=>{
        const nm=a.name;
        if(nm==='style'){const v=cleanStyle(a.value);if(v)c.setAttribute('style',v);else c.removeAttribute('style');}
        else if(nm==='href'&&c.tagName==='A'){
          if(!/^(https?:|mailto:|tel:)/i.test(a.value.trim()))c.removeAttribute('href');
          else{c.setAttribute('target','_blank');c.setAttribute('rel','noopener');}
        }
        else if(nm==='color'&&c.tagName==='FONT'&&/^[#\w]+$/.test(a.value)){}
        else if(nm==='size'&&c.tagName==='FONT'&&/^[1-7]$/.test(a.value)){}
        else if((nm==='target'||nm==='rel')&&c.tagName==='A'){}
        else c.removeAttribute(nm);
      });
      walk(c);
    });
  })(doc.body);
  return doc.body.innerHTML;
}
function plainPaste(e){
  e.preventDefault();
  const t=(e.clipboardData||window.clipboardData).getData('text/plain');
  document.execCommand('insertText',false,t);
}

/* ---------- toast / modal / popover ---------- */
function toast(msg,opts={}){
  const box=$('#toasts'); if(!box)return;
  const t=h('div',{class:'toast'},h('span',null,msg));
  if(opts.action)t.append(h('button',{onclick:()=>{opts.action.fn();t.remove();}},opts.action.label));
  box.append(t);
  const ms=opts.ms||3800;
  setTimeout(()=>t.classList.add('out'),ms);
  setTimeout(()=>t.remove(),ms+400);
}
function modal(title,body,buttons,cls){
  const ov=h('div',{class:'ov',onmousedown:e=>{if(e.target===ov)close();}});
  function close(){ov.remove();}
  const box=h('div',{class:'mdl '+(cls||''),role:'dialog'},
    h('div',{class:'mh'},h('h3',null,title),h('button',{class:'x',title:'إغلاق',onclick:close,html:ico('x')})),
    h('div',{class:'mb'},body),
    (buttons&&buttons.length)?h('div',{class:'mf'},buttons.map(b=>h('button',{class:'btn '+(b.cls||''),onclick:()=>{if(b.fn&&b.fn()===false)return;if(!b.keep)close();}},b.label))):null);
  ov.append(box);document.body.append(ov);
  return {close,box};
}
function closePop(){$$('.pop').forEach(p=>p.remove());}
function popover(anchor,content){
  closePop();
  const r=anchor.getBoundingClientRect();
  const p=h('div',{class:'pop',onmousedown:e=>e.stopPropagation()},content);
  document.body.append(p);
  const pw=p.offsetWidth,ph=p.offsetHeight;
  let left=clamp(r.left+r.width/2-pw/2,8,innerWidth-pw-8);
  let top=r.bottom+8; if(top+ph>innerHeight-8)top=Math.max(8,r.top-ph-8);
  p.style.left=left+'px';p.style.top=top+'px';
  return p;
}

/* ---------- capabilities ---------- */
const caps={};
async function cap(n){
  if(n in caps)return caps[n];
  let v=null;
  try{if(window.claude&&window.claude.use)v=await window.claude.use(n);}catch(e){v=null;}
  caps[n]=v||null;return caps[n];
}

/* ---------- hosted backend (Vercel) ---------- */
// عند فتح الصفحة من موقع مستضاف (وليس من Claude) تُقرأ التعديلات المحفوظة من /api/content
// ويتم الحفظ والرفع عبر /api/save و/api/upload بعد التحقق من الرمز السري على الخادم.
const HOST={on:false,cfg:false,tok:'',exp:0,stamp:0};
const HOST_MAX=4.3*1024*1024;
const hostAuthed=()=>HOST.on&&HOST.cfg&&!!HOST.tok&&HOST.exp>Date.now();
function hostApply(d){
  if(!d||!d.state||!(d.savedAt>(S.savedAt||0)))return false;
  const o=d.state;
  if(o.theme)S.theme=o.theme;
  if(o.hero)S.hero=o.hero;
  if(o.footer)S.footer=o.footer;
  if(Array.isArray(o.sems))S.sems=o.sems;
  Object.assign(S.media,o.media||{});
  S.savedAt=d.savedAt;
  return true;
}
async function hostApi(path,o){
  o=o||{};
  const hd={};
  if(o.auth){
    if(!hostAuthed()){const e=new Error('unauthorized');e.status=401;throw e;}
    hd.authorization='Bearer '+HOST.tok;
  }
  let body=o.body;
  if(body!==undefined&&!(body instanceof Blob)){hd['content-type']='application/json';body=JSON.stringify(body);}
  if(o.headers)Object.assign(hd,o.headers);
  const r=await fetch(path,{method:o.method||'GET',headers:hd,body,cache:'no-store'});
  let d=null;try{d=await r.json();}catch(e){}
  if(!r.ok){const e=new Error((d&&d.error)||('http_'+r.status));e.status=r.status;e.data=d;throw e;}
  return d;
}
async function hostBoot(){
  if(window.claude||!/^https?:$/.test(location.protocol))return;
  try{
    const ctl=new AbortController();const to=setTimeout(()=>ctl.abort(),4000);
    const r=await fetch('/api/content',{signal:ctl.signal,headers:{accept:'application/json'}});
    clearTimeout(to);
    if(r.ok){
      const d=await r.json();
      if(d&&d.ok===true){HOST.on=true;HOST.cfg=!!d.configured;HOST.stamp=d.savedAt||0;hostApply(d);}
    }
  }catch(e){}
  try{const t=JSON.parse(sessionStorage.getItem('hs_tok')||'null');if(t&&t.exp>Date.now()){HOST.tok=t.tok;HOST.exp=t.exp;}}catch(e){}
}
function hostSetTok(t){
  HOST.tok=t.token;HOST.exp=t.exp;
  try{sessionStorage.setItem('hs_tok',JSON.stringify({tok:t.token,exp:t.exp}));}catch(e){}
}
function hostDropTok(){
  HOST.tok='';HOST.exp=0;
  try{sessionStorage.removeItem('hs_tok');}catch(e){}
}
// عند دخول المشرف: اقرأ أحدث نسخة من الخادم دون الاعتماد على الذاكرة المؤقتة
async function hostRefresh(){
  try{
    const d=await hostApi('/api/content?fresh=1');
    HOST.stamp=d.savedAt||0;
    if(hostApply(d)){if(UI.sem>=S.sems.length)UI.sem=0;if(UI.tab>=curSem().tabs.length)UI.tab=0;renderAll();}
  }catch(e){}
}
function hostPayload(){
  const core={theme:S.theme,hero:S.hero,footer:S.footer,sems:S.sems};
  const used=JSON.stringify(core);
  const media={};
  for(const k in S.media)if(!BASE_MEDIA.has(k)&&used.includes('"'+k+'"'))media[k]=S.media[k];
  return Object.assign(core,{media});
}
async function hostPublish(force){
  try{
    const r=await hostApi('/api/save',{method:'POST',auth:true,body:{base:HOST.stamp,force:!!force,state:hostPayload()}});
    HOST.stamp=r.savedAt;S.savedAt=r.savedAt;dirty=false;setStatus('saved');
    toast('تم الحفظ والنشر. تظهر التعديلات للزوار خلال ثوانٍ.');
  }catch(e){
    setStatus('local');
    if(e.status===401){
      hostDropTok();
      toast('انتهت جلسة التحرير. أدخلي الرمز مرة أخرى لإتمام الحفظ.',{ms:9000});
      openLogin({resume:true});
    }
    else if(e.status===409)toast('حُفظت نسخة أحدث من الصفحة من مكان آخر. هل تريدين استبدالها بنسختك؟',{ms:20000,action:{label:'استبدالها بنسختي',fn:()=>{setStatus('saving');hostPublish(true);}}});
    else if(e.status===413)toast('حجم المحتوى أكبر من المسموح للحفظ. قلّلي عدد الصور أو أحجامها.',{ms:9000});
    else if(e.status===503)toast('خادم الحفظ غير مهيأ بعد. حُفظت المسودة في هذا المتصفح فقط.',{ms:9000});
    else toast('تعذر الحفظ ('+String(e.message||e).slice(0,60)+'). المسودة محفوظة في هذا المتصفح.',{ms:9000});
  }
}

/* ---------- files / media ---------- */
function pickFiles(accept,multi){
  return new Promise(res=>{
    const i=h('input',{type:'file',accept:accept||'',multiple:!!multi,style:'display:none'});
    i.addEventListener('change',()=>{res(Array.from(i.files));i.remove();});
    i.addEventListener('cancel',()=>{res([]);i.remove();});
    document.body.append(i);i.click();
  });
}
const blobToDataURL=b=>new Promise((r,j)=>{const f=new FileReader();f.onload=()=>r(f.result);f.onerror=j;f.readAsDataURL(b);});
async function shrink(file,max){
  max=max||1800;
  if(file.type==='image/svg+xml'||file.type==='image/gif')return file;
  const url=URL.createObjectURL(file);
  try{
    const img=await new Promise((r,j)=>{const i=new Image();i.onload=()=>r(i);i.onerror=j;i.src=url;});
    let w=img.naturalWidth,hh=img.naturalHeight;
    const k=Math.min(1,max/Math.max(w,hh));
    if(k===1&&file.size<900*1024)return file;
    w=Math.round(w*k);hh=Math.round(hh*k);
    const c=document.createElement('canvas');c.width=w;c.height=hh;
    c.getContext('2d').drawImage(img,0,0,w,hh);
    const alpha=file.type==='image/png'||file.type==='image/webp';
    const out=await new Promise(r=>c.toBlob(r,alpha?'image/webp':'image/jpeg',0.88));
    return(out&&out.size<file.size)?out:file;
  }catch(e){return file;}
  finally{URL.revokeObjectURL(url);}
}
function kindOf(file){
  const t=file.type||'';
  if(t.startsWith('image/'))return 'img';
  if(t==='application/pdf'||/\.pdf$/i.test(file.name||''))return 'pdf';
  if(t.startsWith('video/'))return 'vid';
  return null;
}
async function addMedia(file){
  const k=kindOf(file);
  if(!k){toast('نوع الملف غير مدعوم. المسموح: صور وPDF وفيديو');return null;}
  const id='m'+uid();
  let blob=file; if(k==='img')blob=await shrink(file);
  if(HOST.on&&HOST.cfg){
    if(!hostAuthed()){toast('انتهت جلسة التحرير. سجّلي الدخول مرة أخرى.');return null;}
    if(blob.size>HOST_MAX){toast('حجم الملف أكبر من ٤٫٣ ميغابايت. للملفات الكبيرة استخدمي «إدراج رابط» (Google Drive أو YouTube).',{ms:9000});return null;}
    try{
      const r=await hostApi('/api/upload',{method:'POST',auth:true,body:blob,headers:{'content-type':blob.type||file.type||'application/octet-stream','x-file-name':encodeURIComponent(file.name||'file')}});
      S.media[id]={k,src:r.url,aid:null,name:file.name||''};
      return id;
    }catch(e){
      toast(e.status===415?'نوع الملف غير مدعوم للرفع.':'تعذر رفع الملف ('+String(e.message||e).slice(0,50)+').',{ms:7000});
      return null;
    }
  }
  const as=await cap('assets');
  let src=null,aid=null;
  if(as){try{const r=await as.upload(blob);src=r.url;aid=r.id;}catch(e){console.warn(e);}}
  if(!src){
    if(k==='img'&&blob.size<2.5*1024*1024)src=await blobToDataURL(blob);
    else{toast(k==='img'?'الصورة كبيرة جدًا للحفظ المضمّن في الصفحة.':'رفع '+(k==='pdf'?'ملفات PDF':'الفيديو')+' يتطلب فتح الصفحة من حساب المالك. يمكنك إدراج رابط بدلًا من الرفع.',{ms:7000});return null;}
  }
  S.media[id]={k,src,aid,name:file.name||''};
  return id;
}

/* ---------- history / draft / publish ---------- */
const snap=()=>JSON.stringify({theme:S.theme,hero:S.hero,footer:S.footer,sems:S.sems});
function pushHist(){
  const s=snap();
  if(hist[hidx]===s)return;
  hist=hist.slice(0,hidx+1);hist.push(s);
  if(hist.length>50){hist.shift();}
  hidx=hist.length-1;
  updateBar();
}
function flushHist(){clearTimeout(histTimer);histTimer=null;if(UI.edit)pushHist();}
function changed(now){
  dirty=true;setStatus('unsaved');
  clearTimeout(histTimer);
  if(now)pushHist();else histTimer=setTimeout(pushHist,700);
  clearTimeout(draftTimer);draftTimer=setTimeout(saveDraft,1500);
}
function applySnap(s){
  const o=JSON.parse(s);
  S.theme=o.theme;S.hero=o.hero;S.footer=o.footer;S.sems=o.sems;
  if(UI.sem>=S.sems.length)UI.sem=0;
  if(UI.tab>=curSem().tabs.length)UI.tab=0;
  UI.sel=null;dirty=true;setStatus('unsaved');renderAll();
}
function undo(){flushHist();if(hidx>0){hidx--;applySnap(hist[hidx]);updateBar();}}
function redo(){if(hidx<hist.length-1){hidx++;applySnap(hist[hidx]);updateBar();}}
const DK='hs_draft_v1';
function saveDraft(){
  try{
    const media={};for(const k in S.media)if(!BASE_MEDIA.has(k))media[k]=S.media[k];
    localStorage.setItem(DK,JSON.stringify({t:Date.now(),state:{theme:S.theme,hero:S.hero,footer:S.footer,sems:S.sems},media}));
  }catch(e){}
}
function loadDraft(){
  try{const d=JSON.parse(localStorage.getItem(DK)||'null');return d&&d.t&&d.t>(S.savedAt||0)?d:null;}catch(e){return null;}
}
function applyDraft(d){
  Object.assign(S,d.state);Object.assign(S.media,d.media||{});
  if(UI.sem>=S.sems.length)UI.sem=0;if(UI.tab>=curSem().tabs.length)UI.tab=0;
  pushHist();dirty=true;setStatus('unsaved');renderAll();
}
const FONT_LINK='<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Baloo+Bhaijaan+2:wght@500;700;800&family=Tajawal:wght@400;500;700;800&display=swap" rel="stylesheet">';
function buildHtml(){
  const css=$('#app-style').textContent,code=$('#app-code').textContent;
  const data=JSON.stringify(S).replace(/</g,'\\u003c').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');
  return '<!DOCTYPE html>\n<html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(TITLE)+'</title>'+FONT_LINK+'<style id="app-style">'+css+'</style></head><body><div id="app"></div><script type="application/json" id="site-data">'+data+'<\/script><script id="app-code">'+code+'<\/script></body></html>';
}
async function publish(){
  flushHist();
  setStatus('saving');
  saveDraft();
  if(HOST.on){
    if(!HOST.cfg){setStatus('local');toast('خادم الحفظ غير مهيأ بعد (الرمز السري أو مساحة التخزين). حُفظت المسودة في هذا المتصفح فقط.',{ms:9000});return;}
    return hostPublish(false);
  }
  S.savedAt=Date.now();
  const art=await cap('artifact');
  if(!art){setStatus('local');toast('النشر على الصفحة غير متاح من هذا العرض. حُفظت المسودة في هذا المتصفح فقط. افتح الصفحة من حسابك في Claude لنشر التعديلات.',{ms:9000});return;}
  try{
    try{sessionStorage.setItem('hs_edit','1');}catch(e){}
    await art.publish(buildHtml());
    dirty=false;setStatus('saved');toast('تم الحفظ والنشر');
  }catch(e){
    const code=String((e&&(e.code||e.message))||e);
    setStatus('local');
    if(/not_granted|not_writer/.test(code))toast('هذا الحساب لا يملك صلاحية تعديل الصفحة. حُفظت المسودة في هذا المتصفح فقط.',{ms:8000});
    else if(/conflict/.test(code))toast('تم تحديث الصفحة من مكان آخر. أعد فتحها ثم كرر التعديل.',{ms:8000});
    else toast('تعذر النشر: '+code.slice(0,80),{ms:8000});
  }
}
function applyTheme(){const r=document.documentElement.style;for(const k in S.theme)r.setProperty('--'+k,S.theme[k]);}

/* ---------- finders ---------- */
function locate(id,rootTab){
  const tab=rootTab||curTab();let found=null;
  (function walk(arr,parent){
    for(let i=0;i<arr.length;i++){
      const b=arr[i];
      if(b.id===id){found={b,arr,parent,i};return true;}
      if(b.kids&&walk(b.kids,b))return true;
    }
    return false;
  })(tab.blocks,tab);
  return found;
}
function within(b,target){
  if(b===target)return true;
  return (b.kids||[]).some(k=>within(k,target));
}
function reId(b){b.id=uid();(b.kids||[]).forEach(reId);return b;}
