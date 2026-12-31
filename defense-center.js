const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=v=>v?new Intl.DateTimeFormat('tr-TR',{dateStyle:'short',timeStyle:'short',timeZone:'Europe/Istanbul'}).format(new Date(v)):'—';
const localInput=d=>new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,16);
export function initDefenseCenter(api){
 const style=document.createElement('style');style.textContent=[
 '.defense-banner{border:2px solid #168b91;background:#e3f4f2;color:#17395c;border-radius:14px;padding:14px;margin:12px 0;overflow-wrap:anywhere}',
 '.defense-banner h3{margin:0 0 8px}.defense-banner p{margin:4px 0}.defense-banner article{padding:9px 0;border-top:1px solid #b1d3d2}',
 '.defense-banner button,.defense-dialog button,.defense-request-button{border:0;border-radius:9px;background:#173c62;color:white;padding:10px 14px;font-weight:700;cursor:pointer;min-height:40px}',
 '.defense-dialog{width:min(94vw,680px);max-height:90dvh;overflow:auto;border:1px solid #a6b9cc;border-radius:18px;background:#f2f6fb;color:#17395c;padding:16px;box-sizing:border-box}',
 '.defense-dialog::backdrop{background:#14283b99}.defense-dialog header{display:flex;align-items:center;justify-content:space-between;gap:8px}.defense-dialog h2,.defense-dialog h3{margin:8px 0}',
 '.defense-dialog article{border:1px solid #b1c6d7;background:white;border-radius:12px;margin:12px 0;padding:12px;overflow-wrap:anywhere}',
 '.defense-dialog label{display:grid;gap:6px;margin:10px 0;font-weight:700}.defense-dialog textarea,.defense-dialog select,.defense-dialog input{width:100%;box-sizing:border-box;border:1px solid #9db4c8;border-radius:8px;padding:10px;background:white;color:#17395c;font:inherit}',
 '.defense-dialog p{white-space:pre-wrap;overflow-wrap:anywhere}.defense-dialog .def-danger{background:#a83131}.defense-dialog button:disabled{opacity:.5}.defense-dialog small{color:#49657a}'
 ].join('');document.head.append(style);
 let current=null,refreshing=false,lastMode='',dialog=null;
 const rpc=async(action,args={})=>{const r=await api.db.rpc('club_defense_requests_api',{p_action:action,...args});if(r.error)throw r.error;return r.data;};
 const canSend=()=>api.can('defense_send'),canRead=()=>api.can('defense_read');
 const state=r=>r.submitted_at?(r.reviewed_at?'İNCELENDİ':'SAVUNMA GELDİ'):(r.cancelled?'CEZA İPTAL':'SAVUNMA BEKLENİYOR');
 function ensureBanner(id,anchor){let host=document.getElementById(id);if(!host&&anchor){host=document.createElement('section');host.id=id;host.className='defense-banner';anchor.after(host);}return host;}
 function banner(host,html,action,label){if(!host)return;if(!html){host.hidden=true;return;}host.hidden=false;const markup=html+'<button type="button" class="def-open">'+label+'</button>';if(host._markup===markup)return;host._markup=markup;host.innerHTML=markup;host.querySelector('button').onclick=action;}
 async function refresh(){
  if(refreshing||document.visibilityState==='hidden')return;
  const mode=api.mode();if(mode!=='admin'){['admin-defense-banner','admin-task-banner'].forEach(id=>{const n=document.getElementById(id);if(n)n.hidden=true;});}if(mode!=='player'){const n=document.getElementById('player-defense-banner');if(n)n.hidden=true;}if(mode==='none')return;if(mode==='admin'&&!canRead()){const n=document.getElementById('admin-defense-banner');if(n)n.hidden=true;}
  refreshing=true;
  try{
   if(mode==='admin'){
    if(canRead()){const rows=await rpc('list');const pending=rows.filter(r=>r.submitted_at&&!r.reviewed_at);
     const host=ensureBanner('admin-defense-banner',document.querySelector('#admin-view .admin-heading'));
     banner(host,pending.length?'<h3>✉ GELEN SAVUNMALAR · '+pending.length+'</h3>'+pending.map(r=>'<article><strong>'+esc(r.name)+'</strong><p>'+esc(r.reason)+'</p></article>').join(''):'',()=>open('admin'),'GELEN SAVUNMALARI AÇ');
    }
    const task=await api.db.rpc('club_staff',{p_action:'list'});if(!task.error){const data=task.data,own=(data.tasks||[]).filter(t=>t.assignee===data.user_id&&['pending','working','returned','submitted'].includes(t.status));const host=ensureBanner('admin-task-banner',document.querySelector('#admin-view .admin-heading'));
     banner(host,own.length?'<h3>📌 BEKLEYEN GÖREVLERİM · '+own.length+'</h3>'+own.map(t=>'<article><strong>'+esc(t.title)+'</strong><p>'+esc(t.description)+'</p><small>'+(t.status==='submitted'?'ONAY BEKLİYOR':t.status==='working'?'ÇALIŞILIYOR':'BEKLİYOR')+'</small></article>').join(''):'',api.openTasks,'GÖREVLERİMİ AÇ');
    }
   }else if(mode==='player'){
    const rows=await rpc('list');const pending=rows.filter(r=>!r.submitted_at&&!r.cancelled);
    const host=ensureBanner('player-defense-banner',document.querySelector('#player-view .welcome'));
    banner(host,pending.length?'<h3>⚠ SAVUNMA İSTENDİ · '+pending.length+'</h3>'+pending.map(r=>'<article><strong>'+esc(r.reason)+'</strong><p>Son tarih: '+esc(fmt(r.due_at))+'</p></article>').join(''):'',()=>open('player'),'SAVUNMAMI YAZ');
   }
  }catch{}finally{refreshing=false;}
 }
 function createDialog(title){if(dialog?.open)dialog.close();const d=document.createElement('dialog');dialog=d;d.className='defense-dialog';d.innerHTML='<header><h2>'+esc(title)+'</h2><button type="button" class="def-close">KAPAT ×</button></header><div class="def-content"></div><p class="def-feedback" role="status"></p>';document.body.append(d);d.querySelector('.def-close').onclick=()=>d.close();d.onclose=()=>{d.remove();if(dialog===d)dialog=null;};d.showModal();return d;}
 function feedback(d,msg){d.querySelector('.def-feedback').textContent=msg;}
 async function open(mode=api.mode()){
  if(mode==='admin'&&!canRead()&&!canSend()||mode==='player'&&api.mode()!=='player')return;
  const d=createDialog(mode==='admin'?'GELEN SAVUNMALAR':'SAVUNMALARIM');const content=d.querySelector('.def-content');content.textContent='Yükleniyor…';
  async function draw(){
   try{const rows=await rpc('list');if(!d.open)return;content.innerHTML='';
    if(mode==='admin'&&canSend()){const b=document.createElement('button');b.type='button';b.textContent='+ SAVUNMA İSTE';b.onclick=()=>void requestForm();content.append(b);}
    if(!rows.length){const p=document.createElement('p');p.textContent='Savunma kaydı yok.';content.append(p);}
    for(const r of rows){const card=document.createElement('article');card.innerHTML='<small>'+esc(state(r))+' · '+esc(fmt(r.requested_at))+'</small><h3>'+esc(mode==='admin'?r.name:'Ceza kaydım')+'</h3><p><strong>CEZA</strong> · '+esc(r.total_matches)+' maç\n'+esc(r.reason)+'</p><p><strong>TALEP</strong>\n'+esc(r.request_text)+'</p><small>Son tarih: '+esc(fmt(r.due_at))+'</small>';
     if(r.submitted_at){card.innerHTML+='<p><strong>SAVUNMA · '+esc(fmt(r.submitted_at))+'</strong>\n'+esc(r.defense_text??'Okuma yetkin yok.')+'</p>';}
     if(mode==='player'&&!r.submitted_at&&!r.cancelled){const form=document.createElement('form');form.innerHTML='<label>SAVUNMANI YAZ<textarea required maxlength="8000" rows="5"></textarea></label><button type="submit">SAVUNMAYI GÖNDER</button>';form.onsubmit=async e=>{e.preventDefault();const b=form.querySelector('button'),body=form.querySelector('textarea').value.trim();if(!body)return;b.disabled=true;try{await rpc('submit',{p_id:r.id,p_body:body});feedback(d,'Savunman gönderildi.');await draw();void refresh();}catch(err){feedback(d,err.message);b.disabled=false;}};card.append(form);}
     if(mode==='admin'&&canRead()&&r.submitted_at&&!r.reviewed_at){const b=document.createElement('button');b.type='button';b.textContent='İNCELEDİM';b.onclick=async()=>{b.disabled=true;try{await rpc('review',{p_id:r.id});await draw();void refresh();}catch(e){feedback(d,e.message);b.disabled=false;}};card.append(b);}
     if(mode==='admin'&&api.owner()){const b=document.createElement('button');b.type='button';b.className='def-danger';b.textContent='KALICI SİL';b.onclick=async()=>{if(!confirm('Bu savunma ve talep kalıcı silinecek. Emin misin?'))return;try{await rpc('delete',{p_id:r.id});await draw();void refresh();}catch(e){feedback(d,e.message);}};card.append(b);}
     content.append(card);
    }
   }catch(e){content.textContent='Yüklenemedi: '+e.message;}
  }
  await draw();
 }
 async function requestForm(penaltyId=null){
  if(!canSend())return;const d=createDialog('SAVUNMA İSTE');const content=d.querySelector('.def-content');content.textContent='Yükleniyor…';
  if(!penaltyId){
   try{
    const players=await rpc('players');if(!d.open)return;
    content.innerHTML='<form><label>OYUNCU ARA<input class="def-search" type="search" placeholder="İsim veya forma numarası"></label><label>OYUNCU SEÇ<select required size="6" class="def-player"><option value="">OYUNCU SEÇ</option></select></label><label>TALEP MESAJI<textarea required maxlength="4000" rows="4">Lütfen konu hakkındaki savunmanı yazıp gönder.</textarea></label><label>SON TARİH<input type="datetime-local" required></label><button type="submit">OYUNCUYA GÖNDER</button></form>';
    const form=content.querySelector('form'),sel=form.querySelector('.def-player'),search=form.querySelector('.def-search');
    function draw(){const q=search.value.trim().toLocaleLowerCase('tr-TR'),prev=sel.value;sel.replaceChildren(new Option('OYUNCU SEÇ',''));players.filter(p=>(p.name+' '+(p.number??'')).toLocaleLowerCase('tr-TR').includes(q)).forEach(p=>sel.add(new Option((p.number==null?'':'#'+p.number+' · ')+p.name,p.id)));if([...sel.options].some(o=>o.value===prev))sel.value=prev;}
    draw();search.oninput=draw;form.querySelector('input[type=datetime-local]').value=localInput(new Date(Date.now()+86400000));
    form.onsubmit=async e=>{e.preventDefault();const b=form.querySelector('button'),id=sel.value,body=form.querySelector('textarea').value.trim(),due=new Date(form.querySelector('input[type=datetime-local]').value);if(!id||!body||!Number.isFinite(due.getTime()))return;b.disabled=true;try{await rpc('request_player',{p_id:id,p_body:body,p_due:due.toISOString()});content.replaceChildren();feedback(d,'Savunma talebi oyuncunun ekranına gönderildi.');void refresh();}catch(err){feedback(d,err.message);b.disabled=false;}};
   }catch(e){content.textContent=e.message;}return;
  }
  try{const rows=await rpc('eligible');if(!d.open)return;content.innerHTML='<form><label>CEZA KAYDI<select required><option value="">OYUNCU / CEZA SEÇ</option>'+rows.map(r=>'<option value="'+esc(r.id)+'">'+esc(r.name)+' · '+esc(r.given_on)+' · '+esc(r.total_matches)+' maç · '+esc(r.reason)+'</option>').join('')+'</select></label><label>TALEP MESAJI<textarea required maxlength="4000" rows="4">Lütfen bu ceza hakkında savunmanı yazıp gönder.</textarea></label><label>SON TARİH<input type="datetime-local" required></label><button type="submit">OYUNCUYA GÖNDER</button></form>';
   const form=content.querySelector('form');if(penaltyId)form.querySelector('select').value=penaltyId;
   form.querySelector('input').value=localInput(new Date(Date.now()+86400000));
   form.onsubmit=async e=>{e.preventDefault();const b=form.querySelector('button'),sel=form.querySelector('select').value,body=form.querySelector('textarea').value.trim(),due=new Date(form.querySelector('input').value);if(!sel||!body||!Number.isFinite(due.getTime()))return;b.disabled=true;try{await rpc('request',{p_penalty:sel,p_body:body,p_due:due.toISOString()});feedback(d,'Savunma talebi oyuncunun ekranına gönderildi.');content.replaceChildren();void refresh();}catch(err){feedback(d,err.message);b.disabled=false;}};
  }catch(e){content.textContent=e.message;}
 }
 function mount(){if(api.mode()!=='admin'||!canSend())return;document.querySelectorAll('#admin-penalties .penalty-item[data-penalty]').forEach(card=>{if(card.querySelector('.defense-request-button'))return;const b=document.createElement('button');b.type='button';b.className='defense-request-button';b.textContent='SAVUNMA İSTE';b.onclick=()=>void requestForm(card.dataset.penalty);card.append(b);});}
 let scheduled=false;new MutationObserver(records=>{if(scheduled||!records.some(r=>[...r.addedNodes].some(n=>n.nodeType===1&&(n.matches('.penalty-item[data-penalty]')||n.querySelector('.penalty-item[data-penalty]')))))return;scheduled=true;requestAnimationFrame(()=>{scheduled=false;mount();});}).observe(document.body,{childList:true,subtree:true});
 setInterval(()=>void refresh(),60000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)void refresh();});
 return {open,requestForm,refresh,mount};
}
