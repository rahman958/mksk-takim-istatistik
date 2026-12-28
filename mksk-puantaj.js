const STATES={
 played:['✅','Oynadı','#087c65'],absent:['✕','Oynamadı','#b33b46'],no_show:['!','Gelmedi','#a22d39'],
 leave:['●','İzinli','#9c6a00'],injured:['✚','Sakat','#9b426b'],
 frozen:['❄','Kaydı donuk','#5266a1'],suspended:['■','Cezalı','#9a3c31'],
 unknown:['○','Bilgi eksik','#627589'],outside:['—','Takım dönemi dışında','#82909d']
};
const KEYS=['played','absent','no_show','leave','injured','frozen','suspended','unknown'];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Istanbul',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const dateText=s=>s?String(s).slice(0,10).split('-').reverse().join('.'):'—';
const monthText=s=>s?new Intl.DateTimeFormat('tr-TR',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(s+'T12:00:00Z')):'Sezon geneli';
function installStyle(){
 if(document.getElementById('mksk-puantaj-style'))return;
 const s=document.createElement('style');s.id='mksk-puantaj-style';s.textContent='.pj-dialog,.pj-edit{box-sizing:border-box;color:#183b57;background:#f1f5f9;border:1px solid #83a5b8;border-radius:17px;padding:0;box-shadow:0 16px 50px #10263d55;font:14px/1.45 system-ui,sans-serif}'+
 '.pj-dialog{width:min(850px,calc(100vw - 20px));max-width:calc(100vw - 20px);max-height:82dvh;overflow:auto;overscroll-behavior:contain}.pj-edit{width:min(420px,calc(100vw - 24px));max-height:88dvh;overflow:auto;padding:16px}.pj-dialog::backdrop,.pj-edit::backdrop{background:#14283cb0}'+
 '.pj-dialog *,.pj-edit *{box-sizing:border-box;min-width:0;overflow-wrap:anywhere}.pj-head{background:#153957;color:white;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:14px 16px}.pj-head h2,.pj-edit h3{font-size:19px!important;margin:0!important;color:inherit!important}.pj-head small{font-size:11px;color:#c7e6eb}.pj-body{padding:14px}.pj-dialog button,.pj-edit button,.pj-dialog select,.pj-edit select,.pj-dialog input,.pj-edit input{font:inherit;max-width:100%;border-radius:9px;border:1px solid #99adbe;padding:8px 10px;color:#173b56;background:white;min-height:38px}.pj-dialog button,.pj-edit button{cursor:pointer;font-weight:700}.pj-dialog button:disabled,.pj-edit button:disabled{opacity:.6;cursor:wait}.pj-dialog .pj-primary,.pj-edit .pj-primary{background:#087b79!important;color:white!important;border-color:#087b79!important}.pj-head button{background:#285171!important;color:white!important;border-color:#81a3b6!important}.pj-controls,.pj-actions{display:flex;flex-wrap:wrap;align-items:end;gap:8px;margin:9px 0 13px}.pj-controls label,.pj-edit label,.pj-period-form label{display:grid;gap:4px;font-weight:650;font-size:12px;flex:1}.pj-note{font-size:12px;color:#415b70;margin:7px 0}.pj-tabs{display:flex;gap:7px;flex-wrap:wrap}.pj-tabs button[aria-pressed=true]{background:#176e78!important;color:white!important}.pj-card{background:white;border:1px solid #cad7e1;border-radius:12px;padding:11px;margin:10px 0}.pj-card h3,.pj-body h3{font-size:15px!important;margin:2px 0 8px!important;color:#173b56!important}.pj-scroll{overflow:auto;max-width:100%;border:1px solid #bdcddb;border-radius:10px;overscroll-behavior-x:contain}.pj-table{border-collapse:separate;border-spacing:0;width:100%;font-size:12px;background:white}.pj-table th,.pj-table td{padding:5px 6px;border-bottom:1px solid #dce5ec;text-align:center;white-space:nowrap}.pj-table th{background:#dceaf2;font-weight:750;color:#173b56}.pj-table th:first-child,.pj-table td:first-child{position:sticky;left:0;text-align:left;z-index:1;background:#f5f8fb;max-width:155px;white-space:normal;min-width:100px;font-weight:700;border-right:1px solid #c5d5e0}.pj-table th:first-child{background:#dceaf2}.pj-table button.pj-cell{padding:3px;min-width:30px;min-height:30px;border:0;background:transparent;font-size:17px;line-height:1}.pj-cell span,.pj-chip{display:inline-block;border-radius:7px;padding:4px 6px;font-weight:750}.pj-chip{font-size:11px;margin:2px}.pj-legend{display:flex;flex-wrap:wrap;gap:2px;margin:8px 0}.pj-summary{display:grid;grid-template-columns:repeat(auto-fit,minmax(105px,1fr));gap:6px}.pj-summary div{background:#e2eef3;border-radius:9px;padding:8px;text-align:center;font-size:11px}.pj-summary b{display:block;font-size:19px;color:#146771}.pj-player{display:flex;justify-content:space-between;gap:8px;align-items:center;border-top:1px solid #d8e2eb;padding:8px 0}.pj-player small{display:block;color:#40586d}.pj-edit form,.pj-period-form{display:grid;gap:10px}.pj-status{min-height:20px;font-size:13px;font-weight:650;color:#1a6570}.pj-period{display:flex;justify-content:space-between;gap:8px;align-items:center;padding:7px 0;border-top:1px solid #d8e2eb}.pj-dialog details>summary{cursor:pointer;font-weight:750;color:#184864}.pj-dialog .pj-actions button{flex:1}.pj-dialog [hidden],.pj-edit [hidden]{display:none!important}@media(max-width:480px){.pj-dialog{max-width:calc(100vw - 16px);width:calc(100vw - 16px);overflow-x:hidden}.pj-body{padding:9px;max-width:100%;overflow-wrap:anywhere}.pj-controls,.pj-actions,.pj-legend,.pj-tabs{min-width:0;max-width:100%}.pj-dialog button,.pj-dialog select{white-space:normal;overflow-wrap:anywhere}.pj-scroll{width:100%;overflow-x:auto}.pj-table{width:max-content;min-width:100%}.pj-head{padding:11px}.pj-table th,.pj-table td{padding:4px}.pj-table th:first-child,.pj-table td:first-child{min-width:86px;max-width:112px;font-size:10px}.pj-controls label{flex-basis:100%}.pj-dialog{max-height:92dvh}.pj-card{padding:8px}}';
 document.head.append(s);
}
function chip(key){const a=STATES[key]||STATES.unknown;return '<span class="pj-chip" style="background:'+a[2]+'16;color:'+a[2]+'">'+esc(a[0]+' '+a[1])+'</span>';}
function call(db,action,data={}){return db.rpc('club_puantaj',{p_action:action,p_data:data}).then(r=>{if(r.error)throw Error(r.error.message);return r.data;});}
function option(v,t,selected){return '<option value="'+esc(v)+'" '+(v===selected?'selected':'')+'>'+esc(t)+'</option>';}
function modalEdit(title,html,submit){
 const d=document.createElement('dialog');d.className='pj-edit';d.innerHTML='<h3>'+esc(title)+'</h3><form>'+html+'<div class="pj-actions"><button class="pj-primary" type="submit">Kaydet</button><button type="button" data-close>Vazgeç</button></div><div class="pj-status" role="status"></div></form>';
 document.body.append(d);d.querySelector('[data-close]').onclick=()=>d.close();d.onclose=()=>d.remove();
 d.querySelector('form').onsubmit=async e=>{e.preventDefault();const f=e.currentTarget,b=f.querySelector('[type=submit]'),msg=f.querySelector('.pj-status');b.disabled=true;try{await submit(new FormData(f));d.close();}catch(err){msg.textContent=err.message;b.disabled=false;}};
 d.showModal();return d;
}
export function openPuantaj({db,season,month=null,archive=false}){
 installStyle();
 const old=document.querySelector('.pj-dialog');if(old){old.close();old.remove();}
 const d=document.createElement('dialog');d.className='pj-dialog';document.body.append(d);
 let currentMonth=month||today().slice(0,7)+'-01',mode='month',report=null,archives=[],periods=[],roster=[],archiveMode=archive,seq=0,showFormer=false;
 const seasons=Array.isArray(season)?season:[season];const chosen=seasons[0]||'2026-2027';
 d.innerHTML='<header class="pj-head"><div><small>MECİDİYE KARAHİSAR SPOR KULÜBÜ</small><h2>MKSK PUANTAJ</h2></div><button type="button" data-close>Kapat ×</button></header><main class="pj-body"></main>';
 const body=d.querySelector('main');d.querySelector('[data-close]').onclick=()=>d.close();d.onclose=()=>d.remove();
 function message(t){const m=body.querySelector('.pj-status');if(m)m.textContent=t;}
 function monthOptions(){
  const start=Number(chosen.split('-')[0])||Number(today().slice(0,4)),end=Number(today().slice(0,4))*12+Number(today().slice(5,7))-1;
  const vals=new Set([currentMonth,...archives.map(a=>a.month)]);
  for(let n=start*12;n<=end;n++){const v=new Date(Date.UTC(Math.floor(n/12),n%12,1)).toISOString().slice(0,10);vals.add(v);}
  return Array.from(vals).filter(v=>Number(v.slice(0,4))>=start).sort().map(v=>option(v,monthText(v),currentMonth)).join('');
 }
 function draw(){
  if(!report)return;
  const matches=report.matches||[],active=new Set(roster.map(p=>p.id)),players=(report.players||[]).filter(p=>showFormer||active.has(p.id));
  const newcomers=roster.filter(p=>{
   if(!p.joined_at)return false;
   const d=String(p.joined_at).slice(0,10);
   if(mode==='month')return d.slice(0,7)===currentMonth.slice(0,7);
   const y=Number(chosen.split('-')[0]);return (Number(d.slice(0,4))===y&&Number(d.slice(5,7))>=7)||(Number(d.slice(0,4))===y+1&&Number(d.slice(5,7))<7);
  });
  const newSection=newcomers.length?'<section class="pj-card"><h3>Yeni katılan oyuncular</h3>'+newcomers.map(p=>'<div class="pj-player"><div><strong>'+esc(p.name)+'</strong><small>Giriş: '+esc(dateText(p.joined_at))+'</small></div><strong>'+(p.first_match_number?esc(p.first_match_number)+'. maçtan itibaren':'Tarihe göre')+'</strong></div>').join('')+'</section>':'';
  body.innerHTML=newSection+'<label class="pj-note"><input type="checkbox" data-former '+(showFormer?'checked':'')+'> Takımdan çıkarılanları geçmiş için göster</label><div class="pj-tabs"><button type="button" data-mode="month" aria-pressed="'+(mode==='month')+'">Aylık</button><button type="button" data-mode="season" aria-pressed="'+(mode==='season')+'">Sezon geneli</button></div>'+
   '<div class="pj-controls">'+(mode==='month'?'<label>Rapor ayı<select data-month>'+monthOptions()+'</select></label>':'')+
   (mode==='month'&&archives.some(a=>a.month===currentMonth)?'<button type="button" data-archive>'+(archiveMode?'Güncel veriye dön':'Arşiv raporunu aç')+'</button>':'')+
   (mode==='month'&&currentMonth<today().slice(0,7)+'-01'?'<button type="button" data-refresh-archive>Arşivi güncelle</button>':'')+'</div>'+
   '<div class="pj-actions"><button type="button" class="pj-primary" data-visual="month">Aylık görsel</button><button type="button" data-visual="season">Sezonluk görsel</button></div>'+
   '<div class="pj-status" role="status"></div>'+(archiveMode&&archives.some(a=>a.month===currentMonth&&a.dirty)?'<p class="pj-note">Arşivde eski veri var. Güncel veriye dön veya arşivi güncelle.</p>':'')+'<section class="pj-card"><h3>'+esc(mode==='month'?monthText(currentMonth):'Sezon geneli')+' · '+esc(chosen)+(archiveMode?' · Arşiv':'')+'</h3>'+
   '<div class="pj-summary"><div><b>'+matches.length+'</b>Maç</div><div><b>'+players.length+'</b>Oyuncu</div><div><b>'+players.reduce((n,p)=>n+(p.counts.played||0),0)+'</b>Katılım</div><div><b>'+players.reduce((n,p)=>n+(p.counts.unknown||0),0)+'</b>Eksik bilgi</div></div>'+
   '<div class="pj-legend">'+KEYS.map(chip).join('')+'</div><p class="pj-note">Oran, oynadı / (oynadı + oynamadı + gelmedi) üzerinden hesaplanır. Gelmedi yalnız elle doğrulanır. ~ işareti, bu ay için güncel profilden gelen geçici durumu gösterir. Kesin haftalar için tarih aralığı ekle. İzinli, sakat, donuk, cezalı ve eksik bilgiler ayrı tutulur.</p>'+
   (matches.length?'<div class="pj-scroll"><table class="pj-table"><thead><tr><th>Oyuncu</th>'+matches.map(m=>'<th title="'+esc(dateText(m.date)+' · '+m.opponent)+'">'+m.week+'. hf.</th>').join('')+'<th>Oran</th></tr></thead><tbody>'+
   players.map(p=>'<tr><td>'+esc(p.name)+(function(){const st=roster.find(x=>x.id===p.id)?.profile_status;return st&&/donuk|sakat/i.test(st)?'<small style="display:block;font-size:10px;color:#5266a1">'+esc(st)+'</small>':'';})()+'</td>'+matches.map(m=>{
    const c=p.cells.find(x=>x.match_id===m.id),key=c?.status||'outside',s=STATES[key]||STATES.unknown;
    return '<td><button type="button" class="pj-cell" '+(archiveMode?'disabled':'')+' data-player="'+esc(p.id)+'" data-match="'+esc(m.id)+'" title="'+esc(s[1]+' · '+(c?.source||''))+'" aria-label="'+esc(p.name+' '+m.week+'. hafta '+s[1])+'" style="color:'+s[2]+'"><span style="background:'+s[2]+'15">'+esc(s[0])+(c?.source?.includes('tarih doğrulanmadı')?'~':'')+'</span></button></td>';
   }).join('')+'<td>'+ (p.rate==null?'—':'%'+esc(p.rate))+'</td></tr>').join('')+'</tbody></table></div>':'<p>Bu dönemde kayıtlı maç bulunamadı.</p>')+
   '<p class="pj-note">Bir hafta hücresine dokunarak kaydı inceleyebilir veya düzeltebilirsin. Tabloyu yana kaydırabilirsin.</p></section>'+
   '<details class="pj-card"><summary>Oyuncu bazlı aylık / sezon özeti</summary>'+
   players.map(p=>'<div class="pj-player"><div><strong>'+esc(p.name)+'</strong><small>'+KEYS.map(k=>esc(STATES[k][1])+': '+(p.counts[k]||0)).join(' · ')+'</small></div><strong>'+(p.rate==null?'—':'%'+esc(p.rate))+'</strong></div>').join('')+'</details>'+
   '<details class="pj-card" data-period-box><summary>İzinli / Sakat / Kaydı donuk tarihleri</summary><p class="pj-note">Bu kayıtlar İzinli Oyuncular ile ortak tutulur. Ceza kayıtları disiplin bölümünden gelir.</p>'+
   '<form class="pj-period-form"><label>Oyuncu<select name="player_id" required>'+option('','Oyuncu seç','')+roster.map(p=>option(p.id,p.name,'')).join('')+'</select></label>'+
   '<label>Durum<select name="status">'+option('leave','İzinli','leave')+option('injured','Sakat','leave')+option('frozen','Kaydı donuk','leave')+'</select></label>'+
   '<label>Başlangıç<input name="starts_on" type="date" required></label><label>Bitiş<input name="ends_on" type="date" required></label><button class="pj-primary">Dönemi ekle</button></form>'+
   '<div data-period-list>'+periods.filter(p=>showFormer||active.has(p.player_id)).map(p=>'<div class="pj-period"><span>'+esc(p.name)+' · '+esc((STATES[p.status]||STATES.unknown)[1])+'<br>'+dateText(p.starts_on)+' – '+dateText(p.ends_on)+'</span><button type="button" data-edit-period="'+esc(p.id)+'">Düzenle</button><button type="button" data-del-period="'+esc(p.id)+'">Kaldır</button></div>').join('')+'</div></details>';
  body.querySelector('[data-former]').onchange=e=>{showFormer=e.target.checked;draw();};
  body.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{mode=b.dataset.mode;archiveMode=false;void load();});
  body.querySelector('[data-month]')?.addEventListener('change',e=>{currentMonth=e.target.value;archiveMode=false;void load();});
  body.querySelector('[data-archive]')?.addEventListener('click',()=>{archiveMode=!archiveMode;void load();});
  body.querySelector('[data-refresh-archive]')?.addEventListener('click',async()=>{try{await call(db,'refresh_month',{season:chosen,month:currentMonth});archiveMode=true;await load();message('Aylık arşiv güncellendi.');}catch(e){message(e.message);}});
  body.querySelectorAll('[data-match]').forEach(b=>b.onclick=()=>{
   const p=players.find(x=>x.id===b.dataset.player),m=matches.find(x=>x.id===b.dataset.match),c=p?.cells.find(x=>x.match_id===m?.id);if(!p||!m)return;
   modalEdit(p.name,'<p>'+esc(m.week+'. hafta · '+m.opponent+' · '+dateText(m.date))+'</p><p>Kaynak '+esc(c?.source||'Bilgi eksik')+'</p>'+
    '<label>Puantaj durumu<select name="status">'+option('','Otomatik kayda dön',c?.manual?'__none':'')+KEYS.map(k=>option(k,STATES[k][1],c?.status===k&&c?.manual?k:'__none')).join('')+'</select></label>'+
    '<p class="pj-note">Elle düzeltme maçın gol, asist ve puan istatistiklerini değiştirmez.</p>',
    async form=>{const st=form.get('status')||null;if(['leave','injured','frozen'].includes(st)){await call(db,'save_period',{player_id:p.id,status:st,starts_on:m.date,ends_on:m.date});window.dispatchEvent(new Event('mksk-attendance-updated'));}else{await call(db,'save',{player_id:p.id,match_id:m.id,status:st});}archiveMode=false;await load();message('Puantaj kaydedildi.');});
  });
  body.querySelectorAll('[data-visual]').forEach(b=>b.onclick=()=>void openVisual(b.dataset.visual));
  body.querySelector('.pj-period-form').onsubmit=async e=>{e.preventDefault();const f=e.currentTarget,b=f.querySelector('button');b.disabled=true;try{await call(db,'save_period',Object.fromEntries(new FormData(f)));window.dispatchEvent(new Event('mksk-attendance-updated'));await load(true);message('Dönem kaydedildi.');}catch(err){message(err.message);b.disabled=false;}};
  body.querySelectorAll('[data-edit-period]').forEach(b=>b.onclick=()=>{const row=periods.find(x=>x.id===b.dataset.editPeriod);if(!row)return;if(row.source!=='leave'){message('Eski kaydı kaldırıp yeniden ekle.');return;}modalEdit(row.name,'<label>Durum<select name="status">'+['leave','injured','frozen'].map(k=>option(k,STATES[k][1],row.status)).join('')+'</select></label><label>Başlangıç<input type="date" name="starts_on" required value="'+esc(row.starts_on)+'"></label><label>Bitiş<input type="date" name="ends_on" required value="'+esc(row.ends_on)+'"></label>',async f=>{await call(db,'save_period',{id:row.id,player_id:row.player_id,...Object.fromEntries(f)});window.dispatchEvent(new Event('mksk-attendance-updated'));await load(true);message('Ortak kayıt güncellendi.');});});
  body.querySelectorAll('[data-del-period]').forEach(b=>b.onclick=async()=>{if(!confirm('Bu tarih aralığı kaldırılsın mı?'))return;try{const row=periods.find(x=>x.id===b.dataset.delPeriod);await call(db,row?.source==='leave'?'close_shared_period':'delete_period',{id:b.dataset.delPeriod});window.dispatchEvent(new Event('mksk-attendance-updated'));await load(true);message('Dönem kaldırıldı.');}catch(e){message(e.message);}});
 }
 async function load(keepPeriod=false){
  const token=++seq;body.innerHTML='<p role="status">Puantaj yükleniyor…</p>';
  try{
   const [r,a,p,people]=await Promise.all([call(db,archiveMode?'archive':'view',{season:chosen,month:mode==='month'?currentMonth:null}),call(db,'archives',{season:chosen}),call(db,'periods'),call(db,'players',{season:chosen})]);
   if(token!==seq||!d.isConnected)return;report=r;archives=a;periods=p;roster=people;draw();if(keepPeriod)body.querySelector('[data-period-box]').open=true;
  }catch(e){if(token!==seq)return;body.innerHTML='<p role="alert">'+esc(e.message)+'</p><button type="button">Tekrar dene</button>';body.querySelector('button').onclick=()=>void load();}
 }

 async function openVisual(initial){
  const v=document.createElement('dialog');v.className='pj-edit';v.style.cssText='width:min(650px,calc(100vw - 20px));max-height:92dvh;overflow:auto;padding:12px';
  v.innerHTML='<h3>PUANTAJ GÖRSELİ</h3><div class="pj-tabs"><button type="button" data-vmode="month">Aylık</button><button type="button" data-vmode="season">Sezon geneli</button></div><label data-vmonth>Ay<select>'+monthOptions()+'</select></label><label><input type="checkbox" data-vformer> Takımdan çıkarılanları da göster</label><p role="status"></p><img alt="Puantaj görseli önizleme" style="width:100%;height:auto;display:block;border-radius:8px"><div class="pj-actions"><button type="button" data-vshare disabled>WhatsApp / Paylaş</button><button type="button" data-vdownload disabled>İndir</button><button type="button" data-vclose>Kapat</button></div>';
  document.body.append(v);const q=s=>v.querySelector(s),status=q('[role=status]'),sel=q('select'),former=q('[data-vformer]'),img=q('img'),share=q('[data-vshare]'),download=q('[data-vdownload]');
  let kind=initial,objectUrl=null,blob=null,filename='',seq=0,closed=false;
  sel.value=currentMonth;former.checked=kind==='season'||showFormer;
  async function render(){
   const token=++seq;blob=null;share.disabled=download.disabled=true;status.textContent='Görsel hazırlanıyor…';img.hidden=true;img.style.display='none';
   q('[data-vmonth]').hidden=kind==='season';v.querySelectorAll('[data-vmode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.vmode===kind)));
   try{
    const month=kind==='month'?sel.value:null;
    const [r,people]=await Promise.all([call(db,'view',{season:chosen,month}),call(db,'players',{season:chosen})]);
    const active=new Set(people.map(x=>x.id));const output=await makeImage({...r,players:(r.players||[]).filter(p=>former.checked||active.has(p.id))},month,chosen);
    if(closed||token!==seq)return;if(objectUrl)URL.revokeObjectURL(objectUrl);blob=output;objectUrl=URL.createObjectURL(blob);img.src=objectUrl;img.hidden=false;img.style.display='block';
    filename='MKSK-Puantaj-'+(month?month.slice(0,7):chosen)+'.png';share.disabled=download.disabled=false;status.textContent='Önizleme hazır. Paylaşabilir veya indirebilirsin.';
   }catch(e){if(!closed&&token===seq)status.textContent=e.message||'Görsel hazırlanamadı.';}
  }
  function save(){if(!blob||!objectUrl)return;const a=document.createElement('a');a.href=objectUrl;a.download=filename;a.click();}
  download.onclick=save;share.onclick=async()=>{if(!blob)return;const file=new File([blob],filename,{type:'image/png'});if(navigator.canShare?.({files:[file]})&&navigator.share){try{await navigator.share({files:[file],title:'MKSK Puantaj'});return;}catch(e){if(e.name==='AbortError')return;}}save();status.textContent='Görsel indirildi. WhatsApp’ta dosya olarak paylaşabilirsin.';};
  v.querySelectorAll('[data-vmode]').forEach(b=>b.onclick=()=>{kind=b.dataset.vmode;former.checked=kind==='season'||showFormer;void render();});
  sel.onchange=former.onchange=()=>void render();q('[data-vclose]').onclick=()=>v.close();v.onclose=()=>{closed=true;if(objectUrl)URL.revokeObjectURL(objectUrl);v.remove();};v.showModal();void render();
 }
 async function exportImage(share){
  if(!report)return;message('Görsel hazırlanıyor…');
  try{
   const active=new Set(roster.map(p=>p.id));const blob=await makeImage({...report,players:(report.players||[]).filter(p=>showFormer||active.has(p.id))},mode==='month'?currentMonth:null,chosen);
   const name='MKSK-Puantaj-'+(mode==='month'?currentMonth.slice(0,7):chosen)+'.png';
   const file=new File([blob],name,{type:'image/png'});
   if(share&&navigator.canShare?.({files:[file]})&&navigator.share){try{await navigator.share({files:[file],title:'MKSK Puantaj'});message('Paylaşım tamamlandı.');return;}catch(e){if(e.name==='AbortError'){message('Paylaşım iptal edildi.');return;}}}
   const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),15000);
   message(share?'Görsel indirildi. WhatsApp’ta dosya olarak paylaşabilirsin.':'Görsel indirildi.');
  }catch(e){message(e.message||'Görsel hazırlanamadı.');}
 }
 const onLeave=()=>{if(d.isConnected&&d.open)void load();};window.addEventListener('mksk-leaves-updated',onLeave);d.addEventListener('close',()=>window.removeEventListener('mksk-leaves-updated',onLeave),{once:true});d.showModal();void load();return d;
}
async function makeImage(report,month,season){
 const players=report.players||[],canvas=document.createElement('canvas'),W=1080,top=330,row=58,H=top+Math.max(1,players.length)*row+85;
 canvas.width=W;canvas.height=H;const c=canvas.getContext('2d');if(!c)throw Error('Görsel oluşturulamadı.');
 c.fillStyle='#eef4f8';c.fillRect(0,0,W,H);c.fillStyle='#153957';c.fillRect(0,0,W,167);
 try{const im=new Image();im.src=new URL('./güncel logo.jfif',import.meta.url).href;await im.decode();c.drawImage(im,24,24,110,110);}catch{}
 c.fillStyle='#fff';c.font='bold 27px system-ui';c.fillText('MECİDİYE KARAHİSAR SPOR KULÜBÜ',151,44,900);
 c.font='bold 39px system-ui';c.fillText(month?'AYLIK MKSK PUANTAJ':'SEZON GENELİ MKSK PUANTAJ',151,91,900);
 c.font='23px system-ui';c.fillStyle='#bce7e6';c.fillText((month?monthText(month):'Tüm sezon')+' · '+season,151,130,900);
 const stats=[['MAÇ',(report.matches||[]).length,'#153957'],['OYUNCU',players.length,'#176f78'],['KATILIM',players.reduce((n,p)=>n+(p.counts.played||0),0),'#08765e'],['EKSİK BİLGİ',players.reduce((n,p)=>n+(p.counts.unknown||0),0),'#805b00']];
 stats.forEach(([label,val,color],i)=>{const x=18+i*261;c.fillStyle='#fff';c.fillRect(x,179,253,78);c.fillStyle=color;c.font='bold 29px system-ui';c.fillText(String(val),x+12,214);c.font='bold 16px system-ui';c.fillText(label,x+12,241);});
 const cols=[['OYUNCU',32],['OYNADI',390],['YOK',480],['GELMEDİ',544],['İZİN',650],['SAKAT',706],['DONUK',782],['CEZA',868],['ORAN',955]];
 const colors=['#153957','#08765e','#a73848','#992a35','#805b00','#85365c','#475a94','#99501d','#176f78'],edges=[18,370,467,537,632,699,773,853,943,1062];
 cols.forEach(([v,x],i)=>{c.fillStyle=colors[i];c.fillRect(edges[i]+1,270,edges[i+1]-edges[i]-2,53);c.fillStyle='#fff';c.font='bold 16px system-ui';c.fillText(v,x,303);});
 players.forEach((p,i)=>{
  const y=top+i*row;c.fillStyle=i%2?'#e0ebf1':'#fff';c.fillRect(18,y,1044,54);c.fillStyle='#173b56';c.font='bold 21px system-ui';
  const name=String(p.name||'').toLocaleUpperCase('tr-TR');if(c.measureText(name).width<=330)c.fillText(name,32,y+34);
  else{const words=name.split(' ');let line='',lines=[];c.font='bold 17px system-ui';for(const w of words){const next=line?line+' '+w:w;if(line&&c.measureText(next).width>330){lines.push(line);line=w;}else line=next;}if(line)lines.push(line);lines.slice(0,2).forEach((v,j)=>c.fillText(v,32,y+21+j*20,330));}
  c.font='22px system-ui';['played','absent','no_show','leave','injured','frozen','suspended'].forEach((k,j)=>{c.fillStyle=STATES[k][2];c.fillText(String(p.counts[k]||0),[409,490,575,659,735,808,880][j],y+35);});
  c.fillStyle='#173b56';c.fillText(p.rate==null?'—':'%'+p.rate,955,y+35);
 });
 c.fillStyle='#36536a';c.font='18px system-ui';c.fillText('Oran = Oynadı / (Oynadı + Oynamadı + Gelmedi). Eksik bilgi ayrı tutulur.',24,H-42,1030);
 c.font='bold 17px system-ui';c.fillText('ŞEREFİNLE OYNA, ŞEREFİNLE KAZAN',24,H-17);
 return await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('Görsel oluşturulamadı.')),'image/png'));
}
