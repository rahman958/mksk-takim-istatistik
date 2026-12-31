import {openExport} from './report-export.js?v=20261228-share-permission-1';
import {canReportShare} from './report-share-policy.js?v=20261228-permission-1';
const sections=['Ana sayfa','Oyuncular','Görevler','Mesajlar','Menü','Genel rapor','Oyuncu raporları','Maç işle','Canlı maç takibi','Kadro oluştur','Taktik tahtası','Puantaj','Disiplin kurulu','Yönetici yetkileri','Resmî yazılar','Görsel merkezi','Aktif kullanım','Sezon özeti','Transfer girişi'];
const norm=s=>String(s||'').toLocaleLowerCase('tr-TR').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i').replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
const names=new Map(sections.map(s=>[norm(s),s]));
for(const [alias,section] of Object.entries({'maç işleme merkezi':'Maç işle','oyuncu raporu':'Oyuncu raporları','oyuncu istatistik özeti':'Oyuncu raporları','yönetici görevleri / yetkiler':'Yönetici yetkileri','resmî yazılar ve tebliğler':'Resmî yazılar','görsel ve analiz paylaşımları':'Görsel merkezi','aktif kullanım / girişler':'Aktif kullanım','mksk puantaj':'Puantaj'}))names.set(norm(alias),section);
let installed=false;
export function installSectionTracking(db,allowed){
 if(installed||!db)return;installed=true;let last='',at=0;
 document.addEventListener('click',e=>{
  if(!e.isTrusted||!allowed())return;
  const b=e.target.closest('button,a');if(!b||b.disabled)return;
  const key=b.dataset.easyTab||b.dataset.page;
  const byKey={home:'Ana sayfa',hub_home:'Ana sayfa',roster:'Oyuncular',players:'Oyuncular',tasks:'Görevler',messages:'Mesajlar',menu:'Menü',visits:'Aktif kullanım'};
  const label=b.querySelector('strong')?.textContent||b.textContent;
  const section=byKey[key]||names.get(norm(label))||names.get(norm(b.getAttribute('aria-label')));
  if(!section||section===last&&Date.now()-at<3000)return;
  last=section;at=Date.now();void db.rpc('record_club_section_visit',{p_section:section}).then(r=>{if(r.error)console.warn('Bölüm kaydı yapılamadı.');});
 },true);
}
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const day=d=>new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Istanbul',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(d).reduce((o,p)=>(o[p.type]=p.value,o),{});
const dateKey=d=>{const p=day(d);return p.year+'-'+p.month+'-'+p.day};
const dateText=s=>s?new Date(s).toLocaleString('tr-TR',{timeZone:'Europe/Istanbul',day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'}):'Henüz giriş yok';
export function mountVisitDashboard(panel,db,getRole){
 if(panel.dataset.mounted)return;panel.dataset.mounted='1';panel.classList.add('visit-dashboard');
 panel.innerHTML='<header><small>KULÜP KULLANIM ÖZETİ</small><h3>Aktif Kullanım / Girişler</h3></header><button type="button" data-refresh>Verileri yenile</button><div data-stats></div><section class="vd-today" data-today hidden aria-label="Bugün giriş yapanlar"></section><section class="vd-today" data-online hidden aria-label="Çevrimiçi kişiler"></section><div class="vd-filters"><label>Görünüm<select data-filter><option value="all">Tümü</option><option value="player">Oyuncular</option><option value="admin">Yöneticiler</option></select></label><label>Kişi ara<input data-search placeholder="İsim ara"></label></div><p data-status role="status"></p><div data-people></div><details><summary>Haftalık kullanım grafiği</summary><div data-week></div></details><details><summary>7 gündür giriş yapmayanlar</summary><div data-inactive></div></details><button type="button" data-share>Raporu paylaş / kopyala</button><p class="vd-note">Çevrimiçi bilgisi son 90 saniyeye göre yaklaşık hesaplanır. Bölüm geçmişi özelliğin açılmasından itibaren tutulur.</p>';
 const css=document.createElement('style');css.textContent=`
 .visit-dashboard{box-sizing:border-box;min-width:0;display:block;color:#173957;overflow-wrap:anywhere}
 .visit-dashboard[hidden]{display:none!important}.visit-dashboard header{background:linear-gradient(120deg,#143456,#087f83);color:white;border-radius:12px;padding:12px;margin-bottom:10px}
 .visit-dashboard header h3{margin:3px 0;font-size:19px}.visit-dashboard header small{font-size:11px}
 .visit-dashboard button,.visit-dashboard select,.visit-dashboard input{font:inherit;font-size:14px;box-sizing:border-box;max-width:100%;min-width:0}
 .visit-dashboard button{background:#174566;color:white;border:0;border-radius:8px;padding:9px 12px;cursor:pointer}
 .vd-stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px;margin:10px 0}.vd-stat{background:#e0f1f1;border:1px solid #a9cbd0;border-radius:9px;padding:9px 4px;text-align:center;font-size:11px}.vd-stat b{display:block;font-size:22px;color:#163958}
 .vd-filters{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:12px 0}.vd-filters label{font-size:12px;min-width:0}.vd-filters input,.vd-filters select{width:100%;border:1px solid #a7bdcd;border-radius:7px;padding:8px;background:white;color:#173957}
 .vd-person{border:1px solid #b7ccda;background:#f3f8fb;border-radius:10px;padding:9px;margin:6px 0;font-size:13px}.vd-person summary{cursor:pointer;font-weight:700;color:#173957}.vd-person p{margin:5px 0}.vd-person .vd-meta,.vd-note{font-size:12px;color:#476177}.vd-online{color:#08745a;font-weight:700}.vd-section{display:flex;justify-content:space-between;gap:6px;border-bottom:1px solid #d4e2ea;padding:5px 0}
 .visit-dashboard>details{border:1px solid #b7ccda;border-radius:9px;padding:9px;margin:8px 0}.visit-dashboard>details>summary{font-weight:700;cursor:pointer}.vd-bar{display:flex;align-items:center;gap:8px;font-size:12px;margin:6px 0}.vd-bar i{background:#087f83;height:9px;border-radius:5px;display:block}.vd-bar span{min-width:48px}
 
 #visit-panel{background:#f5f2fa!important;color:#25213e!important;border:1px solid #bcb2d1!important}
 #visit-panel *{-webkit-text-fill-color:currentColor!important;text-shadow:none!important}
 #visit-panel header{background:#443368!important;color:#fff!important}
 #visit-panel header *{color:#fff!important}
 #visit-panel .vd-stat{background:#e5ddf5!important;border-color:#a797c7!important;color:#342451!important}
 #visit-panel .vd-stat:nth-child(2){background:#d6efeb!important;color:#104d49!important;border-color:#87bcb5!important}
 #visit-panel .vd-stat:nth-child(3){background:#f8e6d7!important;color:#633a20!important;border-color:#d4b39c!important}
 #visit-panel .vd-stat b{color:inherit!important}
 #visit-panel .vd-person,#visit-panel>details{background:#fff!important;border-color:#b7aaca!important;color:#25213e!important}
 #visit-panel .vd-person summary,#visit-panel>details>summary{background:#eee8f8!important;color:#352357!important;border-radius:6px;padding:6px}
 #visit-panel .vd-person p,#visit-panel .vd-person strong,#visit-panel .vd-section,#visit-panel .vd-meta,#visit-panel .vd-note,#visit-panel [data-status],#visit-panel .vd-filters label{color:#353049!important}
 #visit-panel .vd-online{color:#006b50!important}
 #visit-panel button{background:#48336c!important;color:#fff!important}
 #visit-panel input,#visit-panel select,#visit-panel option{background:#fff!important;color:#25213e!important;border-color:#9d8eb6!important}
 #visit-panel .vd-bar i{background:#67508e!important}
 #visit-panel .vd-section{border-color:#d5cce2!important}
 #visit-panel .vd-person>summary{display:flex!important;align-items:center;justify-content:space-between;gap:6px;list-style:none}
 #visit-panel .vd-name{min-width:0;flex:1;font-size:13px}
 #visit-panel .vd-last{display:block;flex:none;background:#dceeea!important;color:#164d46!important;border:1px solid #9bc3b9;border-radius:6px;padding:3px 5px;font-size:10px;font-weight:600;text-align:center}
 #visit-panel .vd-last small{display:block;font-size:11px;white-space:nowrap}
 #visit-panel .vd-stat-button{display:block;width:100%;padding:8px 3px!important;background:transparent!important;color:inherit!important;border:1px solid transparent;font-size:11px;cursor:pointer}
 #visit-panel .vd-stat-button[aria-expanded=true]{border-color:#8066a7;border-radius:7px}
 .vd-today{border:1px solid #b7aaca;border-radius:10px;background:#fff;padding:9px;margin:6px 0 12px;font-size:13px;max-height:240px;overflow:auto}
 .vd-today[hidden]{display:none!important}.vd-today h4{font-size:13px;margin:0 0 5px}.vd-today-row{display:flex;justify-content:space-between;gap:8px;align-items:baseline;padding:6px 3px;border-bottom:1px solid #ded6e9}.vd-today-row strong{font-size:13px;overflow-wrap:anywhere}.vd-today-row small{font-size:11px;white-space:nowrap;color:#554772}
 
 `;panel.append(css);
 const $=s=>panel.querySelector(s);let people=[],sessions=[],events=[],busy=false,openList="",visitNames=new Map();
 const render=()=>{
  const now=Date.now(),today=dateKey(new Date()),month=today.slice(0,7),online=p=>sessions.some(s=>s.player_id===p.id&&now-new Date(s.last_seen).getTime()<90000);
  const onlineIds=new Set(sessions.filter(v=>v.player_id&&now-new Date(v.last_seen).getTime()<90000).map(v=>v.player_id));
  const totals=[onlineIds.size,new Set(sessions.filter(s=>dateKey(new Date(s.started_at))===today).map(s=>s.player_id)).size,new Set(sessions.filter(s=>dateKey(new Date(s.started_at)).startsWith(month)).map(s=>s.player_id)).size];
  $('[data-stats]').innerHTML='<div class="vd-stats">'+['ÇEVRİMİÇİ','BUGÜN GİREN','BU AY GİREN'].map((x,i)=>'<div class="vd-stat">'+(i<2?'<button type="button" class="vd-stat-button" data-visit-toggle="'+(i===0?'online':'today')+'" aria-expanded="'+(openList===(i===0?'online':'today'))+'"><b>'+totals[i]+'</b>'+x+' ▾</button>':'<b>'+totals[i]+'</b>'+x)+'</div>').join('')+'</div>';
  const todayRows=new Map();
  for(const v of sessions){if(dateKey(new Date(v.started_at))!==today)continue;const prev=todayRows.get(v.player_id);if(!prev||v.started_at>prev.started_at)todayRows.set(v.player_id,v);}
  const todayPeople=[...todayRows.values()].sort((a,b)=>String(b.started_at).localeCompare(String(a.started_at)));
  const todayBox=$('[data-today]');todayBox.hidden=openList!=='today';
  todayBox.innerHTML='<h4>BUGÜN GİRİŞ YAPANLAR · '+todayPeople.length+'</h4>'+(todayPeople.map(v=>{
   const p=visitNames.get(v.player_id);
   const time=new Date(v.started_at).toLocaleTimeString('tr-TR',{timeZone:'Europe/Istanbul',hour:'2-digit',minute:'2-digit'});
   return '<div class="vd-today-row"><strong>'+esc(p?.full_name||'Kayıtlı hesap')+'</strong><small>'+esc(time)+'</small></div>';
  }).join('')||'<p>Bugün giriş kaydı yok.</p>');
  const onlineRows=new Map();
  for(const v of sessions){if(!v.player_id||now-new Date(v.last_seen).getTime()>=90000)continue;const prev=onlineRows.get(v.player_id);if(!prev||v.last_seen>prev.last_seen)onlineRows.set(v.player_id,v);}
  const onlineBox=$('[data-online]');onlineBox.hidden=openList!=='online';
  onlineBox.innerHTML='<h4>ŞU AN ÇEVRİMİÇİ · '+onlineRows.size+'</h4>'+([...onlineRows.values()].sort((a,b)=>String(b.last_seen).localeCompare(String(a.last_seen))).map(v=>{
   const p=visitNames.get(v.player_id),time=new Date(v.last_seen).toLocaleTimeString('tr-TR',{timeZone:'Europe/Istanbul',hour:'2-digit',minute:'2-digit'});
   return '<div class="vd-today-row"><strong>'+esc(p?.full_name||'Kayıtlı hesap')+'</strong><small>● '+esc(time)+'</small></div>';
  }).join('')||'<p>Şu an çevrimiçi kişi yok.</p>');
  const filter=$('[data-filter]').value,q=norm($('[data-search]').value);
  const rows=people.map(p=>({...p,visits:sessions.filter(s=>s.player_id===p.id),sections:events.filter(e=>e.player_id===p.id)})).filter(p=>(filter==='all'||p.role===filter)&&norm(p.full_name).includes(q)).sort((a,b)=>String(b.visits[0]?.started_at||'').localeCompare(String(a.visits[0]?.started_at||'')));
  $('[data-people]').innerHTML=rows.map(p=>{const counts=new Map();p.sections.forEach(e=>counts.set(e.section,(counts.get(e.section)||0)+1));const seconds=p.visits.reduce((n,s)=>n+(s.active_seconds||0),0);return '<details class="vd-person"><summary><span class="vd-name">'+esc(p.full_name)+(online(p)?' <span class="vd-online">●</span>':'')+'</span><span class="vd-last">Son giriş<small>'+esc(dateText(p.visits[0]?.started_at))+'</small></span></summary><p>'+esc(p.role==='admin'?'Yönetici':p.role==='player'?'Oyuncu':'Hesap bağlı değil')+' · '+p.visits.length+' giriş</p><p class="vd-meta">Son giriş · '+esc(dateText(p.visits[0]?.started_at))+'<br>Aktif süre · '+Math.floor(seconds/60)+' dk</p><strong>Son girişler</strong>'+(p.visits.length?p.visits.slice(0,3).map(v=>'<div class="vd-section"><span>'+esc(dateText(v.started_at))+'</span></div>').join(''):'<p>Giriş kaydı yok.</p>')+'<strong>Açılan bölümler</strong>'+(counts.size?[...counts].sort((a,b)=>b[1]-a[1]).map(([k,v])=>'<div class="vd-section"><span>'+esc(k)+'</span><b>'+v+'</b></div>').join(''):'<p>Henüz bölüm kaydı yok.</p>')+(p.sections.length?'<p class="vd-meta">Son bölüm · '+esc(p.sections[0].section)+' · '+esc(dateText(p.sections[0].opened_at))+'</p>':'')+(p.sections.length?'<details><summary>Son açılan bölümler</summary>'+p.sections.slice(0,10).map(x=>'<div class="vd-section"><span>'+esc(x.section)+'</span><small>'+esc(dateText(x.opened_at))+'</small></div>').join('')+'</details>':'')+(canReportShare()?'<button type="button" data-share-person="'+esc(p.id)+'" data-report-share="true">Bu kişinin kullanımını paylaş / indir</button>':'')+'</details>';}).join('')||'<p>Uygun kişi bulunamadı.</p>';
  const days=Array.from({length:7},(_,i)=>dateKey(new Date(now-(6-i)*86400000)));
  const counts=days.map(d=>sessions.filter(s=>dateKey(new Date(s.started_at))===d).length),max=Math.max(1,...counts);
  $('[data-week]').innerHTML=days.map((d,i)=>'<div class="vd-bar"><span>'+d.split('-').reverse().join('.')+'</span><i style="width:'+Math.round(55*counts[i]/max)+'%"></i>'+counts[i]+'</div>').join('');
  $('[data-inactive]').style.whiteSpace='pre-line';$('[data-inactive]').textContent=people.filter(p=>!sessions.some(s=>s.player_id===p.id&&now-new Date(s.started_at).getTime()<7*86400000)).map(p=>p.full_name).join('\n')||'Yok';
 };
 async function refresh(){if(busy)return;busy=true;$('[data-status]').textContent='Yükleniyor…';try{
  const [p,s,e]=await Promise.all([db.from('players').select('id,full_name').is('archived_at',null).is('team_left_on',null),db.from('player_visit_sessions').select('player_id,started_at,last_seen,active_seconds').order('started_at',{ascending:false}).limit(5000),db.from('club_section_visits').select('player_id,section,opened_at').order('opened_at',{ascending:false}).limit(5000)]);
  if(p.error||s.error||e.error)throw Error((p.error||s.error||e.error).message);
  people=(p.data||[]).map(x=>({...x,role:getRole(x.id)||'unlinked'}));sessions=s.data||[];events=e.data||[];
  visitNames=new Map(people.map(x=>[x.id,x]));
  const today=dateKey(new Date()),missing=[...new Set(sessions.filter(v=>v.player_id&&(dateKey(new Date(v.started_at))===today||Date.now()-new Date(v.last_seen).getTime()<90000)&&!visitNames.has(v.player_id)).map(v=>v.player_id))];
  if(missing.length){const extra=await db.from('players').select('id,full_name').in('id',missing);if(!extra.error)for(const x of extra.data||[])visitNames.set(x.id,x);}
  render();$('[data-status]').textContent='Son güncelleme · '+dateText(new Date().toISOString())+' · En fazla 5.000 oturum ve 5.000 bölüm kaydı gösterilir.';
 }catch(e){$('[data-status]').textContent='Veriler yüklenemedi: '+e.message;}finally{busy=false;}}
 panel.addEventListener('click',e=>{
  const toggle=e.target.closest('[data-visit-toggle]');if(toggle){openList=openList===toggle.dataset.visitToggle?'':toggle.dataset.visitToggle;render();return;}
  const b=e.target.closest('[data-share-person]');if(!b||!canReportShare())return;
  const p=people.find(x=>x.id===b.dataset.sharePerson);if(!p)return;
  const visits=sessions.filter(x=>x.player_id===p.id),opened=events.filter(x=>x.player_id===p.id);
  const seconds=visits.reduce((n,x)=>n+(x.active_seconds||0),0);
  const lines=['MECİDİYE KARAHİSAR SPOR KULÜBÜ','AKTİF KULLANIM / GİRİŞLER',p.full_name,'Giriş sayısı: '+visits.length,'Aktif süre: '+Math.floor(seconds/60)+' dk','','SON GİRİŞLER',...visits.map(v=>dateText(v.started_at)+' · '+Math.floor((v.active_seconds||0)/60)+' dk'),'','AÇILAN BÖLÜMLER',...opened.map(v=>dateText(v.opened_at)+' · '+v.section)];
  if(!visits.length)lines.splice(7,0,'Giriş kaydı yok.');if(!opened.length)lines.push('Bölüm kaydı yok.');
  openExport(null,p.full_name+' · Kullanım raporu',lines.join(String.fromCharCode(10)));
 });
 $('[data-refresh]').onclick=refresh;$('[data-filter]').onchange=render;$('[data-search]').oninput=render;
 $('[data-share]').onclick=async()=>{const text='MKSK · Aktif kullanım\n'+people.map(p=>p.full_name+' · '+sessions.filter(s=>s.player_id===p.id).length+' giriş · '+dateText(sessions.find(s=>s.player_id===p.id)?.started_at)).join('\n');try{if(navigator.share)await navigator.share({title:'MKSK kullanım raporu',text});else await navigator.clipboard.writeText(text);}catch(e){if(e.name!=='AbortError')$('[data-status]').textContent='Paylaşım açılamadı.';}};
 const timer=setInterval(()=>{if(!panel.isConnected){clearInterval(timer);return;}if(!document.hidden&&panel.getClientRects().length)void refresh();},60000);
 void refresh();
}
