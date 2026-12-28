const names=section=>Array.from(section.children).filter(b=>b.classList.contains('sectioned-menu-item')&&!b.hasAttribute('data-quick-editor')&&b.querySelector('strong')).map(b=>({button:b,label:b.querySelector('strong').textContent.trim()}));
let order=[],stamp=null,dbRef=null,loading=null,timer=null;
const sections=new Set();
function arrange(){
 for(const section of sections){
  if(!section.isConnected){sections.delete(section);continue;}
  const items=names(section),rank=new Map(order.map((v,i)=>[v,i]));
  items.sort((a,b)=>(rank.get(a.label)??1000)-(rank.get(b.label)??1000));
  const edit=section.querySelector('[data-quick-editor]');
  items.forEach(x=>section.append(x.button));if(edit)section.append(edit);
 }
}
async function refresh(){
 if(!dbRef)return;if(loading)return loading;
 loading=(async()=>{const r=await dbRef.from('club_appearance_settings').select('quick_order,updated_at').eq('id',1).single();if(r.error)throw r.error;
  const next=Array.isArray(r.data?.quick_order)?r.data.quick_order:[];const changed=JSON.stringify(next)!==JSON.stringify(order);
  order=next;stamp=r.data?.updated_at;if(changed)arrange();
 })();try{await loading;}finally{loading=null;}
}
function editor(section){
 const d=document.createElement('dialog');d.className='mksk-quick-order-dialog';
 d.style.cssText='width:min(480px,calc(100vw - 20px));max-width:calc(100vw - 20px);max-height:88dvh;overflow:auto;overscroll-behavior:contain;box-sizing:border-box;border:1px solid #77a5b5;border-radius:15px;background:#eff6fa;color:#173b58;padding:16px';
 const heading=document.createElement('h2');heading.textContent='Hızlı işlemleri sırala';heading.style.cssText='font-size:19px;margin:0 0 8px';
 const intro=document.createElement('p');intro.textContent='Yukarı ve aşağı düğmeleriyle sırayı değiştir. Kaydettiğinde herkes kendi yetkisine uygun işlemleri bu sırada görür.';intro.style.fontSize='14px';
 const list=document.createElement('div'),status=document.createElement('p');status.setAttribute('role','status');status.style.fontSize='13px';
 const actions=document.createElement('div');actions.style.cssText='display:flex;gap:8px;flex-wrap:wrap';
 const make=(label,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.style.cssText='border:1px solid #7195a9;background:#175575;color:white;-webkit-text-fill-color:white;border-radius:8px;padding:9px 11px;min-height:40px;font:inherit;font-size:14px;cursor:pointer';b.onclick=fn;return b;};
 const original=names(section).map(x=>x.label);let draft=original.slice(),baseStamp=stamp,ready=false;
 function render(){
  list.replaceChildren();
  draft.forEach((label,i)=>{
   const row=document.createElement('div');row.style.cssText='display:flex;align-items:center;gap:6px;padding:7px 0;border-bottom:1px solid #bdd0da';
   const name=document.createElement('span');name.textContent=(i+1)+'. '+label;name.style.cssText='flex:1;min-width:0;overflow-wrap:anywhere;font-size:14px;font-weight:650';
   const move=(n)=>{if(i+n<0||i+n>=draft.length)return;[draft[i],draft[i+n]]=[draft[i+n],draft[i]];render();};
   const up=make('↑',()=>move(-1)),down=make('↓',()=>move(1));up.setAttribute('aria-label',label+' yukarı');down.setAttribute('aria-label',label+' aşağı');up.disabled=i===0;down.disabled=i===draft.length-1;up.style.opacity=up.disabled?'.45':'1';down.style.opacity=down.disabled?'.45':'1';row.append(name,up,down);list.append(row);
  });
 }
 const save=make('Sırayı kaydet',async()=>{
  if(!ready)return;save.disabled=true;status.textContent='Kaydediliyor…';
  try{
   const hidden=order.filter(x=>!original.includes(x));const next=[...draft,...hidden];
   const r=await dbRef.from('club_appearance_settings').update({quick_order:next}).eq('id',1).eq('updated_at',baseStamp).select('quick_order,updated_at').maybeSingle();
   if(r.error)throw r.error;if(!r.data)throw Error('Ayarlar başka bir yerde değişti. Pencereyi kapatıp yeniden aç.');
   order=r.data.quick_order||[];stamp=r.data.updated_at;arrange();d.close();
  }catch(e){status.textContent=e.message||'Kaydedilemedi.';}finally{save.disabled=false;}
 });
 const reset=make('Varsayılan sıra',()=>{draft=original.slice();render();});
 // Restore the standard menu order, independent of the current arrangement.
 reset.onclick=()=>{const ranks=new Map(section._quickDefault.map((v,i)=>[v,i]));draft=original.slice().sort((a,b)=>(ranks.get(a)??1000)-(ranks.get(b)??1000));render();};
 const close=make('Vazgeç',()=>d.close());actions.append(save,reset,close);d.append(heading,intro,list,status,actions);document.body.append(d);d.onclose=()=>d.remove();d.showModal();save.disabled=true;status.textContent='Yükleniyor…';
 refresh().then(()=>{if(!d.isConnected)return;baseStamp=stamp;const rank=new Map(order.map((v,i)=>[v,i]));draft=original.slice().sort((a,b)=>(rank.get(a)??1000)-(rank.get(b)??1000));ready=true;save.disabled=false;status.textContent='';render();}).catch(e=>{status.textContent=e.message||'Sıra yüklenemedi.';});
}
export function mountQuickOrder({section,db,owner}){
 if(!section||!db)return;dbRef=db;sections.add(section);section._quickDefault=names(section).map(x=>x.label);
 if(owner&&!section.querySelector('[data-quick-editor]')){
  const b=document.createElement('button');b.type='button';b.className='sectioned-menu-item';b.dataset.quickEditor='1';b.innerHTML='<i data-lucide="arrow-up-down"></i><span><strong>SIRALAMAYI DÜZENLE</strong><small>Hızlı işlemlerin sırasını herkes için değiştir</small></span><b aria-hidden="true">›</b>';b.onclick=()=>editor(section);section.append(b);
 }
 arrange();void refresh().catch(()=>{});
 if(!timer){timer=setInterval(()=>{if(!document.hidden)void refresh().catch(()=>{});},45000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)void refresh().catch(()=>{});});}
}
