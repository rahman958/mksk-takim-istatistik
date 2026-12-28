/* Read-only, permission-scoped checks. No records are changed by scanning. */
const day=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Istanbul'}).format(new Date());
const date=v=>/^\d{4}-\d{2}-\d{2}/.test(v||'')?String(v).slice(0,10).split('-').reverse().join('.'):'—';
const norm=v=>String(v??'').trim().toLocaleLowerCase('tr-TR').replace(/\s+/g,' ');
const number=v=>v==null||v===''?null:Number(v);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let cache=null, flight=null, lastKey='', lastTime=0;
export function inspectSmartAlerts({matches=[],history=[],penalties=[],tasks=[],activeIds=null,season,today=day()}){
 const alerts=new Map();
 const add=(key,level,kind,title,detail,route,row)=>{if(!alerts.has(key))alerts.set(key,{key,level,kind,title,detail,route,row});};
 const seen=new Map();
 for(const r of matches){
  const dt=String(r.match_date||'').slice(0,10);if(!dt||dt>today||r.cancelled_at)continue;
  const name=r.opponent||'Rakip belirtilmedi', key=dt+'|'+norm(name);
  const n=(seen.get(key)||0)+1;seen.set(key,n);
  if(n===2)add('dup:'+key,'high','Çakışma','Aynı gün ve rakip için birden fazla maç',name+' · '+date(dt)+' · Kayıtları karşılaştır.', 'matches',r);
  const us=number(r.our_score),them=number(r.opponent_score);
  if(us==null||them==null||us<0||them<0)add('score:'+key,'high','Skor','Maç skoru eksik veya geçersiz',name+' · '+date(dt),'matches',r);
  const entries=Array.isArray(r.player_entries)?r.player_entries:null;
  if(!entries)continue;
  if(!entries.length){add('squad:'+key,'medium','Kadro','Maçın oyuncu kaydı yok',name+' · '+date(dt),'matches',r);continue;}
  const sum=entries.reduce((a,p)=>a+(number(p.goals)||0),0);
  if(us!=null&&sum!==us)add('goals:'+key,'high','Gol kontrolü','Skor ile oyuncu golleri farklı',name+' · '+date(dt)+' · Skor '+us+', oyuncu golleri '+sum+'. Kendi kalesine gol veya eksik kayıt olabilir.','matches',r);
  for(const p of entries)if((!activeIds||activeIds.has(p.player_id))&&number(p.points)==null)add('points:'+key+':'+(p.player_id||norm(p.player_name)),'medium','Puan','Maç puanı eksik', (p.player_name||'Oyuncu')+' · '+name+' · '+date(dt),'matches',r);
  const keepers=entries.filter(p=>p.is_goalkeeper===true||p.is_keeper===true||p.goalkeeper===true||Number(p.goals_conceded)>0);
  if(keepers.length&&them!=null&&keepers.every(p=>number(p.goals_conceded)!=null)){
   const conceded=keepers.reduce((a,p)=>a+number(p.goals_conceded),0);
   if(conceded!==them)add('keeper:'+key,'medium','Kaleci','Yenilen gol dağılımını kontrol et',name+' · '+date(dt)+' · Rakip '+them+', kaleci toplamı '+conceded+'.','matches',r);
  }
 }
 const hseen=new Set();
 for(const r of history){
  if((activeIds&&!activeIds.has(r.player_id))||r.cancelled||!r.match_date||String(r.match_date).slice(0,10)>today)continue;
  const key=[r.player_id,r.match_date,norm(r.opponent)].join('|');
  if(hseen.has(key))add('histdup:'+key,'high','Çakışma','Oyuncu maç kaydı tekrarlanmış',(r.player_name||'Oyuncu')+' · '+date(r.match_date),'history',r);
  hseen.add(key);
  const p=number(r.points);
  if(p!=null&&(p<0||p>10))add('range:'+key,'high','Puan','Puan 0–10 aralığında değil',(r.player_name||'Oyuncu')+' · '+date(r.match_date)+' · '+p,'history',r);
 }
 for(const r of penalties){
  if(r.cancelled||(activeIds&&!activeIds.has(r.player_id)))continue;
  const total=number(r.total_matches),served=(Array.isArray(r.served_matches)?r.served_matches.length:(number(r.served_matches)||0))+(r.auto_served_count||0);if(total==null||total<=0||served<0||served>total)continue;
  const left=total-served,key=r.id||[r.player_id,r.given_on,r.reason].join('|');
  if(left===1)add('penalty:'+key,'low','Ceza','Ceza bitişi yaklaşıyor',(r.player_name||'Oyuncu')+' · 1 maç ceza kaldı.','penalties',r);
 }
 for(const t of tasks){
  if(!t.due_on||t.due_on>=today||!['pending','working','returned'].includes(t.status))continue;
  add('task:'+t.id,'medium','Görev','Görev gecikti',(t.title||'Görev')+' · '+(t.assignee_name||'')+' · Son tarih '+date(t.due_on),'task',t);
 }
 const rank={high:0,medium:1,low:2};return [...alerts.values()].sort((a,b)=>rank[a.level]-rank[b.level]||a.title.localeCompare(b.title,'tr'));
}
async function rows(db,section,season,owner=true){
 const out=[],tables={maclar:'club_match_entries',mac_oyunculari:'player_match_history',cezalar:'player_penalties',oyuncular:'players'};
 // The control RPC is owner-only. Other managers use the same row policies as their normal screens.
 const direct=!owner||section==='maclar'||section==='oyuncular';
 for(let offset=0;offset<100000;offset+=500){
  let r;
  if(direct){
   const columns={maclar:'id,season,match_date,opponent,our_score,opponent_score,player_entries,cancelled_at',mac_oyunculari:'id,season,match_date,opponent,points,goals,assists,goals_conceded,cancelled,player_id',cezalar:'id,season,given_on,reason,total_matches,served_matches,cancelled,player_id',oyuncular:'id,full_name,archived_at,team_left_on,access_disabled'};
   let q=db.from(tables[section]).select(columns[section]);
   if(section!=='oyuncular')q=q.eq('season',season);
   r=await q.order('id').range(offset,offset+499);
  }else r=await db.rpc('club_data_control_rows',{p_section:section,p_season:season,p_offset:offset,p_limit:500});
  if(r.error)throw Error(r.error.message);
  if(!Array.isArray(r.data))throw Error('Beklenmeyen kayıt yanıtı');
  out.push(...r.data);if(r.data.length<500)return out;
 }
 throw Error('Kayıt sınırına ulaşıldı');
}
async function scan(ctx,force=false){
 if(!ctx.active())throw Error('Erişim izni yok.');
 const session=await ctx.db.auth.getSession();
 const key=JSON.stringify([session.data?.session?.user?.id||'',ctx.season(),['matches','statistics','penalties','history','roster','smart_alerts'].map(ctx.can),ctx.owner()]);
 if(!force&&cache&&key===lastKey&&Date.now()-lastTime<300000)return cache;
 if(flight&&key===lastKey)return flight;
 lastKey=key;
 const run=(async()=>{
  const data={matches:[],history:[],penalties:[],tasks:[],season:ctx.season()},errors=[];
  const jobs=[];
  const load=(field,section)=>jobs.push((async()=>{try{data[field]=await rows(ctx.db,section,data.season,ctx.owner());}catch{errors.push({matches:'Maçlar',history:'Oyuncu geçmişi',penalties:'Cezalar'}[field]);}})());
  if(ctx.can('matches'))load('matches','maclar');
  if(ctx.can('matches')||ctx.can('statistics'))load('history','mac_oyunculari');
  if(ctx.can('penalties'))load('penalties','cezalar');
  jobs.push((async()=>{try{const r=await ctx.db.rpc('club_control_list',{p_action:'list',p_data:{}});if(r.error)throw r.error; data.tasks=r.data?.tasks||[];}catch{/* Task access is optional. */}})());
  await Promise.all(jobs);
  const names=new Map();data.activeIds=new Set();
  try{for(const p of await rows(ctx.db,'oyuncular',data.season,ctx.owner())){
   if(!p.archived_at&&!p.team_left_on&&!p.access_disabled){data.activeIds.add(p.id);names.set(p.id,p.full_name);}
  }}catch{errors.push('Aktif oyuncu listesi');}
  if(ctx.can('penalties')){try{
   const r=await ctx.db.rpc('club_penalty_service',{p_season:data.season,p_player:null});if(r.error)throw r.error;
   const counts=new Map();for(const p of r.data||[])counts.set(p.penalty_id,(counts.get(p.penalty_id)||0)+1);
   for(const p of data.penalties)p.auto_served_count=counts.get(p.id)||0;
  }catch{errors.push('Otomatik ceza hesabı');data.penalties=[];}}
  for(const r of [...data.history,...data.penalties,...data.matches.flatMap(m=>Array.isArray(m.player_entries)?m.player_entries:[])])if(!r.player_name)r.player_name=names.get(r.player_id)||'';
  const result={alerts:inspectSmartAlerts(data),errors,season:data.season};
  if(lastKey===key){cache=result;lastTime=Date.now();}return result;
 })();
 flight=run;try{return await run;}finally{if(flight===run)flight=null;}
}
function style(){
 if(document.getElementById('mksk-smart-alert-style'))return;
 const s=document.createElement('style');s.id='mksk-smart-alert-style';s.textContent='.mksk-smart-alerts{width:min(620px,calc(100vw - 20px));max-height:90dvh;overflow:auto;border:1px solid #91b2c6;border-radius:16px;padding:0;background:#f2f7fb;color:#163652;box-sizing:border-box;overscroll-behavior:contain}.mksk-smart-alerts::backdrop{background:#14263c99}.mksk-smart-alerts *{box-sizing:border-box;overflow-wrap:anywhere}.mksk-smart-alerts header{position:sticky;top:0;background:#173b60;color:white;display:flex;align-items:center;justify-content:space-between;padding:12px;gap:8px;z-index:1}.mksk-smart-alerts h2,.mksk-smart-alerts h3,.mksk-smart-alerts p{margin:0}.mksk-smart-alerts h2{font-size:19px}.mksk-smart-alerts main{padding:12px;display:grid;gap:10px}.mksk-smart-alerts button{border:1px solid #8aaec2;border-radius:9px;background:#176e78;color:white;font:inherit;font-weight:650;padding:9px 12px;min-height:40px;cursor:pointer;white-space:normal}.mksk-smart-alerts article{border:1px solid #b6cbd8;border-left:5px solid #27838a;border-radius:10px;padding:10px;background:white;display:grid;gap:6px}.mksk-smart-alerts article[data-level=high]{border-left-color:#bd3f42}.mksk-smart-alerts article[data-level=medium]{border-left-color:#c58a1b}.mksk-smart-alerts small{font-weight:700}.mksk-smart-alerts nav{display:flex;flex-wrap:wrap;gap:6px}.mksk-smart-alerts nav button[aria-pressed=false]{background:#e1edf4;color:#173b60}';document.head.append(s);
}
export function openSmartAlerts(ctx){
 if(!ctx.active())return;style();let d=document.querySelector('.mksk-smart-alerts');if(d){d.focus();return;}
 d=document.createElement('dialog');d.className='mksk-smart-alerts';d.innerHTML='<header><h2>🔔 Akıllı Uyarılar</h2><button data-close>Kapat ×</button></header><main><p data-status role="status">Kontrol ediliyor…</p><nav></nav><div data-list style="display:grid;gap:8px"></div><button data-refresh>Yeniden kontrol et</button></main>';
 document.body.append(d);d.querySelector('[data-close]').onclick=()=>d.close();d.onclose=()=>d.remove();d.showModal();
 let result=null,filter='all';
 const draw=()=>{
  if(!d.isConnected||!result)return;
  if(!ctx.active()){d.close();return;}
  const nav=d.querySelector('nav'),list=d.querySelector('[data-list]'),status=d.querySelector('[data-status]');
  status.textContent=result.season+' · '+result.alerts.length+' uyarı'+(result.errors.length?' · Okunamayan: '+result.errors.join(', '):'');
  nav.innerHTML=[['all','Tümü'],['high','Önemli'],['medium','Kontrol'],['low','Bilgi']].map(([k,l])=>'<button data-filter="'+k+'" aria-pressed="'+(k===filter)+'">'+l+'</button>').join('');
  nav.querySelectorAll('button').forEach(b=>b.onclick=()=>{filter=b.dataset.filter;draw();});
  const items=result.alerts.filter(a=>filter==='all'||a.level===filter);
  list.innerHTML=items.length?items.map((a,i)=>'<article data-level="'+a.level+'"><small>'+esc(({high:'🔴 ÖNEMLİ',medium:'🟡 KONTROL',low:'🔵 BİLGİ'})[a.level])+' · '+esc(a.kind)+'</small><h3>'+esc(a.title)+'</h3><p>'+esc(a.detail)+'</p><button data-open="'+i+'">İlgili bölümü aç</button></article>').join(''):'<p>'+(result.errors.length?'Bazı kayıtlar kontrol edilemedi.':'Bu bölümde uyarı yok.')+'</p>';
  list.querySelectorAll('[data-open]').forEach(b=>b.onclick=async()=>{const a=items[Number(b.dataset.open)];try{if(!ctx.active())throw Error('Erişim izni kaldırıldı.');await ctx.openRoute(a.route,a.row);d.close();}catch(e){status.textContent=e.message||'Bölüm açılamadı.';}});
 };
 async function run(force){const b=d.querySelector('[data-refresh]');b.disabled=true;d.querySelector('[data-status]').textContent='Kontrol ediliyor…';try{result=await scan(ctx,force);draw();}catch{d.querySelector('[data-status]').textContent='Kontrol yapılamadı. Yeniden deneyebilirsin.';}finally{b.disabled=false;}}
 d.querySelector('[data-refresh]').onclick=()=>void run(true);void run(false);
}
export function warmSmartAlerts(ctx){
 if(!ctx.active()||document.hidden)return;
 void scan(ctx).then(r=>{if(ctx.active()){window.__mkskSmartAlertCount=r.alerts.length;window.dispatchEvent(new CustomEvent('mksk-smart-alert-count',{detail:r.alerts.length}));}}).catch(()=>{});
}

export function invalidateSmartAlerts(){cache=null;lastTime=0;}
