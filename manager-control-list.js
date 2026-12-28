const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const templates=[['MAÇ ÖNCESİ',['Saha ayarlandı','Rakiple iletişim kuruldu','Kadro oluşturuldu','Oyuncuların katılımı kontrol edildi','Forma kontrolü','Kaleci kontrolü']],['MAÇ SONRASI',['Skor işlendi','Goller ve asistler girildi','Oyuncu puanları girildi','Maçın adamı seçildi','Maç sonucu görseli hazırlandı']]];
const rpc=async(db,action,data={})=>{const r=await db.rpc('club_control_list',{p_action:action,p_data:data});if(r.error)throw r.error;return r.data;};
const date=v=>v?String(v).split('-').reverse().join('.'):'';
const css=`
.mksk-control-dialog{width:min(740px,calc(100% - 20px));max-height:90dvh;box-sizing:border-box;border:1px solid #9ab9ce;border-radius:18px;padding:0;color:#163652;background:#f2f7fb;overflow:auto;overscroll-behavior:contain}
.mksk-control-dialog::backdrop{background:#14263c99}.mksk-control-dialog *{box-sizing:border-box}.mksk-control-dialog header{background:#123456;color:white;padding:16px;display:flex;justify-content:space-between;align-items:center;gap:8px}.mksk-control-dialog h2,.mksk-control-dialog h3,.mksk-control-dialog h4{margin:0;overflow-wrap:anywhere}.mksk-control-dialog .cc-body{padding:14px}.mksk-control-dialog button,.cc-banner button{border:1px solid #8eafc7;background:#174c70;color:white;border-radius:9px;padding:9px 12px;min-height:40px;font:inherit;font-weight:700;cursor:pointer;white-space:normal}.mksk-control-dialog button:disabled{opacity:.55}.mksk-control-dialog label{display:block;font-weight:650;font-size:14px}.mksk-control-dialog input:not([type=checkbox]),.mksk-control-dialog textarea,.mksk-control-dialog select{display:block;width:100%;min-width:0;padding:10px;margin:5px 0 12px;border:1px solid #a0b8ca;border-radius:8px;font:inherit;background:white;color:#163652}.mksk-control-dialog .cc-section{margin:14px 0;border:1px solid #c1d3df;background:white;border-radius:12px;padding:12px}.mksk-control-dialog .cc-section h3{background:#08766f;color:white;padding:8px 10px;border-radius:7px;font-size:15px;margin-bottom:8px}.mksk-control-dialog .cc-row{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 0;border-bottom:1px solid #dce6ed;overflow-wrap:anywhere}.mksk-control-dialog .cc-row:last-child{border:0}.mksk-control-dialog .cc-row button{font-size:12px;padding:6px 9px;min-height:34px}.mksk-control-dialog .cc-person{display:flex;align-items:center;gap:8px;padding:5px 0}.mksk-control-dialog .cc-person input{width:18px;height:18px}.mksk-control-dialog .cc-badge{display:inline-block;border-radius:20px;padding:4px 9px;background:#fff0cf;color:#704900;font-size:12px;font-weight:700}.mksk-control-dialog .cc-done{background:#d6f1e4;color:#185d3d}.mksk-control-dialog .cc-status{overflow-wrap:anywhere;font-size:13px}.cc-banner{background:#e0f4f4;border:1px solid #80bfc2;border-left:5px solid #08766f;border-radius:12px;padding:12px;margin:10px 0;color:#153d52}.cc-banner p{margin:4px 0}.cc-banner button{margin-top:6px;font-size:13px}
.cc-banner{border:1px solid #79bfc3!important;border-left:5px solid #087f83!important;background:#edf8fa!important;padding:12px!important;margin:10px 0 16px!important;border-radius:14px!important}
.cc-banner-heading{display:flex;align-items:center;justify-content:space-between;color:#123456;font-weight:850;gap:8px}
.cc-banner-heading b{background:#123456;color:white;border-radius:20px;padding:3px 9px}
.cc-pin{margin:9px 0;background:#fff;border:1px solid #7ebec4;border-radius:12px;padding:12px;color:#153753;overflow-wrap:anywhere}
.cc-pin-tag{display:inline-block;border-radius:20px;background:#087f83;color:white;font-size:11px;font-weight:800;padding:4px 9px}
.cc-pin h3{font-size:17px!important;line-height:1.35;margin:6px 0!important;color:#123456!important}
.cc-pin p{font-size:13px;line-height:1.45;margin:4px 0!important}
.cc-pin-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}
.cc-banner button,.mksk-control-dialog .cc-send{background:#087f83!important;color:#fff!important;border:1px solid #087f83!important;border-radius:9px;padding:9px 12px;min-height:40px;font:inherit;font-weight:750;cursor:pointer}
.cc-banner .cc-pin-actions button[data-pin=read]{background:#fff!important;color:#174c70!important;border-color:#8eafc7!important}
.cc-banner .cc-pin-status:empty{display:none}
.mksk-control-dialog .cc-compose{max-width:560px;margin:10px auto}
.mksk-control-dialog .cc-compose details{margin:10px 0}
.mksk-control-dialog .cc-compose summary{cursor:pointer;color:#174c70;font-weight:700}
.mksk-control-dialog .cc-compose .cc-send{display:block;width:100%;margin-top:14px}
.mksk-control-dialog .cc-extra-person{display:flex;align-items:center;gap:8px}
.mksk-control-dialog .cc-extra-person label{flex:1;min-width:0}
.mksk-control-dialog .cc-tabs button.cc-permission-link{background:#fff!important;color:#174c70!important}

.cc-checks{margin:10px 0;padding:9px;border:1px solid #bdd8df;border-radius:9px;background:#edf8fa;color:#173d56}
.cc-checks p{font-size:12px;font-weight:750;margin:0 0 5px;color:#08766f}
.cc-checks label,.cc-check-group label{display:flex;align-items:flex-start;gap:8px;padding:5px 0;font-size:14px;font-weight:600;overflow-wrap:anywhere}
.cc-checks input,.cc-check-group input{width:18px;height:18px;flex:0 0 18px;accent-color:#08766f;margin:1px 0 0}
.cc-check-group{border:1px solid #b5cbd8;border-radius:9px;margin:8px 0;padding:8px 10px}
.cc-check-group legend{font-size:12px;font-weight:800;color:#174c70}
`;
function styles(){if(document.getElementById('cc-styles'))return;const s=document.createElement('style');s.id='cc-styles';s.textContent=css;document.head.append(s);}
const checksHtml=(task,editable=false)=>{
 const items=Array.isArray(task.check_items)?task.check_items:[];
 return items.length?'<div class="cc-checks"><p>'+items.filter(i=>i.done).length+' / '+items.length+' madde tamamlandı</p>'+items.map((item,i)=>'<label><input type="checkbox" data-check="'+i+'" '+(item.done?'checked ':'')+(editable?'':'disabled ')+'> <span>'+esc(item.label)+'</span></label>').join('')+'</div>':'';
};
// Tasks remain available in the control list and the notification inbox.
export async function syncControlBanner(db,allowed){
 document.getElementById('cc-banner')?.remove();
}
export function openControlList(db,initialTab=null){
 styles();if(!db)throw Error('Bağlantı henüz hazır değil.');
 let d=document.getElementById('cc-dialog');
 if(d?.open){d._selectTab?.(initialTab||'mine');return;}
 if(d)d.remove();
 d=document.createElement('dialog');d.id='cc-dialog';d.className='mksk-control-dialog';d.innerHTML='<header><h2>📋 Yönetici Kontrol Listesi</h2><button type="button" data-close>Kapat ×</button></header><div class="cc-body"><p class="cc-status" role="status">Yükleniyor…</p><div data-content></div></div>';document.body.append(d);
 d.dataset.requestedTab=initialTab||'mine';
 d.querySelector('[data-close]').onclick=()=>d.close();d.addEventListener('close',()=>d.remove(),{once:true});d.showModal();
 const status=d.querySelector('.cc-status'),content=d.querySelector('[data-content]');let data=null,legacy=[],tab='mine',busy=false,interval,lastSignature='';
 async function refresh(initial=false){try{const next=await rpc(db,'list');
 const older=await db.rpc('club_staff',{p_action:'list'}).then(r=>r.error?[]:(r.data?.tasks||[])).catch(()=>[]);
 if(!d.isConnected)return;legacy=older.filter(t=>t.area!=='control_list'&&t.assignee===next.user_id&&t.status!=='cancelled');
 const signature=JSON.stringify([next,legacy]);const changed=signature!==lastSignature;data=next;lastSignature=signature;if(initial){content.querySelector('[data-retry]')?.remove();tab=d.dataset.requestedTab==='assign'&&data.can_manage?'assign':d.dataset.requestedTab==='track'&&(data.can_view_all||data.can_manage)?'track':'mine';setup();}if(initial||changed)draw();status.textContent='';}catch(e){if(!d.isConnected)return;status.textContent='Görevler yüklenemedi. '+(e.message||'Bağlantıyı kontrol et.');if(initial&&!content.querySelector('[data-retry]')){const retry=document.createElement('button');retry.type='button';retry.dataset.retry='';retry.textContent='Yeniden dene';retry.onclick=()=>{retry.remove();status.textContent='Yükleniyor…';void refresh(true);};content.append(retry);}}}
 function setup(){
 content.innerHTML='<div class="cc-tabs"><button type="button" data-tab="mine">Görevlerim</button>'+(data.can_view_all||data.can_manage?'<button type="button" data-tab="track">Görev takibi</button>':'')+(data.can_manage?'<button type="button" data-tab="assign">＋ Görev ver</button>':'')+'</div><div data-panel="assign" hidden></div><div data-panel="list"><label>Durum<select data-filter><option value="all">Tümü</option><option value="open">Bekleyenler</option><option value="done">Tamamlananlar</option></select></label><div data-tasks></div></div>';
 if(data.owner){const button=document.createElement('button');button.type='button';button.className='cc-permission-link';button.textContent='Yetkilendirme';button.onclick=()=>{openControlPermissions(db);};content.querySelector('.cc-tabs').append(button);}
 if(data.can_manage){
 const panel=content.querySelector('[data-panel=assign]');
 panel.innerHTML='<section class="cc-section cc-compose"><h3>Görev ver</h3><form data-form><details open><summary>Kontrol maddeleri ekle</summary><p>İstediğin maddeleri seçebilirsin.</p>'+templates.map(([group,items])=>'<fieldset class="cc-check-group"><legend>'+esc(group)+'</legend>'+items.map(item=>'<label><input type="checkbox" data-template-item value="'+esc(item)+'"> '+esc(item)+'</label>').join('')+'</fieldset>').join('')+'<label>Kendi maddelerin (her satıra bir madde)<textarea name="custom_items" maxlength="6000" rows="3" placeholder="Örn. Saha ücretini kontrol et"></textarea></label></details><label>Görev başlığı<input name="title" maxlength="200" required placeholder="Görevini yaz"></label><label>Sorumlu yönetici<select name="assignee" required><option value="">Yönetici seç</option>'+data.admins.map(a=>'<option value="'+esc(a.id)+'">'+esc(a.name)+'</option>').join('')+'</select></label><div data-extra-people></div><button type="button" data-add-person>＋ Başka yönetici</button><label>Son tarih (isteğe bağlı)<input name="due_on" type="date"></label><details><summary>Açıklama ekle</summary><label>Açıklama<textarea name="description" maxlength="4000" rows="3"></textarea></label></details><button class="cc-send" type="submit">GÖREVİ GÖNDER</button></form></section>';

 panel.querySelector('[data-add-person]').onclick=()=>{const row=document.createElement('div');row.className='cc-extra-person';row.innerHTML='<label>Ek sorumlu<select name="assignee" required><option value="">Yönetici seç</option>'+data.admins.map(a=>'<option value="'+esc(a.id)+'">'+esc(a.name)+'</option>').join('')+'</select></label><button type="button">Kaldır</button>';panel.querySelector('[data-extra-people]').append(row);row.querySelector('button').onclick=()=>row.remove();};
 const form=panel.querySelector('form');form.onsubmit=async e=>{e.preventDefault();if(busy)return;const f=new FormData(form),assignees=[...new Set(f.getAll('assignee').filter(Boolean))];if(!assignees.length){status.textContent='En az bir yönetici seç.';return;}busy=true;const b=form.querySelector('[type=submit]');b.disabled=true;const items=[...new Set([...panel.querySelectorAll('[data-template-item]:checked')].map(x=>x.value).concat(String(f.get('custom_items')||'').split(/\r?\n/).map(x=>x.trim()).filter(Boolean)))];
 if(items.length>30||items.some(x=>x.length>200)){status.textContent='En fazla 30 madde, her biri en fazla 200 karakter olabilir.';b.disabled=false;busy=false;return;}
 try{await rpc(db,'create',{title:f.get('title'),description:f.get('description'),due_on:f.get('due_on'),assignees,items});form.reset();panel.querySelector('[data-extra-people]').replaceChildren();await refresh();tab='track';draw();status.textContent='Görevler ayrı ayrı gönderildi.';void syncControlBanner(db,true);}catch(e){status.textContent=e.message;}finally{busy=false;b.disabled=false;}};
 panel.querySelectorAll('[data-template]').forEach(b=>b.onclick=()=>{form.elements.title.value=b.dataset.template;form.scrollIntoView({block:'start'});form.elements.title.focus({preventScroll:true});});
 }
 content.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;draw();});
 content.querySelector('[data-filter]').onchange=draw;
 }
 d._selectTab=key=>{
  d.dataset.requestedTab=key;
  if(!data)return;
  tab=key==='assign'&&data.can_manage?'assign':key==='track'&&(data.can_view_all||data.can_manage)?'track':'mine';draw();
 };
 function draw(){
 content.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tab===tab)));
 content.querySelector('[data-panel=assign]').hidden=tab!=='assign';content.querySelector('[data-panel=list]').hidden=tab==='assign';if(tab==='assign')return;
 const root=content.querySelector('[data-tasks]'),filter=content.querySelector('[data-filter]').value,done=t=>['submitted','approved'].includes(t.status);
 const tasks=data.tasks.filter(t=>t.status!=='cancelled'&&(tab==='mine'?t.assignee===data.user_id:true));
 const rows=tasks.filter(t=>filter==='all'||(filter==='done'?done(t):!done(t)));
 root.innerHTML='<p>'+tasks.filter(done).length+' / '+tasks.length+' tamamlandı</p>'+(rows.map(t=>{
 const read=t.control_read_at||done(t),readText=read?'OKUNDU'+(t.control_read_at?' · '+new Date(t.control_read_at).toLocaleString('tr-TR',{timeZone:'Europe/Istanbul'}):''):'HENÜZ OKUNMADI';
 return '<article class="cc-section cc-task-card"><span class="cc-badge '+(done(t)?'cc-done':'')+'">'+(done(t)?'TAMAMLANDI':'BEKLİYOR')+'</span><h4>'+esc(t.title)+'</h4><p>👤 '+esc(t.assignee_name)+(t.due_on?' · Son tarih '+date(t.due_on):'')+'</p><p class="cc-read '+(read?'is-read':'')+'">'+readText+'</p>'+(t.description?'<p>'+esc(t.description)+'</p>':'')+checksHtml(t,t.assignee===data.user_id&&!done(t))+(done(t)?'<p>'+esc(t.completion_note)+'</p>':'')+
 (t.assignee===data.user_id&&!done(t)?(!read?'<button type="button" data-act="read">OKUDUM</button>':'')+'<label>Sonuç notu (isteğe bağlı)<input data-note maxlength="4000"></label><button type="button" data-act="complete">TAMAMLADIM</button>':'')+
 (data.can_manage&&(data.owner||t.created_by===data.user_id)&&!done(t)?'<details class="cc-edit-checks"><summary>Kontrol maddelerini düzenle</summary><label>Her satıra bir madde<textarea data-edit-items rows="4" maxlength="6000">'+esc((t.check_items||[]).map(x=>x.label).join('\n'))+'</textarea></label><button type="button" data-save-items>MADDELERİ KAYDET</button></details>':'')+
 ((data.owner||data.can_manage&&t.created_by===data.user_id)&&!done(t)?'<button type="button" data-act="cancel">İptal et</button>':'')+'</article>';
 }).join('')||(tab==='mine'&&legacy.length?'<p>Kontrol listesinde görev yok. Diğer görevlerin aşağıda.</p>':'<p>Bu görünümde görev yok.</p>'));
 if(tab==='mine'&&legacy.length){
  const section=document.createElement('section');section.className='cc-section';
  section.innerHTML='<h3>Diğer görevlerim</h3>'+legacy.map((t,i)=>'<article class="cc-section"><h4>'+esc(t.title)+'</h4><p>'+esc(t.description||'')+'</p><p>'+esc(({pending:'Bekliyor',working:'Çalışılıyor',submitted:'Onay bekliyor',approved:'Onaylandı',returned:'Düzeltme istendi'})[t.status]||t.status)+'</p><button type="button" data-legacy="'+i+'">Görevi aç</button></article>').join('');
  root.append(section);
  section.querySelectorAll('[data-legacy]').forEach(b=>b.onclick=()=>{const task=legacy[Number(b.dataset.legacy)];d.close();window.dispatchEvent(new CustomEvent('mksk-open-legacy-task',{detail:task.id}));});
 }
 root.querySelectorAll('[data-save-items]').forEach(button=>button.onclick=async()=>{
 if(busy)return;const card=button.closest('article'),idx=[...root.querySelectorAll('article')].indexOf(card),t=rows[idx],items=[...new Set(card.querySelector('[data-edit-items]').value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean))];
 if(items.length>30||items.some(x=>x.length>200)){status.textContent='En fazla 30 madde, her biri 200 karakter olabilir.';return;}
 busy=true;button.disabled=true;
 try{await rpc(db,'edit_items',{id:t.id,version:t.version,items});await refresh();status.textContent='Kontrol maddeleri kaydedildi.';void syncControlBanner(db,true);}
 catch(e){status.textContent=e.message||'Maddeler kaydedilemedi.';button.disabled=false;}finally{busy=false;}
 });
 root.querySelectorAll('[data-check]').forEach(input=>input.onchange=async()=>{
 if(busy){input.checked=!input.checked;return;}const card=input.closest('article'),idx=[...root.querySelectorAll('article')].indexOf(card),t=rows[idx];busy=true;input.disabled=true;
 try{await rpc(db,'check',{id:t.id,version:t.version,index:Number(input.dataset.check),done:input.checked});await refresh();void syncControlBanner(db,true);}
 catch(e){input.checked=!input.checked;input.disabled=false;status.textContent=e.message||'Madde kaydedilemedi.';}finally{busy=false;}
 });
 root.querySelectorAll('[data-act]').forEach(b=>b.onclick=async()=>{if(busy)return;const card=b.closest('article'),idx=[...root.querySelectorAll('article')].indexOf(card),t=rows[idx],action=b.dataset.act;if(action==='cancel'&&!confirm('Görev iptal edilsin mi?'))return;busy=true;b.disabled=true;try{await rpc(db,action,{id:t.id,version:t.version,note:card.querySelector('[data-note]')?.value||''});await refresh();status.textContent=action==='complete'?'Görev tamamlandı, bildirimi gönderildi.':action==='read'?'Okundu bilgisi kaydedildi.':'Görev iptal edildi.';void syncControlBanner(db,true);}catch(e){status.textContent=e.message;b.disabled=false;}finally{busy=false;}});
 }
 const extra=document.createElement('style');extra.textContent='.mksk-control-dialog .cc-tabs{display:flex;gap:8px;flex-wrap:wrap;margin:6px 0 14px}.mksk-control-dialog .cc-tabs button[aria-pressed=true]{background:#08766f}.mksk-control-dialog .cc-task-card h4{margin:8px 0;color:#173957;font-size:18px}.mksk-control-dialog .cc-read{font-weight:700;font-size:12px;color:#805600}.mksk-control-dialog .cc-read.is-read{color:#08704d}.mksk-control-dialog [hidden]{display:none!important}';d.append(extra);
 d.addEventListener('close',()=>clearInterval(interval),{once:true});void refresh(true);interval=setInterval(()=>{if(document.visibilityState==='visible'&&!busy&&!d.contains(document.activeElement)&&tab!=='assign')void refresh();},30000);
}

export function openControlPermissions(db){
 styles();let dialog=document.getElementById('cc-permissions');if(dialog){if(!dialog.open)dialog.showModal();return;}
 dialog=document.createElement('dialog');dialog.id='cc-permissions';dialog.className='mksk-control-dialog';
 dialog.innerHTML='<header><h2>Yetkilendirme</h2><button type="button" data-close aria-label="Görevler ekranına geri dön">← Geri</button></header><div class="cc-body"><p class="cc-status" role="status">Yükleniyor…</p><div data-perm-body></div></div>';
 document.body.append(dialog);dialog.querySelector('[data-close]').onclick=()=>dialog.close();dialog.addEventListener('close',()=>dialog.remove(),{once:true});dialog.showModal();
 const status=dialog.querySelector('.cc-status'),body=dialog.querySelector('[data-perm-body]');let people=[];
 const call=async(action,params={})=>{const r=await db.rpc('club_control_permissions_manage',{p_action:action,...params});if(r.error)throw r.error;return r.data;};
 async function load(){try{people=await call('list');if(!dialog.isConnected)return;
 body.innerHTML='<section class="cc-section cc-compose"><label>Yönetici seç<select data-person><option value="">Kişi seç</option>'+people.map(p=>'<option value="'+esc(p.id)+'">'+esc(p.name)+'</option>').join('')+'</select></label><form data-perm-form hidden><label class="cc-person"><input type="checkbox" name="view"> Tüm görevleri ve okunma durumlarını gör</label><label class="cc-person"><input type="checkbox" name="assign"> Görev ver</label><button type="submit" class="cc-send">YETKİLERİ KAYDET</button></form></section>';
 status.textContent=people.length?'':'Düzenlenebilir yönetici bulunamadı.';
 const select=body.querySelector('[data-person]'),form=body.querySelector('form');
 select.onchange=()=>{const p=people.find(x=>x.id===select.value);form.hidden=!p;if(!p)return;form.elements.view.checked=p.view_all;form.elements.assign.checked=p.can_assign;status.textContent='';};
 form.onsubmit=async e=>{e.preventDefault();const p=people.find(x=>x.id===select.value);if(!p)return;const b=form.querySelector('button');b.disabled=true;
 try{await call('save',{p_user:p.id,p_view:form.elements.view.checked,p_assign:form.elements.assign.checked,p_version:p.version});p.view_all=form.elements.view.checked;p.can_assign=form.elements.assign.checked;p.version++;status.textContent='Yetkiler kaydedildi.';}
 catch(err){status.textContent=err.message||'Yetkiler kaydedilemedi.';}finally{b.disabled=false;}
 };
 }catch(e){status.textContent=e.message||'Yetkiler yüklenemedi.';}}
 void load();
}

export async function openOverdueTask(db,id,openStaff){
 styles();if(!/^[0-9a-f-]{36}$/i.test(String(id||'')))return;
 const d=document.createElement('dialog');d.className='mksk-control-dialog';
 d.innerHTML='<header><h2>Geciken görev</h2><button type="button" data-close>Kapat ×</button></header><div class="cc-body"><p role="status">Yükleniyor…</p><div data-detail></div></div>';
 document.body.append(d);d.querySelector('[data-close]').onclick=()=>d.close();d.onclose=()=>d.remove();d.showModal();
 const status=d.querySelector('[role=status]'),body=d.querySelector('[data-detail]');
 try{
  const r=await db.rpc('club_overdue_task_detail',{p_id:id});if(r.error)throw r.error;
  if(!d.isConnected)return;const t=r.data;if(!t){status.textContent='Görev artık bulunamıyor.';return;}
  const labels={pending:'Bekliyor',working:'Devam ediyor',returned:'Düzeltme bekliyor',submitted:'Tamamlandı, onay bekliyor',approved:'Onaylandı',cancelled:'İptal edildi'};
  const late=t.due_on&&t.due_on<new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Istanbul'})&&['pending','working','returned'].includes(t.status);
  status.textContent=late?'Son tarih geçti.':'Görevin güncel durumu';
  body.innerHTML='<section class="cc-section"><h3>'+esc(t.title)+'</h3><p><strong>Sorumlu:</strong> '+esc(t.assignee_name)+'</p><p><strong>Son tarih:</strong> '+esc(date(t.due_on)||'—')+'</p><p><strong>Durum:</strong> '+esc(labels[t.status]||t.status)+'</p>'+(t.description?'<p>'+esc(t.description)+'</p>':'')+checksHtml(t)+'</section><button type="button" data-open>Görevleri aç</button>';
  body.querySelector('[data-open]').onclick=()=>{d.close();if(t.area==='control_list')openControlList(db,'track');else openStaff?.();};
 }catch(e){status.textContent=e.message||'Görev yüklenemedi.';}
}
