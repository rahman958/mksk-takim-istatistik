const labels={players:'OYUNCU',matches:'MAÇ',penalties:'CEZA',match_history:'OYUNCU MAÇ KAYDI',reports:'OYUNCU RAPORU',player_messages:'OYUNCU MESAJI',admin_messages:'YÖNETİCİ MESAJI',awards:'SEZON ÖDÜLÜ',team_history:'TAKIM GEÇMİŞİ'};
export function openPurgeBin(db){
 const d=document.createElement('dialog');d.className='purge-bin';
 const style=document.createElement('style');style.textContent='.purge-bin{width:min(94vw,680px);max-height:88dvh;overflow:auto;box-sizing:border-box;border:1px solid #9ab3c7;border-radius:16px;background:#f1f6fa;color:#17395c;padding:16px}.purge-bin::backdrop{background:#14283b99}.purge-bin header,.purge-bin article,.purge-bin-tools{display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap}.purge-bin article{background:white;padding:12px;margin:8px 0;border:1px solid #b8cbd9;border-radius:10px;overflow-wrap:anywhere}.purge-bin button{border:0;background:#173c62;color:white;border-radius:8px;padding:10px;font-weight:700;cursor:pointer}.purge-bin .danger{background:#a83131}.purge-bin input:not([type=checkbox]),.purge-bin select{width:100%;box-sizing:border-box;padding:10px;margin:6px 0;border:1px solid #9ab3c7;border-radius:8px;background:white;color:#17395c}.purge-bin article label{display:flex;align-items:center;gap:10px;flex:1}.purge-bin input[type=checkbox]{width:20px;height:20px;flex:none}.purge-bin p{overflow-wrap:anywhere}';d.append(style);
 const h=document.createElement('header'),title=document.createElement('h2'),close=document.createElement('button');title.textContent='KALICI SİLME MERKEZİ';close.textContent='KAPAT ×';close.onclick=()=>d.close();h.append(title,close);d.append(h);
 const note=document.createElement('p');note.textContent='Yalnız silinmiş veya iptal edilmiş kayıtlar gösterilir. Kalıcı silme geri alınamaz. Bağlı kayıt varsa işlem durdurulur.';d.append(note);
 const filter=document.createElement('select'),search=document.createElement('input'),tools=document.createElement('div'),list=document.createElement('div'),status=document.createElement('p');search.placeholder='Kayıt ara';status.setAttribute('role','status');tools.className='purge-bin-tools';d.append(filter,search,tools,status,list);
 let rows=[],selected=new Set(),busy=false;
 const key=r=>r.kind+':'+r.id;
 const visible=()=>{const q=search.value.toLocaleLowerCase('tr-TR');return rows.filter(r=>(!filter.value||r.kind===filter.value)&&(labels[r.kind]+' '+r.label).toLocaleLowerCase('tr-TR').includes(q));};
 function button(label,fn,danger=false){const b=document.createElement('button');b.type='button';b.textContent=label;if(danger)b.className='danger';b.onclick=fn;return b;}
 function draw(){
  tools.replaceChildren();list.replaceChildren();const shown=visible();
  const all=button('GÖRÜNENLERİ SEÇ',()=>{shown.forEach(r=>selected.add(key(r)));draw();});
  const clear=button('SEÇİMİ TEMİZLE',()=>{selected.clear();draw();});
  const chosen=button('SEÇEREK SİL ('+selected.size+')',()=>void purge(rows.filter(r=>selected.has(key(r)))),true);chosen.disabled=!selected.size||busy;
  const every=button('TÜMÜNÜ SİL ('+rows.length+')',()=>void purge(rows),true);every.disabled=!rows.length||busy;
  tools.append(all,clear,chosen,every);
  if(!shown.length){list.textContent='Uygun kayıt yok.';return;}
  for(const r of shown){const card=document.createElement('article'),label=document.createElement('label'),check=document.createElement('input'),name=document.createElement('span');check.type='checkbox';check.checked=selected.has(key(r));check.onchange=()=>{check.checked?selected.add(key(r)):selected.delete(key(r));draw();};name.textContent=labels[r.kind]+' · '+r.label;label.append(check,name);card.append(label,button('KALICI SİL',()=>void purge([r]),true));list.append(card);}
 }
 async function purge(items){
  if(busy||!items.length)return;
  if(items.length>5000){status.textContent='Bir işlemde en fazla 5000 kayıt silinebilir.';return;}
  const answer=prompt(items.length+' kayıt kalıcı silinecek. Geri alınamaz. Onay için SİL yazın.');
  if(answer?.trim().toLocaleUpperCase('tr-TR')!=='SİL')return;
  busy=true;draw();status.textContent='Siliniyor…';
  try{const x=await db.rpc('club_purge_selected',{p_items:items.map(({kind,id})=>({kind,id}))});if(x.error)throw x.error;const failed=x.data.failed||[];selected=new Set(failed.map(key));await load();status.textContent=x.data.deleted+' kayıt silindi. '+(failed.length?failed.length+' kayıt silinemedi. '+failed.slice(0,3).map(v=>v.reason).join(' · '):'');}
  catch(e){status.textContent=e.message||'Silinemedi. Bağlı kayıtları kontrol edin.';}
  finally{busy=false;draw();}
 }
 async function load(){const x=await db.rpc('club_purge_bin',{p_action:'list'});if(x.error)throw x.error;rows=x.data||[];const prev=filter.value;filter.replaceChildren(new Option('TÜM KAYITLAR',''));for(const k of Object.keys(labels))filter.add(new Option(labels[k],k));filter.value=prev;draw();}
 filter.onchange=draw;search.oninput=draw;d.onclose=()=>d.remove();document.body.append(d);d.showModal();status.textContent='Yükleniyor…';load().then(()=>status.textContent='').catch(e=>status.textContent=e.message||'Yüklenemedi.');
}
