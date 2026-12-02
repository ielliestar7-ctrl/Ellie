/* ====================== editing layer ====================== */
const COLL={
  meeting:{add:'إضافة اجتماع جديد',tile:'اجتماع جديد (بمحضر)',name:'اجتماع رقم ',icon:'clip'},
  report:{add:'إضافة تقرير جديد',tile:'تقرير جديد',name:'تقرير رقم ',icon:'chart'},
  act:{add:'إضافة تفعيل جديد',tile:'تفعيل جديد',name:'تفعيل رقم ',icon:'spark'},
  prog:{add:'إضافة برنامج جديد',tile:'برنامج جديد',name:'برنامج جديد',icon:'heart'}
};
const WIDTHS=[[12,'كامل العرض'],[9,'ثلاثة أرباع'],[8,'ثلثان'],[6,'النصف'],[4,'الثلث'],[3,'الربع']];
const NEWB={
  p:()=>({id:uid(),t:'p',w:12,html:''}),
  h:()=>({id:uid(),t:'h',w:12,lvl:2,text:'عنوان جديد'}),
  img:()=>({id:uid(),t:'img',w:12,m:null,cap:'',pct:100,al:'c',rd:true}),
  file:()=>({id:uid(),t:'file',w:12,m:null,url:'',title:'ملف PDF'}),
  vid:()=>({id:uid(),t:'vid',w:12,m:null,url:'',title:''}),
  tbl:()=>({id:uid(),t:'tbl',w:12,hdr:true,hcol:false,hc:'',rows:[['','',''],['','',''],['','','']]}),
  cert:()=>({id:uid(),t:'cert',w:12,f:{title:'شهادة شكر وتقدير',pre:'تُقدَّم هذه الشهادة إلى',name:'يُستكمل',reason:'وذلك تقديرًا للجهود المبذولة في: يُستكمل',date:'يُستكمل',signer:'يُستكمل',role:'الموجه الصحي',img:S.media.pose_smile?'pose_smile':''}})
};
const DEFAULT_THEME=clone(S.theme);

/* ---------- status & bar ---------- */
const STAT={unsaved:['تعديلات غير منشورة','warn'],saved:['كل التعديلات منشورة','ok'],saving:['جارٍ الحفظ…','info'],local:['محفوظ في هذا المتصفح فقط','warn']};
function setStatus(k){
  statusKind=k;
  const el=$('#estat');if(!el)return;
  const s=STAT[k]||STAT.saved;
  el.textContent=s[0];el.className='estat '+s[1];
}
function ib(icon,title,fn,cls){return h('button',{class:'ib '+(cls||''),title,'aria-label':title,onclick:fn,html:ico(icon,17)});}
function defaultTarget(){
  const tab=curTab();
  if(UI.sel){const loc=locate(UI.sel);if(loc)return{arr:loc.arr,parent:loc.parent,index:loc.i+1};}
  return{arr:tab.blocks,parent:tab,index:tab.blocks.length};
}
function renderBar(){
  let bar=$('#ebar');
  if(!UI.edit){if(bar)bar.remove();const f=$('#fmt');if(f)f.classList.remove('on');return;}
  if(!bar){bar=h('div',{id:'ebar',class:'ebar'});document.body.append(bar);}
  bar.innerHTML='';
  bar.append(
    h('button',{class:'eb add',onclick:()=>openAdd(defaultTarget()),html:ico('plus',20)+'<span>إضافة</span>'}),
    h('span',{class:'esep'}),
    h('button',{class:'eb',id:'e-undo',title:'تراجع (Ctrl+Z)',onclick:undo,html:ico('undo',18)}),
    h('button',{class:'eb',id:'e-redo',title:'إعادة (Ctrl+Y)',onclick:redo,html:ico('redo',18)}),
    h('button',{class:'eb',id:'e-paste',title:'لصق العنصر المنسوخ',onclick:()=>pasteBlock(defaultTarget()),html:ico('paste',18)+'<span>لصق</span>'}),
    h('span',{class:'esep'}),
    h('button',{class:'eb',onclick:openSettings,html:ico('palette',18)+'<span>الألوان والصور</span>'}),
    h('span',{class:'estat',id:'estat'}),
    h('button',{class:'eb pri',onclick:publish,title:'Ctrl+S',html:ico('save',18)+'<span>حفظ ونشر</span>'}),
    h('button',{class:'eb',onclick:exitEdit,html:ico('eye',18)+'<span>معاينة</span>'}));
  setStatus(statusKind);updateBar();
}
function updateBar(){
  const u=$('#e-undo'),r=$('#e-redo'),p=$('#e-paste');
  if(u)u.disabled=hidx<=0;if(r)r.disabled=hidx>=hist.length-1;if(p)p.disabled=!UI.clip;
}

/* ---------- enter / exit ---------- */
function enterEdit(){
  UI.edit=true;hist=[];hidx=-1;pushHist();dirty=false;statusKind='saved';
  try{sessionStorage.setItem('hs_edit','1');}catch(e){}
  renderAll();
  cap('assets');
  const d=loadDraft();
  if(d)toast('وُجدت مسودة غير منشورة محفوظة في هذا المتصفح.',{ms:14000,action:{label:'استعادة المسودة',fn:()=>applyDraft(d)}});
}
function exitEdit(){
  if(dirty){
    modal('تعديلات غير منشورة','لديك تعديلات لم تُنشر بعد. ستبقى مسودة منها في هذا المتصفح إذا خرجت الآن.',
      [{label:'العودة للتحرير'},{label:'خروج دون نشر',cls:'danger',fn:doExit}],'sm');
  }else doExit();
}
function doExit(){
  UI.edit=false;UI.sel=null;
  try{sessionStorage.removeItem('hs_edit');}catch(e){}
  closePop();renderAll();
}
function normDigits(s){return s.replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d));}
function openLogin(opts){
  opts=opts||{};
  const inp=h('input',{type:'password',inputmode:'numeric',class:'pin',placeholder:'الرمز السري',autocomplete:'off'});
  const err=h('div',{class:'err'});
  const m=modal('دخول المشرف',h('div',null,h('p',null,'أدخل الرمز السري للوصول إلى واجهة التحرير.'),inp,err),[{label:'دخول',cls:'pri',keep:true,fn:submit}],'sm');
  let busy=false;
  function wrong(msg){err.textContent=msg;inp.value='';inp.classList.add('shake');setTimeout(()=>inp.classList.remove('shake'),400);inp.focus();}
  async function submit(){
    if(busy)return false;
    const v=normDigits(inp.value.trim());
    if(HOST.on&&HOST.cfg){
      // الموقع المستضاف: الخادم هو من يتحقق من الرمز
      busy=true;err.textContent='جارٍ التحقق…';
      try{
        const t=await hostApi('/api/login',{method:'POST',body:{pin:v}});
        hostSetTok(t);m.close();
        if(opts.resume){publish();}else{await hostRefresh();enterEdit();}
      }catch(e){
        busy=false;
        wrong(e.status===401?'الرمز غير صحيح':e.status===429?'محاولات كثيرة. حاولي بعد ١٥ دقيقة.':'تعذر الاتصال بالخادم. حاولي مرة أخرى.');
      }
      return false;
    }
    if(v===PIN){m.close();enterEdit();}
    else wrong('الرمز غير صحيح');
    return false;
  }
  inp.addEventListener('keydown',e=>{if(e.key==='Enter')submit();});
  setTimeout(()=>inp.focus(),60);
}

/* ---------- tabs management ---------- */
function tabTools(){
  const sem=curSem(),i=UI.tab;
  return h('div',{class:'tabtools'},
    h('button',{class:'ib',title:'نقل التبويب لليمين',disabled:i===0,onclick:()=>moveTab(-1),html:ico('right',16)}),
    h('button',{class:'ib',title:'نقل التبويب لليسار',disabled:i===sem.tabs.length-1,onclick:()=>moveTab(1),html:ico('left',16)}),
    h('button',{class:'ib danger',title:'حذف التبويب',onclick:delTab,html:ico('trash',16)}),
    h('button',{class:'btn sm pri',onclick:addTab,html:ico('plus',16)+'<span>تبويب جديد</span>'}));
}
function moveTab(d){
  const tabs=curSem().tabs,i=UI.tab,j=i+d;
  if(j<0||j>=tabs.length)return;
  [tabs[i],tabs[j]]=[tabs[j],tabs[i]];UI.tab=j;changed(true);renderNav();
}
function addTab(){
  const sem=curSem();
  const t={id:sem.id+'-'+uid(),key:'custom',title:'تبويب جديد',coll:null,blocks:[],
    banner:{title:'تبويب جديد',text:'',img:S.media.pose_read?'pose_read':''}};
  sem.tabs.push(t);changed(true);go(UI.sem,sem.tabs.length-1,true);
}
function delTab(){
  const sem=curSem();
  if(sem.tabs.length<=1){toast('يجب أن يبقى تبويب واحد على الأقل');return;}
  modal('حذف التبويب','سيُحذف التبويب «'+curTab().title+'» مع كل ما فيه. يمكنك التراجع بعد الحذف.',
    [{label:'إلغاء'},{label:'حذف',cls:'danger',fn:()=>{
      sem.tabs.splice(UI.tab,1);UI.tab=Math.max(0,UI.tab-1);changed(true);go(UI.sem,UI.tab,false);
      toast('حُذف التبويب',{action:{label:'تراجع',fn:undo}});}}],'sm');
}

/* ---------- selection / hover ---------- */
function select(id){
  UI.sel=id||null;
  $$('.blk.sel').forEach(x=>x.classList.remove('sel'));
  if(id){const el=$('[data-id="'+id+'"]');if(el)el.classList.add('sel');}
}
let hotEl=null;
function scrollToBlock(id){const el=$('[data-id="'+id+'"]');if(el)el.scrollIntoView({behavior:'smooth',block:'center'});}

/* ---------- block bar & operations ---------- */
function blockBar(b,arr,parent){
  const bar=h('div',{class:'bbar'});
  const grip=h('span',{class:'grip',draggable:'true',title:'اسحب لإعادة الترتيب',html:ico('grip',18)});
  grip.addEventListener('dragstart',e=>{
    const blk=bar.closest('.blk');DRAG={id:b.id,el:blk};
    e.dataTransfer.effectAllowed='move';
    try{e.dataTransfer.setData('text/plain','blk');}catch(_){}
    try{e.dataTransfer.setDragImage(blk,30,20);}catch(_){}
    setTimeout(()=>blk.classList.add('dragging'),0);
    e.stopPropagation();
  });
  grip.addEventListener('dragend',()=>{DRAG=null;$$('.dragging').forEach(x=>x.classList.remove('dragging'));hideDrop();});
  const wsel=h('select',{title:'عرض العنصر في الصفحة',onchange:e=>{
    b.w=+e.target.value;changed(true);
    const blk=bar.closest('.blk');blk.className=blk.className.replace(/\bw\d+\b/,'w'+b.w);
  }},WIDTHS.map(o=>h('option',{value:o[0],selected:(b.w||12)===o[0]},o[1])));
  bar.append(grip,wsel,
    ib('palette','لون الخلفية',e=>bgPop(b,e.currentTarget)),
    ib('copy','نسخ العنصر',()=>copyBlock(b)),
    ib('dup','تكرار العنصر',()=>dupBlock(b.id)),
    ib('up','تقديم',()=>moveBy(b.id,-1)),
    ib('down','تأخير',()=>moveBy(b.id,1)),
    ib('trash','حذف العنصر',()=>delBlock(b.id),'danger'));
  return bar;
}
function bgPop(b,anchor){
  const sw=[['','بدون'],['#ffffff','أبيض'],['var(--p-soft)','أخضر مزرق فاتح'],['var(--a-soft)','طوبي فاتح'],['var(--g-soft)','ذهبي فاتح'],['var(--s-soft)','أخضر فاتح'],['var(--cream)','كريمي']];
  const apply=v=>{b.bg=v||'';changed(true);rerenderBlock(b.id);closePop();};
  const col=h('input',{type:'color',value:/^#[0-9a-f]{6}$/i.test(b.bg||'')?b.bg:'#ffffff',onchange:e=>apply(e.target.value)});
  popover(anchor,h('div',{class:'bgp'},h('b',null,'لون الخلفية'),
    h('div',{class:'sws'},sw.map(s=>h('button',{class:'sw'+((b.bg||'')===s[0]?' on':''),title:s[1],style:s[0]?'background:'+s[0]:'',onclick:()=>apply(s[0]),html:s[0]?'':ico('x',14)}))),
    h('label',{class:'cpick'},'لون مخصص',col)));
}
function copyBlock(b){UI.clip=clone(b);toast('تم نسخ العنصر. اضغط «لصق» أو Ctrl+V في أي مكان.');updateBar();}
function pasteBlock(t){
  if(!UI.clip){toast('لا يوجد عنصر منسوخ');return;}
  const nb=reId(clone(UI.clip));
  t.arr.splice(t.index,0,nb);UI.sel=nb.id;
  if(nb.t==='prog')UI.open.add(nb.id);
  changed(true);renderTab();scrollToBlock(nb.id);
}
function dupBlock(id){
  const loc=locate(id);if(!loc)return;
  const nb=reId(clone(loc.b));
  loc.arr.splice(loc.i+1,0,nb);UI.sel=nb.id;if(nb.t==='prog')UI.open.add(nb.id);
  changed(true);renderTab();scrollToBlock(nb.id);
}
function moveBy(id,d){
  const loc=locate(id);if(!loc)return;
  const j=loc.i+d;if(j<0||j>=loc.arr.length)return;
  const x=loc.arr.splice(loc.i,1)[0];loc.arr.splice(j,0,x);
  changed(true);renderTab();scrollToBlock(id);
}
function delBlock(id){
  const loc=locate(id);if(!loc)return;
  loc.arr.splice(loc.i,1);UI.sel=null;
  changed(true);renderTab();
  toast('تم حذف العنصر',{action:{label:'تراجع',fn:undo}});
}
function moveBlock(id,toArr,toIdx,toParent){
  const loc=locate(id);if(!loc)return;
  if(toParent&&within(loc.b,toParent))return;
  loc.arr.splice(loc.i,1);
  if(loc.arr===toArr&&loc.i<toIdx)toIdx--;
  toArr.splice(clamp(toIdx,0,toArr.length),0,loc.b);
  UI.sel=id;changed(true);renderTab();
}

/* ---------- add menu ---------- */
function openAdd(t){
  const tab=curTab(),top=t.arr===tab.blocks,items=[];
  if(top&&tab.coll&&COLL[tab.coll])items.push([tab.coll,COLL[tab.coll].tile,COLL[tab.coll].icon]);
  items.push(['p','نص','text'],['h','عنوان','heading'],['img','صورة','image'],['file','ملف PDF','file'],['vid','فيديو','video'],['tbl','جدول','table'],['cert','شهادة شكر','award']);
  if(UI.clip)items.push(['paste','لصق العنصر المنسوخ','paste']);
  const m=modal('إضافة عنصر',h('div',{class:'tiles'},items.map(it=>
    h('button',{class:'tile',onclick:()=>{m.close();addOf(it[0],t);}},h('span',{html:ico(it[2],28)}),it[1]))),[],'');
}
function addItem(kind,arr){
  const tpl=S.tpl&&S.tpl[kind];if(!tpl)return null;
  const b=reId(clone(tpl));
  if(kind==='prog')b.name=COLL.prog.name;
  else b.title=COLL[kind].name+(arr.filter(x=>x.kind===kind).length+1);
  return b;
}
async function addOf(kind,t){
  if(kind==='paste'){pasteBlock(t);return;}
  const b=NEWB[kind]?NEWB[kind]():addItem(kind,t.arr);
  if(!b)return;
  t.arr.splice(t.index,0,b);UI.sel=b.id;
  if(b.t==='prog')UI.open.add(b.id);
  changed(true);renderTab();scrollToBlock(b.id);
  if(kind==='img')await uploadInto(b,'image/*',true);
  else if(kind==='file')await uploadInto(b,'application/pdf');
  else if(kind==='vid')await uploadInto(b,'video/*');
}
function addRow(arr,parent){
  const tab=curTab(),top=arr===tab.blocks,row=h('div',{class:'addrow'});
  if(top&&tab.coll&&COLL[tab.coll])row.append(h('button',{class:'btn pri',onclick:()=>addOf(tab.coll,{arr,parent,index:arr.length}),html:ico('plus',18)+'<span>'+COLL[tab.coll].add+'</span>'}));
  row.append(h('button',{class:'btn'+((top&&tab.coll)?'':' pri'),onclick:()=>openAdd({arr,parent,index:arr.length}),html:ico('plus',18)+'<span>إضافة عنصر</span>'}));
  return row;
}

/* ---------- uploads ---------- */
async function uploadInto(b,accept,multi){
  const files=await pickFiles(accept,!!multi);
  if(!files.length)return;
  await fillBlock(b,files[0]);
  if(multi&&files.length>1){
    const loc=locate(b.id);if(!loc)return;
    let idx=loc.i+1;b.w=6;
    for(const f of files.slice(1)){
      if(kindOf(f)!=='img')continue;
      const id=await addMedia(f);if(!id)continue;
      const nb=NEWB.img();nb.m=id;nb.w=6;loc.arr.splice(idx++,0,nb);
    }
    changed(true);renderTab();
  }
}
async function fillBlock(b,file){
  const k=kindOf(file);
  if((b.t==='img'&&k!=='img')||(b.t==='file'&&k!=='pdf')||(b.t==='vid'&&k!=='vid')){
    toast(b.t==='img'?'هذا العنصر يقبل الصور فقط':b.t==='file'?'هذا العنصر يقبل ملفات PDF فقط':'هذا العنصر يقبل ملفات الفيديو فقط');return;
  }
  toast('جارٍ رفع الملف…',{ms:1800});
  const id=await addMedia(file);if(!id)return;
  b.m=id;b.url='';
  if(b.t==='file'&&(!b.title||b.title==='ملف PDF'))b.title=file.name.replace(/\.pdf$/i,'');
  changed(true);rerenderBlock(b.id);
}
async function replaceImage(b){
  const f=await pickFiles('image/*',false);if(!f.length)return;
  await fillBlock(b,f[0]);
}
function chooseImage(cb){
  const ids=Object.keys(S.media).filter(id=>S.media[id].k==='img');
  const m=modal('اختيار صورة',h('div',null,
    h('button',{class:'btn pri',onclick:async()=>{const f=await pickFiles('image/*',false);if(!f.length)return;const id=await addMedia(f[0]);if(id){m.close();cb(id);}},html:ico('upload',16)+'<span>رفع صورة من جهازك</span>'}),
    h('p',{class:'hint'},'أو اختر من صور الشخصية والصور المرفوعة سابقًا:'),
    h('div',{class:'lib'},ids.map(id=>h('button',{class:'libi',onclick:()=>{m.close();cb(id);}},h('img',{src:S.media[id].src,alt:''}))))),[],'wide');
}
function askUrl(b){
  const inp=h('input',{type:'url',class:'pin',placeholder:'https://',dir:'ltr',value:b.url||''});
  modal('إدراج رابط',h('div',null,h('p',null,'الصق رابط الملف أو الفيديو. سيظهر كبطاقة تفتح الرابط في نافذة جديدة.'),inp),
    [{label:'إدراج',cls:'pri',fn:()=>{
      const v=inp.value.trim();
      if(!/^https?:\/\//i.test(v)){toast('أدخل رابطًا صحيحًا يبدأ بـ https://');return false;}
      b.url=v;b.m=null;changed(true);rerenderBlock(b.id);}}],'sm');
}
function mediaTools(b,kind){
  const acc=kind==='pdf'?'application/pdf':'video/*';
  return h('div',{class:'xtools'},
    h('button',{class:'btn sm pri',onclick:()=>uploadInto(b,acc),html:ico('upload',16)+'<span>'+(b.m?'استبدال الملف':'رفع ملف')+'</span>'}),
    h('button',{class:'btn sm',onclick:()=>askUrl(b),html:ico('link',16)+'<span>إدراج رابط</span>'}),
    (b.m||b.url)?h('button',{class:'btn sm',onclick:()=>{b.m=null;b.url='';changed(true);rerenderBlock(b.id);},html:ico('trash',16)+'<span>إزالة</span>'}):null);
}

/* ---------- image tools ---------- */
function seg(items,cur,fn){
  return h('div',{class:'seg'},items.map(it=>h('button',{class:cur===it[0]?'on':'',title:it[2]||'',onclick:()=>fn(it[0]),html:it[1]})));
}
function imgTools(b){
  const set=(k,v)=>{b[k]=v;changed(true);rerenderBlock(b.id);};
  return h('div',{class:'xtools'},
    seg([['r',ico('alR',16),'محاذاة لليمين'],['c',ico('alC',16),'توسيط'],['l',ico('alL',16),'محاذاة لليسار']],b.al||'c',v=>set('al',v)),
    seg([25,50,75,100].map(n=>[n,n+'%']),Math.round(b.pct||100),v=>set('pct',v)),
    h('button',{class:'btn sm'+(b.rd===false?'':' on'),onclick:()=>set('rd',b.rd===false)},'حواف مدورة'),
    h('button',{class:'btn sm',onclick:()=>chooseImage(id=>{b.m=id;changed(true);rerenderBlock(b.id);}),html:ico('image',16)+'<span>من المكتبة</span>'}),
    b.m?h('button',{class:'btn sm',onclick:()=>{b.m=null;changed(true);rerenderBlock(b.id);},html:ico('trash',16)+'<span>إزالة الصورة</span>'}):null);
}
function resizeHandle(b,box,side){
  const hd=h('span',{class:'rs '+(side<0?'rs-l':'rs-r'),title:'اسحب لتكبير الصورة أو تصغيرها'});
  hd.addEventListener('pointerdown',e=>{
    e.preventDefault();e.stopPropagation();
    const fig=box.parentElement,cw=fig.getBoundingClientRect().width,sw=box.getBoundingClientRect().width;
    const x0=e.clientX,k=(b.al||'c')==='c'?2:1;let np=null;
    try{hd.setPointerCapture(e.pointerId);}catch(_){}
    box.classList.add('resizing');
    const mv=ev=>{
      const w=clamp(sw+(ev.clientX-x0)*side*k,cw*0.08,cw);
      np=Math.round(w/cw*100);box.style.width=np+'%';box.dataset.pct=np+'%';
    };
    const up=()=>{
      hd.removeEventListener('pointermove',mv);hd.removeEventListener('pointerup',up);hd.removeEventListener('pointercancel',up);
      box.classList.remove('resizing');
      if(np!=null){b.pct=np;changed(true);}
    };
    hd.addEventListener('pointermove',mv);hd.addEventListener('pointerup',up);hd.addEventListener('pointercancel',up);
  });
  return hd;
}

/* ---------- table tools ---------- */
function tblTools(b){
  const cols=()=>b.rows[0].length;
  const cur=()=>(LAST_CELL&&LAST_CELL.id===b.id)?LAST_CELL:{r:b.rows.length-1,c:cols()-1};
  const act=fn=>()=>{fn();changed(true);rerenderBlock(b.id);};
  const tb=(label,fn,dis)=>h('button',{class:'btn sm',disabled:dis||null,onclick:act(fn)},label);
  const tog=(label,key)=>h('button',{class:'btn sm'+(b[key]?' on':''),onclick:act(()=>{b[key]=!b[key];})},label);
  return h('div',{class:'xtools'},
    tb('+ صف',()=>{b.rows.splice(cur().r+1,0,Array(cols()).fill(''));}),
    tb('+ عمود',()=>{const c=cur().c;b.rows.forEach(r=>r.splice(c+1,0,''));}),
    tb('− حذف الصف',()=>{b.rows.splice(cur().r,1);},b.rows.length<2),
    tb('− حذف العمود',()=>{const c=cur().c;b.rows.forEach(r=>r.splice(c,1));},cols()<2),
    tog('صف العناوين','hdr'),tog('عمود العناوين','hcol'),
    h('label',{class:'cpick'},'لون الترويسة',h('input',{type:'color',value:b.hc||S.theme.primary,oninput:e=>{
      b.hc=e.target.value;const t=$('[data-id="'+b.id+'"] .tbl');if(t)t.style.setProperty('--hc',b.hc);changed();}})));
}

/* ---------- drag & drop ---------- */
let DRAG=null;
function hasFiles(e){return !!(e.dataTransfer&&Array.from(e.dataTransfer.types||[]).indexOf('Files')>=0);}
function dropPos(g,e){
  const kids=Array.from(g.children).filter(c=>c.classList.contains('blk')&&c!==(DRAG&&DRAG.el)&&c.offsetParent!==null);
  if(!kids.length)return{index:g._arr.length,rect:null};
  const gr=g.getBoundingClientRect();
  let best=null,bd=1e12;
  kids.forEach(c=>{
    const r=c.getBoundingClientRect();
    const dx=Math.max(r.left-e.clientX,0,e.clientX-r.right),dy=Math.max(r.top-e.clientY,0,e.clientY-r.bottom);
    const d=dx*dx+dy*dy;if(d<bd){bd=d;best=c;}
  });
  const r=best.getBoundingClientRect(),wide=r.width>gr.width*0.82;
  const after=wide?(e.clientY>r.top+r.height/2):(e.clientX<r.left+r.width/2);
  let i=g._arr.findIndex(x=>x.id===best.dataset.id);if(i<0)i=g._arr.length-1;
  return{index:i+(after?1:0),rect:r,wide,after};
}
function showDrop(p){
  let d=$('#dropline');
  if(!d){d=h('div',{id:'dropline'});document.body.append(d);}
  if(!p.rect){d.style.display='none';return;}
  const r=p.rect;d.style.display='block';
  if(p.wide){d.style.left=r.left+'px';d.style.width=r.width+'px';d.style.height='5px';d.style.top=((p.after?r.bottom:r.top)-2)+'px';}
  else{d.style.top=r.top+'px';d.style.height=r.height+'px';d.style.width='5px';d.style.left=((p.after?r.left:r.right)-2)+'px';}
}
function hideDrop(){const d=$('#dropline');if(d)d.style.display='none';}
function enableDrop(g){
  g.addEventListener('dragover',e=>{
    if(!UI.edit||(!DRAG&&!hasFiles(e)))return;
    e.preventDefault();e.stopPropagation();
    e.dataTransfer.dropEffect=DRAG?'move':'copy';
    showDrop(dropPos(g,e));
  });
  g.addEventListener('dragleave',e=>{if(!g.contains(e.relatedTarget))hideDrop();});
  g.addEventListener('drop',async e=>{
    if(!UI.edit||(!DRAG&&!hasFiles(e)))return;
    e.preventDefault();e.stopPropagation();
    const pos=dropPos(g,e);hideDrop();
    if(DRAG){const id=DRAG.id;DRAG=null;moveBlock(id,g._arr,pos.index,g._parent);}
    else await dropFiles(Array.from(e.dataTransfer.files),g._arr,pos.index,e.target);
  });
}
async function dropFiles(files,arr,idx,target){
  files=files.filter(f=>kindOf(f));
  if(!files.length){toast('نوع الملف غير مدعوم. المسموح: صور وPDF وفيديو');return;}
  const imgEl=target&&target.closest&&target.closest('.blk-img');
  if(imgEl&&files.length===1&&kindOf(files[0])==='img'){
    const loc=locate(imgEl.dataset.id);if(loc){await fillBlock(loc.b,files[0]);return;}
  }
  const multi=files.length>1;
  for(const f of files){
    const k=kindOf(f);
    const b=k==='img'?NEWB.img():k==='pdf'?NEWB.file():NEWB.vid();
    const id=await addMedia(f);if(!id)continue;
    b.m=id;if(multi&&k==='img')b.w=6;
    if(k==='pdf')b.title=f.name.replace(/\.pdf$/i,'');
    arr.splice(idx++,0,b);
  }
  changed(true);renderTab();
}

/* ---------- rich text toolbar ---------- */
let savedRange=null,savedEl=null;
function activeRich(){const a=document.activeElement;return(a&&a.classList&&a.classList.contains('rich')&&a.classList.contains('ed'))?a:null;}
function restoreSel(){
  if(!savedEl||!savedRange)return false;
  savedEl.focus();const s=getSelection();s.removeAllRanges();s.addRange(savedRange);return true;
}
function fmtExec(cmd,arg){
  document.execCommand('styleWithCSS',false,true);
  document.execCommand(cmd,false,arg==null?null:arg);
  const r=activeRich()||savedEl;if(r)r.dispatchEvent(new Event('input',{bubbles:true}));
}
function posFmt(){
  const bar=$('#fmt');if(!bar)return;
  const rich=UI.edit?activeRich():null;
  if(!rich){return;}
  const r=rich.getBoundingClientRect();
  bar.classList.add('on');
  const bw=bar.offsetWidth,bh=bar.offsetHeight;
  let top=r.top-bh-10;if(top<8)top=Math.min(r.bottom+8,innerHeight-bh-70);
  bar.style.top=top+'px';bar.style.left=clamp(r.left+r.width/2-bw/2,8,innerWidth-bw-8)+'px';
}
function initFmt(){
  const bar=h('div',{id:'fmt',class:'fmt'});
  const f=(cmd,icon,title)=>h('button',{title,onclick:()=>fmtExec(cmd),html:ico(icon,16)});
  const colorBtn=(title,cmd,icon,init)=>{
    const inp=h('input',{type:'color',value:init,oninput:e=>{restoreSel();fmtExec(cmd,e.target.value);}});
    return h('label',{class:'fcol',title},h('span',{html:ico(icon,16)}),inp);
  };
  const size=h('select',{title:'حجم الخط',onchange:e=>{restoreSel();fmtExec('fontSize',e.target.value);e.target.value='';}},
    h('option',{value:''},'الحجم'),h('option',{value:'2'},'صغير'),h('option',{value:'3'},'عادي'),h('option',{value:'5'},'كبير'),h('option',{value:'6'},'كبير جدًا'));
  bar.append(f('bold','bold','غامق'),f('italic','italic','مائل'),f('underline','underline','تسطير'),
    colorBtn('لون الخط','foreColor','text','#25313A'),colorBtn('تمييز بلون','hiliteColor','palette','#FFE9A8'),size,
    f('insertUnorderedList','list','قائمة نقطية'),f('insertOrderedList','olist','قائمة مرقمة'),
    f('justifyRight','alR','محاذاة لليمين'),f('justifyCenter','alC','توسيط'),f('justifyLeft','alL','محاذاة لليسار'),
    h('button',{title:'إدراج رابط',onclick:()=>{
      const inp=h('input',{type:'url',class:'pin',dir:'ltr',placeholder:'https://'});
      modal('إدراج رابط',h('div',null,h('p',null,'حدّد النص أولًا ثم أدخل الرابط.'),inp),[{label:'تطبيق',cls:'pri',fn:()=>{
        const v=inp.value.trim();if(!/^https?:\/\//i.test(v)){toast('أدخل رابطًا صحيحًا يبدأ بـ https://');return false;}
        restoreSel();fmtExec('createLink',v);}}],'sm');setTimeout(()=>inp.focus(),60);
    },html:ico('link',16)}),
    f('removeFormat','x','مسح التنسيق'));
  bar.addEventListener('mousedown',e=>{
    const s=getSelection(),r=activeRich();
    if(r&&s.rangeCount){savedRange=s.getRangeAt(0).cloneRange();savedEl=r;}
    if(!/^(INPUT|SELECT)$/.test(e.target.tagName)&&!e.target.closest('label'))e.preventDefault();
  },true);
  document.body.append(bar);
  document.addEventListener('selectionchange',()=>{const r=activeRich();if(r){const s=getSelection();if(s.rangeCount){savedRange=s.getRangeAt(0).cloneRange();savedEl=r;}}posFmt();});
  document.addEventListener('focusin',()=>posFmt());
  document.addEventListener('focusout',()=>setTimeout(()=>{if(!activeRich()&&!bar.contains(document.activeElement))bar.classList.remove('on');},220));
  window.addEventListener('scroll',()=>{if(bar.classList.contains('on'))posFmt();},{passive:true});
}

/* ---------- settings ---------- */
const THEME_FIELDS=[['primary','اللون الرئيسي'],['dark','اللون الداكن'],['accent','لون التمييز'],['gold','اللون الذهبي'],['sage','الأخضر الفاتح'],['cream','خلفية الصفحة'],['paper','لون البطاقات'],['ink','لون النص']];
function openSettings(){
  const colors=h('div',{class:'cgrid'},THEME_FIELDS.map(f=>h('label',{class:'cf'},h('input',{type:'color',value:S.theme[f[0]],oninput:e=>{S.theme[f[0]]=e.target.value;applyTheme();changed();}}),h('span',null,f[1]))));
  const body=h('div',{class:'sett'},
    h('h4',null,'ألوان الموقع'),colors,
    h('button',{class:'btn sm',onclick:()=>{S.theme=clone(DEFAULT_THEME);applyTheme();changed(true);m.close();openSettings();}},'إعادة ألوان الشخصية الأصلية'),
    h('h4',null,'الصور'),
    h('div',{class:'row'},
      h('button',{class:'btn',onclick:()=>{m.close();chooseImage(id=>{S.hero.img=id;changed(true);renderHero();});},html:ico('image',16)+'<span>تغيير صورة الواجهة</span>'}),
      h('p',{class:'hint'},'صور التبويبات تُغيَّر من زر «تغيير الصورة» في أعلى كل تبويب، وصور المحتوى من أدوات الصورة تحتها.')),
    h('h4',null,'نسخ احتياطية وتصدير'),
    h('div',{class:'row'},
      h('button',{class:'btn',onclick:exportJson,html:ico('download',16)+'<span>تنزيل نسخة احتياطية (JSON)</span>'}),
      h('button',{class:'btn',onclick:importJson,html:ico('upload',16)+'<span>استيراد نسخة احتياطية</span>'}),
      h('button',{class:'btn',onclick:exportHtml,html:ico('download',16)+'<span>تنزيل الموقع كملف HTML</span>'})));
  const m=modal('الألوان والصور',body,[{label:'تم',cls:'pri'}],'wide');
}
async function saveFile(name,data,type){
  const d=await cap('downloads');
  const blob=new Blob([data],{type});
  if(!d){
    // خارج Claude: تنزيل عادي من المتصفح
    const a=h('a',{href:URL.createObjectURL(blob),download:name,style:'display:none'});
    document.body.append(a);a.click();
    setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},4000);
    return;
  }
  try{await d.save({filename:name,data:blob});}
  catch(e){toast('لم يكتمل التنزيل');}
}
function exportJson(){saveFile('health-guide-backup.json',JSON.stringify(S),'application/json');}
async function importJson(){
  const f=await pickFiles('.json,application/json',false);if(!f.length)return;
  try{
    const o=JSON.parse(await f[0].text());
    if(!o||!Array.isArray(o.sems))throw new Error('bad');
    Object.assign(S,{theme:o.theme||S.theme,hero:o.hero||S.hero,footer:o.footer||S.footer,sems:o.sems});
    Object.assign(S.media,o.media||{});
    if(o.tpl)S.tpl=o.tpl;
    UI.sem=0;UI.tab=0;pushHist();dirty=true;setStatus('unsaved');renderAll();toast('تم استيراد النسخة');
  }catch(e){toast('الملف غير صالح');}
}
async function exportHtml(){
  toast('جارٍ تجهيز الملف…',{ms:2500});
  const copy=clone(S);
  for(const id in copy.media){
    const m=copy.media[id];
    if(/^data:/.test(m.src))continue;
    if(m.k!=='img'){continue;}
    try{const r=await fetch(m.src);const b=await r.blob();if(b.size<6*1024*1024)m.src=await blobToDataURL(b);}catch(e){}
  }
  const old=S;S=copy;let html;try{html=buildHtml();}finally{S=old;}
  saveFile('health-guide-site.html',html,'text/html');
}

/* ---------- global listeners ---------- */
function bindGlobal(){
  document.addEventListener('pointerdown',e=>{
    if(!UI.edit)return;
    const t=e.target;
    if(!t.closest('.pop'))closePop();
    if(t.closest('.pop,.ov,#ebar,#fmt,.bbar,.toast'))return;
    const blk=t.closest('.blk');
    select(blk?blk.dataset.id:null);
  },true);
  document.addEventListener('pointerover',e=>{
    if(!UI.edit)return;
    const blk=e.target.closest?e.target.closest('.blk'):null;
    if(blk!==hotEl){if(hotEl)hotEl.classList.remove('hot');if(blk)blk.classList.add('hot');hotEl=blk;}
  });
  document.addEventListener('keydown',e=>{
    if(!UI.edit)return;
    const mod=e.ctrlKey||e.metaKey,a=document.activeElement,k=e.key.toLowerCase();
    const editing=a&&(a.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName));
    if(mod&&k==='s'){e.preventDefault();publish();return;}
    if(editing)return;
    if(mod&&k==='z'&&!e.shiftKey){e.preventDefault();undo();return;}
    if(mod&&(k==='y'||(k==='z'&&e.shiftKey))){e.preventDefault();redo();return;}
    if(e.key==='Escape'){select(null);closePop();return;}
    if(!UI.sel)return;
    const loc=locate(UI.sel);if(!loc)return;
    if(mod&&k==='c'){if(String(getSelection()))return;e.preventDefault();copyBlock(loc.b);}
    else if(mod&&k==='x'){e.preventDefault();copyBlock(loc.b);delBlock(loc.b.id);}
    else if(mod&&k==='d'){e.preventDefault();dupBlock(loc.b.id);}
    else if(e.key==='Delete'){e.preventDefault();delBlock(loc.b.id);}
  });
  document.addEventListener('paste',async e=>{
    if(!UI.edit)return;
    const a=document.activeElement;
    if(a&&(a.isContentEditable||/^(INPUT|TEXTAREA)$/.test(a.tagName)))return;
    const files=Array.from((e.clipboardData&&e.clipboardData.files)||[]).filter(f=>kindOf(f));
    const t=defaultTarget();
    if(files.length){e.preventDefault();await dropFiles(files,t.arr,t.index,null);}
    else if(UI.clip){e.preventDefault();pasteBlock(t);}
  });
  document.addEventListener('dragover',e=>{if(hasFiles(e))e.preventDefault();});
  document.addEventListener('drop',async e=>{
    if(!hasFiles(e))return;
    e.preventDefault();
    if(!UI.edit)return;
    const files=Array.from(e.dataTransfer.files).filter(f=>kindOf(f));
    if(!files.length)return;
    const t=e.target;
    if(t.closest&&t.closest('.arch')&&kindOf(files[0])==='img'){const id=await addMedia(files[0]);if(id){S.hero.img=id;changed(true);renderHero();}return;}
    if(t.closest&&t.closest('.bn-art')&&kindOf(files[0])==='img'){const id=await addMedia(files[0]);if(id){curTab().banner.img=id;changed(true);renderTab();}return;}
    const d=defaultTarget();
    await dropFiles(files,d.arr,d.index,null);
  });
  window.addEventListener('hashchange',()=>{
    const id=(location.hash||'').slice(1);
    if(id===curTab().id)return;
    if(readHash()){UI.sel=null;renderNav();renderTab();}
  });
}

/* ---------- init ---------- */
async function init(){
  const app=$('#app');
  app.innerHTML='';
  app.append(h('div',{html:SPRITE}),h('header',{id:'hero',class:'hero'}),h('nav',{id:'nav',class:'nav'}),
    h('main',{id:'main',class:'main'}),h('footer',{id:'foot',class:'foot'}),h('div',{id:'toasts'}));
  initFmt();bindGlobal();
  readHash();renderAll();
  let again=false;
  try{again=sessionStorage.getItem('hs_edit')==='1';}catch(e){}
  if(again){
    if(!(HOST.on&&HOST.cfg))enterEdit();
    else if(hostAuthed()){await hostRefresh();enterEdit();}
  }
}
// في الموقع المستضاف تُقرأ التعديلات المحفوظة قبل أول عرض لتفادي ظهور نسخة قديمة
Promise.resolve().then(hostBoot).catch(()=>{}).then(init);
