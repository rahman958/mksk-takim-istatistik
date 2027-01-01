const titles=new Set(['HIZLI İŞLEMLER','MAÇ VE KULÜP PLANLAMA','RAPORLAR VE ANALİZLER','GÖRSELLER VE PAYLAŞIM','YÖNETİM VE İLETİŞİM','DİSİPLİN VE KURALLAR','DİĞER BÖLÜMLER']);
const palette=[['Lacivert','#173b60'],['Turkuaz','#087f83'],['Mavi','#25669a'],['Mor','#674797'],['Yeşil','#286747'],['Bordo','#873d55'],['Gri','#46586b']];
let dbRef=null,layouts={},quick=[],flight=null,timer=null,lastRefresh=0;
const groups=new Set(),defaults=new WeakMap(),observers=new WeakMap();
const title=g=>g.querySelector(':scope > summary > span')?.textContent.trim()||'';
const body=g=>g.querySelector(':scope > div');
const items=g=>Array.from(body(g)?.children||[]).filter(b=>b.classList.contains('sectioned-menu-item')&&!b.hasAttribute('data-layout-editor')&&b.querySelector('strong'));
const label=b=>b.querySelector('strong').textContent.trim();
function layout(t){const v=layouts[t]||{};return {order:t==='HIZLI İŞLEMLER'?quick:(Array.isArray(v.order)?v.order:[]),color:v.color||null};}
function remember(g){
 let d=defaults.get(g)||[];const current=items(g).map(label);
 current.forEach((v,i)=>{if(d.includes(v))return;let prev=current.slice(0,i).reverse().find(x=>d.includes(x));if(prev)d.splice(d.indexOf(prev)+1,0,v);else d.unshift(v);});
 defaults.set(g,d);return d;
}
function contrast(hex){const n=parseInt(hex.slice(1),16),r=(n>>16)&255,g=(n>>8)&255,b=n&255;return (r*299+g*587+b*114)/1000>150?'#102b42':'#ffffff';}
function apply(g){
 const t=title(g),l=layout(t),container=body(g);if(!container)return;
 const base=remember(g),current=items(g),rank=new Map((l.order.length?l.order:base).map((v,i)=>[v,i]));
 const sorted=current.slice().sort((a,b)=>(rank.get(label(a))??1000)-(rank.get(label(b))??1000));
 if(sorted.some((b,i)=>b!==current[i]))sorted.forEach(b=>container.append(b));
 const control=container.querySelector('[data-layout-editor]');
 if(control){
  const color=l.color&&/^#[0-9a-f]{6}$/i.test(l.color)?l.color:'#245773';
  control.style.setProperty('--ml-control-bg',color);
  control.style.setProperty('--ml-control-ink',contrast(color));
  if(container.lastElementChild!==control)container.append(control);
 }
}
function poll(){if(Date.now()-lastRefresh>=30000)void refresh().catch(()=>{});}
function applyAll(){for(const g of groups){if(!g.isConnected){groups.delete(g);continue;}apply(g);}}
async function refresh(){
 if(!dbRef)return;if(flight)return flight;
 flight=(async()=>{const r=await dbRef.from('club_appearance_settings').select('quick_order,menu_layout').eq('id',1).single();if(r.error)throw r.error;
 lastRefresh=Date.now();const n=r.data||{};const next=JSON.stringify([n.quick_order||[],n.menu_layout||{}]);if(next!==JSON.stringify([quick,layouts])){quick=n.quick_order||[];layouts=n.menu_layout||{};applyAll();}
 })();try{await flight;}finally{flight=null;}
}
function styles(){
 if(document.getElementById('mksk-menu-layout-style'))return;
 const s=document.createElement('style');s.id='mksk-menu-layout-style';s.textContent='.sectioned-admin-menu [data-layout-editor]{background:var(--ml-control-bg,#245773)!important;color:var(--ml-control-ink,#fff)!important;border-radius:9px!important;margin:8px!important;width:calc(100% - 16px)!important}.sectioned-admin-menu [data-layout-editor] *{color:var(--ml-control-ink,#fff)!important;-webkit-text-fill-color:var(--ml-control-ink,#fff)!important}.mksk-layout-dialog{width:min(470px,calc(100vw - 20px));max-width:calc(100vw - 20px);max-height:88dvh;overflow:auto;overscroll-behavior:contain;box-sizing:border-box;border:1px solid #789baa;border-radius:15px;padding:14px;background:#eef6fa;color:#173b58}.mksk-layout-dialog::backdrop{background:#17304799}.mksk-layout-dialog *{box-sizing:border-box}.mksk-layout-dialog h2{font-size:18px;margin:0 0 6px}.mksk-layout-dialog p{font-size:13px;line-height:1.45}.mksk-layout-dialog button{font:inherit;font-size:13px;min-height:38px;border:1px solid #7195a9;border-radius:8px;background:#175575;color:#fff;-webkit-text-fill-color:#fff;padding:7px 10px;cursor:pointer}.mksk-layout-dialog button:disabled{opacity:.45;cursor:default}.mksk-layout-dialog .ml-row{display:flex;align-items:center;gap:5px;border-bottom:1px solid #c0d2da;padding:6px 0}.mksk-layout-dialog .ml-row span{flex:1;min-width:0;overflow-wrap:anywhere;font-size:13px;font-weight:650}.mksk-layout-dialog .ml-colors,.mksk-layout-dialog .ml-actions{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0}.mksk-layout-dialog .ml-colors button{background:#fff;color:#173b58;-webkit-text-fill-color:#173b58;display:flex;align-items:center;gap:4px}.mksk-layout-dialog .ml-colors button[aria-pressed=true]{outline:2px solid #173b58;outline-offset:1px}.mksk-layout-dialog .ml-dot{width:14px;height:14px;border-radius:50%;border:1px solid #8095a1}.mksk-layout-dialog .ml-actions{position:sticky;bottom:-14px;background:#eef6fa;padding:8px 0;margin-bottom:0}';s.textContent+="\n .sectioned-admin-menu .sectioned-menu-group .sectioned-menu-item[data-layout-editor]{background:#ffd451!important;color:#382900!important;border:1px solid #ba8800!important}\n .sectioned-admin-menu .sectioned-menu-group .sectioned-menu-item[data-layout-editor] *{color:#382900!important;-webkit-text-fill-color:#382900!important}\n .mksk-layout-dialog .ml-section-label{display:block;background:#ffe69a;color:#382900;border-left:4px solid #b88300;padding:7px 9px;border-radius:6px;margin:8px 0}\n ";document.head.append(s);
}
function edit(g){
 styles();const t=title(g),d=document.createElement('dialog');d.className='mksk-layout-dialog';
 const make=(text,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=text;b.onclick=fn;return b;};
 const h=document.createElement('h2');h.textContent=t+' · Düzenle';
 const p=document.createElement('p');p.textContent='Bu bölümün sırasını ve başlık rengini ayrı ayarlayabilirsin. Kaydedince yöneticiler kendi yetkilerine uygun görünümü alır.';
 const colorTitle=document.createElement('strong');colorTitle.className='ml-section-label';colorTitle.textContent='Sıralama / Renk düğmesinin rengi';
 const colors=document.createElement('div');colors.className='ml-colors';
 const listTitle=document.createElement('strong');listTitle.className='ml-section-label';listTitle.textContent='İşlem sırası';
 const list=document.createElement('div'),status=document.createElement('p');status.setAttribute('role','status');
 const actions=document.createElement('div');actions.className='ml-actions';
 let expected=null,draft=[],color=null,ready=false;
 const renderColors=()=>{colors.replaceChildren();for(const [name,value] of [['Mevcut renk',null],...palette]){
  const b=make(name,()=>{color=value;renderColors();});b.setAttribute('aria-pressed',String(color===value));
  if(value){const dot=document.createElement('span');dot.className='ml-dot';dot.style.background=value;b.prepend(dot);}colors.append(b);
 }};
 const renderList=()=>{list.replaceChildren();draft.forEach((v,i)=>{
  const row=document.createElement('div');row.className='ml-row';const n=document.createElement('span');n.textContent=(i+1)+'. '+v;
  const move=step=>{if(i+step<0||i+step>=draft.length)return;[draft[i],draft[i+step]]=[draft[i+step],draft[i]];renderList();};
  const up=make('↑ Yukarı',()=>move(-1)),down=make('↓ Aşağı',()=>move(1));up.disabled=i===0;down.disabled=i===draft.length-1;up.setAttribute('aria-label',v+' yukarı');down.setAttribute('aria-label',v+' aşağı');row.append(n,up,down);list.append(row);
 });};
 const save=make('Kaydet',async()=>{if(!ready)return;save.disabled=true;status.textContent='Kaydediliyor…';
  try{
   const hidden=expected.order.filter(v=>!draft.includes(v));const next=[...draft,...hidden];
   const r=await dbRef.rpc('club_save_menu_layout',{p_section:t,p_order:next,p_color:color,p_expected:expected});
   if(r.error)throw r.error;
   const val=r.data;if(t==='HIZLI İŞLEMLER')quick=val.order||[];
   layouts[t]=val;applyAll();d.close();
   const note=document.createElement('p');note.setAttribute('role','status');note.textContent='Sıralama ve renk kaydedildi.';note.style.cssText='margin:6px 12px;padding:7px;color:#145d42;font-size:13px';body(g).prepend(note);setTimeout(()=>note.remove(),3500);
  }catch(e){status.textContent=e.message||'Kaydedilemedi.';}finally{save.disabled=false;}
 });
 const reset=make('Varsayılan sıra',()=>{const base=remember(g);const ranks=new Map(base.map((v,i)=>[v,i]));draft.sort((a,b)=>(ranks.get(a)??1000)-(ranks.get(b)??1000));renderList();});
 const cancel=make('Vazgeç',()=>d.close());actions.append(save,reset,cancel);d.append(h,p,colorTitle,colors,listTitle,list,status,actions);document.body.append(d);d.onclose=()=>d.remove();d.showModal();save.disabled=true;status.textContent='Yükleniyor…';
 refresh().then(()=>{if(!d.isConnected)return;expected=structuredClone(layout(t));color=expected.color;const current=items(g).map(label);const rank=new Map(expected.order.map((v,i)=>[v,i]));draft=current.sort((a,b)=>(rank.get(a)??1000)-(rank.get(b)??1000));ready=true;save.disabled=false;status.textContent='';renderColors();renderList();}).catch(e=>{status.textContent=e.message||'Ayarlar yüklenemedi.';});
}
export function mountMenuLayouts({host,db,owner}){
 if(!host||!db)return;dbRef=db;styles();
 for(const g of host.querySelectorAll('.sectioned-menu-group')){
  if(!titles.has(title(g)))continue;groups.add(g);remember(g);
  if(owner&&!body(g).querySelector('[data-layout-editor]')){
   const b=document.createElement('button');b.type='button';b.className='sectioned-menu-item';b.dataset.layoutEditor='1';b.innerHTML='<i data-lucide="list-filter"></i><span><strong>SIRALAMA / RENK</strong><small>Yalnız bu bölümü düzenle</small></span><b aria-hidden="true">›</b>';b.onclick=()=>edit(g);body(g).append(b);
  }
  apply(g);
  const previous=observers.get(g);if(previous?.target===body(g))continue;previous?.observer.disconnect();
  const target=body(g),observer=new MutationObserver(()=>{if(!g.isConnected){observer.disconnect();groups.delete(g);observers.delete(g);return;}apply(g);});observer.observe(target,{childList:true});observers.set(g,{target,observer});
 }
 poll();
 if(!timer){timer=setInterval(()=>{if(!document.hidden)poll();},120000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)poll();});}
}
