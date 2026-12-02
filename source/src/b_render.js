/* ---------- editable text binding ---------- */
function ed(tag,props,obj,key,opts){
  opts=opts||{};
  const el=h(tag,props);
  const val=obj[key]==null?'':obj[key];
  if(opts.rich)el.innerHTML=clean(val);else el.textContent=val;
  if(UI.edit){
    el.contentEditable=opts.rich?'true':PT;
    el.spellcheck=false;
    el.classList.add('ed');
    if(opts.multi)el.classList.add('pre');
    if(opts.ph)el.dataset.ph=opts.ph;
    el.addEventListener('input',()=>{
      obj[key]=opts.rich?clean(el.innerHTML):el.innerText.replace(/\u200b/g,'').replace(/\n$/,'');
      changed();
    });
    if(!opts.multi&&!opts.rich)el.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();el.blur();}});
    el.addEventListener('paste',plainPaste);
  }
  return el;
}

/* ---------- decorative sprite ---------- */
const SPRITE='<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>'+
'<symbol id="branch" viewBox="0 0 120 240"><path d="M60 238C57 180 65 120 60 40" fill="none" stroke="var(--sage)" stroke-width="3" stroke-linecap="round"/>'+
'<g fill="var(--sage)"><ellipse cx="42" cy="200" rx="20" ry="8" transform="rotate(-35 42 200)"/><ellipse cx="80" cy="176" rx="20" ry="8" transform="rotate(35 80 176)"/>'+
'<ellipse cx="42" cy="146" rx="18" ry="7" transform="rotate(-35 42 146)" opacity=".85"/><ellipse cx="79" cy="120" rx="18" ry="7" transform="rotate(35 79 120)" opacity=".85"/>'+
'<ellipse cx="44" cy="92" rx="15" ry="6" transform="rotate(-35 44 92)" opacity=".7"/><ellipse cx="77" cy="68" rx="15" ry="6" transform="rotate(35 77 68)" opacity=".7"/></g>'+
'<path d="M60 46C44 44 38 22 60 6C82 22 76 44 60 46Z" fill="var(--accent)"/><path d="M60 46C54 36 54 22 60 12C66 22 66 36 60 46Z" fill="var(--gold)" opacity=".85"/></symbol>'+
'<symbol id="sprig" viewBox="0 0 80 80"><path d="M8 72C20 50 36 30 70 10" fill="none" stroke="var(--sage)" stroke-width="2.5" stroke-linecap="round"/>'+
'<g fill="var(--sage)"><ellipse cx="22" cy="52" rx="12" ry="5" transform="rotate(-60 22 52)"/><ellipse cx="36" cy="40" rx="12" ry="5" transform="rotate(-20 36 40)" opacity=".85"/><ellipse cx="50" cy="28" rx="11" ry="4.5" transform="rotate(-55 50 28)" opacity=".8"/><ellipse cx="62" cy="18" rx="9" ry="4" transform="rotate(-15 62 18)" opacity=".7"/></g></symbol>'+
'</defs></svg>';
const deco=(cls,id)=>h('span',{class:'deco '+cls,html:'<svg viewBox="'+(id==='branch'?'0 0 120 240':'0 0 80 80')+'" aria-hidden="true"><use href="#'+id+'"/></svg>'});

/* ---------- hero ---------- */
function renderHero(){
  const hs=S.hero,m=S.media[hs.img],root=$('#hero');
  root.innerHTML='';
  const art=h('div',{class:'hero-art'},deco('d1','branch'),deco('d2','branch'),
    h('figure',{class:'arch'},m?h('img',{src:m.src,alt:''}):null,
      UI.edit?h('div',{class:'arch-tools'},
        h('button',{class:'btn sm',onclick:()=>chooseImage(id=>{hs.img=id;changed(true);renderHero();}),html:ico('image',16)+'<span>تغيير الصورة</span>'})):null));
  const chips=h('div',{class:'hchips'},(hs.chips||[]).map(c=>h('div',{class:'hchip'},ed('b',{},c,0),ed('span',{},c,1))));
  const ctas=h('div',{class:'ctas'},S.sems.map((s,i)=>h('button',{class:'btn '+(i?'':'pri'),onclick:()=>go(i,0,true)},s.title)));
  root.append(h('div',{class:'hero-in'},
    h('div',{class:'hero-txt'},ed('span',{class:'eyebrow'},hs,'eyebrow'),ed('h1',{},hs,'title'),ed('p',{class:'lead'},hs,'lead',{multi:true}),chips,ctas),
    art),
    h('div',{class:'zig'}));
}

/* ---------- navigation ---------- */
function renderNav(){
  const nav=$('#nav');nav.innerHTML='';
  const sems=h('div',{class:'sems',role:'tablist'},S.sems.map((s,i)=>{
    const on=i===UI.sem;
    const t=(UI.edit&&on)?ed('span',{class:'t'},s,'title'):h('span',{class:'t'},s.title);
    return h('div',{class:'sem'+(on?' on':''),role:'tab',onclick:()=>{if(!on)go(i,Math.min(UI.tab,S.sems[i].tabs.length-1),true);}},
      h('span',{class:'semi',html:ico('leaf',22)}),t);
  }));
  const sem=curSem();
  const tabs=h('div',{class:'tabs',role:'tablist'},sem.tabs.map((tb,i)=>{
    const on=i===UI.tab;
    const lbl=(UI.edit&&on)?ed('span',{class:'tt'},tb,'title'):h('span',{class:'tt'},tb.title);
    return h('div',{class:'tab'+(on?' on':''),role:'tab',onclick:()=>{if(!on)go(UI.sem,i,true);}},
      h('span',{class:'ti',html:ico(TABICON[tb.key]||'file',17)}),lbl);
  }));
  nav.append(h('div',{class:'nav-in'},sems,h('div',{class:'tabrow'},tabs,UI.edit?tabTools():null)));
  requestAnimationFrame(()=>{
    const on=$('.tab.on',tabs);
    if(on&&tabs.scrollWidth>tabs.clientWidth){
      const a=on.getBoundingClientRect(),c=tabs.getBoundingClientRect();
      tabs.scrollLeft+=(a.left+a.width/2)-(c.left+c.width/2);
    }
  });
}
function go(si,ti,scroll){
  UI.sem=si;UI.tab=ti;UI.sel=null;closePop();
  try{location.hash=curTab().id;}catch(e){}
  renderNav();renderTab();
  if(scroll){const n=$('#nav');if(n)window.scrollTo({top:Math.max(0,n.offsetTop-4),behavior:'smooth'});}
}
function readHash(){
  const id=(location.hash||'').slice(1);if(!id)return false;
  for(let i=0;i<S.sems.length;i++){const j=S.sems[i].tabs.findIndex(t=>t.id===id);if(j>=0){UI.sem=i;UI.tab=j;return true;}}
  return false;
}

/* ---------- tab ---------- */
function banner(tab){
  const bn=tab.banner,m=S.media[bn.img];
  return h('section',{class:'banner'},
    h('div',{class:'bn-txt'},ed('h2',{},bn,'title'),ed('p',{},bn,'text',{multi:true,ph:'نبذة عن التبويب'})),
    h('div',{class:'bn-art'},deco('d3','branch'),m?h('img',{src:m.src,alt:''}):null,
      UI.edit?h('button',{class:'btn sm bn-edit',onclick:()=>chooseImage(id=>{bn.img=id;changed(true);renderTab();}),html:ico('image',16)+'<span>تغيير الصورة</span>'}):null));
}
function renderTab(){
  const tab=curTab(),main=$('#main'),y=window.scrollY;
  closePop();
  main.innerHTML='';
  main.className='main'+(UI.edit?' editing':'');
  main.append(banner(tab));
  if(tab.key==='programs')main.append(progTools());
  main.append(blocksEl(tab.blocks,tab));
  if(UI.edit)main.append(addRow(tab.blocks,tab));
  main.append(h('div',{class:'pager'},pagerBtn(-1),pagerBtn(1)));
  applyFilter();
  window.scrollTo(0,y);
}
function pagerBtn(d){
  const sem=curSem(),i=UI.tab+d;
  if(i<0||i>=sem.tabs.length)return h('span');
  return h('button',{class:'btn ghost',onclick:()=>go(UI.sem,i,true)},d<0?[h('span',{html:ico('right',16)}),sem.tabs[i].title]:[sem.tabs[i].title,h('span',{html:ico('left',16)})]);
}
function blocksEl(arr,parent){
  const g=h('div',{class:'grid'});
  g._arr=arr;g._parent=parent;
  arr.forEach(b=>{const e=renderBlock(b,arr,parent);if(e)g.append(e);});
  if(!arr.length&&UI.edit)g.append(h('div',{class:'empty'},'هذا القسم فارغ. اضغط + أو اسحب صورة أو ملفًا وأفلته هنا.'));
  if(UI.edit)enableDrop(g);
  return g;
}
function renderBlock(b,arr,parent){
  const R=RENDER[b.t];if(!R)return null;
  const el=h('div',{class:'blk blk-'+b.t+' w'+(b.w||12),dataset:{id:b.id}});
  if(b.bg){el.style.setProperty('--bgc',b.bg);el.classList.add('hasbg');}
  const body=R(b,el,arr,parent);
  if(!body&&!UI.edit)return null;
  if(body)el.append(body);
  if(UI.edit){el.append(blockBar(b,arr,parent));if(UI.sel===b.id)el.classList.add('sel');}
  return el;
}
function rerenderBlock(id){
  const loc=locate(id);if(!loc)return;
  const old=$('[data-id="'+id+'"]',$('#main'));if(!old)return;
  const fresh=renderBlock(loc.b,loc.arr,loc.parent);
  if(fresh)old.replaceWith(fresh);else old.remove();
}
function applyFilter(){
  const q=(UI.filter||'').trim();
  $$('#main .blk-prog').forEach(el=>{
    el.style.display=(!q||el.textContent.indexOf(q)>=0)?'':'none';
  });
}

/* ---------- programs toolbar ---------- */
const GRP={moe:'وزارة التعليم',hh:'الصحة القابضة (التجمعات الصحية)',both:'مشتركة بين وزارة التعليم والصحة القابضة'};
function progTools(){
  const inp=h('input',{type:'search',class:'psearch',placeholder:'ابحث عن برنامج…',value:UI.filter,oninput:e=>{UI.filter=e.target.value;applyFilter();}});
  const setAll=open=>{
    const tab=curTab();
    tab.blocks.filter(b=>b.t==='prog').forEach(b=>{open?UI.open.add(b.id):UI.open.delete(b.id);});
    $$('#main .blk-prog').forEach(el=>el.classList.toggle('open',open));
  };
  return h('div',{class:'ptools'},
    h('div',{class:'legend'},h('b',null,'الجهة المنفذة:'),
      ['moe','hh','both'].map(k=>h('span',{class:'lg g-'+k},h('i'),GRP[k]))),
    h('div',{class:'ptools-r'},h('div',{class:'sbox'},h('span',{html:ico('search',16)}),inp),
      h('button',{class:'btn sm',onclick:()=>setAll(true),html:ico('expand',16)+'<span>فتح الكل</span>'}),
      h('button',{class:'btn sm',onclick:()=>setAll(false),html:ico('collapse',16)+'<span>طي الكل</span>'})));
}

/* ---------- block renderers ---------- */
const RENDER={};
RENDER.h=b=>{
  const lv=b.lvl||2;
  const el=ed('h'+(lv===4?4:lv),{class:'hd l'+lv},b,'text',{ph:'عنوان'});
  if(!UI.edit)return el;
  return h('div',null,el,h('div',{class:'xtools'},
    h('label',null,'المستوى:'),
    h('select',{onchange:e=>{b.lvl=+e.target.value;changed(true);rerenderBlock(b.id);}},
      [[2,'عنوان رئيسي'],[3,'عنوان فرعي'],[4,'عنوان صغير']].map(o=>h('option',{value:o[0],selected:lv===o[0]},o[1])))));
};
RENDER.p=b=>{
  if(!b.html&&!UI.edit)return null;
  return ed('div',{class:'rich'},b,'html',{rich:true,ph:'اكتب هنا…'});
};
RENDER.tbl=b=>{
  const wrap=h('div',{class:'tblwrap'});
  const t=h('table',{class:'tbl'+(b.hdr?' hdr':'')+(b.hcol?' hcol':'')});
  if(b.hc)t.style.setProperty('--hc',b.hc);
  const tb=h('tbody');
  b.rows.forEach((row,ri)=>{
    const tr=h('tr');
    row.forEach((cell,ci)=>{
      const isH=(b.hdr&&ri===0)||(b.hcol&&ci===0);
      const td=h(isH?'th':'td');
      td.textContent=cell;
      if(UI.edit){
        td.contentEditable=PT;td.spellcheck=false;
        td.addEventListener('input',()=>{b.rows[ri][ci]=td.innerText.replace(/\n$/,'');changed();});
        td.addEventListener('focus',()=>{LAST_CELL={id:b.id,r:ri,c:ci};});
        td.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();document.execCommand('insertLineBreak');}});
        td.addEventListener('paste',plainPaste);
      }
      tr.append(td);
    });
    tb.append(tr);
  });
  t.append(tb);wrap.append(t);
  if(!UI.edit)return wrap;
  return h('div',null,wrap,tblTools(b));
};
let LAST_CELL=null;
RENDER.img=b=>{
  const m=S.media[b.m];
  if(!m&&!UI.edit)return null;
  const fig=h('figure',{class:'imgfig'});
  if(m){
    const al=b.al||'c';
    const box=h('div',{class:'imgbox al-'+al+(b.rd===false?'':' rd'),style:'width:'+(b.pct||100)+'%'},
      h('img',{src:m.src,alt:b.cap||'',draggable:'false'}));
    if(UI.edit){
      if(al!=='l')box.append(resizeHandle(b,box,-1));
      if(al!=='r')box.append(resizeHandle(b,box,1));
      box.append(h('button',{class:'imgrep',title:'استبدال الصورة',onclick:()=>replaceImage(b),html:ico('upload',15)+'<span>استبدال</span>'}));
    }
    fig.append(box);
  }else{
    fig.append(h('div',{class:'ph',onclick:()=>replaceImage(b)},h('span',{html:ico('image',34)}),h('b',null,'اضغط لإضافة صورة'),h('small',null,'أو اسحب صورة وأفلتها هنا')));
  }
  if(b.cap||UI.edit)fig.append(ed('figcaption',{},b,'cap',{ph:'تعليق على الصورة (اختياري)'}));
  if(UI.edit)fig.append(imgTools(b));
  return fig;
};
RENDER.file=b=>{
  const m=S.media[b.m],url=m?m.src:(b.url||'');
  if(!url&&!UI.edit)return null;
  const card=h('div',{class:'filecard'},
    h('div',{class:'fic',html:ico('file',30)}),
    h('div',{class:'ftx'},ed('div',{class:'ftl'},b,'title',{ph:'عنوان الملف'}),
      h('div',{class:'fnm'},m?m.name:(b.url||'لم يُرفع ملف بعد'))),
    url?h('a',{class:'btn sm pri',href:url,target:'_blank',rel:'noopener'},'فتح الملف'):null);
  if(!UI.edit)return card;
  return h('div',null,card,mediaTools(b,'pdf'));
};
RENDER.vid=b=>{
  const m=S.media[b.m];
  if(!m&&!b.url&&!UI.edit)return null;
  let body;
  if(m)body=h('div',{class:'vidbox'},h('video',{controls:true,preload:'metadata',src:m.src}));
  else if(b.url)body=h('div',{class:'filecard'},h('div',{class:'fic',html:ico('video',30)}),h('div',{class:'ftx'},h('div',{class:'ftl'},b.title||'فيديو'),h('div',{class:'fnm'},b.url)),h('a',{class:'btn sm pri',href:b.url,target:'_blank',rel:'noopener'},'مشاهدة'));
  else body=h('div',{class:'ph',onclick:()=>uploadInto(b,'video/*')},h('span',{html:ico('video',34)}),h('b',null,'اضغط لرفع فيديو'),h('small',null,'أو اسحب ملف فيديو وأفلته هنا، أو أدرج رابطًا من الأدوات أدناه'));
  if(!UI.edit)return h('div',null,body,b.title&&m?h('figcaption',{class:'cap'},b.title):null);
  return h('div',null,body,ed('div',{class:'cap'},b,'title',{ph:'عنوان الفيديو (اختياري)'}),mediaTools(b,'vid'));
};
RENDER.cert=b=>{
  const f=b.f,m=S.media[f.img];
  const cert=h('div',{class:'cert'},
    h('div',{class:'c-frame'}),
    deco('cd1','sprig'),deco('cd2','sprig'),
    h('div',{class:'c-body'},
      ed('div',{class:'c-t'},f,'title'),
      h('div',{class:'c-rule'}),
      ed('div',{class:'c-l'},f,'pre'),
      ed('div',{class:'c-n'},f,'name'),
      ed('div',{class:'c-r pre'},f,'reason',{multi:true}),
      h('div',{class:'c-foot'},
        h('div',{class:'c-sig'},h('small',null,'التاريخ'),ed('b',{},f,'date')),
        h('div',{class:'c-sig'},ed('b',{},f,'signer'),ed('small',{},f,'role')))),
    m?h('img',{class:'c-img',src:m.src,alt:''}):null);
  if(!UI.edit)return h('div',{class:'cert-wrap'},cert);
  return h('div',{class:'cert-wrap'},cert,h('div',{class:'xtools'},
    h('button',{class:'btn sm',onclick:()=>chooseImage(id=>{f.img=id;changed(true);rerenderBlock(b.id);}),html:ico('image',16)+'<span>تغيير الصورة</span>'}),
    m?h('button',{class:'btn sm',onclick:()=>{f.img='';changed(true);rerenderBlock(b.id);},html:ico('trash',16)+'<span>إزالة الصورة</span>'}):null));
};
function foldHead(b,el,openSet,closedSet,icon,titleEl,extra){
  const isOpen=()=>el.classList.contains('open');
  const toggle=()=>{
    el.classList.toggle('open');
    if(openSet){isOpen()?openSet.add(b.id):openSet.delete(b.id);}
    else{isOpen()?closedSet.delete(b.id):closedSet.add(b.id);}
  };
  const head=h('div',{class:'fh'},
    h('button',{class:'ptog',title:'عرض/إخفاء',onclick:UI.edit?toggle:null,html:ico('chev',20)}),icon,titleEl,extra);
  if(!UI.edit)head.addEventListener('click',toggle);
  return head;
}
RENDER.sec=(b,el)=>{
  el.classList.add('sec','k-'+(b.kind||'x'));
  if(!UI.shut.has(b.id))el.classList.add('open');
  const ic=h('span',{class:'sico',html:ico(b.kind==='meeting'?'clip':b.kind==='report'?'chart':'spark',22)});
  const head=foldHead(b,el,null,UI.shut,ic,ed('h3',{class:'st'},b,'title',{ph:'العنوان'}));
  return h('div',null,head,h('div',{class:'sbody'},blocksEl(b.kids,b),UI.edit?addRow(b.kids,b):null));
};
function chipList(b,key){
  const wrap=h('div',{class:'chips'});
  b[key]=b[key]||[];
  b[key].forEach((t,i)=>{
    const c=h('span',{class:'chip'});
    const txt=h('span',{class:'ct'});txt.textContent=t;
    if(UI.edit){
      txt.contentEditable=PT;txt.spellcheck=false;
      txt.addEventListener('input',()=>{b[key][i]=txt.innerText.replace(/\n/g,' ');changed();});
      txt.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();txt.blur();}});
      txt.addEventListener('paste',plainPaste);
      c.append(txt,h('button',{class:'cx',title:'حذف',onclick:()=>{b[key].splice(i,1);UI.open.add(b.id);changed(true);rerenderBlock(b.id);},html:ico('x',12)}));
    }else c.append(txt);
    wrap.append(c);
  });
  if(UI.edit)wrap.append(h('button',{class:'chip add',onclick:()=>{b[key].push('جديد');UI.open.add(b.id);changed(true);rerenderBlock(b.id);}},'+ إضافة'));
  return wrap;
}
function metaRow(label,b,key){
  if(!UI.edit&&!(b[key]&&b[key].length))return null;
  return h('div',{class:'pm'},h('div',{class:'pm-l'},label),h('div',{class:'pm-v'},chipList(b,key)));
}
RENDER.prog=(b,el)=>{
  const grp=b.grp||'moe';
  el.classList.add('prog','g-'+grp);
  if(UI.open.has(b.id))el.classList.add('open');
  const tag=(b.tag||UI.edit)?ed('span',{class:'ptag'},b,'tag',{ph:'التصنيف'}):null;
  const titleEl=h('div',{class:'pt'},tag,ed('h3',{class:'pname'},b,'name',{ph:'اسم البرنامج'}),
    h('div',{class:'psum'},ed('span',{class:'chip per'},b,'period',{ph:'فترة التنفيذ'})));
  const head=foldHead(b,el,UI.open,null,h('span',{class:'gdot',title:GRP[grp]}),titleEl);
  const meta=h('div',{class:'pmeta'},
    metaRow('المرحلة الدراسية',b,'stages'),metaRow('الفئة المستهدفة',b,'targets'),
    metaRow('الجهة المنفذة',b,'exec'),metaRow('الجهة الداعمة',b,'support'),
    UI.edit?h('div',{class:'pm'},h('div',{class:'pm-l'},'لون البطاقة'),h('div',{class:'pm-v'},
      h('select',{onchange:e=>{b.grp=e.target.value;UI.open.add(b.id);changed(true);rerenderBlock(b.id);}},
        Object.keys(GRP).map(k=>h('option',{value:k,selected:k===grp},GRP[k]))))):null);
  return h('div',null,head,h('div',{class:'pbody'},meta,blocksEl(b.kids,b),UI.edit?addRow(b.kids,b):null));
};

/* ---------- footer ---------- */
function renderFooter(){
  const f=$('#foot');f.innerHTML='';
  f.append(h('div',{class:'zig'}),h('div',{class:'foot-in'},
    ed('p',{class:'ftxt'},S.footer,'text',{multi:true}),
    UI.edit?null:h('button',{class:'lockbtn',title:'دخول المشرف',onclick:openLogin,html:ico('lock',16)+'<span>تحرير الموقع</span>'})));
}
function renderAll(){
  applyTheme();renderHero();renderNav();renderTab();renderFooter();renderBar();
  document.body.classList.toggle('editing',UI.edit);
}
