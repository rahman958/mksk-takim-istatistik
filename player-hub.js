import {openExport} from './report-export.js?v=20261228-share-permission-1';
import {canReportShare} from './report-share-policy.js?v=20261228-permission-1';
import {playerStatsText,shareButton} from './statistics-share.js?v=20261228-share-permission-1';
import {gradePairHtml,formatMatchGrade as formatHubGrade} from './score-summary.js?v=20261130-season-scores-1';
import {playerCardHtml,paintCardShirts} from './player-card.js?v=20261227-participation-1';
import {prioritizeClubPlayers,clubPlayerPriority} from './roster-export.js?v=20261119-player-order-1';
import { formatClubDate } from './club-date.js?v=20261114-date-format-1';
import {rosterGroup,sortRosterPlayers} from './roster-export.js?v=20261026-player-hub-2';
const esc=v=>String(v??'—').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const date=v=>v?new Date(v).toLocaleString('tr-TR',{timeZone:'Europe/Istanbul'}):'—';
const norm=v=>String(v||'').toLocaleLowerCase('tr-TR').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i');
function modal(title){const d=document.createElement('dialog');d.className='player-hub-dialog';d.innerHTML='<header><h2>'+esc(title)+'</h2><button type="button" class="hub-close">KAPAT ×</button></header><div class="hub-content"></div>';d.querySelector('.hub-close').onclick=()=>d.close();d.onclose=()=>d.remove();document.body.appendChild(d);d.showModal();return d;}
const fields=(items)=>'<div class="hub-fields">'+items.map(([name,value])=>'<div><small>'+esc(name)+'</small><strong>'+esc(value??'—')+'</strong></div>').join('')+'</div>';

function installDossierActions(d,name){
 const sheet=document.createElement('dialog');sheet.className='player-hub-dialog hub-dossier-action-sheet';
 sheet.setAttribute('aria-label','Oyuncu işlemleri');
 sheet.innerHTML='<div class="hub-sheet-handle"></div><header><div><h2>OYUNCU İŞLEMLERİ</h2><p></p></div><button type="button" class="hub-sheet-close">KAPAT ×</button></header><div class="hub-sheet-buttons"></div>';
 sheet.querySelector('header p').textContent=name;
 const list=sheet.querySelector('.hub-sheet-buttons');
 d.querySelectorAll('.hub-actions > button').forEach(button=>{if(!button.closest('.hub-invite-group')&&!button.hidden&&!button.closest('[hidden]'))list.append(button);});
 const footer=document.createElement('footer');footer.className='hub-dossier-action-bar';footer.innerHTML='<button type="button" aria-haspopup="dialog" aria-expanded="false">☰ İŞLEMLER</button>';
 const launch=footer.querySelector('button');launch.onclick=()=>{if(!sheet.open){sheet.showModal();sheet.scrollTop=0;launch.setAttribute('aria-expanded','true');}};
 sheet.querySelector('.hub-sheet-close').onclick=()=>sheet.close();
 list.addEventListener('click',event=>{if(event.target.closest('button')&&!event.target.closest('button').disabled&&!event.target.closest('.hub-danger,.hub-invite-group'))sheet.close();},true);
 sheet.addEventListener('close',()=>launch.setAttribute('aria-expanded','false'));
 document.body.append(sheet);d.append(footer);d._actionSheet=sheet;
 d.addEventListener('close',()=>{if(sheet.open)sheet.close();sheet.remove();},{once:true});
}


function inlineDossier(host,title){
 host._dispose?.();const d=document.createElement('section');d.className='player-hub-dialog hub-inline-dossier';
 d.innerHTML='<header><h2>'+esc(title)+'</h2><button type="button" class="hub-close">İŞLEMLERİ KAPAT</button></header><div class="hub-content"></div>';
 d.open=true;d.close=()=>{if(!d.open)return;d.open=false;d.dispatchEvent(new Event('close'));d.remove();if(host._dispose===dispose)delete host._dispose;};
 const dispose=()=>d.close();host._dispose=dispose;
 d.querySelector('.hub-close').onclick=()=>{d.close();host.closest('details').open=false;};host.replaceChildren(d);return d;
}



function compactMatchHistory(matches){
 return matches.map(({match,entry})=>'<article class="hub-season-match pc-compact-match" tabindex="-1"><div class="pc-compact-main"><span>'+esc(formatClubDate(match.match_date))+' · '+esc(match.opponent)+'</span><span><b>'+esc(entry.goals??0)+'</b> GOL <i></i><b>'+esc(entry.assists??0)+'</b> ASİST <i></i><b class="pc-match-point" title="10 üzerinden maç puanı">'+(entry.points==null?'—':esc(entry.points))+'</b> PUAN</span></div><small>SKOR '+esc(match.our_score)+'–'+esc(match.opponent_score)+' · MAÇIN ADAMI: '+(entry.man_of_match===true||Number(entry.man_of_match)>0?'EVET':'HAYIR')+(Number(entry.goals_conceded)>0?' · YENİLEN GOL: '+esc(entry.goals_conceded):'')+'</small></article>').join('');
}

function arrangeInlineCard(d,box,p){
 const overview=box.querySelector('.hub-season-overview'),history=box.querySelector('.hub-season-matches'),chart=box.querySelector('.hub-season-chart');
 const matches=document.createElement('section');matches.className='pc-inline-matches';matches.innerHTML='<h4>SON MAÇLAR</h4><div class="hub-visible-grades"></div>';if(history)matches.append(history);
 const permittedStats=!overview.hidden;matches.hidden=!permittedStats;overview.hidden=true;box.prepend(matches);
 const report=box.querySelector('.hub-inline-report');if(report)matches.after(report);
 const info=box.querySelector('.hub-profile-details');
 if(info){
  const oldFields=info.querySelector('.hub-fields');oldFields?.querySelectorAll(':scope>div').forEach(node=>{if(/DOĞUM TARİHİ|TAKIMA GİRİŞ/.test(node.querySelector('small')?.textContent||''))node.remove();});
  info.replaceChildren();info.innerHTML='<summary>OYUNCU BİLGİLERİ</summary>'+fields([['DOĞUM TARİHİ',formatClubDate(p.birth_date)],['TAKIMA GİRİŞ',p.joined_at?formatClubDate(p.joined_at):p.join_year]]);
  if(oldFields?.children.length){const extra=document.createElement('details');extra.className='pc-more-profile';extra.innerHTML='<summary>DİĞER OYUNCU BİLGİLERİ</summary>';extra.append(oldFields);info.append(extra);}
  if(report)report.after(info);else matches.after(info);
 }
 const discipline=box.querySelector('.hub-discipline-group');
 if(discipline&&!discipline.hidden){discipline.querySelector(':scope>summary').textContent='DİSİPLİN VE CEZA';info?.after(discipline);}
 if(chart){const graph=document.createElement('details');graph.className='pc-inline-chart';graph.hidden=!permittedStats;graph.innerHTML='<summary>SON 5 MAÇIN PUAN GRAFİĞİ</summary>';graph.append(chart);(discipline&&!discipline.hidden?discipline:info||matches).after(graph);}
 const sheet=d._actionSheet?.querySelector('.hub-sheet-buttons');
 if(sheet){
  const shortcuts=document.createElement('section');shortcuts.className='pc-center-actions';
  shortcuts.innerHTML='<h4>OYUNCU İŞLEMLERİ</h4><div class="pc-center-action-grid"></div>';
  const grid=shortcuts.querySelector('div');
  const choices=[['.hub-edit','BİLGİLERİ DÜZENLE'],['[data-hub-action="match"]','İSTATİSTİK / PUAN'],['[data-hub-action="messages"]','MESAJ GÖNDER'],['[data-hub-action="penalties"]','CEZA / UYARI'],['[data-hub-action="discipline"]','DİSİPLİN SEVKİ'],['[data-hub-action="leave"]','İZİN VER']];
  for(const [selector,label] of choices){const target=sheet.querySelector(selector)||box.querySelector(selector);if(target){target.textContent=label;grid.append(target);}}
  for(const [original,label] of [['İSİM / DOĞUM / GİRİŞ TARİHİNİ DÜZENLE','İSİM / TARİHLER'],['RAPOR / HEDEF YAZ','RAPOR / HEDEF'],['GÖREV VER','GÖREV VER'],['ANTRENMANI DÜZENLE','ANTRENMAN']]){
   const target=[...sheet.querySelectorAll('button')].find(b=>b.textContent.trim()===original);if(target){target.textContent=label;grid.append(target);}
  }
  if(grid.children.length)box.querySelector('.hub-dossier-identity')?.after(shortcuts);
 }
 if(sheet){[box.querySelector('.hub-stats-group'),box.querySelector('.hub-invite-group'),box.querySelector('.hub-danger')].filter(Boolean).forEach(node=>{if(!node.hidden)sheet.append(node);});}
 const extras=box.querySelector('.hub-extras');if(extras){[...extras.children].forEach(node=>box.append(node));extras.remove();}
}

{const style=document.createElement('style');style.textContent=`
 .hub-player-center [hidden],.hub-inline-dossier [hidden]{display:none!important}
 .pc-center-actions{margin:12px 0;padding:12px;border:1px solid #b4cbd9;border-radius:14px;background:#edf5fa}
 .pc-center-actions h4{margin:0 0 10px;color:#173c62;font-size:15px}
 .pc-center-action-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
 .pc-center-action-grid button{min-width:0;min-height:42px;padding:8px 5px;border:1px solid #367b8b;border-radius:9px;background:#173c62;color:white;font-size:clamp(11px,3vw,14px);font-weight:700;white-space:normal;overflow-wrap:anywhere}
 .pc-center-action-grid button:disabled{opacity:.5}
 .pc-player-switcher:not([hidden]),.pc-player-switcher-bottom{display:flex;align-items:center;justify-content:space-between;gap:8px}
 .pc-player-switcher{margin:8px 0 14px}
 .pc-player-switcher button,.pc-player-switcher-bottom button{min-height:42px;flex:1;min-width:0;border:1px solid #39788c;border-radius:10px;background:#173c62;color:#fff;font-size:clamp(11px,3vw,14px);font-weight:700;padding:8px 5px}
 .pc-player-switcher button:disabled,.pc-player-switcher-bottom button:disabled{opacity:.45}
 .pc-player-switcher span{font-size:12px;font-weight:700;white-space:nowrap}
 .pc-player-switcher-bottom{width:100%}
 .hub-player-child .player-browse-bar,.hub-player-child .player-step-nav,.hub-editor-with-nav .hub-editor-native-save{display:none!important}
 .hub-editor-footer{position:sticky;bottom:0;z-index:2;background:#eaf2fa;border-top:1px solid #b1c7d9;padding:10px;display:grid;gap:8px}
 .hub-editor-footer button{min-height:44px;border:0;border-radius:10px;background:#173c62;color:white;font-weight:700;font-size:14px;padding:8px}
 .hub-editor-footer>button{background:#087b80}.hub-editor-nav{display:flex;gap:8px}.hub-editor-nav button{flex:1}.hub-editor-footer button:disabled{opacity:.45}
 `;document.head.append(style);}
export function initPlayerHub(api){
 const db=api.db;let saving=false;
 const check=()=>!document.getElementById('admin-view')?.classList.contains('hidden');
 const allowed=area=>check()&&api.can(area);
 async function people(){const all=[];for(let n=0;;n+=500){const r=await db.from('players').select('id,full_name,jersey_number,position').is('archived_at',null).is('team_left_on',null).order('id').range(n,n+499);if(r.error)throw r.error;all.push(...r.data);if(r.data.length<500)return prioritizeClubPlayers(all);}}
 async function openPlayerShare(initialId=null){
  if(!allowed('roster')||!canReportShare())return;
  const d=modal('OYUNCU DOSYASI PAYLAŞ'),box=d.querySelector('.hub-content');
  box.innerHTML='<p>Kişi ve başlıkları seç. Paylaşmadan önce metnin tamamını önizleyebilirsin.</p><label>Oyuncu<select data-person></select></label><label>Sezon<select data-season></select></label><fieldset data-parts><legend>Paylaşılacak başlıklar</legend></fieldset><button type="button" data-prepare>ÖNİZLE / PAYLAŞ</button><p role="status"></p>';
  const q=x=>box.querySelector(x),status=q('[role=status]'),button=q('[data-prepare]');
  const parts=[['stats','Sezon istatistikleri','statistics'],['matches','Maç geçmişi','statistics'],['reports','Gelişim / yönetim raporları','reports'],['penalties','Ceza ve uyarılar','penalties'],['leaves','İzin geçmişi','leaves'],['awards','Sezon ödülleri','archives']].filter(x=>allowed(x[2]));
  for(const [key,label] of parts){const l=document.createElement('label');l.style.display='block';const c=document.createElement('input');c.type='checkbox';c.value=key;c.checked=true;l.append(c,document.createTextNode(' '+label));q('[data-parts]').append(l);}
  button.disabled=true;
  const unwrap=async query=>{const r=await query;if(r.error)throw r.error;return r.data||[];};
  async function allRows(make){const out=[];for(let i=0;;i+=500){const r=await unwrap(make().range(i,i+499));out.push(...r);if(r.length<500)return out;}}
  try{
   const list=await people();if(!d.isConnected)return;
   q('[data-person]').replaceChildren(...list.map(p=>new Option(p.full_name,p.id)));
   if(initialId&&list.some(p=>p.id===initialId))q('[data-person]').value=initialId;
   const seasons=allowed('statistics')?await unwrap(db.from('player_season_stats').select('season').eq('player_id',q('[data-person]').value)):[];
   const setSeasons=rows=>{const vals=[...new Set([api.season(),...rows.map(x=>x.season)])].filter(Boolean).sort().reverse();q('[data-season]').replaceChildren(...vals.map(x=>new Option(x,x)));};
   setSeasons(seasons);let token=0;
   q('[data-person]').onchange=async()=>{const t=++token;button.disabled=true;try{const rows=allowed('statistics')?await unwrap(db.from('player_season_stats').select('season').eq('player_id',q('[data-person]').value)):[];if(t===token)setSeasons(rows);}catch(e){status.textContent=e.message;}finally{if(t===token)button.disabled=false;}};
   button.disabled=!list.length;
  }catch(e){status.textContent='Liste açılamadı: '+e.message;return;}
  button.onclick=async()=>{
   if(!canReportShare()||!allowed('roster'))return;
   const id=q('[data-person]').value,season=q('[data-season]').value,chosen=[...q('[data-parts]').querySelectorAll('input:checked')].map(x=>x.value);
   if(!id||!chosen.length){status.textContent='Oyuncu ve en az bir başlık seç.';return;}
   button.disabled=true;status.textContent='İçerik hazırlanıyor…';
   try{
    const player=(await unwrap(db.from('players').select('full_name,jersey_number,position,development_goal').eq('id',id)))[0];if(!player)throw Error('Oyuncu bulunamadı.');
    const f=v=>v==null||v===''?'—':String(v),lines=['MECİDİYE KARAHİSAR SPOR KULÜBÜ','OYUNCU DOSYASI · '+player.full_name,season,'Forma: '+f(player.jersey_number)+' · Mevki: '+f(player.position)];
    for(const key of chosen){
     const part=parts.find(x=>x[0]===key);if(!part||!allowed(part[2]))throw Error('Paylaşım yetkisi değişti.');
     lines.push('',part[1].toLocaleUpperCase('tr-TR'));
     if(key==='stats'){
      const r=(await unwrap(db.from('player_season_stats').select('*').eq('player_id',id).eq('season',season)))[0];
      if(!r){lines.push('Kayıt yok.');continue;}
      for(const [label,k] of [['Maç','matches'],['Gol','goals'],['Asist','assists'],['Yenilen gol','goals_conceded'],['Maçın adamı','man_of_match'],['Antrenman','attendance_matches'],['Antrenman golü','attendance_goals'],['Antrenman puanı','attendance_points']])lines.push(label+': '+f(r[k]));
      try{const o=await db.rpc('club_dashboard_totals',{p_season:season});if(!o.error&&o.data?.players?.[id]){const t=o.data.players[id];lines.push('Maç puanı ortalaması: '+f(t.average_rating)+' / 10','Katılım: '+f(t.participation_percent)+'%');}}catch{}
     }else if(key==='matches'){
      const rows=await allRows(()=>db.from('club_match_entries').select('id,match_date,opponent,our_score,opponent_score,player_entries').eq('season',season).is('cancelled_at',null).order('match_date',{ascending:false}).order('id'));
      let count=0;for(const m of rows){const x=(m.player_entries||[]).find(e=>e?.player_id===id&&e.played!==false);if(!x)continue;count++;lines.push(formatClubDate(m.match_date)+' · '+m.opponent+' · '+f(m.our_score)+'–'+f(m.opponent_score)+' · Gol '+f(x.goals)+' · Asist '+f(x.assists)+' · Yenilen gol '+f(x.goals_conceded)+' · Puan '+f(x.points)+' / 10 · Maçın adamı '+(x.man_of_match===true||Number(x.man_of_match)>0?'Evet':'Hayır'));}if(!count)lines.push('Maç kaydı yok.');
     }else if(key==='reports'){
      lines.push('Gelişim hedefi: '+f(player.development_goal));const rows=await allRows(()=>db.from('player_report_history').select('id,body,created_at,author_name').eq('player_id',id).is('deleted_at',null).order('created_at',{ascending:false}).order('id'));
      rows.forEach(x=>lines.push(date(x.created_at)+' · '+f(x.author_name)+'\n'+f(x.body)));if(!rows.length)lines.push('Rapor kaydı yok.');
     }else if(key==='penalties'){
      const rows=await unwrap(db.from('player_penalties').select('season,reason,given_on,total_matches,served_matches').eq('player_id',id).eq('cancelled',false).order('given_on',{ascending:false}));
      rows.forEach(x=>lines.push(formatClubDate(x.given_on)+' · '+f(x.season)+' · '+f(x.reason)+' · Ceza '+f(x.total_matches)+' maç'));if(!rows.length)lines.push('Ceza kaydı yok.');
     }else if(key==='leaves'){
      const rows=await unwrap(db.from('club_leave_periods').select('starts_on,ends_on,public_reason,person_name').eq('person_name',player.full_name).order('starts_on',{ascending:false}));
      rows.forEach(x=>lines.push(formatClubDate(x.starts_on)+' – '+formatClubDate(x.ends_on)+' · '+f(x.public_reason)));if(!rows.length)lines.push('İzin kaydı yok.');
     }else if(key==='awards'){
      const r=await db.rpc('club_read_season_awards',{p_player:id});if(r.error)throw r.error;const rows=(r.data?.awards||[]).filter(x=>x.mine===true);rows.forEach(x=>lines.push(f(x.season)+' · '+f(x.category||x.title||x.award_name)));if(!rows.length)lines.push('Ödül kaydı yok.');
     }
    }
    if(!d.isConnected||!canReportShare()||!allowed('roster'))return;
    status.textContent='Önizleme hazır.';openExport(null,player.full_name+' · Oyuncu dosyası',lines.join('\n'));
   }catch(e){status.textContent='Eksiksiz hazırlanamadı: '+e.message+' Yeniden dene.';}finally{button.disabled=false;}
  };
 }
 async function dossier(id,inlineHost=null,operationsOnly=false){
  if(!allowed('roster'))return;
  const d=inlineHost?inlineDossier(inlineHost,'OYUNCU BİLGİLERİ'):modal('OYUNCU YÖNETİMİ'),box=d.querySelector('.hub-content');box.textContent='YÜKLENİYOR…';
  try{const r=await db.from('players').select('id,full_name,jersey_number,position,group_name,status,management_role,birth_date,joined_at,join_year,performance_label,development_goal,responsible_manager,team_left_on,access_disabled').eq('id',id).is('archived_at',null).single();if(r.error)throw r.error;if(!d.isConnected||!allowed('roster'))return d.close();const p=r.data;
   d.classList.add('hub-dossier');
   d.querySelector('h2').textContent='Oyuncu dosyası';
   const back=d.querySelector('.hub-close');back.textContent=inlineHost?'DETAYLARI GİZLE':'‹ LİSTEYE DÖN';
   box.innerHTML=`<div class="hub-dossier-identity">
     <img src="güncel logo.jfif" alt="MKSK logosu" width="48" height="48"><h3>${esc(p.full_name)}</h3>
     <p>${[p.jersey_number,p.position?.toLocaleUpperCase('tr-TR')].filter(value=>value!=null&&value!=='').map(esc).join(' · ')}</p>
   </div>
   <section class="hub-season-overview">
     <label>Sezon<select class="hub-season"></select></label>
     <h3>Sezon özeti</h3><div class="hub-season-data" aria-live="polite"></div>
     <h3>Son 5 maçın puanı</h3><div class="hub-season-chart" aria-live="polite"></div>
     <h3>Maç geçmişi</h3><div class="hub-season-matches" aria-live="polite"></div>
   </section>
   <details open class="hub-profile-details" id="hub-info"><summary>Oyuncu bilgileri</summary>
     ${fields([['OYUNCU GRUBU',p.group_name],['PERFORMANS DURUMU',p.performance_label],['SORUMLU YÖNETİCİ',p.responsible_manager],['UYGULAMA ERİŞİMİ',p.access_disabled?'Kapalı':'Açık'],['DURUM',p.status],['YÖNETİM GÖREVİ',p.management_role],['DOĞUM TARİHİ',formatClubDate(p.birth_date)],['TAKIMA GİRİŞ',p.joined_at?formatClubDate(p.joined_at):p.join_year]])}
   </details>
   <div class="hub-actions"><button type="button" class="hub-edit">BİLGİLERİ DÜZENLE</button></div>
   <div class="hub-extras">
     <details open class="hub-stats-group"><summary>İstatistik ayrıntıları ve düzenleme</summary><div class="hub-actions"></div><div class="hub-season-detail"></div></details>
     <details open class="hub-invite-group"><summary>Davet ve Hesap</summary><div class="hub-actions"></div></details>
     <details open class="hub-discipline-group"><summary>İzin ve Disiplin</summary><div class="hub-actions"></div></details>
   </div>`;
   const actions=box.querySelector('.hub-actions');for(const [key,label,area] of [['match','İstatistik ve Puanı Düzenle','statistics'],['penalties','Ceza / Uyarı Ekle','penalties'],['discipline','Disiplin Sevki','penalties'],['leave','İzin Ver','leaves'],['messages','Mesaj Gönder','messages']]){if(!(allowed(area)||(key==='match'&&allowed('matches'))))continue;const b=document.createElement('button');b.type='button';b.textContent=label;b.dataset.hubAction=key;b.onclick=async()=>{b.disabled=true;try{await api.action?.(key,id,p.full_name);}catch(error){alert('İşlem açılamadı: '+error.message);}finally{b.disabled=false;}};const group=key==='match'?'.hub-stats-group':['penalties','discipline','leave'].includes(key)?'.hub-discipline-group':null;(group?box.querySelector(group+' .hub-actions'):actions).appendChild(b);}
   const invite=box.querySelector('.hub-invite-group'),discipline=box.querySelector('.hub-discipline-group');
   invite.hidden=!(allowed('roster')||allowed('links'));
   if(inlineHost){invite.open=false;box.querySelector('.hub-stats-group').open=false;}
   if(allowed('roster')||allowed('links'))api.mountInvite?.(invite.querySelector('.hub-actions'),id);
   discipline.hidden=!allowed('leaves')&&!allowed('penalties');
   async function editAcross(area){
    const cards=inlineHost?.closest('.hub-player-center')?.querySelectorAll('[data-card-player]');
    const players=cards?[...cards].map(c=>({id:c.dataset.cardPlayer,name:c.querySelector('h3')?.textContent||'OYUNCU'})): (await people()).map(p=>({id:p.id,name:p.full_name}));
    let current=id;
    while(current&&allowed('roster')){
      const result=await api.edit(current,area,{players});
      if(result?.navigate){current=result.navigate;area=undefined;continue;}
      if(result){d.close();if(!inlineHost)void dossier(current);}
      break;
    }
   }
   box.querySelector('.hub-edit').onclick=()=>void editAcross();
   if(api.canAssign?.(id)){const task=document.createElement('button');task.type='button';task.textContent='GÖREV VER';task.onclick=()=>void api.assign(id);actions.append(task);}
   if(api.dates&&allowed('roster')){const dates=document.createElement('button');dates.type='button';dates.textContent='İSİM / DOĞUM / GİRİŞ TARİHİNİ DÜZENLE';dates.onclick=async()=>{try{if(await api.dates(id)){d.close();if(!inlineHost)void dossier(id,null,operationsOnly);}}catch(error){alert('Açılamadı: '+error.message);}};actions.append(dates);}
   const reportDetails=document.createElement('details');reportDetails.className='hub-inline-report';reportDetails.innerHTML='<summary><span class="pc-report-heading">▥ AYLIK RAPORLARI</span><span class="pc-report-month">SEZON GENELİ ›</span></summary><div class="hub-inline-report-content"></div>';reportDetails.hidden=!allowed('analytics');box.querySelector('.hub-season-overview').after(reportDetails);const reportRoot=reportDetails.querySelector('div');reportDetails.ontoggle=()=>{if(reportDetails.open&&!reportRoot.children.length&&allowed('analytics'))void api.monthly?.(id,reportRoot,reportDetails.dataset.month||null);else if(!reportDetails.open)reportRoot.querySelector('.monthly-inline')?.close();};d.addEventListener('close',()=>reportRoot.querySelector('.monthly-inline')?.close(),{once:true});
   const monthly=document.createElement('button');monthly.type='button';monthly.textContent='AYLIK RAPORLARI';monthly.hidden=!allowed('analytics');monthly.onclick=()=>{reportDetails.open=true;reportDetails.scrollIntoView({block:'nearest'});};actions.append(monthly);
   const reports=document.createElement('button');reports.type='button';reports.textContent='RAPOR / HEDEF YAZ';reports.hidden=!allowed('reports');reports.onclick=()=>void editAcross('reports');actions.append(reports);
   const training=document.createElement('button');training.type='button';training.textContent='ANTRENMANI DÜZENLE';training.hidden=!allowed('training');training.onclick=()=>api.action?.('training',id,p.full_name);actions.append(training);
   const reload=document.createElement('button');reload.type='button';reload.textContent='DOSYAYI YENİLE';reload.onclick=()=>{d.close();void dossier(id,inlineHost,operationsOnly);};actions.append(reload);
   const note=document.createElement('p');note.className='hub-context-note';note.textContent='Bütün işlemler '+p.full_name+' için açılır. Alt pencereden dönünce bu dosya açık kalır.';actions.before(note);
   const danger=document.createElement('section');danger.className='hub-danger';danger.innerHTML='<h3>Takımdan çıkarma</h3><p>Oyuncu aktif listeden kaldırılır; geçmiş kayıtları korunur.</p><button type="button">TAKIMDAN ÇIKAR</button><p role="status"></p>';danger.hidden=!allowed('roster');box.append(danger);
   danger.querySelector('button').onclick=async event=>{if(!confirm(p.full_name+' takımdan çıkarılsın mı? Aktif listelerde görünmez. Silinen Oyuncular bölümünden geri alınabilir.'))return;const b=event.currentTarget;b.disabled=true;try{if(!allowed('roster'))throw Error('Oyuncu yönetimi yetkin kapalı.');const q=await db.rpc('club_archive_player',{target_player:id,restore_player:false});if(q.error)throw q.error;await api.changed?.();d.close();document.dispatchEvent(new Event('mksk-player-directory-refresh'));}catch(error){danger.querySelector('[role=status]').textContent='Çıkarılamadı: '+error.message;b.disabled=false;}};
   if(await api.canDismiss?.(id)){
    const dismiss=document.createElement('button');dismiss.type='button';dismiss.textContent='GÖREVDEN AL';dismiss.className='hub-manager-dismiss';
    dismiss.style.cssText='margin:6px 0 6px 8px;background:#943b50;color:white;-webkit-text-fill-color:white;border:1px solid #943b50;min-height:44px;border-radius:9px;padding:8px 12px;font-weight:700';
    const status=danger.querySelector('[role=status]');
    danger.querySelector('button').after(dismiss);
    dismiss.onclick=async()=>{
     if(!await api.canDismiss?.(id))return;
     if(!confirm(p.full_name+' görevden alınsın mı? Yönetici işlem yetkileri kapanır. Oyuncu takımda kalır.'))return;
     dismiss.disabled=true;
     try{
      const q=await db.rpc('club_dismiss_manager',{p_player:id});if(q.error)throw q.error;
      dismiss.remove();status.textContent='Görevden alındı. Yönetici yetkileri kapatıldı; oyuncu takımda kaldı.';
      document.dispatchEvent(new Event('mksk-player-directory-refresh'));
      try{await api.changed?.();}catch{/* The dismissal was already saved. */}
     }catch(error){status.textContent='Görevden alınamadı: '+(error.message||'Yeniden dene.');dismiss.disabled=false;}
    };
   }
   installDossierActions(d,p.full_name);
   if(canReportShare()){const share=document.createElement('button');share.type='button';share.dataset.reportShare='true';share.className='mksk-export-launch';share.textContent='OYUNCU DOSYASINI PAYLAŞ / İNDİR';share.onclick=()=>openPlayerShare(id);box.querySelector('.hub-dossier-identity').after(share);}
   const overview=box.querySelector('.hub-season-overview');
   const detail=box.querySelector('.hub-season-detail');
   overview.hidden=!allowed('statistics');
   detail.closest('details').hidden=!allowed('statistics')&&!allowed('matches');
   if(allowed('statistics')&&!operationsOnly){
     const season=overview.querySelector('select');
     const totals=overview.querySelector('.hub-season-data');
     const chart=overview.querySelector('.hub-season-chart');
     const history=overview.querySelector('.hub-season-matches');
     season.disabled=true;
     totals.textContent='Sezon istatistikleri yükleniyor…';
     try{
       const q=await db.from('player_season_stats')
         .select('season,matches,goals,assists,goals_conceded,man_of_match,points,attendance_matches,attendance_goals,attendance_points')
         .eq('player_id',id);
       if(q.error)throw q.error;
       const bySeason=new Map((q.data||[]).map(row=>[row.season,row]));
       const current=api.season();
       const seasons=[...new Set([current,...bySeason.keys()])].filter(Boolean).sort().reverse();
       season.replaceChildren(...seasons.map(value=>new Option(value+(value===current?' · Güncel sezon':''),value)));
       season.value=current;
       season.disabled=false;
       let request=0;
       async function drawSeason(){
         const version=++request,selected=season.value;
         let row=bySeason.get(selected);
         let overview=null;try{const o=await db.rpc('club_dashboard_totals',{p_season:selected});if(!o.error)overview=o.data;}catch{}if(version!==request||!d.open)return;
         const rating=overview?.players?.[id],avg=rating?.average_rating??null;if(!row&&rating)row={matches:0,goals:0,assists:0};const visibleGrades=box.querySelector('.hub-visible-grades');if(visibleGrades)visibleGrades.innerHTML=gradePairHtml(rating);
         totals.innerHTML=row?fields([['Maç',row.matches],['Gol',row.goals],['Asist',row.assists],['Yenilen Gol',row.goals_conceded??0],['Genel Başarı',rating?.percent==null?'—':rating.percent+'%'],['Son Maç Puanı',formatHubGrade(rating?.last_match_rating)],['Maç Puanı Ortalaması',formatHubGrade(rating?.average_rating)],['İlk sayılacak maç',rating?.join_first_match==null?'—':rating.join_first_match+'. maç'],['Giriş sonrası takım maçı',rating?.eligible_matches??'—'],['Kaçırdığı maç',rating?.missed_matches??'—'],['Katılım oranı',rating?.participation_percent==null?'—':Number(rating.participation_percent).toLocaleString('tr-TR',{maximumFractionDigits:1})+'%']]):'<p>Bu sezonda istatistik kaydı yok.</p>';
         if(rating?.participation_warning){const warning=document.createElement('p');warning.textContent=rating.participation_warning;totals.append(warning);}
         let shareMatches=[];if(row)totals.append(shareButton('OYUNCU İSTATİSTİKLERİ',()=>playerStatsText({...p,...row,...rating,full_name:p.full_name},selected,shareMatches)));
         detail.innerHTML=row?fields([['Yediği gol',row.goals_conceded],['Maçın adamı',row.man_of_match],['Antrenman',row.attendance_matches],['Antrenman golü',row.attendance_goals],['Antrenman puanı',row.attendance_points]]):'';
         chart.textContent='Puan grafiği yükleniyor…';
         history.textContent='Maç geçmişi yükleniyor…';
         try{
           const cards=await db.from('club_match_entries')
             .select('match_date,opponent,our_score,opponent_score,player_entries')
             .eq('season',selected).is('cancelled_at',null)
             .order('match_date',{ascending:false});
           if(cards.error)throw cards.error;
           if(version!==request||!d.open||!allowed('statistics'))return;
           const matches=[];
           for(const match of cards.data||[]){
             const entry=Array.isArray(match.player_entries)&&match.player_entries.find(item=>item?.player_id===id&&item.played!==false);
             if(entry)matches.push({match,entry});
           }
           shareMatches=matches;history.innerHTML=matches.length?matches.map(({match,entry})=>`<article class="hub-season-match" tabindex="-1">
             <div class="hub-season-match-head">
               <div><strong>${esc(match.opponent)}</strong><small>${esc(formatClubDate(match.match_date))} · Oynadı</small></div>
               <strong class="hub-season-match-score" aria-label="Takım skoru ${esc(match.our_score)}–${esc(match.opponent_score)}">${esc(match.our_score)}–${esc(match.opponent_score)}</strong>
             </div>
             <dl class="hub-match-performance">
               <div><dt>Gol</dt><dd>${esc(entry.goals)}</dd></div>
               <div><dt>Asist</dt><dd>${esc(entry.assists)}</dd></div>
               ${Number(entry.goals_conceded)>0?'<div><dt>Yenilen Gol</dt><dd>'+esc(entry.goals_conceded)+'</dd></div>':''}
               <div><dt>Puan</dt><dd>${entry.points==null||entry.points===''?'—':esc(entry.points)+' / 10'}</dd></div><div><dt>Maçın Adamı</dt><dd>${entry.man_of_match===true||Number(entry.man_of_match)>0?'EVET':'HAYIR'}</dd></div>
             </dl>
           </article>`).join(''):'<p>Bu sezonda oyuncuya ait maç kartı yok.</p>';
           if(inlineHost&&matches.length)history.innerHTML=compactMatchHistory(matches);
           if(inlineHost&&!reportDetails.open){const month=matches.map(x=>String(x.match.match_date||'').slice(0,7)).filter(x=>/^\d{4}-\d{2}$/.test(x)).sort().reverse()[0];if(month){reportDetails.dataset.month=month;reportDetails.querySelector('.pc-report-month').textContent=new Date(month+'-01T12:00:00').toLocaleDateString('tr-TR',{month:'long',year:'numeric'}).toLocaleUpperCase('tr-TR')+' ›';}}
           if(matches.length){
             const recent=matches.slice(0,5).reverse();chart.style.setProperty('--hub-chart-count',String(recent.length));
             chart.innerHTML='<div class="hub-chart-scale" aria-hidden="true"><span>10</span><span>5</span><span>0</span></div><div class="hub-chart-bars">'+recent.map(({match,entry},index)=>{
               const score=entry.points==null||entry.points===''?NaN:Number(entry.points);
               const rated=Number.isFinite(score)&&score>=0&&score<=10;
               const date=formatClubDate(match.match_date);
               const detail=rated?score.toLocaleString('tr-TR')+' / 10':'Puan girilmedi';
               return `<button type="button" data-match-index="${recent.length-1-index}" aria-label="${esc(match.opponent)} · ${esc(date)} · ${esc(detail)}">
                 <span class="hub-chart-track" aria-hidden="true">${rated?`<span class="hub-chart-bar" style="height:${score*10}%"></span>`:''}</span>
                 <span class="hub-chart-value">${rated?esc(score.toLocaleString('tr-TR')):'—'}</span>
                 <span class="hub-chart-date">${esc(date)}</span>
               </button>`;
             }).join('')+'</div>';
             const cards=history.querySelectorAll('.hub-season-match');
             chart.querySelectorAll('button').forEach(button=>button.onclick=()=>{
               const card=cards[Number(button.dataset.matchIndex)];
               card.focus({preventScroll:true});
               card.scrollIntoView({block:'center'});
             });
           }else{
             chart.textContent='Bu sezonda grafik için maç kaydı yok.';
           }
         }catch(error){
           if(version===request&&d.open){
             chart.textContent='Puan grafiği yüklenemedi.';
             history.textContent='Maç geçmişi yüklenemedi.';
           }
         }
       }
       const refreshScore=async event=>{if(event.detail?.id!==id||!d.open)return;const result=await db.from('player_season_stats').select('*').eq('player_id',id).eq('season',event.detail.season).maybeSingle();if(!result.error&&result.data)bySeason.set(event.detail.season,result.data);if(d.open)void drawSeason();};window.addEventListener('mksk-player-score-changed',refreshScore);d.addEventListener('close',()=>window.removeEventListener('mksk-player-score-changed',refreshScore),{once:true});
       season.onchange=drawSeason;
       void drawSeason();
     }catch(error){
       totals.textContent='Sezon istatistikleri yüklenemedi.';
       chart.textContent='Puan grafiği yüklenemedi.';
     }
   }
   const extra=box.querySelector('.hub-extras');
   async function section(title,area,load,render){if(!allowed(area))return;const part=document.createElement('details');part.innerHTML='<summary>'+esc(title)+'</summary><div>Yükleniyor…</div>';((area==='leaves'||area==='penalties')?discipline:extra).appendChild(part);part.ontoggle=async()=>{if(!part.open||part.dataset.loaded)return;part.dataset.loaded='1';try{if(!allowed(area))throw Error('Bu alanın yetkisi kapalı.');const data=await load();if(!d.isConnected||!allowed(area))return;part.querySelector('div').innerHTML=render(data)||'<p>Kayıt yok.</p>';}catch(e){part.dataset.loaded='';part.querySelector('div').textContent='Açılamadı: '+e.message;}};part.open=true;}
   await section('GELİŞİM / YÖNETİM RAPORLARI','reports',async()=>{const q=await db.from('player_report_history').select('body,created_at,author_name').eq('player_id',id).is('deleted_at',null).order('created_at',{ascending:false}).limit(100);if(q.error)throw q.error;return q.data;},rows=>'<p>GELİŞİM HEDEFİ: '+esc(p.development_goal)+'</p>'+rows.map(x=>'<article><small>'+esc(date(x.created_at))+' · '+esc(x.author_name)+'</small><p>'+esc(x.body)+'</p></article>').join(''));
   await section('CEZA GEÇMİŞİ','penalties',async()=>{const q=await db.from('player_penalties').select('id,season,reason,given_on,total_matches,served_matches').eq('player_id',id).eq('cancelled',false).order('given_on',{ascending:false});if(q.error)throw q.error;const service=await db.rpc('club_penalty_service',{p_season:null,p_player:id});if(service.error)throw service.error;return (q.data||[]).map(p=>({...p,auto_count:(service.data||[]).filter(m=>m.penalty_id===p.id).length}));},rows=>rows.map(x=>'<article><strong>'+esc(x.season)+' · '+esc(x.reason)+'</strong><p>'+esc(formatClubDate(x.given_on))+' · KALAN: '+Math.max(0,x.total_matches-(x.served_matches||[]).length-(x.auto_count||0))+' MAÇ</p></article>').join(''));
   await section('İZİN GEÇMİŞİ','leaves',async()=>{const q=await db.from('club_leave_periods').select('person_name,starts_on,ends_on,public_reason,enabled');if(q.error)throw q.error;return q.data.filter(x=>norm(x.person_name)===norm(p.full_name));},rows=>rows.map(x=>'<article><strong>'+esc(formatClubDate(x.starts_on))+' — '+esc(formatClubDate(x.ends_on))+'</strong><p>'+esc(x.public_reason||'İzin nedeni belirtilmedi')+'</p></article>').join(''));
   await section('UYARILAR','penalties',async()=>{const q=await db.rpc('club_warnings',{p_action:'list',p_data:{season:api.season(),player_id:id}});if(q.error)throw q.error;return(q.data.items||[]).filter(x=>x.player_id===id);},rows=>rows.map(x=>'<article><strong>'+esc(formatClubDate(x.given_on))+'</strong><p>'+esc(x.reason)+'</p></article>').join(''));
   // The award RPC enforces its own access rules and returns explicit player identities.
   await section('BAŞARILAR / SEZON ÖDÜLLERİ','archives',async()=>{const q=await db.rpc('club_read_season_awards',{p_player:id});if(q.error)throw q.error;return (q.data.awards||[]).filter(a=>a.mine===true);},rows=>rows.map(x=>'<article><strong>'+esc(x.season)+'</strong><p>'+esc(x.category||x.title||x.award_name)+'</p></article>').join(''));
   if(inlineHost&&d.isConnected){arrangeInlineCard(d,box,p);if(operationsOnly){
    box.querySelectorAll('.pc-inline-matches,.hub-inline-report,.pc-inline-chart,.hub-season-overview').forEach(n=>n.hidden=true);
    d._actionSheet?.querySelectorAll('.hub-sheet-buttons > button').forEach(b=>{if(b.textContent.trim()==='AYLIK RAPORLARI')b.hidden=true;});
    const actions=box.querySelector('.pc-center-actions');if(actions){[...actions.querySelectorAll('button')].filter(b=>['RAPOR / HEDEF','ANTRENMAN'].includes(b.textContent.trim())).forEach(b=>b.hidden=true);}
   }}
  }catch(e){if(d.isConnected)box.textContent='DOSYA AÇILAMADI: '+e.message;}
  return d;
 }
 // Only public status labels are displayed. Private leave reasons are never requested.
 async function attachDirectoryStatuses(players){
  if(document.documentElement.dataset.mkskPlayerList!=='compact')return;
  const today=new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Istanbul'});
  const result=await Promise.allSettled([
   db.from('club_leave_periods').select('person_name,starts_on,ends_on').eq('enabled',true).lte('starts_on',today).gte('ends_on',today),
   allowed('penalties')?db.from('player_penalties').select('id,player_id,total_matches,served_matches').eq('cancelled',false):Promise.resolve(null),
   allowed('penalties')?db.rpc('club_penalty_service',{p_season:null,p_player:null}):Promise.resolve(null)
  ]);
  const data=i=>result[i].status==='fulfilled'&&!result[i].value?.error?(result[i].value?.data||[]):[];
  const leaves=data(0),penalties=data(1),service=data(2),counts=new Map();
  service.forEach(x=>counts.set(x.penalty_id,(counts.get(x.penalty_id)||0)+1));
  const remaining=new Map();
  penalties.forEach(x=>{const n=Math.max(0,Number(x.total_matches||0)-(x.served_matches||[]).length-(counts.get(x.id)||0));if(n)remaining.set(x.player_id,(remaining.get(x.player_id)||0)+n);});
  players.forEach(p=>{p._directoryLeave=leaves.some(l=>norm(l.person_name).trim()===norm(p.full_name).trim());p._directoryPenalty=remaining.get(p.id)||0;});
 }
 function directoryStatusTags(p){
  if(document.documentElement.dataset.mkskPlayerList!=='compact')return '';
  const s=norm(p.status),tags=[];
  if(p._directoryLeave||/izinli/.test(s))tags.push(['leave','İZİNLİ']);
  if(/sakat|injur/.test(s))tags.push(['injured','SAKAT']);
  if(p._directoryPenalty||/cezali|ceza/.test(s))tags.push(['banned',p._directoryPenalty?'CEZALI · '+p._directoryPenalty+' MAÇ':'CEZALI']);
  if(!tags.length&&/aktif|active/.test(s))tags.push(['active','AKTİF']);
  return tags.length?'<div class="pc-status-tags">'+tags.map(([kind,label])=>'<span class="pc-status-'+kind+'">'+esc(label)+'</span>').join('')+'</div>':'';
 }
 function directoryCardHtml(p,stats,overview){
  const html=playerCardHtml(p,stats,overview),tags=directoryStatusTags(p);
  return tags?html.replace('</p></div>', '</p>'+tags+'</div>'):html;
 }
 async function openDirectory(initial='active',focusId=null,operationsOnly=false){
  if(!allowed('roster'))return;
  const existing=document.querySelector('.hub-player-center[open]');if(existing){if(existing.dataset.operationsOnly!==String(operationsOnly))existing.close();else{if(focusId)void existing._focusPlayer?.(focusId);return existing.focus();}}
  const d=modal('OYUNCULAR'),box=d.querySelector('.hub-content');d.classList.add('hub-player-center');d.dataset.operationsOnly=String(operationsOnly);d.setAttribute('aria-label','Oyuncular');const title=d.querySelector('h2');title.outerHTML='<div class="pc-list-brand"><img src="güncel logo.jfif" alt="MKSK logosu"><span><strong>MKSK 2008</strong><small>'+(operationsOnly?'OYUNCU İŞLEMLERİ':'OYUNCULAR')+'</small></span></div>';d.querySelector('.hub-close').textContent='×';d.querySelector('.hub-close').setAttribute('aria-label','Oyuncu listesini kapat');
  box.innerHTML='<p class="pc-sr-only">'+(operationsOnly?'Oyuncunu seç ve yalnızca oyuncu işlemlerini aç.':'Oyuncular alt alta. Kartı açınca maçlar, raporlar ve diğer bilgiler görünür.')+'</p><div class="hub-center-toolbar"><label><span class="pc-sr-only">İsim / forma numarası ara</span><input class="hub-center-search" type="search" placeholder="İsim veya forma numarası ara" autocomplete="off"></label><button type="button" class="hub-center-refresh" aria-label="Oyuncuları yenile">↻</button></div><details class="pc-list-options"><summary>Liste seçenekleri</summary><nav class="hub-center-tabs" aria-label="Oyuncu listesi"><button type="button" data-center="active">OYUNCULAR</button>'+(api.owner()?'<button type="button" data-center="archived">TAKIMDAN ÇIKARILAN OYUNCULAR</button>':'')+'</nav></details><p class="hub-center-status" role="status"></p><div class="hub-person-list"></div>';

  const nav=document.createElement('nav');nav.className='pc-list-bottom';nav.setAttribute('aria-label','Oyuncu ekranı gezinmesi');
  const navIcons={home:'<path d="m3 10 9-7 9 7v10H3Z"/><path d="M9 20v-7h6v7"/>',players:'<circle cx="9" cy="7" r="3"/><path d="M3 21v-3a6 6 0 0 1 12 0v3M16 4a3 3 0 0 1 0 6M17 13a5 5 0 0 1 4 5v3"/>',actions:'<path d="M8 4H4v17h16V9M8 2h8v5H8Z"/><path d="m11 16 8-8 3 3-8 8-4 1Z"/>',messages:'<path d="M21 16H8l-5 4V4h18Z"/>',menu:'<path d="M3 6h18M3 12h18M3 18h18"/>'};
  const defs=[['home','ANA SAYFA','⌂'],['players','OYUNCULAR','♙'],['actions','MAÇ İŞLE','▤'],['messages','MESAJLAR','▱'],['menu','MENÜ','☰']];
  defs.forEach(([key,label,icon])=>{if(key==='messages'&&!allowed('messages'))return;const b=document.createElement('button');b.type='button';b.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+navIcons[key]+'</svg><small>'+label+'</small>';if(key==='players')b.setAttribute('aria-current','page');b.onclick=()=>{if(key==='players'){box.scrollTop=0;return;}const target=document.querySelector('#easy-bottom [data-easy-tab="'+key+'"]');if(target){d.addEventListener('close',()=>target.click(),{once:true});d.close();}};nav.append(b);});d.append(nav);

  let focusedId=null,listScroll=0;let overview=null;const expandedIds=new Set();let rows=[],mode=initial==='archived'&&api.owner()?'archived':'active',request=0;
  const status=box.querySelector('.hub-center-status'),search=box.querySelector('input'),list=box.querySelector('.hub-person-list');

  const tools=document.createElement('aside');tools.className='pc-scroll-actions';tools.hidden=true;tools.innerHTML='<button type="button" data-card-top>↑ KARTA DÖN</button><button type="button" data-card-tools>İŞLEMLER <small></small></button>';nav.before(tools);
  const back=document.createElement('button');back.type='button';back.className='pc-list-return';back.textContent='← OYUNCU LİSTESİ';back.hidden=true;box.querySelector('.hub-center-toolbar').after(back);
  const switcher=document.createElement('nav');switcher.className='pc-player-switcher';switcher.hidden=true;switcher.setAttribute('aria-label','Oyuncular arasında geçiş');back.after(switcher);
  function movePlayer(direction){
   const cards=[...list.querySelectorAll('[data-card-player]')],i=cards.findIndex(c=>c.dataset.cardPlayer===focusedId),target=cards[i+direction];
   if(i<0||!target)return;
   focusCard(target.dataset.cardPlayer);target.querySelector('.pc-details').open=true;
  }
  function drawSwitcher(){
   const cards=[...list.querySelectorAll('[data-card-player]')],i=cards.findIndex(c=>c.dataset.cardPlayer===focusedId);
   switcher.hidden=i<0;switcher.replaceChildren();if(i<0)return;
   const make=(direction,label)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.disabled=!cards[i+direction];b.onclick=()=>movePlayer(direction);return b;};
   const count=document.createElement('span');count.textContent=(i+1)+' / '+cards.length;count.setAttribute('aria-live','polite');
   switcher.append(make(-1,'← ÖNCEKİ'),count,make(1,'SONRAKİ →'));
  }
  function focusCard(id){if(!focusedId)listScroll=box.scrollTop;focusedId=id;expandedIds.clear();expandedIds.add(id);back.hidden=false;list.querySelectorAll('[data-card-player]').forEach(c=>{const own=c.dataset.cardPlayer===id;c.hidden=!own;if(!own){c.querySelector('.pc-details').open=false;c.querySelector('.pc-detail-content')._dispose?.();}});visibleCard=[...list.querySelectorAll('[data-card-player]')].find(c=>c.dataset.cardPlayer===id)||null;box.scrollTop=0;drawSwitcher();}
  function leaveCard(){focusedId=null;expandedIds.clear();back.hidden=true;list.querySelectorAll('[data-card-player]').forEach(c=>{c.hidden=false;c.querySelector('.pc-details').open=false;c.querySelector('.pc-detail-content')._dispose?.();});visibleCard=null;tools.hidden=true;switcher.hidden=true;box.scrollTop=listScroll;}
  back.onclick=leaveCard;
  let visibleCard=null,actionFrame=0;
  function updateTools(){actionFrame=0;if(!d.open)return;const bounds=box.getBoundingClientRect(),bar=box.querySelector('.hub-center-toolbar')?.getBoundingClientRect();const candidates=[...list.querySelectorAll('[data-card-player]')].filter(c=>c.querySelector('.pc-details').open&&c.getBoundingClientRect().bottom>bounds.top+60&&c.getBoundingClientRect().top<bounds.bottom);visibleCard=focusedId?[...list.querySelectorAll('[data-card-player]')].find(c=>c.dataset.cardPlayer===focusedId)||null:null;
   const identity=visibleCard?.querySelector('.pc-identity');tools.hidden=!identity||identity.getBoundingClientRect().bottom>Math.max(bounds.top,bar?.bottom||bounds.top);if(!tools.hidden){tools.querySelector('small').textContent=visibleCard.querySelector('h3').textContent;const cards=[...list.querySelectorAll('[data-card-player]')],i=cards.indexOf(visibleCard);bottomNav.children[0].disabled=i<=0;bottomNav.children[1].disabled=i<0||i>=cards.length-1;}
  }
  function scheduleTools(){if(!actionFrame)actionFrame=requestAnimationFrame(updateTools);}
  box.addEventListener('scroll',scheduleTools,{passive:true});list.addEventListener('toggle',event=>{const card=event.target.closest('[data-card-player]');if(card?.querySelector('.pc-details').open)visibleCard=card;scheduleTools();},true);
  const bottomNav=document.createElement('div');bottomNav.className='pc-player-switcher-bottom';bottomNav.innerHTML='<button type="button">← ÖNCEKİ</button><button type="button">SONRAKİ →</button>';tools.append(bottomNav);
  bottomNav.children[0].onclick=()=>movePlayer(-1);bottomNav.children[1].onclick=()=>movePlayer(1);
  tools.querySelector('[data-card-top]').onclick=()=>visibleCard?.scrollIntoView({block:'start'});
  tools.querySelector('[data-card-tools]').onclick=()=>visibleCard?.querySelector('.pc-actions').click();
  d.addEventListener('close',()=>cancelAnimationFrame(actionFrame),{once:true});

  async function load(){
   const token=++request;status.textContent='Oyuncular yükleniyor…';list.querySelectorAll('.pc-detail-content').forEach(n=>n._dispose?.());list.replaceChildren();
   try{
    if(!allowed('roster')||mode==='archived'&&!api.owner())throw Error('Bu liste için yetkin yok.');
    const all=[];for(let n=0;;n+=500){
     let q=db.from('players').select('id,full_name,jersey_number,position,group_name,status,archived_at,access_disabled,team_left_on'+(allowed('statistics')&&!operationsOnly?',player_season_stats(season,matches,goals,assists,man_of_match,goals_conceded)':''));
     q=mode==='archived'?q.not('archived_at','is',null).eq('hidden_from_deleted_list',false):q.is('archived_at',null).is('team_left_on',null);
     const r=await q.order('id').range(n,n+499);if(r.error)throw r.error;all.push(...r.data);if(r.data.length<500)break;
    }
    if(allowed('statistics')&&!operationsOnly){const totals=await db.rpc('club_dashboard_totals',{p_season:api.season()});overview=totals.error?null:totals.data;}else overview=null;
    await attachDirectoryStatuses(all);
    if(token!==request||!d.open)return;rows=prioritizeClubPlayers(all);draw();
   }catch(error){if(token===request&&d.open)status.textContent='Liste açılamadı: '+error.message;}
  }
  function draw(){
   const term=norm(search.value).trim(),shown=rows.filter(p=>norm(p.full_name+' '+(p.jersey_number??'')).includes(term));
   box.querySelectorAll('[data-center]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.center===mode)));
   status.textContent=shown.length+' / '+rows.length+' OYUNCU';

   list.querySelectorAll('.pc-detail-content').forEach(n=>n._dispose?.());
   list.innerHTML=shown.map(p=>{
    if(mode==='archived')return '<article class="hub-center-person"><strong>'+esc(p.full_name)+'</strong><p>Silinme: '+esc(date(p.archived_at))+'</p><button type="button" data-restore="'+esc(p.id)+'">GERİ AL</button></article>';
    const stats=(p.player_season_stats||[]).find(row=>row.season===api.season())||{season:api.season()};
    return '<article class="pc-card" data-card-player="'+esc(p.id)+'">'+directoryCardHtml(p,stats,overview)+'<details class="pc-details" '+(expandedIds.has(p.id)?'open':'')+'><summary>İŞLEMLERİ AÇ</summary><div class="pc-detail-content"></div></details></article>';
   }).join('')||'<p>Bu aramaya uygun oyuncu yok.</p>';
   void paintCardShirts(list);scheduleTools();
   list.querySelectorAll('[data-card-player]').forEach(card=>{
    const id=card.dataset.cardPlayer,details=card.querySelector('.pc-details'),host=card.querySelector('.pc-detail-content');let pending=null;
    if(operationsOnly)card.querySelectorAll('.pc-metrics,.pc-additional,.pc-season-caption').forEach(n=>n.hidden=true);else if(!allowed('statistics')){card.querySelector('.pc-metrics').hidden=true;card.querySelector('.pc-additional').hidden=true;}
    async function ensure(){const current=host.querySelector('.hub-inline-dossier');if(current?.querySelector('.hub-dossier-action-bar'))return current;if(!pending)pending=dossier(id,host,operationsOnly);await pending;return host.querySelector('.hub-inline-dossier');}
    details.ontoggle=()=>{details.querySelector('summary').textContent=details.open?'DETAYLARI GİZLE':'DETAYLARI GÖSTER';if(details.open){focusCard(id);void ensure();}else{expandedIds.delete(id);host._dispose?.();pending=null;if(focusedId===id)leaveCard();}};
    card.querySelector('.pc-actions').onclick=async()=>{details.open=true;focusCard(id);const own=await ensure();if(operationsOnly)host.querySelector('.pc-center-actions')?.scrollIntoView({block:'nearest'});else if(own?.open&&details.open)own.querySelector('.hub-dossier-action-bar button')?.click();};
    if(details.open){if(focusedId&&focusedId!==id)details.open=false;else{focusCard(id);void ensure();}}
   });
   list.querySelectorAll('[data-restore]').forEach(b=>b.onclick=async()=>{const p=rows.find(x=>x.id===b.dataset.restore);if(!confirm(p.full_name+' geri alınsın mı? Yönetici yetkileri otomatik açılmaz.'))return;b.disabled=true;try{if(!api.owner())throw Error('Ana yönetici yetkisi gerekiyor.');const r=await db.rpc('club_archive_player',{target_player:p.id,restore_player:true});if(r.error)throw r.error;await api.changed?.();await load();}catch(error){status.textContent='Geri alınamadı: '+error.message;b.disabled=false;}});
  }
  search.oninput=()=>{leaveCard();draw();};box.querySelector('.hub-center-refresh').onclick=load;box.querySelectorAll('[data-center]').forEach(b=>b.onclick=()=>{leaveCard();mode=b.dataset.center;void load();});
  const refresh=async event=>{if(!d.open)return;await load();if(d.open&&event.detail?.id)await d._focusPlayer(event.detail.id);};document.addEventListener('mksk-player-directory-refresh',refresh);window.addEventListener('mksk-player-score-changed',refresh);
  d.addEventListener('close',()=>{request++;list.querySelectorAll('.pc-detail-content').forEach(n=>n._dispose?.());document.removeEventListener('mksk-player-directory-refresh',refresh);window.removeEventListener('mksk-player-score-changed',refresh);},{once:true});

  d._focusPlayer=async id=>{if(mode!=='active'){mode='active';await load();}if(!d.open)return;search.value='';draw();const card=[...list.querySelectorAll('[data-card-player]')].find(c=>c.dataset.cardPlayer===id);if(card){card.querySelector('.pc-details').open=true;card.scrollIntoView({block:'start'});}else status.textContent='Oyuncu aktif listede bulunamadı.';};
  await load();if(focusId)await d._focusPlayer(focusId);
 }
 async function orderDialog(){if(!check()||!api.owner())return;const d=modal('TAKIM LİSTESİNİN SIRASI'),box=d.querySelector('.hub-content');box.textContent='YÜKLENİYOR…';try{const response=await db.rpc('club_roster_order',{p_action:'get'});if(response.error)throw response.error;let revision=response.data.revision;let rows=sortRosterPlayers(await people(),response.data.ids||[]),dirty=false;
   const draw=()=>{box.innerHTML='<p>RAHMAN İSMAİL BENEK EN ÜSTTE SABİT. OYUNCULARI KENDİ MEVKİ GRUPLARINDA TAŞI.</p><div class="hub-order-list">'+rows.map((p,i)=>{const fixed=norm(p.full_name)==='rahman ismail benek',up=i>0&&rosterGroup(rows[i-1])===rosterGroup(p)&&norm(rows[i-1].full_name)!=='rahman ismail benek',down=i<rows.length-1&&rosterGroup(rows[i+1])===rosterGroup(p);return '<article><strong>'+esc(p.full_name)+'</strong><small>'+esc(rosterGroup(p))+'</small>'+(!fixed?'<button type="button" data-move="-1" data-index="'+i+'" '+(!up?'disabled':'')+' aria-label="'+esc(p.full_name)+' yukarı">↑ YUKARI</button><button type="button" data-move="1" data-index="'+i+'" '+(!down?'disabled':'')+' aria-label="'+esc(p.full_name)+' aşağı">↓ AŞAĞI</button>':'<small>SABİT</small>')+'</article>';}).join('')+'</div><footer><button type="button" class="hub-save" '+(!dirty?'disabled':'')+'>SIRALAMAYI KAYDET</button><p role="status">'+(dirty?'DEĞİŞİKLİKLER HENÜZ KAYDEDİLMEDİ':'')+'</p></footer>';
   box.querySelectorAll('[data-move]').forEach(b=>b.onclick=()=>{const i=Number(b.dataset.index),j=i+Number(b.dataset.move);[rows[i],rows[j]]=[rows[j],rows[i]];dirty=true;draw();});box.querySelector('.hub-save').onclick=async e=>{if(saving)return;e.target.disabled=true;saving=true;try{if(!api.owner())throw Error('Sıralama yetkin kapatıldı.');const r=await db.rpc('club_roster_order',{p_action:'save',p_ids:rows.map(p=>p.id),p_revision:revision});if(r.error)throw r.error;revision=r.data.revision;dirty=false;box.querySelector('[role=status]').textContent='SIRALAMA KAYDEDİLDİ. YENİ PAYLAŞILAN LİSTEDE KULLANILACAK.';}catch(err){box.querySelector('[role=status]').textContent='KAYDEDİLEMEDİ: '+err.message;e.target.disabled=false;}finally{saving=false;}};};
   d.oncancel=e=>{if(saving||dirty&&!confirm('Kaydedilmemiş sıralama değişikliklerinden vazgeçilsin mi?'))e.preventDefault();};d.querySelector('.hub-close').onclick=()=>{if(!saving&&(!dirty||confirm('Kaydetmeden kapatılsın mı?')))d.close();};draw();
  }catch(e){box.textContent='SIRALAMA AÇILAMADI: '+e.message;}}
 async function readers(batch){if(!allowed('messages'))return;const d=modal('KİM OKUDU?'),box=d.querySelector('.hub-content');box.textContent='YÜKLENİYOR…';try{const r=await db.rpc('club_message_readers',{p_batch:batch});if(r.error)throw r.error;if(!d.isConnected||!allowed('messages'))return d.close();const rows=r.data.rows||[];box.innerHTML='<p>Mesajın gönderildiği alıcılar gösterilir. Sonradan eklenen oyuncular bu listeye eklenmez.</p><label>AD ARA<input type="search"></label><div class="hub-reader-lists"></div><button type="button" class="hub-refresh">YENİLE</button>';const draw=()=>{const q=norm(box.querySelector('input').value),all=rows.filter(x=>norm(x.name).includes(q));box.querySelector('.hub-reader-lists').innerHTML=[true,false].map(read=>'<section><h3>'+(read?'OKUYANLAR':'HENÜZ OKUMAYANLAR')+' · '+rows.filter(x=>!!x.read_at===read).length+' KİŞİ</h3>'+all.filter(x=>!!x.read_at===read).map(x=>'<article><strong>'+esc(x.name)+'</strong><small>'+esc(x.read_at?date(x.read_at):'Henüz OKUDUM demedi')+'</small></article>').join('')+'</section>').join('');};box.querySelector('input').oninput=draw;box.querySelector('.hub-refresh').onclick=()=>{d.close();readers(batch);};draw();}catch(e){box.textContent='OKUNMA LİSTESİ AÇILAMADI: '+e.message;}}

 async function matches(){if(api.matches)return api.matches();if(!allowed('matches')&&!allowed('statistics'))return;const d=modal('MAÇ KARTLARI'),box=d.querySelector('.hub-content');box.textContent='YÜKLENİYOR…';try{const r=await db.from('club_match_entries').select('id,match_date,opponent,our_score,opponent_score,player_entries,cancelled_at').eq('season',api.season()).is('cancelled_at',null).order('match_date',{ascending:false}).limit(100);if(r.error)throw r.error;const players=await people(),names=new Map(players.map(p=>[p.id,p.full_name]));if(!d.isConnected)return;box.innerHTML='<p>'+esc(api.season())+' · SON 100 KAYITLI MAÇ. SEZON TOPLAMLARININ AYRI MAÇ DETAYI OLMAYABİLİR.</p>'+r.data.map(m=>'<details class="hub-match-card"><summary>'+esc(formatClubDate(m.match_date))+' · '+esc(m.opponent)+' · '+m.our_score+'–'+m.opponent_score+'</summary><p>'+ (m.our_score>m.opponent_score?'GALİBİYET':m.our_score<m.opponent_score?'MAĞLUBİYET':'BERABERLİK')+'</p>'+(m.player_entries||[]).map(p=>'<article><strong>'+esc(names.get(p.player_id)||'ARŞİVLENMİŞ OYUNCU')+'</strong><p>GOL: '+esc(p.goals??0)+' · ASİST: '+esc(p.assists??0)+' · PUAN: '+esc(p.points??'GİRİLMEDİ')+'</p></article>').join('')+'</details>').join('');if(!r.data.length)box.innerHTML+='<p>BU SEZONDA AYRI MAÇ KAYDI YOK.</p>';}catch(e){box.textContent='AÇILAMADI: '+e.message;}}
 function setup(){const nav=document.getElementById('dashboard-nav');if(!nav)return;let launch=nav.querySelector('.hub-directory');if(!launch){launch=document.createElement('button');launch.type='button';launch.className='hub-directory';launch.dataset.page='player_files';launch.textContent='OYUNCU YÖNETİMİ';launch.onclick=openDirectory;nav.appendChild(launch);}launch.hidden=!allowed('roster');let order=nav.querySelector('.hub-order');if(!order){order=document.createElement('button');order.type='button';order.className='hub-order';order.dataset.page='roster_order';order.textContent='LİSTE SIRALAMASI';order.onclick=orderDialog;nav.appendChild(order);}order.hidden=!check()||!api.owner();
  let cards=nav.querySelector('.hub-matches');if(!cards){cards=document.createElement('button');cards.type='button';cards.className='hub-matches';cards.dataset.page='match_cards';cards.textContent='MAÇ KARTLARI';cards.onclick=matches;nav.appendChild(cards);}cards.hidden=!allowed('matches')&&!allowed('statistics');
  document.querySelectorAll('.hub-home-matches').forEach(b=>b.remove());
  document.querySelectorAll('#roster-list .name-row[data-player]').forEach(row=>{if(row.querySelector('.hub-file-button'))return;const b=document.createElement('button');b.type='button';b.className='hub-file-button';b.textContent='OYUNCU DOSYASI';b.onclick=e=>{e.stopPropagation();openDirectory('active',row.dataset.player);};(row.querySelector('.name-actions')||row).appendChild(b);});
  document.querySelectorAll('[data-recall]').forEach(recall=>{if(recall.parentElement.querySelector('.hub-readers'))return;const b=document.createElement('button');b.type='button';b.className='hub-readers';b.textContent='KİM OKUDU?';b.onclick=()=>readers(recall.dataset.recall);recall.after(b);});
 }
 let queued=false;new MutationObserver(()=>{if(!queued){queued=true;requestAnimationFrame(()=>{queued=false;setup();});}}).observe(document.body,{childList:true,subtree:true});setup();
 return {openPlayerShare,dossier:id=>openDirectory('active',id),orderDialog,readers,matches,openDirectory};
}
