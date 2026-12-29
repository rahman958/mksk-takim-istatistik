import {createSystemAssistant} from './assistant-system.js?v=20261229-system-2';
import {createAssistantExtensions} from './assistant-extended.js?v=20261229-extended-1';
import {createMenuAssistant} from './assistant-menu.js?v=20261229-menu-1';
import {installClubAssistant} from './club-assistant.js?v=20261229-menu-1';
import {installPlayerNameCase} from './player-name-case.js?v=20261229-sync-1';
import {installMonthlyPopup} from './monthly-popup.js?v=20261228-popup-1';
import {openSmartAlerts,warmSmartAlerts,invalidateSmartAlerts} from './smart-alerts.js?v=20261228-alert-access-1';
import {syncReportShare} from './report-share-policy.js?v=20261228-permission-1';
import {openSeasonFinalReport} from './season-final-report.js?v=20261228-share-permission-1';
import {mountMenuLayouts} from './menu-layout.js?v=20261228-stable-1';
import {installExportTools} from './report-export.js?v=20261228-share-permission-1';
import {openClubPlanning,planningModes} from './club-planning.js?v=20261227-records-1';
import {openDataControl} from './data-control.js?v=20261228-scope-1';
import {openPlayerMatchHistory} from './player-match-history.js?v=20261228-share-permission-1';
import {installCelebrationDisplay,openCelebrationComposer,openCelebrationHistory} from './celebrations.js?v=20261225-celebration-dates-2';
import {mountApplicationLink} from './app-link.js?v=20261225-linked-1';
import {openControlList,syncControlBanner,openOverdueTask} from './manager-control-list.js?v=20261228-task-open-1';
import {openMonthlyArchive} from './monthly-archive.js?v=20261228-screen-1';
import {openPurgeBin} from './purge-center.js?v=20261224-bulk-purge-1';
import { initDefenseCenter } from './defense-center.js?v=20261228-stable-1';
import './player-picker.js?v=20261130-selection-1';
import {openOfficialLetters,installOfficialLetterDelivery} from './official-letters.js?v=20261228-stable-1';
import {gradePairHtml,formatMatchGrade,winStreakValue,winStreakNote,resultStreakText} from './score-summary.js?v=20261130-result-series-1';
import {openClubRules} from './club-rules.js?v=20261128-club-rules-1';
import {installDialogScrollGuards} from './dialog-scroll.js?v=20261227-stable-1';
import {initSelfPlayerCard} from './player-card.js?v=20261227-participation-1';
import {openVisualCenter} from './visual-center.js?v=20261229-assistant-routes-1';
import {openCenteredSection,installCenteredStyle,positiveLeaders} from './centered-flow.js?v=20261124-centered-content-2';
import {openLiveMatch} from './live-match.js?v=20261229-system-1';
import {readTacticDuty,renderTacticDuty} from './tactic-duty.js?v=20261117-player-tactic-1';
import { formatClubDate } from './club-date.js?v=20261114-date-format-1';
import { installPlayerNotifications } from './player-notifications.js?v=20261228-ack-1';
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { drawRosterImage, drawPlayerListImage, prioritizeClubPlayers, clubPlayerPriority } from './roster-export.js?v=20261123-general-score-1';
import { initPlayerHub } from './player-hub.js?v=20261228-manager-delegate-1';
import { initQuickEntry } from './quick-entry.js?v=20261229-system-1';
import { matchCards } from './match-cards.js?v=20261229-system-1';
import {initSeasonOverview} from './season-overview.js?v=20261228-share-permission-1';
import './compact-sections.js?v=20261118-history-open-1';
import {openPuantaj} from './mksk-puantaj.js?v=20261229-visual-1';
import {openMonthlyReport} from './monthly-report.js?v=20261229-assistant-routes-1';

function openClubMonthlyReport(personal=false,initialPlayer=null,inlineRoot=null,initialMonth=null,initialRoute=null){
  const season=selectedSeason, id=window.__mkskPlayerHomeRecord?.id||selfGrowthPlayer;
  if(personal ? !id||window.MKSK_PLAYER_PREVIEW : !staffCan('analytics'))return;
  const keeper=position=>['GK','KL','KALECI'].includes(positionGroup({position}));
  async function load(){
    if(personal){
      const [matches,profile,totals,overview]=await Promise.all([
        supabase.rpc('club_player_match_status',{p_player:id,p_season:season}),
        supabase.from('players').select('full_name,position,player_season_stats(*)').eq('id',id).single(),
        supabase.rpc('club_report_team_totals',{p_season:season}),
        supabase.rpc('club_dashboard_totals',{p_season:season})
      ]);
      if(matches.error)throw matches.error;
      if(profile.error)throw profile.error;
      return {games:matches.data||[],players:[{id,full_name:profile.data.full_name,position:profile.data.position,season_stats:(profile.data.player_season_stats||[]).find(s=>s.season===season)||{},keeper:keeper(profile.data.position)||Number((profile.data.player_season_stats||[]).find(s=>s.season===season)?.goals_conceded)>0}],teamMonths:totals.error?{}:totals.data||{},overview:overview.error?null:overview.data};
    }
    const result=await supabase.rpc('club_report_management_data',{p_season:season});
    if(result.error)throw result.error;
    const [linkResult,specialResult,comparisonResult]=await Promise.all([supabase.rpc('club_goal_links_get',{p_season:season}),supabase.rpc('club_special_report_data',{p_season:season}),supabase.rpc('club_special_season_comparison',{p_season:season})]);
    return {special:specialResult.error?null:{...specialResult.data,comparison:comparisonResult.error?null:comparisonResult.data},goalLinks:linkResult.error?null:linkResult.data,overview:result.data?.overview||null,games:result.data?.games||[],players:prioritizeClubPlayers(result.data?.players||[]).map(p=>({...p,keeper:keeper(p.position)||Number(p.season_stats?.goals_conceded)>0}))};
  }
  return openMonthlyReport({load,season,openArchive:()=>openMonthlyArchive(supabase,{openAuthorization:()=>openManagerAccess()}),archiveAccess:async()=>{const r=await supabase.rpc('club_monthly_archive_access');return !r.error&&r.data?.allowed;},canEditGoalLinks:!personal&&staffCan('matches'),saveGoalLinks:async(id,links)=>{const r=await supabase.rpc('club_goal_links_set',{p_match:id,p_links:links});if(r.error)throw r.error;},player:personal,formatDate:clubDate,initialPlayer,inlineRoot,lockedPlayer:!!inlineRoot&&!personal,initialMonth,initialRoute,allowSelection:staffCan('report_selection')||staffCan('analytics')});
}
var config=window.MKSK_CONFIG;
var supabase=null;
function el(id){return document.getElementById(id);}
function show(id){syncReportShare();var ids=["login-view","reset-view","player-view","admin-view"];ids.forEach(function(x){var node=el(x);if(node){node.classList.toggle("hidden",x!==id);}});var logout=el("logout");if(logout){logout.classList.toggle("hidden",id==="login-view");}}
function numberValue(v){return Number(v||0);}
function playerHtml(label,value){return "<div class='metric'><span>"+label+"</span><strong>"+value+"</strong></div>";}
function ensurePlayerSummary(){var node=el('player-summary');if(node)return node;var root=el('player-view');if(!root)throw new Error('Oyuncu ekranı hazır değil. Sayfayı yenileyip tekrar dene.');node=document.createElement('div');node.id='player-summary';node.className='summary-grid';var welcome=root.querySelector('.welcome');if(welcome)welcome.after(node);else root.prepend(node);return node;}
async function loadPlayer(playerId){ensurePlayerSummary();var result=await supabase.from("players").select("*,player_season_stats(*)").is("archived_at",null).is("team_left_on",null).eq("id",playerId).single();if(result.error){throw result.error;}await applyAutoSuccess([result.data]);var p=result.data;if(p.access_disabled)throw new Error('Oyuncu erişiminiz yönetici tarafından kapatılmış.');var s=(p.player_season_stats||[]).find(x=>x.season===selectedSeason)||{};await loadTeamMatches();window.__mkskPlayerHomeRecord=p;el("player-name").textContent=p.full_name;polishPlayerHeader(p);el("player-summary").innerHTML=playerHtml("Forma no",p.jersey_number||"—")+playerHtml("Mevki",p.position||"—")+playerHtml("Maç",numberValue(s.matches))+playerHtml("Başarı yüzdesi",autoSuccessText(s)+(s.success_rate==null?"":"%"))+playerHtml("Kaçırdığı maç",missedMatches(s.matches,p.id))+playerHtml("İlk sayılacak maç",autoSuccessOverview?.players?.[p.id]?.join_first_match??"—")+playerHtml("Girişten sonraki takım maçı",autoSuccessOverview?.players?.[p.id]?.eligible_matches??"—");el("player-stats").innerHTML="<div class='stat'><span>Gol</span><strong>"+numberValue(s.goals)+"</strong></div><div class='stat'><span>Asist</span><strong>"+numberValue(s.assists)+"</strong></div><div class='stat'><span>Maçın adamı</span><strong>"+numberValue(s.man_of_match)+"</strong></div><div class='stat'><span>Başarı yüzdesi</span><strong>"+autoSuccessText(s)+"%</strong></div>";var report=el("player-report");if(!report){report=document.createElement("section");report.id="player-report";report.className="card";el("player-view").appendChild(report);}report.innerHTML="<h3>Yönetici raporu / mesajı</h3><p style='white-space:pre-wrap'>"+safe(p.player_note||"Henüz rapor yazılmadı.")+"</p>";await reportHistory(report,playerId,false);await playerMessageBox(playerId);renderPlayerPerformance(p);setupPlayerSections();show("player-view");await playerNoticeRefresh(true);await trackVisit();}
function safe(v){return String(v??"").replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
var statLabels={matches:'Maç sayısı',points:'Kayıtlı puan',goals:'Gol',assists:'Asist',man_of_match:'Maçın adamı',goals_conceded:'Yenilen gol',success_rate:'Genel Başarı',attendance_matches:'ANTRENMAN SAYISI',attendance_goals:'ANT GOL SAYISI',attendance_points:'ANT PUANI',discipline_referrals:'Disiplin sevk'};
var performanceLabels=['Değerlendirilmedi','Süper yıldız','Çok iyi','Formda','Yükselişte','Gelişmesi gerekiyor','Formda değil'];
var displayStatLabels={...statLabels,missed_matches:'Kaçırdığı maç'},teamMatchCount=0,playerDashboardPage='stats';delete displayStatLabels.points;
var clubLogoPromise=null;
function loadClubLogo(){if(!clubLogoPromise)clubLogoPromise=new Promise((resolve,reject)=>{var image=new Image();image.onload=()=>resolve(image);image.onerror=()=>{clubLogoPromise=null;reject(new Error('Takım logosu yüklenemedi. Sayfayı yenileyip tekrar dene.'));};image.src=new URL('güncel logo.jfif',import.meta.url).href;});return clubLogoPromise;}
async function loadTeamMatches(){var r=await supabase.from('club_season_summary').select('matches').eq('season',selectedSeason).single();if(r.error)throw r.error;teamMatchCount=numberValue(r.data.matches);return teamMatchCount;}
function missedMatches(matches,playerId){var v=autoSuccessOverview?.players?.[playerId];return v?.missed_matches==null?'—':v.missed_matches;}
function performanceBadge(label){var name=label||'Değerlendirilmedi',classes=['unrated','star','great','fit','rising','improve','unfit'];return '<span class="performance-badge '+(classes[performanceLabels.indexOf(name)]||'unrated')+'">'+safe(name)+'</span>';}
function goalSuggestions(position){var group=positionGroup({position});if(group==='GK')return ['Kurtarış ve refleks','Pozisyon alma','Yan toplar','Top dağıtma','Savunmayı yönlendirme','Bire bir pozisyonlar'];if(['STP','SGB','SLB'].includes(group))return ['Markaj','Kademe ve alan paylaşımı','İkili mücadele','Topu oyuna sokma','Pas tercihi','Hava topları'];if(group==='OS')return ['Pas tercihi','Oyun kurma','Top kontrolü','Pres ve top kazanma','Savunma desteği','Şut ve son pas'];if(['SGK','SLK'].includes(group))return ['Dripling','Orta kalitesi','Savunmaya dönüş','Topsuz hareket','Bitiricilik','Bire bir hücum'];if(group==='F')return ['Bitiricilik','Ceza sahasında pozisyon alma','Topsuz koşu','Hava topları','Önde pres','Takım arkadaşına pozisyon hazırlama'];return ['Top kontrolü','Pas kalitesi','Pozisyon bilgisi','Takım iletişimi','Maça ve antrenmana katılım'];}
function setupDevelopmentGoals(){document.querySelectorAll('.player-edit').forEach(f=>{var box=f.querySelector('.goal-presets');if(!box)return;function draw(){var suggestions=[...goalSuggestions(f.querySelector('[name=position]').value),'Takım iletişimi','Antrenman devamlılığı'];box.innerHTML='<p>Mevkiye uygun hedef önerileri. İstersen serbestçe de yazabilirsin.</p>'+[...new Set(suggestions)].map(label=>'<button type="button">'+safe(label)+'</button>').join('');box.querySelectorAll('button').forEach(b=>b.onclick=()=>{var field=f.querySelector('[name=development_goal]'),line=b.textContent;if(field.value.split('\n').some(v=>v.trim()===line))return;var updated=field.value.trim()+(field.value.trim()?'\n':'')+line;if(updated.length>2000)return;field.value=updated;field.dispatchEvent(new Event('input',{bubbles:true}));});}draw();f.querySelector('[name=position]').addEventListener('input',draw);});}
function renderPlayerPerformance(p){var box=el('player-performance');if(!box){box=document.createElement('section');box.id='player-performance';box.className='card';el('player-summary').before(box);}var s=(p.player_season_stats||[]).find(x=>x.season===selectedSeason),stamp=s?.updated_at?new Date(s.updated_at):null,validStamp=stamp&&!Number.isNaN(stamp.getTime()),report=el('player-report')?.querySelector('.active-reports article'),reportBody=report?.querySelector('p')?.textContent?.trim()||'',reportMeta=report?.querySelector('small')?.textContent||'',goal=String(p.development_goal||'').trim(),text=reportBody||goal;box.innerHTML='<div class="player-top-update"><span>İSTATİSTİKLERİMİN SON GÜNCELLEMESİ</span>'+(validStamp?'<time datetime="'+safe(stamp.toISOString())+'">'+safe(stamp.toLocaleString('tr-TR',{timeZone:'Europe/Istanbul',day:'2-digit',month:'long',year:'numeric',hour:'2-digit',minute:'2-digit'}))+'</time>':'<strong>GÜNCELLEME TARİHİ KAYITLI DEĞİL</strong>')+'<small>'+safe(selectedSeason)+' · TÜRKİYE SAATİ · İSTATİSTİK KAYDININ TARİHİ</small></div><h3>PERFORMANS DURUMUM</h3>'+performanceBadge(p.performance_label)+'<article class="player-top-note"><h3>'+(reportBody?'YÖNETİCİNDEN SON NOT':'GELİŞİM HEDEFİN / YÖNETİCİ NOTU')+'</h3><p class="player-top-note-preview">'+safe(text||'YÖNETİCİN HENÜZ BİR NOT YAZMADI.')+'</p>'+(reportBody?'<small>'+safe(reportMeta)+'</small><button type="button" class="open-top-report">NOTUN TAMAMINI / RAPORLARIMI AÇ</button>':goal?'<details><summary>NOTUN TAMAMINI GÖR</summary><p class="development-text">'+safe(goal)+'</p></details>':'')+'</article>'+(reportBody&&goal?'<details class="player-goal-extra"><summary>GELİŞİM HEDEFİM / YÖNETİCİ NOTUM</summary><p class="development-text">'+safe(goal)+'</p></details>':'');var b=box.querySelector('.open-top-report');if(b)b.onclick=()=>setPlayerPage('reports');if(!document.getElementById('player-top-note-style')){var css=document.createElement('style');css.id='player-top-note-style';css.textContent='#player-performance{background:linear-gradient(130deg,#e4edff,#eee2ff);border:1px solid #aba6d3;border-top:5px solid #7650af;border-radius:20px;color:#263c67}.player-top-update{padding:16px;border:1px solid #9caed1;border-left:5px solid #5276bd;border-radius:14px;background:#dce8ff;margin-bottom:20px}.player-top-update span,.player-top-update small{display:block;font-size:12px;font-weight:800;line-height:1.6;color:#38527d}.player-top-update time,.player-top-update strong{display:block;font-size:20px;font-weight:900;margin:8px 0;color:#303d7b}.player-top-note{margin:18px 0 0;padding:18px;border:1px solid #ab98cb;border-left:5px solid #8255b9;border-radius:16px;background:#f5edff}.player-top-note h3{color:#533886;font-size:17px}.player-top-note p,.player-goal-extra p{white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.7}.player-top-note-preview{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}.player-top-note small{display:block;color:#4e5d7e;font-size:12px;line-height:1.5}.player-top-note button{min-height:44px;padding:12px 16px;margin-top:14px;background:linear-gradient(120deg,#7650ae,#375f9c);color:#fff;border:0;border-radius:12px;font:inherit;font-weight:800}.player-top-note summary,.player-goal-extra summary{cursor:pointer;font-weight:800;padding:12px 0;color:#563d88}.player-goal-extra{padding:10px 16px;margin-top:14px;border:1px solid #b2b3d4;border-radius:14px}html[data-theme=dark] #player-performance{background:linear-gradient(130deg,#233851,#332744);color:#f2f5ff;border-color:#8a7da9}html[data-theme=dark] .player-top-update{background:#1e3557;border-color:#758bb2}html[data-theme=dark] .player-top-update span,html[data-theme=dark] .player-top-update small,html[data-theme=dark] .player-top-note small{color:#cfddf5}html[data-theme=dark] .player-top-update time,html[data-theme=dark] .player-top-update strong{color:#f0ebff}html[data-theme=dark] .player-top-note{background:#352b4e;border-color:#9683bb}html[data-theme=dark] .player-top-note h3,html[data-theme=dark] .player-top-note summary,html[data-theme=dark] .player-goal-extra summary{color:#e4d2ff}html[data-theme=dark] .player-top-note p,html[data-theme=dark] .player-goal-extra p{color:#f2f5ff}';document.head.appendChild(css);}}

function setupPlayerSections(){var nav=el('player-nav');if(!nav){nav=document.createElement('nav');nav.id='player-nav';nav.className='dashboard-tabs';nav.setAttribute('aria-label','Oyuncu bölümleri');el('player-view').querySelector('.welcome').after(nav);}nav.innerHTML='<button type="button" data-player-page="stats">İstatistiklerim</button><button type="button" data-player-page="reports">Yönetici raporları</button><button type="button" class="player-message-tab" data-player-page="message">Yönetime mesaj</button>';nav.querySelectorAll('button').forEach(b=>b.onclick=()=>setPlayerPage(b.dataset.playerPage));setPlayerPage(playerDashboardPage);}
function setPlayerPage(page){playerDashboardPage=page;[['player-summary',page==='stats'],['player-performance',page==='stats'],['player-report',page==='reports'],['player-message-box',page==='message']].forEach(([id,visible])=>{if(el(id))el(id).hidden=!visible;});el('player-stats').closest('section').hidden=page!=='stats';if(el('season-controls'))el('season-controls').hidden=true;el('player-nav').querySelectorAll('button').forEach(b=>{b.classList.toggle('active',b.dataset.playerPage===page);b.setAttribute('aria-pressed',String(b.dataset.playerPage===page));});if(page==='message')el('player-message-box').querySelector('textarea').focus({preventScroll:true});}

function positionGroup(p){var k=String(p.position||'').trim().toLocaleUpperCase('tr-TR').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[\s._-]+/g,'');if(['DOS','OOS','SGK','SLK','SAGKANAT','SOLKANAT'].includes(k))return 'OS';return k;}
function pinnedPlayer(p){return String(p.full_name||'').trim().toLocaleUpperCase('tr-TR')==='RAHMAN İSMAİL BENEK';}
function positionOrder(a,b){var pin=Number(pinnedPlayer(b))-Number(pinnedPlayer(a));if(pin)return pin;var groups=['GK','STP','SGB','SLB','OS','SGK','SLK','F'];var ia=groups.indexOf(positionGroup(a)),ib=groups.indexOf(positionGroup(b));if(ia<0)ia=99;if(ib<0)ib=99;var na=a.jersey_number==null||a.jersey_number===''?9999:Number(a.jersey_number),nb=b.jersey_number==null||b.jersey_number===''?9999:Number(b.jersey_number);return ia-ib||na-nb||String(a.full_name).localeCompare(String(b.full_name),'tr');}

async function teamSummary(players){var o=await applyAutoSuccess(players);teamMatchCount=Number(o.matches);var box=el('team-summary');if(!box){box=document.createElement('section');box.id='team-summary';box.className='card club-team-overview';el('roster').after(box);}box.classList.add('club-team-overview');box.innerHTML=clubOverviewCards(o)+'<button type="button" id="open-team-totals">TAKIM GENEL DURUMUNU DÜZENLE</button>';document.querySelectorAll('.player-edit').forEach(f=>{const referral=f.querySelector('[name=discipline_referrals]');if(referral){referral.readOnly=true;referral.title='Disiplin ceza kayıtlarından otomatik güncellenir.';}var input=f.querySelector('[name=success_rate]'),v=o.players?.[f.dataset.id];if(input){input.value=v?.manager_percent??'';input.readOnly=true;input.placeholder='PUAN BEKLENİYOR';input.title='GENEL BAŞARI · %70 PERFORMANS + %30 KATILIM';var l=input.closest('label');if(l&&!l.querySelector('.auto-rate-help')){var n=document.createElement('small');n.className='auto-rate-help';n.textContent='GENEL BAŞARI · %70 PERFORMANS + %30 KATILIM · ELLE BELİRLENEBİLİR';l.appendChild(n);}}});el('open-team-totals').hidden=!(staffCan('settings')||staffCan('matches'));el('open-team-totals').onclick=()=>window.MKSK_OPEN_TEAM_TOTALS?.();}


function setupFilters(players){var box=el('roster-filters');if(!box){box=document.createElement('section');box.id='roster-filters';box.className='card';el('roster').before(box);box.innerHTML='<h3>Oyuncu filtreleri</h3><div class="stats-form"><label>Mevki<select data-filter="position"></select></label><label>Oyuncunun grubu<select data-filter="group_name"></select></label><label>Yönetim görevi<select data-filter="management_role"></select></label><label>Oyuncu durumu<select data-filter="status"></select></label><label>Performans durumu<select data-filter="performance_label"></select></label><label>Sistem erişimi<select id="filter-access"><option value="">Tümü</option><option value="open">Açık</option><option value="closed">Kapalı</option></select></label><label>Hesap yetkisi<select id="filter-role"><option value="">Tümü</option><option value="admin">Yönetici</option><option value="player">Oyuncu</option><option value="unlinked">Hesap bağlı değil</option></select></label><label>İstatistik<select id="filter-stat"><option value="">İstatistik seç</option>'+Object.entries(displayStatLabels).map(([k,l])=>'<option value="'+k+'">'+l+'</option>').join('')+'</select></label><label>En az<input id="filter-min" type="number" step="any"></label><label>En çok<input id="filter-max" type="number" step="any"></label></div><button id="clear-filters" type="button">Filtreleri temizle</button><p id="filter-count" aria-live="polite"></p>';box.querySelectorAll('select,input').forEach(e=>e.addEventListener('input',applyFilters));el('clear-filters').onclick=()=>{box.querySelectorAll('select,input').forEach(e=>e.value='');el('search').value='';applyFilters();};el('search').placeholder='Ad veya forma numarası ara';el('search').addEventListener('input',applyFilters);}box.querySelectorAll('[data-filter]').forEach(select=>{var prev=select.value,k=select.dataset.filter,values=k==='performance_label'?performanceLabels:[...new Set(players.map(p=>k==='position'?positionGroup(p):String(p[k]||'').trim()))].sort((a,b)=>a.localeCompare(b,'tr'));select.innerHTML='<option value="">Tümü</option>'+values.map(v=>'<option value="'+safe(v||'__empty__')+'">'+safe(v||'Belirtilmemiş')+'</option>').join('');if([...select.options].some(o=>o.value===prev))select.value=prev;});applyFilters();}
function applyFilters(){var box=el('roster-filters');if(!box)return;var query=el('search').value.trim().toLocaleLowerCase('tr'),metric=el('filter-stat').value,min=el('filter-min').value,max=el('filter-max').value,count=0,matched=[];document.querySelectorAll('.player-edit').forEach(f=>{var match=(f.querySelector('[name=full_name]').value+' '+f.querySelector('[name=jersey_number]').value).toLocaleLowerCase('tr').includes(query);box.querySelectorAll('[data-filter]').forEach(s=>{if(!s.value)return;var v=f.querySelector('[name='+s.dataset.filter+']').value.trim();if(s.dataset.filter==='position')v=positionGroup({position:v});if((v||'__empty__')!==s.value)match=false;});var access=el('filter-access').value,role=el('filter-role').value;if(access&&(f.dataset.disabled==='true'?'closed':'open')!==access)match=false;if(role&&(accountRoles[f.dataset.id]||'unlinked')!==role)match=false;if(metric){var n=metric==='missed_matches'?missedMatches(f.querySelector('[name=matches]').value,f.dataset.id):Number(f.querySelector('[name='+metric+']').value||0);if(min!==''&&n<Number(min))match=false;if(max!==''&&n>Number(max))match=false;}var pinned=pinnedPlayer({full_name:f.querySelector('[name=full_name]').value});f.dataset.outsideFilter=String(pinned&&!match);f.closest('article').hidden=(!match&&!pinned)||!f.closest('article').classList.contains('editing');if(match){count++;matched.push(f);}else if(pinned)matched.unshift(f);});el('filter-count').textContent=count+' oyuncu filtreye uyuyor.'+(matched.some(f=>f.dataset.outsideFilter==='true')?' RAHMAN İSMAİL BENEK sabit satır olarak ayrıca gösterilir.':'')+' Takım özeti tüm kadroyu kapsar.';renderRosterList(matched);}
function compactCards(){document.querySelectorAll('.player-edit').forEach(f=>{var heading=f.querySelector('h3'),info=document.createElement('p'),details=document.createElement('details'),summary=document.createElement('summary'),body=document.createElement('div');details.className='data-entry';body.className='data-entry-body';summary.textContent='Oyuncuyu düzenle';summary.style.cssText='cursor:pointer;background:#173f72;color:white;border-left:5px solid #aecbf0;border-radius:8px;padding:12px;font-weight:700';function update(){info.textContent='Forma: '+(f.querySelector('[name=jersey_number]').value||'—')+' · Mevki: '+(f.querySelector('[name=position]').value||'Belirtilmemiş');heading.textContent=f.querySelector('[name=full_name]').value;}Array.from(f.children).filter(n=>n!==heading).forEach(n=>body.appendChild(n));var close=document.createElement('button');close.type='button';close.textContent='Düzenlemeyi kapat';close.onclick=()=>{f.closest('article').classList.remove('editing');f.closest('article').hidden=true;el('roster-list').scrollIntoView({behavior:'smooth'});};body.appendChild(close);details.append(summary,body);f.append(info,details);update();f.addEventListener('input',update);details.addEventListener('toggle',()=>{if(details.open)document.querySelectorAll('.data-entry').forEach(other=>{if(other!==details)other.open=false;});});});}

var selectedSeason='2026-2027',canManageRoles=false,accountRoles={},activeRole=null;
async function setupSeasons(isAdmin){var r=await supabase.from('club_season_summary').select('season').order('season',{ascending:false});if(r.error)throw r.error;var box=el('season-controls');if(!box){box=document.createElement('section');box.id='season-controls';box.className='card';document.querySelector('.topbar').after(box);}box.innerHTML='<label>Sezon seç<select id="season-select">'+(r.data||[]).map(s=>'<option value="'+safe(s.season)+'">'+safe(s.season)+'</option>').join('')+'</select></label>'+(isAdmin?'<details><summary>Yeni sezon oluştur</summary><p>Mevcut sezon silinmez. Kadro korunur; yeni sezonun istatistikleri sıfırdan başlar.</p><form id="new-season-form"><label>Sezon adı<input name="season" placeholder="2027-2028" pattern="[0-9]{4}-[0-9]{4}" required></label><button type="submit">Yeni sezonu oluştur</button><p id="season-message"></p></form></details>':'');el('season-select').value=selectedSeason;el('season-label').textContent=selectedSeason+' Sezonu';el('season-select').onchange=async e=>{selectedSeason=e.target.value;el('season-label').textContent=selectedSeason+' Sezonu';try{await refresh();}catch(x){el('login-error').textContent=x.message;}};if(isAdmin)el('new-season-form').onsubmit=async e=>{e.preventDefault();var name=new FormData(e.target).get('season').trim(),parts=name.split('-').map(Number),msg=el('season-message'),b=e.target.querySelector('button');if(!/^\d{4}-\d{4}$/.test(name)||parts[1]!==parts[0]+1){msg.textContent='Sezonu 2027-2028 gibi ardışık iki yıl olarak yaz.';return;}b.disabled=true;var q=await supabase.from('club_season_summary').insert({season:name,matches:0});if(q.error){msg.textContent=q.error.code==='23505'?'Bu sezon zaten var.':q.error.message;b.disabled=false;return;}await setupSeasons(true);el('season-controls').insertAdjacentHTML('beforeend','<p>Yeni sezon oluşturuldu. '+safe(selectedSeason)+' seçili kaldı. Yeni sezona geçmek için listeden seç.</p>');};}

var inviteToken=new URLSearchParams(location.hash.slice(1)).get('davet')||sessionStorage.getItem('pending-player-invite')||'';if(inviteToken){sessionStorage.setItem('pending-player-invite',inviteToken);if(location.hash.startsWith('#davet='))history.replaceState(null,'',location.pathname+location.search);}
async function claimInvite(){if(!inviteToken)return;var r=await supabase.rpc('accept_player_invite',{invite_token:inviteToken});if(r.error)throw r.error;inviteToken='';sessionStorage.removeItem('pending-player-invite');}
function loginStatus(message){var box=el('login-error');box.setAttribute('role','status');box.setAttribute('aria-live','polite');box.textContent=message;box.scrollIntoView({block:'center',behavior:'smooth'});}
function friendlyLoginError(e){var code=e.code||'',text=e.message||'';if(code==='over_email_send_rate_limit'||/email rate limit/i.test(text))return 'Kayıt hizmeti geçici olarak sınırlandı. Tekrar tekrar basma; yöneticine haber ver.';if(['over_request_rate_limit','over_user_request_rate_limit'].includes(code)||e.status===429)return 'Peş peşe çok fazla deneme yapıldı. Bir süre bekleyip yalnız bir kez tekrar dene.';if(code==='weak_password')return 'Daha güçlü, en az 8 karakterli bir şifre belirle.';if(code==='email_address_invalid')return 'E-posta adresini kontrol et.';if(/Failed to fetch|NetworkError|Load failed|fetch failed/i.test(text))return 'Bağlantı kurulamadı. İnternetini kontrol edip tekrar dene.';return text||'İşlem tamamlanamadı. Yöneticine haber ver.';}
async function loginRequest(work,message){if(window.MKSK_LOGIN_BUSY)return;window.MKSK_LOGIN_BUSY=true;var buttons=Array.from(el('login-form').querySelectorAll('button'));buttons.forEach(b=>b.disabled=true);el('login-error').classList.remove('login-success');loginStatus(message);var timer=setTimeout(()=>loginStatus('Bağlantı normalden uzun sürüyor. İşlem devam ediyor; tekrar basmana gerek yok.'),12000);try{await work();}catch(e){loginStatus(friendlyLoginError(e));}finally{clearTimeout(timer);window.MKSK_LOGIN_BUSY=false;buttons.forEach(b=>b.disabled=false);}}

function inviteLoginUi(){
var form=el('login-form'),emailInput=el('email'),passwordInput=el('password'),submit=form.querySelector('button[type=submit]'),note=document.createElement('p'),tabs=document.createElement('div'),heading=el('login-view').querySelector('h2');
submit.before(el('login-error'));note.className='simple-login-note';tabs.className='login-mode-tabs';tabs.setAttribute('role','group');tabs.setAttribute('aria-label','Hesap oluştur veya giriş yap');tabs.innerHTML='<button type="button" data-login-mode="signup">1 · HESAP OLUŞTUR</button><button type="button" data-login-mode="login">2 · GİRİŞ YAP</button>';form.prepend(note);form.prepend(tabs);
emailInput.autocomplete='username';emailInput.inputMode='email';emailInput.autocapitalize='none';emailInput.spellcheck=false;emailInput.placeholder='Kendi e-posta adresin';passwordInput.placeholder='Uygulama şifren';
var reveal=document.createElement('button');reveal.type='button';reveal.className='login-password-toggle';reveal.textContent='ŞİFREYİ GÖSTER';reveal.setAttribute('aria-controls',passwordInput.id);reveal.setAttribute('aria-pressed','false');reveal.onclick=()=>{var visible=passwordInput.type==='password';passwordInput.type=visible?'text':'password';reveal.textContent=visible?'ŞİFREYİ GİZLE':'ŞİFREYİ GÖSTER';reveal.setAttribute('aria-pressed',String(visible));};passwordInput.after(reveal);
var b=document.createElement('button');b.type='button';b.id='invite-signup-action';b.textContent='HESAP OLUŞTUR';form.appendChild(b);
var privacy=document.createElement('p');privacy.className='simple-login-privacy';privacy.textContent='Yalnız kendi hesabınla giriş yap. Giriş ve yaklaşık kullanım süren yönetim tarafından görülebilir.';form.appendChild(privacy);
function mode(key){var signup=key==='signup';form.dataset.loginMode=key;b.hidden=!signup;submit.hidden=signup;submit.textContent='GİRİŞ YAP';passwordInput.autocomplete=signup?'new-password':'current-password';passwordInput.minLength=signup?8:1;if(heading)heading.textContent=signup?'ÖNCE HESABINI OLUŞTUR':'MKSK HESABINA GİR';note.textContent=signup?(inviteToken?'E-postanı yaz, uygulama için en az 8 karakterli şifre belirle ve HESAP OLUŞTUR’a bas. E-posta veya SMS kodu bekleme. Hesabın zaten varsa GİRİŞ YAP’ı seç.':'Yeni kayıt için yöneticinin sana özel gönderdiği uygulama bağlantısını aç. Hesabın varsa GİRİŞ YAP’ı seç.'):'E-postanı ve uygulama şifreni yaz, GİRİŞ YAP’a bas. E-posta veya SMS kodu gerekmez.';tabs.querySelectorAll('button').forEach(t=>t.setAttribute('aria-pressed',String(t.dataset.loginMode===key)));el('login-error').textContent='';el('login-error').classList.remove('login-success');}
b.onclick=()=>{if(!inviteToken){loginStatus('Kayıt için yöneticinin sana özel gönderdiği davet bağlantısını aç.');return;}var email=emailInput.value.trim(),password=passwordInput.value;emailInput.value=email;if(!email||!emailInput.checkValidity()){loginStatus('E-posta adresini kontrol et.');emailInput.focus();return;}if(password.length<8){loginStatus('En az 8 karakterli bir uygulama şifresi belirle. Gmail şifreni kullanman gerekmiyor.');passwordInput.focus();return;}
return loginRequest(async()=>{var r=await supabase.auth.signUp({email,password});if(r.error){if(['user_already_exists','email_exists'].includes(r.error.code)){mode('login');throw Error('Bu e-postayla hesabın zaten var. Yeni hesap açma; GİRİŞ YAP’a bas.');}throw r.error;}var identities=r.data.user&&r.data.user.identities;if(!r.data.session){mode('login');throw Error(Array.isArray(identities)&&identities.length===0?'Bu e-postayla hesabın zaten var. Uygulama şifrenle GİRİŞ YAP.':'Kayıt yanıtı tamamlanamadı. Yeniden hesap açmadan önce yöneticine haber ver.');}
var claimError=null;try{await claimInvite();}catch(err){claimError=err;}var out=await supabase.auth.signOut({scope:'local'});mode('login');if(claimError)throw Error('Hesabın oluştu, ancak oyuncu davetin eşleşmedi. Tekrar hesap oluşturma; yöneticinden yeni davet iste.');if(out.error)throw Error('Hesabın oluştu. Sayfayı yenileyip GİRİŞ YAP’ı seç.');emailInput.value=email;passwordInput.value=password;el('login-error').classList.add('login-success');loginStatus('HESABIN HAZIR ✓ Şimdi aşağıdaki GİRİŞ YAP düğmesine bas.');submit.focus();},'Hesabın oluşturuluyor… Bir kez basman yeterli.');};
tabs.querySelectorAll('button').forEach(t=>t.onclick=()=>mode(t.dataset.loginMode));mode(inviteToken?'signup':'login');}

function mountPlayerInvite(host,id){
 const button=document.createElement('button'),result=document.createElement('div');
 button.type='button';button.textContent='DAVET BAĞLANTISI OLUŞTUR';
 host.classList.add('transfer-invite-box');
 const title=document.createElement('h3');title.textContent='OYUNCUNUN GİRİŞ DAVETİ';
 const note=document.createElement('p');note.textContent='Oyuncunun uygulamaya kayıt olması için kişisel bağlantısını oluşturup kendisine gönder.';
 host.append(title,note);
 result.setAttribute('role','status');
 button.onclick=async()=>{
  if(!(staffCan('roster')||staffCan('links')))return;
  button.disabled=true;result.textContent='Davet hazırlanıyor…';
  try{
   const r=await supabase.rpc('create_player_invite',{target_player:id});
   if(r.error)throw r.error;
   result.textContent='7 gün geçerli, tek kullanımlık. Bağlantıyı yalnız bu oyuncuyla paylaş.';
   const input=document.createElement('input'),copy=document.createElement('button');
   input.readOnly=true;input.value=location.origin+location.pathname+'#davet='+encodeURIComponent(r.data);
   input.setAttribute('aria-label','Kişisel davet bağlantısı');
   copy.type='button';copy.textContent='DAVET BAĞLANTISINI KOPYALA';
   copy.onclick=async()=>{try{await navigator.clipboard.writeText(input.value);copy.textContent='Kopyalandı';}catch(error){input.select();copy.textContent='Seçili bağlantıyı kopyala';}};
   result.append(input,copy);
  }catch(error){result.textContent='Davet oluşturulamadı: '+error.message;}
  finally{button.disabled=false;}
 };
 mountApplicationLink(host);
 if(accountRoles[id]){button.hidden=true;note.textContent='Bu oyuncunun hesabı bağlı. Yukarıdaki uygulama bağlantısını tekrar paylaşabilirsin.';}
 host.append(button,result);
}
async function accountTools(){document.querySelectorAll('.player-edit').forEach(f=>{
 if(!(staffCan('roster')||staffCan('links')))return;
 const host=document.createElement('div');
 f.querySelector('.data-entry-body')?.append(host);
 mountPlayerInvite(host,f.dataset.id);
});var panel=el('visit-panel');if(!panel){panel=document.createElement('section');panel.id='visit-panel';panel.className='card';el('team-summary').after(panel);}panel.innerHTML='<h3>Oyuncu giriş geçmişi</h3><p>Giriş sayısı oturum açılışlarını gösterir; sayfa yenileme de yeni oturum sayılabilir. Süre yalnızca açık ve aktif sayfadan yaklaşık ölçülür.</p><button type="button">Giriş geçmişini yenile</button><div class="visit-results"></div>';panel.querySelector('button').onclick=async()=>{var box=panel.querySelector('.visit-results');if(panel.dataset.visitLoading==='true')return;panel.dataset.visitLoading='true';if(!box.children.length)box.textContent='Yükleniyor...';var r=await supabase.from('player_visit_sessions').select('player_id,started_at,last_seen,active_seconds').order('started_at',{ascending:false}).limit(5000);panel.dataset.visitLoading='false';if(r.error){var status=panel.querySelector('.visit-error');if(!status){status=document.createElement('p');status.className='visit-error';status.setAttribute('role','status');panel.prepend(status);}status.textContent='GÜNCELLENEMEDİ: '+r.error.message;return;}panel.querySelector('.visit-error')?.remove();var totals={};r.data.forEach(s=>{var a=totals[s.player_id]||(totals[s.player_id]={count:0,seconds:0,last:s.started_at});a.count++;a.seconds+=s.active_seconds;});var fragment=document.createDocumentFragment();document.querySelectorAll('.player-edit').forEach(f=>{var a=totals[f.dataset.id],p=document.createElement('article');p.className='visit-card';p.innerHTML='<div class="visit-card-title"><strong>'+safe(f.querySelector('[name=full_name]').value)+'</strong><span class="visit-count">'+(a?a.count:0)+' giriş</span></div><div class="visit-metrics"><div><span>Aktif kullanım</span><strong>'+(a?Math.floor(a.seconds/60)+' dk '+a.seconds%60+' sn':'—')+'</strong></div><div><span>Son giriş</span><strong>'+(a?safe(new Date(a.last).toLocaleString('tr-TR',{timeZone:'Europe/Istanbul'})):'Henüz giriş yok')+'</strong></div></div>';fragment.appendChild(p);});box.replaceChildren(fragment);};}
var visitId=null,visitTimer=null,lastActivity=Date.now();['pointerdown','keydown','scroll','touchstart'].forEach(event=>document.addEventListener(event,()=>lastActivity=Date.now(),{passive:true}));
async function trackVisit(){if(window.MKSK_PLAYER_PREVIEW||visitId)return;var r=await supabase.rpc('start_player_visit');if(r.error||!r.data)return;visitId=r.data;var notice=document.createElement('p');notice.textContent='Giriş sayısı, son giriş ve yaklaşık aktif kullanım süren yöneticiler tarafından görülebilir.';el('player-view').prepend(notice);visitTimer=setInterval(async()=>{var access=await supabase.rpc('player_access_allowed');if(!access.error&&!access.data){clearInterval(visitTimer);visitTimer=null;visitId=null;await supabase.auth.signOut();show('login-view');el('player-name').textContent='';el('player-summary').innerHTML='';el('player-stats').innerHTML='';if(el('player-report'))el('player-report').innerHTML='';el('login-error').textContent='Oyuncu erişiminiz yönetici tarafından kapatılmış.';return;}if(document.visibilityState==='visible'&&Date.now()-lastActivity<60000){var tick=await supabase.rpc('tick_player_visit',{session_id:visitId});if(tick.error)console.warn('Aktif kullanım süresi güncellenemedi:',tick.error.message);}},30000);}
async function loadAdmin(){var [r,owner,roles]=await Promise.all([supabase.from('players').select('*,player_season_stats(*)').is('archived_at',null).is('team_left_on',null).order('full_name'),supabase.rpc('is_club_owner'),supabase.rpc('player_account_roles')]);if(r.error)throw r.error;if(owner.error)throw owner.error;if(roles.error)throw roles.error;await applyAutoSuccess(r.data);canManageRoles=Boolean(owner.data);accountRoles={};(roles.data||[]).forEach(p=>accountRoles[p.player_id]=p.role);el('roster').innerHTML=(r.data||[]).sort(positionOrder).map(function(p){var s=(p.player_season_stats||[]).find(x=>x.season===selectedSeason)||{};return '<article class="player-row"><form class="player-edit" data-id="'+p.id+'" data-disabled="'+Boolean(p.access_disabled)+'"><h3>'+safe(p.full_name)+'</h3><label>Yönetim görevi<input name="management_role" value="'+safe(p.management_role)+'"></label><label>Oyuncunun grubu<input name="group_name" value="'+safe(p.group_name)+'"></label><label>Ad soyad<input name="full_name" required value="'+safe(p.full_name)+'"></label><label>Doğum tarihi<input name="birth_date" type="date" max="'+clubToday()+'" value="'+safe(p.birth_date||'')+'"></label><label>Takıma giriş tarihi<input name="joined_at" type="date" value="'+safe(p.joined_at||'')+'"></label><label>Yalnız giriş yılı biliniyorsa<input name="join_year" type="number" min="1900" max="2100" value="'+safe(p.join_year||'')+'"></label><label>Forma no<input name="jersey_number" type="number" min="0" value="'+safe(p.jersey_number)+'"></label><label>Mevki<input name="position" placeholder="Mevki gir" value="'+safe(p.position)+'"></label><label>Oyuncu durumu<input name="status" value="'+safe(p.status||'Aktif')+'"></label><label>Performans durumu<select name="performance_label">'+performanceLabels.map(label=>'<option value="'+safe(label)+'" '+(label===(p.performance_label||'Değerlendirilmedi')?'selected':'')+'>'+safe(label)+'</option>').join('')+'</select></label><label>Gelişim hedefi / yönetici notu<textarea name="development_goal" rows="4" maxlength="2000" placeholder="Bu oyuncunun çalışması gereken hedefleri yaz">'+safe(p.development_goal||'')+'</textarea></label><div class="goal-presets"></div><h4>Maç ve antrenman istatistikleri</h4><div class="stats-form">'+Object.entries(statLabels).map(([k,l])=>'<label>'+l+'<input name="'+k+'" type="number" min="0" '+(k==='success_rate'?'max="100" step="0.1"':'step="1"')+' value="'+numberValue(s[k])+'"></label>').join('')+'</div><label>Yeni rapor / yönetici mesajı<textarea name="player_note" rows="4" maxlength="10000" placeholder="Oyuncuya raporunu veya mesajını yaz">'+safe('')+'</textarea></label><button type="submit">Değişiklikleri kaydet</button><p class="save-message" aria-live="polite"></p><button type="button" class="history-button">Rapor geçmişi / çöp kutusu</button><div class="report-history"></div></form></article>';}).join('');el('roster').querySelectorAll('.player-edit').forEach(f=>f.addEventListener('submit',event=>{void savePlayer(event).then(ok=>f.dispatchEvent(new CustomEvent('mksk-player-editor-saved',{detail:ok})));}));el('roster').querySelectorAll('.history-button').forEach(b=>b.onclick=()=>{var f=b.closest('form');reportHistory(f.querySelector('.report-history'),f.dataset.id,true);});el('add-player-form').onsubmit=addPlayer;await teamSummary(r.data||[]);compactCards();setupDevelopmentGoals();setupFilters(r.data||[]);await Promise.all([accountTools(),adminInbox()]);setupDashboardSections();show('admin-view');}
async function savePlayer(e){e.preventDefault();var f=e.target,msg=f.querySelector('.save-message'),button=f.querySelector('button[type=submit]'),d=new FormData(f);button.disabled=true;msg.textContent='Kaydediliyor...';try{var p={full_name:d.get('full_name').trim(),jersey_number:d.get('jersey_number')===''?null:Number(d.get('jersey_number')),position:d.get('position').trim()||null,status:d.get('status').trim()||'Aktif',group_name:d.get('group_name').trim()||null,management_role:d.get('management_role').trim()||null,performance_label:d.get('performance_label')||'Değerlendirilmedi',development_goal:String(d.get('development_goal')||'').trim(),...(d.has('birth_date')?{birth_date:d.get('birth_date')||null,joined_at:d.get('joined_at')||null,join_year:d.get('join_year')||null}:{})},s={};Object.keys(statLabels).forEach(k=>s[k]=numberValue(d.get(k)));var r=await supabase.rpc('club_save_player',{p_id:f.dataset.id,p_season:selectedSeason,p_player:p,p_stats:s});if(r.error)throw r.error;await saveNewReport(f.dataset.id,d.get('player_note')||'');f.querySelector('[name=player_note]').value='';var all=await supabase.from('players').select('*,player_season_stats(*)').is('archived_at',null).is('team_left_on',null);if(!all.error){await teamSummary(all.data||[]);setupFilters(all.data||[]);}msg.textContent='Bilgiler kaydedildi. Yeni rapor geçmişe eklendi.';applyFilters();return true;}catch(x){msg.textContent='Kaydedilemedi: '+x.message;return false;}finally{button.disabled=false;}}
async function addPlayer(e){
 e.preventDefault();
 const form=e.target, data=new FormData(form), button=form.querySelector('[type=submit]');
 let feedback=el('transfer-feedback');
 if(!feedback){
  feedback=document.createElement('div');feedback.id='transfer-feedback';feedback.className='hub-actions';
  form.after(feedback);
 }
 feedback.replaceChildren();
 const status=document.createElement('p');status.setAttribute('role','status');feedback.append(status);
 const name=data.get('full_name').trim();
 if(!name){status.textContent='Oyuncunun adını yaz.';return;}
 button.disabled=true;status.textContent='Oyuncu ekleniyor…';
 try{
  const r=await supabase.from('players').insert({
   full_name:name,jersey_number:data.get('jersey_number')===''?null:Number(data.get('jersey_number')),
   position:data.get('position').trim()||null,status:'Aktif',birth_date:data.get('birth_date')||null,
   joined_at:data.get('joined_at')||null,
   join_year:data.get('joined_at')?Number(String(data.get('joined_at')).slice(0,4)):data.get('join_year')?Number(data.get('join_year')):null
  }).select('id').single();
  if(r.error)throw r.error;
  var windowError=await saveJoinWindowField(form,r.data.id);
  form.reset();
  status.textContent=windowError?'Oyuncu kaydedildi, ilk maç bilgisi kaydedilemedi: '+windowError.message:'✓ '+name+' KAYDEDİLDİ. Şimdi aşağıdan giriş davetini oluştur.';
  if(staffCan('roster')||staffCan('links'))mountPlayerInvite(feedback,r.data.id);
  try{await loadAdmin();}catch(error){status.textContent=name+' kaydedildi. Oyuncu listesini yenilemek için sayfayı yenile.';}
 }catch(error){status.textContent=error.code==='23505'&&/players_full_name_key/.test(error.message)?'Bu isimde kayıt zaten var. Oyuncu dosyalarını ve Silinen Oyuncular listesini kontrol et. Silinen kaydı geri açabilir veya farklı bir oyuncuysa adını ayırt edecek şekilde yazabilirsin.':'Oyuncu eklenemedi: '+error.message;}
 finally{button.disabled=false;}
}

async function refresh(){window.MKSK_BOOT?.begin();try{return await refreshCore();}finally{window.MKSK_BOOT?.finish();}}
async function refreshCore(){var userResult=await supabase.auth.getUser();var user=userResult.data.user;if(!user){show("login-view");return;}var profileResult=await supabase.from("profiles").select("role,player_id").eq("id",user.id).single();if(profileResult.error){throw new Error("Bu hesap için yetki kaydı bulunamadı.");}var effectiveAdmin=profileResult.data.role==="admin";if(effectiveAdmin){var authCheck=await supabase.rpc('is_admin');if(authCheck.error)throw authCheck.error;effectiveAdmin=!!authCheck.data;}if(!effectiveAdmin){var access=await supabase.rpc("player_access_allowed");if(access.error)throw access.error;if(!access.data){await supabase.auth.signOut();show("login-view");throw new Error("Oyuncu erişiminiz yönetici tarafından kapatılmış.");}}activeRole=profileResult.data.role;if(!effectiveAdmin)activeRole="player";await setupSeasons(effectiveAdmin);if(effectiveAdmin){await loadAdmin();}else{el("roster").innerHTML="";if(el("roster-list"))el("roster-list").innerHTML="";await loadPlayer(profileResult.data.player_id);}}
async function start(){try{if(!config||!config.supabaseUrl||!config.supabaseAnonKey){throw new Error("Bağlantı ayarları eksik.");}supabase=createClient(config.supabaseUrl,config.supabaseAnonKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});window.MKSK_DB=supabase;inviteLoginUi();initLoginHelp();el("login-form").addEventListener("submit",async function(event){event.preventDefault();if(el("login-form").dataset.loginMode==="signup"){el("invite-signup-action").click();return;}await loginRequest(async function(){var response=await supabase.auth.signInWithPassword({email:el('email').value.trim(),password:el('password').value});if(response.error){var code=response.error.code||'';if(code==='invalid_credentials')throw new Error('E-posta veya uygulama şifresi uyuşmuyor. Bilgilerini kontrol et. İlk girişinse önce HESAP OLUŞTUR’u seç.');if(code==='email_not_confirmed')throw new Error('Hesap giriş ayarı henüz yenilenmemiş olabilir. Sayfayı yenile; sürerse yöneticine haber ver.');throw response.error;}loginStatus('GİRİŞ DOĞRULANDI, PANELİN AÇILIYOR...');await claimInvite();await refresh();},'GİRİŞ KONTROL EDİLİYOR... LÜTFEN BEKLE.');});el("logout").addEventListener("click",async function(){if(visitTimer)clearInterval(visitTimer);visitTimer=null;visitId=null;await supabase.auth.signOut();show("login-view");});await supabase.auth.getSession();if(helpRecoveryActive){showRecoveryView();return;}if(new URLSearchParams(location.search).has("giris-yardim")){show("login-view");openLoginHelp();return;}await refresh();}catch(error){el("login-error").textContent="Uygulama başlatılamadı: "+error.message;show("login-view");}finally{window.MKSK_BOOT?.finish();}}

async function saveNewReport(playerId,body){if(!body.trim())return;var u=(await supabase.auth.getUser()).data.user;var p=await supabase.from('profiles').select('player_id').eq('id',u.id).single();var name='Yönetici';if(p.data?.player_id){var who=await supabase.from('players').select('full_name').eq('id',p.data.player_id).single();name=who.data?.full_name||name;}var r=await supabase.from('player_report_history').insert({player_id:playerId,body:body.trim(),author_id:u.id,author_name:name});if(r.error)throw r.error;}
async function reportHistory(box,playerId,isAdmin){box.textContent='Raporlar yükleniyor...';var r=await supabase.from('player_report_history').select('*').eq('player_id',playerId).order('created_at',{ascending:false});if(r.error){box.textContent='Raporlar açılamadı: '+r.error.message;return;}var rows=r.data||[];box.innerHTML='<h4>Rapor geçmişi</h4><div class="active-reports"></div>'+(isAdmin?'<details><summary>Çöp kutusu</summary><div class="trash-reports"></div></details>':'');for(var h of rows){var target=box.querySelector(h.deleted_at?'.trash-reports':'.active-reports');if(!target)continue;var item=document.createElement('article');item.style.cssText='background:#e6f3ff;border-left:4px solid #aecbf0;padding:12px;margin:10px 0;border-radius:8px';var meta=document.createElement('small');meta.textContent=new Date(h.created_at).toLocaleString('tr-TR',{timeZone:'Europe/Istanbul'})+' · '+h.author_name;item.appendChild(meta);var body=document.createElement('p');body.textContent=h.body;body.style.whiteSpace='pre-wrap';item.appendChild(body);if(isAdmin){if(!h.deleted_at){var edit=document.createElement('button');edit.type='button';edit.textContent='Düzenle';edit.onclick=function(record,node){return function(){var t=document.createElement('textarea');t.value=record.body;t.rows=4;var save=document.createElement('button');save.type='button';save.textContent='Rapor değişikliğini kaydet';save.onclick=async function(){if(!t.value.trim())return;save.disabled=true;var q=await supabase.from('player_report_history').update({body:t.value.trim(),updated_at:new Date().toISOString()}).eq('id',record.id);if(q.error){save.disabled=false;alert(q.error.message);}else await reportHistory(box,playerId,true);};node.append(t,save);this.disabled=true;};}(h,item);item.appendChild(edit);}var action=document.createElement('button');action.type='button';action.textContent=h.deleted_at?'Geri al':'Çöp kutusuna taşı';action.onclick=function(record){return async function(){this.disabled=true;var q=await supabase.from('player_report_history').update({deleted_at:record.deleted_at?null:new Date().toISOString(),updated_at:new Date().toISOString()}).eq('id',record.id);if(q.error){this.disabled=false;alert(q.error.message);}else await reportHistory(box,playerId,true);};}(h);item.appendChild(action);}target.appendChild(item);}if(!rows.some(h=>!h.deleted_at))box.querySelector('.active-reports').textContent='Henüz rapor bulunmuyor.';}

async function shareStats(kind){try{el('admin-message').textContent='Tek sayfalık görsel hazırlanıyor...';var r=await supabase.from('players').select('*,player_season_stats(*)').is('archived_at',null).is('team_left_on',null);if(r.error)throw r.error;await applyAutoSuccess(r.data);var rank=kind!=='team',ids=new Set(Array.from(document.querySelectorAll('#roster-list .name-row[data-player]')).map(n=>n.dataset.player));if(rank)document.querySelectorAll('.player-edit[data-outside-filter="true"]').forEach(f=>ids.delete(f.dataset.id));var list=(r.data||[]).filter(p=>ids.has(p.id));if(!list.length)throw new Error('Filtreye uygun oyuncu yok.');var team={data:await fetchClubOverview()};if(team.error)throw team.error;function stats(p){return(p.player_season_stats||[]).find(s=>s.season===selectedSeason)||{};}var key=kind==='goals'?'goals':kind==='assists'?'assists':'matches',title={team:'Takım listesi',goals:'Gol krallığı',assists:'Asist krallığı',most:'En çok maça çıkanlar',least:'En az maça çıkanlar'}[kind]||'Takım listesi';list=positiveLeaders(list,kind,selectedSeason);if(!list.length)throw new Error(kind==='goals'?'Bu sezonda gol kaydı olan oyuncu yok.':'Bu sezonda asist kaydı olan oyuncu yok.');list.sort(rank?(a,b)=>(kind==='least'?1:-1)*(numberValue(stats(a)[key])-numberValue(stats(b)[key]))||a.full_name.localeCompare(b.full_name,'tr'):positionOrder);var cols=rank?[['SIRA',105],['OYUNCU ADI SOYADI',650],[kind==='goals'?'GOL SAYISI':kind==='assists'?'ASİST SAYISI':'MAÇ SAYISI',230]]:[['OYUNCU ADI SOYADI',500],['FORMA NUMARASI',125],['MEVKİ',125],['YÖNETİM GÖREVİ',370],['OYUNCUNUN GRUBU',210],['MAÇ SAYISI',130],['GOL SAYISI',130],['ASİST SAYISI',140],['YENİLEN GOL SAYISI',190],['MAÇIN ADAMI',190],['GENEL BAŞARI',220],['DİSİPLİN SEVK SAYISI',210],['ANTRENMAN SAYISI',200],['ANTRENMAN GOL SAYISI',210],['ANTRENMAN PUANI',190],['OYUNCU DURUMU',260],['PERFORMANS DURUMU',360]];var c=document.createElement('canvas'),w=cols.reduce((n,col)=>n+col[1],0)+60,rowH=rank?108:122,header=470;c.width=w;c.height=header+list.length*rowH+(rank?180:300);var x=c.getContext('2d'),logo=await loadClubLogo();x.fillStyle='#eef3fa';x.fillRect(0,0,w,c.height);x.fillStyle='#173f72';x.fillRect(0,0,w,275);x.fillStyle='#f6db31';x.fillRect(0,275,w,10);x.drawImage(logo,w-220,45,165,165);x.fillStyle='white';x.font='bold '+(rank?37:58)+'px Arial';x.fillText('MECİDİYE KARAHİSAR',35,78);x.fillText('SPOR KULÜBÜ',35,145);x.fillStyle='#f6db31';x.font='bold '+(rank?30:44)+'px Arial';x.fillText(title.toLocaleUpperCase('tr-TR'),35,205);x.fillStyle='white';x.font=(rank?23:32)+'px Arial';x.fillText(selectedSeason+' · '+new Date().toLocaleDateString('tr-TR',{timeZone:'Europe/Istanbul'})+' · '+list.length+' OYUNCU · TEK SAYFA',35,251);function lines(text,width,size){x.font='bold '+size+'px Arial';var rows=[''];String(text??'—').toLocaleUpperCase('tr-TR').split(/\s+/).forEach(word=>{var i=rows.length-1,test=(rows[i]+' '+word).trim();if(x.measureText(test).width>width-20&&rows[i])rows.push(word);else rows[i]=test;});return rows;}function cell(text,left,top,width,height,fill,bold=false,size=30){x.fillStyle=fill;x.fillRect(left,top,width,height);x.strokeStyle='#597da4';x.lineWidth=rank?2:3;x.strokeRect(left,top,width,height);var rows=lines(text,width,size);while((rows.length*size*1.12>height-14||rows.some(s=>x.measureText(s).width>width-16))&&size>18){size--;rows=lines(text,width,size);}x.font=(bold?'bold ':'')+size+'px Arial';x.fillStyle='#113456';x.textAlign='center';var yy=top+(height-rows.length*size*1.12)/2+size;rows.forEach((line,i)=>x.fillText(line,left+width/2,yy+i*size*1.12));x.textAlign='left';}var left=30;cols.forEach(([label,width],j)=>{var fill=j<=4?'#d8e7fb':j<=12?'#fff0b1':'#d5eee5';cell(label,left,300,width,170,fill,true,rank?30:32);left+=width;});list.forEach((p,i)=>{var s=stats(p),values=rank?[i+1,p.full_name,numberValue(s[key])]:[p.full_name,p.jersey_number??'—',p.position||'—',p.management_role||'—',p.group_name||'—',numberValue(s.matches),numberValue(s.goals),numberValue(s.assists),numberValue(s.goals_conceded),numberValue(s.man_of_match),(s.manager_percent==null?'—':s.manager_percent+'%'),numberValue(s.discipline_referrals),numberValue(s.attendance_matches),numberValue(s.attendance_goals),numberValue(s.attendance_points),p.status||'Aktif',p.performance_label||'Değerlendirilmedi'];var left=30;cols.forEach(([label,width],j)=>{var pinned=!rank&&pinnedPlayer(p),fill=pinned?'#fff1a5':i%2?(j<5?'#e6effb':j<13?'#fff9e4':'#e8f6f0'):'#fff';cell(values[j],left,header+i*rowH,width,rowH,fill,true,rank?32:36);left+=width;});});var foot=c.height-(rank?150:270);x.fillStyle='#173f72';x.fillRect(0,foot,w,rank?150:270);x.fillStyle='#f6db31';x.font='bold '+(rank?24:36)+'px Arial';x.fillText('TAKIM: '+team.data.matches+' MAÇ · '+(r.data||[]).reduce((a,p)=>a+numberValue(stats(p).goals),0)+' GOL · '+(r.data||[]).reduce((a,p)=>a+numberValue(stats(p).goals_conceded),0)+' YENİLEN GOL',35,foot+55);x.fillStyle='white';x.font=(rank?23:32)+'px Arial';if(!rank){x.fillText('GALİBİYET: '+team.data.wins+' · BERABERLİK: '+team.data.draws+' · MAĞLUBİYET: '+team.data.losses+' · BAŞARI: '+(team.data.success==null?'—':team.data.success+'%'),35,foot+112);x.fillText('KURULUŞ: 11.06.2008',35,foot+166);}x.fillText('ŞEREFİNLE OYNA, ŞEREFİNLE KAZAN',35,foot+(rank?112:225));var blob=await new Promise(resolve=>c.toBlob(resolve,'image/png'));if(!blob)throw new Error('Görsel oluşturulamadı.');var file=new File([blob],'mksk-'+kind+'-tek-sayfa.png',{type:'image/png'}),url=URL.createObjectURL(blob),d=document.createElement('dialog');d.className='share-preview';d.style.cssText='width:min(94vw,1200px);max-height:90vh;overflow:auto;border:0;border-radius:18px;padding:20px';d.innerHTML='<h3>'+safe(title)+' — tek sayfa</h3><p>Tüm sütunlar tek görseldedir. Telefonunda yakınlaştırarak okuyabilirsin. WhatsApp kalitesini korumak için dosya / belge olarak gönderebilirsin.</p><img style="width:100%" alt="Tek sayfalık okunaklı takım tablosu"><p><a class="download-image">Görseli indir</a> <button class="one-share" type="button">Görseli paylaş</button> <button class="close-preview" type="button">Kapat</button></p><p class="share-status"></p>';d.querySelector('img').src=url;d.querySelector('a').href=url;d.querySelector('a').download=file.name;d.querySelector('.close-preview').onclick=()=>d.close();d.querySelector('.one-share').onclick=async()=>{try{if(navigator.share&&navigator.canShare?.({files:[file]}))await navigator.share({title:'MECİDİYE KARAHİSAR SPOR KULÜBÜ',files:[file]});else d.querySelector('.share-status').textContent='Görseli indirip gönderebilirsin.';}catch(e){if(e.name!=='AbortError')d.querySelector('.share-status').textContent='Paylaşım açılamadı. Görseli indirip gönderebilirsin.';}};d.onclose=()=>{URL.revokeObjectURL(url);d.remove();};document.body.appendChild(d);d.showModal();el('admin-message').textContent='Tek sayfalık görsel hazır.';}catch(e){el('admin-message').textContent='Görsel hazırlanamadı: '+e.message;}}

document.addEventListener('click',e=>{var b=e.target.closest('#mksk-share-report,#share-report,.rank-share');if(b){e.preventDefault();shareStats(b.dataset.rank||'team');}});


var dashboardPage='roster';
function setupDashboardSections(){var nav=el('dashboard-nav');if(!nav){nav=document.createElement('nav');nav.id='dashboard-nav';nav.className='dashboard-tabs';nav.setAttribute('aria-label','Yönetici bölümleri');nav.innerHTML=[['roster','Oyuncular'],['statistics','İstatistikler'],['messages','Oyuncu mesajları'],['visits','AKTİF KULLANIM / GİRİŞLER'],['settings','Sezon / ayarlar']].map(([k,l])=>'<button type="button" data-page="'+k+'">'+l+'</button>').join('');document.querySelector('.admin-heading').after(nav);nav.querySelectorAll('button').forEach(b=>b.onclick=()=>setDashboardPage(b.dataset.page));}var share=el('share-actions');if(!share){share=document.createElement('div');share.id='share-actions';share.className='admin-actions';document.querySelectorAll('.admin-heading .admin-actions button').forEach(b=>share.appendChild(b));el('roster-list').before(share);}var filter=el('roster-filters');if(filter&&!filter.querySelector('details')){var d=document.createElement('details'),s=document.createElement('summary');s.textContent='Arama ve filtre seçenekleri';d.appendChild(s);Array.from(filter.children).forEach(n=>d.appendChild(n));filter.appendChild(d);}var add=el('add-player-area');if(!add){add=document.createElement('details');add.id='add-player-area';add.className='card';var summary=document.createElement('summary');summary.textContent='Yeni oyuncu ekle';add.appendChild(summary);var f=el('add-player-form');f.before(add);add.appendChild(f);}setDashboardPage(dashboardPage);}
function setDashboardPage(page){dashboardPage=page;var cadro=page==='roster'||page==='statistics';el('search').hidden=!cadro;[['roster-list',cadro],['roster-filters',cadro],['roster',cadro],['add-player-area',page==='roster'],['share-actions',page==='statistics'],['team-summary',cadro],['admin-inbox',page==='messages'],['visit-panel',page==='visits'],['season-controls',page==='settings']].forEach(([id,visible])=>{if(el(id))el(id).hidden=!visible;});var box=el('roster-list');if(box){var names=box.querySelector('.roster-name-list'),table=box.querySelector('.roster-table-view');if(names)names.hidden=page==='statistics';if(table)table.hidden=page!=='statistics';}if(el('dashboard-nav'))el('dashboard-nav').querySelectorAll('button').forEach(b=>{b.classList.toggle('active',b.dataset.page===page);b.setAttribute('aria-pressed',String(b.dataset.page===page));});var titles={roster:'Oyuncu listesi',statistics:'Takım ve oyuncu istatistikleri',messages:'Oyuncu mesajları',visits:'AKTİF KULLANIM / GİRİŞLER',settings:'Sezon ayarları'};document.querySelector('.admin-heading h2').textContent=titles[page]||'Oyuncu listesi';if(page==='messages'&&el('admin-inbox'))el('admin-inbox').querySelector('details').open=true;if(page==='visits'&&el('visit-panel'))el('visit-panel').querySelector('button').click();}
function playerAccessControls(f){var box=f.querySelector('.player-access-controls');if(!box){box=document.createElement('section');box.className='player-access-controls';f.querySelector('.data-entry-body').appendChild(box);}var id=f.dataset.id;box.innerHTML='<h4>Hesap ve yetki yönetimi</h4><p>Erişim: <strong>'+(f.dataset.disabled==='true'?'Kapalı':'Açık')+'</strong> · '+safe(accountRoles[id]==='admin'?'Yönetici':accountRoles[id]?'Oyuncu hesabı':'Hesap henüz bağlı değil')+'</p><button type="button" class="access-row '+(f.dataset.disabled==='true'?'reopen':'')+'">'+(f.dataset.disabled==='true'?'Erişimi aç':'Sistemden çıkar')+'</button>'+(canManageRoles?'<button type="button" class="manager-row" '+(!accountRoles[id]?'disabled title="Önce oyuncu davetiyle hesabını bağlamalı"':'')+'>'+(accountRoles[id]==='admin'?'GÖREVDEN AL':'Yönetici yap')+'</button>':'');box.querySelector('.access-row').onclick=()=>changePlayerAccess(id,box.querySelector('.access-row'));if(box.querySelector('.manager-row'))box.querySelector('.manager-row').onclick=()=>changeManagerRole(id,box.querySelector('.manager-row'));}
function openPlayerEditor(id){document.querySelectorAll('.player-row').forEach(a=>{var f=a.querySelector('form'),chosen=f.dataset.id===id;a.classList.toggle('editing',chosen);a.hidden=!chosen;if(chosen){playerAccessControls(f);a.querySelector('details').open=true;a.scrollIntoView({behavior:'smooth',block:'start'});}});}
function showPlayerStatistics(id){var f=Array.from(document.querySelectorAll('.player-edit')).find(f=>f.dataset.id===id);if(!f)return;var value=k=>k==='success_rate'?(f.querySelector('[name=success_rate]').value||'—'):k==='missed_matches'?String(missedMatches(f.querySelector('[name=matches]').value,f.dataset.id)):f.querySelector('[name='+k+']').value,d=document.createElement('dialog');d.className='player-stat-dialog';d.innerHTML='<img class="panel-logo" src="güncel logo.jfif" alt="Takım logosu"><p class="eyebrow">MECİDİYE KARAHİSAR SPOR KULÜBÜ</p><h2>'+safe(value('full_name'))+'</h2><p>'+safe(selectedSeason)+' · Forma '+safe(value('jersey_number')||'—')+' · '+safe(value('position')||'Mevki belirtilmemiş')+'</p>'+performanceBadge(value('performance_label'))+'<h3>İstatistikler</h3><div class="summary-grid">'+Object.entries(displayStatLabels).filter(([k])=>k!=='points').map(([k,label])=>playerHtml(label,safe(value(k))+(k==='success_rate'?'%':''))).join('')+'</div><p>Grup: '+safe(value('group_name')||'—')+' · Yönetim görevi: '+safe(value('management_role')||'—')+'</p><h3>Gelişim hedefleri</h3><p class="development-text">'+safe(value('development_goal')||'Henüz hedef yazılmadı.')+'</p><button type="button">Kapat</button>';d.querySelector('button').onclick=()=>d.close();d.onclose=()=>d.remove();document.body.appendChild(d);d.showModal();}
function renderRosterList(forms){var box=el('roster-list');if(!box){box=document.createElement('section');box.id='roster-list';el('roster').before(box);}box.innerHTML='<div class="list-title"><h3>'+forms.length+' oyuncu</h3><span>Oyuncunun adına basarak istatistiklerini görebilirsin.</span></div><div class="roster-name-list">'+forms.map(f=>{var value=k=>k==='success_rate'?(f.querySelector('[name=success_rate]').value||'—'):k==='missed_matches'?String(missedMatches(f.querySelector('[name=matches]').value,f.dataset.id)):f.querySelector('[name='+k+']').value,pinned=pinnedPlayer({full_name:value('full_name')});return '<article class="name-row '+(pinned?'pinned-name':'')+'" data-player="'+f.dataset.id+'"><span class="jersey-circle">'+safe(value('jersey_number')||'—')+'</span><div class="name-info"><button type="button" class="open-stats">'+safe(value('full_name'))+'</button><small>'+safe(value('position')||'Mevki belirtilmemiş')+(pinned?' · Sabit oyuncu':'')+(f.dataset.outsideFilter==='true'?' · Filtre dışında':'')+'</small>'+performanceBadge(value('performance_label'))+'</div><div class="name-actions"><button type="button" class="open-stats">İstatistikleri gör</button><button type="button" class="edit-row">Oyuncuyu düzenle</button></div></article>';}).join('')+'</div><div class="roster-table-view" '+(dashboardPage!=='statistics'?'hidden':'')+'><div class="table-scroll"><table><thead><tr><th>Oyuncu</th><th>Forma</th><th>Mevki</th>'+Object.values(displayStatLabels).map(l=>'<th>'+safe(l)+'</th>').join('')+'<th>Grup</th><th>Yönetim görevi</th><th>Durum</th><th>Performans</th><th>İşlem</th></tr></thead><tbody>'+forms.map(f=>{var value=k=>k==='success_rate'?(f.querySelector('[name=success_rate]').value||'—'):k==='missed_matches'?String(missedMatches(f.querySelector('[name=matches]').value,f.dataset.id)):f.querySelector('[name='+k+']').value;return '<tr data-player="'+f.dataset.id+'" class="'+(pinnedPlayer({full_name:value('full_name')})?'pinned-row':'')+'"><td><strong>'+safe(value('full_name'))+'</strong></td><td>'+safe(value('jersey_number')||'—')+'</td><td>'+safe(value('position')||'—')+'</td>'+Object.keys(displayStatLabels).map(k=>'<td>'+safe(value(k))+(k==='success_rate'?'%':'')+'</td>').join('')+'<td>'+safe(value('group_name')||'—')+'</td><td>'+safe(value('management_role')||'—')+'</td><td>'+safe(value('status'))+'</td><td>'+performanceBadge(value('performance_label'))+'</td><td><button type="button" class="edit-row">Oyuncuyu düzenle</button></td></tr>';}).join('')+'</tbody></table></div></div>'+(forms.length?'':'<p>Bu filtrelere uygun oyuncu yok.</p>');box.querySelectorAll('.open-stats').forEach(b=>b.onclick=()=>showPlayerStatistics(b.closest('[data-player]').dataset.player));box.querySelectorAll('.edit-row').forEach(b=>b.onclick=()=>openPlayerEditor(b.closest('[data-player]').dataset.player));document.querySelectorAll('.player-row.editing .player-edit').forEach(playerAccessControls);if(dashboardPage==='statistics')box.querySelector('.roster-name-list').hidden=true;}
async function changePlayerAccess(id,b){var f=Array.from(document.querySelectorAll('.player-edit')).find(f=>f.dataset.id===id),disabled=f.dataset.disabled!=='true',name=f.querySelector('[name=full_name]').value;if(!confirm(name+' için '+(disabled?'uygulama erişimi kapatılacak. İstatistikler ve raporlar silinmez.'+(accountRoles[id]==='admin'?' Yönetici yetkisi de kaldırılacak.':''):'uygulama erişimi yeniden açılacak.')+' Onaylıyor musun?'))return;b.disabled=true;var r=await supabase.rpc('set_player_access',{target_player:id,disabled});if(r.error){el('admin-message').textContent='Erişim değiştirilemedi: '+r.error.message;b.disabled=false;return;}f.dataset.disabled=String(disabled);if(disabled&&accountRoles[id]==='admin')accountRoles[id]='player';el('admin-message').textContent=name+' — Erişim '+(disabled?'kapatıldı. Eski kullanılmamış davetler iptal edildi.':'açıldı. Oyuncu kendi hesabıyla tekrar girebilir.');applyFilters();}

async function playerMessageBox(playerId){var box=el('player-message-box');if(!box){box=document.createElement('section');box.id='player-message-box';box.className='card';el('player-view').appendChild(box);}box.innerHTML='<h3>Yönetime mesaj gönder</h3><p>Mesajını yalnızca yöneticiler ve sen görebilirsin.</p><form><label>Mesajın<textarea name="message" maxlength="2000" rows="4" required placeholder="Takım yönetimine iletmek istediğin mesajı yaz"></textarea></label><button type="submit">Mesajı gönder</button><p class="message-status" aria-live="polite"></p></form><section class="sent-messages-panel" hidden><h3>Gönderdiklerim</h3><div class="sent-messages" role="status"></div></section>';async function history(){var r=await supabase.from('player_messages').select('body,created_at,read_at').eq('player_id',playerId).is('deleted_at',null).order('created_at',{ascending:false}).limit(100),area=box.querySelector('.sent-messages');if(r.error){area.textContent='Mesajlar yüklenemedi: '+r.error.message;return;}area.innerHTML=(r.data||[]).map(m=>'<article class="message-item"><small>'+safe(new Date(m.created_at).toLocaleString('tr-TR'))+' · '+(m.read_at?'Okundu':'Gönderildi')+'</small><p>'+safe(m.body)+'</p></article>').join('')||'<p>Henüz mesaj göndermedin.</p>';}box.refreshHistory=history;box.querySelector('form').onsubmit=async e=>{e.preventDefault();if(window.MKSK_PLAYER_PREVIEW)return;var f=e.target,b=f.querySelector('button'),status=f.querySelector('.message-status'),body=new FormData(f).get('message').trim();if(!body)return;b.disabled=true;status.textContent='Gönderiliyor...';try{var r=await supabase.from('player_messages').insert({player_id:playerId,body});if(r.error)throw r.error;f.reset();status.textContent='Mesajın yönetime gönderildi.';}catch(error){status.textContent='Gönderilemedi: '+error.message;}finally{b.disabled=false;}};}
async function adminInbox(){var box=el('admin-inbox');if(!box){box=document.createElement('section');box.id='admin-inbox';box.className='card';el('add-player-form').after(box);}box.innerHTML='<details><summary>Oyuncu mesajları <span class="unread-count"></span></summary><p>Oyunculardan gelen özel mesajlar. Okuduğun mesajı işaretleyebilirsin.</p><button type="button" class="refresh-inbox">Mesajları yenile</button><label>Mesaj filtresi<select class="inbox-filter"><option value="all">Tüm mesajlar</option><option value="unread">Okunmamış mesajlar</option><option value="read">Okunmuş mesajlar</option></select></label><div class="inbox-results"></div><button type="button" class="more-messages">Daha fazla mesaj yükle</button></details>';var page=0,rows=[],unread=await supabase.from('player_messages').select('id',{count:'exact',head:true}).is('read_at',null);box.querySelector('.unread-count').textContent=unread.error?'(sayı yüklenemedi)':'('+unread.count+' okunmamış)';async function load(reset){if(reset){page=0;rows=[];}var area=box.querySelector('.inbox-results'),q=supabase.from('player_messages').select('id,body,created_at,read_at,players(full_name)').order('created_at',{ascending:false}).range(page*50,page*50+49),filter=box.querySelector('select').value;if(filter==='unread')q=q.is('read_at',null);if(filter==='read')q=q.not('read_at','is',null);var r=await q;if(r.error){area.textContent='Mesajlar yüklenemedi: '+r.error.message;return;}rows=rows.concat(r.data||[]);page++;area.innerHTML=rows.map(m=>'<article class="message-item '+(!m.read_at?'unread':'')+'" data-message="'+m.id+'"><strong>'+safe(m.players?.full_name||'Oyuncu')+'</strong><small>'+safe(new Date(m.created_at).toLocaleString('tr-TR'))+' · '+(m.read_at?'Okundu':'Yeni mesaj')+'</small><p>'+safe(m.body)+'</p>'+(!m.read_at?'<button type="button" class="mark-read">Okundu işaretle</button>':'')+'</article>').join('')||'<p>Bu bölümde henüz mesaj yok.</p>';box.querySelector('.more-messages').hidden=(r.data||[]).length<50;area.querySelectorAll('.mark-read').forEach(b=>b.onclick=async()=>{b.disabled=true;var r=await supabase.from('player_messages').update({read_at:new Date().toISOString()}).eq('id',b.closest('article').dataset.message);if(r.error){b.disabled=false;alert(r.error.message);return;}await load(true);var c=await supabase.from('player_messages').select('id',{count:'exact',head:true}).is('read_at',null);if(!c.error)box.querySelector('.unread-count').textContent='('+c.count+' okunmamış)';});}box.querySelector('details').ontoggle=()=>{if(box.querySelector('details').open)load(true);};box.querySelector('.refresh-inbox').onclick=()=>load(true);box.querySelector('select').onchange=()=>load(true);box.querySelector('.more-messages').onclick=()=>load(false);}

function requestManagerContact(name){
 return new Promise(resolve=>{
  const d=document.createElement('dialog');d.className='player-hub-dialog';
  d.innerHTML='<header><h2>YÖNETİCİ İLETİŞİMİ</h2><button type="button" class="close">KAPAT ×</button></header><p class="manager-contact-name"></p><p>Bu telefon Yönetime Ulaş bölümünde oyunculara görünür.</p><form><label>PAYLAŞILACAK TELEFON<input name="phone" type="tel" placeholder="05xx xxx xx xx" required maxlength="30" style="font-size:16px"></label><label><input name="share" type="checkbox" required> Bu numaranın oyunculara gösterilmesini onaylıyorum.</label><button type="submit">YÖNETİCİYİ EKLE</button></form>';
  d.querySelector('.manager-contact-name').textContent=name;
  let value=null;d.querySelector('.close').onclick=()=>d.close();
  d.querySelector('form').onsubmit=e=>{e.preventDefault();value=d.querySelector('[name=phone]').value.trim();d.close();};
  d.onclose=()=>{d.remove();resolve(value);};document.body.appendChild(d);d.showModal();
 });
}
async function changeManagerRole(id,b){
 const f=Array.from(document.querySelectorAll('.player-edit')).find(f=>f.dataset.id===id);
 if(!f)return false;
 const enabled=accountRoles[id]!=='admin',name=f.querySelector('[name=full_name]').value;
 let phone=null;
 if(enabled){phone=await requestManagerContact(name);if(!phone)return false;}
 else if(!confirm(name+' GÖREVDEN ALINACAK. Yönetici yetkileri ve iletişim listesindeki kaydı kapatılacak. Oyuncu kaydı korunacak.'))return false;
 b.disabled=true;
 try{
  const r=enabled?await supabase.rpc('club_set_manager_contact',{p_player:id,p_phone:phone,p_promote:true}):await supabase.rpc('set_player_manager',{target_player:id,enabled:false});
  if(r.error)throw r.error;
  accountRoles[id]=enabled?'admin':'player';
  if(!enabled){
   const title=f.querySelector('[name=management_role]');if(title)title.value='';
   const person=clubMetadataRows.find(p=>p.id===id);if(person)person.management_role=null;
  }
  el('admin-message').textContent=name+(enabled?' yönetici yapıldı ve Yönetime Ulaş listesine eklendi.':' görevden alındı.');
  applyFilters();return true;
 }catch(error){el('admin-message').textContent='İşlem yapılamadı: '+error.message;alert('İşlem yapılamadı: '+error.message);return false;}
 finally{b.disabled=false;}
}

setInterval(async()=>{if(!supabase||!activeRole)return;var u=(await supabase.auth.getUser()).data.user;if(!u)return;var p=await supabase.from('profiles').select('role').eq('id',u.id).single();if(!p.error&&p.data.role!==activeRole){try{await refresh();}catch(e){show('login-view');el('login-error').textContent=e.message;}}},30000);

function penaltyServedCount(p){return (p.served_matches||[]).length+(p.auto_served||[]).length;}
function penaltyState(p){return p.cancelled?'İptal edildi':penaltyServedCount(p)>=p.total_matches?'Tamamlandı':'Devam ediyor';}
async function attachPenaltyService(rows,playerId){
 const r=await supabase.rpc('club_penalty_service',{p_season:selectedSeason,p_player:playerId||null});
 if(r.error)throw r.error;
 const byId=new Map();for(const item of r.data||[]){if(!byId.has(item.penalty_id))byId.set(item.penalty_id,[]);byId.get(item.penalty_id).push(item);}
 return rows.map(p=>({...p,auto_served:byId.get(p.id)||[]}));
}
function penaltyAutoLabel(m){return formatClubDate(m.date)+' · '+m.opponent+' (OTOMATİK)';}
function penaltyTopHtml(rows){const active=rows.filter(p=>penaltyState(p)==='Devam ediyor');return active.length?'<section class="penalty-top-banner"><h3>⚠ AKTİF CEZALAR</h3>'+active.map(p=>'<article><strong>'+safe(p.players?.full_name||'CEZAM')+'</strong><p>'+safe(p.reason)+'</p><b>KALAN '+Math.max(0,p.total_matches-penaltyServedCount(p))+' MAÇ</b> · TOPLAM '+p.total_matches+'</article>').join('')+'</section>':'';}
function penaltyTopStyle(){if(el('penalty-top-style'))return;const s=document.createElement('style');s.id='penalty-top-style';s.textContent='.penalty-top-banner{background:#fff1e1;color:#542900;border:2px solid #c76b22;border-radius:14px;padding:14px;margin:12px 0;overflow-wrap:anywhere}.penalty-top-banner h3{margin:0 0 8px;font-size:17px}.penalty-top-banner article{background:#fffaf3;border-radius:9px;padding:10px;margin:6px 0}.penalty-top-banner p{margin:4px 0}.penalty-top-banner b{color:#843b00}';document.head.append(s);}
function penaltyDate(){return new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Istanbul'}).format(new Date());}
function penaltyFields(p){return '<label>Ceza nedeni<textarea name="reason" maxlength="2000" required>'+safe(p.reason||'')+'</textarea></label><label>Yönetici açıklaması<textarea name="note" maxlength="4000">'+safe(p.note||'')+'</textarea></label><div class="stats-form"><label>Verildiği tarih<input name="given_on" type="date" required value="'+safe(p.given_on||penaltyDate())+'"></label><label>Toplam ceza maçı<input name="total_matches" type="number" min="1" max="100" step="1" required value="'+(p.total_matches||1)+'"></label></div><label>Cezanın çekildiği maçlar (her satıra bir maç)<textarea name="served" rows="4" maxlength="20000" placeholder="14.10.2026 — Rakip takım">'+safe((p.served_matches||[]).join('\n'))+'</textarea></label><p>Elle çekilen eski maçları yazabilirsin. Yeni işlenen maçlarda oyuncu oynamadıysa ceza otomatik azalır.</p>';}
function choosePenaltyReferral(){
 return new Promise(resolve=>{
  const d=document.createElement('dialog');d.style.cssText='width:min(420px,calc(100vw - 24px));border:2px solid #27858a;border-radius:14px;padding:18px;background:#f1f6fc;color:#17354f';
  d.innerHTML='<h3>CEZAYI SİL</h3><p>Bu cezaya bağlı disiplin sevki de silinsin mi?</p><div style="display:grid;gap:8px"><button type="button" data-choice="remove">CEZA VE SEVKİ SİL</button><button type="button" data-choice="keep">YALNIZCA CEZAYI SİL</button><button type="button" data-choice="cancel">VAZGEÇ</button></div>';
  let choice=null;d.querySelectorAll('button').forEach(b=>{b.style.cssText='min-height:44px;border:1px solid #8daec2;border-radius:9px;background:#173c62;color:white;font-weight:bold';b.onclick=()=>{choice=b.dataset.choice==='cancel'?null:b.dataset.choice==='keep';d.close();};});
  d.onclose=()=>{d.remove();resolve(choice);};document.body.append(d);d.showModal();
 });
}
async function refreshDisciplineReferralCounts(){
 try{
  const r=await supabase.from('player_season_stats').select('player_id,discipline_referrals').eq('season',selectedSeason);
  if(!r.error){const counts=new Map((r.data||[]).map(s=>[s.player_id,s.discipline_referrals??0]));document.querySelectorAll('.player-edit').forEach(f=>{const input=f.querySelector('[name=discipline_referrals]');if(input){input.value=counts.get(f.dataset.id)||0;input.readOnly=true;}});applyFilters();}
 }catch{}
 document.dispatchEvent(new Event('mksk-player-directory-refresh'));
}
async function penaltiesPanel(isAdmin,playerId){var id=isAdmin?'admin-penalties':'player-penalties',box=el(id);if(!box){box=document.createElement('section');box.id=id;box.className='card';box.hidden=true;el(isAdmin?'admin-view':'player-view').appendChild(box);}box.innerHTML='<h3>'+ (isAdmin?'Disiplin Kurulu':'Cezalarım')+'</h3><p class="discipline-panel-note">DİSİPLİN SEVKİ, UYARI VE CEZA KAYITLARINI BURADAN YÖNET. HER CEZA KAYDI SEVK SAYISINA OTOMATİK 1 EKLER.</p><div class="penalty-alert" role="status"></div>'+(isAdmin?'<details><summary>Yeni sevk / ceza ekle</summary><form class="new-penalty"><label>Oyuncu<select name="player_id" required>'+Array.from(document.querySelectorAll('.player-edit')).map(f=>'<option value="'+safe(f.dataset.id)+'">'+safe(f.querySelector('[name=full_name]').value)+'</option>').join('')+'</select></label>'+penaltyFields({})+'<button type="submit">Cezayı kaydet</button><p class="penalty-message" aria-live="polite"></p></form></details>':'')+'<label>Ceza filtresi<select class="penalty-filter"><option value="">Tümü</option><option>Devam ediyor</option><option>Tamamlandı</option><option>İptal edildi</option></select></label><button type="button" class="refresh-penalties">Cezaları yenile</button><div class="penalty-results"></div>';var rows=[];
async function load(){var q=supabase.from('player_penalties').select('*,players(full_name,archived_at,team_left_on)').eq('season',selectedSeason).order('given_on',{ascending:false}).order('created_at',{ascending:false});if(!isAdmin)q=q.eq('player_id',playerId).eq('cancelled',false);var all=[];for(var offset=0;;offset+=500){var r=await q.range(offset,offset+499);if(r.error){box.querySelector('.penalty-results').textContent='Cezalar yüklenemedi: '+r.error.message;return;}all.push(...r.data);if(r.data.length<500)break;}try{rows=await attachPenaltyService(all.filter(p=>p.players&&!p.players.archived_at&&!p.players.team_left_on),isAdmin?null:playerId);}catch(e){box.querySelector('.penalty-results').textContent='Ceza hesabı yüklenemedi: '+e.message;return;}draw();}
function draw(){penaltyTopStyle();let top=box.querySelector('.penalty-top');if(!top){top=document.createElement('div');top.className='penalty-top';box.querySelector('.penalty-alert').before(top);}top.innerHTML=penaltyTopHtml(rows);var filter=box.querySelector('.penalty-filter').value,completed=rows.filter(p=>penaltyState(p)==='Tamamlandı').length;box.querySelector('.penalty-alert').textContent=isAdmin&&completed?completed+' cezanın maçları tamamlandı. Oyuncuların cezaları bitti.':'';box.querySelector('.penalty-results').innerHTML=rows.filter(p=>!filter||penaltyState(p)===filter).map(p=>{var state=penaltyState(p),remaining=p.cancelled?0:Math.max(0,p.total_matches-penaltyServedCount(p));return '<article class="penalty-item" data-hub-player="'+p.player_id+'" data-penalty="'+p.id+'" style="background:'+(p.cancelled?'#edf0f5':remaining?'#fff0e5':'#e5f7ee')+';border-left:5px solid '+(remaining?'#e67835':'#218c65')+';padding:18px;border-radius:14px;margin:14px 0"><h4>'+safe(p.players?.full_name||'Oyuncu')+'</h4><strong>'+safe(state)+'</strong><p>'+safe(p.given_on)+' · '+safe(p.reason)+'</p><p style="white-space:pre-wrap">'+safe(p.note)+'</p><div class="summary-grid">'+playerHtml('Toplam ceza',p.total_matches+' maç')+playerHtml('Tamamlanan',penaltyServedCount(p)+' maç')+playerHtml('Kalan',remaining+' maç')+'</div><details><summary>Cezanın çekildiği maçlar</summary><ul>'+[...(p.served_matches||[]),...(p.auto_served||[]).map(penaltyAutoLabel)].map(m=>'<li>'+safe(m)+'</li>').join('')+'</ul></details>'+(isAdmin?'<button type="button" class="edit-penalty">Cezayı düzenle / maç işle</button><button type="button" class="cancel-penalty">'+(p.cancelled?'Geri al':'Cezayı sil')+'</button>':'')+'</article>';}).join('')||'<p>Bu sezon ve filtre için ceza bulunmuyor.</p>';box.querySelectorAll('.edit-penalty').forEach(b=>b.onclick=()=>edit(rows.find(p=>p.id===b.closest('article').dataset.penalty)));box.querySelectorAll('.cancel-penalty').forEach(b=>b.onclick=async()=>{var p=rows.find(p=>p.id===b.closest('article').dataset.penalty);let keep=false;if(p.cancelled){if(!confirm('Ceza yeniden aktif edilsin mi?'))return;}else{keep=await choosePenaltyReferral();if(keep===null)return;}b.disabled=true;var r=await supabase.from('player_penalties').update({cancelled:!p.cancelled,referral_retained:!p.cancelled&&keep}).eq('id',p.id);if(r.error){alert(r.error.message);b.disabled=false;}else {await load();void refreshDisciplineReferralCounts();}});}
async function save(f,p){var d=new FormData(f),total=Number(d.get('total_matches')),matches=String(d.get('served')||'').split('\n').map(x=>x.trim()).filter(Boolean),msg=f.querySelector('.penalty-message'),b=f.querySelector('button[type=submit]');if(new Set(matches.map(x=>x.toLocaleLowerCase('tr-TR'))).size!==matches.length||matches.length>total||matches.some(x=>x.length>250)){msg.textContent='Maçlar tekrarlanmamalı, toplam cezayı aşmamalı ve her satır en fazla 250 karakter olmalı.';return;}var payload={reason:String(d.get('reason')).trim(),note:String(d.get('note')).trim(),given_on:d.get('given_on'),total_matches:total,served_matches:matches};if(!payload.reason){msg.textContent='Ceza nedenini yaz.';return;}b.disabled=true;msg.textContent='Kaydediliyor...';try{var q=p?supabase.from('player_penalties').update(payload).eq('id',p.id):supabase.from('player_penalties').insert({...payload,player_id:d.get('player_id'),season:selectedSeason});var r=await q;if(r.error)throw r.error;msg.textContent='Ceza kaydedildi. Disiplin sevki otomatik güncellendi.';await load();void refreshDisciplineReferralCounts();return true;}catch(e){msg.textContent='Kaydedilemedi: '+e.message;return false;}finally{b.disabled=false;}}
function edit(p){var dialog=document.createElement('dialog');dialog.style.cssText='width:min(92vw,700px);max-height:90vh;overflow:auto;border:0;border-radius:18px';dialog.innerHTML='<h3>Ceza düzenle</h3><form>'+penaltyFields(p)+'<button type="submit">Değişiklikleri kaydet</button><p class="penalty-message" aria-live="polite"></p></form><button type="button" class="close-penalty">Kapat</button>';dialog.querySelector('form').onsubmit=async e=>{e.preventDefault();if(await save(e.target,p))dialog.close();};dialog.querySelector('.close-penalty').onclick=()=>dialog.close();dialog.onclose=()=>dialog.remove();document.body.appendChild(dialog);dialog.showModal();}
if(isAdmin)box.querySelector('.new-penalty').onsubmit=async e=>{e.preventDefault();if(await save(e.target,null))e.target.reset();};box.querySelector('.refresh-penalties').onclick=load;box.querySelector('.penalty-filter').onchange=draw;await load();}
var beforePenaltyAdmin=loadAdmin;loadAdmin=async function(){await beforePenaltyAdmin();await penaltiesPanel(true);var nav=el('dashboard-nav');if(!nav.querySelector('[data-page=penalties]')){var b=document.createElement('button');b.type='button';b.dataset.page='penalties';b.textContent='DİSİPLİN KURULU';b.onclick=()=>setDashboardPage('penalties');nav.appendChild(b);}setDashboardPage(dashboardPage);};
var beforePenaltyPlayer=loadPlayer;loadPlayer=async function(id){await beforePenaltyPlayer(id);await penaltiesPanel(false,id);var nav=el('player-nav'),b=document.createElement('button');b.type='button';b.dataset.playerPage='penalties';b.textContent='Cezalarım';b.onclick=()=>setPlayerPage('penalties');nav.appendChild(b);setPlayerPage(playerDashboardPage);};
var beforePenaltyAdminPage=setDashboardPage;setDashboardPage=function(page){beforePenaltyAdminPage(page);if(el('admin-penalties'))el('admin-penalties').hidden=page!=='penalties';if(page==='penalties')document.querySelector('.admin-heading h2').textContent='DİSİPLİN KURULU';};
var beforePenaltyPlayerPage=setPlayerPage;setPlayerPage=function(page){beforePenaltyPlayerPage(page);if(el('player-penalties'))el('player-penalties').hidden=page!=='penalties';};


function penaltyTheme(){var style=document.createElement('style');style.textContent='#admin-penalties,#player-penalties,.penalty-stats-summary{background:linear-gradient(135deg,#fff0df,#fff7f2);border:1px solid #c3d8f2;border-top:5px solid #d55c24}#dashboard-nav [data-page="penalties"],#player-nav [data-player-page="penalties"]{background:linear-gradient(135deg,#e17532,#b83b29);color:#fff;border-color:#d45d28}#admin-penalties button,#player-penalties button,.close-penalty{background:#bc4922;color:#fff;border:0;border-radius:10px;padding:12px 18px;font-weight:700}#admin-penalties button:hover{background:#943819}.new-penalty textarea,.new-penalty select,.new-penalty input{width:100%;padding:12px;border:1px solid #c3d8f2;border-radius:10px;background:#fffaf6;box-sizing:border-box;font:inherit}.new-penalty label{display:block;margin:14px 0}.new-penalty summary{color:#ad3e20}.penalty-stats-summary{padding:18px;border-radius:14px;margin:20px 0}.penalty-stats-summary article{border-bottom:1px solid #e6effb;padding:12px 0}.penalty-stats-summary p{white-space:pre-wrap}';document.head.appendChild(style);}
async function penaltyStatsSummary(box,playerId){box.className='penalty-stats-summary';box.textContent='Ceza bilgisi yükleniyor...';var q=await supabase.from('player_penalties').select('*').eq('player_id',playerId).eq('season',selectedSeason).order('given_on',{ascending:false});q.data=(q.data||[]).filter(p=>!p.cancelled);if(!box.isConnected)return;if(!q.error){try{q.data=await attachPenaltyService(q.data,playerId);}catch(e){q.error=e;}}if(q.error){box.textContent='Ceza bilgisi yüklenemedi: '+q.error.message;return;}box.innerHTML='<h3>Ceza durumu</h3>'+(q.data.length?q.data.map(p=>'<article><strong>'+safe(penaltyState(p))+'</strong><p>'+safe(p.given_on)+' · '+safe(p.reason)+'</p><p>'+safe(p.note)+'</p><div class="summary-grid">'+playerHtml('Toplam ceza',p.total_matches+' maç')+playerHtml('Tamamlanan',penaltyServedCount(p)+' maç')+playerHtml('Kalan', (p.cancelled?0:Math.max(0,p.total_matches-penaltyServedCount(p)))+' maç')+'</div></article>').join(''):'<p>Bu sezon için ceza kaydı yok.</p>');}
var beforeStatsPenalties=showPlayerStatistics;showPlayerStatistics=function(id){beforeStatsPenalties(id);var dialog=document.querySelector('.player-stat-dialog:last-of-type');if(!dialog)return;var box=document.createElement('section');dialog.querySelector('button').before(box);penaltyStatsSummary(box,id);};
var beforeOwnStatsPenalties=loadPlayer;loadPlayer=async function(id){await beforeOwnStatsPenalties(id);var box=el('player-stats-penalties');if(!box){box=document.createElement('section');box.id='player-stats-penalties';el('player-summary').after(box);}box.hidden=playerDashboardPage!=='stats';await penaltyStatsSummary(box,id);};
var beforeOwnPenaltyPage=setPlayerPage;setPlayerPage=function(page){beforeOwnPenaltyPage(page);if(el('player-stats-penalties'))el('player-stats-penalties').hidden=page!=='stats';};
penaltyTheme();


var clubMetadataRows=[];
function clubToday(){return new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Istanbul'}).format(new Date());}
function clubDate(s){if(!s)return 'Belirtilmedi';return formatClubDate(s);}
function clubUtc(s){return new Date(s+'T00:00:00Z');}
function clubSpan(start,end){if(!start)return 'Giriş tarihi eksik';if(start>end)return 'Henüz katılmadı';var a=clubUtc(start),b=clubUtc(end),months=(b.getUTCFullYear()-a.getUTCFullYear())*12+b.getUTCMonth()-a.getUTCMonth();function anchor(n){var y=a.getUTCFullYear(),m=a.getUTCMonth()+n,last=new Date(Date.UTC(y,m+1,0)).getUTCDate();return new Date(Date.UTC(y,m,Math.min(a.getUTCDate(),last)));}if(anchor(months)>b)months--;var days=Math.round((b-anchor(months))/86400000);return Math.floor(months/12)+' yıl '+months%12+' ay '+days+' gün';}
function clubTenure(p){if(p.access_disabled&&!p.team_left_on)return 'Ayrılış tarihi gerekli';if(p.joined_at)return clubSpan(p.joined_at,p.team_left_on||clubToday());if(p.join_year)return 'Giriş yılı: '+p.join_year+' — tam süre için tarih gerekli';return 'Giriş tarihi eksik';}
function clubActive(p){return !p.access_disabled&&!p.team_left_on;}
function clubNextBirthday(p,today){if(!p.birth_date)return null;var b=clubUtc(p.birth_date),t=clubUtc(today);function next(y){var month=b.getUTCMonth(),day=b.getUTCDate();if(month===1&&day===29&&new Date(Date.UTC(y,2,0)).getUTCDate()===28)day=28;return new Date(Date.UTC(y,month,day));}var n=next(t.getUTCFullYear());if(n<t)n=next(t.getUTCFullYear()+1);return {player:p,days:Math.round((n-t)/86400000),date:n.toISOString().slice(0,10)};}
function clubMetadataStyle(){var s=document.createElement('style');s.textContent='#jersey-panel{background:linear-gradient(135deg,#e6f7f1,#effbff);border-top:5px solid #138769}#player-info-panel{background:linear-gradient(135deg,#eeeaff,#f8f5ff);border-top:5px solid #7855b7}.free-jersey-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(44px,1fr));gap:8px;margin:14px 0}.free-jersey-grid button{background:#148969;color:#fff;border:0;border-radius:10px;padding:10px 5px;font-size:17px;font-weight:bold}.birthday-notice{border-left:5px solid #547aa8;background:#e6effb;padding:14px;border-radius:12px;margin:18px 0}.club-info-item{background:white;border-left:4px solid #8057b9;border-radius:14px;padding:18px;margin:12px 0}.club-info-fields input,.club-info-fields select,#jersey-panel input,#jersey-panel select{width:100%;padding:12px;border:1px solid #c9bce3;border-radius:10px;box-sizing:border-box;font:inherit}.club-info-fields label{display:block;margin:12px 0}#player-info-panel button{background:#7750ac;color:white;border:0;border-radius:10px;padding:12px 16px}#jersey-panel button{border-radius:12px}.club-info-controls{display:flex;gap:12px;flex-wrap:wrap;margin:15px 0}.club-info-controls label{flex:1;min-width:150px}.club-own-info{background:#eee9ff;border-left:5px solid #8057b9;border-radius:14px;padding:18px;margin:18px 0}#dashboard-nav [data-page="jerseys"]{background:#148969;color:white}#dashboard-nav [data-page="player_info"]{background:#7750ac;color:white}';document.head.appendChild(s);}
function clubDateFields(p){return '<div class="club-info-fields"><label>Doğum tarihi<input name="birth_date" type="date" max="'+clubToday()+'" value="'+safe(p.birth_date||'')+'"></label><label>Takıma giriş tarihi<input name="joined_at" type="date" value="'+safe(p.joined_at||'')+'"></label>'+(staffCan('join_window')?'<label>İlk sayılacak takım maçı (sezon sıra numarası, isteğe bağlı)<input name="join_first_match" type="number" min="1" max="999" placeholder="Tarihten otomatik hesapla"></label><small>Sezon: '+safe(selectedSeason)+'. Örneğin ilk 4 maçtan sonra katıldıysa 5 yaz. Elle girilirse tarih hesabının yerine bu sıra kullanılır. Otomatik hesap için alanı boş bırak.</small>':'')+'<label>Yalnızca giriş yılı biliniyorsa<input name="join_year" type="number" min="1900" max="2100" value="'+safe(p.join_year||'')+'"></label><label>Takımdan ayrılış tarihi (ayrıldıysa)<input name="team_left_on" type="date" value="'+safe(p.team_left_on||'')+'"></label></div>';}
async function loadJoinWindowEditor(d,p){
 var field=d.querySelector('[name=join_first_match]');if(!field)return;
 field.disabled=true;
 try{var r=await supabase.rpc('club_join_window',{p_action:'get',p_player:p.id,p_season:selectedSeason});if(r.error)throw r.error;
 field.value=r.data.manual_first??'';field.dataset.initial=field.value;
 field.placeholder=r.data.first_match?'Otomatik: '+r.data.first_match+'. maç':'Tarihten otomatik hesapla';
 var info=document.createElement('p');info.textContent='Girişten sonra sayılan takım maçı: '+(r.data.eligible??'Hesap için tarih veya ilk maç numarası gerekli')+' · Sezon toplamı: '+(r.data.team_matches??'—');field.closest('label').after(info);
 }catch(e){field.dataset.unavailable='1';field.placeholder='Giriş bilgisi yüklenemedi';return;}field.disabled=false;
}
async function saveJoinWindowField(form,id){
 var field=form.querySelector('[name=join_first_match]');if(!field||field.disabled||field.dataset.unavailable||field.value===(field.dataset.initial||''))return null;
 var r=await supabase.rpc('club_join_window',{p_action:'set',p_player:id,p_season:selectedSeason,p_first:field.value?Number(field.value):null});
 if(r.error)return r.error;field.dataset.initial=field.value;return null;
}
var transferJoinPreviewRequest=0;
async function updateTransferJoinPreview(){
 const form=el('add-player-form'),field=form?.querySelector('[name=joined_at]'),note=form?.querySelector('[data-transfer-join-preview]');
 if(!field||!note)return;
 const request=++transferJoinPreviewRequest,date=field.value,season=selectedSeason;
 const year=form.querySelector('[name=join_year]')?.closest('label');if(year)year.hidden=!!date;
 if(!date){note.textContent='Otomatik maç hesabı için takıma giriş tarihini seç.';return;}
 note.textContent='İlk sayılacak maç hesaplanıyor…';
 try{
  const r=await supabase.rpc('club_transfer_join_preview',{p_date:date,p_season:season});if(r.error)throw r.error;
  if(request!==transferJoinPreviewRequest||!note.isConnected)return;
  const v=r.data||{};
  note.textContent=v.ready?(v.first_match==null?'Bu tarih seçili sezonun dışında.':'Otomatik · İlk sayılacak maç: '+v.first_match+'. maç · Girişten sonraki takım maçı: '+v.eligible):'Otomatik hesap için sezonun tarihli maç kayıtları tamamlanmalı. Giriş tarihi kaydedilebilir.';
 }catch(e){if(request===transferJoinPreviewRequest)note.textContent='Maç hesabı şu an yüklenemedi. Giriş tarihi kaydedildiğinde sistem yeniden hesaplar.';}
}
function setupNewPlayerDates(){
 const f=el('add-player-form');if(!f||f.querySelector('[data-transfer-join-preview]'))return;
 let fields=f.querySelector('[name=birth_date]')?.closest('.club-info-fields');
 if(!fields){fields=document.createElement('div');fields.innerHTML=clubDateFields({});f.querySelector('button').before(fields);}
 fields.querySelector('[name=team_left_on]')?.closest('label')?.remove();
 const manual=fields.querySelector('[name=join_first_match]');if(manual){const label=manual.closest('label'),help=label.nextElementSibling;label.remove();if(help?.tagName==='SMALL')help.remove();}
 const joined=fields.querySelector('[name=joined_at]');if(!joined)return;
 joined.value=joined.value||clubToday();joined.defaultValue=joined.value;
 const note=document.createElement('p');note.dataset.transferJoinPreview='1';note.setAttribute('role','status');note.style.cssText='padding:10px 12px;border-left:4px solid #087f83;border-radius:8px;background:#e3f5f5;color:#174c63;font-size:14px;line-height:1.45';
 joined.closest('label').after(note);joined.addEventListener('change',()=>void updateTransferJoinPreview());
 f.addEventListener('reset',()=>setTimeout(()=>void updateTransferJoinPreview(),0));
 void updateTransferJoinPreview();
}
function freeJerseyNumbers(players){
 const used=new Set(players.filter(clubActive).map(player=>Number(player.jersey_number)));
 return Array.from({length:99},(_,index)=>index+1).filter(number=>!used.has(number));
}

function syncJerseyPicker(field,free,currentValue){
 const selected=field.value;
 const current=String(currentValue??'');
 const picker=field.tagName==='SELECT'?field:document.createElement('select');
 const options=[new Option('Forma numarası belirle','',!current)];
 if(current)options.push(new Option(current+' · Mevcut numara',current,true));
 for(const number of free){
   if(String(number)!==current)options.push(new Option(String(number),String(number)));
 }
 picker.name='jersey_number';
 picker.classList.add('jersey-picker');
 picker.setAttribute('aria-label','Forma no');
 picker.replaceChildren(...options);
 picker.value=options.some(option=>option.value===selected)?selected:current;
 if(picker!==field){
   field.replaceWith(picker);
   if(picker.closest('.player-edit'))staffLock(picker,!field.readOnly&&!field.disabled);
 }
 const mirror=picker.parentElement.querySelector('[data-staff-mirror="jersey_number"]');
 if(mirror)mirror.value=picker.value;
}

function syncJerseyPickers(){
 const free=freeJerseyNumbers(clubMetadataRows);
 const currentById=new Map(clubMetadataRows.map(player=>[player.id,player.jersey_number]));
 const add=el('add-player-form')?.querySelector('[name=jersey_number]');
 if(add)syncJerseyPicker(add,free,null);
 for(const form of document.querySelectorAll('.player-edit')){
   const field=form.querySelector('[name=jersey_number]');
   if(field&&currentById.has(form.dataset.id))syncJerseyPicker(field,free,currentById.get(form.dataset.id));
 }
}

async function refreshClubMetadata(){var r=await supabase.from('players').select('id,full_name,jersey_number,access_disabled,birth_date,joined_at,join_year,team_left_on,position,management_role').is('archived_at',null).order('full_name');if(r.error)throw r.error;clubMetadataRows=r.data.sort(positionOrder);syncJerseyPickers();drawClubInfo();drawFreeJerseys();drawBirthdayNotice();}
function drawBirthdayNotice(){var root=el('admin-view'),menu=el('simple-admin-menu');if(!root||!menu)return;var box=el('birthday-notice');if(!box){box=document.createElement('aside');box.id='birthday-notice';box.className='birthday-notice';}menu.after(box);var visible=staffCan('roster')&&['roster','hub_home'].includes(dashboardPage);box.hidden=!visible;box.classList.remove('simple-context-hidden','hub-menu-hidden','hidden');if(!visible)return;var eligible=clubMetadataRows.filter(clubActive),list=eligible.map(p=>clubNextBirthday(p,clubToday())).filter(x=>x&&x.days<=30).sort((a,b)=>a.days-b.days||a.player.full_name.localeCompare(b.player.full_name,'tr'));box.innerHTML='<h3>YAKLAŞAN DOĞUM GÜNLERİ</h3><p class="birthday-period">ÖNÜMÜZDEKİ 30 GÜN · TÜRKİYE TARİHİ</p>'+(list.length?'<ul>'+list.map(x=>'<li><strong>'+safe(x.player.full_name)+'</strong><span>'+safe(clubDate(x.date))+' · '+(x.days===0?'BUGÜN 🎂':x.days+' GÜN KALDI')+'</span></li>').join(''):'<p>'+(clubMetadataRows.length?'Önümüzdeki 30 günde doğum günü kayıtlı oyuncu yok.':'Doğum günü bilgileri yükleniyor…')+'</p>')+(eligible.some(p=>!p.birth_date)?'<p class="birthday-period">'+eligible.filter(p=>!p.birth_date).length+' oyuncunun doğum tarihi eksik.</p>':'')+'<button type="button">TÜM DOĞUM TARİHLERİ / DÜZENLE</button>';box.querySelector('button').onclick=()=>setDashboardPage('player_info');}
function drawClubInfo(){var box=el('player-info-panel');if(!box){box=document.createElement('section');box.id='player-info-panel';box.className='card';box.hidden=true;el('admin-view').appendChild(box);box.innerHTML='<h3>Oyuncu bilgileri / takımda kalma süresi</h3><div class="birthday-list" role="status"></div><div class="club-info-controls"><label>Oyuncu ara<input class="club-info-search" type="search" placeholder="Ad soyad"></label><label>Durum<select class="club-info-status"><option value="">Tümü</option><option value="active">Takımda</option><option value="left">Ayrılmış / erişimi kapalı</option></select></label></div><button type="button" class="refresh-club-info">Bilgileri yenile</button><p class="club-info-message" aria-live="polite"></p><div class="club-info-list"></div>';box.querySelector('.refresh-club-info').onclick=()=>refreshClubMetadata().catch(e=>box.querySelector('.club-info-message').textContent=e.message);box.querySelector('.club-info-search').oninput=drawClubInfo;box.querySelector('.club-info-status').onchange=drawClubInfo;}var upcoming=clubMetadataRows.filter(clubActive).map(p=>clubNextBirthday(p,clubToday())).filter(x=>x&&x.days<=30).sort((a,b)=>a.days-b.days);box.querySelector('.birthday-list').innerHTML='<h4>Doğum günü uyarıları — önümüzdeki 30 gün</h4>'+(upcoming.length?upcoming.map(x=>'<p class="birthday-notice"><strong>'+safe(x.player.full_name)+'</strong> · '+clubDate(x.date)+' · '+(x.days===0?'Bugün':x.days+' gün kaldı')+'</p>').join(''):'<p>Önümüzdeki 30 günde doğum günü yok.</p>')+'<small>Uyarılar uygulama açıkken gösterilir. 29 Şubat doğum günleri artık olmayan yıllarda 28 Şubat kabul edilir.</small>';var query=box.querySelector('.club-info-search').value.trim().toLocaleLowerCase('tr'),filter=box.querySelector('.club-info-status').value,rows=clubMetadataRows.filter(p=>p.full_name.toLocaleLowerCase('tr').includes(query)&&(!filter||clubActive(p)===(filter==='active')));box.querySelector('.club-info-list').innerHTML=rows.map(p=>'<article class="club-info-item" data-player-info="'+p.id+'"><h4>'+safe(p.full_name)+'</h4><div class="summary-grid">'+playerHtml('Doğum tarihi',clubDate(p.birth_date))+playerHtml('Takıma giriş',p.joined_at?clubDate(p.joined_at):safe(p.join_year||'Belirtilmedi'))+playerHtml('Takımda kalma süresi',safe(clubTenure(p)))+'</div>'+(p.team_left_on?'<p>Ayrılış: '+clubDate(p.team_left_on)+'</p>':'')+'<button type="button">Tarihleri düzenle</button></article>').join('')||'<p>Bu filtrede oyuncu yok.</p>';box.querySelectorAll('[data-player-info] button').forEach(b=>b.onclick=()=>editClubDates(clubMetadataRows.find(p=>p.id===b.closest('article').dataset.playerInfo)));}
function editClubDates(p){var d=document.createElement('dialog'),saved=false;d.style.cssText='width:min(92vw,650px);max-height:90vh;overflow:auto;border:0;border-radius:18px;padding:24px';d.innerHTML='<h3>OYUNCU BİLGİLERİNİ DÜZENLE</h3><form><label>Ad soyad<input name="full_name" required maxlength="150" value="'+safe(p.full_name)+'"></label>'+clubDateFields(p)+'<button type="submit">Değişiklikleri kaydet</button><p aria-live="polite"></p></form><button type="button" class="close-club-dates">Kapat</button>';d.querySelector('.close-club-dates').onclick=()=>d.close();d.onclose=()=>{d.remove();resolveEdit(saved);};var resolveEdit=()=>{};d.querySelector('form').onsubmit=async e=>{e.preventDefault();var f=e.target,data=new FormData(f),joined=data.get('joined_at')||null,left=data.get('team_left_on')||null,birth=data.get('birth_date')||null,year=data.get('join_year')?Number(data.get('join_year')):null,msg=f.querySelector('p'),b=f.querySelector('button');if(left&&joined&&left<joined){msg.textContent='Ayrılış tarihi girişten önce olamaz.';return;}if(birth&&birth>clubToday()){msg.textContent='Doğum tarihi gelecekte olamaz.';return;}b.disabled=true;var r=await supabase.from('players').update({full_name:String(data.get('full_name')||'').trim(),birth_date:birth,joined_at:joined,join_year:joined?Number(joined.slice(0,4)):year,team_left_on:left}).eq('id',p.id);if(r.error){msg.textContent=r.error.code==='23505'?'Bu isim başka kayıtta var. Mevcut kaydı kontrol et.':'Kaydedilemedi: '+r.error.message;b.disabled=false;return;}var windowError=await saveJoinWindowField(f,p.id);if(windowError){msg.textContent='Bilgiler kaydedildi, ilk maç kaydedilemedi: '+windowError.message;b.disabled=false;return;}saved=true;await refreshClubMetadata();document.dispatchEvent(new Event('mksk-player-directory-refresh'));d.close();};document.body.appendChild(d);d.showModal();void loadJoinWindowEditor(d,p);return new Promise(resolve=>{resolveEdit=resolve;});}
function drawFreeJerseys(){var box=el('jersey-panel');if(!box){box=document.createElement('section');box.id='jersey-panel';box.className='card';box.hidden=true;el('admin-view').appendChild(box);}var active=clubMetadataRows.filter(clubActive),free=freeJerseyNumbers(active);box.innerHTML='<h3>Boş forma numaraları</h3><button type="button" class="jersey-share-launch">Paylaşım kartını aç</button><p>1–99 arası '+free.length+' boş numara. Aynı numarayı birden fazla oyuncuya verebilirsin. Bir numara, onu kullanan hiçbir aktif oyuncu kalmadığında boş olur.</p><form class="jersey-assign"><label>Oyuncu<select name="player_id" required>'+active.map(p=>'<option value="'+p.id+'">'+safe(p.full_name)+' — '+safe(p.jersey_number??'Numarasız')+'</option>').join('')+'</select></label><label>Verilecek forma numarası<input name="jersey_number" type="number" min="1" max="99" step="1" required></label><button type="submit">Forma numarasını kaydet</button><p class="jersey-message" aria-live="polite"></p></form><div class="free-jersey-grid">'+free.map(n=>'<button type="button" data-free-jersey="'+n+'" aria-label="'+n+' numarayı seç">'+n+'</button>').join('')+'</div><button type="button" class="refresh-jerseys">Numaraları yenile</button>';box.querySelectorAll('[data-free-jersey]').forEach(b=>b.onclick=()=>{box.querySelector('[name=jersey_number]').value=b.dataset.freeJersey;box.querySelector('[name=jersey_number]').focus();});box.querySelector('.jersey-share-launch').onclick=openFreeJerseysReadOnly;box.querySelector('.refresh-jerseys').onclick=()=>refreshClubMetadata().catch(e=>box.querySelector('.jersey-message').textContent=e.message);box.querySelector('form').onsubmit=async e=>{e.preventDefault();var f=e.target,data=new FormData(f),id=data.get('player_id'),n=Number(data.get('jersey_number')),b=f.querySelector('button'),msg=f.querySelector('.jersey-message');if(!Number.isInteger(n)||n<1||n>99)return;b.disabled=true;var r=await supabase.from('players').update({jersey_number:n}).eq('id',id);if(r.error){msg.textContent='Kaydedilemedi: '+r.error.message;b.disabled=false;return;}var old=Array.from(document.querySelectorAll('.player-edit')).find(f=>f.dataset.id===id);if(old){var input=old.querySelector('[name=jersey_number]');if(input.tagName==='SELECT'){syncJerseyPicker(input,free,n);input.value=String(n);}else{input.value=n;input.defaultValue=n;}input.dispatchEvent(new Event('input',{bubbles:true}));applyFilters();}await refreshClubMetadata();el('jersey-panel').querySelector('.jersey-message').textContent='Forma numarası kaydedildi. Boş numaralar güncellendi.';};}
var beforeClubAdmin=loadAdmin;loadAdmin=async function(){await beforeClubAdmin();setupNewPlayerDates();try{await refreshClubMetadata();}catch(e){el('admin-message').textContent='Oyuncu bilgileri yüklenemedi: '+e.message;}var nav=el('dashboard-nav');[['jerseys','Forma numaraları'],['player_info','Oyuncu bilgileri']].forEach(([key,label])=>{if(nav.querySelector('[data-page='+key+']'))return;var b=document.createElement('button');b.type='button';b.dataset.page=key;b.textContent=label;b.onclick=()=>setDashboardPage(key);nav.appendChild(b);});setDashboardPage(dashboardPage);};
var beforeClubAdminPage=setDashboardPage;setDashboardPage=function(page){beforeClubAdminPage(page);if(el('jersey-panel'))el('jersey-panel').hidden=page!=='jerseys';if(el('player-info-panel'))el('player-info-panel').hidden=page!=='player_info';if(el('birthday-notice'))drawBirthdayNotice();if(page==='jerseys'||page==='player_info')document.querySelector('.admin-heading h2').textContent=page==='jerseys'?'Forma numaraları':'Oyuncu bilgileri';};
var beforeClubSave=savePlayer;savePlayer=async function(e){var saved=await beforeClubSave(e);if(saved&&el('jersey-panel')){try{await refreshClubMetadata();}catch(error){console.warn('Oyuncu kaydedildi; ek liste yenilenemedi.');}}return saved;};
var beforeClubAccess=changePlayerAccess;changePlayerAccess=async function(id,b){await beforeClubAccess(id,b);if(el('jersey-panel'))await refreshClubMetadata();};
var beforeClubPlayer=loadPlayer;loadPlayer=async function(id){await beforeClubPlayer(id);var r=await supabase.from('players').select('birth_date,joined_at,join_year,team_left_on,access_disabled').eq('id',id).single();var box=el('player-personal-info');if(!box){box=document.createElement('section');box.id='player-personal-info';box.className='club-own-info';el('player-summary').after(box);}var stableSummary=ensurePlayerSummary();if(box.contains(stableSummary))box.after(stableSummary);box.innerHTML=r.error?'<p>Kişisel bilgiler yüklenemedi.</p>':'<h3>Oyuncu bilgilerim</h3><div class="summary-grid">'+playerHtml('Doğum tarihi',clubDate(r.data.birth_date))+playerHtml('Takıma giriş',r.data.joined_at?clubDate(r.data.joined_at):safe(r.data.join_year||'Belirtilmedi'))+playerHtml('Takımda kalma sürem',safe(clubTenure(r.data)))+'</div>';box.hidden=playerDashboardPage!=='stats';};
var beforeClubPlayerPage=setPlayerPage;setPlayerPage=function(page){beforeClubPlayerPage(page);if(el('player-personal-info'))el('player-personal-info').hidden=page!=='stats';};
var clubDay=clubToday();setInterval(()=>{var today=clubToday();if(today!==clubDay){clubDay=today;if(activeRole==='admin'&&clubMetadataRows.length){drawClubInfo();drawBirthdayNotice();}}},60000);
clubMetadataStyle();


var beforeStatsCards=renderRosterList;renderRosterList=function(forms){beforeStatsCards(forms);var root=el('roster-list'),table=root.querySelector('.roster-table-view');if(table)table.style.display='none';var cards=document.createElement('div');cards.className='statistics-card-list';cards.hidden=dashboardPage!=='statistics';cards.innerHTML=forms.slice().sort((a,b)=>clubPlayerPriority({full_name:a.querySelector('[name=full_name]').value},{full_name:b.querySelector('[name=full_name]').value})||a.querySelector('[name=full_name]').value.localeCompare(b.querySelector('[name=full_name]').value,'tr')).map(f=>{var value=k=>f.querySelector('[name='+k+']')?.value||'—';return '<article class="statistics-player-card"><div class="statistics-player-heading"><span class="statistics-shirt">'+safe(value('jersey_number'))+'</span><div><h4>'+safe(value('full_name'))+'</h4><small>'+safe(value('position'))+'</small></div></div><div class="statistics-quick-grid">'+[['matches','MAÇ'],['goals','GOL'],['assists','ASİST'],['success_rate','GENEL BAŞARI']].map(([k,label])=>'<div><span>'+label+'</span><strong>'+safe(value(k))+(k==='success_rate'&&value(k)!=='—'?'%':'')+'</strong></div>').join('')+'</div><p class="statistics-attendance">ANTRENMAN: '+safe(value('attendance_matches'))+' · KAÇIRDIĞI MAÇ: '+missedMatches(value('matches'),f.dataset.id)+'</p>'+performanceBadge(value('performance_label'))+'<div class="statistics-card-actions"><button type="button" class="card-open-stats" data-id="'+f.dataset.id+'">İSTATİSTİKLERİ GÖR</button><button type="button" class="card-edit" data-id="'+f.dataset.id+'">OYUNCUYU DÜZENLE</button></div></article>';}).join('');root.appendChild(cards);cards.querySelectorAll('article h4').forEach(h=>{h.style.cursor='pointer';h.onclick=()=>showPlayerStatistics(h.closest('article').querySelector('.card-open-stats').dataset.id);});cards.querySelectorAll('.card-open-stats').forEach(b=>b.onclick=()=>showPlayerStatistics(b.dataset.id));cards.querySelectorAll('.card-edit').forEach(b=>b.onclick=()=>openPlayerEditor(b.dataset.id));};
var beforeStatsCardsPage=setDashboardPage;setDashboardPage=function(page){beforeStatsCardsPage(page);var cards=document.querySelector('.statistics-card-list');if(cards)cards.hidden=page!=='statistics';var table=document.querySelector('.roster-table-view');if(table)table.style.display='none';};


var beforeEditorSections=compactCards;compactCards=function(){beforeEditorSections();document.querySelectorAll('.player-edit').forEach(f=>{var body=f.querySelector('.data-entry-body');function section(title,className){var d=document.createElement('details');d.className='editor-section '+className;var s=document.createElement('summary');s.textContent=title;d.appendChild(s);body.appendChild(d);return d;}var info=section('1 — OYUNCU BİLGİLERİ','editor-info'),stats=section('2 — MAÇ VE ANTRENMAN İSTATİSTİKLERİ','editor-stats'),report=section('3 — YÖNETİCİ RAPORU / MESAJI','editor-report');info.open=true;Array.from(body.children).forEach(n=>{if(n===info||n===stats||n===report)return;if(n.matches('label')&&n.querySelector('[name=player_note]'))report.appendChild(n);else if(n.matches('label')||n.matches('.goal-presets'))info.appendChild(n);else if(n.matches('.stats-form'))stats.appendChild(n);else if(n.matches('.history-button,.report-history'))report.appendChild(n);else if(n.tagName==='H4')n.remove();});body.prepend(info,stats,report);});};

// Ziyaret kayıtları yalnızca kullanıcı yenilediğinde yeniden çizilir.
start();

import './navigation.js?v=20261226-stable-clock-1';

import './club-leaves.js?v=20261229-sync-1';

// Admin-only read-only player preview. Authentication and database roles stay unchanged.
window.MKSK_OPEN_PLAYER_PREVIEW=async function(id){
 if(activeRole!=='admin')throw new Error('Yalnızca yöneticiler önizleme açabilir.');
 var permission=await supabase.rpc('club_staff_allowed',{area:'preview'});if(permission.error)throw permission.error;if(!permission.data)throw new Error('Oyuncu önizleme yetkin kapalı. Kulüp sahibine bildir.');
 window.MKSK_PLAYER_PREVIEW=true;
 try{playerDashboardPage='stats';await loadPlayer(id);}catch(e){window.MKSK_PLAYER_PREVIEW=false;show('admin-view');throw e;}
};
window.MKSK_END_PLAYER_PREVIEW=function(){if(activeRole!=='admin')return;window.MKSK_PLAYER_PREVIEW=false;show('admin-view');};
import './player-preview.js?v=20261224-roster-window-2';

window.MKSK_REFRESH_ROSTER=async function(){if(activeRole!=='admin')throw new Error('Yönetici yetkisi gerekli.');await loadAdmin();};
window.MKSK_PLAYER_ACCOUNT_ROLE=function(id){return accountRoles[id]||'';};
var beforeExpandedPlayerPanel=loadPlayer;
loadPlayer=async function(id){
 await beforeExpandedPlayerPanel(id);
 var r=await supabase.from('players').select('*,player_season_stats(*)').eq('id',id).is('archived_at',null).single();if(r.error)throw r.error;
 await applyAutoSuccess([r.data]);var p=r.data,s=(p.player_season_stats||[]).find(x=>x.season===selectedSeason)||{};
 function group(title,keys){return '<section class="player-detail-group"><h4>'+safe(title)+'</h4><div class="player-detail-values">'+keys.map(k=>playerHtml(statLabels[k],k==='success_rate'?autoSuccessText(s)+(s.success_rate==null?'':'%'):numberValue(s[k]))).join('')+'</div></section>';}
 el('player-stats').innerHTML='<div class="player-detail-groups">'+group('MAÇ VE HÜCUM İSTATİSTİKLERİ',['matches','goals','assists','man_of_match','success_rate'])+(positionGroup(p)==='GK'?group('KALECİ İSTATİSTİKLERİ',['goals_conceded']):'')+group('ANTRENMAN KATILIMI VE PERFORMANSI',['attendance_matches','attendance_goals','attendance_points'])+group('DİSİPLİN BİLGİLERİ',['discipline_referrals'])+'</div>';
 var old=el('player-profile-extra');if(old)old.remove();var extra=document.createElement('section');extra.id='player-profile-extra';extra.className='card player-profile-tags';extra.innerHTML='<h3>OYUNCU DURUMUM / TAKIM BİLGİLERİ</h3><div class="summary-grid">'+playerHtml('DURUM',safe(p.status||'BELİRTİLMEDİ'))+playerHtml('OYUNCU GRUBU',safe(p.group_name||'BELİRTİLMEDİ'))+playerHtml('YÖNETİM GÖREVİ',safe(p.management_role||'YOK'))+'</div>';el('player-summary').after(extra);extra.hidden=playerDashboardPage!=='stats';
};
var beforeExpandedPlayerPage=setPlayerPage;setPlayerPage=function(page){beforeExpandedPlayerPage(page);if(el('player-profile-extra'))el('player-profile-extra').hidden=page!=='stats';};
import './player-management.js?v=20261016-management-1';

var beforeLastFiveFormPlayer=loadPlayer;
loadPlayer=async function(id){await beforeLastFiveFormPlayer(id);var keeper=Array.from(document.querySelectorAll('#player-summary .metric')).some(m=>m.querySelector('span')?.textContent==='Mevki'&&m.querySelector('strong')?.textContent==='GK');var nav=el('player-nav');if(nav&&!nav.querySelector('[data-player-page=form_graph]')){var graphButton=document.createElement('button');graphButton.type='button';graphButton.dataset.playerPage='form_graph';graphButton.className='form-launch';graphButton.textContent='MAÇLARIM VE FORM';graphButton.setAttribute('aria-pressed','false');graphButton.onclick=()=>setPlayerPage('form_graph');var statsButton=nav.querySelector('[data-player-page=stats]');if(statsButton)statsButton.after(graphButton);else nav.appendChild(graphButton);}await window.MKSK_DRAW_PLAYER_FORM(id,keeper);window.MKSK_SHOW_PLAYER_FORM(playerDashboardPage==='form_graph');};
var beforeLastFiveFormPage=setPlayerPage;setPlayerPage=function(page){beforeLastFiveFormPage(page);window.MKSK_SHOW_PLAYER_FORM?.(page==='form_graph');};
import './player-form.js?v=20261116-blue-theme-1';


// Season overview and automatic player ratings: pending grades are excluded.
var autoSuccessOverview=null;
async function fetchClubOverview(){var q=await supabase.rpc('club_dashboard_totals',{p_season:selectedSeason});if(q.error)throw q.error;for(const rating of Object.values(q.data.players||{})){rating.manager_percent=rating.percent;rating.manager_rating=rating.rated_matches?Math.round(rating.rated_points/rating.rated_matches*100)/100:null;}autoSuccessOverview=q.data;return q.data;}
async function applyAutoSuccess(rows){if(rows){const prepared=prioritizeClubPlayers(rows);rows.splice(0,rows.length,...prepared);}var o=await fetchClubOverview();(rows||[]).forEach(p=>(p.player_season_stats||[]).forEach(s=>{if(s.season===selectedSeason){var v=o.players?.[p.id];s.success_rate=v?.manager_percent??null;s.manager_rating=v?.manager_rating??null;s.manager_percent=v?.manager_percent??null;s.average_rating=v?.average_rating??null;s.last_match_rating=v?.last_match_rating??null;s.missed_matches=v?.missed_matches??null;s.eligible_matches=v?.eligible_matches??null;}}));return o;}
function autoSuccessText(s){return s.success_rate==null?'—':Number(s.success_rate).toLocaleString('tr-TR',{maximumFractionDigits:1});}
function clubOverviewCards(o){return '<h3>MECİDİYE KARAHİSAR SPOR KULÜBÜ — TAKIM ÖZETİ</h3><p class="club-founded">TAKIM KURULUŞ TARİHİ: <time datetime="2008-06-11">11.06.2008</time></p><div class="summary-grid">'+[['MAÇ SAYISI',o.matches],['GALİBİYET',o.wins],['BERABERLİK',o.draws],['MAĞLUBİYET',o.losses],['ATILAN GOL',o.goals],['YENİLEN GOL',o.conceded],['TAKIM BAŞARI YÜZDESİ',o.success==null?'—':Number(o.success).toLocaleString('tr-TR',{maximumFractionDigits:1})+'%']].map(([k,v])=>playerHtml(k,v)).join('')+'</div><p class="club-result-streak" data-result="'+(o.loss_streak>0?'loss':'win')+'">'+safe(resultStreakText(o))+'</p><p class="overview-help">TAKIM BAŞARISI = GALİBİYET ÷ MAÇ SAYISI × 100. GOLLER OYUNCULARIN SEZON TOPLAMLARINDAN HESAPLANIR. '+safe(winStreakNote(o))+(o.unknown_results?' '+o.unknown_results+' MAÇIN SONUCU HENÜZ BELİRLİ DEĞİL.':'')+'</p>';}
var beforeOverviewPlayer=loadPlayer;loadPlayer=async function(id){await beforeOverviewPlayer(id);var o=await fetchClubOverview();var box=el('player-team-overview');if(!box){box=document.createElement('section');box.id='player-team-overview';box.className='club-team-overview';el('player-view').appendChild(box);}box.innerHTML=clubOverviewCards(o);box.hidden=playerDashboardPage!=='stats';var rate=o.players?.[id];el('player-view').querySelectorAll('#player-stats .metric, #player-form-chart .metric, #player-form-chart .season-graphic-scores article').forEach(m=>{if(m.querySelector('span')?.textContent.toLocaleLowerCase('tr-TR').includes('başarı yüzdesi')){if(m.closest('#player-form-chart'))m.querySelector('span').textContent='GENEL BAŞARI';m.querySelector('strong').textContent=fairPercent(rate?.percent);}});var note=el('player-success-note');if(!note){note=document.createElement('p');note.id='player-success-note';note.className='overview-help';el('player-stats').appendChild(note);}note.textContent='GENEL BAŞARI = %70 PERFORMANS + %30 KATILIM. ELLE VERİLEN PUAN ÖNCELİKLİDİR. '+(rate?.rated_matches||0)+' PUANLANMIŞ MAÇ; '+(rate?.pending_matches||0)+' MAÇIN PUANI BEKLENİYOR. PUANSIZ MAÇLAR ORTALAMAYA KATILMAZ.';};
var beforeOverviewPage=setPlayerPage;setPlayerPage=function(page){beforeOverviewPage(page);if(el('player-team-overview'))el('player-team-overview').hidden=page!=='stats';};



function fairPercent(v){return v==null?'—':Number(v).toLocaleString('tr-TR',{maximumFractionDigits:1})+'%';}



var beforeFairPlayer=loadPlayer;loadPlayer=async function(id){await beforeFairPlayer(id);var rate=autoSuccessOverview?.players?.[id]||{};var box=el('player-fair-ratings');if(!box){box=document.createElement('section');box.id='player-fair-ratings';box.className='fair-manager-editor';el('player-summary').after(box);}box.innerHTML='<h3>BAŞARI YÜZDEM</h3><div class="summary-grid">'+playerHtml('GENEL BAŞARI',fairPercent(rate.manager_percent))+'</div><p>%70 MAÇ PERFORMANSI + %30 KATILIM. ELLE VERİLEN PUAN OTOMATİĞE DÖNENE KADAR KORUNUR.</p>';box.hidden=playerDashboardPage!=='stats';var note=el('player-success-note');if(note)note.textContent='BAŞARI YÜZDESİ = GENEL BAŞARI · %70 PERFORMANS + %30 KATILIM.';};
var beforeFairPage=setPlayerPage;setPlayerPage=function(page){beforeFairPage(page);if(el('player-fair-ratings'))el('player-fair-ratings').hidden=page!=='stats';};
function fairMatchPreviews(){document.querySelectorAll('.ct-match-player input[name=points],input[data-rate-player]').forEach(input=>{if(input.dataset.fairPreview)return;input.dataset.fairPreview='1';var output=document.createElement('output');output.className='fair-rating-preview';output.setAttribute('aria-live','polite');input.after(output);function update(){var card=input.closest('.ct-match-player'),id=card?.dataset.id||input.dataset.ratePlayer,raw=input.value,v=Number(raw),r=autoSuccessOverview?.players?.[id]||{},n=Number(r.rated_matches||0),sum=Number(r.rated_points||0);var text=raw===''?'PUAN BEKLENİYOR · ORTALAMAYA KATILMAZ':!input.checkValidity()||!Number.isFinite(v)?'0–10 ARASINDA MAÇ PUANI GİR':'BU MAÇ: '+fairPercent(v*10)+' · KAYDEDİLİRSE MAÇ ORTALAMASI: '+fairPercent((sum+v)/(n+1)*10)+' · ÖNİZLEME';fairWrite(output,text);}input.addEventListener('input',update);input.addEventListener('change',update);update();});}
var fairFrame=false;new MutationObserver(changes=>{if(!changes.some(c=>[...c.addedNodes].some(n=>n.nodeType===1&&(n.matches('.ct-match-player input[name=points],input[data-rate-player]')||n.querySelector('.ct-match-player input[name=points],input[data-rate-player]')))))return;if(fairFrame)return;fairFrame=true;requestAnimationFrame(()=>{fairFrame=false;fairMatchPreviews();});}).observe(document.body,{subtree:true,childList:true});fairMatchPreviews();


// Personal progress and published own lineup assignment, with no player-side writes.
var selfGrowthPlayer=null,selfGrowthToken=0;
function selfMetric(label,value){return playerHtml(safe(label),safe(value));}
function selfNumber(value){return value===null||value===undefined||!Number.isFinite(Number(value))?null:Number(value);}
function selfFmt(value){return value==null?'—':Number(value).toLocaleString('tr-TR',{maximumFractionDigits:1});}
function selfProgressChart(games){if(!games.length)return '<p class="self-empty">GRAFİK İÇİN MAÇ BAZINDA PUAN KAYDI BEKLENİYOR. ESKİ TOPLAMLARINDAN MAÇ PUANI TAHMİN EDİLMEZ.</p>';var width=640,left=42,right=610,top=18,bottom=190,paths=[],path='',dots='';games.forEach((g,i)=>{var v=selfNumber(g.points),x=games.length===1?(left+right)/2:left+i*(right-left)/(games.length-1);if(v==null){if(path)paths.push(path);path='';return;}var y=bottom-Math.max(0,Math.min(10,v))/10*(bottom-top);path+=(path?' L':'M')+x.toFixed(1)+' '+y.toFixed(1);dots+='<circle cx="'+x+'" cy="'+y+'" r="5" fill="#8a6bdf"><title>'+safe(clubDate(g.match_date))+' · '+v+' / 10</title></circle>';});if(path)paths.push(path);return '<div class="self-chart"><svg viewBox="0 0 640 225" role="img" aria-label="Son kayıtlı maçların 0–10 arası puan grafiği">'+[0,5,10].map(v=>{var y=bottom-v/10*(bottom-top);return '<line x1="42" x2="610" y1="'+y+'" y2="'+y+'" stroke="#7a8eb8" stroke-opacity=".45"/><text x="12" y="'+(y+5)+'" fill="currentColor" font-size="13">'+v+'</text>';}).join('')+paths.map(d=>'<path d="'+d+'" fill="none" stroke="#527bc8" stroke-width="4"/>').join('')+dots+'<text x="42" y="216" fill="currentColor" font-size="12">DAHA ESKİ KAYIT</text><text x="490" y="216" fill="currentColor" font-size="12">EN SON KAYIT</text></svg></div><p class="self-caption">ÇİZGİ YALNIZ PUAN GİRİLEN KAYITLARI BİRLEŞTİRİR; ARADAKİ PUANSIZ MAÇLAR BOŞLUKTUR, SIFIR DEĞİLDİR.</p>';}
function selfProgressHtml(data){var s=data.season_stats||{},games=data.games||[],rated=data.rated_games||[],n=Math.min(5,Math.floor(rated.length/2)),keeper=String(data.position||'').toLocaleUpperCase('tr-TR')==='GK',compare='';if(n>=2){var pair=rated.slice(-n*2),old=pair.slice(0,n),recent=pair.slice(n),mean=(rows,k)=>rows.every(g=>selfNumber(g[k])!==null)?rows.reduce((a,g)=>a+Number(g[k]),0)/rows.length:null,a=mean(old,'points'),b=mean(recent,'points'),delta=b-a,tone=delta>.05?'purple':delta<-.05?'orange':'blue',trend=delta>.05?'YÜKSELİŞ':delta<-.05?'DÜŞÜŞ':'DENGELİ';function cmp(label,key){var x=mean(old,key),y=mean(recent,key);return '<article class="self-compare"><h4>'+safe(label)+'</h4><div><span>ÖNCEKİ '+n+' PUANLI MAÇ</span><strong>'+selfFmt(x)+'</strong><span>SON '+n+' PUANLI MAÇ</span><strong>'+selfFmt(y)+'</strong></div><small>'+(x==null||y==null?'EKSİK DEĞER OLDUĞU İÇİN FARK HESAPLANMADI.':'FARK: '+(y-x>0?'+':'')+selfFmt(y-x))+'</small></article>';}
compare='<div class="self-trend '+tone+'"><strong>'+trend+'</strong><span>MAÇ PUANI ORTALAMANDA '+(delta>0?'+':'')+selfFmt(delta)+' PUAN FARK</span></div><p>ÖNCEKİ '+n+' VE SON '+n+' PUANLI MAÇ KARŞILAŞTIRILIYOR. BU YALNIZ SENİN GEÇMİŞİNLE KIYASTIR; BAŞKA OYUNCULARLA SIRALAMA DEĞİLDİR.</p><div class="self-compare-grid">'+cmp('MAÇ PUANI ORTALAMASI / 10','points')+cmp('MAÇ BAŞINA GOL','goals')+cmp('MAÇ BAŞINA ASİST','assists')+(keeper?cmp('MAÇ BAŞINA YENİLEN GOL','goals_conceded'):'')+'</div><p class="self-caption">GOL VE ASİST AYRI KATKI ÖLÇÜLERİDİR; FORM ETİKETİNE OTOMATİK EKLENMEZ. KALECİDE DAHA AZ YENİLEN GOLÜ YALNIZ KENDİ GEÇMİŞİNLE KIYASLA. '+(n<5?'AZ VERİ: HER DÖNEMDE YALNIZ '+n+' PUANLI MAÇ VAR.':'')+'</p>';}else compare='<p class="self-empty">KARŞILAŞTIRMA İÇİN VERİ BEKLENİYOR. EN AZ 4 MAÇIN PUANI GİRİLMELİ; SONRA ÖNCEKİ 2 VE SON 2 PUANLI MAÇ KIYASLANIR. ŞU AN '+rated.length+' AYRI PUAN KAYDI VAR.</p>';
return '<h3>KENDİ GELİŞİMİM</h3><p>'+safe(selectedSeason)+' · YALNIZ KENDİ KAYITLARIN</p>'+compare+'<h4>SON 10 KAYITLI MAÇIN PUAN GRAFİĞİ</h4>'+selfProgressChart(games)+'<div class="self-game-list">'+games.map(g=>'<article class="self-game"><h4>'+safe(clubDate(g.match_date))+'</h4><strong>PUAN: '+(g.points==null?'BEKLENİYOR':safe(selfFmt(g.points))+' / 10')+'</strong><p>GOL: '+safe(selfFmt(selfNumber(g.goals)))+' · ASİST: '+safe(selfFmt(selfNumber(g.assists)))+(keeper?' · YENİLEN GOL: '+safe(selfFmt(selfNumber(g.goals_conceded))):'')+'</p></article>').join('')+'</div><h4>MEVCUT SEZON TOPLAMLARIN</h4><div class="summary-grid">'+selfMetric('MAÇ SAYISI',s.matches??'—')+selfMetric('GOL',s.goals??'—')+selfMetric('ASİST',s.assists??'—')+(keeper?selfMetric('YENİLEN GOL',s.goals_conceded??'—'):'')+selfMetric('ANTRENMAN KATILIMI',s.attendance_matches??'—')+selfMetric('ANTRENMAN GOLÜ',s.attendance_goals??'—')+selfMetric('ANTRENMAN PUANI',s.attendance_points??'—')+'</div><p class="self-caption">ANTRENMANLARIN TARİHLİ TEK TEK KAYDI BULUNMADIĞI İÇİN KATILIM DEĞİŞİMİ HESAPLANMAZ.'+(keeper?' KURTARIŞ İSTATİSTİĞİ İÇİN AYRI KAYIT BULUNMUYOR.':'')+'</p><button type="button" class="self-refresh">GELİŞİMİMİ YENİLE</button>';}
function selfDutyHtml(data){if(!data.published)return '<h3>KADRO GÖREVİM</h3><p class="self-empty">BU SEZON İÇİN HENÜZ YAYIMLANMIŞ KADRO YOK. KAYITLI TASLAKLAR OYUNCULARA GÖSTERİLMEZ.</p><button type="button" class="self-refresh">KADRO GÖREVİMİ YENİLE</button>';var past=data.match_date&&data.match_date<clubToday();return '<h3>KADRO GÖREVİM</h3><p class="self-duty-badge">'+safe(data.status)+(past?' · GEÇMİŞ TARİHLİ MAÇ':'')+'</p><h4>'+safe(data.title)+'</h4><div class="summary-grid">'+selfMetric('MAÇ TARİHİ',clubDate(data.match_date))+selfMetric('MAÇ SAATİ',(data.match_time||'').slice(0,5)||'BELİRTİLMEDİ')+selfMetric('SAHA',data.venue||'BELİRTİLMEDİ')+selfMetric('KADRO BÜYÜKLÜĞÜ',data.size+' KİŞİ')+(data.selected?selfMetric('GÖREV MEVKİM',data.role||'BELİRTİLMEDİ'):'')+'</div>'+(data.selected?'<h4>BANA ÖZEL MAÇ GÖREVİ</h4><p class="self-task">'+safe(readTacticDuty(data.task).note||'YÖNETİCİN BU MAÇ İÇİN ÖZEL GÖREV NOTU YAZMADI.')+'</p>':'<p class="self-empty">SON YAYIMLANAN KADRODA YER ALMIYORSUN. BAŞKA OYUNCULARIN GÖREV NOTLARI GÖSTERİLMEZ.</p>')+'<p class="self-caption">YAYIN SÜRÜMÜ '+safe(data.revision)+' · '+safe(new Date(data.published_at).toLocaleString('tr-TR',{timeZone:'Europe/Istanbul'}))+'. YALNIZ YAYIMLANAN SON KADRO GÖRÜNÜR; TASLAK DEĞİŞİKLİKLERİ YANSIMAZ.</p><button type="button" class="self-refresh">KADRO GÖREVİMİ YENİLE</button>';}
function selfGrowthVisibility(){if(el('player-self-growth'))el('player-self-growth').hidden=playerDashboardPage!=='self_growth';if(el('player-own-duty'))el('player-own-duty').hidden=playerDashboardPage!=='my_lineup';}
async function selfGrowthLoad(id){var token=++selfGrowthToken,seasonKey=selectedSeason;selfGrowthPlayer=id;var targets=[['player-self-growth','club_player_progress',selfProgressHtml],['player-own-duty','club_my_lineup',selfDutyHtml]];targets.forEach(([key])=>{var box=el(key);if(!box){box=document.createElement('section');box.id=key;box.className='card self-growth-panel';box.hidden=true;el('player-view').appendChild(box);}box.innerHTML='<p role="status">KAYITLARIN YÜKLENİYOR...</p>';});selfGrowthVisibility();await Promise.all(targets.map(async([key,rpc,render])=>{var box=el(key);try{var r=await supabase.rpc(rpc,{p_player:id,p_season:seasonKey});if(r.error)throw r.error;if(token!==selfGrowthToken||selectedSeason!==seasonKey)return;if(rpc==='club_my_lineup')recordPlayerDuty(id,seasonKey,r.data);box.innerHTML=render(r.data);if(rpc==='club_my_lineup'&&r.data.selected)renderTacticDuty(box,readTacticDuty(r.data.task).moves);box.querySelector('.self-refresh').onclick=()=>selfGrowthLoad(id);}catch(e){if(token!==selfGrowthToken)return;if(rpc==='club_my_lineup')recordPlayerDuty(id,seasonKey,null);box.innerHTML='<p role="alert">YÜKLENEMEDİ: '+safe(e.message)+'</p><button type="button" class="self-refresh">TEKRAR DENE</button>';box.querySelector('button').onclick=()=>selfGrowthLoad(id);}}));selfGrowthVisibility();}
var beforeSelfGrowthPlayer=loadPlayer;loadPlayer=async function(id){await beforeSelfGrowthPlayer(id);var nav=el('player-nav');[['self_growth','KENDİ GELİŞİMİM'],['my_lineup','KADRO GÖREVİM']].forEach(([key,label])=>{if(nav.querySelector('[data-player-page='+key+']'))return;var b=document.createElement('button');b.type='button';b.dataset.playerPage=key;b.textContent=label;b.setAttribute('aria-pressed','false');b.onclick=()=>setPlayerPage(key);nav.appendChild(b);});await selfGrowthLoad(id);};
var beforeSelfGrowthPage=setPlayerPage;setPlayerPage=function(page){beforeSelfGrowthPage(page);selfGrowthVisibility();};

// Keep legacy totals stored, but expose one player rating and its percentage.
function simplifyScoreFields(){document.querySelectorAll('.player-edit').forEach(f=>{['points','success_rate'].forEach(key=>{var label=f.querySelector('[name='+key+']')?.closest('label');if(label)label.hidden=true;});});document.querySelectorAll('.statistics-quick-grid > div').forEach(n=>{if(n.querySelector('span')?.textContent.trim()==='PUAN')n.hidden=true;});}
var beforeSingleScoreAdmin=loadAdmin;loadAdmin=async function(){await beforeSingleScoreAdmin();simplifyScoreFields();};var beforeSingleScoreFilters=applyFilters;applyFilters=function(){beforeSingleScoreFilters();simplifyScoreFields();};

var beforeSingleScorePlayer=loadPlayer;loadPlayer=async function(id){await beforeSingleScorePlayer(id);var pct=autoSuccessOverview?.players?.[id]?.manager_percent??null;document.querySelectorAll('#player-summary .metric,#player-stats .metric').forEach(m=>{if(m.querySelector('span')?.textContent.trim().toLocaleUpperCase('tr-TR')==='GENEL BAŞARI'){var value=m.querySelector('strong');if(value)value.textContent=fairPercent(pct);}});};

// Sequential editing follows the displayed roster and keeps the current form on errors.
var stepNavBusy=false;
function stepForms(){var byId=new Map(Array.from(document.querySelectorAll('.player-edit')).map(f=>[f.dataset.id,f]));return Array.from(document.querySelectorAll('#roster-list .name-row[data-player]')).map(n=>byId.get(n.dataset.player)).filter(Boolean);}
function stepSnapshot(f){return JSON.stringify(Array.from(f.querySelectorAll('input,select,textarea')).filter(n=>!n.readOnly&&!n.disabled).map(n=>[n.name||n.className,n.value]));}
function stepOpen(id){openPlayerEditor(id);var f=Array.from(document.querySelectorAll('.player-edit')).find(f=>f.dataset.id===id);if(!f)return;var stats=f.querySelector('.editor-stats');if(stats){stats.open=true;stats.scrollIntoView({behavior:'smooth',block:'start'});}stepUpdate();}
function stepUpdate(){var forms=stepForms();document.querySelectorAll('.player-edit .player-step-nav').forEach(nav=>{var f=nav.closest('form'),i=forms.indexOf(f),prev=i>0?forms[i-1]:null,next=i>=0?forms[i+1]:null;nav.querySelector('.step-position').textContent=i>=0?(i+1)+' / '+forms.length+' OYUNCU · '+f.querySelector('[name=full_name]').value:'BU OYUNCU GÜNCEL FİLTRENİN DIŞINDA';nav.querySelector('.step-target').textContent=next?'SIRADAKİ: '+next.querySelector('[name=full_name]').value:'LİSTENİN SONUNDASIN. KAYDEDEBİLİRSİN.';nav.querySelector('.step-prev').disabled=stepNavBusy||!prev;nav.querySelector('.step-next').disabled=stepNavBusy;nav.querySelector('.step-next').textContent=next?'KAYDET VE SONRAKİ OYUNCUYA GEÇ':'KAYDET — LİSTE SONU';});}
function stepInstall(){document.querySelectorAll('.player-edit').forEach(f=>{if(f.querySelector('.player-step-nav'))return;var nav=document.createElement('section');nav.className='player-step-nav';nav.innerHTML='<h4>OYUNCULAR ARASINDA İLERLE</h4><p class="step-position"></p><p class="step-target"></p><div class="step-actions"><button type="button" class="step-prev">ÖNCEKİ OYUNCU</button><button type="button" class="step-next">KAYDET VE SONRAKİ OYUNCUYA GEÇ</button></div><p class="step-message" role="status"></p>';(f.querySelector('.data-entry-body')||f).appendChild(nav);f.dataset.stepSaved=stepSnapshot(f);nav.querySelector('.step-prev').onclick=()=>{if(stepNavBusy)return;var forms=stepForms(),i=forms.indexOf(f);if(i<=0)return;if(stepSnapshot(f)!==f.dataset.stepSaved&&!confirm('BU OYUNCUDA KAYDEDİLMEMİŞ DEĞİŞİKLİKLER VAR. KAYDETMEDEN ÖNCEKİ OYUNCUYA GEÇİLSİN Mİ? TASLAK BU SAYFADA KALIR.'))return;stepOpen(forms[i-1].dataset.id);};nav.querySelector('.step-next').onclick=async()=>{if(stepNavBusy)return;if(!f.reportValidity())return;var forms=stepForms(),i=forms.indexOf(f),nextId=i>=0&&forms[i+1]?forms[i+1].dataset.id:null,msg=nav.querySelector('.step-message');stepNavBusy=true;stepUpdate();msg.textContent='KAYDEDİLİYOR...';try{var saved=await savePlayer({target:f,preventDefault:function(){}});if(!saved){msg.textContent='KAYIT TAMAMLANAMADI. HATA MESAJINI KONTROL ET; GİRDİKLERİN BU EKRANDA KORUNUYOR.';return;}f.dataset.stepSaved=stepSnapshot(f);msg.textContent='KAYDEDİLDİ.';if(nextId)stepOpen(nextId);else msg.textContent='KAYDEDİLDİ. LİSTENİN SONUNDASIN.';}catch(e){msg.textContent='KAYDEDİLEMEDİ: '+e.message;}finally{stepNavBusy=false;stepUpdate();}};});stepUpdate();}
var beforeStepAdmin=loadAdmin;loadAdmin=async function(){await beforeStepAdmin();stepInstall();};var beforeStepEditor=openPlayerEditor;openPlayerEditor=function(id){beforeStepEditor(id);stepUpdate();};var beforeStepFilters=applyFilters;applyFilters=function(){beforeStepFilters();stepUpdate();};

// Arrange the player's existing statistics cards without changing records.
function arrangePlayerStats(){var root=el('player-view'),nav=el('player-nav');if(!root||!nav||!el('player-stats'))return;var flow=el('player-stat-order');if(!flow){flow=document.createElement('div');flow.id='player-stat-order';flow.className='player-stat-order';nav.after(flow);}var statCard=el('player-stats').closest('section'),groups=Array.from(el('player-stats').querySelectorAll('.player-detail-group')),extra=el('player-stat-extras');if(!extra){extra=document.createElement('section');extra.id='player-stat-extras';extra.className='card';}if(groups.length){extra.replaceChildren();groups.forEach(g=>{var title=g.querySelector('h4')?.textContent||'';if(!/MAÇ VE HÜCUM|ANTRENMAN/.test(title))extra.appendChild(g);});}var personal=el('player-personal-info'),summary=el('player-summary');if(personal&&summary)personal.appendChild(summary);document.querySelectorAll('#player-summary .metric,#player-stats .metric').forEach(m=>{if(m.querySelector('span')?.textContent.trim().toLocaleUpperCase('tr-TR')==='GENEL BAŞARI')m.remove();});[extra,el('player-stats-penalties'),el('player-latest-match'),personal,el('player-profile-extra'),statCard,el('player-team-overview'),el('player-fair-ratings'),el('player-performance')].filter(Boolean).forEach(n=>{if(n!==flow&&!n.contains(flow))flow.appendChild(n);});extra.hidden=!extra.children.length;flow.hidden=playerDashboardPage!=='stats';}
var beforeOrderedPlayer=loadPlayer;loadPlayer=async function(id){await beforeOrderedPlayer(id);arrangePlayerStats();};var beforeOrderedPlayerPage=setPlayerPage;setPlayerPage=function(page){beforeOrderedPlayerPage(page);var flow=el('player-stat-order');if(flow)flow.hidden=page!=='stats';};

var correctionLabels={matches:'MAÇ SAYISI',goals:'GOL',assists:'ASİST',goals_conceded:'YENİLEN GOL',man_of_match:'MAÇIN ADAMI',attendance_matches:'ANTRENMAN SAYISI',attendance_goals:'ANTRENMAN GOLÜ',attendance_points:'ANTRENMAN PUANI',discipline_referrals:'DİSİPLİN SEVKİ',manager_rating:'BAŞARI YÜZDESİ / OYUNCU PUANI'};
function correctionValue(field,value){return value==null?'—':field==='manager_rating'?fairPercent(Number(value)*10):String(value);}
async function correctionPanel(admin,playerId){var key=admin?'admin-corrections':'player-corrections',box=el(key);if(!box){box=document.createElement('section');box.id=key;box.className='card correction-panel';box.hidden=true;el(admin?'admin-view':'player-view').appendChild(box);}var scope=selectedSeason+':'+(admin?'admin':playerId);box.dataset.scope=scope;box.innerHTML='<h3>'+ (admin?'DÜZELTME TALEPLERİ':'İSTATİSTİĞİME İTİRAZ / DÜZELTME TALEBİ')+'</h3><p>TALEP GÖNDERMEK İSTATİSTİKLERİ DEĞİŞTİRMEZ. YÖNETİCİ ONAYINDAN SONRA SEZON TOPLAMI GÜNCELLENİR. MAÇ BAZINDAKİ KAYITLAR AYRI KALIR.</p>'+(admin?'': '<form class="correction-form"><label>HATALI ALAN<select name="field" required>'+Object.entries(correctionLabels).filter(([key])=>key!=='manager_rating').map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join('')+'</select></label><p class="correction-current" role="status">MEVCUT DEĞER YÜKLENİYOR...</p><label>DOĞRU OLDUĞUNU DÜŞÜNDÜĞÜN DEĞER<input name="value" type="number" min="0" max="100000" step="1" required></label><output class="correction-value-preview"></output><label>AÇIKLAMA<textarea name="explanation" minlength="5" maxlength="2000" rows="4" required placeholder="Hangi bilginin neden yanlış olduğunu açıkla"></textarea></label><button type="submit" '+(window.MKSK_PLAYER_PREVIEW?'disabled':'')+'>DÜZELTME TALEBİNİ GÖNDER</button><p class="correction-send-message" role="status">'+(window.MKSK_PLAYER_PREVIEW?'YÖNETİCİ ÖNİZLEMESİNDE TALEP GÖNDERİLMEZ.':'')+'</p></form>')+'<div class="correction-filters"><label>DURUM<select class="correction-filter"><option value="">TÜMÜ</option><option value="pending" '+(admin?'selected':'')+'>BEKLİYOR</option><option value="approved">ONAYLANDI</option><option value="rejected">REDDEDİLDİ</option></select></label>'+(admin?'<label>OYUNCU ARA<input type="search" class="correction-search" placeholder="AD SOYAD"></label>':'')+'<button type="button" class="correction-refresh">YENİLE</button></div><p class="correction-status" role="status"></p><div class="correction-results"></div>';var rows=[],stats={};var status=box.querySelector('.correction-status');
function draw(){var filter=box.querySelector('.correction-filter').value,search=box.querySelector('.correction-search')?.value.trim().toLocaleLowerCase('tr-TR')||'';box.querySelector('.correction-results').innerHTML=rows.filter(r=>(!filter||r.status===filter)&&(!search||(r.players?.full_name||'').toLocaleLowerCase('tr-TR').includes(search))).map(r=>'<article class="correction-item '+r.status+'" data-request="'+r.id+'"><div class="correction-title"><h4>'+safe(admin?r.players?.full_name||'OYUNCU':correctionLabels[r.field_name])+'</h4><span class="correction-badge">'+({pending:'BEKLİYOR',approved:'ONAYLANDI',rejected:'REDDEDİLDİ'}[r.status])+'</span></div><p>'+safe(correctionLabels[r.field_name])+' · '+safe(r.season)+' · '+safe(new Date(r.created_at).toLocaleString('tr-TR',{timeZone:'Europe/Istanbul'}))+'</p><div class="correction-values"><div><span>TALEP ANINDAKİ DEĞER</span><strong>'+safe(correctionValue(r.field_name,r.original_value))+'</strong></div><div><span>ÖNERİLEN DEĞER</span><strong>'+safe(correctionValue(r.field_name,r.requested_value))+'</strong></div></div><p class="correction-text">'+safe(r.explanation)+'</p>'+(r.reviewed_at?'<p class="correction-text"><strong>YÖNETİCİ SONUCU:</strong> '+safe(r.reviewer_note||'DÜZELTME ONAYLANDI.')+'</p><small>'+safe(new Date(r.reviewed_at).toLocaleString('tr-TR',{timeZone:'Europe/Istanbul'}))+'</small>':'')+(admin&&r.status==='pending'?'<button type="button" class="correction-review">İNCELE / KARAR VER</button>':'')+'</article>').join('')||'<p class="correction-empty">BU SEZON VE FİLTRE İÇİN TALEP YOK.</p>';box.querySelectorAll('.correction-review').forEach(b=>b.onclick=()=>review(rows.find(r=>r.id===b.closest('article').dataset.request)));}
async function load(){status.textContent='YÜKLENİYOR...';try{var q=supabase.from('player_stat_correction_requests').select('*,players(full_name)').eq('season',selectedSeason).order('created_at',{ascending:false}).limit(1000);if(!admin)q=q.eq('player_id',playerId);var r=await q;if(r.error)throw r.error;if(box.dataset.scope!==scope)return;rows=r.data||[];if(!admin){recordPlayerCorrections(playerId,selectedSeason,rows);var s=await supabase.from('player_season_stats').select('*').eq('player_id',playerId).eq('season',selectedSeason).maybeSingle();if(s.error)throw s.error;if(box.dataset.scope!==scope)return;stats=s.data||{};current();}draw();status.textContent=rows.length>=1000?'SON 1000 TALEP GÖSTERİLİYOR.':'';}catch(e){if(!admin)recordPlayerCorrections(playerId,selectedSeason,null);status.textContent='TALEPLER YÜKLENEMEDİ: '+e.message;}}
function current(){var f=box.querySelector('.correction-form');if(!f)return;var field=f.elements.field.value,input=f.elements.value;input.max=field==='manager_rating'?'10':'100000';input.step=field==='manager_rating'?'0.1':'1';box.querySelector('.correction-current').textContent='MEVCUT DEĞER: '+correctionValue(field,stats[field]??(field==='manager_rating'?null:0))+(field==='manager_rating'?' · 0–10 PUAN OLARAK ÖNER; 8 = %80':'');box.querySelector('.correction-value-preview').textContent=input.value!==''?'ÖNERİN: '+correctionValue(field,Number(input.value)):'';}
function review(r){var d=document.createElement('dialog');d.className='correction-dialog';d.innerHTML='<h3>DÜZELTME TALEBİNİ İNCELE</h3><h4>'+safe(r.players?.full_name)+'</h4><p>'+safe(correctionLabels[r.field_name])+': '+safe(correctionValue(r.field_name,r.original_value))+' → '+safe(correctionValue(r.field_name,r.requested_value))+'</p><p class="correction-text">'+safe(r.explanation)+'</p><p>ONAYLARSAN YALNIZCA BU SEZON TOPLAMI DEĞİŞİR. MAÇ KAYITLARI AYRI KALIR. DEĞER SONRADAN DEĞİŞMİŞSE ONAY ENGELLENİR.</p><label>OYUNCUYA AÇIKLAMA<textarea maxlength="2000" rows="4"></textarea></label><div class="correction-decisions"><button type="button" data-decision="approve">ONAYLA VE DEĞERİ GÜNCELLE</button><button type="button" data-decision="reject">REDDET</button><button type="button" class="correction-close">KAPAT</button></div><p role="status"></p>';d.querySelector('.correction-close').onclick=()=>d.close();d.onclose=()=>d.remove();d.querySelectorAll('[data-decision]').forEach(b=>b.onclick=async()=>{var approve=b.dataset.decision==='approve',note=d.querySelector('textarea').value.trim(),msg=d.querySelector('[role=status]');if(!approve&&note.length<3){msg.textContent='RET NEDENİNİ YAZ.';return;}d.querySelectorAll('button').forEach(n=>n.disabled=true);msg.textContent='KARAR KAYDEDİLİYOR...';try{var result=await supabase.rpc('club_review_stat_correction',{p_request:r.id,p_approve:approve,p_note:note});if(result.error)throw result.error;d.close();await load();status.textContent=approve?'ONAYLANDI. SEZON TOPLAMI GÜNCELLENDİ. LİSTEYİ YENİLEMEK İÇİN OYUNCULAR BÖLÜMÜNE GEÇMEDEN ÖNCE SAYFAYI YENİLEYEBİLİRSİN.':'TALEP REDDEDİLDİ. İSTATİSTİKLER DEĞİŞMEDİ.';}catch(e){msg.textContent='KARAR KAYDEDİLEMEDİ: '+e.message;}finally{if(d.isConnected)d.querySelectorAll('button').forEach(n=>n.disabled=false);}});document.body.appendChild(d);d.showModal();}
box.querySelector('.correction-filter').onchange=draw;var search=box.querySelector('.correction-search');if(search)search.oninput=draw;box.querySelector('.correction-refresh').onclick=load;if(!admin){var form=box.querySelector('form');form.elements.field.onchange=current;form.elements.value.oninput=current;form.onsubmit=async e=>{e.preventDefault();if(window.MKSK_PLAYER_PREVIEW||!form.reportValidity())return;var b=form.querySelector('button'),msg=form.querySelector('.correction-send-message');b.disabled=true;msg.textContent='TALEBİN GÖNDERİLİYOR...';try{var result=await supabase.rpc('club_request_stat_correction',{p_season:selectedSeason,p_field:form.elements.field.value,p_value:Number(form.elements.value.value),p_explanation:form.elements.explanation.value.trim()});if(result.error)throw result.error;form.elements.value.value='';form.elements.explanation.value='';await load();msg.textContent='TALEBİN GÖNDERİLDİ. YÖNETİCİ ONAYI BEKLENİYOR; İSTATİSTİKLERİN DEĞİŞMEDİ.';}catch(x){msg.textContent='GÖNDERİLEMEDİ: '+x.message;}finally{b.disabled=false;}};}await load();}
var beforeCorrectionAdmin=loadAdmin;loadAdmin=async function(){await beforeCorrectionAdmin();var nav=el('dashboard-nav');if(!nav.querySelector('[data-page=corrections]')){var b=document.createElement('button');b.type='button';b.dataset.page='corrections';b.textContent='DÜZELTME TALEPLERİ';b.onclick=()=>setDashboardPage('corrections');nav.appendChild(b);}await correctionPanel(true);setDashboardPage(dashboardPage);};var beforeCorrectionPlayer=loadPlayer;loadPlayer=async function(id){await beforeCorrectionPlayer(id);var nav=el('player-nav');if(!nav.querySelector('[data-player-page=corrections]')){var b=document.createElement('button');b.type='button';b.dataset.playerPage='corrections';b.textContent='DÜZELTME TALEBİ';b.onclick=()=>setPlayerPage('corrections');nav.appendChild(b);}await correctionPanel(false,id);setPlayerPage(playerDashboardPage);};var beforeCorrectionAdminPage=setDashboardPage;setDashboardPage=function(page){beforeCorrectionAdminPage(page);if(el('admin-corrections'))el('admin-corrections').hidden=page!=='corrections';};var beforeCorrectionPlayerPage=setPlayerPage;setPlayerPage=function(page){beforeCorrectionPlayerPage(page);if(el('player-corrections'))el('player-corrections').hidden=page!=='corrections';};

// Read-only season comparison and personal export, backed by existing RLS.
var seasonCardPlayer=null;
function insightStat(p){return (p.player_season_stats||[]).find(s=>s.season===selectedSeason)||null;}
function insightNum(s,k){return s&&s[k]!=null&&Number.isFinite(Number(s[k]))?Number(s[k]):null;}
function insightText(v){return v==null?'VERİ YOK':Number(v).toLocaleString('tr-TR',{maximumFractionDigits:2});}
function insightMetrics(p,compare){var s=insightStat(p),m=insightNum(s,'matches'),ratio=k=>m>0&&insightNum(s,k)!=null?insightNum(s,k)/m:null;var rows=[['MAÇ SAYISI',insightText(m)],['GOL',insightText(insightNum(s,'goals'))],['ASİST',insightText(insightNum(s,'assists'))]];if(compare)rows.push(['MAÇ BAŞINA GOL',insightText(ratio('goals'))],['MAÇ BAŞINA ASİST',insightText(ratio('assists'))]);rows.push(['ANTRENMAN KATILIMI',insightText(insightNum(s,'attendance_matches'))]);if(!compare)rows.push(['ANTRENMAN GOLÜ',insightText(insightNum(s,'attendance_goals'))],['ANTRENMAN PUANI',insightText(insightNum(s,'attendance_points'))],['MAÇIN ADAMI',insightText(insightNum(s,'man_of_match'))]);if(positionGroup(p)==='GK')rows.push(['YENİLEN GOL',insightText(insightNum(s,'goals_conceded'))],['MAÇ BAŞINA YENİLEN GOL',insightText(ratio('goals_conceded'))]);var rating=insightNum(s,'manager_rating');rows.push(['GENEL BAŞARI',rating==null?'VERİ YOK':insightText(rating*10)+'%']);return rows;}
async function insightData(id){if(!id){var a=await supabase.rpc('is_admin');if(a.error)throw a.error;if(!a.data)throw Error('YÖNETİCİ YETKİSİ GEREKİYOR.');}var q=supabase.from('players').select('id,full_name,jersey_number,position,player_season_stats(season,matches,goals,assists,goals_conceded,man_of_match,attendance_matches,attendance_goals,attendance_points,manager_rating)').is('archived_at',null).eq('access_disabled',false).is('team_left_on',null);if(id)q=q.eq('id',id);var r=await q.order('full_name');if(r.error)throw r.error;await applyAutoSuccess(r.data);return r.data||[];}
function insightBox(id,parent,title){var b=el(id);if(!b){b=document.createElement('section');b.id=id;b.className='card insight-box';el(parent).appendChild(b);}if(b.dataset.imageUrl){URL.revokeObjectURL(b.dataset.imageUrl);delete b.dataset.imageUrl;}b.innerHTML='<h3>'+title+'</h3><p role="status">YÜKLENİYOR...</p>';return b;}
async function openPlayerComparison(){var b=insightBox('club-comparison','admin-view','OYUNCU KARŞILAŞTIRMA'),season=selectedSeason,token=String(Date.now())+Math.random();b.dataset.request=token;b.hidden=dashboardPage!=='comparison';try{var rows=await insightData();if(b.dataset.request!==token||season!==selectedSeason)return;var groups=[...new Set(rows.map(positionGroup).filter(Boolean))];b.innerHTML='<h3>OYUNCU KARŞILAŞTIRMA</h3><p>AYNI MEVKİDE İKİ OYUNCU SEÇ. ORANLAR OYNADIĞI MAÇ SAYISINA GÖREDİR. ANTRENMAN KATILIMI KAYITLI SAYIDIR; KATILIM YÜZDESİ DEĞİLDİR.</p><div class="insight-selectors"><label>MEVKİ<select class="compare-position">'+groups.map(k=>'<option value="'+safe(k)+'">'+safe(k)+'</option>').join('')+'</select></label><label>BİRİNCİ OYUNCU<select class="compare-first"></select></label><label>İKİNCİ OYUNCU<select class="compare-second"></select></label></div><div class="comparison-grid"></div><p class="insight-help">MAÇ SAYISI SIFIRSA MAÇ BAŞINA ORAN HESAPLANMAZ. BAŞARI = GENEL BAŞARI · %70 PERFORMANS + %30 KATILIM.</p><button type="button" class="insight-refresh">VERİLERİ YENİLE</button>';var pos=b.querySelector('.compare-position'),left=b.querySelector('.compare-first'),right=b.querySelector('.compare-second');function draw(){var out=b.querySelector('.comparison-grid');if(!left.value||!right.value||left.value===right.value){out.innerHTML='<p>İKİ FARKLI OYUNCU SEÇ. BU MEVKİDE TEK OYUNCU VARSA KARŞILAŞTIRMA YAPILAMAZ.</p>';return;}out.innerHTML=[left.value,right.value].map(id=>{var p=rows.find(p=>p.id===id);return '<article class="comparison-player"><h4>'+safe(p.full_name)+'</h4><p>FORMA '+safe(p.jersey_number??'—')+' · '+safe(p.position||'—')+'</p>'+insightMetrics(p,true).map(([l,v])=>'<div class="comparison-metric"><span>'+l+'</span><strong>'+v+'</strong></div>').join('')+'</article>';}).join('');}function fill(){var r=rows.filter(p=>positionGroup(p)===pos.value),opts=r.map(p=>'<option value="'+p.id+'">'+safe(p.full_name)+'</option>').join('');left.innerHTML=opts;right.innerHTML=opts;right.selectedIndex=r.length>1?1:0;draw();}pos.onchange=fill;left.onchange=right.onchange=draw;b.querySelector('.insight-refresh').onclick=openPlayerComparison;fill();}catch(e){b.innerHTML='<h3>OYUNCU KARŞILAŞTIRMA</h3><p role="alert">AÇILAMADI: '+safe(e.message)+'</p>';}}
async function drawSeasonCard(p,title,season){var rows=insightMetrics(p,false),c=document.createElement('canvas');c.width=1080;c.height=610+Math.ceil(rows.length/2)*150;var x=c.getContext('2d'),g=x.createLinearGradient(0,0,1080,c.height);g.addColorStop(0,'#173f72');g.addColorStop(1,'#533780');x.fillStyle=g;x.fillRect(0,0,c.width,c.height);x.fillStyle='#f2d454';x.fillRect(0,0,1080,10);var logo=await loadClubLogo();x.drawImage(logo,880,35,145,145);function text(value,y,size,color,maxWidth=920,start=55){x.fillStyle=color;x.font='800 '+size+'px Arial';while(x.measureText(value).width>maxWidth&&size>15){size--;x.font='800 '+size+'px Arial';}x.fillText(value,start,y);}text('MECİDİYE KARAHİSAR',75,35,'#fff',790);text('SPOR KULÜBÜ',120,35,'#fff',790);text(title,205,38,'#ffe886');text(season+' · KURULUŞ: 11.06.2008',255,23,'#e4eaff');x.fillStyle='#eeeaff';x.fillRect(40,290,1000,110);text(p.full_name.toLocaleUpperCase('tr-TR'),340,38,'#23365c',940,65);text('FORMA '+(p.jersey_number??'—')+' · '+(p.position||'MEVKİ BELİRTİLMEDİ'),378,24,'#4c4775',940,65);rows.forEach(([label,value],i)=>{var bx=40+(i%2)*510,by=435+Math.floor(i/2)*150;x.fillStyle=i%2?'#e3edff':'#eee4ff';x.fillRect(bx,by,490,130);text(label,by+35,22,'#414371',450,bx+20);text(value,by+98,43,'#203b6a',450,bx+20);});text('BAŞARI = YÖNETİCİNİN GİRDİĞİ GENEL BAŞARI · %70 PERFORMANS + %30 KATILIM',c.height-95,19,'#eee7ff');text('OLUŞTURULMA: '+new Date().toLocaleDateString('tr-TR',{timeZone:'Europe/Istanbul'}),c.height-60,19,'#eee7ff');text('ŞEREFİNLE OYNA, ŞEREFİNLE KAZAN',c.height-25,20,'#ffe886');return c;}
async function openSeasonCards(admin){var own=admin?null:seasonCardPlayer,b=insightBox(admin?'club-season-cards':'player-season-card',admin?'admin-view':'player-view',admin?'SEZON KARNELERİ':'SEZON KARNEM'),season=selectedSeason,token=String(Date.now())+Math.random();b.dataset.request=token;b.hidden=admin?dashboardPage!=='season_cards':playerDashboardPage!=='season_card';try{if(!admin&&!own)throw Error('OYUNCU BİLGİSİ HAZIR DEĞİL.');var rows=await insightData(own);if(b.dataset.request!==token||season!==selectedSeason)return;if(!rows.length)throw Error('AKTİF OYUNCU BULUNAMADI.');b.innerHTML='<h3>'+(admin?'SEZON KARNELERİ':'SEZON KARNEM')+'</h3><div class="insight-selectors">'+(admin?'<label>OYUNCU<select class="card-player">'+rows.map(p=>'<option value="'+p.id+'">'+safe(p.full_name)+'</option>').join('')+'</select></label>':'')+'<label>BAŞLIK<select class="card-title"><option>GÜNCEL SEZON ÖZETİ</option><option>SEZON KARNESİ</option></select></label></div><div class="season-card-preview"></div><button type="button" class="card-generate">LOGOLU GÖRSELİ HAZIRLA</button><p role="status" class="card-status"></p><div class="card-export"></div>';var selected=()=>admin?rows.find(p=>p.id===b.querySelector('.card-player').value):rows[0],title=()=>b.querySelector('.card-title').value;function draw(){if(b.dataset.imageUrl){URL.revokeObjectURL(b.dataset.imageUrl);delete b.dataset.imageUrl;}b.querySelector('.card-export').innerHTML='';b.querySelector('.card-status').textContent='';var p=selected();b.querySelector('.season-card-preview').innerHTML='<header><img alt="Kulüp logosu" src="'+safe(new URL('güncel logo.jfif',import.meta.url).href)+'"><strong>MECİDİYE KARAHİSAR SPOR KULÜBÜ</strong></header><h4>'+safe(title())+'</h4><h3>'+safe(p.full_name)+'</h3><p>'+safe(season)+' · FORMA '+safe(p.jersey_number??'—')+' · '+safe(p.position||'—')+'</p><div class="report-metrics">'+insightMetrics(p,false).map(([l,v])=>'<div><span>'+l+'</span><strong>'+v+'</strong></div>').join('')+'</div><p>BAŞARI = GENEL BAŞARI · %70 PERFORMANS + %30 KATILIM. ÖZEL NOTLAR VE İLETİŞİM BİLGİLERİ PAYLAŞIMA EKLENMEZ.</p>';}b.querySelectorAll('select').forEach(s=>s.onchange=draw);b.querySelector('.card-generate').onclick=async function(){this.disabled=true;var p=selected(),heading=title(),button=this;try{b.querySelector('.card-status').textContent='GÖRSEL HAZIRLANIYOR...';var canvas=await drawSeasonCard(p,heading,season),blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));if(!blob)throw Error('GÖRSEL HAZIRLANAMADI.');if(b.dataset.request!==token||selected().id!==p.id||title()!==heading||selectedSeason!==season)return;if(b.dataset.imageUrl)URL.revokeObjectURL(b.dataset.imageUrl);var url=URL.createObjectURL(blob);b.dataset.imageUrl=url;var fileName='MKSK-'+season+'-'+p.full_name.replace(/[^\p{L}\p{N}]+/gu,'-')+'.png';b.querySelector('.card-export').innerHTML='<img class="report-generated-image" alt="'+safe(p.full_name)+' sezon özeti"><a class="card-download">GÖRSELİ İNDİR</a><button type="button" class="card-share">GÖRSELİ PAYLAŞ</button>';b.querySelector('.report-generated-image').src=url;var link=b.querySelector('.card-download');link.href=url;link.download=fileName;b.querySelector('.card-share').onclick=async()=>{try{var file=new File([blob],fileName,{type:'image/png'});if(navigator.canShare&&navigator.canShare({files:[file]})&&navigator.share)await navigator.share({files:[file],title:heading});else b.querySelector('.card-status').textContent='BU TARAYICIDA DOĞRUDAN PAYLAŞIM YOK. GÖRSELİ İNDİRİP WHATSAPP’TAN GÖNDEREBİLİRSİN.';}catch(e){if(e.name!=='AbortError')b.querySelector('.card-status').textContent='PAYLAŞILAMADI. GÖRSELİ İNDİREBİLİRSİN.';}};b.querySelector('.card-status').textContent='GÖRSEL HAZIR. İNDİREBİLİR VEYA PAYLAŞABİLİRSİN.';}catch(e){b.querySelector('.card-status').textContent=e.message;}finally{button.disabled=false;}};draw();}catch(e){b.innerHTML='<h3>SEZON KARNESİ</h3><p role="alert">AÇILAMADI: '+safe(e.message)+'</p>';}}
var insightAdminBase=loadAdmin;loadAdmin=async function(){await insightAdminBase();[['comparison','OYUNCU KARŞILAŞTIRMA'],['season_cards','SEZON KARNELERİ']].forEach(([key,label])=>{var nav=el('dashboard-nav');if(!nav.querySelector('[data-page="'+key+'"]')){var b=document.createElement('button');b.type='button';b.dataset.page=key;b.textContent=label;b.onclick=()=>setDashboardPage(key);nav.appendChild(b);}});};
var insightAdminPage=setDashboardPage;setDashboardPage=function(page){insightAdminPage(page);if(el('club-comparison'))el('club-comparison').hidden=page!=='comparison';if(el('club-season-cards'))el('club-season-cards').hidden=page!=='season_cards';if(page==='comparison')openPlayerComparison();if(page==='season_cards')openSeasonCards(true);};
var insightPlayerBase=loadPlayer;loadPlayer=async function(id){seasonCardPlayer=id;await insightPlayerBase(id);var nav=el('player-nav');if(!nav.querySelector('[data-player-page="season_card"]')){var b=document.createElement('button');b.type='button';b.dataset.playerPage='season_card';b.textContent='SEZON KARNEM';b.onclick=()=>setPlayerPage('season_card');nav.appendChild(b);}};
var insightPlayerPage=setPlayerPage;setPlayerPage=function(page){insightPlayerPage(page);if(el('player-season-card'))el('player-season-card').hidden=page!=='season_card';if(page==='season_card')openSeasonCards(false);};

// Season archives: read-only, server-scoped to the signed-in player's own records.
var archiveOwnPlayer=null,archiveRequest=0;
function arNum(d,k){return d&&d[k]!=null&&Number.isFinite(Number(d[k]))?Number(d[k]):null;}
function arFmt(n){return n==null?'VERİ YOK':Number(n).toLocaleString('tr-TR',{maximumFractionDigits:2});}
function arPosition(d){return positionGroup({position:d?.position});}
function arMetrics(d,category){var n=k=>arNum(d,k),ratio=k=>n('matches')>0&&n(k)!=null?n(k)/n('matches'):null,rows=[];if(category!=='training')rows.push(['matches','MAÇ SAYISI',n('matches')],['goals','GOL',n('goals')],['assists','ASİST',n('assists')],['gpg','MAÇ BAŞINA GOL',ratio('goals')],['apg','MAÇ BAŞINA ASİST',ratio('assists')],['man_of_match','MAÇIN ADAMI',n('man_of_match')],['success','GENEL BAŞARI',n('manager_rating')==null?null:n('manager_rating')*10,'%']);if(category!=='match')rows.push(['attendance_matches','ANTRENMAN KATILIMI',n('attendance_matches')],['attendance_goals','ANTRENMAN GOLÜ',n('attendance_goals')],['attendance_points','ANTRENMAN PUANI',n('attendance_points')]);if(category!=='training'&&arPosition(d)==='GK')rows.push(['goals_conceded','YENİLEN GOL',n('goals_conceded')],['cpg','MAÇ BAŞINA YENİLEN GOL',ratio('goals_conceded')]);return rows;}
function arMetricHtml(rows){return rows.map(([k,l,v,u])=>'<div class="ar-metric"><span>'+l+'</span><strong>'+arFmt(v)+(v==null?'':u||'')+'</strong></div>').join('');}
async function openSeasonArchive(admin){var root=el(admin?'admin-view':'player-view'),id=admin?'admin-season-archive':'player-season-archive',box=el(id);if(!box){box=document.createElement('section');box.id=id;box.className='card ar-panel';root.appendChild(box);}var token=++archiveRequest;box.dataset.token=String(token);box.hidden=admin?dashboardPage!=='season_archive':playerDashboardPage!=='season_archive';box.innerHTML='<h3>SEZON ARŞİVİ / SEZON KARŞILAŞTIRMASI</h3><p role="status">SEZONLAR YÜKLENİYOR...</p>';try{var r=await supabase.rpc('club_read_season_archive',{p_player:admin?null:archiveOwnPlayer});if(r.error)throw r.error;if(box.dataset.token!==String(token))return;var data=r.data,seasons=data.seasons||[],records=data.rows||[],start=seasons.find(s=>s.season===selectedSeason)?.season||seasons[0]?.season;if(!seasons.length)throw Error('SEZON KAYDI YOK.');box.innerHTML='<h3>SEZON ARŞİVİ</h3><p>GEÇMİŞ SEZONLAR AYRI SAKLANIR. BU BÖLÜM SALT OKUNUR; MEVCUT VERİLERİ DEĞİŞTİRMEZ.</p><div class="ar-tabs"><button type="button" data-ar-view="archive" aria-pressed="true">ARŞİV KAYITLARI</button><button type="button" data-ar-view="compare" aria-pressed="false">SEZON KARŞILAŞTIRMASI</button></div><div class="ar-filters"><label>SEZON<select class="ar-season">'+seasons.map(s=>'<option value="'+safe(s.season)+'">'+safe(s.season)+(s.archived?' · ARŞİV':' · MEVCUT KAYITLAR')+'</option>').join('')+'</select></label><label>GÖSTERİLECEK ALAN<select class="ar-category"><option value="all">TÜM İSTATİSTİKLER</option><option value="match">MAÇ / HÜCUM / KALECİ</option><option value="training">ANTRENMAN</option></select></label>'+(admin?'<label class="ar-archive-only">OYUNCU ARA<input type="search" class="ar-search" placeholder="AD SOYAD VEYA FORMA"></label><label class="ar-archive-only">MEVKİ<select class="ar-position"></select></label><label class="ar-archive-only">GRUP<select class="ar-group"></select></label><label class="ar-archive-only">SIRALAMA<select class="ar-sort"><option value="name">AD SOYAD</option><option value="matches">MAÇ SAYISI</option><option value="goals">GOL SAYISI</option><option value="assists">ASİST SAYISI</option><option value="attendance_matches">ANTRENMAN KATILIMI</option></select></label><label class="ar-compare-only" hidden>KARŞILAŞTIRILACAK OYUNCU<select class="ar-player"></select></label>':'')+'</div><p class="ar-meta"></p><div class="ar-results"></div><button type="button" class="ar-refresh">ARŞİVİ YENİLE</button>';var seasonSelect=box.querySelector('.ar-season'),cat=box.querySelector('.ar-category'),mode='archive';seasonSelect.value=start;var people=[...new Map(records.filter(a=>a.player_id).map(a=>[a.player_id,a.name])).entries()].sort((a,b)=>a[1].localeCompare(b[1],'tr'));if(admin)box.querySelector('.ar-player').innerHTML=people.map(([id,name])=>'<option value="'+id+'">'+safe(name)+'</option>').join('');function selectedId(){return admin?box.querySelector('.ar-player').value:archiveOwnPlayer;}
function options(){if(!admin)return;var rows=records.filter(a=>a.season===seasonSelect.value);[['.ar-position',a=>arPosition(a.data)],['.ar-group',a=>a.data.group_name||'BELİRTİLMEDİ']].forEach(([key,get])=>{var s=box.querySelector(key),old=s.value,values=[...new Set(rows.map(get).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'tr'));s.innerHTML='<option value="">TÜMÜ</option>'+values.map(v=>'<option value="'+safe(v)+'">'+safe(v)+'</option>').join('');if(values.includes(old))s.value=old;});}
function comparison(){var current=seasonSelect.value,year=Number(current.slice(0,4)),prev=(year-1)+'-'+year,meta=seasons.find(s=>s.season===prev),id=selectedId(),now=records.find(a=>a.season===current&&a.player_id===id),old=records.find(a=>a.season===prev&&a.player_id===id),out=box.querySelector('.ar-results');box.querySelector('.ar-meta').textContent=current+' ↔ '+prev+' · AYNI OYUNCUNUN İKİ SEZONU';if(!meta){out.innerHTML='<p class="ar-empty">ÖNCEKİ SEZON ARŞİVİ HENÜZ YÜKLENMEDİ.</p>';return;}if(!old){out.innerHTML='<p class="ar-empty">'+(meta.complete_roster?'ÖNCEKİ SEZON TAKIMDA YOKTUN.':'ÖNCEKİ SEZON VERİLERİN EKSİK.')+'</p>';return;}if(!now){out.innerHTML='<p class="ar-empty">SEÇİLEN SEZONDA OYUNCU KAYDI YOK. KARŞILAŞTIRMA YAPILMADI.</p>';return;}var n=arMetrics(now.data,cat.value),o=arMetrics(old.data,cat.value),keeper=arPosition(now.data)==='GK'||arPosition(old.data)==='GK';if(keeper&&arPosition(now.data)!==arPosition(old.data)){out.innerHTML='<p class="ar-empty">İKİ SEZONDA MEVKİ DEĞİŞMİŞ. KALECİLİK / SAHA OYUNCUSU VERİLERİ DOĞRUDAN KIYASLANMADI.</p>';return;}out.innerHTML='<h4>'+safe(now.name)+'</h4><p class="ar-explain">SEZONLARIN MAÇ SAYISI FARKLI OLABİLİR; GELİŞİMİ OKURKEN MAÇ BAŞINA ORANLARI ESAS AL. ANLIK SEZON TOPLAMLARI TAMAMLANMIŞ SEZONDAN DÜŞÜK OLABİLİR. ANTRENMAN KATILIMI SAYIDIR; KATILIM YÜZDESİ HESAPLANMAZ. AZ MAÇ OYNANMIŞSA ORANLAR DA ERKEN BİR GÖSTERGEDİR.</p><div class="ar-comparison">'+n.map(([key,label,v,unit])=>{var before=o.find(a=>a[0]===key)?.[2]??null,max=Math.max(v??0,before??0,1),delta=v==null||before==null?null:v-before,desc=delta==null?'EKSİK VERİ: ANALİZ YAPILMADI.':delta===0?'AYNI DÜZEYDE.':(delta>0?'ARTIŞ: +':'AZALIŞ: ')+arFmt(delta)+(key==='success'?' YÜZDE PUAN':unit||'');if(['matches','goals','assists','man_of_match','attendance_matches','attendance_goals'].includes(key)&&delta!==null)desc='TOPLAM FARKI: '+(delta>0?'+':'')+arFmt(delta)+' · MAÇ / ANTRENMAN SAYILARI FARKLI; BU TEK BAŞINA PERFORMANS DEĞİŞİMİ DEĞİLDİR.';if(key==='cpg'&&delta!==null&&delta!==0)desc+=' · YENİLEN GOL SAVUNMA TAKIMINDAN DA ETKİLENİR.';return '<article class="ar-compare-item"><h4>'+label+'</h4><div class="ar-bar-row"><span>'+prev+'</span><div class="ar-bar-track"><i style="width:'+((before??0)/max*100)+'%"></i></div><strong>'+arFmt(before)+(before==null?'':unit||'')+'</strong></div><div class="ar-bar-row current"><span>'+current+'</span><div class="ar-bar-track"><i style="width:'+((v??0)/max*100)+'%"></i></div><strong>'+arFmt(v)+(v==null?'':unit||'')+'</strong></div><p>'+desc+'</p></article>';}).join('')+'</div><div class="ar-profile-compare"><h4>SEZONLARDAKİ OYUNCU BİLGİLERİN</h4>'+[old,now].map(a=>'<article><strong>'+safe(a.season)+'</strong><p>MEVKİ: '+safe(a.data.position||'BELİRTİLMEDİ')+'</p><p>GRUP: '+safe(a.data.group_name||'BELİRTİLMEDİ')+'</p><p>YÖNETİM GÖREVİ: '+safe(a.data.management_role||'YOK')+'</p><p>DURUM: '+safe(a.data.status||'BELİRTİLMEDİ')+'</p></article>').join('')+'</div>';}
function draw(){box.querySelectorAll('.ar-archive-only').forEach(e=>e.hidden=mode!=='archive');box.querySelectorAll('.ar-compare-only').forEach(e=>e.hidden=mode!=='compare');if(mode==='compare'){comparison();return;}var meta=seasons.find(s=>s.season===seasonSelect.value),rows=records.filter(a=>a.season===seasonSelect.value),q=box.querySelector('.ar-search')?.value.trim().toLocaleLowerCase('tr-TR')||'',pos=box.querySelector('.ar-position')?.value||'',group=box.querySelector('.ar-group')?.value||'';rows=rows.filter(a=>(!q||(a.name+' '+(a.data.jersey_number??'')).toLocaleLowerCase('tr-TR').includes(q))&&(!pos||arPosition(a.data)===pos)&&(!group||(a.data.group_name||'BELİRTİLMEDİ')===group));var sort=box.querySelector('.ar-sort')?.value||'name';rows.sort((a,b)=>sort==='name'?a.name.localeCompare(b.name,'tr'):(arNum(b.data,sort)??-1)-(arNum(a.data,sort)??-1)||a.name.localeCompare(b.name,'tr'));var summary=meta.summary||{};box.querySelector('.ar-meta').textContent=meta.season+' · '+rows.length+' KAYIT'+(summary.matches!=null?' · TAKIM: '+summary.matches+' MAÇ':'')+(summary.wins!=null?' · '+summary.wins+' GALİBİYET · '+summary.draws+' BERABERLİK · '+summary.losses+' MAĞLUBİYET':'')+(summary.goals!=null?' · ATILAN GOL: '+summary.goals:'')+(summary.goals_conceded!=null?' · YENİLEN GOL: '+summary.goals_conceded:'')+(summary.training_count!=null?' · TAKIM ANTRENMANI: '+summary.training_count:'');box.querySelector('.ar-results').innerHTML=(meta.archived?'<details class="ar-source"><summary>ARŞİV KAYNAĞI / VERİ AÇIKLAMASI</summary><p>'+safe(meta.source_note)+'</p></details>':'<p class="ar-explain">BU SEZON DEVAM EDİYOR. KAPANIŞ GÖRÜNTÜSÜ HENÜZ ALINMADI.</p>')+(rows.map(a=>'<article class="ar-player-card"><h4>'+safe(a.name)+'</h4><p>FORMA '+safe(a.data.jersey_number??'—')+' · '+safe(a.data.position||'MEVKİ BELİRTİLMEDİ')+' · GRUP: '+safe(a.data.group_name||'BELİRTİLMEDİ')+'</p><div class="ar-metrics">'+arMetricHtml(arMetrics(a.data,cat.value))+'</div><details><summary>SEZONDAKİ GÖREV / DURUM</summary><p>YÖNETİM: '+safe(a.data.management_role||'YOK')+'</p><p>DURUM: '+safe(a.data.status||'BELİRTİLMEDİ')+'</p></details></article>').join('')||'<p class="ar-empty">'+(!admin&&meta.complete_roster?'BU SEZON TAKIMDA KAYDIN YOK.':'BU FİLTREDE KAYIT YOK.')+'</p>');}
box.querySelectorAll('[data-ar-view]').forEach(b=>b.onclick=()=>{mode=b.dataset.arView;box.querySelectorAll('[data-ar-view]').forEach(t=>t.setAttribute('aria-pressed',String(t===b)));draw();});box.querySelectorAll('select,input').forEach(s=>s.oninput=draw);seasonSelect.onchange=()=>{options();draw();};box.querySelector('.ar-refresh').onclick=()=>openSeasonArchive(admin);options();draw();}catch(e){box.innerHTML='<h3>SEZON ARŞİVİ</h3><p role="alert">AÇILAMADI: '+safe(e.message)+'</p>';}}
var archiveAdminBase=loadAdmin;loadAdmin=async function(){await archiveAdminBase();var nav=el('dashboard-nav');if(!nav.querySelector('[data-page=season_archive]')){var b=document.createElement('button');b.type='button';b.dataset.page='season_archive';b.textContent='SEZON ARŞİVİ / KARŞILAŞTIRMA';b.onclick=()=>setDashboardPage('season_archive');nav.appendChild(b);}};
var archiveAdminPage=setDashboardPage;setDashboardPage=function(page){archiveAdminPage(page);if(el('admin-season-archive'))el('admin-season-archive').hidden=page!=='season_archive';if(page==='season_archive'){document.querySelector('.admin-heading h2').textContent='SEZON ARŞİVİ';openSeasonArchive(true);}};
var archivePlayerBase=loadPlayer;loadPlayer=async function(id){archiveOwnPlayer=id;await archivePlayerBase(id);var nav=el('player-nav');if(!nav.querySelector('[data-player-page=season_archive]')){var b=document.createElement('button');b.type='button';b.dataset.playerPage='season_archive';b.textContent='SEZON ARŞİVİM / KARŞILAŞTIRMAM';b.onclick=()=>setPlayerPage('season_archive');nav.appendChild(b);}};
var archivePlayerPage=setPlayerPage;setPlayerPage=function(page){archivePlayerPage(page);if(el('player-season-archive'))el('player-season-archive').hidden=page!=='season_archive';if(page==='season_archive')openSeasonArchive(false);};

(()=>{var s=document.createElement('style');s.id='season-archive-20261018';s.textContent=`.ar-panel{background:linear-gradient(135deg,#ece4ff,#e0edff);color:#273e68;border:1px solid #b5a4d6;border-top:6px solid #7750af}.ar-panel h3,.ar-panel h4{color:#373d79;word-break:normal;overflow-wrap:normal}.ar-panel p{line-height:1.65}.ar-tabs{display:flex;gap:12px;flex-wrap:wrap;margin:20px 0}.ar-panel button{padding:13px 18px;min-height:46px;border:1px solid #9a80c2;border-radius:13px;background:linear-gradient(125deg,#7450ad,#365f9e);color:white;font:inherit;font-weight:800;cursor:pointer}.ar-tabs [aria-pressed=true]{background:linear-gradient(125deg,#9a497c,#6540a1);box-shadow:0 3px 0 #bc95d5}.ar-panel button:focus-visible{outline:3px solid #b28bd0;outline-offset:3px}.ar-filters{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:15px;padding:18px;background:#e1dcf4;border-radius:16px}.ar-filters label{font-size:12px;font-weight:800}.ar-filters input,.ar-filters select{display:block;width:100%;box-sizing:border-box;min-height:46px;margin-top:7px;padding:11px;border:1px solid #b0a3cb;border-radius:11px;font:inherit;background:#f6f2ff;color:#283e67}.ar-meta{font-weight:800;padding:15px;border-left:4px solid #557bb9;background:#dbe9ff;border-radius:12px}.ar-player-card,.ar-compare-item{padding:20px;border:1px solid #b5b4d7;border-top:4px solid #7c55b0;border-radius:18px;background:linear-gradient(130deg,#f5edff,#edf4ff);margin:16px 0}.ar-player-card h4{font-size:21px;margin:0 0 12px}.ar-metrics{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:11px}.ar-metric{padding:14px;background:#e1dcf5;border-radius:13px;border-top:3px solid #9d7ccb}.ar-metric:nth-child(even){background:#dceafb;border-color:#80a7d6}.ar-metric span{display:block;font-size:11px;font-weight:800;line-height:1.5}.ar-metric strong{display:block;font-size:26px;margin-top:9px;color:#253f71}.ar-player-card details,.ar-source{margin:16px 0;padding:14px;border:1px solid #c1b4da;border-radius:12px;background:#e9e0f5}.ar-panel summary{font-weight:800;cursor:pointer;line-height:1.6}.ar-explain,.ar-empty{padding:18px;background:#e5def4;border-radius:14px;border-left:5px solid #9464ba}.ar-empty{font-weight:800}.ar-compare-item h4{margin:0 0 17px;font-size:16px}.ar-bar-row{display:grid;grid-template-columns:95px minmax(0,1fr) 90px;gap:12px;align-items:center;margin:13px 0;font-size:12px;font-weight:800}.ar-bar-row strong{text-align:right;font-size:19px}.ar-bar-track{height:18px;border-radius:8px;background:#d3d9ed;overflow:hidden}.ar-bar-track i{display:block;height:100%;background:linear-gradient(90deg,#9460bb,#7852ac);border-radius:8px}.ar-bar-row.current i{background:linear-gradient(90deg,#427fba,#3d5a9c)}.ar-compare-item>p{font-size:12px;padding-top:12px;border-top:1px solid #c6bcda}.ar-profile-compare{display:grid;grid-template-columns:1fr 1fr;gap:14px}.ar-profile-compare h4{grid-column:1/-1}.ar-profile-compare article{padding:18px;border:1px solid #b8acd2;border-radius:13px;background:#e1def4}.ar-profile-compare article:nth-child(odd){background:#dce8fa}.ar-profile-compare p{font-size:12px}#dashboard-nav [data-page=season_archive],#player-nav [data-player-page=season_archive]{background:linear-gradient(120deg,#7750ad,#345f9d)!important;color:white!important}html[data-theme=dark] .ar-panel{background:linear-gradient(130deg,#302444,#20324c);color:#eeeaff;border-color:#79658e}html[data-theme=dark] .ar-panel h3,html[data-theme=dark] .ar-panel h4{color:#eee5ff}html[data-theme=dark] .ar-filters,html[data-theme=dark] .ar-meta,html[data-theme=dark] .ar-explain,html[data-theme=dark] .ar-empty,html[data-theme=dark] .ar-player-card details,html[data-theme=dark] .ar-source{background:#302d4a;color:#ece7ff;border-color:#72638d}html[data-theme=dark] .ar-player-card,html[data-theme=dark] .ar-compare-item{background:linear-gradient(130deg,#2c2944,#23334e);border-color:#75658f}html[data-theme=dark] .ar-metric,html[data-theme=dark] .ar-profile-compare article{background:#37314f;color:#eeeaff}html[data-theme=dark] .ar-metric:nth-child(even),html[data-theme=dark] .ar-profile-compare article:nth-child(odd){background:#283e5d}html[data-theme=dark] .ar-metric strong{color:#eee7ff}html[data-theme=dark] .ar-bar-track{background:#48506e}@media(max-width:600px){.ar-panel{padding:15px}.ar-filters{grid-template-columns:1fr;padding:13px}.ar-tabs button{width:100%}.ar-metrics{grid-template-columns:repeat(2,minmax(0,1fr))}.ar-metric{padding:12px}.ar-metric strong{font-size:23px}.ar-player-card,.ar-compare-item{padding:14px}.ar-bar-row{grid-template-columns:80px minmax(0,1fr) 75px;gap:8px;font-size:10px}.ar-bar-row strong{font-size:16px}.ar-profile-compare{grid-template-columns:1fr}.ar-profile-compare h4{grid-column:auto}}`;document.head.appendChild(s);})();

// Club-published season awards are distinct from calculated match records.
var awardsPlayerId=null;
async function openSeasonAwards(admin,mine){var id=admin?'admin-season-awards':'player-season-awards',box=el(id),root=el(admin?'admin-view':'player-view');if(!box){box=document.createElement('section');box.id=id;box.className='card awards-panel';root.appendChild(box);}var token=String(Date.now())+Math.random();box.dataset.awardToken=token;box.hidden=admin?dashboardPage!=='season_awards':playerDashboardPage!==(mine?'my_awards':'season_awards');box.innerHTML='<h3>'+(mine?'BAŞARILARIM':'SEZONUN ENLERİ')+'</h3><p role="status">SEZON ÖDÜLLERİ YÜKLENİYOR...</p>';try{if(!admin&&!awardsPlayerId)throw Error('OYUNCU BİLGİSİ HAZIR DEĞİL.');var result=await supabase.rpc('club_read_season_awards',{p_player:admin?null:awardsPlayerId});if(result.error)throw result.error;if(box.dataset.awardToken!==token)return;var all=result.data.awards||[],seasons=result.data.seasons||[],rows=mine?all.filter(a=>a.mine):all,latest=all.map(a=>a.season).sort().reverse()[0],chosen=mine?'':all.some(a=>a.season===selectedSeason)?selectedSeason:latest||selectedSeason;box.innerHTML='<header class="awards-header"><span class="awards-symbol" aria-hidden="true">★</span><div><p>MECİDİYE KARAHİSAR SPOR KULÜBÜ</p><h3>'+(mine?'BAŞARILARIM':'SEZONUN ENLERİ')+'</h3></div></header><p class="awards-disclosure">YÖNETİMİN SEZON DEĞERLENDİRMESİ · BU ÖDÜLLER YÖNETİMİN PAYLAŞTIĞI SEZON LİSTESİDİR. TEK MAÇ REKORU DEĞİLDİR; MAÇ KAYITLARINDAN OTOMATİK HESAPLANAN REKORLARLA KARIŞTIRILMAZ.</p><div class="awards-filters"><label>ÖDÜL SEZONU<select class="awards-season">'+(mine?'<option value="">TÜM SEZONLAR</option>':'')+seasons.map(s=>'<option value="'+safe(s)+'">'+safe(s)+'</option>').join('')+'</select></label><label>ÖDÜL KATEGORİSİ<select class="awards-category"><option value="">TÜM KATEGORİLER</option></select></label><label>ÖDÜLDE ARA<input class="awards-search" type="search" placeholder="'+(mine?'ÖDÜL ADI':'OYUNCU VEYA ÖDÜL ADI')+'"></label></div><p class="awards-count" role="status"></p><div class="awards-grid"></div><div class="awards-actions"><button type="button" class="awards-refresh">ÖDÜLLERİ YENİLE</button>'+(!admin?'<button type="button" class="awards-switch">'+(mine?'TÜM SEZON ÖDÜLLERİNİ GÖR':'BAŞARILARIMI GÖR')+'</button>':'')+'</div>';var season=box.querySelector('.awards-season'),category=box.querySelector('.awards-category'),search=box.querySelector('.awards-search');season.value=chosen;if(!mine&&!season.value&&seasons.length)season.value=seasons[0];function categories(){var old=category.value,groups=[...new Set(rows.filter(a=>!season.value||a.season===season.value).map(a=>a.group))].sort((a,b)=>a.localeCompare(b,'tr'));category.innerHTML='<option value="">TÜM KATEGORİLER</option>'+groups.map(g=>'<option value="'+safe(g)+'">'+safe(g)+'</option>').join('');if(groups.includes(old))category.value=old;}
function draw(){var term=search.value.trim().toLocaleLowerCase('tr-TR'),selected=rows.filter(a=>(!season.value||a.season===season.value)&&(!category.value||a.group===category.value)&&(!term||(a.winner_name+' '+a.category).toLocaleLowerCase('tr-TR').includes(term)));box.querySelector('.awards-count').textContent=(season.value||'TÜM SEZONLAR')+' · '+selected.length+' '+(mine?'KİŞİSEL BAŞARI':'SEZON ÖDÜLÜ');box.querySelector('.awards-grid').innerHTML=selected.map(a=>'<article class="award-card '+(a.mine?'award-mine':'')+'"><div class="award-top"><span class="award-group">'+safe(a.group)+'</span>'+(a.mine?'<span class="award-own-label">BENİM ÖDÜLÜM</span>':'')+'</div><h4>'+safe(a.category)+'</h4><p class="award-winner">'+safe(a.winner_name)+'</p>'+(a.value!=null?'<p class="award-value">'+(a.unit==='%'?'%':'')+safe(Number(a.value).toLocaleString('tr-TR',{maximumFractionDigits:2}))+(a.unit&&a.unit!=='%'?'<span>'+safe(a.unit)+'</span>':'')+'</p>':'<span class="award-honor">SEZON BAŞARISI</span>')+'<p class="award-season-label">'+safe(a.season)+'</p>'+(a.category_key==='overall'?'<p class="award-analysis-note">YÖNETİM ANALİZİ SONUCU · GENEL BAŞARI · %70 PERFORMANS + %30 KATILIM BAŞARI YÜZDESİNDEN AYRIDIR.</p>':'')+'<details><summary>KAYNAK / DEĞERLENDİRME</summary><p>'+safe(a.source)+'</p></details></article>').join('')||'<p class="awards-empty">'+(mine?'BU SEZON VE FİLTRE İÇİN ADINA YAYIMLANMIŞ ÖDÜL YOK.':'BU SEZON VE FİLTRE İÇİN YAYIMLANMIŞ ÖDÜL YOK.')+'</p>';}
season.onchange=()=>{categories();draw();};category.onchange=draw;search.oninput=draw;box.querySelector('.awards-refresh').onclick=()=>openSeasonAwards(admin,mine);var switchButton=box.querySelector('.awards-switch');if(switchButton)switchButton.onclick=()=>setPlayerPage(mine?'season_awards':'my_awards');categories();draw();}catch(e){box.innerHTML='<h3>SEZON ÖDÜLLERİ</h3><p role="alert">ÖDÜLLER AÇILAMADI: '+safe(e.message)+'</p>';}}
var awardsAdminBase=loadAdmin;loadAdmin=async function(){await awardsAdminBase();var nav=el('dashboard-nav');if(!nav.querySelector('[data-page=season_awards]')){var b=document.createElement('button');b.type='button';b.dataset.page='season_awards';b.textContent='SEZONUN ENLERİ';b.onclick=()=>setDashboardPage('season_awards');nav.appendChild(b);}};
var awardsAdminPage=setDashboardPage;setDashboardPage=function(page){awardsAdminPage(page);if(el('admin-season-awards'))el('admin-season-awards').hidden=page!=='season_awards';if(page==='season_awards'){document.querySelector('.admin-heading h2').textContent='SEZONUN ENLERİ';openSeasonAwards(true,false);}};
var awardsPlayerBase=loadPlayer;loadPlayer=async function(id){awardsPlayerId=id;await awardsPlayerBase(id);var nav=el('player-nav');[['my_awards','BAŞARILARIM'],['season_awards','SEZONUN ENLERİ']].forEach(([key,title])=>{if(nav.querySelector('[data-player-page='+key+']'))return;var b=document.createElement('button');b.type='button';b.dataset.playerPage=key;b.textContent=title;b.onclick=()=>setPlayerPage(key);nav.appendChild(b);});};
var awardsPlayerPage=setPlayerPage;setPlayerPage=function(page){awardsPlayerPage(page);if(el('player-season-awards'))el('player-season-awards').hidden=!['season_awards','my_awards'].includes(page);if(['season_awards','my_awards'].includes(page))openSeasonAwards(false,page==='my_awards');};

(()=>{var s=document.createElement('style');s.id='season-awards-20261019';s.textContent=`.awards-panel{background:linear-gradient(130deg,#ece3ff,#e1eeff);border:1px solid #ac9ace;border-top:6px solid #7952ad;border-radius:22px;color:#2b3e66}.awards-header{display:flex;gap:18px;align-items:center;padding:20px;border-radius:17px;background:linear-gradient(125deg,#593b91,#27588b);color:#fff}.awards-header p{margin:0 0 8px;color:#e9e1ff!important;font-size:11px;font-weight:800;line-height:1.5}.awards-header h3{color:#fff!important;margin:0!important;font-size:25px;word-break:normal;overflow-wrap:normal}.awards-symbol{font-size:40px;color:#c3dbff}.awards-disclosure{padding:17px;border:1px solid #b3a0d1;border-left:5px solid #8761b8;border-radius:14px;background:#e7ddf5;line-height:1.65;font-size:12px}.awards-filters{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:15px;margin:20px 0}.awards-filters label{font-size:12px;font-weight:800}.awards-filters input,.awards-filters select{display:block;width:100%;box-sizing:border-box;min-height:46px;margin-top:8px;border-radius:12px;border:1px solid #ae9bc7;padding:12px;background:#f6f0ff;color:#2d416c;font:inherit}.awards-count{padding:14px;border-radius:12px;background:#d8e6fb;color:#304976;font-weight:800}.awards-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));gap:16px;margin:20px 0}.award-card{min-width:0;box-sizing:border-box;border:1px solid #afa1cf;border-top:5px solid #8a5bb3;border-radius:19px;padding:21px;background:linear-gradient(140deg,#f3eaff,#e9f2ff);box-shadow:0 6px 17px #30295418}.award-card:nth-child(even){border-top-color:#527eb8}.award-card.award-mine{border-color:#9571bc;box-shadow:0 0 0 2px #ac8fd933}.award-top{display:flex;gap:9px;align-items:center;justify-content:space-between;flex-wrap:wrap}.award-group,.award-own-label{display:inline-block;padding:7px 10px;background:#dcd0ee;color:#4c3574;border-radius:18px;font-size:10px;font-weight:900}.award-own-label{background:#d7e7ff;color:#284b7e}.award-card h4{font-size:17px;line-height:1.55;color:#403676;margin:18px 0 13px;word-break:normal;overflow-wrap:normal;hyphens:none}.award-winner{font-size:20px;font-weight:900;color:#263f6e;line-height:1.5;word-break:normal;overflow-wrap:normal;margin:12px 0}.award-value{font-size:37px;font-weight:900;color:#634596;margin:14px 0}.award-value span{font-size:12px;margin-left:10px}.award-honor{display:inline-block;padding:10px 14px;border-radius:12px;background:linear-gradient(120deg,#68509f,#3e669a);color:#fff;font-size:12px;font-weight:800;margin:10px 0}.award-season-label{color:#4e5681;font-size:12px;font-weight:800}.award-card details{padding:12px 0 0;margin-top:14px;border-top:1px solid #c4b6db}.award-card summary{font-size:11px;font-weight:800;cursor:pointer;line-height:1.5}.award-card details p,.award-analysis-note{font-size:11px;line-height:1.7}.award-analysis-note{padding:12px;border-radius:10px;background:#dfd7f1;color:#493c70}.awards-actions{display:flex;gap:12px;flex-wrap:wrap}.awards-actions button{min-height:46px;padding:13px 18px;border-radius:12px;border:0;background:linear-gradient(125deg,#7651ae,#355d9b);color:white;font:inherit;font-size:13px;font-weight:800;cursor:pointer}.awards-actions button:focus-visible{outline:3px solid #bd91dd;outline-offset:3px}.awards-empty{padding:20px;background:#e0d8f1;border-radius:14px;font-weight:800;line-height:1.7}#dashboard-nav [data-page=season_awards],#player-nav [data-player-page=season_awards]{background:linear-gradient(125deg,#7150ab,#315f98)!important;color:#fff!important}#player-nav [data-player-page=my_awards]{background:linear-gradient(125deg,#9b487c,#67469b)!important;color:#fff!important}html[data-theme=dark] .awards-panel{background:linear-gradient(130deg,#302542,#20334f);color:#f0eaff;border-color:#826aa0}html[data-theme=dark] .awards-disclosure,html[data-theme=dark] .awards-empty,html[data-theme=dark] .award-analysis-note{background:#37304c;color:#eee6ff;border-color:#80709a}html[data-theme=dark] .awards-count{background:#2b4264;color:#e9efff}html[data-theme=dark] .award-card{background:linear-gradient(140deg,#342947,#223951);border-color:#7d699c}html[data-theme=dark] .award-card h4,html[data-theme=dark] .award-winner,html[data-theme=dark] .award-value{color:#eee5ff}html[data-theme=dark] .award-season-label{color:#c8d8f2}html[data-theme=dark] .award-card details{border-color:#70618a}html[data-theme=dark] .award-group{background:#5a417a;color:#f2e5ff}html[data-theme=dark] .award-own-label{background:#35577f;color:#e4efff}@media(max-width:600px){.awards-panel{padding:15px}.awards-header{padding:16px;gap:12px}.awards-header h3{font-size:21px}.awards-symbol{font-size:32px}.awards-filters{grid-template-columns:1fr}.awards-grid{grid-template-columns:1fr}.award-card{padding:18px}.award-card h4{font-size:16px}.award-winner{font-size:19px}.awards-actions button{width:100%;word-break:normal;overflow-wrap:normal}}`;document.head.appendChild(s);})();

// Recoverable club archives and private manager correspondence.
function cmPanel(id,admin){var b=el(id);if(!b){b=document.createElement('section');b.id=id;b.className='card awards-panel cm-panel';el(admin?'admin-view':'player-view').appendChild(b);}return b;}
async function cmOpen(kind,admin){var awards=kind==='awards',id=awards?'admin-season-awards':admin?'admin-team-history':'player-team-history',box=cmPanel(id,admin),token=String(Math.random());box.dataset.cmToken=token;box.hidden=false;box.innerHTML='<h3>'+(awards?'SEZON ÖDÜLLERİNİ YÖNET':'GEÇMİŞ SEZON TAKIM İSTATİSTİKLERİ')+'</h3><p role="status">YÜKLENİYOR...</p>';try{var r=await supabase.rpc(admin?'club_management_data':'club_read_team_history',admin?{p_kind:kind}:{});if(r.error)throw r.error;if(box.dataset.cmToken!==token)return;var rows=admin?r.data.rows:r.data,players=admin?r.data.players:[];box.innerHTML='<h3>'+(awards?'SEZON ÖDÜLLERİNİ YÖNET':'GEÇMİŞ SEZON TAKIM İSTATİSTİKLERİ')+'</h3><p>'+(admin?'EKLEYEBİLİR, DÜZENLEYEBİLİR VE SİLEBİLİRSİN. SİLİNENLER GERİ ALINABİLİR. OYUNCULAR YALNIZ YAYINDAKİ KAYITLARI GÖRÜR.':'KULÜBÜN GEÇMİŞ SEZON SONUÇLARI · GALİBİYET ORANI = GALİBİYET / MAÇ SAYISI. BİLİNMEYEN GOL SAYILARI — GÖSTERİLİR.')+'</p><div class="awards-actions">'+(admin?'<button type="button" class="cm-add">'+(awards?'YENİ ÖDÜL EKLE':'SEZON EKLE')+'</button>':'')+'<button type="button" class="cm-refresh">YENİLE</button></div><div class="cm-form-area"></div><div class="awards-filters"><label>SEZON<select class="cm-season"><option value="">TÜM SEZONLAR</option>'+[...new Set(rows.map(a=>a.season))].sort().reverse().map(s=>'<option>'+safe(s)+'</option>').join('')+'</select></label><label>ARA<input type="search" class="cm-search" placeholder="SEZON'+(awards?', OYUNCU VEYA ÖDÜL':'')+'"></label>'+(admin?'<label>KAYIT DURUMU<select class="cm-state"><option value="active">AKTİF KAYITLAR</option><option value="published">YAYINDA</option><option value="draft">TASLAK</option><option value="deleted">SİLİNENLER</option></select></label>':'')+'<label>SIRALAMA<select class="cm-sort"><option value="new">YENİ SEZON ÖNCE</option><option value="old">ESKİ SEZON ÖNCE</option>'+(awards?'':'<option value="rate">GALİBİYET ORANI</option>')+'</select></label></div><p class="cm-count" role="status"></p><div class="awards-grid cm-list"></div>';
function render(){var season=box.querySelector('.cm-season').value,term=box.querySelector('.cm-search').value.trim().toLocaleLowerCase('tr-TR'),state=admin?box.querySelector('.cm-state').value:'active',sort=box.querySelector('.cm-sort').value,list=rows.filter(a=>(!season||a.season===season)&&(!term||(a.season+' '+(a.winner_name||'')+' '+(a.category||'')).toLocaleLowerCase('tr-TR').includes(term))&&(!admin||state==='deleted'?(!admin||!!a.deleted_at):!a.deleted_at&&(state==='active'||state==='published'&&a.published||state==='draft'&&!a.published)));list.sort((a,b)=>sort==='rate'?(b.matches?b.wins/b.matches:0)-(a.matches?a.wins/a.matches:0):sort==='old'?a.season.localeCompare(b.season):b.season.localeCompare(a.season));box.querySelector('.cm-count').textContent=list.length+' KAYIT';box.querySelector('.cm-list').innerHTML=list.map(a=>'<article class="award-card" data-cm-id="'+safe(a.id||a.season)+'"><h4>'+safe(a.season)+(awards?' · '+safe(a.category):' SEZONU')+'</h4>'+(awards?'<p class="award-winner">'+safe(a.winner_name)+'</p><p>'+safe(a.award_group)+' · '+(a.metric_value==null?'SEZON BAŞARISI':safe(a.metric_value)+' '+safe(a.unit))+'</p>':'<div class="cm-totals">'+[['MAÇ',a.matches],['GALİBİYET',a.wins],['BERABERLİK',a.draws],['MAĞLUBİYET',a.losses],['ATILAN GOL',a.goals??'—'],['YENİLEN GOL',a.conceded??'—'],['GALİBİYET ORANI',a.matches?'%'+(100*a.wins/a.matches).toLocaleString('tr-TR',{maximumFractionDigits:1}):'—']].map(([k,v])=>'<div><span>'+k+'</span><strong>'+safe(v)+'</strong></div>').join('')+'</div>')+(admin?'<p class="cm-status">'+(a.deleted_at?'SİLİNMİŞ':a.published?'YAYINDA':'TASLAK')+'</p><div class="awards-actions">'+(a.deleted_at?'<button type="button" data-cm-action="restore">GERİ AL</button>':'<button type="button" data-cm-action="edit">DÜZENLE</button><button type="button" class="cm-danger" data-cm-action="delete">SİL</button>')+'</div>':'')+'<details><summary>KAYNAK</summary><p>'+safe(a.source_note||'YÖNETİM KAYDI')+'</p></details></article>').join('')||'<p>BU FİLTREDE KAYIT YOK.</p>';box.querySelectorAll('[data-cm-action]').forEach(b=>b.onclick=async()=>{var row=rows.find(a=>a.id===b.closest('article').dataset.cmId);if(b.dataset.cmAction==='edit')return edit(row);var restore=b.dataset.cmAction==='restore';if(!confirm(restore?'KAYIT GERİ ALINSIN MI? ÖNCEKİ YAYIN DURUMUNA DÖNER.':'KAYIT SİLİNSİN Mİ? OYUNCULAR ARTIK GÖRMEYECEK. SİLİNENLERDEN GERİ ALABİLİRSİN.'))return;b.disabled=true;var r=await supabase.rpc('club_management_remove',{p_kind:kind,p_id:row.id,p_version:row.version,p_restore:restore});if(r.error){alert(r.error.message);b.disabled=false;}else cmOpen(kind,admin);});}
function edit(row){var a=row||{},area=box.querySelector('.cm-form-area');function input(label,key,type='text',extra=''){return '<label>'+label+'<input name="'+key+'" type="'+type+'" value="'+safe(a[key]??'')+'" '+extra+'></label>';}area.innerHTML='<form class="cm-edit"><h4>'+(row?'KAYDI DÜZENLE':'YENİ KAYIT')+'</h4><div class="cm-fields">'+input('SEZON','season','text','required pattern="[0-9]{4}-[0-9]{4}" placeholder="2024-2025"')+(awards?'<label>OYUNCU<select name="player_id"><option value="">ESKİ / LİSTEDE OLMAYAN OYUNCU</option>'+players.map(p=>'<option value="'+safe(p.id)+'" '+(p.id===a.player_id?'selected':'')+'>'+safe(p.name)+'</option>').join('')+'</select></label>'+input('OYUNCU ADI (LİSTEDE YOKSA)','winner_name','text','maxlength="160"')+input('ÖDÜL BAŞLIĞI','category','text','required maxlength="200"')+input('KATEGORİ','award_group','text','maxlength="50" placeholder="GENEL / ANTRENMAN"')+input('DEĞER (BİLİNMİYORSA BOŞ)','metric_value','number','min="0" step="0.01"')+input('BİRİM','unit','text','maxlength="40" placeholder="GOL / MAÇ / %"'):[['MAÇ SAYISI','matches'],['GALİBİYET','wins'],['BERABERLİK','draws'],['MAĞLUBİYET','losses'],['ATILAN GOL (BİLİNMİYORSA BOŞ)','goals'],['YENİLEN GOL (BİLİNMİYORSA BOŞ)','conceded']].map(([l,k])=>input(l,k,'number','min="0" step="1" '+(['goals','conceded'].includes(k)?'':'required'))).join(''))+'</div><label>KAYNAK / AÇIKLAMA (OYUNCULARA GÖRÜNÜR)<textarea name="source_note" maxlength="2000">'+safe(a.source_note||'')+'</textarea></label><label class="cm-check"><input type="checkbox" name="published" '+(a.published?'checked':'')+'> OYUNCULARA YAYINLA</label><p>YAYIN KAPALIYSA TASLAK OLARAK YALNIZ SEN GÖRÜRSÜN.</p><div class="awards-actions"><button type="submit">KAYDET</button><button type="button" class="cm-cancel">VAZGEÇ</button></div><p role="status" class="cm-feedback"></p></form>';var f=area.querySelector('form');f.querySelector('.cm-cancel').onclick=()=>area.replaceChildren();f.onsubmit=async e=>{e.preventDefault();var data=Object.fromEntries(new FormData(f));data.published=f.elements.published.checked;if(row){data.id=row.id;data.version=row.version;}var status=f.querySelector('.cm-feedback'),button=f.querySelector('[type=submit]');if(!awards&&Number(data.matches)!==Number(data.wins)+Number(data.losses)+Number(data.draws)){status.textContent='MAÇ SAYISI = GALİBİYET + BERABERLİK + MAĞLUBİYET OLMALI.';return;}button.disabled=true;status.textContent='KAYDEDİLİYOR...';try{var r=await supabase.rpc('club_management_save',{p_kind:kind,p_data:data});if(r.error)throw r.error;await cmOpen(kind,admin);}catch(err){status.textContent='KAYDEDİLEMEDİ: '+err.message;button.disabled=false;}};area.scrollIntoView({behavior:'smooth',block:'start'});}
box.querySelector('.cm-refresh').onclick=()=>cmOpen(kind,admin);if(admin)box.querySelector('.cm-add').onclick=()=>edit(null);box.querySelectorAll('.awards-filters input,.awards-filters select').forEach(n=>n.addEventListener(n.tagName==='INPUT'?'input':'change',render));render();}catch(e){box.innerHTML='<h3>BÖLÜM AÇILAMADI</h3><p role="alert">'+safe(e.message)+'</p>';}}
var cmAwardBase=openSeasonAwards;openSeasonAwards=async function(admin,mine){return admin?cmOpen('awards',true):cmAwardBase(false,mine);};
var cmAdminLoad=loadAdmin;loadAdmin=async function(){await cmAdminLoad();var nav=el('dashboard-nav');if(!nav.querySelector('[data-page=team_history]')){var b=document.createElement('button');b.type='button';b.dataset.page='team_history';b.textContent='GEÇMİŞ SEZON TAKIM İSTATİSTİKLERİ';b.onclick=()=>setDashboardPage('team_history');nav.appendChild(b);}cmBadgeStart(true);};
var cmPlayerLoad=loadPlayer;loadPlayer=async function(id){await cmPlayerLoad(id);var nav=el('player-nav');[['team_history','GEÇMİŞ SEZON TAKIM İSTATİSTİKLERİ'],['manager_messages','YÖNETİMDEN MESAJLAR']].forEach(([key,title])=>{if(nav.querySelector('[data-player-page='+key+']'))return;var b=document.createElement('button');b.type='button';b.dataset.playerPage=key;b.textContent=title;b.onclick=()=>setPlayerPage(key);nav.appendChild(b);});cmBadgeStart(false);};
var cmAdminPage=setDashboardPage;setDashboardPage=function(page){cmAdminPage(page);if(el('admin-team-history'))el('admin-team-history').hidden=page!=='team_history';if(page==='team_history'){document.querySelector('.admin-heading h2').textContent='GEÇMİŞ SEZON TAKIM İSTATİSTİKLERİ';cmOpen('history',true);}if(page==='messages')cmMessages(true);};
var cmPlayerPage=setPlayerPage;setPlayerPage=function(page){cmPlayerPage(page);if(el('player-team-history'))el('player-team-history').hidden=page!=='team_history';if(el('player-manager-messages'))el('player-manager-messages').hidden=page!=='manager_messages';if(page==='team_history')cmOpen('history',false);if(page==='manager_messages')cmMessages(false);};
var cmBadgeTimer=null;
function cmBadgeStart(admin){clearInterval(cmBadgeTimer);async function check(){if(window.MKSK_PLAYER_PREVIEW)return;admin=!!el('admin-view')&&!el('admin-view').classList.contains('hidden');var root=el(admin?'admin-view':'player-view');if(!root||root.classList.contains('hidden'))return;var r=admin?await supabase.rpc('club_messages',{p_action:'badge'}):await supabase.rpc('club_message_delivery',{p_action:'badge'});if(r.error)return;var count=Number(r.data.unread)||0;if(!admin&&el('player-view')?.classList.contains('hidden')===false)updatePlayerMailBadge(count);var nav=el(admin?'dashboard-nav':'player-nav'),b=nav?.querySelector(admin?'[data-page=messages]':'[data-player-page=manager_messages]');if(b){var label=(admin?'OYUNCU MESAJLARI':'MESAJLARIM')+(count?' · '+count+' YENİ':'');if(b.textContent!==label)b.textContent=label;b.classList.toggle('cm-has-unread',count>0);}var id=admin?'cm-admin-alert':'cm-player-alert',notice=el(id);if(!notice){notice=document.createElement('button');notice.id=id;notice.type='button';notice.className='cm-message-alert';notice.onclick=()=>admin?setDashboardPage('messages'):setPlayerPage('manager_messages');root.prepend(notice);}notice.hidden=!count;var noticeText=count+' OKUNMAMIŞ '+(admin?'OYUNCU MESAJI':'YÖNETİCİ MESAJI')+' VAR — MESAJLARI AÇ';if(notice.textContent!==noticeText)notice.textContent=noticeText;}check();cmBadgeTimer=setInterval(check,30000);}
async function cmMessages(admin){var box=admin?el('admin-inbox'):cmPanel('player-manager-messages',false);if(!box)return;var token=String(Math.random());box.dataset.cmMessageToken=token;if(admin&&!box.querySelector('details'))box.innerHTML='<details open><summary>OYUNCU MESAJLARI</summary><div class="cm-message-body"></div></details>';var area=admin?box.querySelector('.cm-message-body'):box;if(!area){box.innerHTML='<details open><summary>OYUNCU MESAJLARI</summary><div class="cm-message-body"></div></details>';area=box.querySelector('.cm-message-body');}area.innerHTML='<h3>'+(admin?'OYUNCU MESAJLARI / MESAJ GÖNDER':'YÖNETİMDEN MESAJLAR')+'</h3><p role="status">YÜKLENİYOR...</p>';try{var r=await supabase.rpc('club_messages',{p_action:'list',p_player:admin?null:awardsPlayerId});if(r.error)throw r.error;if(box.dataset.cmMessageToken!==token)return;var rows=r.data.rows||[],players=r.data.players||[],activeRecipients=players;if(admin&&box.dataset.hubSelectedPlayer){rows=rows.filter(m=>m.player_id===box.dataset.hubSelectedPlayer);players=players.filter(p=>p.id===box.dataset.hubSelectedPlayer);activeRecipients=players;}if(admin){var activeRows=await currentActivePlayers();if(box.dataset.cmMessageToken!==token)return;var ids=new Set(activeRows.map(p=>p.id));activeRecipients=players.filter(p=>ids.has(p.id));}if(!admin)rows=rows.filter(m=>m.direction==='out'&&m.player_id===awardsPlayerId&&!m.deleted_at);area.innerHTML='<h3>'+(admin?'OYUNCU MESAJLARI / MESAJ GÖNDER':'YÖNETİMDEN MESAJLAR')+'</h3><p>MESAJLAR ÖZELDİR. '+(admin?'GELENLERİ, KİŞİSEL VE TOPLU GÖNDERİMLERİ BU MERKEZDEN YÖNET.':'GELEN MESAJLARINI OKU VE AYNI EKRANDAN YÖNETİME YAZ.')+'</p>'+(admin?'<form class="cm-compose"><h4>OYUNCUYA MESAJ GÖNDER</h4><label>OYUNCU<select name="player" required><option value="">OYUNCU SEÇ</option>'+activeRecipients.map(p=>'<option value="'+safe(p.id)+'">'+safe(p.name)+'</option>').join('')+'</select></label><label>MESAJIN<textarea name="body" maxlength="2000" rows="4" required></textarea></label><input name="reply" type="hidden"><p class="cm-reply-label"></p><div class="awards-actions"><button type="submit">MESAJI GÖNDER</button><button type="button" class="cm-clear-reply">YENİ MESAJ / TEMİZLE</button></div><p class="cm-send-status" role="status"></p></form>':'')+'<div class="awards-filters">'+(admin?'<label>KUTU<select class="cm-mailbox"><option value="in">OYUNCULARDAN GELEN</option><option value="out">GÖNDERDİKLERİM</option></select></label><label>GEÇMİŞ MESAJLARDA OYUNCU (SİLİNENLER DAHİL)<select class="cm-mail-player"><option value="">TÜM OYUNCULAR</option>'+players.map(p=>'<option value="'+safe(p.id)+'">'+safe(p.name)+'</option>').join('')+'</select></label>':'')+'<label>DURUM<select class="cm-mail-state"><option value="all">TÜM AKTİF MESAJLAR</option><option value="unread">OKUNMAMIŞ</option><option value="read">OKUNMUŞ</option>'+(admin?'<option value="deleted">SİLİNENLER</option>':'')+'</select></label><label>MESAJDA ARA<input type="search" class="cm-mail-search"></label></div><div class="awards-actions"><button type="button" class="cm-mail-refresh">MESAJLARI YENİLE</button></div><p class="cm-mail-count" role="status"></p><div class="cm-mail-list"></div>';
function draw(){var direction=admin?area.querySelector('.cm-mailbox').value:'out',player=admin?area.querySelector('.cm-mail-player').value:'',state=area.querySelector('.cm-mail-state').value,term=area.querySelector('.cm-mail-search').value.trim().toLocaleLowerCase('tr-TR'),list=rows.filter(m=>m.direction===direction&&(!player||m.player_id===player)&&(state==='deleted'?!!m.deleted_at:!m.deleted_at&&(state==='all'||state==='unread'&&!m.read_at||state==='read'&&m.read_at))&&(!term||(m.body+' '+m.player_name).toLocaleLowerCase('tr-TR').includes(term)));area.querySelector('.cm-mail-count').textContent=list.length+' MESAJ · EN YENİ 500 KAYIT';area.querySelector('.cm-mail-list').innerHTML=list.map(m=>'<article class="award-card cm-mail-card" data-mail-id="'+safe(m.id)+'"><h4>'+safe(admin?m.player_name:'MKSK YÖNETİMİ')+'</h4><small>'+safe(new Date(m.created_at).toLocaleString('tr-TR'))+' · '+(m.deleted_at?'SİLİNMİŞ':m.read_at?'OKUNDU':'OKUNMAMIŞ')+(m.reply_to?' · YANIT':'')+'</small><p class="cm-message-text">'+safe(m.body)+'</p><div class="awards-actions">'+(!m.deleted_at&&!m.read_at&&(admin&&direction==='in'||!admin)?'<button type="button" data-mail-action="read">OKUDUM</button>':'')+(admin?m.deleted_at?'<button type="button" data-mail-action="restore">GERİ AL</button>':(direction==='in'?'<button type="button" data-mail-action="reply">YANITLA</button>':'')+'<button type="button" class="cm-danger" data-mail-action="delete">SİL</button>':'')+'</div></article>').join('')||'<p>BU FİLTREDE MESAJ YOK.</p>';area.querySelectorAll('[data-mail-action]').forEach(b=>b.onclick=async()=>{var m=rows.find(m=>m.id===b.closest('article').dataset.mailId),action=b.dataset.mailAction;if(action==='reply'){if(!activeRecipients.some(p=>p.id===m.player_id)){alert('Bu oyuncu silinmiş. Geçmiş mesajı görebilirsin; yeni mesaj gönderilemez.');return;}var f=area.querySelector('.cm-compose');f.elements.player.value=m.player_id;f.elements.reply.value=m.id;f.querySelector('.cm-reply-label').textContent='YANIT: '+m.player_name+' · '+m.body.slice(0,100);f.scrollIntoView({behavior:'smooth'});f.elements.body.focus({preventScroll:true});return;}if(window.MKSK_PLAYER_PREVIEW&&!admin){alert('ÖNİZLEMEDE OKUNDU BİLGİSİ DEĞİŞTİRİLMEZ.');return;}if(action!=='read'&&!confirm(action==='delete'?'MESAJ SİLİNSİN Mİ? SİLİNENLERDEN GERİ ALABİLİRSİN.':'MESAJ GERİ ALINSIN MI?'))return;b.disabled=true;var result=!admin&&action==='read'?await supabase.rpc('club_message_delivery',{p_action:'ack',p_message:m.id}):await supabase.rpc('club_messages',{p_action:action==='read'?'read':action+'_'+direction,p_message:m.id});if(result.error){alert(result.error.message);b.disabled=false;return;}if(action==='read')m.read_at=new Date().toISOString();else m.deleted_at=action==='delete'?new Date().toISOString():null;draw();cmBadgeStart(admin);});}
if(admin){if(box.dataset.hubSelectedPlayer){area.querySelector('.cm-compose select[name=player]').value=box.dataset.hubSelectedPlayer;area.querySelector('.cm-mail-player').value=box.dataset.hubSelectedPlayer;}var f=area.querySelector('.cm-compose');f.querySelector('.cm-clear-reply').onclick=()=>{f.reset();f.elements.reply.value='';f.querySelector('.cm-reply-label').textContent='';};f.onsubmit=async e=>{e.preventDefault();var button=f.querySelector('[type=submit]'),status=f.querySelector('.cm-send-status');button.disabled=true;status.textContent='GÖNDERİLİYOR...';try{var target=await supabase.from('players').select('id').eq('id',f.elements.player.value).is('archived_at',null).maybeSingle();if(target.error)throw target.error;if(!target.data){status.textContent='Bu oyuncu silinmiş. Listeyi yenileyip aktif oyuncu seç.';button.disabled=false;return;}}catch(e){status.textContent='Oyuncu kontrol edilemedi. Tekrar dene.';button.disabled=false;return;}var result=await supabase.rpc('club_messages',{p_action:'send',p_player:f.elements.player.value,p_message:f.elements.reply.value||null,p_body:f.elements.body.value});if(result.error){status.textContent='GÖNDERİLEMEDİ: '+result.error.message;button.disabled=false;}else{f.reset();f.elements.reply.value='';f.querySelector('.cm-reply-label').textContent='';status.textContent='MESAJ OYUNCUYA GÖNDERİLDİ. GÖNDERDİKLERİM KUTUSUNDAN GÖREBİLİRSİN.';button.disabled=false;var fresh=await supabase.rpc('club_messages',{p_action:'list'});if(!fresh.error){rows=fresh.data.rows||[];draw();}}};}
area.querySelectorAll('.awards-filters input,.awards-filters select').forEach(n=>n.addEventListener(n.tagName==='INPUT'?'input':'change',draw));area.querySelector('.cm-mail-refresh').onclick=()=>cmMessages(admin);draw();}catch(err){area.innerHTML='<p role="alert">MESAJLAR AÇILAMADI: '+safe(err.message)+'</p>';}}
adminInbox=async function(){var box=el('admin-inbox');if(!box){box=document.createElement('section');box.id='admin-inbox';box.className='card awards-panel';el('add-player-form').after(box);}box.innerHTML='<details><summary>OYUNCU MESAJLARI</summary><div class="cm-message-body"></div></details>';box.querySelector('details').ontoggle=()=>{if(box.querySelector('details').open)cmMessages(true);};};
(()=>{var s=document.createElement('style');s.textContent='.cm-fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:16px}.cm-edit,.cm-compose{padding:20px;margin:20px 0;background:#e0d8f1;border:2px solid #8f6bbb;border-radius:18px}.cm-panel label,.cm-compose label{display:block;font-weight:700;font-size:13px;margin:10px 0}.cm-panel input:not([type=checkbox]),.cm-panel select,.cm-panel textarea,.cm-compose select,.cm-compose textarea{width:100%;box-sizing:border-box;min-width:0;margin-top:7px;padding:12px;font:inherit;border-radius:10px;border:1px solid #9e8bb8;background:#f7f2ff;color:#263d67}.cm-panel textarea,.cm-compose textarea{min-height:110px}.cm-check{display:flex!important;gap:12px;align-items:center}.cm-totals{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.cm-totals div{background:#dce7f9;padding:14px;border-radius:12px}.cm-totals span{display:block;font-size:11px;line-height:1.6}.cm-totals strong{display:block;font-size:24px;margin-top:8px}.cm-status{font-weight:800}.cm-panel .cm-danger,#admin-inbox .cm-danger{background:linear-gradient(120deg,#9e4568,#7d365a)!important;color:white!important}.cm-message-alert{display:block;width:100%;box-sizing:border-box;padding:15px;margin:14px 0;border:2px solid #ce7ba8;border-radius:14px;background:linear-gradient(110deg,#93446f,#59429c);color:white;font-weight:800;cursor:pointer}.cm-message-alert[hidden]{display:none}.cm-has-unread{box-shadow:0 0 0 3px #c681b7!important}.cm-message-text{white-space:pre-wrap;overflow-wrap:anywhere;font-size:16px;line-height:1.7}.cm-mail-card{margin:16px 0}.cm-panel button,.cm-compose button{word-break:normal!important;overflow-wrap:normal!important;line-height:1.5!important;min-height:46px}.cm-panel .cm-feedback,.cm-send-status{white-space:pre-wrap;font-weight:800}html[data-theme=dark] .cm-edit,html[data-theme=dark] .cm-compose{background:#302a47;color:#f3edff}html[data-theme=dark] .cm-totals div{background:#2b4261;color:#f1eaff}html[data-theme=dark] .cm-message-text,html[data-theme=dark] .cm-compose label{color:#f1eaff!important}#dashboard-nav [data-page=team_history],#player-nav [data-player-page=team_history],#player-nav [data-player-page=manager_messages]{background:linear-gradient(120deg,#7950a7,#355c98)!important;color:white!important}@media(max-width:600px){.cm-fields{grid-template-columns:1fr}.cm-edit,.cm-compose{padding:14px}.cm-totals strong{font-size:22px}.cm-panel .awards-actions button{width:100%}}';document.head.appendChild(s);})();

function cmPlaceVisibleLinks(admin){var nav=el(admin?'dashboard-nav':'player-nav');if(!nav)return;if(admin){var after=nav.querySelector('[data-page=messages]')?.nextSibling;['team_history','season_awards'].forEach(key=>{var b=nav.querySelector('[data-page='+key+']');if(b)nav.insertBefore(b,after);});var settings=nav.querySelector('[data-page=settings]');if(settings)nav.appendChild(settings);}else{var after=nav.querySelector('[data-player-page=stats]')?.nextSibling;['my_awards','manager_messages','team_history'].forEach(key=>{var b=nav.querySelector('[data-player-page='+key+']');if(b)nav.insertBefore(b,after);});}}
var cmVisibleAdmin=loadAdmin;loadAdmin=async function(){await cmVisibleAdmin();cmPlaceVisibleLinks(true);};var cmVisiblePlayer=loadPlayer;loadPlayer=async function(id){await cmVisiblePlayer(id);cmPlaceVisibleLinks(false);};

(()=>{var s=document.createElement('style');s.id='simple-login-20261019';s.textContent='.simple-login-note{padding:16px;border-radius:14px;background:#ebe4fa;color:#273c63;font-size:15px!important;line-height:1.7!important;text-transform:none!important;border-left:4px solid #8b62bb}.simple-login-privacy{font-size:12px!important;line-height:1.6!important;color:#52627b;text-transform:none!important}.login-password-toggle{min-height:44px;margin-top:10px;padding:10px 14px!important;font-size:12px!important;background:#e1e9fa!important;color:#26426b!important;border:1px solid #9daed1!important}.login-mode-tabs button{font-size:14px!important;line-height:1.5!important;white-space:normal!important;word-break:normal!important;overflow-wrap:normal!important;min-height:54px}#login-error{font-size:15px;line-height:1.7;white-space:pre-wrap;text-transform:none!important}#login-error.login-success{padding:18px;border:2px solid #6d83be;border-radius:14px;background:#dfebff;color:#173b70;font-weight:800}html[data-theme=dark] .simple-login-note{background:#28304b;color:#f0ebff;border-color:#b297df}html[data-theme=dark] .simple-login-privacy{color:#c4d2ec}html[data-theme=dark] .login-password-toggle{background:#33476b!important;color:#f4f6ff!important;border-color:#9aafd1!important}html[data-theme=dark] #login-error.login-success{background:#263e64;color:#f2f5ff;border-color:#a3bdec}';document.head.appendChild(s);})();

/* Stable, read-only navigation in player statistics and editing. */
function playerBrowseBar(id,open){var forms=stepForms(),index=forms.findIndex(f=>f.dataset.id===id),bar=document.createElement('nav');bar.className='player-browse-bar';bar.setAttribute('aria-label','Oyuncular arasında geçiş');var label=document.createElement('p');label.textContent=index<0?'Oyuncu mevcut filtrenin dışında':(index+1)+' / '+forms.length+' · '+forms[index].querySelector('[name=full_name]').value;bar.appendChild(label);[-1,1].forEach(direction=>{var target=index>=0?forms[index+direction]:null,button=document.createElement('button');button.type='button';button.textContent=direction<0?'← ÖNCEKİ OYUNCU':'SIRADAKİ OYUNCU →';button.disabled=!target;button.onclick=()=>{if(target)open(target.dataset.id);};bar.appendChild(button);});return bar;}
var navigationStats=showPlayerStatistics;showPlayerStatistics=function(id){navigationStats(id);var dialog=document.querySelector('.player-stat-dialog:last-of-type');if(!dialog)return;function open(nextId){dialog.close();showPlayerStatistics(nextId);}var top=playerBrowseBar(id,open),bottom=playerBrowseBar(id,open);dialog.prepend(top);dialog.appendChild(bottom);};
function installPlayerBrowse(){document.querySelectorAll('.player-edit').forEach(f=>{f.querySelectorAll('.player-browse-bar').forEach(n=>n.remove());function open(id){if(stepNavBusy)return;if(stepSnapshot(f)!==f.dataset.stepSaved&&!confirm('Kaydedilmemiş değişikliklerin var. Kaydetmeden diğer oyuncuya geçilsin mi? Taslağın bu sayfada kalır.'))return;stepOpen(id);}f.prepend(playerBrowseBar(f.dataset.id,open));var body=f.querySelector('.data-entry-body')||f;body.appendChild(playerBrowseBar(f.dataset.id,open));});}
var browseEditor=openPlayerEditor;openPlayerEditor=function(id){browseEditor(id);installPlayerBrowse();};var browseAdmin=loadAdmin;loadAdmin=async function(){await browseAdmin();installPlayerBrowse();};
(()=>{var style=document.createElement('style');style.id='player-navigation-and-goals-20261020';style.textContent='.player-browse-bar{padding:14px;margin:14px 0;border:1px solid #a995cc;border-radius:14px;background:#eee8fa;display:flex;flex-wrap:wrap;gap:10px}.player-browse-bar p{width:100%;margin:0;color:#273c63;font-size:14px;line-height:1.6;overflow-wrap:break-word}.player-browse-bar button{flex:1 1 160px;min-height:46px;padding:12px;font-size:13px;line-height:1.5;word-break:normal;white-space:normal;color:#fff;background:linear-gradient(120deg,#7251a7,#315c98);border:0;border-radius:10px}.player-browse-bar button:disabled{opacity:.45;cursor:not-allowed}.development-text{white-space:pre-wrap;overflow-wrap:break-word;line-height:1.7;padding:16px;border:1px solid #b2a4ce;border-radius:12px;background:#eee8fa;color:#273c63}html[data-theme=dark] .player-browse-bar{background:#26334d;border-color:#8e7aae}html[data-theme=dark] .player-browse-bar p{color:#f0eaff!important}html[data-theme=dark] .development-text{background:#2c2845!important;color:#f3edff!important;border-color:#9b89b9!important}html[data-theme=dark] textarea[name=development_goal]{background:#14243b!important;color:#f3edff!important;-webkit-text-fill-color:#f3edff!important;border-color:#899dc2!important}';document.head.appendChild(style);})();

var helpRecoveryActive,helpRecoveryVerified,helpResetUntil=0;
function recoveryError(e){if(e.status===429||/rate_limit|rate limit/i.test((e.code||'')+' '+(e.message||'')))return 'İstek sınırına ulaşıldı. Peş peşe deneme yapma; bir süre sonra tekrar dene. E-posta gelmezse yöneticine bildir.';if(e.code==='same_password')return 'Öncekinden farklı bir şifre belirle.';if(e.code==='weak_password')return 'En az 8 karakterli, daha güçlü bir şifre belirle.';return 'İşlem tamamlanamadı. Bağlantı süresi dolmuş olabilir. Yeni bağlantı iste; sürerse yöneticine bildir. Şifreni paylaşma.';}
function openLoginHelp(){var d=el('login-help-dialog');if(el('email').value)d.querySelector('input').value=el('email').value.trim();if(!d.open)d.showModal();}
function showRecoveryView(){show('reset-view');var root=el('reset-view');root.querySelector('form').hidden=!helpRecoveryVerified;root.querySelector('.recovery-status').textContent=helpRecoveryVerified?'Bağlantı doğrulandı. Yeni uygulama şifreni kendin belirle.':'Bağlantı doğrulanamadı veya süresi dolmuş. Giriş yardımından yeni bağlantı iste.';}
function initLoginHelp(){var hash=new URLSearchParams(location.hash.slice(1));helpRecoveryActive=hash.get('type')==='recovery'||hash.has('error_code');helpRecoveryVerified=false;var b=document.createElement('button');b.type='button';b.className='help-launch';b.textContent='ŞİFREMİ UNUTTUM / GİRİŞ YARDIMI';b.onclick=openLoginHelp;el('login-form').appendChild(b);var d=document.createElement('dialog');d.id='login-help-dialog';d.className='help-card';d.setAttribute('aria-labelledby','login-help-title');d.innerHTML='<h2 id="login-help-title">GİRİŞ YARDIM MERKEZİ</h2><p>Uygulama şifren, e-posta hesabının şifresiyle aynı olmak zorunda değil. Şifreni kimseyle paylaşma.</p><details><summary>İLK KEZ GİRECEĞİM</summary><p>Yöneticinin sana özel davetini aç. 1 · HESAP OLUŞTUR ile bir kez kayıt ol; sonra 2 · GİRİŞ YAP ile gir.</p></details><details><summary>HESAP BAĞLI / DAVET HATASI</summary><p>İlk kayıtta kullandığın e-postayla GİRİŞ YAP. Başka e-postayla yeni hesap açma. Hata sürerse yöneticine e-postanı ve hata mesajını bildir; şifren görünmesin.</p></details><form><h3>ŞİFREMİ UNUTTUM</h3><label>KAYITLI E-POSTAN<input type="email" name="email" autocomplete="email" required placeholder="Hesabını açtığın e-posta"></label><p>Şifre yenileme bağlantısı e-postayla gelir. Normal girişte e-posta veya SMS kodu gerekmez.</p><button type="submit">ŞİFRE YENİLEME BAĞLANTISI İSTE</button><p class="help-status" role="status" aria-live="polite"></p></form><details><summary>E-POSTA GELMEDİ / BAĞLANTI AÇILMADI</summary><p>Gelen kutunu ve spam klasörünü kontrol et. En son gelen bağlantıyı Chrome veya Safari’de aç. Hizmet sınırı varsa tekrar tekrar deneme; yöneticine bildir.</p></details><button type="button" class="help-close">KAPAT</button>';document.body.appendChild(d);d.querySelector('.help-close').onclick=()=>d.close();d.querySelector('form').onsubmit=async e=>{e.preventDefault();var f=e.target,b=f.querySelector('button'),status=f.querySelector('.help-status');if(!f.reportValidity())return;if(Date.now()<helpResetUntil){status.textContent='Yeni istek göndermeden önce bir dakika bekle; gelen kutunu ve spam klasörünü kontrol et.';return;}b.disabled=true;status.textContent='İstek gönderiliyor…';helpResetUntil=Date.now()+60000;try{var r=await supabase.auth.resetPasswordForEmail(f.elements.email.value.trim(),{redirectTo:location.origin+location.pathname});if(r.error)throw r.error;status.textContent='Bu adrese kayıtlı hesap varsa yenileme e-postası gönderilir. Gelen kutunu ve spam klasörünü kontrol et. En son gelen bağlantıyı kullan.';}catch(error){status.textContent=recoveryError(error);}finally{b.disabled=false;}};var root=document.createElement('section');root.id='reset-view';root.className='card help-card hidden';root.innerHTML='<h2>YENİ UYGULAMA ŞİFREN</h2><p class="recovery-status" role="status"></p><form hidden><label>YENİ ŞİFRE<input type="password" name="password" autocomplete="new-password" minlength="8" required></label><label>ŞİFREYİ TEKRARLA<input type="password" name="confirm" autocomplete="new-password" minlength="8" required></label><p>En az 8 karakterli bir şifre belirle. Şifreni kimseye gönderme.</p><button type="submit">YENİ ŞİFREMİ KAYDET</button><p class="reset-status" role="status"></p></form><button type="button" class="return-login">GİRİŞ EKRANINA DÖN</button><button type="button" class="reset-help">YENİ BAĞLANTI İSTE / YARDIM</button>';el('login-view').after(root);root.querySelector('.reset-help').onclick=openLoginHelp;root.querySelector('.return-login').onclick=async()=>{if(helpRecoveryVerified)await supabase.auth.signOut({scope:'local'});helpRecoveryActive=false;helpRecoveryVerified=false;root.querySelector('form').reset();history.replaceState(null,'',location.pathname);show('login-view');};root.querySelector('form').onsubmit=async e=>{e.preventDefault();if(!helpRecoveryVerified)return;var f=e.target,status=f.querySelector('.reset-status'),b=f.querySelector('button');if(!f.reportValidity())return;if(f.elements.password.value!==f.elements.confirm.value){status.textContent='İki şifre aynı değil. Tekrar kontrol et.';return;}b.disabled=true;status.textContent='Şifren kaydediliyor…';try{var r=await supabase.auth.updateUser({password:f.elements.password.value});if(r.error)throw r.error;f.reset();helpRecoveryActive=false;helpRecoveryVerified=false;inviteToken='';sessionStorage.removeItem('pending-player-invite');await supabase.auth.signOut();history.replaceState(null,'',location.pathname);show('login-view');el('login-form').querySelector('[data-login-mode=login]').click();loginStatus('Şifren yenilendi. Yeni uygulama şifrenle GİRİŞ YAP.');}catch(error){status.textContent=recoveryError(error);}finally{b.disabled=false;}};supabase.auth.onAuthStateChange((event,session)=>{if(event==='PASSWORD_RECOVERY'&&session){helpRecoveryActive=true;helpRecoveryVerified=true;setTimeout(showRecoveryView,0);}});}
var helpFriendlyBase=friendlyLoginError;friendlyLoginError=function(e){var m=e.message||'';if(/şifresi uyuşmuyor/.test(m))return 'E-posta veya uygulama şifresi uyuşmuyor. Adresini kontrol et. Şifreni hatırlamıyorsan ŞİFREMİ UNUTTUM / GİRİŞ YARDIMI düğmesini kullan.';if(/Bu hesap zaten bağlı|Oyuncunun hesabı zaten bağlı/.test(m))return 'Oyuncu hesabın bağlı. İlk kayıt yaptığın e-postayla GİRİŞ YAP. Doğru e-postayla da olmuyorsa yöneticine bildir; tekrar hesap oluşturma.';if(/yetki kaydı bulunamadı|davet.*eşleşmedi/i.test(m))return 'Hesabın oluşmuş ama oyuncu bağlantın tamamlanmamış. Yeniden kayıt olma; e-postanı yöneticine bildir. Şifreni gönderme.';return helpFriendlyBase(e);};
var missingRequest=0;
function missingRatingRows(players,season){return players.map(p=>({player:p,stats:(p.player_season_stats||[]).find(s=>s.season===season)||{}})).filter(r=>Number(r.stats.matches)>0&&(autoSuccessOverview?.players?.[r.player.id]?.pending_matches>0||!autoSuccessOverview?.players?.[r.player.id]?.rated_matches)).sort((a,b)=>Number(b.stats.matches)-Number(a.stats.matches)||a.player.full_name.localeCompare(b.player.full_name,'tr'));}
async function openMissingRatings(){var box=el('missing-ratings-panel');if(!box||activeRole!=='admin')return;var token=++missingRequest,season=selectedSeason;box.innerHTML='<h3>EKSİK PUANLAR</h3><p role="status">Kaydedilmiş veriler kontrol ediliyor…</p>';try{var auth=await supabase.rpc('is_admin');if(auth.error||!auth.data)throw Error('Yönetici yetkisi gerekiyor');var players=[];for(var page=0;;page++){var r=await supabase.from('players').select('id,full_name,position,player_season_stats(season,matches,manager_rating)').is('archived_at',null).order('id').range(page*500,page*500+499);if(r.error)throw r.error;players.push(...r.data);if(r.data.length<500)break;}if(token!==missingRequest||season!==selectedSeason)return;await fetchClubOverview();if(token!==missingRequest||season!==selectedSeason)return;var rows=missingRatingRows(players,season);box.innerHTML='<h3>EKSİK VERİ / PUAN KONTROLÜ</h3><p>'+safe(season)+' · Maç puanı bekleyen oyuncular. Girilmiş 0 puan geçerli sayılır.</p><p class="missing-total" role="status">'+rows.length+' OYUNCUNUN PUANI EKSİK</p><label>OYUNCU ARA<input type="search" class="missing-search" placeholder="Ad soyad veya mevki"></label><button type="button" class="missing-refresh">LİSTEYİ YENİLE</button><div class="missing-list"></div>';function draw(){var term=box.querySelector('input').value.trim().toLocaleLowerCase('tr-TR');box.querySelector('.missing-list').innerHTML=rows.filter(r=>(r.player.full_name+' '+(r.player.position||'')).toLocaleLowerCase('tr-TR').includes(term)).map(r=>'<article><h4>'+safe(r.player.full_name)+'</h4><p>'+safe(r.player.position||'MEVKİ YOK')+' · '+Number(r.stats.matches)+' MAÇ · PUAN BEKLENİYOR</p><button type="button" data-missing-player="'+safe(r.player.id)+'">MAÇ İŞLE</button></article>').join('')||'<p>'+(rows.length?'Aramana uygun oyuncu yok.':'Maç puanı bekleyen oyuncu yok.')+'</p>';box.querySelectorAll('[data-missing-player]').forEach(b=>b.onclick=()=>{matchCards.open();});}box.querySelector('input').oninput=draw;box.querySelector('.missing-refresh').onclick=openMissingRatings;draw();el('dashboard-nav').querySelector('[data-page=missing_ratings]').textContent='EKSİK PUANLAR · '+rows.length;}catch(e){if(token!==missingRequest)return;box.innerHTML='<h3>EKSİK PUANLAR</h3><p role="alert">Liste alınamadı. Bağlantını kontrol edip yeniden dene.</p><button type="button">TEKRAR DENE</button>';box.querySelector('button').onclick=openMissingRatings;}}
var missingAdminBase=loadAdmin;loadAdmin=async function(){await missingAdminBase();var nav=el('dashboard-nav');if(!nav.querySelector('[data-page=missing_ratings]')){var b=document.createElement('button');b.type='button';b.dataset.page='missing_ratings';b.textContent='EKSİK PUANLAR';b.onclick=()=>setDashboardPage('missing_ratings');nav.querySelector('[data-page=statistics]').after(b);}if(!el('missing-ratings-panel')){var box=document.createElement('section');box.id='missing-ratings-panel';box.className='card help-card';box.hidden=true;el('admin-view').appendChild(box);}if(dashboardPage==='missing_ratings')setDashboardPage('missing_ratings');};var missingPageBase=setDashboardPage;setDashboardPage=function(page){missingPageBase(page);var box=el('missing-ratings-panel');if(box)box.hidden=page!=='missing_ratings';if(page==='missing_ratings'){document.querySelector('.admin-heading h2').textContent='EKSİK PUANLAR';openMissingRatings();}};
(()=>{var s=document.createElement('style');s.id='login-help-missing-20261020';s.textContent='.help-launch,#dashboard-nav [data-page=missing_ratings]{background:linear-gradient(120deg,#7650aa,#315e99)!important;color:#fff!important}.help-launch{width:100%;margin-top:14px;padding:14px;border:1px solid #a184bf;border-radius:12px;min-height:46px;font:inherit;font-weight:800}.help-card{box-sizing:border-box;padding:22px;border:1px solid #ae9acb;border-radius:20px;background:#eee8fa;color:#273c63}.help-card[hidden]{display:none}.help-card p{line-height:1.7;word-break:normal;overflow-wrap:break-word;text-transform:none}.help-card button{min-height:46px;padding:13px;border:0;border-radius:12px;background:linear-gradient(120deg,#7450a8,#355f98);color:#fff;font:inherit;font-weight:800;word-break:normal;white-space:normal}.help-card label{display:block;margin:14px 0;font-size:14px;font-weight:800}.help-card input{width:100%;box-sizing:border-box;margin-top:8px;padding:13px;border:1px solid #9c8bb8;border-radius:10px;background:#fbf8ff;color:#243c65;font:inherit;min-width:0}.help-card details,.help-card form,.missing-list article{padding:16px;margin:15px 0;border:1px solid #b6a9ce;border-radius:14px;background:#f7f2ff}.help-card summary{cursor:pointer;font-weight:800;line-height:1.6}.help-card button:disabled{opacity:.5}#login-help-dialog{width:min(94vw,600px);max-height:88dvh;overflow:auto}#login-help-dialog::backdrop{background:#10203bbd}#reset-view{max-width:640px;margin:24px auto}html[data-theme=dark] .help-card{background:#26334c;color:#f2edff;border-color:#9580b7}html[data-theme=dark] .help-card h2,html[data-theme=dark] .help-card h3,html[data-theme=dark] .help-card h4,html[data-theme=dark] .help-card p,html[data-theme=dark] .help-card label,html[data-theme=dark] .help-card summary{color:#f2edff!important}html[data-theme=dark] .help-card details,html[data-theme=dark] .help-card form,html[data-theme=dark] .missing-list article{background:#332b49;border-color:#9682b8}html[data-theme=dark] .help-card input{background:#13243b!important;color:#f2edff!important;-webkit-text-fill-color:#f2edff!important;border-color:#8c9fbe}';document.head.appendChild(s);})();

// Owner-managed staff permissions and task approval.
var staffState=null,staffPoll=null,staffBusy=false;
var staffLabels={"manager_dismiss":"YÖNETİCİYİ GÖREVDEN AL","smart_alerts":"AKILLI UYARILAR","rule_team_edit":"TAKIM MADDELERİNİ DÜZENLE","rule_admin_view":"İDARİ KISMI GÖR","rule_admin_edit":"İDARİ MADDELERİ DÜZENLE","tactics":"TAKTİK TAHTASI","visual_center":"GÖRSEL MERKEZİ","visual_match":"GÖRSEL · MAÇ SONUCU","visual_player":"GÖRSEL · OYUNCU KARTI","visual_monthly":"GÖRSEL · AYLIK RAPOR","visual_leaders":"GÖRSEL · GOL / ASİST KRALLIĞI","visual_roster":"GÖRSEL · TAKIM LİSTESİ","visual_transfer":"GÖRSEL · YENİ TRANSFER","visual_export":"GÖRSEL · İNDİRME VE PAYLAŞMA","live_match":"CANLI MAÇ TAKİBİ","free_jerseys":"BOŞ FORMA NUMARALARI / PAYLAŞIM KARTI","roster":"TRANSFER GİRİŞİ / OYUNCU DOSYALARI","statistics":"İSTATİSTİK / PUAN DÜZELTME","analytics":"GENEL RAPOR / AYLIK ANALİZLER","training":"ANTRENMAN VERİLERİ","matches":"MAÇ İŞLE / KAYITLI MAÇLARI DÜZENLE","lineup":"KADRO OLUŞTUR / TAKTİK / YAYINLA","penalties":"DİSİPLİN KURULU / SEVK / CEZA / UYARI","reports":"OYUNCU RAPORU / GELİŞİM HEDEFİ","messages":"MESAJ MERKEZİ","notifications":"E-POSTA GÖNDERME / GÖNDERİM GEÇMİŞİ","history":"DEĞİŞİKLİK GEÇMİŞİ","archives":"SEZON ARŞİVİ / ÖDÜLLER","settings":"SEZON / TAKIM AYARLARI","backup":"YEDEK AL","leaves":"İZİN YÖNETİMİ","contacts":"YÖNETİME ULAŞ / İLETİŞİM","visits":"GİRİŞ / SON GÖRÜLME","preview":"OYUNCU EKRANI ÖNİZLEME","links":"KİŞİSEL DAVET BAĞLANTILARI"};
var staffAreaDescriptions={"manager_dismiss":"Oyuncu dosyasından yöneticiyi görevden alır ve işlem yetkilerini kapatır. Oyuncu takımda kalır. Oyuncu dosyaları erişimi de gerekir.","smart_alerts":"Eksik kayıtlar, çakışmalar, ceza ve görev uyarılarını görme.","rule_team_edit":"Takım maddesi ekleme, kaldırma, taslak kaydetme, yayımlama ve geçmiş sürüme dönme.","rule_admin_view":"Oyunculara kapalı idari maddeleri görüntüleme.","rule_admin_edit":"İdari madde ekleme, kaldırma, düzenleme, yayımlama ve geçmiş sürüme dönme.","tactics":"Kayıtlı kadroyla komut yazma, taktiği oynatma ve video paylaşma. Kadro düzenleme yetkisi vermez.","visual_center":"Görsel Merkezi menüsüne erişim. Altındaki görsel türlerini ayrıca seç.","visual_match":"Kayıtlı maçlardan sonuç, goller ve maçın adamı görseli.","visual_player":"Güncel oyuncuların sezon istatistik kartı.","visual_monthly":"Tarihli maç kayıtlarından aylık takım görseli. Genel Rapor yetkisi de gerekir.","visual_leaders":"Sıfırdan büyük gol ve asist kayıtlarından sıralama görseli.","visual_roster":"Güncel oyuncuların takım listesi görseli.","visual_transfer":"Mevcut oyunculardan yeni transfer karşılama görseli.","visual_export":"İzin verilen görselleri PNG indirme ve paylaşma.","live_match":"Canlı maç notu oluşturma, kadro seçme, gol ve asist takibi, özet kaydetme ve paylaşma. Sezon istatistiklerine işlemez.","analytics":"Takım ve oyuncu aylık raporları, katkı dağılımı, istikrar, sonuç karşılaştırması, kaleci ve birlikte oynama analizleri. Raporları paylaşma ve indirme.","roster":"Oyuncu ekleme, bilgi düzenleme ve takımdan çıkarma. Transfer sonrası kişisel davet oluşturma da dahildir.","free_jerseys":"Boş forma numaralarını görme ve paylaşılacak kartı açma.","statistics":"Sezon istatistikleri, puan düzeltme, eksik puanlar, karşılaştırma, istatistik görselleri. Genel Rapor için ayrı Aylık Analizler kutusunu aç.","training":"Antrenman katılımı, golü ve puanını düzenleme.","matches":"Yeni maç kaydı, geçmiş maça oyuncu ekleme, maç puanlarını düzeltme ve maç kartını geri alma.","lineup":"İlk kadro ve yedekler, oyuncu görevleri, taktik çalışmaları ve kadro yayını.","penalties":"Disipline sevk, ceza verme, çekilen ceza ve uyarı kayıtları.","reports":"Oyuncunun gelişim hedefi ve kişisel yönetici raporunu yazma. Aylık Genel Rapor ayrı Aylık Analizler yetkisindedir.","messages":"Oyunculardan gelen mesajlar, yanıtlama, yönetim mesajları ve resmî yazı / tebliğ hazırlayıp gönderme.","notifications":"E-posta gönderme yetkisidir. Uygulamadaki bildirim zili ayrıca açılmaz, kişinin yetkilerine göre çalışır.","history":"Kim, neyi değiştirdi ve eski / yeni değerler.","archives":"Geçmiş sezon kayıtları, takım geçmişi ve sezon ödülleri.","settings":"Sezon ve takım ayarlarına erişim. Ana yöneticiye özel işlemler bu kutuyla devredilmez.","backup":"Kulüp verilerini yedek olarak dışa aktarma.","leaves":"Oyuncu ve yönetici izin dönemlerini düzenleme.","contacts":"Yönetim iletişim kayıtlarını düzenleme.","visits":"Uygulamaya giriş ve son görülme bilgileri.","preview":"Oyuncu ekranını önizleme.","links":"Mevcut oyuncu için kişisel giriş daveti oluşturma. Transfer yetkisinde de davet oluşturulabilir."};
var staffAreaGroups=[["GÖRSEL MERKEZİ",["visual_center","visual_match","visual_player","visual_monthly","visual_leaders","visual_roster","visual_transfer","visual_export"]],["OYUNCULAR",["roster","free_jerseys","preview","links"]],["MAÇ / KADRO / PERFORMANS",["matches","live_match","lineup","tactics","statistics","analytics","training","reports"]],["YÖNETİM / İLETİŞİM",["penalties","rule_team_edit","rule_admin_view","rule_admin_edit","messages","notifications","leaves","contacts","visits","manager_dismiss"]],["SEZON / ARŞİV / SİSTEM",["archives","settings","history","backup","smart_alerts"]]];

staffLabels.puantaj='MKSK PUANTAJ';staffAreaDescriptions.puantaj='Puantaj çizelgesi, aylık raporlar ve düzeltmeler.';staffAreaGroups.push(['PUANTAJ',['puantaj']]);
function staffAreaChoices(areas){return staffAreaGroups.map(([title,keys])=>'<fieldset class="staff-area-group"><legend>'+safe(title)+'</legend>'+keys.map(k=>'<label class="staff-check"><input type="checkbox" data-area="'+k+'" '+(areas?.[k]?'checked':'')+'><span><strong>'+safe(staffLabels[k])+'</strong><small>'+safe(staffAreaDescriptions[k])+'</small></span></label>').join('')+'</fieldset>').join('');}

function staffDurationMarkup(expires){var label=expires?new Intl.DateTimeFormat('tr-TR',{timeZone:'Europe/Istanbul',dateStyle:'short',timeStyle:'short'}).format(new Date(expires)):'Süresiz';return '<label class="staff-duration">YETKİ SÜRESİ<select name="duration_days"><option value="keep" selected>Mevcut süreyi koru · '+safe(label)+'</option><option value="permanent">Süresiz</option><option value="1">1 gün</option><option value="3">3 gün</option><option value="7">7 gün</option><option value="30">30 gün</option></select></label>';}
function staffDurationValue(select){var v=select?.value;if(!v||v==='keep')return {};return {duration_days:v==='permanent'?null:Number(v)};}
function staffCan(area){return !!staffState&&(staffState.owner||staffState.enabled&&staffState.areas?.[area]);}
window.MKSK_REPORT_SHARE_ALLOWED=()=>!window.MKSK_PLAYER_PREVIEW&&(activeRole==='player'||activeRole==='admin'&&staffCan('report_share'));
syncReportShare();
window.MKSK_CAN_TACTICS=()=>staffCan('tactics');
window.MKSK_CAN_LINEUP=()=>staffCan('lineup');
function staffCanEnterPlayerData(){return ['matches','statistics','training','penalties','settings'].some(staffCan);}
function staffPageAllowed(page){if(!staffState)return false;if(staffState.owner)return true;var ownerOnly=['access','roles','deleted','accounts','invites'];if(ownerOnly.includes(page))return false;var map={bulk_statistics:'statistics',visits:'visits',links:'links',application_links:'links',player_preview:'preview',messages:'messages',matches:'matches',bulk:'matches',bulk_match:'matches',bulk_matches:'matches',match_processing:'matches',lineups:'lineup',penalties:'penalties',history:'history',backup:'backup',season_archive:'archives',season_awards:'archives',team_history:'archives',settings:'settings',leaves:'leaves',contacts:'contacts',contact:'contacts',player_info:'roster',jerseys:'roster',birthdays:'roster',corrections:'statistics',missing_ratings:'statistics'};if(['roster','statistics','staff','comparison','season_cards','global_search'].includes(page))return true;return !!map[page]&&staffCan(map[page]);}
async function staffRefresh(){var result=await supabase.rpc('club_staff',{p_action:'context'});if(result.error)throw result.error;var previous=staffState;staffState=result.data;if(!staffCan('smart_alerts')){document.querySelector('.mksk-smart-alerts[open]')?.close();window.__mkskSmartAlertCount=0;invalidateSmartAlerts();}syncReportShare();if(!previous||JSON.stringify(previous)!==JSON.stringify(staffState))staffApply();void syncControlBanner(supabase,!!staffState);if(!staffCan('visual_center'))document.querySelector('.visual-center')?.close();if(!staffCan('tactics'))document.querySelectorAll('.mksk-tactics[open]').forEach(d=>d.close());if(!staffCan('live_match'))document.querySelector('.live-match-dialog')?.close();if(previous&&JSON.stringify([previous.owner,previous.enabled,previous.areas])!==JSON.stringify([staffState.owner,staffState.enabled,staffState.areas])){easyBottom();el('simple-catalog')?._refresh?.();}return staffState;}
function staffLock(input,allowed){if(!input)return;if(input.tagName==='SELECT'){if(!allowed&&!input.dataset.staffLocked){input.dataset.staffLocked='1';input.dataset.staffPriorDisabled=String(input.disabled);input.disabled=true;var mirror=document.createElement('input');mirror.type='hidden';mirror.name=input.name;mirror.value=input.value;mirror.dataset.staffMirror=input.name;input.after(mirror);}if(allowed&&input.dataset.staffLocked){input.disabled=input.dataset.staffPriorDisabled==='true';input.parentElement.querySelector('[data-staff-mirror]')?.remove();delete input.dataset.staffLocked;}}else{if(!allowed&&!input.dataset.staffLocked){input.dataset.staffLocked='1';input.dataset.staffPriorReadonly=String(input.readOnly);input.readOnly=true;input.setAttribute('aria-readonly','true');}if(allowed&&input.dataset.staffLocked){input.readOnly=input.dataset.staffPriorReadonly==='true';input.removeAttribute('aria-readonly');delete input.dataset.staffLocked;}}}
function staffApply(){if(!staffState||window.MKSK_PLAYER_PREVIEW)return;var root=el('admin-view');if(!root||root.classList.contains('hidden'))return;var nav=el('dashboard-nav');nav?.querySelectorAll('[data-page]').forEach(b=>{b.hidden=!staffPageAllowed(b.dataset.page);});nav?.querySelectorAll('[data-club-tool]').forEach(b=>{var key=b.dataset.clubTool;b.hidden=key==='links'?!staffCan('links'):!staffCan({match:'matches',history:'history',backup:'backup'}[key]);});nav?.querySelectorAll('[data-directory]').forEach(b=>b.hidden=!staffCan(b.dataset.directory==='contacts'?'contacts':'roster'));nav?.querySelectorAll('.leave-nav').forEach(b=>b.hidden=!staffCan('leaves'));nav?.querySelectorAll('.archive-nav').forEach(b=>b.hidden=!staffCan('roster'));nav?.querySelectorAll('.player-preview-launch').forEach(b=>b.hidden=!staffCan('preview'));document.querySelectorAll('.player-edit').forEach(f=>{f.querySelectorAll('input[name],textarea[name],select[name]').forEach(input=>{if(input.type==='hidden')return;var key=input.name,area=key.startsWith('attendance_')?'training':key==='discipline_referrals'?'penalties':['development_goal','player_note'].includes(key)?'reports':Object.hasOwn(statLabels,key)?'statistics':'roster';var allowed=staffCan(area)||(area==='statistics'&&staffCan('matches'));if(key==='success_rate')return;staffLock(input,allowed);});f.querySelectorAll('.goal-presets').forEach(n=>n.hidden=!staffCan('reports'));if(!f.dataset.staffSnapshotReady){f.dataset.staffSnapshotReady='1';f.dataset.stepSaved=stepSnapshot(f);}});if(el('add-player-area'))el('add-player-area').hidden=dashboardPage!=='roster'||!staffCan('roster');if(!staffState.owner)document.querySelectorAll('.player-edit button').forEach(b=>{if(/Kişisel davet|SİSTEMDEN|YÖNETİCİ YAP|YÖNETİCİLİKTEN/i.test(b.textContent))b.hidden=true;});document.querySelectorAll('#roster-list .archive-player').forEach(b=>b.hidden=!staffCan('roster'));var notice=el('staff-summary');if(!notice){notice=document.createElement('section');notice.id='staff-summary';notice.className='card staff-card';nav?.after(notice);}var allowed=Object.keys(staffLabels).filter(staffCan);var noticeHtml='<h3>YÖNETİCİLİK GÖREVLERİM / SORUMLU OLDUĞUM ALANLAR</h3><p>'+(staffState.owner?'ANA YÖNETİCİ · TÜM ALANLAR VE YETKİ YÖNETİMİ AÇIK.':!staffState.enabled?'İŞLEM YETKİLERİN KAPALI. YÖNETİCİNE BİLDİR.':'İŞLEM YAPABİLECEĞİN ALANLAR: '+allowed.map(k=>staffLabels[k]).join(' · '))+'</p><button type="button">GÖREVLERİM / ONAY BEKLEYENLER'+(staffState.pending?' · '+staffState.pending:'')+'</button>';if(notice.dataset.signature!==noticeHtml){notice.dataset.signature=noticeHtml;notice.innerHTML=noticeHtml;notice.querySelector('button').onclick=openStaffPanel;}notice.hidden=dashboardPage==='staff';var tab=nav?.querySelector('[data-page=staff]');if(tab)tab.textContent=(staffState.owner?'YETKİLENDİRME / ANA YÖNETİCİLER':'YÖNETİCİLİK GÖREVLERİM / SORUMLU OLDUĞUM ALANLAR')+(staffState.pending?' · '+staffState.pending:'');}
function staffEnsurePanel(){var box=el('staff-panel');if(!box){box=document.createElement('section');box.id='staff-panel';box.className='card staff-card';box.hidden=true;el('admin-view').appendChild(box);}return box;}
async function staffAction(action,data){var r=await supabase.rpc('club_staff',{p_action:action,p_data:data});if(r.error)throw r.error;await staffRefresh();return r.data;}
async function openStaffPanel(){setDashboardPage('staff');var box=staffEnsurePanel();box.hidden=false;box.innerHTML='<h3>YÖNETİCİ GÖREVLERİ</h3><p role="status">Yükleniyor…</p>';try{var response=await supabase.rpc('club_staff',{p_action:'list'});if(response.error)throw response.error;var data=response.data;staffState=data;var admins=data.admins||[],tasks=(data.tasks||[]).filter(t=>t.area!=='control_list'),states={pending:'YENİ GÖREV',working:'ÇALIŞILIYOR',submitted:'ANA YÖNETİCİ ONAYI BEKLİYOR',approved:'ONAYLANDI',returned:'DÜZELTME İSTENDİ',cancelled:'İPTAL EDİLDİ'};box.innerHTML='<h3>'+(data.owner?'YETKİLENDİRME / GÖREV TAKİBİ':'YÖNETİCİLİK GÖREVLERİM / SORUMLU OLDUĞUM ALANLAR')+'</h3><p>Ortak oyuncu istatistikleri görüntülenebilir. Bu seçimler işlem yetkisini belirler. Yetki kaldırılırsa açık ekrandan yapılan yeni işlemler de sunucuda engellenir. Görevi tamamlamak verileri otomatik değiştirmez; yapılan işlemi ayrıca kaydetmelisin.</p><button type="button" class="staff-reload">GÜNCELLE</button>'+(data.owner?'<details open class="staff-permission-box"><summary>YÖNETİCİNİN İŞLEM ALANLARINI SEÇ</summary><label>YÖNETİCİ<select class="staff-person"><option value="">YÖNETİCİ SEÇ</option>'+admins.filter(a=>!a.owner).map(a=>'<option value="'+safe(a.id)+'">'+safe(a.name)+'</option>').join('')+'</select></label><div class="staff-permission-form"></div></details><details class="staff-create-box"><summary>YÖNETİCİYE GÖREV VER</summary><form class="staff-create"><label>GÖREVLİ YÖNETİCİ<select name="assignee" required><option value="">SEÇ</option>'+admins.map(a=>'<option value="'+safe(a.id)+'">'+safe(a.name)+'</option>').join('')+'</select></label><label>İŞLEM ALANI<select name="area">'+Object.entries(staffLabels).map(([k,l])=>'<option value="'+k+'">'+l+'</option>').join('')+'</select></label><label>GÖREV BAŞLIĞI<input name="title" maxlength="200" required></label><label>AÇIKLAMA<textarea name="description" maxlength="4000" rows="3"></textarea></label><label>SON TARİH (İSTEĞE BAĞLI)<input name="due_on" type="date"></label><button type="submit">GÖREVİ GÖNDER</button><p class="staff-feedback" role="status"></p></form></details>':'<p>YETKİLERİN: '+Object.keys(staffLabels).filter(staffCan).map(k=>staffLabels[k]).join(' · ')+'</p>')+'<div class="staff-filters"><label>DURUM<select class="staff-status"><option value="">TÜM GÖREVLER</option>'+Object.entries(states).map(([k,l])=>'<option value="'+k+'">'+l+'</option>').join('')+'</select></label><label>ARA<input type="search" class="staff-search" placeholder="Görev veya yönetici"></label></div><p class="staff-count" role="status"></p><div class="staff-task-list"></div>';var mineButton=document.createElement('button');mineButton.type='button';mineButton.textContent='GÖREVLERİMİ AÇ';mineButton.onclick=()=>openControlList(supabase,'mine');box.querySelector('.staff-reload').before(mineButton);box.querySelector('.staff-reload').onclick=openStaffPanel;
if(data.owner){var select=box.querySelector('.staff-person');select.onchange=()=>{var person=admins.find(a=>a.id===select.value),area=box.querySelector('.staff-permission-form');if(!person){area.replaceChildren();return;}area.innerHTML='<form><p>SEÇİLEN: '+safe(person.name)+'</p><label class="staff-check"><input type="checkbox" name="enabled" '+(person.enabled?'checked':'')+'> İŞLEM YETKİSİ AÇIK</label>'+staffDurationMarkup(person.expires_at)+'<div class="staff-choice-actions"><button type="button" class="staff-all">TÜM İŞLEM ALANLARI</button><button type="button" class="staff-none">TÜMÜNÜ KAPAT</button></div><p>Tümü seçimi yetki dağıtma hakkı vermez. Yetkileri ana yöneticiler değiştirir.</p><div class="staff-areas">'+staffAreaChoices(person.areas)+'</div><button type="submit">SEÇİLEN YETKİLERİ KAYDET</button><p class="staff-feedback" role="status"></p></form>';var f=area.querySelector('form');
f.querySelector('.staff-all').onclick=()=>{f.elements.enabled.checked=true;f.querySelectorAll('[data-area]').forEach(n=>n.checked=true);};f.querySelector('.staff-none').onclick=()=>{f.elements.enabled.checked=false;f.querySelectorAll('[data-area]').forEach(n=>n.checked=false);};f.onsubmit=async e=>{e.preventDefault();if(!confirm(person.name+' için seçtiğin işlem yetkileri uygulansın mı? Kapatılan alanlarda yeni işlem yapamayacak.'))return;var b=f.querySelector('[type=submit]'),msg=f.querySelector('.staff-feedback');b.disabled=true;try{await staffAction('permissions',{user_id:person.id,enabled:f.elements.enabled.checked,areas:Object.fromEntries(Array.from(f.querySelectorAll('[data-area]')).map(n=>[n.dataset.area,n.checked])),...(!f.elements.enabled.checked?{duration_days:null}:staffDurationValue(f.elements.duration_days)),version:person.version});await openStaffPanel();}catch(error){msg.textContent=error.message;b.disabled=false;}};};box.querySelector('.staff-create-box')?.remove();if(box.querySelector('.staff-create'))box.querySelector('.staff-create').onsubmit=async e=>{e.preventDefault();var f=e.target,b=f.querySelector('button'),msg=f.querySelector('.staff-feedback');if(!f.reportValidity())return;b.disabled=true;try{await staffAction('create_task',Object.fromEntries(new FormData(f)));await openStaffPanel();}catch(error){msg.textContent=error.message;b.disabled=false;}};}
function draw(){var state=box.querySelector('.staff-status').value,term=box.querySelector('.staff-search').value.trim().toLocaleLowerCase('tr-TR'),rows=tasks.filter(t=>(!state||t.status===state)&&(!term||(t.title+' '+t.assignee_name+' '+t.description).toLocaleLowerCase('tr-TR').includes(term)));box.querySelector('.staff-count').textContent=rows.length+' GÖREV · EN YENİ 300 KAYIT';box.querySelector('.staff-task-list').innerHTML=rows.map(t=>'<article class="staff-task" data-task-id="'+safe(t.id)+'"><span class="staff-state">'+states[t.status]+'</span><h4>'+safe(t.title)+'</h4><p>'+safe(t.assignee_name)+' · '+safe(staffLabels[t.area]||t.area)+(t.due_on?' · SON TARİH: '+safe(clubDate(t.due_on)):'')+'</p><p class="staff-text">'+safe(t.description)+'</p>'+(t.completion_note?'<p class="staff-text"><strong>YAPILAN İŞ:</strong> '+safe(t.completion_note)+'</p>':'')+(t.review_note?'<p class="staff-text"><strong>SAHİP NOTU:</strong> '+safe(t.review_note)+'</p>':'')+'<div class="staff-task-actions">'+(t.assignee===data.user_id&&staffCan(t.area)&&['pending','working','returned'].includes(t.status)?(t.status!=='working'?'<button type="button" data-task-action="start">BAŞLADIM</button>':'')+'<label>YAPTIĞIN İŞ / SONUÇ<textarea class="staff-completion" maxlength="4000" rows="3"></textarea></label><button type="button" data-task-action="submit">TAMAMLADIM · ONAYA GÖNDER</button>':'')+(data.owner&&t.status==='submitted'?'<label>ONAY / DÜZELTME NOTU<textarea class="staff-review" maxlength="4000" rows="2"></textarea></label><button type="button" data-task-action="approve">ONAYLA</button><button type="button" data-task-action="return">DÜZELTMEYE GÖNDER</button>':'')+(data.owner&&!['approved','cancelled'].includes(t.status)?'<button type="button" data-task-action="cancel">GÖREVİ İPTAL ET</button>':'')+(data.owner&&t.status==='cancelled'?'<button type="button" data-task-action="delete_cancelled">SİL</button>':'')+'</div><p class="staff-feedback" role="status"></p></article>').join('')||'<p>Bu filtrede görev yok.</p>';box.querySelectorAll('[data-task-action]').forEach(b=>b.onclick=async()=>{var card=b.closest('[data-task-id]'),task=tasks.find(t=>t.id===card.dataset.taskId),action=b.dataset.taskAction,note=card.querySelector(action==='submit'?'.staff-completion':'.staff-review')?.value||'';if(action==='submit'&&!note.trim()){card.querySelector('.staff-feedback').textContent='Yaptığın işlemi kısaca açıkla.';return;}if(action==='delete_cancelled'&&!confirm('İptal edilen bu görev silinsin mi?'))return;if(['cancel','approve','return'].includes(action)&&!confirm('Bu görev için '+({cancel:'iptal',approve:'onay',return:'düzeltme isteği'}[action])+' uygulansın mı?'))return;b.disabled=true;try{await staffAction(action,{id:task.id,version:task.version,note});await openStaffPanel();}catch(error){card.querySelector('.staff-feedback').textContent=error.message;b.disabled=false;}});}box.querySelector('.staff-status').onchange=draw;box.querySelector('.staff-search').oninput=draw;draw();staffApply();}catch(error){box.innerHTML='<h3>GÖREVLER AÇILAMADI</h3><p role="alert">'+safe(error.message)+'</p><button type="button">TEKRAR DENE</button>';box.querySelector('button').onclick=openStaffPanel;}}
var staffAdminBase=loadAdmin;loadAdmin=async function(){await staffAdminBase();await staffRefresh();staffEnsurePanel();var nav=el('dashboard-nav');if(!nav.querySelector('[data-page=staff]')){var b=document.createElement('button');b.type='button';b.dataset.page='staff';b.onclick=openStaffPanel;nav.prepend(b);}staffApply();clearInterval(staffPoll);staffPoll=setInterval(async()=>{if(window.MKSK_PLAYER_PREVIEW||el('admin-view')?.classList.contains('hidden')||document.visibilityState!=='visible')return;try{if(staffState?.expires_at&&Date.parse(staffState.expires_at)<=Date.now()){clearInterval(staffPoll);await refresh();return;}await staffRefresh();if(!staffPageAllowed(dashboardPage)){setDashboardPage('roster');el('admin-message').textContent='Bu bölümdeki yetkin değişti. Güncel görev ve yetkilerini kontrol et.';}}catch(error){console.warn('Görev yetkileri yenilenemedi.');}},30000);};
var staffPageBase=setDashboardPage;setDashboardPage=function(page){if(staffState&&!staffPageAllowed(page)){el('admin-message').textContent='Bu bölümde işlem yetkin yok.';return;}staffPageBase(page);var box=el('staff-panel');if(box)box.hidden=page!=='staff';if(page==='staff')document.querySelector('.admin-heading h2').textContent='YÖNETİCİ GÖREVLERİ / YETKİLER';staffApply();};var staffEditorBase=openPlayerEditor;openPlayerEditor=function(id){staffEditorBase(id);staffApply();};
(()=>{var s=document.createElement('style');s.id='staff-controls-20261020';s.textContent='.staff-card{background:linear-gradient(135deg,#eee6fa,#e4edff);border:1px solid #a28cbd;border-top:5px solid #7e56ab;border-radius:20px;padding:20px;color:#293c65}.staff-card p{line-height:1.7;word-break:normal;overflow-wrap:break-word}.staff-card h3,.staff-card h4{color:#3f397b}.staff-card button,#dashboard-nav [data-page=staff]{min-height:46px;padding:13px 17px;border:1px solid #9e81c3;border-radius:12px;background:linear-gradient(120deg,#7450a8,#355d99);color:#fff;font:inherit;font-weight:800;white-space:normal;word-break:normal}.staff-card button:disabled{opacity:.5}.staff-card label{display:block;font-size:13px;font-weight:800;margin:12px 0;line-height:1.6}.staff-card input:not([type=checkbox]),.staff-card textarea,.staff-card select{display:block;width:100%;box-sizing:border-box;min-width:0;margin-top:8px;padding:12px;background:#faf6ff;color:#293d65;border:1px solid #a08ab9;border-radius:10px;font:inherit}.staff-card .staff-check{display:flex;align-items:center;gap:12px;padding:12px;border:1px solid #b5a2ce;border-radius:12px;background:#f6efff}.staff-check input{width:22px;height:22px;accent-color:#7650aa;flex-shrink:0}.staff-areas,.staff-filters{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px}.staff-card details,.staff-task{margin:18px 0;padding:18px;border:1px solid #aa98c5;border-radius:16px;background:#f5f0ff}.staff-card summary{cursor:pointer;line-height:1.6;font-weight:800}.staff-task-actions,.staff-choice-actions{display:flex;gap:12px;flex-wrap:wrap}.staff-task-actions label{width:100%}.staff-text{white-space:pre-wrap}.staff-state{display:inline-block;padding:8px 12px;border-radius:10px;background:#d8e5ff;color:#294c80;font-weight:800;font-size:12px}.staff-card .staff-feedback{font-weight:800}#dashboard-nav [hidden],.staff-card[hidden]{display:none!important}[data-staff-locked]{opacity:.8}html[data-theme=dark] .staff-card{background:linear-gradient(135deg,#26324c,#322944);color:#f1edff;border-color:#9680b5}html[data-theme=dark] .staff-card h3,html[data-theme=dark] .staff-card h4,html[data-theme=dark] .staff-card p,html[data-theme=dark] .staff-card label,html[data-theme=dark] .staff-card summary{color:#f1edff!important}html[data-theme=dark] .staff-card details,html[data-theme=dark] .staff-task,html[data-theme=dark] .staff-card .staff-check{background:#302946;border-color:#9480b0}html[data-theme=dark] .staff-card input:not([type=checkbox]),html[data-theme=dark] .staff-card textarea,html[data-theme=dark] .staff-card select{background:#14243b!important;color:#f3edff!important;-webkit-text-fill-color:#f3edff!important;border-color:#94a3c0}html[data-theme=dark] .staff-state{background:#364c74;color:#f2edff}';document.head.appendChild(s);})();

// Separate discipline warnings; never changes match penalties or player statistics.
var warningsPanelBase=penaltiesPanel;
penaltiesPanel=async function(isAdmin,playerId){await warningsPanelBase(isAdmin,playerId);await mountWarnings(isAdmin,playerId);};
async function mountWarnings(isAdmin,playerId){
 var parent=el(isAdmin?'admin-penalties':'player-penalties');if(!parent)return;
 var old=parent.querySelector('.club-warnings');if(old)old.remove();var box=document.createElement('section');box.className='club-warnings';parent.prepend(box);
 if(isAdmin)await staffRefresh();
 var editable=isAdmin&&staffCan('penalties'),rows=[],editing=null;
 var options=Array.from(document.querySelectorAll('.player-edit')).map(f=>'<option value="'+safe(f.dataset.id)+'">'+safe(f.querySelector('[name=full_name]').value)+'</option>').join('');
 box.innerHTML='<h3>'+ (isAdmin?'OYUNCU UYARILARI':'CEZA UYARILARIM')+'</h3><p>Uyarılar cezalardan ayrıdır. Uyarı sayısı otomatik maç cezasına dönüşmez.</p><p class="warning-total" role="status">Yükleniyor…</p>'+(editable?'<details class="warning-editor"><summary>+ UYARI EKLE</summary><form><label>OYUNCU<select name="player_id" required><option value="">OYUNCU SEÇ</option>'+options+'</select></label><label>UYARI TARİHİ<input type="date" name="given_on" required></label><label>UYARI NEDENİ<textarea name="reason" maxlength="2000" rows="3" required></textarea></label><button type="submit">UYARIYI KAYDET</button> <button type="button" class="warning-cancel">VAZGEÇ</button></form></details>':'')+'<div class="warning-filters">'+(isAdmin?'<label>OYUNCU FİLTRESİ<select class="warning-player"><option value="">TÜM OYUNCULAR</option>'+options+'</select></label>':'')+'<label>UYARILARDA ARA<input type="search" class="warning-search" placeholder="Neden veya oyuncu adı"></label><button type="button" class="warning-refresh">UYARILARI YENİLE</button></div><p class="warning-feedback" role="status"></p><div class="warning-list"></div>';
 var form=box.querySelector('form'),details=box.querySelector('.warning-editor');
 function reset(){editing=null;if(form){form.reset();form.elements.given_on.value=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Istanbul'}).format(new Date());form.elements.player_id.disabled=false;details.querySelector('summary').textContent='+ UYARI EKLE';}}
 function feedback(t){box.querySelector('.warning-feedback').textContent=t;}
 async function load(){var r=await supabase.rpc('club_warnings',{p_action:'list',p_data:{season:selectedSeason,player_id:playerId||null}});if(r.error){feedback('Uyarılar yüklenemedi: '+r.error.message);box.querySelector('.warning-total').textContent='Uyarı sayısı alınamadı';return;}rows=r.data.items||[];draw();}
 function draw(){var pid=box.querySelector('.warning-player')?.value||'',q=box.querySelector('.warning-search').value.trim().toLocaleLowerCase('tr-TR'),list=rows.filter(r=>(!pid||r.player_id===pid)&&(!q||(r.full_name+' '+r.reason).toLocaleLowerCase('tr-TR').includes(q)));
 box.querySelector('.warning-total').textContent=selectedSeason+' · '+(isAdmin?'SEÇİLİ LİSTEDE ':'TOPLAM ')+list.length+' UYARI';
 box.querySelector('.warning-list').innerHTML=list.length?list.map(r=>'<article data-warning-id="'+safe(r.id)+'"><h4>'+safe(isAdmin?r.full_name:'UYARI')+'</h4><time>'+safe(r.given_on.split('-').reverse().join('.'))+'</time><p class="warning-reason">'+safe(r.reason)+'</p>'+(editable?'<div class="warning-actions"><button type="button" class="warning-edit">UYARIYI DÜZENLE</button><button type="button" class="warning-remove">UYARIYI KALDIR</button></div>':'')+'</article>').join(''):'<p>Bu sezon / filtre için kayıtlı uyarı yok.</p>';
 box.querySelectorAll('[data-warning-id]').forEach(card=>{var row=rows.find(x=>x.id===card.dataset.warningId);card.querySelector('.warning-edit')?.addEventListener('click',()=>{reset();editing=row;details.open=true;details.querySelector('summary').textContent='UYARIYI DÜZENLE';form.elements.player_id.value=row.player_id;form.elements.player_id.disabled=true;form.elements.given_on.value=row.given_on;form.elements.reason.value=row.reason;details.scrollIntoView({behavior:'smooth',block:'center'});});card.querySelector('.warning-remove')?.addEventListener('click',async e=>{if(!confirm(row.full_name+' için bu uyarı kaldırılsın mı? Oyuncunun uyarı sayısından ve listesinden de kalkar.'))return;var b=e.currentTarget;b.disabled=true;try{var r=await supabase.rpc('club_warnings',{p_action:'remove',p_data:{season:selectedSeason,id:row.id,version:row.version}});if(r.error)throw r.error;feedback('Uyarı kaldırıldı; oyuncunun ekranında da görünmeyecek.');if(editing?.id===row.id){reset();details.open=false;}await load();}catch(err){feedback('Kaldırılamadı: '+err.message);}finally{b.disabled=false;}});});}
 box.querySelector('.warning-refresh').onclick=load;box.querySelectorAll('.warning-search,.warning-player').forEach(n=>n.oninput=draw);
 if(form){reset();box.querySelector('.warning-cancel').onclick=()=>{reset();details.open=false;};form.onsubmit=async e=>{e.preventDefault();var b=form.querySelector('[type=submit]');b.disabled=true;try{var data={season:selectedSeason,player_id:form.elements.player_id.value,given_on:form.elements.given_on.value,reason:form.elements.reason.value.trim()};if(editing){data.id=editing.id;data.version=editing.version;}var r=await supabase.rpc('club_warnings',{p_action:editing?'update':'create',p_data:data});if(r.error)throw r.error;reset();details.open=false;feedback('Uyarı kaydedildi.');await load();}catch(err){feedback('Kaydedilemedi: '+err.message);}finally{b.disabled=false;}};}
 await load();
}
var warningStyle=document.createElement('style');warningStyle.textContent='.club-warnings{border:2px solid #8270b7;border-radius:16px;padding:20px;margin:0 0 24px;background:#f1edff;color:#24365b}.club-warnings h3,.club-warnings h4{color:#443576}.club-warnings article,.club-warnings details{padding:16px;border:1px solid #b6acd5;border-radius:12px;margin:12px 0;background:#fff}.club-warnings label{display:grid;gap:7px;margin:10px 0;color:inherit}.club-warnings input,.club-warnings textarea,.club-warnings select{width:100%;min-width:0;box-sizing:border-box;background:#fff!important;color:#24365b!important;-webkit-text-fill-color:#24365b!important;border:1px solid #8f89b0;border-radius:8px;padding:12px;font:inherit}.club-warnings .warning-total{font-weight:800;font-size:1.15rem}.club-warnings .warning-reason{white-space:pre-wrap;overflow-wrap:anywhere}.club-warnings button{background:linear-gradient(120deg,#66449b,#34578b)!important;color:#fff!important;-webkit-text-fill-color:#fff!important;padding:12px 16px!important;white-space:normal;word-break:normal}.club-warnings .warning-actions,.club-warnings .warning-filters{display:flex;flex-wrap:wrap;align-items:end;gap:10px}.club-warnings .warning-filters label{flex:1 1 220px}.club-warnings .warning-remove{background:#974545!important}.club-warnings button:disabled{opacity:.55}html[data-theme=dark] .club-warnings{background:#242d48;color:#f5f1ff}html[data-theme=dark] .club-warnings article,html[data-theme=dark] .club-warnings details{background:#302b48;border-color:#a296c1}html[data-theme=dark] .club-warnings h3,html[data-theme=dark] .club-warnings h4,html[data-theme=dark] .club-warnings label,html[data-theme=dark] .club-warnings p,html[data-theme=dark] .club-warnings summary,html[data-theme=dark] .club-warnings time{color:#f5f1ff!important}html[data-theme=dark] .club-warnings input,html[data-theme=dark] .club-warnings textarea,html[data-theme=dark] .club-warnings select{background:#14243b!important;color:#f5f1ff!important;-webkit-text-fill-color:#f5f1ff!important}.club-warnings [hidden]{display:none!important}';document.head.appendChild(warningStyle);

// Personal staff responsibilities and warning count in the player profile.
var profileStaffPlayerId=null,profileStaffData=null;
async function playerWarningMetric(id){var r=await supabase.rpc('club_warnings',{p_action:'list',p_data:{season:selectedSeason,player_id:id}}),node=el('player-warning-metric');if(!node){node=document.createElement('button');node.type='button';node.id='player-warning-metric';node.className='metric profile-warning-metric';var discipline=Array.from(document.querySelectorAll('#player-view .metric,#player-view .stat')).find(m=>/DİSİPLİN SEVK/i.test(m.querySelector('span')?.textContent.toLocaleUpperCase('tr-TR')||''));if(discipline)discipline.after(node);else{var target=el('player-stat-extras')||el('player-summary');target?.appendChild(node);target.hidden=false;}}node.innerHTML='<span>UYARILARIM</span><strong>'+(r.error?'—':(r.data.items||[]).length)+'</strong><small>'+(r.error?'Yeniden dene':'Tarih ve nedenleri gör')+'</small>';node.onclick=async()=>{setPlayerPage('penalties');await mountWarnings(false,id);if(playerDashboardPage==='penalties')window.MKSK_SCROLL_SECTION?.(el('player-penalties'));};}
async function personalStaffPanel(id){var box=el('player-staff-tasks');if(!box){box=document.createElement('section');box.id='player-staff-tasks';box.className='card profile-staff-panel';el('player-view').appendChild(box);}box.innerHTML='<h3>YÖNETİCİLİK GÖREVLERİM / SORUMLU OLDUĞUM ALANLAR</h3><p role="status">Yükleniyor…</p>';var r=await supabase.rpc('club_my_staff',{p_player_id:id});if(r.error){box.innerHTML='<h3>GÖREVLERİM</h3><p role="alert">Görevler alınamadı: '+safe(r.error.message)+'</p><button type="button">YENİDEN DENE</button>';box.querySelector('button').onclick=()=>personalStaffPanel(id);return;}var data=r.data;profileStaffData=data;var areas=Object.keys(staffLabels).filter(k=>data.enabled&&data.areas?.[k]),states={pending:'YENİ GÖREV',working:'ÇALIŞILIYOR',submitted:'YÖNETİCİ ONAYI BEKLİYOR',approved:'ONAYLANDI',returned:'DÜZELTME İSTENDİ',cancelled:'İPTAL EDİLDİ'},tasks=data.tasks||[];
box.innerHTML='<h3>YÖNETİCİLİK GÖREVLERİM</h3><h4>SORUMLU OLDUĞUM ALANLAR</h4><div class="personal-staff-areas">'+(areas.length?areas.map(k=>'<span>'+safe(staffLabels[k])+'</span>').join(''):'<p>'+(!data.linked?'Hesabın henüz oyuncu profiline bağlı değil.':'Şu anda sana açık bir yönetim işlem alanı yok. Yetkileri kulüp sahibi belirler.')+'</p>')+'</div>'+((data.can_act&&!window.MKSK_PLAYER_PREVIEW)?'<button type="button" class="personal-admin-open">YETKİLİ OLDUĞUM YÖNETİM ALANLARINI AÇ</button>':'')+'<p>Görevi tamamladığında açıklamanı yazıp onaya gönder. Bu işlem oyuncu istatistiklerini kendiliğinden değiştirmez.</p><button type="button" class="personal-task-refresh">GÖREVLERİMİ YENİLE</button><label>GÖREV DURUMU<select class="personal-task-filter"><option value="">TÜMÜ</option>'+Object.entries(states).map(([k,l])=>'<option value="'+k+'">'+l+'</option>').join('')+'</select></label><div class="personal-task-list"></div>';
box.querySelector('.personal-task-refresh').onclick=()=>personalStaffPanel(id);box.querySelector('.personal-admin-open')?.addEventListener('click',async()=>{await loadAdmin();show('admin-view');setDashboardPage('staff');await openStaffPanel();});
function draw(){var state=box.querySelector('select').value,list=tasks.filter(t=>!state||t.status===state);box.querySelector('.personal-task-list').innerHTML=list.map(t=>'<article data-own-task="'+safe(t.id)+'"><span class="personal-task-state">'+safe(states[t.status]||t.status)+'</span><h4>'+safe(t.title)+'</h4><p>'+safe(staffLabels[t.area]||t.area)+(t.due_on?' · SON TARİH: '+safe(clubDate(t.due_on)):'')+'</p><p class="personal-task-text">'+safe(t.description)+'</p>'+(t.completion_note?'<p class="personal-task-text">YAPTIĞIM İŞ: '+safe(t.completion_note)+'</p>':'')+(t.review_note?'<p class="personal-task-text">YÖNETİCİNİN YANITI: '+safe(t.review_note)+'</p>':'')+((data.can_act&&!window.MKSK_PLAYER_PREVIEW&&data.areas?.[t.area]&&['pending','working','returned'].includes(t.status))?'<label>YAPTIĞIM İŞ / SONUÇ<textarea maxlength="4000" rows="3"></textarea></label>'+(t.status!=='working'?'<button type="button" data-own-action="start">BAŞLADIM</button> ':'')+'<button type="button" data-own-action="submit">TAMAMLADIM · ONAYA GÖNDER</button>':'')+'<p class="personal-task-feedback" role="status"></p></article>').join('')||'<p>Bu durumda sana atanmış görev yok.</p>';box.querySelectorAll('[data-own-action]').forEach(b=>b.onclick=async()=>{var card=b.closest('article'),t=tasks.find(t=>t.id===card.dataset.ownTask),note=card.querySelector('textarea')?.value.trim()||'',msg=card.querySelector('.personal-task-feedback');if(b.dataset.ownAction==='submit'&&!note){msg.textContent='Yaptığın işi kısaca yaz.';return;}b.disabled=true;try{var r=await supabase.rpc('club_staff',{p_action:b.dataset.ownAction,p_data:{id:t.id,version:t.version,note}});if(r.error)throw r.error;await personalStaffPanel(id);}catch(e){msg.textContent=e.message;b.disabled=false;}});}
box.querySelector('select').onchange=draw;draw();var count=tasks.filter(t=>['pending','working','returned'].includes(t.status)).length,tab=el('player-nav')?.querySelector('[data-player-page=staff_tasks]');if(tab)tab.textContent='GÖREVLERİM'+(count?' · '+count:'');var overview=el('player-staff-overview');if(overview)overview.innerHTML='<h3>YÖNETİCİLİK GÖREVLERİM / SORUMLU OLDUĞUM ALANLAR</h3><p>'+(areas.length?areas.map(k=>safe(staffLabels[k])).join(' · '):'Şu anda sana açık yönetim işlem alanı yok.')+'</p><button type="button">GÖREVLERİMİ GÖR'+(count?' · '+count:'')+'</button>';overview?.querySelector('button')?.addEventListener('click',()=>setPlayerPage('staff_tasks'));}
var profileTasksLoadBase=loadPlayer;loadPlayer=async function(id){await profileTasksLoadBase(id);profileStaffPlayerId=id;var nav=el('player-nav');if(!nav.querySelector('[data-player-page=staff_tasks]')){var b=document.createElement('button');b.type='button';b.dataset.playerPage='staff_tasks';b.textContent='GÖREVLERİM';b.onclick=()=>setPlayerPage('staff_tasks');nav.appendChild(b);}var info=el('player-staff-overview');if(!info){info=document.createElement('section');info.id='player-staff-overview';info.className='card profile-staff-panel';var target=el('player-personal-info');if(target)target.after(info);else nav.after(info);}await personalStaffPanel(id);await playerWarningMetric(id);setPlayerPage(playerDashboardPage);};
var profileTasksPageBase=setPlayerPage;setPlayerPage=function(page){profileTasksPageBase(page);if(el('player-staff-tasks'))el('player-staff-tasks').hidden=page!=='staff_tasks';if(el('player-staff-overview'))el('player-staff-overview').hidden=page!=='stats';};
var profileTaskStyle=document.createElement('style');profileTaskStyle.textContent='.profile-staff-panel{padding:20px;background:linear-gradient(135deg,#eee7fc,#e5edff);color:#293c63;border:1px solid #aa98c5;border-left:5px solid #7850ac;border-radius:16px}.profile-staff-panel article{padding:16px;margin:16px 0;border:1px solid #b1a3ce;border-radius:12px;background:#f7f3ff}.profile-staff-panel p{overflow-wrap:break-word;line-height:1.6}.personal-task-text{white-space:pre-wrap}.personal-staff-areas{display:flex;gap:8px;flex-wrap:wrap}.personal-staff-areas span,.personal-task-state{display:inline-block;padding:10px;border-radius:8px;background:#e0d6f3;color:#3c3262;font-weight:700}.profile-staff-panel button,#player-nav [data-player-page=staff_tasks]{background:linear-gradient(135deg,#7846b7,#345eae)!important;color:white!important;padding:14px!important;border-radius:12px;font-weight:800;word-break:normal;white-space:normal}.profile-staff-panel label{display:grid;gap:8px;margin:14px 0}.profile-staff-panel textarea,.profile-staff-panel select{box-sizing:border-box;width:100%;padding:12px;font:inherit;border:1px solid #9b8bb5;border-radius:9px}.profile-warning-metric{text-align:left;display:flex;flex-direction:column;gap:8px;cursor:pointer;min-width:0;color:#263e73!important}.profile-warning-metric strong{font-size:1.6rem}.profile-warning-metric small{font-size:.8rem}#admin-penalties .club-warnings .warning-editor>summary{display:list-item;background:linear-gradient(135deg,#7846b7,#345eae)!important;color:#fff!important;-webkit-text-fill-color:#fff!important;border:1px solid #6e5cb5;border-radius:14px;padding:18px 20px;font-size:18px;font-weight:800;line-height:1.5;cursor:pointer;box-shadow:0 6px 16px #6246a82b;margin:12px 0 20px}html[data-theme=dark] .profile-staff-panel,html[data-theme=dark] .profile-staff-panel article{background:linear-gradient(135deg,#24324c,#342943)!important;border-color:#9b86b6;color:#f4efff!important}html[data-theme=dark] .profile-staff-panel :is(h3,h4,p,label,span){color:#f4efff!important}html[data-theme=dark] .personal-staff-areas span,html[data-theme=dark] .personal-task-state{background:#45395d!important}html[data-theme=dark] .profile-staff-panel :is(textarea,select){background:#14243b!important;color:#f4efff!important;-webkit-text-fill-color:#f4efff!important}html[data-theme=dark] #player-view :is(.metric,.stat,.player-detail-group){background:linear-gradient(135deg,#24324c,#342943)!important;border-color:#7c719b!important}html[data-theme=dark] #player-view :is(.metric,.stat) :is(span,strong,small){color:#f1edff!important;-webkit-text-fill-color:#f1edff!important}html[data-theme=dark] .profile-warning-metric{background:linear-gradient(135deg,#343958,#4b3159)!important;color:#f1edff!important}html[data-theme=dark] #player-view :is(input,textarea,select):not([type=checkbox]):not([type=radio]){background:#14243b!important;color:#f2edff!important;-webkit-text-fill-color:#f2edff!important;border-color:#8998b6!important}html[data-theme=dark] #player-view :is(.development-text,.player-top-note,.player-goal-extra,.warning-editor){background:#302b48!important;color:#f2edff!important}#player-staff-tasks[hidden],#player-staff-overview[hidden]{display:none!important}';document.head.appendChild(profileTaskStyle);

async function openOwnPlayerProfile(){var u=await supabase.auth.getUser();if(u.error)throw u.error;var r=await supabase.from('profiles').select('player_id').eq('id',u.data.user.id).single();if(r.error)throw r.error;if(!r.data.player_id)throw Error('Hesabın oyuncu profiline bağlı değil. Kulüp sahibine bildir.');playerDashboardPage='stats';await loadPlayer(r.data.player_id);show('player-view');}
var ownProfileAdminBase=loadAdmin;loadAdmin=async function(){await ownProfileAdminBase();var nav=el('dashboard-nav');if(!nav.querySelector('.own-profile-launch')){var b=document.createElement('button');b.type='button';b.className='own-profile-launch';b.textContent='OYUNCU PROFİLİM / GÖREVLERİM';b.onclick=async()=>{b.disabled=true;try{await openOwnPlayerProfile();}catch(e){el('admin-message').textContent=e.message;}finally{b.disabled=false;}};nav.prepend(b);}};
var ownProfilePlayerBase=loadPlayer;loadPlayer=async function(id){await ownProfilePlayerBase(id);if(activeRole==='admin'&&!window.MKSK_PLAYER_PREVIEW){var nav=el('player-nav');if(!nav.querySelector('.own-admin-return')){var b=document.createElement('button');b.type='button';b.className='own-admin-return';b.textContent='YÖNETİCİ EKRANIMA DÖN';b.onclick=async()=>{await loadAdmin();show('admin-view');};nav.prepend(b);}}};

// Organized navigation: retain existing controls, handlers and server permissions.
var hubAdminGroup='home',hubAdminReady=false,hubPlayerGroup='profile';
var hubAdminDefs=[['home','ANA EKRAN','Güncel işler'],['players','OYUNCULAR','Profil ve disiplin'],['match','MAÇ / ANTRENMAN','Kadro ve veri girişi'],['manage','YÖNETİM','Mesajlar ve görevler'],['archive','ARŞİV / AYARLAR','Sezonlar ve kayıtlar']];
var hubPlayerDefs=[['profile','PROFİLİM','Bilgiler ve durum'],['performance','PERFORMANSIM','İstatistik ve gelişim'],['team','TAKIMIM','Kadro ve arşiv'],['messages','MESAJLARIM','Yönetimle iletişim'],['tasks','GÖREVLERİM','Sorumlu alanlar']];
function hubAdminKey(b){var page=b.dataset.page||'',tool=b.dataset.clubTool||'',text=b.textContent.trim().toLocaleUpperCase('tr-TR');if(b.classList.contains('own-profile-launch'))return 'mode';if(page==='hub_home')return 'home';if(['lineups','matches','bulk','bulk_match'].includes(page)||tool==='match'||/KADRO OLUŞTUR|MAÇI TOPLU/.test(text))return 'match';if(['roster','statistics','missing_ratings','penalties','jerseys','player_info','comparison','corrections'].includes(page)||/OYUNCU GÖRÜNÜMÜ|SİLİNEN OYUNCU|DOĞUM TARİHİ|İZİNLİ OYUNCU/.test(text))return 'players';if(['settings','season_archive','season_cards','season_awards','team_history'].includes(page)||['history','backup'].includes(tool)||/ARŞİV|YEDEK|GEÇMİŞ|SEZON KARNES|SEZON KARNELER/.test(text))return 'archive';return 'manage';}
function hubPlayerKey(b){var p=b.dataset.playerPage;if(b.classList.contains('own-admin-return'))return 'mode';if(p==='hub_profile'||p==='penalties')return 'profile';if(['stats','form_graph','reports','self_growth','season_card','my_awards'].includes(p))return 'performance';if(['hub_team','my_lineup','season_archive','season_awards','team_history'].includes(p)||/YÖNETİME ULAŞ/.test(b.textContent))return 'team';if(p==='staff_tasks')return 'tasks';return 'messages';}
function hubMakeBar(admin){var id=admin?'admin-menu-groups':'player-menu-groups',nav=el(admin?'dashboard-nav':'player-nav'),bar=el(id);if(!nav)return;if(!bar){bar=document.createElement('nav');bar.id=id;bar.className='club-menu-groups';bar.setAttribute('aria-label',admin?'Yönetici ana menüsü':'Oyuncu ana menüsü');nav.before(bar);}var defs=admin?hubAdminDefs:hubPlayerDefs,group=admin?hubAdminGroup:hubPlayerGroup;var hasTasks=!!profileStaffData&&(profileStaffData.enabled||(profileStaffData.tasks||[]).length>0);var visibleDefs=defs.filter(d=>admin||d[0]!=='tasks'||hasTasks).filter(d=>d[0]==='home'||Array.from(nav.querySelectorAll('button')).some(b=>!b.hidden&&(admin?hubAdminKey(b):hubPlayerKey(b))===d[0]));var signature=JSON.stringify([group,visibleDefs]);if(bar.dataset.renderSignature===signature){hubFilter(admin);return;}bar.dataset.renderSignature=signature;bar.innerHTML=visibleDefs.map((d,i)=>'<button type="button" data-hub-group="'+d[0]+'" aria-pressed="'+(group===d[0])+'"><span class="hub-menu-number">0'+(i+1)+'</span><span><strong>'+d[1]+'</strong><small>'+d[2]+'</small></span></button>').join('');bar.querySelectorAll('button').forEach(b=>b.onclick=()=>{var key=b.dataset.hubGroup;if(admin){hubAdminGroup=key;if(key==='home')setDashboardPage('hub_home');else{hubMakeBar(true);hubFilter(true);var first=Array.from(el('dashboard-nav').querySelectorAll('button')).find(n=>!n.hidden&&hubAdminKey(n)===key);if(first)first.click();}}else{var defaults={profile:'hub_profile',performance:'stats',team:'hub_team',messages:'manager_messages',tasks:'staff_tasks'};setPlayerPage(defaults[key]);}});hubFilter(admin);}
function hubFilter(admin){var nav=el(admin?'dashboard-nav':'player-nav');if(!nav)return;var group=admin?hubAdminGroup:hubPlayerGroup;nav.classList.add('club-submenu');nav.dataset.menuGroup=group;nav.querySelectorAll('button').forEach(b=>{var key=admin?hubAdminKey(b):hubPlayerKey(b);b.classList.toggle('hub-menu-hidden',key!==group&&key!=='mode');});var summary=el('staff-summary');if(summary)summary.classList.toggle('hub-context-hidden',dashboardPage!=='staff');}
function hubHome(){var box=el('admin-home-panel');if(!box){box=document.createElement('section');box.id='admin-home-panel';box.className='card hub-home-panel';el('dashboard-nav').after(box);}var pending=Number(staffState?.pending||0),missing=Object.values(autoSuccessOverview?.players||{}).filter(r=>r.pending_matches>0).length;var messageButton=el('dashboard-nav').querySelector('[data-page=messages]'),messageText=messageButton?.textContent||'',badge=messageText.match(/·s*(d+)s*YENİ/),cards=[];if(staffCan('messages'))cards.push(['messages',badge?badge[1]+' YENİ':'GELEN KUTUSU','OYUNCU MESAJLARI','Mesajları ve yanıtlarını yönet']);if(staffCan('statistics'))cards.push(['missing_ratings',missing+' OYUNCU','EKSİK PUANLAR','Maç puanı bekleyenler']);cards.push(['staff',pending?pending+' BEKLEYEN':'GÖREV TAKİBİ',staffState?.owner?'ONAY / GÖREVLER':'GÖREVLERİM','Görevleri ve sorumlu alanları aç']);var signature=JSON.stringify(cards);if(box.dataset.renderSignature===signature){box.hidden=dashboardPage!=='hub_home';return;}box.dataset.renderSignature=signature;box.innerHTML='<div class="hub-home-intro"><p class="hub-kicker">MKSK · YÖNETİCİ ÇALIŞMA ALANI</p><h3>BUGÜN NE YAPMAK İSTİYORSUN?</h3><p>Üstteki kısa yollarla işlem yap veya TÜM BÖLÜMLER menüsünde aradığın bölümü bul. Oyuncu görünümüne ayrı düğmeyle geçebilirsin.</p></div><div class="hub-quick-grid">'+cards.map(c=>'<button type="button" data-hub-open="'+c[0]+'"><span>'+safe(c[1])+'</span><strong>'+safe(c[2])+'</strong><small>'+safe(c[3])+'</small><b aria-hidden="true">→</b></button>').join('')+'</div>';box.querySelectorAll('[data-hub-open]').forEach(b=>b.onclick=()=>{if(b.dataset.hubOpen==='staff')openStaffPanel();else setDashboardPage(b.dataset.hubOpen);});box.hidden=dashboardPage!=='hub_home';}
var hubAllowedBase=staffPageAllowed;staffPageAllowed=function(page){if(page==='hub_home')return !!staffState;return hubAllowedBase(page);};
var hubAdminPageBase=setDashboardPage;setDashboardPage=function(page){hubAdminPageBase(page);if(page==='hub_home'){hubAdminGroup='home';hubHome();document.querySelector('.admin-heading h2').textContent='YÖNETİCİ ANA EKRANI';}else{var selected=el('dashboard-nav')?.querySelector('[data-page="'+page+'"]');if(selected)hubAdminGroup=hubAdminKey(selected);}if(el('admin-home-panel'))el('admin-home-panel').hidden=page!=='hub_home';hubMakeBar(true);};
var hubAdminLoadBase=loadAdmin;loadAdmin=async function(){await hubAdminLoadBase();hubMakeBar(true);if(!hubAdminReady){hubAdminReady=true;setDashboardPage('hub_home');}else if(dashboardPage==='hub_home')hubHome();};
var hubStaffRefreshBase=staffRefresh;staffRefresh=async function(){var r=await hubStaffRefreshBase();hubMakeBar(true);return r;};
function hubSplitPlayer(page){var flow=el('player-stat-order'),isStats=['stats','hub_profile','hub_team'].includes(page);if(flow){flow.hidden=!isStats;var personal=['player-personal-info','player-profile-extra','player-stat-extras','player-stats-penalties','player-latest-match','player-staff-overview'],statCard=el('player-stats')?.closest('section');Array.from(flow.children).forEach(n=>{var kind=n.id==='player-team-overview'?'team':personal.includes(n.id)?'profile':'performance';n.classList.toggle('hub-split-hidden',!isStats||kind!==(page==='hub_profile'?'profile':page==='hub_team'?'team':'performance'));});if(statCard)statCard.classList.toggle('hub-split-hidden',page!=='stats');}var info=el('player-staff-overview');if(info){var has=!!profileStaffData&&(profileStaffData.enabled||(profileStaffData.tasks||[]).length>0);info.hidden=page!=='hub_profile'||!has;info.classList.toggle('hub-split-hidden',page!=='hub_profile'||!has);}var taskNav=el('player-nav')?.querySelector('[data-player-page=staff_tasks]');if(taskNav)taskNav.hidden=!profileStaffData||(!profileStaffData.enabled&&!(profileStaffData.tasks||[]).length);}
var hubPlayerPageBase=setPlayerPage;setPlayerPage=function(page){var mapped=['hub_profile','hub_team'].includes(page)?'stats':page;hubPlayerPageBase(mapped);playerDashboardPage=page;hubPlayerGroup=hubPlayerKey({dataset:{playerPage:page},classList:{contains:()=>false},textContent:''});hubSplitPlayer(page);hubMakeBar(false);el('player-nav')?.querySelectorAll('[data-player-page]').forEach(b=>{b.classList.toggle('active',b.dataset.playerPage===page);b.setAttribute('aria-pressed',String(b.dataset.playerPage===page));});};
var hubPlayerLoadBase=loadPlayer;loadPlayer=async function(id){await hubPlayerLoadBase(id);var nav=el('player-nav');[['hub_profile','OYUNCU BİLGİLERİM'],['hub_team','TAKIM ÖZETİ']].forEach(([key,label])=>{if(!nav.querySelector('[data-player-page='+key+']')){var b=document.createElement('button');b.type='button';b.dataset.playerPage=key;b.textContent=label;b.onclick=()=>setPlayerPage(key);nav.prepend(b);}});var stats=nav.querySelector('[data-player-page=stats]');if(stats)stats.textContent='MAÇ / ANTRENMAN İSTATİSTİKLERİ';var penalties=nav.querySelector('[data-player-page=penalties]');if(penalties)penalties.textContent='CEZALARIM / UYARILARIM';setPlayerPage('hub_profile');};
var hubCss=document.createElement('style');hubCss.id='organized-club-menus-20261021';hubCss.textContent=
'.club-menu-groups{display:grid!important;grid-template-columns:repeat(5,minmax(0,1fr));gap:12px;padding:16px;border:1px solid #9eabd0;border-radius:22px;background:linear-gradient(120deg,#122d52,#352659);box-shadow:0 10px 28px #172b4924;margin:20px 0 12px}.club-menu-groups button{display:flex!important;align-items:center;gap:12px;text-align:left;min-height:92px;min-width:0;padding:16px!important;border:1px solid #ffffff36!important;border-radius:15px!important;background:linear-gradient(135deg,#31578b,#5c3d88)!important;color:#f7f4ff!important;-webkit-text-fill-color:#f7f4ff!important;box-shadow:0 4px 14px #0c173130!important;word-break:normal!important;white-space:normal!important;transition:background .16s,border-color .16s}.club-menu-groups button span{min-width:0}.club-menu-groups button strong{display:block;font-size:14px!important;line-height:1.5;color:inherit!important}.club-menu-groups button small{display:block;font-size:11px;line-height:1.5;margin-top:4px;color:#e0e7fa!important;text-transform:none}.club-menu-groups .hub-menu-number{font-size:12px;font-weight:800;border:1px solid #ffffff50;border-radius:10px;padding:8px;flex-shrink:0;color:#c3dbff!important}.club-menu-groups button[aria-pressed=true]{background:linear-gradient(135deg,#6843a1,#286582)!important;border-color:#c3d8f2!important;box-shadow:inset 0 -4px #c3d8f2,0 5px 15px #101d3c55!important}.club-menu-groups button:focus-visible,.club-submenu button:focus-visible{outline:3px solid #d1a6ff!important;outline-offset:3px}.club-submenu{display:flex!important;flex-wrap:wrap;gap:9px!important;border:1px solid #b4bfdd;border-radius:16px;padding:14px!important;background:#e9eefa!important;margin:0 0 22px!important;box-shadow:none!important}.club-submenu button{flex:1 1 170px;min-height:48px!important;padding:12px 15px!important;border:1px solid #bdc7e2!important;border-radius:11px!important;background:linear-gradient(130deg,#e2eafc,#eae0f8)!important;color:#253f68!important;-webkit-text-fill-color:#253f68!important;font-size:12px!important;font-weight:800!important;line-height:1.5!important;white-space:normal!important;word-break:normal!important;box-shadow:none!important}.club-submenu button.active{background:linear-gradient(135deg,#69439c,#315e93)!important;color:#fff!important;-webkit-text-fill-color:#fff!important;border-color:#8267b5!important}.club-submenu .own-profile-launch,.club-submenu .own-admin-return{flex:1 1 100%;background:linear-gradient(110deg,#173e62,#3d326c)!important;color:#fff!important;-webkit-text-fill-color:#fff!important;border-color:#6d8ab3!important}.hub-menu-hidden,.hub-split-hidden,.hub-context-hidden{display:none!important}.club-submenu button.hub-menu-hidden{display:none!important}.hub-home-panel{padding:26px!important;border-radius:22px!important;border:1px solid #aab9d8!important;background:linear-gradient(135deg,#edf3ff,#eee7f9)!important}.hub-home-intro h3{font-size:24px!important;color:#253c67!important;margin:12px 0}.hub-home-intro p{line-height:1.7;color:#4d5b7a}.hub-kicker{font-size:12px;letter-spacing:.08em;font-weight:800;color:#714ca1!important}.hub-quick-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:14px;margin-top:24px}.hub-quick-grid button{position:relative;text-align:left;padding:22px!important;border-radius:17px!important;border:1px solid #9b9dc4!important;background:linear-gradient(130deg,#244e80,#5c3d7e)!important;color:#fff!important;min-height:170px;display:flex;flex-direction:column;gap:12px;white-space:normal;word-break:normal}.hub-quick-grid button span{font-size:12px;color:#c3dbff;font-weight:800}.hub-quick-grid button strong{font-size:17px;color:#fff!important}.hub-quick-grid button small{font-size:13px;color:#e2e8fb;line-height:1.6}.hub-quick-grid button b{position:absolute;right:20px;top:18px;color:#fff}.hub-home-panel[hidden]{display:none!important}html[data-theme=dark] .club-menu-groups{background:linear-gradient(120deg,#101e37,#29203e)!important;border-color:#6f658e}html[data-theme=dark] .club-menu-groups button{background:linear-gradient(135deg,#223d64,#4b326a)!important;border-color:#84709d!important;color:#fff!important}html[data-theme=dark] .club-menu-groups button[aria-pressed=true]{background:linear-gradient(135deg,#67418f,#285e7a)!important;border-color:#c3d8f2!important}html[data-theme=dark] .club-submenu{background:#17243b!important;border-color:#625d80}html[data-theme=dark] .club-submenu button{background:linear-gradient(135deg,#263955,#3d2d53)!important;color:#f5f1ff!important;-webkit-text-fill-color:#f5f1ff!important;border-color:#847496!important}html[data-theme=dark] .club-submenu button.active{background:linear-gradient(135deg,#7449a0,#326583)!important;border-color:#ceb1e9!important}html[data-theme=dark] .hub-home-panel{background:linear-gradient(130deg,#192d47,#302440)!important;border-color:#807093!important}html[data-theme=dark] .hub-home-intro :is(h3,p){color:#f3efff!important}html[data-theme=dark] .hub-home-intro .hub-kicker{color:#e0c2ff!important}html[data-theme=dark] #player-view :is(.card,.profile-staff-panel){color:#f3efff!important}html[data-theme=dark] #player-view :is(.metric,.stat,.development-text){background:linear-gradient(135deg,#243752,#382a49)!important;border-color:#8b7e9f!important;color:#f2edff!important}html[data-theme=dark] #player-view :is(.metric,.stat,.development-text) :is(span,strong,p,small){color:#f2edff!important;-webkit-text-fill-color:#f2edff!important}html[data-theme=dark] :is(.club-warnings,.profile-staff-panel) :is(input,textarea,select){background:#14243b!important;color:#f3efff!important;-webkit-text-fill-color:#f3efff!important}#admin-penalties .club-warnings .warning-editor>summary{background:linear-gradient(135deg,#7846b7,#345eae)!important;color:#fff!important;-webkit-text-fill-color:#fff!important;font-size:18px!important;font-weight:800!important;padding:18px 20px!important;border-radius:14px!important}@media(max-width:950px){.club-menu-groups{grid-template-columns:repeat(3,minmax(0,1fr))}}@media(max-width:600px){.club-menu-groups{grid-template-columns:repeat(2,minmax(0,1fr));gap:9px;padding:11px;border-radius:16px}.club-menu-groups button{padding:12px!important;min-height:90px;gap:8px}.club-menu-groups button strong{font-size:12px!important}.club-menu-groups .hub-menu-number{display:none}.club-submenu{padding:10px!important}.club-submenu button{flex-basis:140px;font-size:11px!important}.hub-home-panel{padding:18px!important}.hub-home-intro h3{font-size:20px!important}.hub-quick-grid{grid-template-columns:1fr}.hub-quick-grid button{min-height:140px}}';document.head.appendChild(hubCss);

var hubFinalCss=document.createElement('style');hubFinalCss.textContent='body:has(#player-view:not(.hidden)) #season-controls details{display:none!important}html[data-theme=dark] #logout{background:linear-gradient(135deg,#3a3c67,#563775)!important;color:#fff!important;-webkit-text-fill-color:#fff!important;border:1px solid #a89ac2!important}html[data-theme=dark] #player-view :is(input,textarea,select):not([type=checkbox]):not([type=radio]){background:#14243b!important;color:#f3efff!important;-webkit-text-fill-color:#f3efff!important;border-color:#8997b7!important}html[data-theme=dark] #player-view :is(.player-top-note,.player-goal-extra,.development-text){background:#2f2b47!important;color:#f3efff!important}';document.head.appendChild(hubFinalCss);

// Consistent contrast and compact secondary menus.
var hubMoreOpen={};
function openTaskAssignment(id=null){if(!staffCan('messages'))return;return openOfficialLetters({db:supabase,assignment:true,recipientPlayer:id,managerIds:Object.keys(accountRoles).filter(key=>accountRoles[key]==='admin')});}
function openClubPuantaj(month=null,season=selectedSeason,archive=false){if(!staffCan('puantaj')){el('admin-message').textContent='Puantaj yetkin kapalı.';return;}return openPuantaj({db:supabase,season,month,archive});}
function mountPuantajSummary(){
 document.getElementById('mksk-report-screen')?.remove();
 if(!staffState||window.MKSK_PLAYER_PREVIEW||el('admin-view')?.classList.contains('hidden'))return;
 if(!window.__mkskMonthlyPopup){window.__mkskMonthlyPopup=installMonthlyPopup({db:()=>supabase,active:()=>!!staffState&&!window.MKSK_PLAYER_PREVIEW&&!el('admin-view')?.classList.contains('hidden'),season:()=>selectedSeason,openPuantaj:(m,s)=>openClubPuantaj(m,s,true),openGeneral:(m,s)=>openMonthlyArchive(supabase,{openAuthorization:()=>openManagerAccess(),initialPeriod:{month:m,season:s}})});}
 if(staffCan('puantaj')&&!window.__mkskPuantajDeepLink&&new URLSearchParams(location.search).get('bolum')==='puantaj'){window.__mkskPuantajDeepLink=true;setTimeout(()=>openClubPuantaj(),300);}
}
function hubQuickActions(){var nav=el('dashboard-nav'),bar=el('admin-quick-actions');if(!nav)return;if(!bar){bar=document.createElement('section');bar.id='admin-quick-actions';bar.className='hub-fast-actions';el('admin-menu-groups')?.before(bar);}var defs=[['player-center','roster','OYUNCU İŞLEMLERİ','Oyuncu seç ve düzenle'],['control-list','control_list','YÖNETİCİ KONTROL LİSTESİ','Görev ata ve takip et'],['task','messages','GÖREV VER','Yöneticiye tebliğ gönder'],['match','matches','MAÇ İŞLE','Oyuncu verilerini toplu gir'],['lineup','lineup','KADRO OLUŞTUR','Maç kadrosunu hazırla'],['puantaj','puantaj','MKSK PUANTAJ','Katılım çizelgesi ve aylık rapor']].filter(d=>d[0]==='control-list'||staffCan(d[1]));void syncControlBanner(supabase,!!staffState);bar.hidden=!defs.length;mountPuantajSummary();var sig=JSON.stringify(defs);if(bar.dataset.renderSignature===sig)return;bar.dataset.renderSignature=sig;bar.innerHTML='<p>HIZLI İŞLEMLER</p><div>'+defs.map(d=>'<button type="button" data-fast-action="'+d[0]+'"><strong>'+d[2]+'</strong><small>'+d[3]+'</small></button>').join('')+'</div>';bar.querySelectorAll('button').forEach(b=>b.onclick=()=>{var kind=b.dataset.fastAction;if(kind==='puantaj'){openClubPuantaj();return;}if(kind==='control-list'){openControlList(supabase,'assign');return;}if(kind==='player-center'){void playerHubInstance?.openDirectory('active',null,true);return;}if(kind==='task'){void openTaskAssignment();return;}if(!staffCan(kind==='match'?'matches':'lineup'))return;var target=Array.from(nav.querySelectorAll('button')).find(n=>!n.hidden&&(kind==='match'?(n.dataset.clubTool==='match'||/^MAÇI TOPLU İŞLE/.test(n.textContent.trim().toLocaleUpperCase('tr-TR'))):(n.dataset.page==='lineups'||/^KADRO OLUŞTUR/.test(n.textContent.trim().toLocaleUpperCase('tr-TR')))));if(!target){el('admin-message').textContent='Bu bölüm henüz yüklenmedi. Sayfayı yenileyip tekrar dene.';return;}hubAdminGroup='match';hubMakeBar(true);target.click();});}
var hubCompactFilterBase=hubFilter;hubFilter=function(admin){hubCompactFilterBase(admin);if(!admin)return;var nav=el('dashboard-nav');if(!nav)return;var group=hubAdminGroup,core={players:['roster','statistics','penalties','player_info'],manage:['staff','messages','visits'],archive:['team_history','season_awards','season_archive','settings']},basic=core[group],extra=[];nav.querySelectorAll('button').forEach(n=>{var advanced=!!basic&&!n.hidden&&hubAdminKey(n)===group&&!basic.includes(n.dataset.page||'')&&!n.classList.contains('active');if(advanced)extra.push(n);n.classList.toggle('hub-extra-hidden',advanced&&!hubMoreOpen[group]);});var more=el('admin-menu-more');if(!more){more=document.createElement('button');more.id='admin-menu-more';more.type='button';more.className='hub-more-toggle';nav.after(more);}more.hidden=!extra.length;more.setAttribute('aria-expanded',String(!!hubMoreOpen[group]));more.textContent=hubMoreOpen[group]?'DİĞER İŞLEMLERİ GİZLE':'DİĞER İŞLEMLER · '+extra.length;more.onclick=()=>{hubMoreOpen[group]=!hubMoreOpen[group];hubFilter(true);};hubQuickActions();};
var compactStyle=document.createElement('style');compactStyle.id='compact-readable-actions-20261021';compactStyle.textContent=
'html body #admin-view #dashboard-nav.club-submenu button,html body #player-view #player-nav.club-submenu button{background:linear-gradient(125deg,#284e7a,#56417f)!important;color:#fff!important;-webkit-text-fill-color:#fff!important;border:1px solid #8f85b6!important;font-size:12px!important;line-height:1.45!important;min-height:46px!important;padding:11px 14px!important;box-shadow:none!important;white-space:normal!important;word-break:normal!important}html body #admin-view #dashboard-nav.club-submenu button *,html body #player-view #player-nav.club-submenu button *{color:#fff!important;-webkit-text-fill-color:#fff!important}html body #admin-view #dashboard-nav.club-submenu button.active,html body #player-view #player-nav.club-submenu button.active{background:linear-gradient(125deg,#64418f,#286e83)!important;border-color:#547aa8!important;box-shadow:inset 0 -3px #547aa8!important}html body #admin-view #dashboard-nav.club-submenu .own-profile-launch,html body #player-view #player-nav.club-submenu .own-admin-return{background:linear-gradient(125deg,#183750,#393363)!important;font-size:11px!important;min-height:42px!important;padding:10px!important}html body #admin-view #dashboard-nav.club-submenu button.hub-extra-hidden,html body #admin-view #dashboard-nav.club-submenu button.hub-menu-hidden,html body #admin-view #dashboard-nav.club-submenu button[hidden],html body #player-view #player-nav.club-submenu button.hub-menu-hidden,html body #player-view #player-nav.club-submenu button[hidden]{display:none!important}html body .hub-more-toggle{display:block;width:100%;min-height:44px;padding:11px 14px;margin:-10px 0 22px;border:1px solid #9c91ba;border-radius:11px;background:#e7e6f6;color:#34375d;-webkit-text-fill-color:#34375d;font:inherit;font-size:12px;font-weight:800;cursor:pointer}html body .hub-more-toggle[hidden]{display:none!important}html body .hub-fast-actions{margin:16px 0 12px;padding:14px;border:1px solid #9a95bd;border-radius:17px;background:linear-gradient(125deg,#e7ecfb,#ece5f6)}.hub-fast-actions>p{font-size:11px;font-weight:800;letter-spacing:.07em;margin:0 0 10px;color:#45446e}.hub-fast-actions>div{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}html body .hub-fast-actions button{min-width:0;min-height:65px;display:flex;flex-direction:column;align-items:flex-start;justify-content:center;gap:5px;padding:13px 15px;border:1px solid #8277ac;border-radius:12px;background:linear-gradient(125deg,#244e7a,#574080)!important;color:white!important;-webkit-text-fill-color:white!important;text-align:left;white-space:normal;word-break:normal}.hub-fast-actions strong{font-size:13px;color:#fff!important}.hub-fast-actions small{font-size:10px;color:#e6eafa!important;text-transform:none}.hub-fast-actions button:focus-visible,.hub-more-toggle:focus-visible{outline:3px solid #d3adff;outline-offset:3px}.hub-fast-actions[hidden]{display:none!important}html body #admin-view details#add-player-area.card{padding:14px!important;background:linear-gradient(125deg,#ebeffa,#ebe6f5)!important;border:1px solid #a8a3c8!important;border-top:3px solid #7355a4!important;box-shadow:none!important}html body #admin-view #add-player-area>summary{padding:14px 16px!important;background:linear-gradient(125deg,#284e7a,#63438c)!important;color:white!important;-webkit-text-fill-color:white!important;border:1px solid #8c7ab0!important;border-radius:12px!important;font-size:15px!important;line-height:1.5!important;font-weight:800!important;min-height:44px;box-sizing:border-box;box-shadow:none!important}html body #admin-view #add-player-area>summary *{color:white!important;-webkit-text-fill-color:white!important}html body #admin-view #roster-filters summary{padding:14px 16px!important;font-size:14px!important;line-height:1.5!important;background:linear-gradient(125deg,#284e7a,#534580)!important;color:white!important;-webkit-text-fill-color:white!important;border-radius:12px!important}html[data-theme=dark] body #admin-view #dashboard-nav.club-submenu,html[data-theme=dark] body #player-view #player-nav.club-submenu{background:#182238!important;border-color:#817297!important}html[data-theme=dark] body .hub-fast-actions,html[data-theme=dark] body #admin-view details#add-player-area.card{background:linear-gradient(125deg,#202e47,#322743)!important;border-color:#9583ae!important}html[data-theme=dark] body .hub-fast-actions>p{color:#f0e8ff!important}html[data-theme=dark] body .hub-more-toggle{background:#302b48!important;color:#f3edff!important;-webkit-text-fill-color:#f3edff!important;border-color:#9686b0!important}html[data-theme=dark] body #admin-view #dashboard-nav.club-submenu button,html[data-theme=dark] body #player-view #player-nav.club-submenu button{background:linear-gradient(125deg,#263b5b,#49365f)!important;color:#fff!important;-webkit-text-fill-color:#fff!important;border-color:#9b88b1!important}html[data-theme=dark] body #admin-view #dashboard-nav.club-submenu button.active,html[data-theme=dark] body #player-view #player-nav.club-submenu button.active{background:linear-gradient(125deg,#65408d,#2c6479)!important;border-color:#c3d8f2!important}@media(max-width:600px){html body .club-menu-groups{gap:8px;padding:10px}html body .club-menu-groups button{min-height:74px;padding:11px!important}.club-menu-groups>button:last-child:nth-child(odd){grid-column:1/-1}html body #admin-view #dashboard-nav.club-submenu button,html body #player-view #player-nav.club-submenu button{flex-basis:135px!important;font-size:11px!important;padding:10px 11px!important;min-height:44px!important}html body .hub-fast-actions{padding:11px}.hub-fast-actions strong{font-size:12px}.hub-fast-actions small{font-size:10px}html body .hub-fast-actions button{padding:12px;min-height:62px}}';document.head.appendChild(compactStyle);

// Single searchable catalog; original controls retain their permissions and handlers.
function simpleNative(admin){return Array.from(el(admin?'dashboard-nav':'player-nav')?.querySelectorAll('button')||[]).filter(b=>!b.hidden);}
function simplePick(kind){if(kind==='data_entry')return {isConnected:true,hidden:!staffCan('matches')&&!staffCan('statistics'),click:()=>entryOpen()};return simpleNative(true).find(b=>kind==='match'?(b.dataset.clubTool==='match'||/^MAÇI TOPLU İŞLE/.test(b.textContent.trim().toLocaleUpperCase('tr-TR'))):kind==='lineup'?(b.dataset.page==='lineups'||/^KADRO OLUŞTUR/.test(b.textContent.trim().toLocaleUpperCase('tr-TR'))):kind==='profile'?b.classList.contains('own-profile-launch'):b.dataset.page===kind);}
function simpleActivate(target){if(!target||!target.isConnected||target.hidden){var msg=el('admin-message');if(msg)msg.textContent='Bu bölüm henüz yüklenmedi veya yetkin değişti. Menüyü yeniden aç.';return false;}target.click();return true;}
function simpleHome(){var roster=simplePick('roster');if(roster)roster.click();setDashboardPage('hub_home');}
function simpleCatalog(admin,opener){var d=el('simple-catalog');if(!d){d=document.createElement('dialog');d.id='simple-catalog';d.className='simple-catalog';document.body.appendChild(d);}var rows=simpleNative(admin).filter(b=>!b.classList.contains('own-profile-launch')&&!b.classList.contains('own-admin-return')&&(!admin||!(b.dataset.page==='roster'||b.dataset.page==='deleted'||b.classList.contains('archive-nav'))));d.innerHTML='<div class="simple-catalog-head"><h2>TÜM BÖLÜMLER</h2><button type="button" class="simple-menu-close">KAPAT ✕</button></div><p>Bir bölüm seç; doğrudan açılsın. Yalnız erişebildiğin bölümler listelenir.</p><label>BÖLÜM ARA<input type="search" autocomplete="off" placeholder="Örn. ceza, puan, arşiv"></label><p class="simple-catalog-count" role="status"></p><div class="simple-catalog-list"></div><p class="simple-catalog-message" role="status"></p>';
function draw(){rows=simpleNative(admin).filter(b=>!b.classList.contains('own-profile-launch')&&!b.classList.contains('own-admin-return')&&(!admin||!(b.dataset.page==='roster'||b.dataset.page==='deleted'||b.classList.contains('archive-nav'))));var q=d.querySelector('input').value.trim().toLocaleLowerCase('tr-TR'),shown=rows.filter(b=>b.textContent.toLocaleLowerCase('tr-TR').includes(q));d.querySelector('.simple-catalog-count').textContent=shown.length+' BÖLÜM';d.querySelector('.simple-catalog-list').innerHTML=shown.map((b,i)=>'<button type="button" data-simple-row="'+i+'"><span>'+safe(b.textContent.trim())+'</span><b aria-hidden="true">→</b></button>').join('')||'<p>Aramana uygun bölüm bulunamadı.</p>';d.querySelectorAll('[data-simple-row]').forEach(b=>b.onclick=()=>{var target=shown[Number(b.dataset.simpleRow)];if(!target?.isConnected||target.hidden){d.querySelector('.simple-catalog-message').textContent='Yetkin veya bölüm listesi değişti. Menüyü kapatıp yeniden aç.';return;}d.close();target.click();});}
d.dataset.admin=String(admin);d._refresh=draw;d.querySelector('input').oninput=draw;d.querySelector('.simple-menu-close').onclick=()=>d.close();draw();if(!d.open)d.showModal();d.querySelector('.simple-menu-close').focus({preventScroll:true});d.onclose=()=>{if(opener?.isConnected)opener.focus({preventScroll:true});};}
function simpleAdminShell(){var nav=el('dashboard-nav');if(!nav)return;var box=el('simple-admin-menu');if(!box){box=document.createElement('section');box.id='simple-admin-menu';box.className='simple-menu-shell';nav.before(box);}var defs=[['data_entry','VERİ GİRİŞİ',null],['lineup','KADRO OLUŞTUR','lineup']].filter(d=>!d[2]||staffCan(d[2]));box.innerHTML='<div class="simple-mode-row"><span>YÖNETİCİ EKRANI</span><button type="button" class="simple-go-home">ANA EKRAN</button>'+ (simplePick('profile')?'<button type="button" class="simple-go-profile">OYUNCU PROFİLİM</button>':'')+'</div><nav class="simple-fast-grid" aria-label="Yönetici kısa yolları">'+defs.map(d=>'<button type="button" data-simple-open="'+d[0]+'">'+d[1]+'</button>').join('')+'</nav><button type="button" class="simple-all-sections">☰ MENÜ</button><p class="simple-menu-help">Aradığın her işlem tek menüde. Bölüm adını yazarak da bulabilirsin.</p>';
box.querySelector('.simple-go-home').onclick=simpleHome;box.querySelector('.simple-go-profile')?.addEventListener('click',()=>simpleActivate(simplePick('profile')));box.querySelectorAll('[data-simple-open]').forEach(b=>b.onclick=()=>simpleActivate(simplePick(b.dataset.simpleOpen)));box.querySelector('.simple-all-sections').onclick=e=>simpleCatalog(true,e.currentTarget);var notice=el('staff-summary');if(notice)notice.classList.toggle('simple-context-hidden',dashboardPage!=='staff');}
function simplePlayerShell(){var nav=el('player-nav');if(!nav)return;var box=el('simple-player-menu');if(!box){box=document.createElement('section');box.id='simple-player-menu';box.className='simple-menu-shell';nav.before(box);}var task=!!profileStaffData&&(profileStaffData.enabled||(profileStaffData.tasks||[]).length>0),defs=[['hub_profile','PROFİLİM','profile'],['stats','İSTATİSTİKLERİM','performance'],['hub_team','TAKIMIM','team'],['manager_messages','MESAJLARIM','messages']];if(task)defs.push(['staff_tasks','GÖREVLERİM','tasks']);var current=hubPlayerKey({dataset:{playerPage:playerDashboardPage},classList:{contains:()=>false},textContent:''});var back=nav.querySelector('.own-admin-return');box.innerHTML='<div class="simple-mode-row"><span>OYUNCU EKRANI</span>'+(back?'<button type="button" class="simple-admin-return">YÖNETİCİ EKRANIM</button>':'')+'</div><nav class="simple-player-tabs" aria-label="Oyuncu sabit menüsü">'+defs.map(d=>'<button type="button" data-simple-player="'+d[0]+'" aria-pressed="'+(current===d[2])+'">'+d[1]+'</button>').join('')+'</nav><button type="button" class="simple-all-sections">☰ MENÜ</button>';box.querySelectorAll('[data-simple-player]').forEach(b=>b.onclick=()=>setPlayerPage(b.dataset.simplePlayer));box.querySelector('.simple-admin-return')?.addEventListener('click',()=>back.click());box.querySelector('.simple-all-sections').onclick=e=>simpleCatalog(false,e.currentTarget);
nav.classList.add('club-submenu','simple-player-submenu');nav.querySelectorAll('button').forEach(b=>{var key=hubPlayerKey(b);b.classList.toggle('simple-choice-hidden',key!==current||key==='mode');b.classList.remove('hub-menu-hidden');});}
hubMakeBar=function(admin){if(admin)simpleAdminShell();else simplePlayerShell();};hubFilter=function(admin){if(admin)simpleAdminShell();else simplePlayerShell();};hubQuickActions=function(){};
var simpleAdminBase=loadAdmin;loadAdmin=async function(){await simpleAdminBase();simpleAdminShell();var d=el('simple-catalog');if(d?.open&&d.dataset.admin==='true')d._refresh?.();};var simplePlayerBase=loadPlayer;loadPlayer=async function(id){await simplePlayerBase(id);simplePlayerShell();};
var simpleStyle=document.createElement('style');simpleStyle.id='single-searchable-menu-20261022';simpleStyle.textContent=
'html body #admin-menu-groups,html body #player-menu-groups,html body #admin-quick-actions,html body #admin-menu-more,html body #dashboard-nav{display:none!important}.simple-context-hidden{display:none!important}.simple-menu-shell{margin:18px 0;padding:16px;border:1px solid #9a94bc;border-radius:18px;background:linear-gradient(130deg,#e8edfa,#ece5f6);box-shadow:0 5px 18px #25365a12}.simple-mode-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:13px}.simple-mode-row>span{font-size:11px;font-weight:800;color:#464466;flex:1 1 140px;letter-spacing:.04em}.simple-mode-row button{padding:9px 12px!important;border:1px solid #8b82b0!important;border-radius:9px!important;background:#34395c!important;color:#fff!important;-webkit-text-fill-color:#fff!important;font-size:10px!important;font-weight:800!important;min-height:38px;white-space:normal}.simple-fast-grid,.simple-player-tabs{display:grid!important;grid-template-columns:repeat(4,minmax(0,1fr));gap:9px!important;margin:0!important;padding:0!important;border:0!important;background:none!important}.simple-fast-grid button,.simple-player-tabs button{display:block;min-width:0;min-height:55px;padding:13px 10px!important;background:linear-gradient(125deg,#284e7a,#59417f)!important;color:#fff!important;-webkit-text-fill-color:#fff!important;border:1px solid #9a8bbb!important;border-radius:12px!important;font:inherit;font-size:12px!important;font-weight:800!important;line-height:1.5;white-space:normal!important;word-break:normal!important;text-align:center;box-shadow:none!important}.simple-player-tabs button[aria-pressed=true]{background:linear-gradient(125deg,#66418f,#286e83)!important;border-color:#aecbf0!important;box-shadow:inset 0 -3px #aecbf0!important}.simple-menu-shell>.simple-all-sections{display:block;width:100%;margin-top:11px;padding:13px!important;min-height:48px;border:1px solid #7c7caa!important;border-radius:12px;background:linear-gradient(125deg,#183956,#3f3267)!important;color:#fff!important;-webkit-text-fill-color:#fff!important;font:inherit;font-size:13px!important;font-weight:800!important;line-height:1.5;white-space:normal!important}.simple-menu-help{font-size:11px;color:#4e5574;margin:11px 0 0;line-height:1.6;text-transform:none}.simple-catalog{box-sizing:border-box;width:min(94vw,730px);max-height:88dvh;overflow:auto;padding:22px;border:1px solid #9d89bc;border-radius:20px;background:#eeeafa;color:#253a60}.simple-catalog::backdrop{background:#0b1529b8}.simple-catalog-head{display:flex;justify-content:space-between;gap:12px;align-items:center}.simple-catalog h2{font-size:20px;color:#2d3b65;margin:0}.simple-catalog p{line-height:1.6;font-size:13px}.simple-catalog label{display:grid;gap:8px;margin:16px 0;font-size:12px;font-weight:800}.simple-catalog input{box-sizing:border-box;width:100%;padding:13px;border:1px solid #9b8ab7;border-radius:10px;background:#fff;color:#253a60;-webkit-text-fill-color:#253a60;font:inherit;font-size:15px}.simple-catalog-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}.simple-catalog-list button{display:flex;align-items:center;justify-content:space-between;gap:10px;text-align:left;min-height:52px;padding:13px!important;border:1px solid #9a8cba!important;border-radius:11px!important;background:linear-gradient(125deg,#284e7a,#59417f)!important;color:white!important;-webkit-text-fill-color:white!important;white-space:normal!important;word-break:normal!important;font:inherit;font-size:12px!important;font-weight:800!important;line-height:1.5}.simple-catalog-list button *{color:white!important;-webkit-text-fill-color:white!important}.simple-menu-close{flex-shrink:0;padding:10px 12px;border:1px solid #9c8db6;border-radius:10px;background:#353653;color:white;-webkit-text-fill-color:white;font-weight:800;font-size:11px;min-height:40px}.simple-player-submenu .simple-choice-hidden,.simple-player-submenu .own-admin-return{display:none!important}.simple-menu-shell button:focus-visible,.simple-catalog button:focus-visible{outline:3px solid #c29aee;outline-offset:3px}html[data-theme=dark] .simple-menu-shell{background:linear-gradient(130deg,#1c2b44,#302641)!important;border-color:#8f7fa7}html[data-theme=dark] .simple-mode-row>span,html[data-theme=dark] .simple-menu-help{color:#f0e8ff!important}html[data-theme=dark] .simple-catalog{background:#24253f!important;color:#f3edff!important;border-color:#a08bb8}html[data-theme=dark] .simple-catalog :is(h2,p,label){color:#f3edff!important}html[data-theme=dark] .simple-catalog input{background:#14243b!important;color:#f3edff!important;-webkit-text-fill-color:#f3edff!important;border-color:#9c8eb6}html[data-theme=dark] .simple-catalog-list button{background:linear-gradient(125deg,#263c5c,#49365f)!important;border-color:#a18cb5!important}@media(max-width:600px){.simple-menu-shell{padding:12px}.simple-fast-grid,.simple-player-tabs{grid-template-columns:repeat(2,minmax(0,1fr))}.simple-fast-grid button,.simple-player-tabs button{min-height:50px;font-size:12px!important}.simple-player-tabs button:last-child:nth-child(odd){grid-column:1/-1}.simple-catalog{padding:17px}.simple-catalog-list{grid-template-columns:1fr}.simple-catalog-head h2{font-size:18px}.simple-mode-row>span{flex-basis:100%}}';document.head.appendChild(simpleStyle);

// Account-private shortcuts and reminders; server RLS enforces owner scope.
(function(){
var state=null,uid=null,loading=null,generation=0,saving=false,summaryBusy=false,summaryStamp=0,summarySeason='',summaryData=null;
function today(){return new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Istanbul',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());}
function plusDay(day,n){var d=new Date(day+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);}
function rows(){return simpleNative(true).filter(b=>!b.classList.contains('own-profile-launch')).map(b=>({b,key:b.dataset.page?'page:'+b.dataset.page:b.dataset.clubTool?'tool:'+b.dataset.clubTool:b.dataset.directory?'directory:'+b.dataset.directory:b.classList.contains('leave-nav')?'leave':b.classList.contains('archive-nav')?'archive':null})).filter(r=>r.key);}
function find(key){return rows().find(r=>r.key===key)?.b;}
function defaults(){return ['tool:match','page:lineups','page:roster','page:messages'].filter(k=>find(k));}
function status(text){var n=el('personal-work-status');if(n)n.textContent=text;}
async function load(force){if(loading)return loading;if(state&&!force)return state;var gen=generation;loading=(async()=>{var auth=await supabase.auth.getUser();if(auth.error||!auth.data.user)throw Error('Oturumunu kontrol et.');var user=auth.data.user.id;var q=await supabase.from('club_personal_workspace').select('*').eq('user_id',user).maybeSingle();if(q.error)throw q.error;if(gen!==generation)return null;uid=user;state=q.data||{payload:{pins:null,reminders:[]},revision:0};return state;})().finally(()=>{loading=null;});return loading;}
async function save(next){if(saving)throw Error('Önceki kaydın tamamlanmasını bekle.');saving=true;try{await load();var gen=generation,owner=uid,old=state.revision,q;if(!old){q=await supabase.from('club_personal_workspace').insert({user_id:owner,payload:next,revision:1}).select('*').single();}else{q=await supabase.from('club_personal_workspace').update({payload:next,revision:old+1,updated_at:new Date().toISOString()}).eq('user_id',owner).eq('revision',old).select('*').maybeSingle();}if(q.error||!q.data){await load(true);throw Error(q.error?.code==='23505'||!q.error?'Başka bir ekran bu alanı güncelledi. Son kayıt yüklendi; işlemini tekrar dene.':'Kaydedilemedi. Bağlantını kontrol edip tekrar dene.');}if(gen!==generation)throw Error('Oturum değişti; ekranı yenile.');state=q.data;renderPins();renderHome();return state;}finally{saving=false;}}
function payload(){return JSON.parse(JSON.stringify(state?.payload||{pins:null,reminders:[]}));}
function dialog(title,body){var old=el('personal-dialog');if(old?.open)return null;old?.remove();var d=document.createElement('dialog');d.id='personal-dialog';d.className='personal-dialog';d.innerHTML='<header><h2 tabindex="-1">'+safe(title)+'</h2><button type="button" data-close>KAPAT ×</button></header>'+body+'<p class="personal-feedback" role="status"></p>';document.body.appendChild(d);d.querySelector('[data-close]').onclick=()=>d.close();d.showModal();d.querySelector('h2').focus({preventScroll:true});return d;}
function renderPins(){var box=el('simple-admin-menu');if(!box||!state)return;var home=el('personal-home');if(!home)return;var extra=home.querySelector('.personal-extra-pins');if(!extra){extra=document.createElement('details');extra.className='personal-extra-pins';extra.innerHTML='<summary>KİŞİSEL KISA YOLLARIM</summary><nav class="personal-pin-grid"></nav>';home.appendChild(extra);}var grid=extra.querySelector('nav');box=extra;var keys=Array.isArray(state.payload.pins)?state.payload.pins:defaults();grid.innerHTML=keys.map(key=>{var b=find(key);return b?'<button type="button" data-personal-pin="'+safe(key)+'">'+safe(b.textContent.replace(/ · \d+ YENİ$/,'').trim())+'</button>':'';}).join('')||'<p>Henüz kısa yol seçmedin. DÜZENLE ile ekleyebilirsin.</p>';grid.querySelectorAll('[data-personal-pin]').forEach(b=>b.onclick=()=>simpleActivate(find(b.dataset.personalPin)));var edit=box.querySelector('.personal-pin-edit');if(!edit){edit=document.createElement('button');edit.type='button';edit.className='personal-pin-edit';edit.textContent='☆ KISA YOLLARIMI DÜZENLE';grid.after(edit);}edit.onclick=pinDialog;}
async function pinDialog(){try{await load();var all=rows(),selected=Array.isArray(state.payload.pins)?state.payload.pins.slice():defaults(),d=dialog('KISA YOLLARIM','<p>En fazla 8 bölüm seç. Seçim sırası ana ekrandaki sıradır. Yalnız hesabın için kaydedilir.</p><label>BÖLÜM ARA<input type="search" class="pin-search" placeholder="Bölüm adı"></label><div class="pin-options"></div><p class="pin-count" role="status"></p><button type="button" class="pin-reset">ÖNERİLENLERE DÖN</button><button type="button" class="pin-save">KISA YOLLARI KAYDET</button>');if(!d)return;function draw(){var q=d.querySelector('input').value.toLocaleLowerCase('tr-TR');d.querySelector('.pin-options').innerHTML=all.filter(r=>r.b.textContent.toLocaleLowerCase('tr-TR').includes(q)).map(r=>'<label><input type="checkbox" data-key="'+safe(r.key)+'" '+(selected.includes(r.key)?'checked':'')+'><span>'+safe(r.b.textContent.trim())+'</span></label>').join('');d.querySelector('.pin-count').textContent=selected.length+' / 8 SEÇİLDİ';d.querySelectorAll('[data-key]').forEach(c=>c.onchange=()=>{if(c.checked&&selected.length>=8){c.checked=false;d.querySelector('.personal-feedback').textContent='En fazla 8 kısa yol seçebilirsin.';return;}selected=c.checked?selected.concat(c.dataset.key):selected.filter(k=>k!==c.dataset.key);draw();});}d.querySelector('input').oninput=draw;d.querySelector('.pin-reset').onclick=()=>{selected=defaults();draw();};d.querySelector('.pin-save').onclick=async e=>{e.currentTarget.disabled=true;try{var next=payload();next.pins=selected;await save(next);d.close();status('Kısa yolların hesabına kaydedildi.');}catch(err){d.querySelector('.personal-feedback').textContent=err.message;e.target.disabled=false;}};draw();}catch(e){status(e.message);}}
function people(){return Array.from(document.querySelectorAll('.player-edit')).map(f=>({id:f.dataset.id,name:f.querySelector('[name=full_name]')?.value||''}));}
function reminderDialog(item,context){var p=people(),v=item||{},ctx=context||{},d=dialog(item?'HATIRLATMAYI DÜZENLE':'KİŞİSEL HATIRLATMA EKLE','<p>Yalnız sen görürsün. Oyuncuya mesaj veya bildirim gönderilmez.</p><form><label>NOT<textarea name="note" rows="3" maxlength="1000" required placeholder="Örn. Cuma puanını kontrol et">'+safe(v.note||'')+'</textarea></label><label>HATIRLATMA TARİHİ<input name="due" type="date" required value="'+safe(v.due||today())+'"></label><label>OYUNCU (İSTEĞE BAĞLI)<select name="player"><option value="">OYUNCU SEÇMEDEN DEVAM ET</option>'+p.map(x=>'<option value="'+safe(x.id)+'" '+((v.player_id||ctx.player_id)===x.id?'selected':'')+'>'+safe(x.name)+'</option>').join('')+'</select></label><label>İLGİLİ KAYIT / AÇIKLAMA (İSTEĞE BAĞLI)<input name="record" maxlength="200" placeholder="Örn. 4. hafta maç kaydı" value="'+safe(v.record||ctx.record||'')+'"></label><button type="submit">HATIRLATMAYI KAYDET</button></form>');if(!d)return;d.querySelector('form').onsubmit=async e=>{e.preventDefault();var f=e.target,b=f.querySelector('button'),note=f.elements.note.value.trim(),date=f.elements.due.value;if(!note||!/^\d{4}-\d{2}-\d{2}$/.test(date))return;b.disabled=true;try{await load();var next=payload(),items=next.reminders||[];if(!item&&items.length>=500)throw Error('500 hatırlatma sınırına ulaştın.');var player=p.find(x=>x.id===f.elements.player.value),row={...v,id:v.id||crypto.randomUUID(),note,due:date,player_id:player?.id||null,player_name:player?.name||'',record:f.elements.record.value.trim(),page:v.page||ctx.page||dashboardPage,status:v.status||'open',deleted:false,created_at:v.created_at||new Date().toISOString(),updated_at:new Date().toISOString()};next.reminders=item?items.map(x=>x.id===v.id?row:x):items.concat(row);await save(next);d.close();status('Hatırlatma hesabına kaydedildi.');}catch(err){d.querySelector('.personal-feedback').textContent=err.message;b.disabled=false;}};}
function openReminderTarget(r){if(r.player_id){var b=simplePick('roster');if(!simpleActivate(b))return;var f=Array.from(document.querySelectorAll('.player-edit')).find(f=>f.dataset.id===r.player_id);if(f)openPlayerEditor(r.player_id);else status('Oyuncu artık aktif listede değil.');}else if(r.page){simpleActivate(find('page:'+r.page));}}
async function changeReminder(id,action){try{await load();var next=payload(),r=(next.reminders||[]).find(x=>x.id===id);if(!r)return;if(action==='edit'){reminderDialog(r);return;}if(action==='open'){openReminderTarget(r);return;}if(action==='done')r.status='done';if(action==='reopen')r.status='open';if(action==='tomorrow'){r.due=plusDay(today(),1);r.status='open';}if(action==='remove')r.deleted=true;if(action==='restore')r.deleted=false;r.updated_at=new Date().toISOString();await save(next);status('Hatırlatma güncellendi.');}catch(e){status(e.message);}}
function renderReminders(){var box=el('personal-reminder-list');if(!box||!state)return;var parent=el('personal-home'),filter=parent.querySelector('.reminder-filter').value,q=parent.querySelector('.reminder-search').value.trim().toLocaleLowerCase('tr-TR'),day=today(),all=state.payload.reminders||[],list=all.filter(r=>(filter==='deleted'?r.deleted:!r.deleted&&(filter==='all'||filter==='done'&&r.status==='done'||filter==='open'&&r.status!=='done'||filter==='due'&&r.status!=='done'&&r.due<=day))&&(r.note+' '+r.player_name+' '+r.record).toLocaleLowerCase('tr-TR').includes(q)).sort((a,b)=>a.due.localeCompare(b.due));parent.querySelector('.reminder-count').textContent=all.filter(r=>!r.deleted&&r.status!=='done'&&r.due<=day).length+' HATIRLATMA BUGÜN / GECİKMİŞ';box.innerHTML=list.map(r=>'<article><strong>'+safe(clubDate(r.due))+' · '+(r.status==='done'?'TAMAMLANDI':r.due<day?'GECİKMİŞ':r.due===day?'BUGÜN':'PLANLANDI')+'</strong><p>'+safe(r.note)+'</p>'+(r.player_name||r.record?'<small>'+safe([r.player_name,r.record].filter(Boolean).join(' · '))+'</small>':'')+'<div class="personal-actions">'+(r.deleted?'<button data-action="restore">GERİ YÜKLE</button>':'<button data-action="'+(r.status==='done'?'reopen':'done')+'">'+(r.status==='done'?'YENİDEN AÇ':'TAMAMLA')+'</button><button data-action="tomorrow">YARINA ERTELE</button><button data-action="edit">DÜZENLE</button>'+(r.player_id||r.page&&find('page:'+r.page)?'<button data-action="open">İLGİLİ YERİ AÇ</button>':'')+'<button data-action="remove">SİL</button>')+'</div></article>').join('')||'<p>Bu filtreye uygun hatırlatma yok.</p>';box.querySelectorAll('article').forEach((a,i)=>a.querySelectorAll('[data-action]').forEach(b=>b.onclick=async()=>{b.disabled=true;await changeReminder(list[i].id,b.dataset.action);if(b.isConnected)b.disabled=false;}));}
function renderHome(){var root=el('personal-workspace-dialog')?.querySelector('[data-workspace]');if(!root)return;var box=el('personal-home');if(!box){box=document.createElement('section');box.id='personal-home';box.className='personal-work';root.prepend(box);box.innerHTML='<h3>KİŞİSEL ÇALIŞMA ALANIM</h3><p class="personal-private">Hesabına özel · Oyuncular görmez</p><section hidden><h4>BU HAFTANIN ÖZETİ</h4><p class="personal-week"></p><div class="personal-summary" aria-live="polite">Yükleniyor…</div><button type="button" class="personal-refresh">ÖZETİ YENİLE</button></section><section><h3>KİŞİSEL HATIRLATMALARIM</h3><p class="reminder-count" role="status"></p><button type="button" class="personal-add">+ HATIRLATMA EKLE</button><div class="personal-filters"><label>GÖSTER<select class="reminder-filter"><option value="due">BUGÜN / GECİKMİŞ</option><option value="open">TÜM BEKLEYENLER</option><option value="all">TÜM AKTİF KAYITLAR</option><option value="done">TAMAMLANANLAR</option><option value="deleted">SİLİNENLER</option></select></label><label>HATIRLATMADA ARA<input type="search" class="reminder-search" placeholder="Not veya oyuncu adı"></label></div><div id="personal-reminder-list"></div></section><p id="personal-work-status" role="status"></p>';box.querySelector('.personal-add').onclick=()=>reminderDialog(null,{page:'hub_home'});box.querySelector('.personal-refresh').onclick=()=>refreshSummary(true);box.querySelectorAll('.personal-filters input,.personal-filters select').forEach(n=>n.oninput=renderReminders);}renderReminders();drawSummary();renderPins();renderChecklists();}
async function refreshSummary(force){if(summaryBusy||!force&&summaryStamp>Date.now()-60000&&summarySeason===selectedSeason)return;summaryBusy=true;var season=selectedSeason,gen=generation;try{var tasks=staffCan('roster')||staffState?supabase.rpc('club_staff',{p_action:'list'}):Promise.resolve({error:true}),messages=staffCan('messages')?supabase.rpc('club_messages',{p_action:'badge'}):Promise.resolve({error:true});var players=(async()=>{if(!staffCan('statistics'))return {error:true};var all=[];for(var i=0;;i++){var r=await supabase.from('players').select('id,full_name,player_season_stats(season,matches,manager_rating)').is('archived_at',null).order('id').range(i*500,i*500+499);if(r.error)return r;all.push(...r.data);if(r.data.length<500)return {data:all};}})();var results=await Promise.all([tasks,messages,players,staffCan('statistics')?fetchClubOverview():null]);if(gen!==generation||season!==selectedSeason)return;var t=results[0],m=results[1],p=results[2];summaryData={tasks:t.error?null:(t.data.tasks||[]),unread:m.error?null:Number(m.data.unread)||0,missing:p.error?null:missingRatingRows(p.data,season).length};summaryStamp=Date.now();summarySeason=season;drawSummary();}catch(e){status('Özet alınamadı. ÖZETİ YENİLE ile tekrar dene.');}finally{summaryBusy=false;}}
function drawSummary(){var box=el('personal-home');if(!box)return;var day=today(),weekday=new Date(day+'T12:00:00Z').getUTCDay(),start=plusDay(day,-((weekday+6)%7)),end=plusDay(start,6);var weekNode=box.querySelector('.personal-week'),weekText=clubDate(start)+' – '+clubDate(end)+' · '+selectedSeason+' · Türkiye saati';if(weekNode.textContent!==weekText)weekNode.textContent=weekText;var area=box.querySelector('.personal-summary');if(!summaryData){area.textContent='Özet yükleniyor…';return;}var t=summaryData.tasks,pending=t?.filter(x=>['pending','working','returned'].includes(x.status)).length,review=t?.filter(x=>x.status==='submitted').length,newWeek=t?.filter(x=>x.created_at&&x.created_at.slice(0,10)>=start&&x.created_at.slice(0,10)<=end).length;var defs=[['BEKLEYEN GÖREVLER',pending,'staff'],['ONAY BEKLEYEN',review,'staff'],['OKUNMAMIŞ MESAJLAR',summaryData.unread,'messages'],['EKSİK OYUNCU PUANI',summaryData.missing,'missing_ratings']];var signature=JSON.stringify([start,end,selectedSeason,defs,newWeek,defs.map(x=>!!find('page:'+x[2]))]);if(area.dataset.renderSignature===signature)return;area.dataset.renderSignature=signature;area.innerHTML=defs.map(x=>'<button type="button" data-summary-page="'+x[2]+'" '+(!find('page:'+x[2])?'disabled':'')+'><span>'+x[0]+'</span><strong>'+(x[1]==null?'—':x[1])+'</strong><small>'+(x[1]==null?'YETKİ YOK / ALINAMADI':'LİSTEYİ AÇ')+'</small></button>').join('')+'<p>Bu hafta verilen görev: '+(newWeek==null?'—':newWeek)+'. Bekleyen sayıları önceki haftalardan kalanları da içerir. '+new Date(summaryStamp).toLocaleTimeString('tr-TR',{timeZone:'Europe/Istanbul',hour:'2-digit',minute:'2-digit'})+' itibarıyla.</p>';area.querySelectorAll('[data-summary-page]').forEach(b=>b.onclick=()=>simpleActivate(find('page:'+b.dataset.summaryPage)));}

function renderChecklists(){var home=el('personal-home');if(!home||!state)return;var box=home.querySelector('.match-checklists');if(!box){box=document.createElement('details');box.className='match-checklists';box.innerHTML='<summary>MAÇ SONRASI KONTROL LİSTEM</summary><p>Hesabına özel kontrol notudur. İşaretlemek puanları, golleri veya kadroyu değiştirmez; arşiv işlemi yapmaz.</p><button type="button" class="check-new">+ MAÇ KONTROLÜ EKLE</button><label>GÖSTER<select class="check-filter"><option value="open">BEKLEYENLER</option><option value="all">TÜMÜ</option><option value="done">TAMAMLANANLAR</option><option value="deleted">SİLİNENLER</option></select></label><div class="check-list"></div><p class="check-status" role="status"></p>';home.appendChild(box);box.querySelector('.check-new').onclick=()=>checkEditor();box.querySelector('select').onchange=renderChecklists;}
var filter=box.querySelector('select').value,rows=(state.payload.checklists||[]).filter(r=>r.season===selectedSeason&&(filter==='deleted'?r.deleted:!r.deleted&&(filter==='all'||filter==='done'&&r.items.every(Boolean)||filter==='open'&&!r.items.every(Boolean)))).sort((a,b)=>b.date.localeCompare(a.date));box.querySelector('.check-list').innerHTML=rows.map(r=>'<article><h4>'+safe(r.title)+'</h4><p>'+safe(clubDate(r.date))+' · '+safe(r.season)+' · '+r.items.filter(Boolean).length+' / 3 TAMAM</p>'+['Puanlar girildi','Goller / asistler kontrol edildi','Kadro arşivlendi'].map((t,i)=>'<label class="check-item"><input type="checkbox" data-check-index="'+i+'" '+(r.items[i]?'checked':'')+' '+(r.deleted?'disabled':'')+'><span>'+t+'</span></label>').join('')+'<div class="personal-actions">'+(r.deleted?'<button data-check-action="restore">GERİ AL</button>':'<button data-check-action="edit">DÜZENLE</button><button data-check-action="remove">SİL</button>')+'</div></article>').join('')||'<p>Bu sezonda bu filtreye uygun kontrol listesi yok.</p>';box.querySelectorAll('article').forEach((a,i)=>{a.querySelectorAll('[data-check-index]').forEach(c=>c.onchange=()=>checkChange(rows[i].id,'toggle',Number(c.dataset.checkIndex)));a.querySelectorAll('[data-check-action]').forEach(b=>b.onclick=()=>checkChange(rows[i].id,b.dataset.checkAction));});}
function checkEditor(row){var v=row||{},d=dialog(row?'MAÇ KONTROLÜNÜ DÜZENLE':'MAÇ SONRASI KONTROL EKLE','<form><label>MAÇ / KONTROL BAŞLIĞI<input name="title" maxlength="120" required value="'+safe(v.title||'')+'" placeholder="Örn. 4. hafta maçı"></label><label>MAÇ TARİHİ<input type="date" name="date" value="'+safe(v.date||today())+'" required></label><p>'+safe(v.season||selectedSeason)+' · İşaretler yalnız kişisel takip içindir.</p><button type="submit">KAYDET</button></form>');if(!d)return;d.querySelector('form').onsubmit=async e=>{e.preventDefault();var f=e.target,title=f.elements.title.value.trim();if(!title)return;var b=f.querySelector('button');b.disabled=true;try{var next=payload(),all=next.checklists||[];if(!row&&all.length>=300)throw Error('En fazla 300 kontrol listesi saklanabilir.');var x={...v,id:v.id||crypto.randomUUID(),title,date:f.elements.date.value,season:v.season||selectedSeason,items:v.items||[false,false,false],deleted:false,updated_at:new Date().toISOString()};next.checklists=row?all.map(r=>r.id===v.id?x:r):all.concat(x);await save(next);d.close();renderChecklists();}catch(e){d.querySelector('.personal-feedback').textContent=e.message;b.disabled=false;}};}
async function checkChange(id,action,index){var box=el('personal-home')?.querySelector('.match-checklists'),next=payload(),r=(next.checklists||[]).find(x=>x.id===id);if(!r)return;if(action==='edit'){checkEditor(r);return;}if(saving){box.querySelector('.check-status').textContent='Önceki kaydın tamamlanmasını bekle.';renderChecklists();return;}if(action==='toggle')r.items[index]=!r.items[index];if(action==='remove')r.deleted=true;if(action==='restore')r.deleted=false;r.updated_at=new Date().toISOString();box.querySelectorAll('button,input').forEach(x=>x.disabled=true);try{await save(next);renderChecklists();el('personal-home').querySelector('.check-status').textContent='✓ Kaydedildi';}catch(e){renderChecklists();el('personal-home').querySelector('.check-status').textContent=e.message;}finally{renderChecklists();}}

// Kişisel hatırlatmalar bildirim zilinde gösterilir.
function addContextButtons(){}
async function setup(){}
var shellBase=simpleAdminShell;simpleAdminShell=function(){shellBase();if(state){renderPins();renderHome();addContextButtons();}};
var base=loadAdmin;loadAdmin=async function(){await base();await setup();};
var showBase=show;show=function(id){if(id==='login-view'){generation++;state=null;uid=null;summaryData=null;summaryStamp=0;el('personal-dialog')?.close();el('personal-workspace-dialog')?.close();el('personal-home')?.remove();}return showBase(id);};
// Personal workspace is refreshed when opened or explicitly requested.
var css=document.createElement('style');css.id='personal-workspace-style';css.textContent='.personal-work{padding:16px;border:1px solid #a8a3c8;border-radius:16px;background:#eef0fc;color:#203c60}.personal-work section{margin:18px 0;padding-top:12px;border-top:1px solid #b7b6cf}.personal-work h3{font-size:16px!important;margin:8px 0}.personal-private,.personal-week{font-size:12px!important}.personal-work button,.personal-dialog button,.personal-player-reminder{background:linear-gradient(120deg,#294f7a,#60458d)!important;color:#fff!important;-webkit-text-fill-color:#fff!important;border:1px solid #9283b1!important;border-radius:10px;padding:12px!important;min-height:44px;font-size:12px!important;line-height:1.5!important}.personal-summary{display:grid;grid-template-columns:1fr 1fr;gap:10px}.personal-summary button{display:grid;text-align:left;gap:5px}.personal-summary strong{font-size:26px!important;color:#fff!important;-webkit-text-fill-color:#fff!important}.personal-summary p{grid-column:1/-1;font-size:12px!important}.personal-filters{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:12px 0}.personal-work label,.personal-dialog label{display:grid;gap:6px;font-size:12px}.personal-work input,.personal-work select,.personal-dialog input:not([type=checkbox]),.personal-dialog select,.personal-dialog textarea{box-sizing:border-box;width:100%;min-width:0;font-size:16px!important;background:#fff!important;color:#1d3455!important;-webkit-text-fill-color:#1d3455!important;border:1px solid #9b9bb8!important;border-radius:9px;padding:10px!important}.personal-actions{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}#personal-reminder-list article{padding:14px;margin:12px 0;border:1px solid #aaa5c5;border-radius:12px;background:#fff}#personal-reminder-list p{white-space:pre-wrap;overflow-wrap:anywhere}.personal-dialog{box-sizing:border-box;width:min(94vw,650px);max-height:88dvh;overflow:auto;background:#eef0fc;color:#203c60;border:1px solid #8e7bad;border-radius:16px;padding:20px}.personal-dialog::backdrop{background:#091429aa}.personal-dialog header{display:flex;align-items:center;gap:12px;justify-content:space-between}.personal-dialog h2{font-size:18px!important;margin:0}.personal-dialog form{display:grid;gap:14px}.personal-dialog p{font-size:13px;line-height:1.6}.pin-options{display:grid;gap:8px;margin:14px 0;max-height:40dvh;overflow:auto}.pin-options label{display:flex;align-items:center;padding:10px;border:1px solid #aaa5c5;border-radius:9px;gap:12px}.pin-options input{width:20px;height:20px;flex:none}.personal-pin-edit,.personal-context-add{margin-top:8px!important;min-height:44px!important;font-size:12px!important}.personal-feedback,#personal-work-status{white-space:pre-wrap;font-weight:700}html[data-theme=dark] .personal-work,html[data-theme=dark] .personal-dialog{background:#20283f!important;color:#f3efff!important;border-color:#8d7eaa}html[data-theme=dark] .personal-work h3,html[data-theme=dark] .personal-work p,html[data-theme=dark] .personal-work label,html[data-theme=dark] .personal-work strong,html[data-theme=dark] .personal-work small,html[data-theme=dark] .personal-dialog h2,html[data-theme=dark] .personal-dialog p,html[data-theme=dark] .personal-dialog label,html[data-theme=dark] .personal-dialog span{color:#f3efff!important;-webkit-text-fill-color:#f3efff!important}html[data-theme=dark] #personal-reminder-list article{background:#16243a!important;border-color:#8d7eaa}html[data-theme=dark] .personal-work input,html[data-theme=dark] .personal-work select,html[data-theme=dark] .personal-dialog input:not([type=checkbox]),html[data-theme=dark] .personal-dialog select,html[data-theme=dark] .personal-dialog textarea{background:#142238!important;color:#fff!important;-webkit-text-fill-color:#fff!important;color-scheme:dark}html[data-theme=dark] .personal-work input::placeholder,html[data-theme=dark] .personal-dialog input::placeholder,html[data-theme=dark] .personal-dialog textarea::placeholder{color:#c5c4d9!important;-webkit-text-fill-color:#c5c4d9!important}@media(max-width:600px){.personal-work{padding:12px}.personal-filters{grid-template-columns:1fr}.personal-dialog{padding:16px}.personal-actions button{flex:1 1 110px}.simple-catalog{padding:16px!important;border-radius:16px!important;width:94vw!important;max-height:85dvh!important}.simple-catalog h2{font-size:18px!important}.simple-catalog>p{font-size:12px!important;line-height:1.5!important;margin:10px 0!important}.simple-catalog label{font-size:12px!important}.simple-catalog input{font-size:16px!important;padding:10px!important;min-height:44px!important}.simple-catalog-list{gap:8px!important}.simple-catalog-list button{font-size:12px!important;line-height:1.45!important;padding:12px!important;min-height:48px!important}.simple-menu-close{font-size:12px!important;padding:10px!important;min-height:44px!important}.simple-catalog-count{font-size:11px!important}}';document.head.appendChild(css);
})();

// Active recipient selection is independent from historical mailbox filters.
async function currentActivePlayers(){var all=[];for(var n=0;;n++){var r=await supabase.from('players').select('id,full_name').is('archived_at',null).is('team_left_on',null).order('id').range(n*500,n*500+499);if(r.error)throw r.error;all.push(...r.data);if(r.data.length<500)return prioritizeClubPlayers(all);}}
(function(){
function tidy(){var shell=el('simple-admin-menu');if(shell){var help=shell.querySelector('.simple-menu-help');if(help)help.hidden=true;var context=shell.querySelector('.personal-context-add');if(context){context.hidden=dashboardPage==='hub_home';context.textContent='⏰ HATIRLAT';}var all=shell.querySelector('.simple-all-sections');if(all)all.textContent='☰ MENÜ';}var home=el('admin-home-panel');if(home){home.querySelector('.hub-home-intro')?.classList.add('clean-home-duplicate');home.querySelector('.hub-quick-grid')?.classList.add('clean-home-duplicate');}document.querySelectorAll('.player-edit').forEach(f=>{var bar=f.querySelector('.clean-player-bar');if(!bar){bar=document.createElement('header');bar.className='clean-player-bar';bar.innerHTML='<div><small>DÜZENLENEN OYUNCU</small><strong></strong></div><div class="clean-save-target"></div>';f.prepend(bar);var save=f.querySelector('button[type=submit]');if(save){save.textContent='KAYDET';save.classList.add('clean-save-button');bar.querySelector('.clean-save-target').appendChild(save);}var msg=f.querySelector('.save-message');if(msg){msg.setAttribute('role','status');msg.setAttribute('aria-live','polite');bar.appendChild(msg);}f.querySelector('[name=full_name]')?.addEventListener('input',()=>{bar.querySelector('strong').textContent=f.querySelector('[name=full_name]').value;});}bar.querySelector('strong').textContent=f.querySelector('[name=full_name]')?.value||'';});}
var shell=simpleAdminShell;simpleAdminShell=function(){shell();tidy();};var own=simplePlayerShell;simplePlayerShell=function(){own();var b=el('simple-player-menu')?.querySelector('[data-simple-player=stats]');if(b)b.textContent='İSTATİSTİKLERİM';};var editor=openPlayerEditor;openPlayerEditor=function(id){editor(id);tidy();};var load=loadAdmin;loadAdmin=async function(){await load();tidy();};
var save=savePlayer;savePlayer=async function(e){if(!e.target.reportValidity()){e.preventDefault();return false;}var ok=await save(e);if(ok)e.target.querySelector('.save-message').textContent='✓ KAYDEDİLDİ';return ok;};
var css=document.createElement('style');css.id='clean-working-layout';css.textContent='html body .player-row.editing{overflow:visible!important}html body .clean-home-duplicate{display:none!important}html body #admin-home-panel{background:none!important;border:0!important;padding:0!important;box-shadow:none!important}html body .personal-work{border-radius:14px;padding:14px!important;margin:12px 0!important}html body .personal-work>h3{font-size:18px!important}.personal-work h4{font-size:12px!important;margin:10px 0}.personal-work>section{margin:12px 0!important;padding-top:10px!important}.personal-extra-pins{border-top:1px solid #9290b3;padding-top:12px}.personal-extra-pins summary{cursor:pointer;font-size:12px;font-weight:800;padding:8px}.personal-pin-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px}.clean-player-bar{position:sticky;top:8px;z-index:20;display:flex;align-items:center;flex-wrap:wrap;gap:12px;padding:12px!important;margin:0 0 16px!important;border:1px solid #8b7eaa!important;border-radius:12px;background:#e6eaf9!important;box-shadow:0 4px 16px #10243c25}.clean-player-bar>div:first-child{flex:1;min-width:120px}.clean-player-bar small{display:block;font-size:10px!important;color:#4d4d74!important}.clean-player-bar strong{display:block;font-size:16px!important;line-height:1.4;color:#203958!important;overflow-wrap:anywhere}.clean-player-bar .save-message{flex:1 0 100%;font-size:12px!important;margin:0!important;line-height:1.5}.clean-player-bar button.clean-save-button{margin:0!important;min-height:44px!important;padding:11px 20px!important;background:#285a78!important;color:#fff!important;-webkit-text-fill-color:#fff!important;border:1px solid #6684a1!important;border-radius:10px!important;font-size:13px!important;font-weight:800!important}.clean-player-bar .save-message:empty{display:none}.simple-menu-shell>.simple-all-sections{width:auto!important;display:inline-block!important;min-height:44px!important;padding:10px 18px!important;font-size:12px!important}.simple-mode-row{margin-bottom:10px!important}.simple-fast-grid button,.simple-player-tabs button{min-height:48px!important;padding:11px 8px!important}.simple-catalog{max-height:85dvh!important}.simple-catalog-head{position:sticky;top:-17px;background:inherit;z-index:2;padding:6px 0}.simple-catalog>p:not(.simple-catalog-count):not(.simple-catalog-message){font-size:12px!important}.simple-catalog input{font-size:16px!important}.personal-dialog button[type=submit],.personal-dialog .pin-save{position:sticky;bottom:0;margin-top:8px;width:100%}.clean-save-target{flex-shrink:0}html[data-theme=dark] .clean-player-bar{background:#202d44!important;border-color:#9986b5!important}html[data-theme=dark] .clean-player-bar strong,html[data-theme=dark] .clean-player-bar small,html[data-theme=dark] .clean-player-bar .save-message,html[data-theme=dark] .personal-work h4{color:#f4efff!important;-webkit-text-fill-color:#f4efff!important}html[data-theme=dark] .simple-catalog-head{background:#24253f!important}@media(max-width:600px){.clean-player-bar{top:4px;padding:10px!important;gap:8px}.clean-player-bar strong{font-size:14px!important}.simple-menu-shell{padding:11px!important;margin:12px 0!important}.simple-fast-grid{gap:8px!important}.personal-summary button span{font-size:11px!important}.personal-summary strong{font-size:22px!important}.simple-catalog-list{grid-template-columns:1fr!important}.simple-catalog-head h2{font-size:17px!important}}';document.head.appendChild(css);
})();

// Fast player results reuse the existing admin permissions, dialogs and forms.
function fastPlayerForms(){return Array.from(document.querySelectorAll('.player-edit'));}
function fastPlayerSearch(){if(activeRole!=='admin'||el('admin-view')?.classList.contains('hidden'))return;var d=el('fast-player-dialog');if(!d){d=document.createElement('dialog');d.id='fast-player-dialog';d.className='personal-dialog';document.body.appendChild(d);}d.innerHTML='<header><h2 tabindex="-1">OYUNCU BUL</h2><button type="button" class="fast-close">KAPAT ×</button></header><label>AD / FORMA NUMARASI<input type="search" placeholder="Örn. İhsan" autocomplete="off"></label><p class="fast-count" role="status"></p><div class="fast-results"></div><p class="fast-feedback" role="status"></p>';function draw(){var norm=x=>String(x||'').toLocaleLowerCase('tr-TR').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i'),q=norm(d.querySelector('input').value.trim()),rows=fastPlayerForms().filter(f=>norm(f.querySelector('[name=full_name]')?.value+' '+f.querySelector('[name=jersey_number]')?.value).includes(q));d.querySelector('.fast-count').textContent=rows.length+' AKTİF OYUNCU';d.querySelector('.fast-results').innerHTML=rows.slice(0,50).map(f=>'<article><h3>'+safe(f.querySelector('[name=full_name]').value)+'</h3><small>FORMA '+safe(f.querySelector('[name=jersey_number]').value||'—')+' · '+safe(f.querySelector('[name=position]').value||'—')+'</small><div class="personal-actions"><button data-fast="profile" data-id="'+safe(f.dataset.id)+'">PROFİL</button><button data-fast="stats" data-id="'+safe(f.dataset.id)+'">İSTATİSTİK</button>'+(staffCan('messages')?'<button data-fast="message" data-id="'+safe(f.dataset.id)+'">MESAJ</button>':'')+'</div></article>').join('')||'<p>Oyuncu bulunamadı. Silinen oyuncular ayrı bölümdedir.</p>';d.querySelectorAll('[data-fast]').forEach(b=>b.onclick=async()=>{var id=b.dataset.id,kind=b.dataset.fast;if(!fastPlayerForms().some(f=>f.dataset.id===id)){d.querySelector('.fast-feedback').textContent='Oyuncu artık aktif listede değil.';return;}d.close();if(kind==='stats'){showPlayerStatistics(id);return;}if(kind==='profile'){simpleActivate(simplePick('roster'));openPlayerEditor(id);return;}if(!staffCan('messages'))return;fastMessageTarget=id;if(!simpleActivate(simplePick('messages')))fastMessageTarget=null;});}d.querySelector('input').oninput=draw;d.querySelector('.fast-close').onclick=()=>d.close();draw();d.showModal();d.querySelector('h2').focus({preventScroll:true});}
function fastPlayerInstall(){var box=el('club-search-launch');if(!box||box.querySelector('.fast-player-launch'))return;var b=document.createElement('button');b.type='button';b.className='fast-player-launch';b.textContent='⌕ OYUNCU BUL · PROFİL / İSTATİSTİK / MESAJ';b.onclick=fastPlayerSearch;box.appendChild(b);}
var fastLoad=loadAdmin;loadAdmin=async function(){await fastLoad();fastPlayerInstall();};
window.addEventListener('mksk-open-lineup-player',e=>{if(activeRole!=='admin'||el('admin-view')?.classList.contains('hidden'))return;var id=e.detail?.id;if(fastPlayerForms().some(f=>f.dataset.id===id))showPlayerStatistics(id);else alert('Bu oyuncu aktif listede değil; bilgileri açılamadı.');});
(function(){var s=document.createElement('style');s.textContent='#fast-player-dialog .fast-results{max-height:55dvh;overflow:auto}#fast-player-dialog article,.match-checklists article{padding:12px;border:1px solid #a094ba;border-radius:12px;margin:12px 0}#fast-player-dialog h3{font-size:15px!important}.fast-player-launch{width:100%;margin-top:8px;font-size:12px!important;min-height:44px}.match-checklists{border-top:1px solid #9089ad;margin-top:14px;padding-top:12px}.match-checklists summary{cursor:pointer;font-size:13px;font-weight:800;padding:8px}.match-checklists label{margin:12px 0}.match-checklists .check-item{display:flex!important;align-items:center;gap:12px;font-size:13px!important}.check-item input[type=checkbox]{width:22px;height:22px;flex:none;accent-color:#7256a5}.match-checklists article h4{font-size:14px!important}.match-checklists p{font-size:12px!important;line-height:1.6}html[data-theme=dark] #fast-player-dialog article,html[data-theme=dark] .match-checklists article{background:#19283f!important;color:#f4efff!important}html[data-theme=dark] #fast-player-dialog h3,html[data-theme=dark] #fast-player-dialog small,html[data-theme=dark] .check-item span{color:#f4efff!important;-webkit-text-fill-color:#f4efff!important}.lineup-open-players{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}.lineup-open-players button{min-height:44px;padding:10px;border:1px solid #9083b2;border-radius:9px;background:#314f7d;color:#fff;font-size:12px}.lineup-open-players p{flex-basis:100%;font-size:12px}';document.head.appendChild(s);})();

var fastMessageTarget=null,fastMessagesBase=cmMessages;cmMessages=async function(admin){var p=fastMessagesBase(admin),box=el('admin-inbox'),token=box?.dataset.cmMessageToken;await p;if(!admin||!fastMessageTarget||token!==box?.dataset.cmMessageToken)return;var f=box.querySelector('.cm-compose'),id=fastMessageTarget;if(!f)return;var o=Array.from(f.elements.player.options).find(x=>x.value===id);fastMessageTarget=null;if(!o){el('admin-message').textContent='Oyuncu mesaj alıcısı olarak yüklenemedi.';return;}f.reset();f.elements.player.value=id;f.elements.reply.value='';f.querySelector('.cm-reply-label').textContent='';f.scrollIntoView({block:'center'});f.elements.body.focus();};

// Compact identity shared by real player sessions and admin previews.
function polishPlayerHeader(p){var w=el('player-name')?.closest('.welcome');if(!w)return;let copy=w.querySelector('.player-identity-copy');if(!copy){copy=document.createElement('div');copy.className='player-identity-copy';var eye=w.querySelector('.eyebrow');if(eye)copy.appendChild(eye);copy.appendChild(el('player-name'));w.prepend(copy);}let meta=w.querySelector('.player-identity-meta');if(!meta){meta=document.createElement('p');meta.className='player-identity-meta';copy.appendChild(meta);}if(p)meta.textContent='FORMA '+(p.jersey_number??'—')+' · '+(p.position||'MEVKİ BELİRTİLMEDİ');let logo=w.querySelector('.player-identity-logo');if(!logo){logo=document.createElement('img');logo.className='player-identity-logo';logo.src='güncel logo.jfif';logo.alt='MKSK kulüp logosu';logo.width=88;logo.height=88;w.appendChild(logo);}let phone=w.querySelector('.phone-help-launch')||el('player-phone-tools')?.querySelector('.phone-help-launch');if(phone){let row=el('player-phone-tools');if(!row){row=document.createElement('div');row.id='player-phone-tools';}row.appendChild(phone);var menu=el('simple-player-menu');(menu||w).after(row);}}
var identityPlayerShell=simplePlayerShell;simplePlayerShell=function(){identityPlayerShell();polishPlayerHeader();var row=el('simple-player-menu')?.querySelector('.simple-mode-row'),label=row?.querySelector('span');if(label){var b=document.createElement('button');b.type='button';b.className='simple-lineup-duty';b.textContent='KADRO GÖREVİM';b.setAttribute('aria-pressed',String(playerDashboardPage==='my_lineup'));b.onclick=()=>setPlayerPage('my_lineup');label.replaceWith(b);}};
(function(){var s=document.createElement('style');s.textContent='#player-view .welcome{display:grid!important;grid-template-columns:minmax(0,1fr) clamp(64px,20vw,96px);align-items:center;gap:14px;padding:18px!important}.player-identity-copy{min-width:0}#player-name{font-size:clamp(20px,5vw,30px)!important;margin:8px 0!important;overflow-wrap:normal!important;word-break:normal!important}.player-identity-meta{font-size:13px!important;font-weight:750;line-height:1.6;margin:6px 0!important;color:#23416b!important}.player-identity-logo{width:100%;height:auto;max-width:96px;aspect-ratio:1;object-fit:contain;border-radius:50%;background:#fff;padding:4px;box-sizing:border-box}#player-phone-tools{display:flex;justify-content:flex-end;margin:8px 0 16px}#player-phone-tools .phone-help-launch{font-size:12px!important;min-height:36px!important;padding:8px 14px!important;width:auto!important;margin:0!important;line-height:1.4!important}#simple-player-menu .simple-lineup-duty{font-size:12px!important;min-height:40px;padding:8px 12px;color:#fff!important;background:linear-gradient(120deg,#245e85,#5c4182)!important}html[data-theme=dark] .player-identity-meta{color:#ecedff!important;-webkit-text-fill-color:#ecedff!important}html[data-theme=dark] .player-identity-copy .eyebrow{color:#c8c6e7!important}';document.head.appendChild(s);})();

// Own-account notifications; previews never fetch another player's private alerts.
let playerNoticeBusy=false,playerNoticeStamp=0;
async function playerNoticeRefresh(force){
 if(window.MKSK_PLAYER_PREVIEW||el('player-view')?.classList.contains('hidden')||playerNoticeBusy||!force&&Date.now()-playerNoticeStamp<30000)return;
 playerNoticeBusy=true;
 try{
  var r=await supabase.rpc('club_message_delivery',{p_action:'badge'});if(r.error)throw r.error;
  playerNoticeStamp=Date.now();updatePlayerMailBadge(r.data.unread);
  var box=el('player-message-quick');
  if(!box){box=document.createElement('section');box.id='player-message-quick';box.className='player-message-quick';el('player-name').closest('.welcome').after(box);}
  if(!box.querySelector('.player-unread-open')){
   box.innerHTML='<button type="button" class="player-unread-open"><span>OKUNMAMIŞ MESAJLARIM</span><strong>0</strong><small>LİSTEYİ AÇ →</small></button><div class="player-important"></div>';
   box.querySelector('button').onclick=()=>setPlayerPage('manager_messages');
  }
  var countNode=box.querySelector('.player-unread-open strong'),countText=String(Number(r.data.unread||0));
  if(countNode.textContent!==countText)countNode.textContent=countText;
  renderPlayerWorkSummary();
  var list=r.data.important||[],area=box.querySelector('.player-important'),signature=JSON.stringify(list);
  openImportantDelivery(list);
  if(area.dataset.messageSignature!==signature){
   area.dataset.messageSignature=signature;
   if(list.length){
    var m=list[0];area.hidden=false;
    area.innerHTML='<h3>ÖNEMLİ MESAJ</h3><p class="important-text">'+safe(m.body)+'</p><p>'+safe(new Date(m.created_at).toLocaleString('tr-TR'))+(list.length>1?' · '+list.length+' önemli mesaj bekliyor':'')+'</p><button type="button">OKUDUM</button><p role="status"></p>';
    area.querySelector('button').onclick=async e=>{e.target.disabled=true;var x=await supabase.rpc('club_message_delivery',{p_action:'ack',p_message:m.id});if(x.error){area.querySelector('[role=status]').textContent=x.error.message;e.target.disabled=false;return;}await playerNoticeRefresh(true);};
   }else{area.hidden=true;area.replaceChildren();}
  }
 }catch(e){console.warn('Mesaj özeti alınamadı.',e);}
 finally{playerNoticeBusy=false;}
}
var noticeLoad=loadPlayer;loadPlayer=async function(id){el('player-message-quick')?.remove();await noticeLoad(id);if(!window.MKSK_PLAYER_PREVIEW)await playerNoticeRefresh(true);};
var noticeMessage=cmMessages;cmMessages=async function(admin){await noticeMessage(admin);if(!admin)await playerNoticeRefresh(true);else await installBroadcast();};
async function installBroadcast(){var host=el('admin-inbox');if(!host||!staffCan('messages')||host.querySelector('.broadcast-box'))return;var d=document.createElement('details');d.className='broadcast-box';d.innerHTML='<summary>TÜM OYUNCULARA TOPLU MESAJ GÖNDER</summary><form><p class="broadcast-count">Alıcı sayısı yükleniyor…</p><p>Yalnız aktif, erişimi açık ve takımdan ayrılmamış oyunculara gider. Silinen oyuncular dahil değildir.</p><label>GÖSTERİM<select name="delivery"><option value="mail">MESAJ KUTUSUNDA GÖSTER</option><option value="important">ÖNEMLİ — GİRİŞTE OTOMATİK PENCERE AÇ</option></select></label><label>TOPLU MESAJ<textarea name="body" maxlength="2000" rows="4" required></textarea></label><button type="submit" disabled>TOPLU MESAJI GÖNDER</button><p role="status"></p></form>';host.querySelector('.cm-compose')?.before(d);var req=crypto.randomUUID(),f=d.querySelector('form'),b=f.querySelector('button'),r=await supabase.rpc('club_message_delivery',{p_action:'recipients'});if(!d.isConnected)return;if(r.error){d.querySelector('[role=status]').textContent=r.error.message;return;}var count=Number(r.data.count);d.querySelector('.broadcast-count').textContent=count+' AKTİF OYUNCUYA GÖNDERİLECEK';b.disabled=!count;f.onsubmit=async e=>{e.preventDefault();if(!f.reportValidity())return;var body=f.elements.body.value.trim(),important=f.elements.delivery.value==='important';if(!body)return;if(!confirm(count+' aktif oyuncuya '+(important?'ÖNEMLİ mesaj gönderilecek; girişte Okudum diyene kadar gösterilecek.':'mesaj kutusuna mesaj gönderilecek.')+' — '+body+' — Onaylıyor musun?'))return;b.disabled=true;f.querySelector('[role=status]').textContent='Gönderiliyor…';try{var x=await supabase.rpc('club_message_delivery',{p_action:'broadcast',p_body:body,p_important:important,p_request:req});if(x.error)throw x.error;f.querySelector('[role=status]').textContent=x.data.count+' oyuncuya gönderildi.';req=crypto.randomUUID();f.elements.body.value='';await cmMessages(true);}catch(err){f.querySelector('[role=status]').textContent='Gönderilemedi: '+err.message;}finally{b.disabled=false;}};}
var personalPlayerShell=simplePlayerShell;simplePlayerShell=function(){personalPlayerShell();if(activeRole==='admin'&&!window.MKSK_PLAYER_PREVIEW){var box=el('simple-player-menu'),b=document.createElement('button');b.type='button';b.className='personal-admin-home-shortcut';b.textContent='BEKLEYEN İŞLERİM / HATIRLATMALARIM';b.onclick=()=>{box.querySelector('.simple-admin-return')?.click();simpleHome();};box.appendChild(b);}};
var visitBusy=null,visitBase=trackVisit;trackVisit=async function(){if(visitBusy)return visitBusy;visitBusy=visitBase();try{return await visitBusy;}finally{visitBusy=null;}};
var visitAdminLoad=loadAdmin;loadAdmin=async function(){await visitAdminLoad();if(activeRole==='admin'&&!window.MKSK_PLAYER_PREVIEW)await trackVisit();};
var noticeShow=show;show=function(id){if(id==='login-view'){if(visitTimer)clearInterval(visitTimer);visitTimer=null;visitId=null;playerNoticeStamp=0;playerMailUnread=0;el('player-message-quick')?.remove();}return noticeShow(id);};
setInterval(()=>{if(document.visibilityState==='visible')playerNoticeRefresh(false);},60000);
(function(){var s=document.createElement('style');s.textContent='.player-message-quick,.broadcast-box{margin:14px 0;padding:14px;border:1px solid #9c91b5;border-radius:14px;background:#e9edfb;color:#213b60}.player-unread-open{width:100%;display:flex;align-items:center;gap:12px;flex-wrap:wrap;padding:12px!important;background:linear-gradient(120deg,#285d7f,#59487f)!important;color:#fff!important}.player-unread-open span{flex:1;text-align:left;font-size:12px}.player-unread-open strong{font-size:24px}.player-unread-open small{font-size:11px}.player-important{padding:14px;margin-top:14px;border:2px solid #547aa8;border-radius:12px;background:#e6effb;color:#493313}.player-important h3{font-size:15px!important}.important-text{white-space:pre-wrap;overflow-wrap:anywhere;font-size:15px!important;line-height:1.6}.broadcast-box summary{cursor:pointer;font-weight:800;font-size:13px;padding:8px}.broadcast-box textarea,.broadcast-box select{display:block;width:100%;box-sizing:border-box;padding:12px;margin:8px 0 16px;border:1px solid #9c91b5;border-radius:10px;background:#fff;color:#20395a;font-size:16px}.broadcast-box label{font-size:12px;font-weight:800}.personal-admin-home-shortcut{margin-top:10px;width:100%;font-size:12px!important}html[data-theme=dark] .player-message-quick,html[data-theme=dark] .broadcast-box{background:#1c2941;color:#f4efff}html[data-theme=dark] .player-important{background:#42351e;color:#e6effb;border-color:#547aa8}html[data-theme=dark] .player-important p,html[data-theme=dark] .player-important h3{color:#e6effb!important;-webkit-text-fill-color:#e6effb!important}html[data-theme=dark] .broadcast-box textarea,html[data-theme=dark] .broadcast-box select{background:#112137;color:#f4efff;-webkit-text-fill-color:#f4efff}';document.head.appendChild(s);})();

// One message center; important deliveries open automatically, ordinary mail does not.
var importantSnoozed=new Set(),unifiedPlayerTab='in',playerMailUnread=0;
function updatePlayerMailBadge(count){
  playerMailUnread=Math.max(0,Number(count)||0);
  const button=el('easy-bottom')?.querySelector('[data-easy-tab=messages]');
  if(button&&el('player-view')?.classList.contains('hidden')===false){
    const mailKey=String(playerMailUnread)+'/'+!!window.MKSK_PLAYER_PREVIEW;if(button.dataset.mailCount===mailKey)return;button.dataset.mailCount=mailKey;button.textContent='Mesajlarım';
    if(playerMailUnread&&!window.MKSK_PLAYER_PREVIEW){const b=document.createElement('span');b.className='player-mail-count';b.textContent=playerMailUnread>99?'99+':String(playerMailUnread);button.append(b);}
  }
}
function openImportantDelivery(list){if(window.MKSK_PLAYER_PREVIEW||el('player-view')?.classList.contains('hidden'))return;var d=el('important-delivery-dialog'),m=(list||[])[0];if(!m){if(d?.open)d.close();return;}if(d?.open&&d.dataset.message===m.id)return;if(!d){d=document.createElement('dialog');d.id='important-delivery-dialog';d.className='important-delivery-dialog';d.setAttribute('aria-labelledby','important-delivery-title');d.setAttribute('aria-describedby','important-delivery-body');document.body.appendChild(d);}if(d.open)d.close();d.dataset.message=m.id;d.innerHTML='<p class="important-kicker">MKSK YÖNETİMİNDEN</p><h2 id="important-delivery-title" tabindex="-1">ÖNEMLİ MESAJ</h2><p id="important-delivery-body"></p><p class="important-date"></p><p class="important-feedback" role="status"></p><div class="important-actions"><button type="button" class="important-ack">OKUDUM</button></div><small>Bu mesaj OKUDUM diyene kadar ekranda kalır.</small>';d.querySelector('#important-delivery-body').textContent=m.body;d.querySelector('.important-date').textContent=new Date(m.created_at).toLocaleString('tr-TR');d.oncancel=e=>e.preventDefault();d.querySelector('.important-ack').onclick=async()=>{d.querySelectorAll('button').forEach(b=>b.disabled=true);try{var r=await supabase.rpc('club_message_delivery',{p_action:'ack',p_message:m.id});if(r.error)throw r.error;d.close();await playerNoticeRefresh(true);}catch(e){d.querySelector('.important-feedback').textContent='Okundu bilgisi kaydedilemedi: '+e.message;d.querySelectorAll('button').forEach(b=>b.disabled=false);}};d.showModal();d.querySelector('h2').focus({preventScroll:true});}
function unifiedPlayerMessages(){var nav=el('player-nav'),inbox=el('player-manager-messages'),send=el('player-message-box');if(!nav||!send)return;nav.querySelector('[data-player-page=message]')?.setAttribute('hidden','');var native=nav.querySelector('[data-player-page=manager_messages]');if(native)native.textContent='MESAJLARIM';var center=el('unified-player-message-center');if(!center){center=document.createElement('section');center.id='unified-player-message-center';center.className='card unified-message-center';center.innerHTML='<h3>MESAJLARIM</h3><nav class="message-center-tabs" aria-label="Mesaj kutusu"><button type="button" data-player-mail-tab="in">GELEN KUTUSU</button><button type="button" data-player-mail-tab="out">YÖNETİME YAZ</button><button type="button" data-player-mail-tab="sent">GÖNDERDİKLERİM</button></nav>';el('player-view').appendChild(center);center.querySelectorAll('[data-player-mail-tab]').forEach(b=>b.onclick=()=>{unifiedPlayerTab=b.dataset.playerMailTab;unifiedPlayerMessages();if(unifiedPlayerTab==='sent'){if(window.MKSK_PLAYER_PREVIEW)send.querySelector('.sent-messages').textContent='Özel mesajlar oyuncu önizlemesinde gösterilmez.';else void send.refreshHistory?.();}});}if(inbox){inbox.classList.add('unified-mail-pane');center.appendChild(inbox);}send.classList.add('unified-mail-pane');center.appendChild(send);var active=playerDashboardPage==='manager_messages';center.hidden=!active;nav.classList.toggle('unified-message-nav',active);if(inbox)inbox.hidden=!active||unifiedPlayerTab!=='in';send.hidden=!active||unifiedPlayerTab==='in';send.querySelector('h3').hidden=unifiedPlayerTab!=='out';send.querySelector('h3 + p').hidden=unifiedPlayerTab!=='out';send.querySelector('form').hidden=unifiedPlayerTab!=='out';send.querySelector('.sent-messages-panel').hidden=unifiedPlayerTab!=='sent';center.querySelectorAll('[data-player-mail-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.playerMailTab===unifiedPlayerTab)));}
function unifiedAdminMessages(){
  const host=el('admin-inbox'),area=host?.querySelector('.cm-message-body'),single=area?.querySelector('.cm-compose'),bulk=host?.querySelector('.broadcast-box');
  if(!area||!single||area.querySelector('.admin-message-center-tabs'))return;
  const mailbox=area.querySelector('.cm-mailbox'),filters=area.querySelector('.awards-filters');
  if(!mailbox||!filters)return;
  const tabs=document.createElement('nav');tabs.className='message-center-tabs admin-message-center-tabs';tabs.setAttribute('aria-label','Mesaj merkezi');
  const defs=[['in','GELEN'],['out','GÖNDERİLEN'],['single','YENİ MESAJ']];
  if(bulk)defs.push(['bulk','TOPLU MESAJ']);
  tabs.innerHTML=defs.map(([key,label])=>'<button type="button" data-admin-mail-tab="'+key+'">'+label+'</button>').join('');
  const heading=area.querySelector('h3');if(heading)heading.after(tabs);else area.prepend(tabs);
  const list=document.createElement('div');list.className='unified-mail-pane cm-admin-list-pane';area.appendChild(list);
  const search=filters.querySelector('.cm-mail-search')?.closest('label');
  if(search){search.classList.add('cm-primary-search');list.appendChild(search);}
  const advanced=document.createElement('details');advanced.className='cm-advanced-filters';
  const summary=document.createElement('summary');summary.textContent='FİLTRELER';advanced.appendChild(summary);
  mailbox.closest('label').hidden=true;
  advanced.appendChild(filters);list.appendChild(advanced);
  [area.querySelector('.cm-mail-refresh')?.closest('.awards-actions'),area.querySelector('.cm-mail-count'),area.querySelector('.cm-mail-list')].filter(Boolean).forEach(n=>list.appendChild(n));
  single.classList.add('unified-mail-pane');
  if(bulk){bulk.classList.add('unified-mail-pane');bulk.open=true;const summary=bulk.querySelector('summary');if(summary)summary.hidden=true;}
  const choose=key=>{
    const isList=key==='in'||key==='out';
    if(isList&&mailbox.value!==key){mailbox.value=key;mailbox.dispatchEvent(new Event('change',{bubbles:true}));}
    list.hidden=!isList;single.hidden=key!=='single';if(bulk)bulk.hidden=key!=='bulk';
    tabs.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.adminMailTab===key)));
  };
  tabs.querySelectorAll('button').forEach(b=>b.onclick=()=>choose(b.dataset.adminMailTab));
  area.addEventListener('click',e=>{if(e.target.closest('[data-mail-action=reply]'))choose('single');},true);
  choose(single.elements.player.value?'single':'in');
  const h=area.querySelector('h3');if(h)h.textContent='MESAJ MERKEZİ';
}
var unifiedPageBase=setPlayerPage;setPlayerPage=function(page){if(page==='message'){page='manager_messages';unifiedPlayerTab='out';}else if(page==='manager_messages')unifiedPlayerTab='in';unifiedPageBase(page);unifiedPlayerMessages();};
var unifiedShellBase=simplePlayerShell;simplePlayerShell=function(){unifiedShellBase();unifiedPlayerMessages();};
var unifiedNativeBase=simpleNative;simpleNative=function(admin){return unifiedNativeBase(admin).filter(b=>admin||b.dataset.playerPage!=='message');};
var unifiedMessagesBase=cmMessages;cmMessages=async function(admin){await unifiedMessagesBase(admin);if(admin)unifiedAdminMessages();else unifiedPlayerMessages();};
var unifiedShowBase=show;show=function(id){if(id!=='player-view')el('important-delivery-dialog')?.close();if(id==='login-view'){importantSnoozed.clear();unifiedPlayerTab='in';}return unifiedShowBase(id);};
(function(){var s=document.createElement('style');s.textContent='.unified-mail-pane[hidden],#unified-player-message-center[hidden]{display:none!important}#player-nav.unified-message-nav,#player-nav [data-player-page=message],#cm-player-alert{display:none!important}.message-center-tabs{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0 18px}.message-center-tabs button{flex:1;min-width:120px;min-height:44px;padding:10px!important;border:1px solid #9e92bb;border-radius:10px;background:#e4e9f7!important;color:#233b61!important;font-size:12px!important;line-height:1.5!important}.message-center-tabs button[aria-pressed=true]{background:linear-gradient(120deg,#245d83,#604785)!important;color:white!important;-webkit-text-fill-color:#fff!important}.unified-message-center>.card{box-shadow:none;margin:12px 0;padding:14px}.important-delivery-dialog{width:min(520px,calc(100vw - 28px));box-sizing:border-box;max-height:90dvh;overflow:auto;border:2px solid #547aa8;border-radius:20px;padding:22px;background:#fff7df;color:#26364e;box-shadow:0 16px 60px #0008}.important-delivery-dialog::backdrop{background:#081529c9}.important-delivery-dialog h2{font-size:22px!important;line-height:1.4;margin:8px 0 18px;color:#6c4511!important}.important-kicker{font-size:11px!important;font-weight:800;letter-spacing:1px}.important-delivery-dialog #important-delivery-body{font-size:17px!important;line-height:1.8;white-space:pre-wrap;overflow-wrap:anywhere;max-height:48dvh;overflow:auto;color:#25354f!important}.important-date,.important-feedback{font-size:12px!important}.important-actions{display:flex;flex-wrap:wrap;gap:10px;margin:18px 0 12px}.important-actions button{flex:1;min-width:120px;min-height:46px;padding:12px;border-radius:10px;font-weight:800;background:#285c7b;color:#fff;border:1px solid #8093aa}.important-actions .important-later{background:#e6e4d9;color:#283953}.important-delivery-dialog small{font-size:11px;line-height:1.6}html[data-theme=dark] .important-delivery-dialog{background:#243047;color:#e6effb;border-color:#547aa8}html[data-theme=dark] .important-delivery-dialog h2,html[data-theme=dark] .important-delivery-dialog #important-delivery-body,html[data-theme=dark] .important-delivery-dialog p,html[data-theme=dark] .important-delivery-dialog small{color:#fff4dc!important;-webkit-text-fill-color:#fff4dc!important}html[data-theme=dark] .message-center-tabs button{background:#283550!important;color:#f3efff!important;-webkit-text-fill-color:#f3efff!important}html[data-theme=dark] .message-center-tabs button[aria-pressed=true]{background:linear-gradient(120deg,#285e7b,#675087)!important}.broadcast-box>summary[hidden]{display:none!important}@media(max-width:480px){.important-delivery-dialog{padding:18px}.message-center-tabs button{min-width:100px;font-size:11px!important}.unified-message-center{padding:12px!important}}';document.head.appendChild(s);})();

// Player waiting work reuses the player's already-authorized data; no team-wide task query.
var playerWorkOwner=null,playerWorkSeason=null,playerWorkState={duty:undefined,corrections:undefined};
function recordPlayerDuty(id,season,data){if(id!==playerWorkOwner||season!==playerWorkSeason)return;playerWorkState.duty=data;renderPlayerWorkSummary();}
function recordPlayerCorrections(id,season,rows){if(id!==playerWorkOwner||season!==playerWorkSeason)return;playerWorkState.corrections=rows;renderPlayerWorkSummary();}
function renderPlayerWorkSummary(){var box=el('player-message-quick');if(!box||window.MKSK_PLAYER_PREVIEW)return;var unread=box.querySelector('.player-unread-open');if(!unread)return;var grid=box.querySelector('.player-work-grid');if(!grid){var h=document.createElement('h3');h.textContent='BEKLEYEN İŞLERİM';var p=document.createElement('p');p.className='player-work-private';p.textContent='Yalnız sana ait mesaj, kadro görevi ve talepler gösterilir.';grid=document.createElement('div');grid.className='player-work-grid';box.prepend(h,p,grid);grid.appendChild(unread);}var duty=playerWorkState.duty,rows=playerWorkState.corrections,dutyCount=duty===undefined?'…':duty===null?'—':duty.published&&duty.selected&&duty.match_date>=clubToday()?1:0,correctionCount=rows===undefined?'…':rows===null?'—':(rows.length>=1000?rows.filter(r=>r.status==='pending').length+'+':rows.filter(r=>r.status==='pending').length),defs=[['İSTATİSTİKLERİM','→','stats'],['CEZALARIM / UYARILARIM','→','penalties'],['YAKLAŞAN KADRO GÖREVİM',dutyCount,'my_lineup'],['YANIT BEKLEYEN TALEPLERİM',correctionCount,'corrections']];if(profileStaffData?.enabled)defs.push(['YÖNETİCİLİK GÖREVLERİM',(profileStaffData.tasks||[]).filter(t=>['pending','working','returned'].includes(t.status)).length,'staff_tasks']);var signature=JSON.stringify(defs);if(grid.dataset.renderSignature===signature)return;grid.dataset.renderSignature=signature;grid.querySelectorAll('.player-work-link').forEach(n=>n.remove());defs.forEach(([label,count,page])=>{var b=document.createElement('button');b.type='button';b.className='player-work-link';b.dataset.workPage=page;b.innerHTML='<span>'+safe(label)+'</span><strong>'+safe(count)+'</strong><small>LİSTEYİ AÇ →</small>';b.onclick=()=>setPlayerPage(page);grid.appendChild(b);});box.hidden=false;box.classList.remove('hidden');}
var playerWorkLoad=loadPlayer;loadPlayer=async function(id){profileStaffData=null;playerWorkOwner=id;playerWorkSeason=selectedSeason;playerWorkState={duty:undefined,corrections:undefined};await playerWorkLoad(id);renderPlayerWorkSummary();};
var playerWorkShow=show;show=function(id){if(id==='login-view'){playerWorkOwner=null;playerWorkSeason=null;playerWorkState={duty:undefined,corrections:undefined};}return playerWorkShow(id);};
(function(){var s=document.createElement('style');s.textContent='.player-message-quick>h3{font-size:16px!important;margin:4px 0 8px}.player-work-private{font-size:11px!important;line-height:1.6;margin:0 0 12px}.player-work-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.player-work-grid>button{width:100%;display:flex;flex-direction:column;align-items:flex-start;gap:8px;border:1px solid #7e81a8;border-radius:12px;padding:12px!important;background:linear-gradient(120deg,#285a78,#584981)!important;color:#fff!important;-webkit-text-fill-color:#fff!important;line-height:1.5}.player-work-grid span{font-size:11px!important;font-weight:800;text-align:left}.player-work-grid strong{font-size:23px!important}.player-work-grid small{font-size:10px!important}.player-work-grid>.player-unread-open span{flex:none}.player-work-grid>.player-unread-open{flex-wrap:nowrap}html[data-theme=dark] .player-message-quick>h3,html[data-theme=dark] .player-work-private{color:#f5efff!important;-webkit-text-fill-color:#f5efff!important}@media(max-width:340px){.player-work-grid{grid-template-columns:1fr}}';document.head.appendChild(s);})();

// Keep the player's waiting-work card visible independently of submenu selection.
function ensurePlayerWorkCard(){var root=el('player-view'),welcome=root?.querySelector('.welcome');if(!welcome)return;var box=el('player-message-quick');if(!box){box=document.createElement('section');box.id='player-message-quick';box.className='player-message-quick';welcome.after(box);if(window.MKSK_PLAYER_PREVIEW)box.innerHTML='<h3>BEKLEYEN İŞLERİM</h3><p>Bu alan oyuncunun kendi girişinde okunmamış mesajlarını, kadro görevini ve bekleyen taleplerini gösterir. Özel mesajlar önizlemede açılmaz.</p>';else{box.innerHTML='<button type="button" class="player-unread-open"><span>OKUNMAMIŞ MESAJLARIM</span><strong>…</strong><small>LİSTEYİ AÇ →</small></button><div class="player-important" hidden></div>';box.querySelector('button').onclick=()=>setPlayerPage('manager_messages');renderPlayerWorkSummary();}}welcome.after(box);box.hidden=false;box.classList.remove('hidden');
}
var visibleWorkShell=simplePlayerShell;simplePlayerShell=function(){visibleWorkShell();ensurePlayerWorkCard();};
var visibleWorkPage=setPlayerPage;setPlayerPage=function(page){visibleWorkPage(page);ensurePlayerWorkCard();};
var visibleWorkShow=show;show=function(id){var r=visibleWorkShow(id);if(id==='player-view'){ensurePlayerWorkCard();if(!window.MKSK_PLAYER_PREVIEW)void playerNoticeRefresh(true);}return r;};

// Bulk season totals: one atomic, permission-checked save with optimistic conflict detection.
var bulkStatDirty=false,bulkStatSaving=false;
var statSourceLabels={manual:'Yönetici tarafından girildi',match:'Maç kayıtlarından hesaplandı',mixed:'Maç kayıtları + yönetici girişi',mixed_unknown:'Maç kayıtları + kaynağı bilinmeyen önceki değer',unknown:'Kaynak bilgisi yok'};
function statSourceText(value){return statSourceLabels[value]||statSourceLabels.unknown;}
function installBulkStats(){var nav=el('dashboard-nav');if(!nav)return;var b=nav.querySelector('[data-page=bulk_statistics]');if(!b){b=document.createElement('button');b.type='button';b.dataset.page='bulk_statistics';b.textContent='TOPLU İSTATİSTİK DÜZENLE';b.onclick=()=>openBulkStats();nav.appendChild(b);}b.hidden=!staffCan('statistics');}
async function openBulkStats(){if(!staffCan('statistics'))return;var old=el('bulk-stat-dialog');if(old?.open)return;if(old)old.remove();var season=selectedSeason,d=document.createElement('dialog');d.id='bulk-stat-dialog';d.className='bulk-stat-dialog';d.setAttribute('aria-labelledby','bulk-stat-title');d.innerHTML='<header><h2 id="bulk-stat-title">TOPLU İSTATİSTİK DÜZENLE</h2><button type="button" class="bulk-close">KAPAT ×</button></header><p>'+safe(season)+' · SEZON TOPLAMLARI · Tabloyu sağa kaydırabilirsin.</p><details class="bulk-help"><summary>BİLGİ / KAYIT KURALLARI</summary><p>Mevcut değerin yerine kaydedilir. Yalnız değişen satırlar birlikte kaydedilir. Başka ekrandaki değişiklikler ezilmez. Maç detayları değiştirilmez.</p></details><div class="bulk-filters"><label>OYUNCU ARA<input type="search" class="bulk-search" placeholder="Ad veya forma no"></label><label>MEVKİ<select class="bulk-position"><option value="">Tümü</option></select></label><label>GÖSTER<select class="bulk-state"><option value="all">Tüm oyuncular</option><option value="changed">Değiştirdiklerim</option></select></label></div><p class="bulk-count"></p><div class="bulk-table-wrap"><table><thead><tr><th scope="col">OYUNCU</th><th scope="col">MAÇ</th><th scope="col">GOL</th><th scope="col">ASİST</th></tr></thead><tbody></tbody></table></div><footer><p class="bulk-status" role="status">Yükleniyor…</p><button type="button" class="bulk-save" disabled>KAYDET</button><button type="button" class="bulk-reload">YENİLE</button></footer>';document.body.appendChild(d);if(entryMode==='totals'){d.classList.add('entry-inline');el('admin-view').appendChild(d);d.show();}else d.showModal();bulkStatDirty=false;var rows=[],sources={};function close(){if(bulkStatSaving)return;if(bulkStatDirty&&!confirm('Kaydedilmemiş değişiklikler kaybolacak. Kapatılsın mı?'))return;bulkStatDirty=false;d.close();}d.querySelector('.bulk-close').onclick=close;d.oncancel=e=>{e.preventDefault();close();};function values(tr){var out={};tr.querySelectorAll('input[data-field]').forEach(i=>out[i.dataset.field]=i.value===''&&i.dataset.field==='manager_rating'?null:Number(i.value));out.manager_rating=rows.find(row=>row.tr===tr).before.manager_rating;return out;}function changes(){return rows.filter(r=>JSON.stringify(values(r.tr))!==JSON.stringify(r.before));}function filter(){var query=d.querySelector('.bulk-search').value.trim().toLocaleLowerCase('tr'),pos=d.querySelector('.bulk-position').value,mode=d.querySelector('.bulk-state').value,count=0;rows.forEach(r=>{var changed=JSON.stringify(values(r.tr))!==JSON.stringify(r.before);r.tr.classList.toggle('bulk-changed',changed);r.tr.hidden=!(r.search.includes(query)&&(!pos||r.position===pos)&&(mode==='all'||mode==='changed'&&changed));if(!r.tr.hidden)count++;});bulkStatDirty=changes().length>0;d.querySelector('.bulk-count').textContent=count+' oyuncu gösteriliyor · '+changes().length+' satır değişti';d.querySelector('.bulk-save').disabled=!bulkStatDirty||bulkStatSaving;}
async function load(){d.querySelector('.bulk-status').textContent='Yükleniyor…';d.querySelectorAll('footer button').forEach(b=>b.disabled=true);try{var all=[];for(var page=0;;page++){var r=await supabase.from('players').select('id,full_name,jersey_number,position,player_season_stats(season,matches,goals,assists,manager_rating)').is('archived_at',null).order('id').range(page*500,page*500+499);if(r.error)throw r.error;all.push(...r.data);if(r.data.length<500)break;}var sr=await supabase.from('club_stat_sources').select('player_id,field,source').eq('season',season);if(sr.error)throw sr.error;sources={};sr.data.forEach(x=>sources[x.player_id+':'+x.field]=x.source);rows=[];var tbody=d.querySelector('tbody');tbody.innerHTML='';all.sort(positionOrder).forEach(p=>{var s=(p.player_season_stats||[]).find(s=>s.season===season)||{},before={matches:Number(s.matches||0),goals:Number(s.goals||0),assists:Number(s.assists||0),manager_rating:s.manager_rating==null?null:Number(s.manager_rating)},tr=document.createElement('tr');tr.innerHTML='<th scope="row">'+safe(p.full_name)+'<small>FORMA '+safe(p.jersey_number??'—')+' · '+safe(p.position||'—')+'</small></th>'+Object.keys(before).filter(k=>k!=='manager_rating').map(k=>'<td><input aria-label="'+safe(p.full_name+' · '+({matches:'Maç',goals:'Gol',assists:'Asist',manager_rating:'Oyuncu puanı'}[k]))+'" data-field="'+k+'" type="number" min="0" max="'+(k==='manager_rating'?10:1000000)+'" step="'+(k==='manager_rating'?'.1':'1')+'" '+(k==='manager_rating'?'':'required')+' value="'+(before[k]??'')+'"><small class="stat-source">'+safe(statSourceText(sources[p.id+':'+k]))+'</small></td>').join('');tbody.appendChild(tr);rows.push({id:p.id,before,tr,position:p.position||'—',search:(p.full_name+' '+(p.jersey_number??'')).toLocaleLowerCase('tr')});tr.addEventListener('input',filter);});var select=d.querySelector('.bulk-position'),prev=select.value;select.innerHTML='<option value="">Tümü</option>'+[...new Set(rows.map(r=>r.position))].sort().map(p=>'<option>'+safe(p)+'</option>').join('');select.value=prev;filter();d.querySelector('.bulk-status').textContent='Hazır. Değişikliklerini yaptıktan sonra kaydet.';}catch(e){d.querySelector('.bulk-status').textContent='Liste yüklenemedi: '+e.message;}finally{d.querySelector('.bulk-reload').disabled=false;}}
d.querySelectorAll('.bulk-filters input,.bulk-filters select').forEach(n=>n.oninput=filter);d.querySelector('.bulk-reload').onclick=()=>{if(bulkStatDirty&&!confirm('Kaydedilmemiş değişiklikler silinip güncel liste yüklensin mi?'))return;void load();};d.querySelector('.bulk-save').onclick=async()=>{if(bulkStatSaving)return;var changed=changes();if(!changed.length)return;for(var r of changed){for(var i of r.tr.querySelectorAll('input'))if(!i.reportValidity())return;}if(changed.length>200){d.querySelector('.bulk-status').textContent='Bir defada en fazla 200 oyuncu değiştirilebilir.';return;}if(!confirm(changed.length+' oyuncunun '+season+' sezon toplamları güncellensin mi?'))return;bulkStatSaving=true;d.querySelectorAll('button,input,select').forEach(n=>n.disabled=true);try{var r=await supabase.rpc('club_bulk_statistics',{p_season:season,p_rows:changed.map(r=>({player_id:r.id,before:r.before,after:values(r.tr)}))});if(r.error)throw r.error;bulkStatDirty=false;await load();d.querySelector('.bulk-status').textContent=r.data.saved+' oyuncu KAYDEDİLDİ. Başarı yüzdeleri güncellendi.';void loadAdmin();}catch(e){d.querySelector('.bulk-status').textContent='KAYDEDİLMEDİ: '+e.message;}finally{bulkStatSaving=false;d.querySelectorAll('button,input,select').forEach(n=>n.disabled=false);filter();}};await load();}
window.addEventListener('beforeunload',e=>{if(bulkStatDirty){e.preventDefault();e.returnValue='';}});
var bulkAdminBase=loadAdmin;loadAdmin=async function(){await bulkAdminBase();installBulkStats();};var bulkShellBase=simpleAdminShell;simpleAdminShell=function(){installBulkStats();bulkShellBase();};
async function annotatePlayerSources(id){var root=el('player-view');if(!root||root.classList.contains('hidden'))return;var season=selectedSeason,r=await supabase.from('club_stat_sources').select('field,source').eq('player_id',id).eq('season',season);if(awardsPlayerId!==id||selectedSeason!==season)return;var map={};if(!r.error)(r.data||[]).forEach(x=>map[x.field]=x.source);var names={'MAÇ':'matches','MAÇ SAYISI':'matches','GOL':'goals','ASİST':'assists','YENİLEN GOL':'goals_conceded','MAÇIN ADAMI':'man_of_match','ANTRENMAN SAYISI':'attendance_matches','ANT GOL SAYISI':'attendance_goals','ANT PUANI':'attendance_points'};root.querySelectorAll('.metric,.stat').forEach(n=>{var span=n.querySelector('span'),k=names[span?.textContent.trim().toLocaleUpperCase('tr-TR')];if(!k)return;var tag=n.querySelector('.stat-source');if(!tag){tag=document.createElement('small');tag.className='stat-source';n.appendChild(tag);}tag.textContent=r.error?'Kaynak bilgisi alınamadı':statSourceText(map[k]);});}
var sourcePlayerBase=loadPlayer;loadPlayer=async function(id){await sourcePlayerBase(id);await annotatePlayerSources(id);};
(function(){var s=document.createElement('style');s.textContent='.stat-source{display:block!important;font-size:10px!important;font-weight:500!important;line-height:1.5!important;margin-top:7px;color:#52647f!important;white-space:normal!important}.bulk-stat-dialog{width:min(1100px,96vw);max-height:92dvh;overflow:auto;border:1px solid #8d9ebd;border-radius:18px;padding:18px;background:#f0f4fc;color:#20375a}.bulk-stat-dialog::backdrop{background:#081529b8}.bulk-stat-dialog header{display:flex;justify-content:space-between;gap:12px;align-items:center}.bulk-stat-dialog h2{font-size:20px!important}.bulk-stat-dialog p{font-size:12px;line-height:1.6}.bulk-filters{display:grid;grid-template-columns:2fr 1fr 1fr;gap:10px;margin:15px 0}.bulk-filters label{font-size:11px;font-weight:800}.bulk-filters input,.bulk-filters select{display:block;width:100%;box-sizing:border-box;margin-top:6px;padding:10px;border:1px solid #879aba;border-radius:8px;font-size:16px}.bulk-table-wrap{overflow:auto;max-height:52dvh}.bulk-stat-dialog table{width:100%;border-collapse:separate;border-spacing:0;min-width:720px}.bulk-stat-dialog td,.bulk-stat-dialog th{padding:10px;border-bottom:1px solid #b8c6dc;background:#f5f8ff;text-align:left}.bulk-stat-dialog thead th{position:sticky;top:0;z-index:2;background:#264b77;color:#fff;font-size:12px}.bulk-stat-dialog tbody th{position:sticky;left:0;z-index:1;width:190px;min-width:150px;font-size:13px;box-shadow:3px 0 4px #0001}.bulk-stat-dialog th small{display:block;font-size:10px;margin-top:6px}.bulk-stat-dialog td input{width:100%;min-width:85px;box-sizing:border-box;padding:10px;font-size:16px;border:1px solid #849bbd;border-radius:8px;background:#fff;color:#20375a}.bulk-stat-dialog .bulk-changed td,.bulk-stat-dialog .bulk-changed th{background:#e6effb}.bulk-stat-dialog footer{position:sticky;bottom:-18px;background:#e5ecf9;padding:12px;border-top:1px solid #8c9cba;display:flex;flex-wrap:wrap;gap:10px;align-items:center}.bulk-status{flex:1;min-width:180px;font-weight:800}.bulk-stat-dialog button{min-height:44px;padding:10px 15px;border:1px solid #889bc0;border-radius:9px;background:#345d89;color:#fff;font:inherit;font-size:12px;font-weight:800}.bulk-stat-dialog button:disabled{opacity:.55;cursor:not-allowed}html[data-theme=dark] .bulk-stat-dialog{background:#15243a;color:#f2f5ff}html[data-theme=dark] .bulk-stat-dialog td,html[data-theme=dark] .bulk-stat-dialog tbody th{background:#20314c;color:#f2f5ff}html[data-theme=dark] .bulk-stat-dialog .bulk-changed td,html[data-theme=dark] .bulk-stat-dialog .bulk-changed th{background:#4a3d25}html[data-theme=dark] .bulk-stat-dialog footer{background:#182940}html[data-theme=dark] .stat-source{color:#cad7ef!important;-webkit-text-fill-color:#cad7ef!important}html[data-theme=dark] .bulk-stat-dialog h2,html[data-theme=dark] .bulk-stat-dialog p,html[data-theme=dark] .bulk-stat-dialog label{color:#f2f5ff!important}@media(max-width:600px){.bulk-filters{grid-template-columns:1fr 1fr}.bulk-filters label:first-child{grid-column:1/-1}.bulk-stat-dialog{padding:12px}.bulk-stat-dialog h2{font-size:15px!important}.bulk-stat-dialog footer{bottom:-12px}.bulk-stat-dialog tbody th{min-width:130px;max-width:150px}.bulk-save{flex:1}.bulk-stat-dialog td,.bulk-stat-dialog th{padding:8px}}';document.head.appendChild(s);})();

(function(){var s=document.createElement('style');s.textContent='#bulk-stat-dialog footer{display:grid!important;grid-template-columns:minmax(0,1fr) auto!important;gap:8px!important}#bulk-stat-dialog .bulk-status{grid-column:1/-1!important;min-width:0!important;margin:0 0 4px!important;font-size:11px!important}#bulk-stat-dialog footer button{white-space:nowrap!important;word-break:normal!important;overflow-wrap:normal!important;width:100%!important;min-width:0!important;min-height:44px!important}#bulk-stat-dialog .bulk-help{margin:8px 0;font-size:11px!important}#bulk-stat-dialog .bulk-help summary{cursor:pointer;padding:8px;color:inherit!important}#bulk-stat-dialog .bulk-help p{padding:8px}#bulk-stat-dialog .bulk-table-wrap{max-height:48dvh}#bulk-stat-dialog .bulk-count{font-size:11px!important}';document.head.appendChild(s);})();

// Keep birthday reminders visible on the simplified home, not just on roster pages.
var birthdayPageBase=setDashboardPage;setDashboardPage=function(page){birthdayPageBase(page);drawBirthdayNotice();};
var birthdayShellBase=simpleAdminShell;simpleAdminShell=function(){birthdayShellBase();drawBirthdayNotice();};
(function(){var s=document.createElement('style');s.textContent='#birthday-notice{background:#e6effb!important;color:#3d3424!important;border:1px solid #547aa8;border-left:5px solid #547aa8;border-radius:15px;padding:15px;margin:14px 0}#birthday-notice h3{font-size:16px!important;color:inherit!important;margin:0 0 8px}#birthday-notice .birthday-period{font-size:11px!important;line-height:1.5}#birthday-notice ul{padding:0;margin:10px 0;list-style:none}#birthday-notice li{display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px;padding:10px 0;border-top:1px solid #547aa855;font-size:13px}#birthday-notice li span{font-size:12px}#birthday-notice button{min-height:44px;padding:10px 14px;border-radius:10px;border:1px solid #9c854b;background:#735c2e;color:#fff!important;font-size:12px!important;line-height:1.5!important;white-space:normal;word-break:normal!important;overflow-wrap:normal!important}html[data-theme=dark] #birthday-notice{background:#2b3048!important;color:#e6effb!important;border-color:#547aa8!important}html[data-theme=dark] #birthday-notice h3,html[data-theme=dark] #birthday-notice p,html[data-theme=dark] #birthday-notice strong,html[data-theme=dark] #birthday-notice span{color:#e6effb!important;-webkit-text-fill-color:#e6effb!important}';document.head.appendChild(s);})();

// Unified navigation and explicit person context; permissions remain in native targets and server calls.
var easyRecent=[],easyListY=0,easyContextNode=null;
function easyContext(name,meta='',host=null){var bar;if(host){bar=host.querySelector('.easy-person-context');if(!bar){bar=document.createElement('aside');bar.className='easy-person-context';host.prepend(bar);}}else{bar=el('easy-person-context');if(!bar){bar=document.createElement('aside');bar.id='easy-person-context';bar.className='easy-person-context easy-global-context';document.body.appendChild(bar);}easyContextNode=bar;}bar.innerHTML='';bar.hidden=!name;if(!name)return;var a=document.createElement('small'),b=document.createElement('strong'),c=document.createElement('span');a.textContent='İŞLEM YAPILAN OYUNCU';b.textContent=name;c.textContent=meta;bar.append(a,b,c);}
function easyPersonFrom(target){if(!target||el('admin-view')?.classList.contains('hidden'))return;var f=target.closest('.player-edit'),row=target.closest('.ct-match-player'),tr=target.closest('#bulk-stat-dialog tbody tr'),person=null,name='',meta='';if(f){name=f.querySelector('[name=full_name]')?.value||'';meta='FORMA '+(f.querySelector('[name=jersey_number]')?.value||'—')+' · '+(f.querySelector('[name=position]')?.value||'—');}else if(row){person=clubMetadataRows.find(p=>p.id===row.dataset.id);name=person?.full_name||row.querySelector('label')?.textContent.trim()||'';}else if(tr){var h=tr.querySelector('th');name=Array.from(h.childNodes).filter(n=>n.nodeType===3).map(n=>n.textContent).join('').trim();meta=h.querySelector('small')?.textContent||'';}else{var form=target.closest('form'),sel=target.matches('select')?target:form?.querySelector('select[name=player_id],select[name=player]');if(sel)person=clubMetadataRows.find(p=>p.id===sel.value);if(!person&&form?.elements.person_name?.value)name=form.elements.person_name.value;if(person)name=person.full_name;}if(person)meta='FORMA '+(person.jersey_number??'—')+' · '+(person.position||'—');if(!name)return;var dlg=target.closest('dialog');if(dlg)easyContext('', '',null);easyContext(name,meta,dlg);}
document.addEventListener('focusin',e=>easyPersonFrom(e.target));document.addEventListener('input',e=>easyPersonFrom(e.target));document.addEventListener('change',e=>easyPersonFrom(e.target));
var easyEditorBase=openPlayerEditor;openPlayerEditor=function(id){if(!document.querySelector('.player-row.editing:not([hidden])'))easyListY=window.scrollY;easyEditorBase(id);var f=document.querySelector('.player-edit[data-id="'+id+'"]');if(f){easyPersonFrom(f);var p=clubMetadataRows.find(p=>p.id===id);if(p){easyRecent=[p,...easyRecent.filter(x=>x.id!==id)].slice(0,3);}}};
document.addEventListener('click',e=>{var b=e.target.closest('button');if(b&&/Düzenlemeyi kapat|LİSTEYE DÖN/i.test(b.textContent)){requestAnimationFrame(()=>{easyContext('');window.scrollTo({top:easyListY,behavior:'instant'});});}});
function easyMenuKey(b){return b.dataset.page||b.dataset.clubTool||b.dataset.directory||(b.classList.contains('leave-nav')?'leaves':b.classList.contains('archive-nav')?'deleted':b.classList.contains('player-preview-launch')?'preview':b.dataset.playerPage||b.textContent.trim());}
function easyMenuDescription(k){return {roster:'Oyuncu listesi ve düzenleme',statistics:'Takımın ve oyuncuların sezon toplamları',bulk_statistics:'Sezon toplamlarını tek tabloda düzenle',match:'Tek maçın sonuç ve oyuncu değerlerini işle',lineups:'Kadro hazırla ve yayınla',messages:'Gelen, gönderilen ve toplu mesajlar',manager_messages:'Gelen mesajlar ve yönetime yaz',player_info:'Doğum tarihleri ve takımda kalma süreleri',staff:'Görevler ve sorumlu olunan alanlar',leaves:'Aktif, planlanan ve biten izinler',history:'Kim, hangi kaydı değiştirdi?',visits:'Giriş ve son görülme bilgileri'}[k]||'';}
simpleCatalog=function(admin,opener){var d=el('simple-catalog');if(!d){d=document.createElement('dialog');d.id='simple-catalog';d.className='simple-catalog';document.body.appendChild(d);}d.innerHTML='<div class="simple-catalog-head"><h2>MENÜ</h2><button type="button" class="easy-close-menu">KAPAT ×</button></div><details class="easy-menu-search"><summary>BÖLÜM ARA</summary><input type="search" placeholder="Bölüm adı" aria-label="Menüde ara"></details><p class="simple-catalog-count" role="status"></p><div class="easy-catalog-groups"></div>';function draw(){var seen=new Set(),q=d.querySelector('input').value.toLocaleLowerCase('tr-TR'),rows=simpleNative(admin).filter(b=>!b.classList.contains('own-profile-launch')&&!b.classList.contains('own-admin-return')&&(!admin||!(b.dataset.page==='roster'||b.dataset.page==='deleted'||b.classList.contains('archive-nav')))).filter(b=>{var k=easyMenuKey(b);if(admin&&['match','bulk_statistics'].includes(k))return false;if(b.dataset.directory==='birthdays'&&simpleNative(admin).some(x=>x.dataset.page==='player_info'))return false;if(seen.has(k))return false;seen.add(k);return (b.textContent+' '+easyMenuDescription(k)).toLocaleLowerCase('tr-TR').includes(q);}),groups=admin?['Oyuncular','Maç ve Kadro','Yönetim','Arşiv ve Ayarlar']:['Profilim','İstatistiklerim','Takımım','Mesajlar ve Görevler'];var area=d.querySelector('.easy-catalog-groups');area.innerHTML='';groups.forEach((title,i)=>{var groupRows=rows.filter(b=>{var k=easyMenuKey(b),g;if(admin)g=['data_entry','lineups'].includes(k)?1:['history','backup','settings','season_archive','team_history','season_awards','season_cards'].includes(k)?3:['staff','messages','visits','leaves','contacts'].includes(k)?2:0;else{var key=hubPlayerKey(b);g=key==='profile'?0:key==='performance'?1:key==='team'?2:3;}return g===i;});if(!groupRows.length)return;var section=document.createElement('section'),h=document.createElement('h3');h.textContent=title;section.appendChild(h);groupRows.forEach(target=>{var b=document.createElement('button');b.type='button';var key=easyMenuKey(target),s=document.createElement('strong'),p=document.createElement('small');s.textContent=key==='player_info'?'DOĞUM TARİHLERİ / TAKIM SÜRESİ':target.textContent.trim();p.textContent=easyMenuDescription(key);b.append(s,p);b.onclick=()=>{if(!target.isConnected||target.hidden){draw();return;}d.close();target.click();};section.appendChild(b);});area.appendChild(section);});d.querySelector('.simple-catalog-count').textContent=rows.length+' bölüm';}d._refresh=draw;d.dataset.admin=String(admin);d.querySelector('input').oninput=draw;d.querySelector('.easy-close-menu').onclick=()=>d.close();draw();if(!d.open)d.showModal();d.querySelector('.easy-close-menu').focus({preventScroll:true});d.onclose=()=>opener?.isConnected&&opener.focus({preventScroll:true});};
function easyActions(){var d=document.createElement('dialog');d.className='simple-catalog';d.innerHTML='<div class="simple-catalog-head"><h2>İŞLEMLER</h2><button type="button">KAPAT ×</button></div><div class="easy-action-list"></div>';d.querySelector('button').onclick=()=>d.close();[['match','MAÇ İŞLE','Tek maçın oyuncu değerlerini gir'],['lineup','KADRO OLUŞTUR','Kadro hazırla ve yayınla'],['bulk_statistics','TOPLU İSTATİSTİK','Sezon toplamlarını düzenle']].forEach(([key,label,help])=>{var target=simplePick(key);if(!target||target.hidden)return;var b=document.createElement('button');b.innerHTML='<strong>'+label+'</strong><small>'+help+'</small>';b.onclick=()=>{d.close();simpleActivate(target);};d.querySelector('.easy-action-list').appendChild(b);});document.body.appendChild(d);d.onclose=()=>d.remove();d.showModal();}

function easyNavIcon(key){
 const paths={tasks:'<rect x="4" y="3" width="16" height="18" rx="3"/><path d="m8 11 3 3 5-6M8 18h8"/>',home:'<path d="m3 10 9-7 9 7v10H3Z"/><path d="M9 20v-7h6v7"/>',players:'<circle cx="9" cy="7" r="3"/><path d="M3 21v-3a6 6 0 0 1 12 0v3M16 4a3 3 0 0 1 0 6M17 13a5 5 0 0 1 4 5v3"/>',actions:'<path d="M8 4H4v17h16V9M8 2h8v5H8Z"/><path d="m11 16 8-8 3 3-8 8-4 1Z"/>',messages:'<path d="M21 16H8l-5 4V4h18Z"/>',menu:'<path d="M3 6h18M3 12h18M3 18h18"/>'};
 return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+paths[key]+'</svg>';
}

function easyBottom(){var admin=!el('admin-view')?.classList.contains('hidden'),player=!el('player-view')?.classList.contains('hidden'),nav=el('easy-bottom');if(!nav){nav=document.createElement('nav');nav.id='easy-bottom';nav.setAttribute('aria-label','Sabit ana gezinme');document.body.appendChild(nav);}nav.hidden=!admin&&!player;document.body.classList.toggle('easy-nav-active',admin||player);if(nav.hidden){easyContext('');return;}var defs=admin?[['home','Ana Sayfa',simpleHome],['players','Oyuncular',()=>simpleActivate(simplePick('roster'))],['actions',!!staffState?'Görevler':'İşlemler',!!staffState?()=>openControlList(supabase,'mine'):easyActions],['messages','Mesajlar',()=>simpleActivate(simplePick('messages'))],['menu','Menü',e=>simpleCatalog(true,e.currentTarget)]]:[['home','Ana Sayfa',()=>setPlayerPage('hub_profile')],['players','İstatistiklerim',()=>setPlayerPage('stats')],['actions','Takımım',()=>setPlayerPage('hub_team')],['messages','Mesajlarım',()=>setPlayerPage('manager_messages')],['menu','Menü',e=>simpleCatalog(false,e.currentTarget)]];nav.innerHTML='';defs.filter(x=>!admin||x[0]!=='messages'||staffCan('messages')).forEach(([key,label,act])=>{var b=document.createElement('button');b.type='button';b.innerHTML=easyNavIcon(admin&&key==='actions'&&!!staffState?'tasks':key)+'<span>'+safe(label)+'</span>';b.dataset.easyTab=key;b.onclick=act;var active=admin?(entryMode?'actions':dashboardPage==='hub_home'?'home':dashboardPage==='roster'?'players':dashboardPage==='messages'?'messages':'actions'):(playerDashboardPage==='hub_profile'?'home':playerDashboardPage==='stats'?'players':playerDashboardPage==='manager_messages'?'messages':playerDashboardPage==='hub_team'?'actions':'menu');b.setAttribute('aria-current',String(active===key));nav.appendChild(b);});if(!admin&&player)updatePlayerMailBadge(playerMailUnread);}
let leaveHomeRequest=0;
async function easyLeaveHome(){
 var menu=el('simple-admin-menu');if(!menu)return;
 var box=el('easy-leave-home');if(!box){box=document.createElement('aside');box.id='easy-leave-home';box.className='card';menu.after(box);}
 var visible=staffCan('leaves')&&dashboardPage==='hub_home';box.hidden=!visible;if(!visible)return;
 if(!box.firstChild)box.innerHTML='<details><summary>İZİNLİ OYUNCULAR / YÖNETİCİLER</summary><p>Yükleniyor…</p></details>';
 var request=++leaveHomeRequest;
 try{
  var r=await supabase.from('club_leave_periods').select('*').eq('enabled',true).lte('starts_on',clubToday()).gte('ends_on',clubToday()).order('ends_on'),reasons=await supabase.from('club_leave_reasons').select('leave_id,reason');
  if(r.error)throw r.error;if(reasons.error)throw reasons.error;
  if(request!==leaveHomeRequest||!box.isConnected||!staffCan('leaves'))return;
  var map=new Map(reasons.data.map(x=>[x.leave_id,x.reason])),signature=JSON.stringify([r.data,reasons.data]);
  if(box.dataset.signature===signature)return;
  box.dataset.signature=signature;var wasOpen=!!box.querySelector('details')?.open;
  box.innerHTML='<details '+(wasOpen?'open':'')+'><summary>İZİNLİ OYUNCULAR / YÖNETİCİLER · '+r.data.length+' KİŞİ</summary><div class="leave-home-content">'+r.data.map(x=>'<article><strong>'+safe(x.person_name)+'</strong><p>'+safe(clubDate(x.starts_on))+' – '+safe(clubDate(x.ends_on))+'</p><p>İZİN NEDENİ: '+safe(map.get(x.id)||'Belirtilmedi')+'</p></article>').join('')+(!r.data.length?'<p>Şu anda aktif izin yok.</p>':'')+'<button type="button">İZİNLERİ YÖNET</button></div></details>';
  box.querySelector('button').onclick=()=>simpleActivate(el('dashboard-nav')?.querySelector('.leave-nav'));
 }catch(e){if(request===leaveHomeRequest&&!box.dataset.signature)box.innerHTML='<p>İzinler yüklenemedi. Bölümü yeniden açarak deneyebilirsin.</p>';}
}
window.addEventListener('mksk-leaves-updated',()=>{if(!el('admin-view')?.classList.contains('hidden'))void easyLeaveHome();});
var easyAdminShell=simpleAdminShell;simpleAdminShell=function(){easyAdminShell();var box=el('simple-admin-menu'),grid=box?.querySelector('.simple-fast-grid');if(grid)grid.hidden=dashboardPage!=='hub_home';if(box&&staffCan('roster')&&!box.querySelector('.easy-add-player')){var b=document.createElement('button');b.type='button';b.className='easy-add-player';b.textContent='+ OYUNCU EKLE';b.onclick=()=>{simpleActivate(simplePick('roster'));var area=el('add-player-area');if(area){area.hidden=false;area.open=true;area.scrollIntoView({block:'start',behavior:'smooth'});}};box.appendChild(b);}easyBottom();};
var easyPlayerShell=simplePlayerShell;simplePlayerShell=function(){easyPlayerShell();var nav=el('simple-player-menu')?.querySelector('.simple-player-tabs');if(nav)nav.hidden=true;easyBottom();};
var easyAdminPage=setDashboardPage;setDashboardPage=function(p){easyContext('');easyAdminPage(p);easyBottom();var box=el('easy-leave-home');if(box)box.hidden=p!=='hub_home';if(p==='hub_home')void easyLeaveHome();};
var easyPlayerPage=setPlayerPage;setPlayerPage=function(p){easyContext('');easyPlayerPage(p);easyBottom();};
var easyShow=show;show=function(id){var r=easyShow(id);easyBottom();return r;};
var easyLoad=loadAdmin;loadAdmin=async function(){await easyLoad();easyBottom();if(dashboardPage==='hub_home')await easyLeaveHome();};
async function easyRecallList(){var host=el('admin-inbox')?.querySelector('.broadcast-box');if(!host||!staffCan('messages'))return;var box=host.querySelector('.easy-recalls');if(!box){box=document.createElement('section');box.className='easy-recalls';host.appendChild(box);}box.innerHTML='<h4>GÖNDERİLEN ÖNEMLİ MESAJLAR / GERİ ÇEK</h4><p>Yükleniyor…</p>';var r=await supabase.rpc('club_recall_message',{p_action:'list'});if(!box.isConnected)return;if(r.error){box.innerHTML='<p>Geçmiş alınamadı: '+safe(r.error.message)+'</p>';return;}box.innerHTML='<h4>GÖNDERİLEN ÖNEMLİ MESAJLAR / GERİ ÇEK</h4>'+(r.data.length?r.data.map(m=>'<article><p>'+safe(m.body)+'</p><small>'+safe(new Date(m.created_at).toLocaleString('tr-TR'))+' · '+m.recipient_count+' alıcı · '+m.read_count+' okundu</small><p>'+(m.recalled_at?'GERİ ÇEKİLDİ':'<button type="button" data-recall="'+m.id+'">MESAJI HERKESTEN GERİ ÇEK</button>')+'</p><span role="status"></span></article>').join(''):'<p>Önemli toplu mesaj yok.</p>');box.querySelectorAll('[data-recall]').forEach(b=>b.onclick=async()=>{if(!confirm('Bu toplu önemli mesaj tüm alıcılardan geri çekilecek. Daha önce okunanlar geri alınamaz. Onaylıyor musun?'))return;b.disabled=true;var q=await supabase.rpc('club_recall_message',{p_action:'recall',p_batch:b.dataset.recall});if(q.error){b.closest('article').querySelector('[role=status]').textContent=q.error.message;b.disabled=false;}else await easyRecallList();});}
var easyMessages=cmMessages;cmMessages=async function(admin){await easyMessages(admin);if(admin)await easyRecallList();};
(function(){var s=document.createElement('style');s.textContent='body.easy-nav-active{padding-bottom:calc(82px + env(safe-area-inset-bottom))!important}#easy-bottom{position:fixed;bottom:0;left:0;right:0;z-index:8000;display:flex;gap:4px;padding:8px 6px calc(8px + env(safe-area-inset-bottom));background:#eff3ff;border-top:1px solid #8b9aba;box-shadow:0 -4px 18px #0b1b3526}#easy-bottom[hidden]{display:none!important}#easy-bottom button{flex:1;min-width:0;min-height:48px;font-size:11px!important;padding:8px 2px!important;line-height:1.4!important;border:1px solid transparent!important;border-radius:10px;background:transparent!important;color:#23395e!important;word-break:normal!important;overflow-wrap:normal!important;white-space:normal!important}#easy-bottom button[aria-current=true]{background:#345f88!important;color:#fff!important}.easy-add-player{margin:10px 0 0;padding:11px!important;font-size:12px!important;background:#295e68!important;color:#fff!important}.easy-person-context{position:sticky;top:0;z-index:8;padding:10px 14px;background:#e6effb!important;color:#27344b!important;border:1px solid #547aa8;border-radius:10px;line-height:1.5}.easy-person-context small,.easy-person-context strong,.easy-person-context span{display:block;color:inherit!important;-webkit-text-fill-color:currentColor!important}.easy-person-context small{font-size:10px!important}.easy-person-context strong{font-size:16px!important}.easy-person-context span{font-size:11px!important}.easy-global-context{position:fixed;top:0;left:0;right:0;z-index:8500;border-radius:0}.easy-person-context[hidden]{display:none!important}.easy-catalog-groups h3{font-size:15px!important;border-bottom:1px solid #9ba9c4;padding:10px 0;margin-top:18px}.easy-catalog-groups button,.easy-action-list button{display:block;width:100%;text-align:left;padding:13px!important;margin:8px 0;border-radius:12px;min-height:48px;background:linear-gradient(120deg,#34597d,#624d81)!important;color:#fff!important}.easy-catalog-groups strong,.easy-catalog-groups small,.easy-action-list strong,.easy-action-list small{display:block;line-height:1.5}.easy-catalog-groups small,.easy-action-list small{font-size:11px!important;font-weight:400;margin-top:4px}.easy-menu-search summary{font-size:12px;cursor:pointer;padding:10px}.easy-menu-search input{width:100%;padding:12px;font-size:16px}.easy-recalls article,#easy-leave-home article{padding:12px;border:1px solid #a5b1c9;border-radius:12px;margin:10px 0;overflow-wrap:anywhere}.easy-recalls p{white-space:pre-wrap}.easy-recalls button{min-height:44px;background:#893e5d!important;color:#fff!important}#easy-leave-home h3{font-size:16px!important}#easy-leave-home p{font-size:13px;line-height:1.6}.leave-panel textarea{width:100%;box-sizing:border-box;padding:12px;border-radius:10px;font-size:16px}html[data-theme=dark] #easy-bottom{background:#14243c;border-color:#7185a5}html[data-theme=dark] #easy-bottom button{color:#e4edff!important;-webkit-text-fill-color:#e4edff!important}html[data-theme=dark] #easy-bottom button[aria-current=true]{background:#4c5686!important;color:#fff!important}html[data-theme=dark] #easy-leave-home{background:#20324b!important;color:#f0f4ff!important;border-color:#8b9cb9}html[data-theme=dark] #easy-leave-home p,html[data-theme=dark] #easy-leave-home h3,html[data-theme=dark] #easy-leave-home strong{color:#f0f4ff!important;-webkit-text-fill-color:#f0f4ff!important}.simple-player-tabs[hidden],.simple-fast-grid[hidden]{display:none!important}';document.head.appendChild(s);})();

function easyRecentCard(){var menu=el('simple-admin-menu');if(!menu)return;var box=el('easy-recent-players');if(!box){box=document.createElement('aside');box.id='easy-recent-players';box.className='card';menu.after(box);}box.hidden=dashboardPage!=='hub_home'||!easyRecent.length;if(box.hidden)return;box.innerHTML='<h3>SON BAKTIĞIM OYUNCULAR</h3>';easyRecent.filter(p=>clubMetadataRows.some(x=>x.id===p.id)).forEach(p=>{var b=document.createElement('button');b.type='button';b.textContent=p.full_name+' · #'+(p.jersey_number??'—');b.onclick=()=>{simpleActivate(simplePick('roster'));openPlayerEditor(p.id);};box.appendChild(b);});}
var recentPageBase=setDashboardPage;setDashboardPage=function(p){recentPageBase(p);easyRecentCard();};var recentShowBase=show;show=function(id){if(id==='login-view'){easyRecent=[];el('easy-recent-players')?.remove();easyContext('');}return recentShowBase(id);};

// Unified data-entry workspace; existing atomic save paths remain unchanged.
var entryMode='';
function entryToolbar(){var b=el('entry-workspace');if(!b){b=document.createElement('section');b.id='entry-workspace';b.className='card';el('simple-admin-menu').after(b);}b.hidden=false;b.innerHTML='<h2>VERİ GİRİŞİ</h2><p>Yeni maç kaydet veya mevcut sezon toplamını düzelt.</p><div class="entry-tabs"></div>';[['match','YENİ MAÇ','matches'],['totals','SEZON TOPLAMI DÜZELT','statistics']].filter(x=>staffCan(x[2])).forEach(([key,label])=>{var x=document.createElement('button');x.type='button';x.textContent=label;x.setAttribute('aria-pressed',String(entryMode===key));x.onclick=()=>entryOpen(key);b.querySelector('div').appendChild(x);});return b;}
function entryOpen(mode){mode=mode||(staffCan('matches')?'match':'totals');if(!staffCan(mode==='match'?'matches':'statistics'))return;var bulk=el('bulk-stat-dialog');if(bulk?.open){if(bulkStatSaving)return;if(bulkStatDirty&&!confirm('Kaydedilmemiş sezon değişiklikleri var. Kaydetmeden devam edilsin mi?'))return;bulk.close();}bulkStatDirty=false;entryMode='';simpleActivate(simplePick('roster'));['roster-list','roster-filters','roster','add-player-area','share-actions','team-summary','birthday-notice','season-controls','search'].forEach(id=>{if(el(id))el(id).hidden=true;});entryMode=mode;if(mode==='match'){simpleActivate(simplePick('match'));entryMode=mode;}else{if(el('club-tools-panel'))el('club-tools-panel').hidden=true;openBulkStats();}if(el('add-player-area'))el('add-player-area').hidden=true;if(el('club-search-launch'))el('club-search-launch').hidden=true;var title=document.querySelector('.admin-heading h2');if(title)title.textContent='VERİ GİRİŞİ';if(!document.querySelector('dialog[open]'))window.MKSK_SCROLL_SECTION?.(entryToolbar());easyBottom();}
easyActions=function(){if(staffCan('matches'))return entryOpen();simpleCatalog(true);};
var entryPageBase=setDashboardPage;setDashboardPage=function(p){entryMode='';var bulk=el('bulk-stat-dialog');if(bulk?.open&&bulk.classList.contains('entry-inline'))bulk.hidden=true;if(el('entry-workspace'))el('entry-workspace').hidden=true;entryPageBase(p);if(el('club-search-launch'))el('club-search-launch').hidden=false;var add=el('players-add-launch');if(add)add.hidden=p!=='roster';};
var entryShellBase=simpleAdminShell;simpleAdminShell=function(){entryShellBase();el('simple-admin-menu')?.querySelector('.easy-add-player')?.remove();el('players-add-launch')?.remove();var a=el('add-player-area');if(a&&dashboardPage==='roster'&&!entryMode){el('simple-admin-menu').after(a);var summary=a.querySelector('summary');if(summary)summary.textContent='+ OYUNCU EKLE';}};
var entryLoadBase=loadAdmin;loadAdmin=async function(){await entryLoadBase();var nav=el('dashboard-nav');if(nav&&!nav.querySelector('[data-page=data_entry]')&&(staffCan('matches')||staffCan('statistics'))){var b=document.createElement('button');b.type='button';b.dataset.page='data_entry';b.textContent='VERİ GİRİŞİ';b.onclick=()=>entryOpen();nav.appendChild(b);}};
(function(){var s=document.createElement('style');s.textContent='#entry-workspace[hidden],#players-add-launch[hidden],dialog.entry-inline[hidden]{display:none!important}#entry-workspace{scroll-margin-top:90px;padding:16px}#entry-workspace h2{font-size:20px!important}.entry-tabs{display:flex;gap:10px;flex-wrap:wrap}.entry-tabs button,#players-add-launch{min-height:46px;background:#285f70!important;color:#fff!important;padding:12px!important}.entry-tabs button[aria-pressed=true]{outline:3px solid #77baca}dialog.entry-inline{position:relative;inset:auto;width:100%;max-width:100%;max-height:none;margin:16px 0;box-sizing:border-box}.entry-inline .bulk-table-wrap{max-height:62vh}.entry-inline footer{position:sticky;bottom:72px}.entry-inline header{position:static}#birthday-notice{background:#e8f3f6!important;border-color:#6098a5!important;color:#234657!important}#birthday-notice :is(h3,strong,p,span,small){color:#234657!important;-webkit-text-fill-color:#234657!important}html[data-theme=dark] #birthday-notice{background:#17343d!important;border-color:#5895a0!important}html[data-theme=dark] #birthday-notice :is(h3,strong,p,span,small){color:#e4f5f8!important;-webkit-text-fill-color:#e4f5f8!important}html[data-theme=dark] #entry-workspace{background:#20334a!important;color:#f1f6ff!important}html[data-theme=dark] #entry-workspace :is(h2,p){color:#f1f6ff!important}.ct-match-player,.ct-wizard-heading{scroll-margin-top:94px}.ct-wizard-heading{position:static!important}.leave-panel textarea{background:#fff;color:#172d48}html[data-theme=dark] .leave-panel textarea{background:#122138!important;color:#fff!important;-webkit-text-fill-color:#fff!important;border:1px solid #889abb}';document.head.appendChild(s);})();

// Full administrators: assignments are explicit, versioned and audited on the server.
async function mountPrimaryAdmins(){var host=el('staff-panel');if(!host||!staffState?.owner)return;var box=document.createElement('section');box.className='primary-admin-box';host.querySelector('h3').after(box);box.innerHTML='<h3>ANA YÖNETİCİ ATA / KALDIR</h3><p role="status">Kişiler yükleniyor…</p>';try{var r=await supabase.rpc('club_primary_admin',{p_action:'list'});if(r.error)throw r.error;if(!host.isConnected||dashboardPage!=='staff')return;var people=r.data.people||[],uid=r.data.user_id;box.innerHTML='<h3>ANA YÖNETİCİ ATA / KALDIR</h3><p>Seçtiğin kişi tüm alanları kullanabilir, diğer kişilere yetki verebilir ve ana yönetici atayabilir. Kurucu hesabın korunur.</p><label>KİŞİ SEÇ<select class="primary-person"><option value="">Ad soyad seç</option>'+people.map(p=>'<option value="'+safe(p.id)+'">'+safe(p.name)+(p.founder?' · KURUCU':(p.assigned||p.primary)?' · ANA YÖNETİCİ':p.manager?' · YÖNETİCİ':' · OYUNCU')+'</option>').join('')+'</select></label><div class="primary-person-actions"></div><p class="primary-feedback" role="status"></p>';var select=box.querySelector('select'),out=box.querySelector('.primary-person-actions'),msg=box.querySelector('.primary-feedback');out.innerHTML='<button type="button" disabled>ANA YÖNETİCİ YAP · ÖNCE KİŞİ SEÇ</button>';select.onchange=()=>{msg.textContent='';var p=people.find(x=>x.id===select.value);out.replaceChildren();if(!p){out.innerHTML='<button type="button" disabled>ANA YÖNETİCİ YAP · ÖNCE KİŞİ SEÇ</button>';return;}var info=document.createElement('p');info.textContent=p.founder?'KURUCU · Bu hesabın yetkisi kaldırılamaz.':p.id===uid?'Kendi ana yönetici yetkini buradan değiştiremezsin.':p.assigned&&!p.primary?'Ana yönetici süresi doldu. Süreyi yenileyebilir veya yetkiyi kaldırabilirsin.':p.primary?'ANA YÖNETİCİ · Tüm alanlar ve yetki dağıtımı açık.':'Ana yönetici değil. Mevcut sınırlı yetkileri ayrı bölümden yönetebilirsin.';out.appendChild(info);if(p.founder||p.id===uid)return;var b=document.createElement('button');b.type='button';b.className=(p.assigned||p.primary)?'primary-revoke':'primary-grant';b.textContent=(p.assigned||p.primary)?'ANA YÖNETİCİLİĞİ KALDIR':'ANA YÖNETİCİ YAP';var duration=document.createElement('div');duration.innerHTML=staffDurationMarkup(p.expires_at);out.appendChild(duration);if(p.assigned||p.primary){var renew=document.createElement('button');renew.type='button';renew.textContent='YETKİ SÜRESİNİ GÜNCELLE';renew.onclick=async()=>{var d=staffDurationValue(duration.querySelector('select'));if(!('duration_days' in d)){msg.textContent='Yeni bir süre seç.';return;}if(!confirm(p.name+' için yetki süresi güncellensin mi?'))return;renew.disabled=true;try{var q=await supabase.rpc('club_primary_admin',{p_action:'set',p_data:{user_id:p.id,enabled:true,version:p.version,...d}});if(q.error)throw q.error;await openStaffPanel();}catch(e){msg.textContent=e.message;renew.disabled=false;}};out.appendChild(renew);}b.onclick=async()=>{var want=!(p.assigned||p.primary),warning=want?p.name+' ANA YÖNETİCİ olacak. Tüm verileri yönetebilir, başkalarına yetki verebilir, ana yönetici atayabilir ve kurucu dışındaki ana yöneticilerin yetkisini kaldırabilir. Onaylıyor musun?':p.name+' için ANA YÖNETİCİ yetkisi kaldırılacak. Tüm işlem alanları kapalı başlayacak; istersen alttaki bölümden sınırlı yetki verebilirsin. Onaylıyor musun?';if(!confirm(warning))return;b.disabled=true;msg.textContent='Kaydediliyor…';try{await staffRefresh();if(!staffState?.owner)throw Error('Ana yönetici yetkin değişti.');var q=await supabase.rpc('club_primary_admin',{p_action:'set',p_data:{user_id:p.id,enabled:want,version:p.version,...(want?staffDurationValue(duration.querySelector('select')):{})}});if(q.error)throw q.error;await openStaffPanel();var feedback=el('staff-panel')?.querySelector('.primary-feedback');if(feedback)feedback.textContent=p.name+(want?' ana yönetici yapıldı.':' için ana yöneticilik kaldırıldı; işlem yetkileri kapatıldı.');}catch(e){msg.textContent='Kaydedilemedi: '+e.message;b.disabled=false;}};out.appendChild(b);};}catch(e){box.innerHTML='<h3>ANA YÖNETİCİ ATA / KALDIR</h3><p role="alert">Liste alınamadı: '+safe(e.message)+'</p>';}}
var primaryStaffBase=openStaffPanel;openStaffPanel=async function(){await primaryStaffBase();await mountPrimaryAdmins();};
(function(){var s=document.createElement('style');s.textContent='.primary-admin-box{padding:16px;margin:18px 0;border:2px solid #458da0;border-radius:16px;background:#e4f2f5;color:#193b4e}.primary-admin-box h3{font-size:18px!important}.primary-admin-box p{font-size:14px!important;line-height:1.65!important}.primary-admin-box button{width:100%;min-height:48px!important;background:#246979!important;color:#fff!important;-webkit-text-fill-color:#fff!important}.primary-admin-box .primary-revoke{background:#843e59!important}.primary-admin-box select{font-size:16px!important}.primary-feedback{font-weight:700}.primary-feedback:empty{display:none}html[data-theme=dark] .primary-admin-box{background:#183943!important;border-color:#71afbc!important;color:#edfaff!important}html[data-theme=dark] .primary-admin-box :is(h3,p,label){color:#edfaff!important;-webkit-text-fill-color:#edfaff!important}html[data-theme=dark] .primary-admin-box select{background:#102939!important;color:#fff!important;-webkit-text-fill-color:#fff!important;border-color:#8eb4c1!important}';document.head.appendChild(s);})();

var primaryShellBase=simpleAdminShell;simpleAdminShell=function(){primaryShellBase();var host=el('simple-admin-menu');if(!host||!staffState?.owner)return;var b=document.createElement('button');b.type='button';b.className='primary-shortcut';b.textContent='YETKİLER / ANA YÖNETİCİ';b.onclick=openStaffPanel;host.appendChild(b);};
var primaryApplyBase=staffApply;staffApply=function(){primaryApplyBase();document.querySelectorAll('.primary-shortcut').forEach(b=>b.hidden=!staffState?.owner);};
(function(){var s=document.createElement('style');s.textContent='.primary-shortcut{margin:8px 0 0 8px;min-height:44px!important;padding:11px!important;font-size:12px!important;background:#246979!important;color:#fff!important;-webkit-text-fill-color:#fff!important}.primary-shortcut[hidden]{display:none!important}';document.head.appendChild(s);})();
var quickEntryApp=null,quickAdminBase=loadAdmin;loadAdmin=async function(){await quickAdminBase();if(!quickEntryApp)quickEntryApp=initQuickEntry({db:()=>supabase,can:area=>staffCan(area)||(area==='statistics'&&staffCan('matches')),season:()=>selectedSeason,openPlayer:id=>playerHubInstance?.dossier(id),openDirectory:()=>playerHubInstance?.openDirectory(),openMatch:()=>staffCan('matches')?matchCards.open():null,changed:()=>{void loadAdmin();}});quickEntryApp.setup();};
var legacyEntryOpen=entryOpen;entryOpen=function(){if(quickEntryApp)return quickEntryApp.open();return legacyEntryOpen.apply(this,arguments);};
var oldQuickBulk=openBulkStats;openBulkStats=function(){return quickEntryApp?quickEntryApp.open():oldQuickBulk();};
document.addEventListener('click',function(e){var b=e.target.closest('[data-club-tool="match"]');if(!b||!quickEntryApp)return;e.preventDefault();e.stopImmediatePropagation();void matchCards.open();},true);
function hideLegacyEntryLinks(){document.querySelectorAll('#dashboard-nav [data-club-tool="match"],#dashboard-nav [data-page="bulk_statistics"],#dashboard-nav [data-page="data_entry"],#dashboard-nav .hub-matches').forEach(b=>b.hidden=true);}
var quickStaffApply=staffApply;staffApply=function(){quickStaffApply();hideLegacyEntryLinks();quickEntryApp?.setup();};
var quickInstallBulk=installBulkStats;installBulkStats=function(){quickInstallBulk();hideLegacyEntryLinks();};
var legacyMetadataSave=savePlayer;savePlayer=async function(e){e.preventDefault();var f=e.target,msg=f.querySelector('.save-message');try{var latest=await supabase.from('player_season_stats').select('*').eq('player_id',f.dataset.id).eq('season',selectedSeason).maybeSingle();if(latest.error)throw latest.error;Object.keys(statLabels).forEach(k=>{var input=f.querySelector('[name="'+k+'"]');if(input)input.value=latest.data?.[k]??0;});return await legacyMetadataSave(e);}catch(error){if(msg)msg.textContent='Kaydedilemedi: '+error.message;return false;}};

var playerHubInstance=null,playerHubLoadAdmin=loadAdmin;
loadAdmin=async function(){await playerHubLoadAdmin();if(!playerHubInstance)playerHubInstance=initPlayerHub({db:supabase,can:area=>staffCan(area),owner:()=>!!staffState?.owner,canDismiss:canDismissManager,season:()=>selectedSeason,edit:hubOpenPlayerEditor,canAssign:id=>staffCan('messages')&&accountRoles[id]==='admin',assign:id=>openTaskAssignment(id),dates:async id=>{const r=await supabase.from('players').select('id,full_name,birth_date,joined_at,join_year,team_left_on').eq('id',id).single();if(r.error)throw r.error;return editClubDates(r.data);},action:hubDossierAction,monthly:(id,root,month)=>openClubMonthlyReport(false,id,root,month),matches:()=>matchCards.open('saved'),changed:async()=>{await loadAdmin();},mountInvite:mountPlayerInvite});};
var hubPageAllowed=staffPageAllowed;staffPageAllowed=function(page){if(page==='player_files')return staffCan('roster');if(page==='roster_order')return !!staffState?.owner;if(page==='match_cards')return staffCan('matches');return hubPageAllowed(page);};
var matchPlayerShell=simplePlayerShell;simplePlayerShell=function(){matchPlayerShell();const box=el('simple-player-menu');if(box&&!box.querySelector('.player-match-cards')){const b=document.createElement('button');b.type='button';b.className='player-match-cards';b.textContent='MAÇLARIM VE FORM';b.onclick=()=>{setPlayerPage('form_graph');el('player-form-chart')?.querySelector('.form-games')?.scrollIntoView({block:'start'});};box.appendChild(b);}};



var seasonOverviewInstance=null;
function ensureSeasonOverview(){if(!seasonOverviewInstance)seasonOverviewInstance=initSeasonOverview({db:()=>supabase,season:()=>selectedSeason,adminPage:()=>dashboardPage,playerPage:()=>playerDashboardPage,canSelect:()=>staffCan('report_selection')});return seasonOverviewInstance;}
var seasonOverviewAdmin=loadAdmin;loadAdmin=async function(){await seasonOverviewAdmin();ensureSeasonOverview().refresh();};
var seasonOverviewPlayer=loadPlayer;loadPlayer=async function(id){await seasonOverviewPlayer(id);ensureSeasonOverview().refresh();};
var seasonOverviewAdminPage=setDashboardPage;setDashboardPage=function(p){seasonOverviewAdminPage(p);seasonOverviewInstance?.sync();};
var seasonOverviewPlayerPage=setPlayerPage;setPlayerPage=function(p){seasonOverviewPlayerPage(p);seasonOverviewInstance?.sync();};
var seasonOverviewShow=show;show=function(id){if(id==='login-view')seasonOverviewInstance?.clear();return seasonOverviewShow(id);};
var seasonOverviewAllowed=staffPageAllowed;staffPageAllowed=function(page){return page==='stat_overview'?!!staffState:seasonOverviewAllowed(page);};

async function downloadFreeJerseyCard(numbers,date){
 const logo=await loadClubLogo();
 const canvas=document.createElement('canvas');
 const columns=9, tileWidth=104, tileHeight=72, gap=8, left=40, top=232;
 canvas.width=1080;
 canvas.height=top+Math.ceil(numbers.length/columns)*(tileHeight+gap)+32;
 const ctx=canvas.getContext('2d');
 ctx.fillStyle='#10294b';
 ctx.fillRect(0,0,canvas.width,canvas.height);
 ctx.drawImage(logo,40,36,120,120);
 ctx.fillStyle='#c5ddf8';
 ctx.font='bold 26px Arial';
 ctx.fillText('MKSK 2008',184,76);
 ctx.fillStyle='#fff';
 ctx.font='bold 47px Arial';
 ctx.fillText('BOŞ FORMA NUMARALARI',184,134);
 ctx.fillStyle='#d9e9ff';
 ctx.font='28px Arial';
 ctx.fillText(clubDate(date)+'  ·  '+numbers.length+' boş numara',left,194);
 ctx.textAlign='center';
 ctx.textBaseline='middle';
 ctx.font='bold 34px Arial';
 numbers.forEach((number,index)=>{
   const x=left+(index%columns)*(tileWidth+gap);
   const y=top+Math.floor(index/columns)*(tileHeight+gap);
   ctx.fillStyle='#e1edfc';
   ctx.fillRect(x,y,tileWidth,tileHeight);
   ctx.fillStyle='#10294b';
   ctx.fillText(String(number),x+tileWidth/2,y+tileHeight/2);
 });
 const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
 if(!blob)throw new Error('Görsel oluşturulamadı.');
 const url=URL.createObjectURL(blob);
 const link=document.createElement('a');
 link.href=url;
 link.download='mksk-bos-forma-numaralari-'+date+'.png';
 document.body.append(link);
 link.click();
 link.remove();
 setTimeout(()=>URL.revokeObjectURL(url),30000);
}

async function openFreeJerseysReadOnly(){
 if(!staffCan('roster')&&!staffCan('free_jerseys'))return;
 const dialog=document.createElement('dialog');
 dialog.className='player-hub-dialog jersey-share-dialog';
 dialog.setAttribute('aria-labelledby','jersey-share-title');
 dialog.innerHTML=`<header class="jersey-share-toolbar">
   <button type="button" class="jersey-share-download" disabled>Görseli indir</button>
   <form method="dialog"><button>Kapat</button></form>
 </header>
 <article class="jersey-share-card">
   <div class="jersey-share-brand">
     <img src="güncel logo.jfif" alt="MKSK logosu" width="48" height="48">
     <div><p>MKSK 2008</p><h2 id="jersey-share-title">Boş Forma Numaraları</h2></div>
   </div>
   <p class="jersey-share-meta"><time></time><span role="status">Numaralar yükleniyor…</span></p>
   <ul class="jersey-share-grid" aria-label="Müsait forma numaraları" hidden></ul>
 </article><p class="jersey-share-feedback" role="status" hidden></p>`;
 dialog.addEventListener('close',()=>dialog.remove(),{once:true});
 document.body.append(dialog);
 dialog.showModal();

 const status=dialog.querySelector('[role=status]');
 try{
   let numbers;
   if(staffCan('roster')){
     await refreshClubMetadata();
     numbers=freeJerseyNumbers(clubMetadataRows);
   }else{
     const result=await supabase.rpc('club_free_jerseys');
     if(result.error)throw result.error;
     numbers=result.data;
   }
   if(!dialog.isConnected)return;
   const date=dialog.querySelector('time');
   date.dateTime=clubToday();
   date.textContent=clubDate(date.dateTime);
   status.textContent=numbers.length ? numbers.length+' boş numara' : 'Boş forma numarası kalmadı';
   const grid=dialog.querySelector('ul');
   for(const number of numbers){
     const item=document.createElement('li');
     item.textContent=number;
     grid.append(item);
   }
   grid.hidden=!numbers.length;
   const download=dialog.querySelector('.jersey-share-download');
   const feedback=dialog.querySelector('.jersey-share-feedback');
   download.disabled=!numbers.length;
   download.onclick=async()=>{
     download.disabled=true;
     feedback.hidden=true;
     try{await downloadFreeJerseyCard(numbers,date.dateTime);}
     catch(error){feedback.textContent='Görsel indirilemedi. Tekrar dene.';feedback.hidden=false;}
     finally{download.disabled=false;}
   };
 }catch(error){
   status.textContent='Numaralar yüklenemedi. Kapatıp tekrar aç.';
 }
}

function openManagerAccess(){if(!staffState?.owner)return;var d=document.createElement('dialog');d.className='player-hub-dialog';d.innerHTML='<header><h2>YETKİLENDİRME</h2><button type="button" class="close">KAPAT ×</button></header><label>OYUNCU SEÇ<select><option value="">SEÇ</option></select></label><p class="person-status"></p><div class="hub-person-list"><button type="button" class="role" disabled>YÖNETİCİ YAP</button><button type="button" class="primary">ANA YÖNETİCİ / İŞLEM ALANLARI</button></div><div class="manager-task-slot"></div>';
 var s=d.querySelector('select'),b=d.querySelector('.role');document.querySelectorAll('.player-edit').forEach(f=>{var o=document.createElement('option');o.value=f.dataset.id;o.textContent=f.querySelector('[name=full_name]').value;s.appendChild(o);});s.onchange=()=>{b.disabled=!s.value||!accountRoles[s.value];b.classList.toggle('manager-dismiss',accountRoles[s.value]==='admin');b.textContent=accountRoles[s.value]==='admin'?'GÖREVDEN AL':'YÖNETİCİ YAP';d.querySelector('.person-status').textContent=s.value&&!accountRoles[s.value]?'Önce oyuncunun hesabı bağlanmalı.':'';d.querySelector('.manager-task-slot').replaceChildren();};b.onclick=async()=>{if(!staffState?.owner||!s.value)return;await changeManagerRole(s.value,b);s.onchange();};d.querySelector('.primary').onclick=()=>{d.close();void openStaffPanel();};d.querySelector('.close').onclick=()=>d.close();d.onclose=()=>d.remove();document.body.appendChild(d);d.showModal();
}

// Compact list navigation, shared with the player waiting-work card.
async function openDossierAction(kind,id,name){
 if(kind==='match'||kind==='discipline'||kind==='training'){if(kind==='discipline'?!staffCan('penalties'):kind==='training'?!staffCan('training'):!staffCan('statistics')&&!staffCan('matches'))return;await quickEntryApp?.open(id);if(kind==='discipline')document.querySelector('.quick-entry [name=discipline_referrals],.quick-entry [data-key=discipline_referrals]')?.scrollIntoView({block:'center'});return;}
 if(kind==='penalties'){
  if(!staffCan('penalties'))return;setDashboardPage('penalties');var panel=el('admin-penalties');
  panel?.querySelectorAll('select[name=player_id],select[name=player]').forEach(s=>{if(Array.from(s.options).some(o=>o.value===id)){s.value=id;s.dispatchEvent(new Event('change',{bubbles:true}));}});
  var details=panel?.querySelector('form.new-penalty')?.closest('details');if(details)details.open=true;
  panel?.scrollIntoView({block:'start'});easyContext(name,'DİSİPLİN KURULU');return;
 }
 if(kind==='leave'){
  if(!staffCan('leaves')||!simpleActivate(simplePick('leaves')||simpleNative(true).find(b=>b.classList.contains('leave-nav'))))return;
  const form=el('admin-view')?.querySelector('.leave-panel:not([hidden]) form');
  if(form){form.elements.person_name.value=name;const details=form.closest('details');if(details)details.open=true;form.scrollIntoView({block:'start'});}
  return;
 }
 if(kind==='messages'){
  if(!staffCan('messages'))return;setDashboardPage('messages');await cmMessages(true);var s=el('admin-inbox')?.querySelector('.cm-compose select[name=player]');if(s){s.value=id;s.dispatchEvent(new Event('change',{bubbles:true}));s.closest('form').scrollIntoView({block:'start'});}easyContext(name,'MESAJ GÖNDER');
 }
}
function openTransferEntry(){
 if(!staffCan('roster'))return;
 const area=el('add-player-area');
 if(!area){if(el('admin-message'))el('admin-message').textContent='Transfer formu hazırlanıyor. Birkaç saniye sonra tekrar aç.';return;}
 setupNewPlayerDates();void updateTransferJoinPreview();
 sectionScrollCleanup();installCenteredStyle();
 return openCenteredSection({id:'transfer-center',title:'TRANSFER GİRİŞİ',nodes:[area],root:el('admin-view')||document.body,isAllowed:()=>staffCan('roster')});
}

function openShareMenu(){
 var d=document.createElement('dialog');d.className='player-hub-dialog';d.innerHTML='<header><h2>GÖRSEL VE ANALİZ PAYLAŞIMLARI</h2><button type="button">KAPAT ×</button></header><div class="hub-person-list"></div>';
 d.querySelector('button').onclick=()=>d.close();[['team','TAKIM LİSTESİ'],['goals','GOL KRALLIĞI'],['assists','ASİST KRALLIĞI'],['most','EN ÇOK MAÇA ÇIKANLAR'],['least','EN AZ MAÇA ÇIKANLAR']].forEach(([kind,label])=>{var b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=()=>{d.close();simpleActivate(simplePick('statistics'));void shareStats(kind);};d.querySelector('.hub-person-list').appendChild(b);});
 if(staffCan('roster')||staffCan('free_jerseys')){
   const button=document.createElement('button');
   button.type='button';
   button.textContent='BOŞ FORMA NUMARALARI';
   button.onclick=()=>{d.close();void openFreeJerseysReadOnly();};
   d.querySelector('.hub-person-list').append(button);
 }
 const status=document.createElement('p');
 status.setAttribute('role','status');
 for(const [kind,label,allowed] of [['archived','TAKIMDAN ÇIKARILAN OYUNCULAR',staffPageAllowed('deleted')],['dates','OYUNCU TARİHLERİ',staffCan('roster')]]){
   if(!allowed)continue;
   const button=document.createElement('button');
   button.type='button';button.textContent=label;
   button.onclick=async()=>{button.disabled=true;try{await sharePlayerList(kind,status);}finally{button.disabled=false;}};
   d.querySelector('.hub-person-list').append(button);
 }
 d.append(status);
 d.onclose=()=>d.remove();document.body.appendChild(d);d.showModal();
}
function arrangeHome(){var admin=el('admin-view');if(!admin||admin.classList.contains('hidden'))return;var home=el('admin-home-panel'),birthday=el('birthday-notice'),menu=el('simple-admin-menu'),leave=el('easy-leave-home');if(dashboardPage==='hub_home'){if(birthday&&menu)menu.after(birthday);if(leave&&birthday)birthday.after(leave);if(home)admin.appendChild(home);}}
var listAdminShell=simpleAdminShell;simpleAdminShell=function(){listAdminShell();var box=el('simple-admin-menu'),grid=box?.querySelector('.simple-fast-grid');if(!grid)return;grid.classList.add('list-navigation');grid.replaceChildren();var defs=[['files','OYUNCU YÖNETİMİ','Bilgiler, performans, raporlar ve takımdan çıkarma','roster'],['transfer','TRANSFER GİRİŞİ','Yeni oyuncu ekle','roster'],['entry','MAÇ İŞLE','Maç bilgisi, oyuncu ve kartlar',null],['overview','OYUNCU İSTATİSTİK ÖZETİ','Kompakt kartlar ve sezon liderleri',null],['lineup','KADRO OLUŞTUR','Kadro hazırla ve yayınla','lineup'],['shares','GÖRSEL VE ANALİZ PAYLAŞIMLARI','Takım listesi ve istatistik görselleri','statistics'],['penalties','DİSİPLİN KURULU','Disiplin sevk ve cezalar','penalties'],['messages','MESAJLAR','Gelen, gönderilen ve toplu mesajlar','messages']];
 defs.forEach(([key,label,desc,area])=>{if(area&&!staffCan(area)||key==='entry'&&!staffCan('matches'))return;var b=document.createElement('button');b.type='button';b.dataset.listAction=key;b.innerHTML='<span><strong>'+label+'</strong><small>'+desc+'</small></span><b aria-hidden="true">›</b>';b.onclick=()=>{if(key==='files')playerHubInstance?.openDirectory();else if(key==='transfer')openTransferEntry();else if(key==='overview')ensureSeasonOverview().open();else if(key==='entry')void matchCards.open();else if(key==='shares')openShareMenu();else simpleActivate(simplePick(key==='lineup'?'lineup':key));};grid.appendChild(b);});
 if(staffState?.owner){var b=document.createElement('button');b.type='button';b.className='list-admin-access';b.textContent='YETKİLENDİRME · YÖNETİCİ / ANA YÖNETİCİ';b.onclick=openManagerAccess;grid.after(b);}arrangeHome();};
var listPage=setDashboardPage;setDashboardPage=function(p){listPage(p);arrangeHome();};

// Single-purpose screens: late metadata refreshes must not reopen unrelated cards.
function openQuickRosterSearch(){
  const existing=el('quick-roster-search');
  if(existing?.open)return;
  const rows=Array.from(el('roster')?.querySelectorAll('.player-edit')||[],form=>{
    const field=name=>form.elements.namedItem(name)?.value?.trim()||'';
    return {id:form.dataset.id,name:field('full_name'),number:field('jersey_number'),position:field('position'),group:field('group_name')};
  });
  const players=Array.from(new Map(rows.filter(p=>p.name&&p.id).map(p=>[p.id,p])).values());
  const d=document.createElement('dialog');
  d.id='quick-roster-search';d.className='player-hub-dialog';
  d.setAttribute('aria-labelledby','quick-roster-title');
  d.innerHTML='<header><h2 id="quick-roster-title">OYUNCU ARA / FİLTRELE</h2><button type="button">KAPAT ×</button></header><label>AD SOYAD VEYA FORMA NUMARASI<input type="search" placeholder="Örn. Ali veya 42" autofocus></label><details><summary>FİLTRELER</summary><label>MEVKİ<select data-key="position"></select></label><label>OYUNCU GRUBU<select data-key="group"></select></label></details><p role="status"></p><div class="hub-person-list"></div>';
  const input=d.querySelector('input'),filters=Array.from(d.querySelectorAll('select')),list=d.querySelector('.hub-person-list');
  filters.forEach(select=>{
    const values=[...new Set(players.map(p=>p[select.dataset.key]).filter(Boolean))].sort((x,y)=>x.localeCompare(y,'tr'));
    select.replaceChildren(new Option('Tümü',''),...values.map(value=>new Option(value,value)));
    select.onchange=draw;
  });
  function draw(){
    const q=normalizeRosterSearch(input.value).replace(/^#\s*/,'');
    const matches=players.filter(p=>{
      if(filters.some(select=>select.value&&p[select.dataset.key]!==select.value))return false;
      if(!q)return true;
      if(/^\d+$/.test(q))return p.number!==''&&Number(p.number)===Number(q);
      const name=normalizeRosterSearch(p.name);
      return q.split(/\s+/).every(term=>name.includes(term));
    });
    d.querySelector('[role=status]').textContent=matches.length?matches.length+' oyuncu':'Eşleşen oyuncu yok.';
    list.replaceChildren(...matches.map(p=>{
      const button=document.createElement('button');
      button.type='button';button.textContent=[p.name,p.number!==''?'#'+p.number:'',p.position].filter(Boolean).join(' · ');
      button.onclick=()=>{d.close();showPlayerStatistics(p.id);};
      return button;
    }));
  }
  d.querySelector('header button').onclick=()=>d.close();
  d.addEventListener('close',()=>d.remove(),{once:true});
  input.oninput=draw;
  input.onkeydown=event=>{if(event.key==='Enter'&&list.children.length===1){event.preventDefault();list.firstElementChild.click();}};
  draw();document.body.appendChild(d);d.showModal();input.focus({preventScroll:true});
}
function normalizeRosterSearch(value){return String(value||'').toLocaleLowerCase('tr-TR').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i').trim();}
function rosterScreenContext(){if(entryMode)return 'entry';var tools=el('club-tools-panel');return tools&&!tools.hidden?'tools':dashboardPage;}
function syncRosterChrome(){
  var context=rosterScreenContext();if(document.body.dataset.adminContext!==context)document.body.dataset.adminContext=context;
  if(document.body.dataset.playerContext!==playerDashboardPage)document.body.dataset.playerContext=playerDashboardPage;
  var box=el('roster-filters'),search=el('search'),details=box?.querySelector('details');
  if(details&&search&&!details.contains(search)){var label=document.createElement('label');label.className='roster-search-label';label.textContent='OYUNCU ARA';label.appendChild(search);details.querySelector('summary').after(label);}
  if(search&&['roster','statistics'].includes(context))search.hidden=false;
  if(box&&!box.dataset.mobileFilterBound){box.dataset.mobileFilterBound='1';box.addEventListener('change',applyFilters);}
  var launch=el('club-search-launch');if(launch&&!launch.querySelector('.roster-search-launch')){var button=document.createElement('button');button.type='button';button.className='roster-search-launch';button.textContent='OYUNCU ARA / FİLTRELE';button.onclick=openQuickRosterSearch;launch.prepend(button);}
  syncOwnLeaveVisibility();
}
applyFilters=function(){
  var box=el('roster-filters');if(!box||!el('search'))return;
  var query=normalizeRosterSearch(el('search').value),searchForms=Array.from(document.querySelectorAll('.player-edit')),exactName=query&&searchForms.some(f=>normalizeRosterSearch(f.querySelector('[name=full_name]')?.value)===query),seen=new Set(),metric=el('filter-stat').value,min=el('filter-min').value,max=el('filter-max').value,matched=[];
  document.querySelectorAll('.player-edit').forEach(f=>{
    var value=key=>f.querySelector('[name="'+key+'"]')?.value??'';
    var name=normalizeRosterSearch(value('full_name')),words=name.split(/\s+/),match=!query||(exactName?name===query:/^\d+$/.test(query)?String(value('jersey_number'))===query:query.split(/\s+/).every(term=>words.some(word=>word.startsWith(term))));if(seen.has(f.dataset.id))match=false;else seen.add(f.dataset.id);
    box.querySelectorAll('[data-filter]').forEach(s=>{if(!s.value)return;var v=value(s.dataset.filter).trim();if(s.dataset.filter==='position')v=positionGroup({position:v});if((v||'__empty__')!==s.value)match=false;});
    var access=el('filter-access').value,role=el('filter-role').value;
    if(access&&(f.dataset.disabled==='true'?'closed':'open')!==access)match=false;
    if(role&&(accountRoles[f.dataset.id]||'unlinked')!==role)match=false;
    if(metric){var raw=metric==='missed_matches'?missedMatches(value('matches'),f.dataset.id):metric==='manager_rating'?f.querySelector('[name=success_rate]')?.value:value(metric),n=Number(raw||0);if(min!==''&&n<Number(min))match=false;if(max!==''&&n>Number(max))match=false;}
    f.dataset.outsideFilter='false';var article=f.closest('article');article.hidden=!match||!article.classList.contains('editing');if(match)matched.push(f);
  });
  el('filter-count').textContent=matched.length+' oyuncu filtreye uyuyor. Takım özeti tüm kadroyu kapsar.';
  renderRosterList(matched);syncRosterChrome();
};
var mobileShareStats=shareStats;shareStats=async function(kind){if(kind!=='team')return mobileShareStats(kind);return shareMobileRoster();};
async function shareMobileRoster(){
  var message=el('admin-message');if(message)message.textContent='Tek PNG takım listesi hazırlanıyor…';
  try{
    applyFilters();var response=await supabase.from('players').select('*,player_season_stats(*)').is('archived_at',null).is('team_left_on',null);if(response.error)throw response.error;
    await applyAutoSuccess(response.data);var ids=new Set(Array.from(document.querySelectorAll('#roster-list .name-row[data-player]')).map(n=>n.dataset.player));
    var players=response.data.filter(p=>ids.has(p.id));if(!players.length)throw Error('Filtreye uygun oyuncu yok.');
    var canvas=document.createElement('canvas');
    var [team,logo,portrait]=await Promise.all([fetchClubOverview(),loadClubLogo(),new Promise((resolve,reject)=>{
      const image=new Image();
      image.onload=()=>resolve(image);
      image.onerror=()=>reject(new Error('Atatürk fotoğrafı yüklenemedi. Tekrar dene.'));
      image.src=new URL('./ataturk-roster.jpg',import.meta.url).href;
    })]);
    var rosterOrder=await supabase.rpc('club_roster_order',{p_action:'get'});if(rosterOrder.error)throw rosterOrder.error;
    drawRosterImage(canvas,players,{orderIds:rosterOrder.data.ids||[],season:selectedSeason,date:new Date().toLocaleDateString('tr-TR',{timeZone:'Europe/Istanbul'}),team,logo,portrait});
    var blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));if(!blob)throw Error('Görsel oluşturulamadı.');
    openListImage(blob,'TAKIM LİSTESİ','mksk-takim-listesi-tek-gorsel.png');
    if(message)message.textContent='Tek PNG takım listesi hazır.';
  }catch(error){if(message)message.textContent='Görsel hazırlanamadı: '+error.message;}
}
function openListImage(blob,title,name){
    var file=new File([blob],name,{type:'image/png'}),url=URL.createObjectURL(blob),d=document.createElement('dialog');
    d.className='share-preview mobile-roster-preview';d.innerHTML='<h3>'+safe(title)+' · TEK GÖRSEL</h3><p>Tam boy açıp yakınlaştırabilirsin.</p><a class="full-roster-image" target="_blank" rel="noopener">TAM BOY AÇ / YAKINLAŞTIR</a><img alt="'+safe(title)+'"><div class="mobile-roster-actions"><a class="download-roster-image">PNG GÖRSELİ İNDİR</a><button type="button" class="send-roster-image">PAYLAŞ</button><button type="button" class="close-roster-image">KAPAT</button></div><p class="mobile-roster-status" role="status"></p>';
    d.querySelector('img').src=url;d.querySelector('.full-roster-image').href=url;var download=d.querySelector('.download-roster-image');download.href=url;download.download=file.name;
    d.querySelector('.close-roster-image').onclick=()=>d.close();d.querySelector('.send-roster-image').onclick=async()=>{try{if(navigator.share&&navigator.canShare?.({files:[file]}))await navigator.share({title:'MKSK '+title,files:[file]});else d.querySelector('[role=status]').textContent='Bu tarayıcıda doğrudan paylaşım yok. PNG görselini indirip gönderebilirsin.';}catch(error){if(error.name!=='AbortError')d.querySelector('[role=status]').textContent='Paylaşım açılamadı. PNG görselini indirip gönderebilirsin.';}};
    d.onclose=()=>{URL.revokeObjectURL(url);d.remove();};document.body.appendChild(d);d.showModal();
}
async function sharePlayerList(kind,status){
  const archived=kind==='archived';
  if(archived?!staffPageAllowed('deleted'):!staffCan('roster'))return;
  const season=selectedSeason,title=archived?'TAKIMDAN ÇIKARILAN OYUNCULAR':'OYUNCU TARİHLERİ';
  status.textContent='Görsel hazırlanıyor…';
  try{
    const people=[];
    for(let offset=0;;offset+=500){
      let query=supabase.from('players').select(archived?'id,full_name,jersey_number,archived_at':'id,full_name,birth_date,joined_at,join_year,team_left_on,access_disabled');
      query=archived?query.not('archived_at','is',null).eq('hidden_from_deleted_list',false).order('archived_at',{ascending:false}):query.is('archived_at',null).order('full_name');
      const result=await query.order('id').range(offset,offset+499);
      if(result.error)throw result.error;
      people.push(...result.data);
      if(result.data.length<500)break;
    }
    if(!people.length){status.textContent=archived?'Silinen oyuncu bulunamadı.':'Oyuncu bulunamadı.';return;}
    people.sort(clubPlayerPriority);
    const headers=archived?['AD SOYAD','FORMA NO','SİLİNME TARİHİ']:['AD SOYAD','TAKIMA GİRİŞ','DOĞUM TARİHİ','TAKIMDA KALMA SÜRESİ'];
    const fmt=value=>value?clubDate(value):'—';
    const rows=people.map(p=>archived?[p.full_name,p.jersey_number??'—',new Date(p.archived_at).toLocaleDateString('tr-TR',{timeZone:'Europe/Istanbul'})]:[p.full_name,p.joined_at?fmt(p.joined_at):p.join_year??'—',fmt(p.birth_date),clubTenure(p)]);
    const canvas=document.createElement('canvas');
    drawPlayerListImage(canvas,{title,season:archived?'':season,subtitle:archived?'OYUNCU ARŞİVİ':'KADRO',date:fmt(clubToday()),logo:await loadClubLogo(),headers,rows});
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
    if(!blob)throw Error('PNG oluşturulamadı.');
    if(!status.isConnected||!status.closest('dialog')?.open)return;
    openListImage(blob,title,archived?'mksk-silinen-oyuncular.png':'mksk-oyuncu-tarihleri.png');
    status.textContent='Görsel hazır.';
  }catch(error){status.textContent='Görsel hazırlanamadı. '+error.message;}
}

var ownLeavePlayer=null,ownLeaveName='',ownLeaveRequest=0,ownLeaveRows=[];
function syncOwnLeaveVisibility(){var box=el('player-own-leave');if(box)box.hidden=playerDashboardPage!=='hub_profile'||!ownLeaveRows.length;}
async function refreshOwnLeave(){
  var player=ownLeavePlayer,name=ownLeaveName,token=++ownLeaveRequest;if(!player||!name)return;
  try{var today=clubToday(),r=await supabase.from('club_leave_periods').select('id,person_name,person_kind,starts_on,ends_on,enabled,public_reason').eq('enabled',true).lte('starts_on',today).gte('ends_on',today).order('ends_on');if(r.error)throw r.error;
    if(token!==ownLeaveRequest||player!==ownLeavePlayer)return;
    ownLeaveRows=r.data.filter(row=>normalizeRosterSearch(row.person_name)===normalizeRosterSearch(name));var box=el('player-own-leave');
    if(!box){box=document.createElement('section');box.id='player-own-leave';box.className='card player-own-leave';var root=el('player-view'),welcome=root.querySelector('.welcome');if(welcome)welcome.after(box);else root.prepend(box);}
    var leaveHtml='<h3>İZİNLİSİN</h3>'+ownLeaveRows.map(row=>'<p><strong>'+safe(clubDate(row.starts_on))+' – '+safe(clubDate(row.ends_on))+'</strong></p><p>İzin nedeni: '+safe(row.public_reason||'Belirtilmedi')+'</p>').join('');if(box.dataset.renderSignature!==leaveHtml){box.dataset.renderSignature=leaveHtml;box.innerHTML=leaveHtml;}syncOwnLeaveVisibility();
  }catch(error){if(token===ownLeaveRequest){ownLeaveRows=[];syncOwnLeaveVisibility();console.warn('Kişisel izin bilgisi alınamadı.');}}
}
var mobileLoadPlayer=loadPlayer;loadPlayer=async function(id){ownLeavePlayer=null;ownLeaveRows=[];ownLeaveRequest++;el('player-own-leave')?.remove();await mobileLoadPlayer(id);ownLeavePlayer=id;ownLeaveName=el('player-name')?.textContent||'';await refreshOwnLeave();syncRosterChrome();};
var mobileAdminPage=setDashboardPage;setDashboardPage=function(page){mobileAdminPage(page);syncRosterChrome();requestAnimationFrame(syncRosterChrome);};
var mobilePlayerPage=setPlayerPage;setPlayerPage=function(page){mobilePlayerPage(page);syncRosterChrome();};
var mobileEntryOpen=entryOpen;entryOpen=function(mode){mobileEntryOpen(mode);syncRosterChrome();requestAnimationFrame(syncRosterChrome);};
var mobileStaffApply=staffApply;staffApply=function(){mobileStaffApply();syncRosterChrome();};
window.addEventListener('mksk-leaves-updated',()=>{if(ownLeavePlayer&&!el('player-view')?.classList.contains('hidden'))void refreshOwnLeave();});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&ownLeavePlayer&&!el('player-view')?.classList.contains('hidden'))void refreshOwnLeave();});
setInterval(()=>{if(!document.hidden&&ownLeavePlayer&&!el('player-view')?.classList.contains('hidden'))void refreshOwnLeave();},60000);
var rosterChromeFrame=0;new MutationObserver(changes=>{const relevant='#roster-filters,#search,#club-search-launch,#player-own-leave,#admin-view,#player-view';if(!changes.some(c=>[...c.addedNodes].some(n=>n.nodeType===1&&(n.matches(relevant)||n.querySelector(relevant)))))return;if(rosterChromeFrame)return;rosterChromeFrame=requestAnimationFrame(()=>{rosterChromeFrame=0;syncRosterChrome();});}).observe(document.body,{childList:true,subtree:true});
(function(){var s=document.createElement('style');s.textContent='body:not([data-admin-context="hub_home"]) #birthday-notice{display:none!important}body:not([data-admin-context="roster"]) #add-player-area{display:none!important}body:not([data-admin-context="roster"]):not([data-admin-context="statistics"]) #roster-filters{display:none!important}body[data-admin-context="entry"] #club-search-launch,body[data-admin-context="tools"] #club-search-launch{display:none!important}#player-info-panel .birthday-list{display:none!important}#club-search-launch>button:not(.roster-search-launch),#club-search-launch>p{display:none!important}.roster-search-label{display:block;padding:12px;font-weight:700}.roster-search-label input{display:block;width:100%;font-size:16px!important;margin-top:8px}#player-view .leave-nav,#player-view .leave-alert,#player-view .leave-panel{display:none!important}body:not([data-player-context="hub_profile"]) #player-own-leave{display:none!important}.player-own-leave{border-left:5px solid #397588;background:#e5f2f5;color:#193f51;padding:18px;margin:14px 0}.player-own-leave h3,.player-own-leave p,.player-own-leave strong{color:inherit!important;-webkit-text-fill-color:currentColor!important}.player-own-leave p{line-height:1.6;overflow-wrap:break-word}.mobile-roster-preview{width:min(94vw,1200px);max-height:90dvh;overflow:auto;border:0;border-radius:16px;padding:18px}.mobile-roster-preview img{display:block;width:100%;height:auto;margin:16px 0}.mobile-roster-actions{display:flex;gap:10px;flex-wrap:wrap}.mobile-roster-actions a,.mobile-roster-actions button,.full-roster-image{min-height:44px;padding:12px;box-sizing:border-box}html[data-theme=dark] .player-own-leave{background:#173a46;color:#effaff;border-color:#77afbf}html[data-theme=dark] .mobile-roster-preview{background:#192a40;color:#eff5ff}html[data-theme=dark] .mobile-roster-preview p,html[data-theme=dark] .mobile-roster-preview [role=status]{color:#eff5ff}';document.head.appendChild(s);})();
syncRosterChrome();


var openClubEmail;
/* Manual e-mail notification center. Delivery is server-side; no key is exposed to the browser. */
(() => {
  let emailPanelBusy = false;
  const emailSafe = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const emailAllowed = () => typeof staffCan === 'function' && (staffState?.owner || staffCan('notifications'));
  async function drawEmailHistory(holder) {
    const history = holder.querySelector('.club-email-history'); if (!history) return;
    history.innerHTML = '<p>GEÇMİŞ YÜKLENİYOR…</p>';
    try { const result = await supabase.rpc('club_notification_history', { p_limit: 20 }); if (result.error) throw result.error; const rows = Array.isArray(result.data) ? result.data : [];
      history.innerHTML = rows.length ? rows.map(row => '<article class="club-email-row"><strong>'+emailSafe(row.subject)+'</strong><span>'+emailSafe(row.status === 'sent' ? 'GÖNDERİLDİ' : row.status === 'failed' ? 'GÖNDERİLEMEDİ' : 'HAZIRLANIYOR')+' · '+Number(row.recipient_count || 0)+' KİŞİ</span><small>'+emailSafe(new Date(row.created_at).toLocaleString('tr-TR'))+' · '+emailSafe(row.sender_name)+'</small>'+(row.error_message ? '<em>'+emailSafe(row.error_message)+'</em>' : '')+'</article>').join('') : '<p>HENÜZ E-POSTA BİLDİRİMİ YOK.</p>';
    } catch (err) { history.innerHTML = '<p role="alert">GEÇMİŞ AÇILAMADI: '+emailSafe(err.message)+'</p>'; }
  }
  async function installEmailPanel(host) {
    if (emailPanelBusy || !emailAllowed()) return; if (!host || host.querySelector('.club-email-notifications')) return; emailPanelBusy = true;
    try {
      const box = document.createElement('details'); box.className = 'club-email-notifications';
      box.innerHTML = '<summary>✉️ E-POSTA BİLDİRİMİ GÖNDER</summary><div class="club-email-inner"><p><strong>SADECE SEN GÖNDER DEDİĞİNDE GİDER.</strong> Aktif ve uygulamaya e-posta ile bağlı oyunculara kulüp duyurusu yollanır. E-posta adresleri ekranda görünmez.</p><form><label>BAŞLIK<input name="subject" maxlength="160" required placeholder="ÖRN. 5. HAFTA MAÇ BİLGİSİ"></label><label>MESAJ<textarea name="body" maxlength="4000" rows="5" required placeholder="Oyunculara gönderilecek açıklama"></textarea></label><button type="submit">✉️ BİLDİRİMİ GÖNDER</button><p role="status"></p></form><div class="club-email-history"></div></div>';
      host.appendChild(box);
      const form = box.querySelector('form'), button = form.querySelector('button'), status = form.querySelector('[role=status]'); let requestId = crypto.randomUUID();
      box.addEventListener('toggle', () => { if (box.open) drawEmailHistory(box); });
      form.onsubmit = async event => { event.preventDefault(); if (!emailAllowed() || !form.reportValidity()) return; const subject = form.elements.subject.value.trim(), body = form.elements.body.value.trim();
        if (!confirm('Bu duyuru, e-posta bağlı aktif oyunculara gönderilecek. Başlık: '+subject+' — Göndermek istiyor musun?')) return;
        button.disabled = true; status.textContent = 'GÖNDERİLİYOR…';
        try {
          const sessionResult = await supabase.auth.getSession();
          if (sessionResult.error) throw sessionResult.error;
          const accessToken = sessionResult.data?.session?.access_token;
          if (!accessToken) throw new Error('Oturumun sona ermiş. Çıkış yapıp yeniden giriş yap ve tekrar dene.');
          supabase.functions.setAuth(accessToken);
          let sent;
          for (let attempt = 0; attempt < 2; attempt += 1) {
            sent = await supabase.functions.invoke('send-club-notification', {
              body: { subject, body, requestId },
              headers: { Authorization: 'Bearer ' + accessToken }
            });
            if (!sent.error || attempt === 1) break;
            await new Promise(resolve => setTimeout(resolve, 600));
          }
          if (sent.error) throw sent.error; if (!sent.data?.ok) throw new Error(sent.data?.error || 'E-posta gönderilemedi.');
          status.textContent = Number(sent.data.count || 0)+' OYUNCUYA E-POSTA GÖNDERİLDİ.'; form.reset(); requestId = crypto.randomUUID(); await drawEmailHistory(box);
        } catch (err) { status.textContent = 'GÖNDERİLEMEDİ: '+(err?.message || 'Bilinmeyen hata'); } finally { button.disabled = false; }
      };
    } finally { emailPanelBusy = false; }
  }
  openClubEmail = async function(){
    if(!emailAllowed())return;
    const dialog=document.createElement('dialog');
    dialog.className='simple-catalog';
    dialog.innerHTML='<div class="simple-catalog-head"><h2>E-POSTA GÖNDER</h2><button type="button">KAPAT ×</button></div>';
    dialog.querySelector('button').onclick=()=>dialog.close();
    dialog.onclose=()=>dialog.remove();
    document.body.appendChild(dialog);
    dialog.showModal();
    await installEmailPanel(dialog);
    const section=dialog.querySelector('.club-email-notifications');
    if(section)section.open=true;
  };
  const css = document.createElement('style');
  css.textContent = '.club-email-notifications{margin:14px 0;border:2px solid #508caf;border-radius:16px;background:linear-gradient(135deg,#e9f4ff,#e6ecff);color:#173250;overflow:hidden}.club-email-notifications summary{cursor:pointer;padding:16px;font-weight:900;background:linear-gradient(110deg,#2d6f91,#3b629e);color:#fff}.club-email-inner{padding:16px}.club-email-inner p{line-height:1.55}.club-email-inner label{display:block;margin:14px 0;font-size:12px;font-weight:800}.club-email-inner input,.club-email-inner textarea{display:block;box-sizing:border-box;width:100%;margin-top:7px;padding:12px;border:1px solid #6d98bd;border-radius:10px;background:#fff;color:#173250;font:inherit}.club-email-inner textarea{resize:vertical;min-height:110px}.club-email-inner button{width:100%;padding:14px;border:0;border-radius:11px;background:linear-gradient(120deg,#1b6f85,#415ba8);color:#fff;font-weight:900;cursor:pointer}.club-email-history{margin-top:18px;border-top:1px solid #92b4cc;padding-top:12px}.club-email-row{display:grid;gap:5px;padding:12px;margin:8px 0;border:1px solid #aac2d4;border-radius:10px;background:#f8fcff}.club-email-row strong{font-size:14px}.club-email-row span{font-weight:800;color:#245e7a;font-size:12px}.club-email-row small{color:#466477;font-size:11px}.club-email-row em{font-size:11px;color:#8d3854;font-style:normal}html[data-theme=dark] .club-email-notifications{background:linear-gradient(135deg,#172c42,#222646);border-color:#548faf;color:#edf6ff}html[data-theme=dark] .club-email-notifications summary{background:linear-gradient(110deg,#17657e,#414f9a);color:#fff}html[data-theme=dark] .club-email-inner input,html[data-theme=dark] .club-email-inner textarea{background:#0f2238;color:#f3f7ff;border-color:#729bbb}html[data-theme=dark] .club-email-history{border-color:#54718f}html[data-theme=dark] .club-email-row{background:#132940;border-color:#4b7491;color:#f4f8ff}html[data-theme=dark] .club-email-row span{color:#9edaf2}html[data-theme=dark] .club-email-row small{color:#c3d4e0}html[data-theme=dark] .club-email-row em{color:#ffb8c5}';
  document.head.appendChild(css);
})();

// Menu-only shortcuts: tools live in the menu dialog, never as temporary home-page buttons.
(function(){
  var catalogBase=simpleCatalog;
  simpleCatalog=function(admin,opener){
    if(!admin)return catalogBase(admin,opener);
    var d=el('simple-catalog');
    if(!d){d=document.createElement('dialog');d.id='simple-catalog';d.className='simple-catalog';document.body.appendChild(d);}
    d.innerHTML='<div class="simple-catalog-head"><h2>MENÜ</h2><button type="button" class="easy-close-menu">KAPAT ×</button></div><details class="easy-menu-search"><summary>BÖLÜM ARA</summary><input type="search" placeholder="Bölüm adı" aria-label="Menüde ara"></details><p class="simple-catalog-count" role="status"></p><div class="easy-catalog-groups"></div>';
    var tools=[
      {key:'match_cards',label:'MAÇ İŞLE',description:'MAÇ BİLGİSİ, OYUNCU VE KARTLAR',group:1,action:function(){return matchCards.open();}},
      {key:'email',label:'E-POSTA GÖNDER',description:'OYUNCULARA KULÜP DUYURUSU YOLLA',group:2,action:()=>openClubEmail()},
      {key:'history',label:'DEĞİŞİKLİK GEÇMİŞİ',description:'KİM, NE ZAMAN, NEYİ DEĞİŞTİRDİ?',group:3,action:function(){return window.clubToolOpen?.('history');}},
      {key:'backup',label:'YEDEK AL',description:'KULÜP VERİLERİNİ DIŞA AKTAR',group:3,action:function(){return window.clubToolOpen?.('backup');}},
      {key:'player_data',label:'OYUNCU / ANTRENMAN VERİLERİ',description:'YETKİLİ OLDUĞUN ALANLARI DÜZENLE',group:1,action:()=>quickEntryApp?.open()},
      {key:'transfer_entry',label:'TRANSFER GİRİŞİ',description:'YENİ OYUNCU EKLE',group:0,action:openTransferEntry},
      {key:'free_jerseys',label:'BOŞTA OLAN FORMA NUMARALARI',description:'KULLANILABİLİR NUMARALARI GÖR',group:0,action:function(){
        if(!staffCan('roster'))return openFreeJerseysReadOnly();
        var target=el('dashboard-nav')?.querySelector('[data-page=jerseys]');
        if(target)target.click();
      }},
      {key:'player_preview',label:'OYUNCU GÖRÜNÜMÜ ÖNİZLE',description:'OYUNCUNUN GÖRDÜĞÜ EKRANI AÇ',group:0,action:function(){
        var target=simpleNative(true).find(function(b){return b.classList.contains('player-preview-launch')||['preview','player_preview'].includes(easyMenuKey(b));});
        if(target)target.click();
      }},
      {key:'comparison',label:'OYUNCU KARŞILAŞTIRMA',description:'İKİ OYUNCUNUN İSTATİSTİKLERİNİ KIYASLA',group:0,action:function(){
        var target=simpleNative(true).find(function(b){return easyMenuKey(b)==='comparison';});
        if(target)target.click(); else if(typeof setDashboardPage==='function')setDashboardPage('comparison');
      }}
    ];
    function nativeGroup(key){return (key==='match_cards'||['data_entry','lineups'].includes(key))?1:['history','backup','settings','season_archive','team_history','season_awards','season_cards'].includes(key)?3:['staff','messages','visits','leaves','contacts','penalties'].includes(key)?2:0;}
    function draw(){
      var seen=new Set(),q=d.querySelector('input').value.toLocaleLowerCase('tr-TR');
      var rows=simpleNative(true).filter(function(b){return !b.classList.contains('own-profile-launch')&&!b.classList.contains('own-admin-return');}).filter(function(b){return b.textContent.trim().toLocaleUpperCase('tr-TR').indexOf('FORMA NUMARALARI')===-1;}).filter(function(b){var k=easyMenuKey(b);return !b.classList.contains('player-preview-launch')&&!b.classList.contains('archive-nav')&&!['roster','deleted','match','data_entry','bulk_statistics','preview','player_preview','comparison'].includes(k);}).map(function(target){var key=easyMenuKey(target);return {key:key,label:key==='player_info'?'DOĞUM TARİHLERİ / TAKIM SÜRESİ':key==='match_cards'?'MAÇ İŞLE':target.textContent.trim(),description:key==='match_cards'?'MAÇ BİLGİSİ, OYUNCU VE KARTLAR':easyMenuDescription(key),group:nativeGroup(key),target:target,action:key==='match_cards'?function(){return matchCards.open();}:null};});
      rows=rows.concat(tools.filter(row=>{
        if(row.key==='player_data')return staffCanEnterPlayerData()&&!staffCan('roster');
        const area={match_cards:'matches',email:'notifications',history:'history',backup:'backup',transfer_entry:'roster',player_preview:'preview'}[row.key];
        return row.key==='free_jerseys' ? staffCan('roster') || staffCan('free_jerseys') : !area||staffCan(area);
      })).filter(function(row){if(seen.has(row.key))return false;seen.add(row.key);return (row.label+' '+row.description).toLocaleLowerCase('tr-TR').includes(q);});
      var groups=['OYUNCULAR VE İSTATİSTİKLER','MAÇ VE KADRO','YÖNETİM VE İLETİŞİM','ARŞİV VE ARAÇLAR'],area=d.querySelector('.easy-catalog-groups');area.innerHTML='';
      groups.forEach(function(title,index){var items=rows.filter(function(row){return row.group===index;});if(!items.length)return;var section=document.createElement('section'),h=document.createElement('h3');h.textContent=title;section.appendChild(h);if(index===0){var priority={roster:0,transfer_entry:1,free_jerseys:2,player_preview:3,comparison:4};items.sort(function(a,b){var pa=Object.prototype.hasOwnProperty.call(priority,a.key)?priority[a.key]:50,pb=Object.prototype.hasOwnProperty.call(priority,b.key)?priority[b.key]:50;return pa-pb||String(a.label).localeCompare(String(b.label),'tr');});}items.forEach(function(row){var b=document.createElement('button'),s=document.createElement('strong'),p=document.createElement('small');b.type='button';s.textContent=row.label;p.textContent=row.description;b.append(s,p);b.onclick=function(){d.close();setTimeout(function(){if(row.action)row.action();else if(row.target?.isConnected&&!row.target.hidden)row.target.click();else draw();},0);};section.appendChild(b);});area.appendChild(section);});
      d.querySelector('.simple-catalog-count').textContent=rows.length+' BÖLÜM';
    }
    d._refresh=draw;d.dataset.admin='true';d.querySelector('input').oninput=draw;d.querySelector('.easy-close-menu').onclick=function(){d.close();};draw();if(!d.open)d.showModal();d.querySelector('.easy-close-menu').focus({preventScroll:true});d.onclose=function(){if(opener?.isConnected)opener.focus({preventScroll:true});};
  };
})();


// One match workflow: every “Maç İşle” shortcut opens the same match-card centre.
(function(){
  var originalEntryOpen=entryOpen;
  entryOpen=function(mode){
    if(mode==='match'||mode===undefined&&staffCan('matches')) return staffCan('matches')?matchCards.open():undefined;
    if(mode===undefined)return quickEntryApp?.open();
    return originalEntryOpen.apply(this,arguments);
  };
  var originalSimplePick=simplePick;
  simplePick=function(kind){
    var target=originalSimplePick(kind);
    if(kind==='data_entry'&&target) return Object.assign({},target,{click:function(){return matchCards.open();}});
    return target;
  };
})();


// Keep home shortcut titles and explanation text readable in both themes.
(function(){
  if(document.getElementById('mksk-shortcut-legibility')) return;
  var style=document.createElement('style');style.id='mksk-shortcut-legibility';
  style.textContent='.simple-fast-grid.list-navigation button strong{color:#132d50!important;opacity:1!important}.simple-fast-grid.list-navigation button small{color:#284b74!important;opacity:1!important;font-weight:750!important}html[data-theme=dark] .simple-fast-grid.list-navigation button strong{color:#ffffff!important}html[data-theme=dark] .simple-fast-grid.list-navigation button small{color:#e3efff!important;opacity:1!important}html[data-theme=dark] .simple-fast-grid.list-navigation button b{color:#d8e8ff!important}';
  document.head.appendChild(style);
})();


// High-contrast dark treatment for common admin cards, dialogs and player context.
(function(){
  if(document.getElementById('mksk-dark-contrast')) return;
  var style=document.createElement('style');style.id='mksk-dark-contrast';
  style.textContent='html[data-theme=dark] .easy-person-context{background:#173451!important;color:#ffffff!important;border-color:#719ac4!important;box-shadow:0 8px 24px #0008}html[data-theme=dark] .easy-person-context small{color:#bcd9ff!important}html[data-theme=dark] .easy-person-context strong{color:#ffffff!important}html[data-theme=dark] .easy-person-context span{color:#dcecff!important}html[data-theme=dark] .player-hub-dialog,html[data-theme=dark] #staff-panel,html[data-theme=dark] .staff-card{background:#132b46!important;color:#f5f9ff!important;border-color:#719ac4!important}html[data-theme=dark] .player-hub-dialog h1,html[data-theme=dark] .player-hub-dialog h2,html[data-theme=dark] .player-hub-dialog h3,html[data-theme=dark] .player-hub-dialog label,html[data-theme=dark] #staff-panel h1,html[data-theme=dark] #staff-panel h2,html[data-theme=dark] #staff-panel h3,html[data-theme=dark] #staff-panel p,html[data-theme=dark] .staff-card h1,html[data-theme=dark] .staff-card h2,html[data-theme=dark] .staff-card h3,html[data-theme=dark] .staff-card p{color:#f5f9ff!important;-webkit-text-fill-color:#f5f9ff!important}html[data-theme=dark] .player-hub-dialog select,html[data-theme=dark] .player-hub-dialog input,html[data-theme=dark] #staff-panel select,html[data-theme=dark] #staff-panel input{background:#0d2239!important;color:#ffffff!important;border-color:#7a9ec6!important}html[data-theme=dark] .player-hub-dialog button:not(.close),html[data-theme=dark] #staff-panel button,html[data-theme=dark] .staff-card button{background:#244d76!important;color:#ffffff!important;border-color:#82a8d0!important;text-shadow:none!important}html[data-theme=dark] .player-hub-dialog button.close{background:#315c8e!important;color:#ffffff!important;border-color:#9bbce0!important}';
  document.head.appendChild(style);
})();


/* mksk-manager-role-editor-20261105: title + clear task controls in one manager dialog */
(function(){
 if(window.__mkskManagerRoleEditor)return;window.__mkskManagerRoleEditor=true;
 var openManagerAccessBasic=openManagerAccess;
 function managerPerson(id){return (clubMetadataRows||[]).find(function(p){return p.id===id;})||null;}
 function titleOf(id){var person=managerPerson(id);if(person)return person.management_role||'';var form=document.querySelector('.player-edit[data-id="'+CSS.escape(id)+'"]');return form?.querySelector('[name=management_role]')?.value||'';}
 function renderActiveManagers(host){
   host.replaceChildren();
   var title=document.createElement('h3');title.textContent='AKTİF YÖNETİCİLER';host.appendChild(title);
   var rows=document.createElement('div');rows.className='manager-active-rows';
   var people=Array.from(document.querySelectorAll('.player-edit')).map(function(form){return {id:form.dataset.id,name:form.querySelector('[name=full_name]')?.value||'OYUNCU'};}).filter(function(p){return accountRoles[p.id]==='admin';});
   if(!people.length){var empty=document.createElement('p');empty.textContent='HENÜZ AKTİF YÖNETİCİ YOK.';rows.appendChild(empty);}
   people.forEach(function(person){var row=document.createElement('p'),name=document.createElement('strong'),role=document.createElement('span');name.textContent=person.name;role.textContent=titleOf(person.id)||'UNVAN YAZILMADI';row.append(name,role);var remove=document.createElement('button');remove.type='button';remove.className='manager-dismiss';remove.textContent='GÖREVDEN AL';remove.setAttribute('aria-label',person.name+' — GÖREVDEN AL');remove.onclick=async()=>{if(await changeManagerRole(person.id,remove)){var dialog=host.closest('dialog');dialog?.close();openManagerAccess();}};row.appendChild(remove);rows.appendChild(row);});
   host.appendChild(rows);
 }
 openManagerAccess=function(){
   openManagerAccessBasic();
   var dialogs=Array.from(document.querySelectorAll('dialog.player-hub-dialog'));
   var dialog=dialogs[dialogs.length-1];if(!dialog||dialog.dataset.managerRoleEditor)return;
   dialog.dataset.managerRoleEditor='1';
   var select=dialog.querySelector('select'),taskSlot=dialog.querySelector('.manager-task-slot');if(!select)return;
   const playerOptions=Array.from(select.options).slice(1);
   const pickerLabel=select.closest('label');
   const modeButton=document.createElement('button');
   modeButton.type='button';
   pickerLabel.after(modeButton);
   const searchLabel=document.createElement('label');searchLabel.textContent='İSİMLE ARA';const search=document.createElement('input');search.type='search';search.placeholder='Yönetici veya oyuncu adı';search.style.fontSize='16px';searchLabel.append(search);pickerLabel.before(searchLabel);
   let addingManager=false;
   function renderManagerOptions(selected=''){
     const query=search.value.trim().toLocaleUpperCase('tr-TR');
     const options=playerOptions.filter(option=>(addingManager?accountRoles[option.value]==='player':accountRoles[option.value]==='admin')&&option.textContent.toLocaleUpperCase('tr-TR').includes(query));
     select.replaceChildren(new Option(addingManager?'Oyuncu seç':'Yönetici seç',''),...options.map(option=>option.cloneNode(true)));
     select.value=options.some(option=>option.value===selected)?selected:'';
     pickerLabel.firstChild.textContent=addingManager?'OYUNCU SEÇ':'YÖNETİCİ SEÇ';
     modeButton.textContent=addingManager?'Yöneticilere dön':'Yönetici ekle';
     select.dispatchEvent(new Event('change'));
   }
   search.oninput=()=>renderManagerOptions(select.value);
   modeButton.onclick=()=>{addingManager=!addingManager;search.value='';renderManagerOptions();};
   var roleBox=document.createElement('section');roleBox.className='manager-role-slot';roleBox.hidden=true;
   var roleTitle=document.createElement('h3');roleTitle.textContent='YÖNETİCİ UNVANI';
   var help=document.createElement('p');help.textContent='ÖRN. MKSK BAŞKAN YARDIMCISI. KAYDEDİNCE LİSTEDE OTOMATİK GÖRÜNÜR.';
   var label=document.createElement('label');label.textContent='GÖREV ÜNVANI';
   var input=document.createElement('input');input.type='text';input.maxLength=200;input.style.fontSize='16px';input.placeholder='ÖRN. MKSK BAŞKAN YARDIMCISI';label.appendChild(input);
   var save=document.createElement('button');save.type='button';save.textContent='UNVANI KAYDET';
   var feedback=document.createElement('p');feedback.className='manager-role-feedback';feedback.setAttribute('role','status');
   roleBox.append(roleTitle,help,label,save,feedback);
   const contactForm=document.createElement('form');
   contactForm.hidden=true;
   contactForm.innerHTML='<h3>YÖNETİME ULAŞ TELEFONU</h3><p>Kaydedilen numara oyuncuların iletişim listesinde görünür.</p><label>TELEFON<input name="phone" type="tel" maxlength="30" required placeholder="05xx xxx xx xx" style="font-size:16px"></label><label><input name="share" type="checkbox" required> Oyunculara gösterilmesini onaylıyorum.</label><button type="submit">TELEFONU KAYDET</button><p role="status"></p>';
   roleBox.appendChild(contactForm);
   let contactRevision=0;
   async function syncContact(id){
    const token=++contactRevision;
    contactForm.hidden=!id||accountRoles[id]!=='admin';
    contactForm.reset();const status=contactForm.querySelector('[role=status]');status.textContent='';
    if(contactForm.hidden)return;
    status.textContent='YÜKLENİYOR…';
    const result=await supabase.from('club_management_contacts').select('phone').eq('player_id',id).maybeSingle();
    if(token!==contactRevision)return;
    if(result.error){status.textContent='Telefon alınamadı: '+result.error.message;return;}
    contactForm.elements.phone.value=result.data?.phone||'';
    status.textContent=result.data?'':'Paylaşılacak telefon henüz eklenmedi.';
   }
   contactForm.onsubmit=async event=>{
    event.preventDefault();const id=select.value;if(!id||accountRoles[id]!=='admin'||!contactForm.reportValidity())return;
    const button=contactForm.querySelector('button'),status=contactForm.querySelector('[role=status]');button.disabled=true;
    try{const result=await supabase.rpc('club_set_manager_contact',{p_player:id,p_phone:contactForm.elements.phone.value,p_promote:false});if(result.error)throw result.error;status.textContent='Telefon Yönetime Ulaş listesine kaydedildi.';contactForm.elements.share.checked=false;}
    catch(error){status.textContent='Kaydedilemedi: '+error.message;}finally{button.disabled=false;}
   };

   var activeBox=document.createElement('section');activeBox.className='manager-active-list';
   (taskSlot||dialog.querySelector('.hub-person-list')).before(roleBox);(taskSlot||dialog.querySelector('.hub-person-list')).after(activeBox);
   function syncRole(){var id=select.value;void syncContact(id);roleBox.hidden=!id;if(!id){input.value='';feedback.textContent='';renderActiveManagers(activeBox);return;}input.value=titleOf(id);feedback.textContent='';renderActiveManagers(activeBox);}
   const permissionBox=document.createElement('section');
   permissionBox.className='manager-role-slot manager-inline-permissions';
   roleBox.before(permissionBox);
   const more=dialog.querySelector('.primary');
   more.textContent='Ana yönetici ve işlem yetkileri';
   dialog.append(more);
   let revision=0;
   async function showPermissions(){
     const token=++revision;
     const id=select.value;
     permissionBox.hidden=!id || accountRoles[id]!=='admin';
     permissionBox.replaceChildren();
     if(permissionBox.hidden)return;
     const message=document.createElement('p');
     message.setAttribute('role','status');
     message.textContent='Yetkiler yükleniyor…';
     permissionBox.append(message);
     const result=await supabase.rpc('club_staff',{p_action:'context'});
     if(token!==revision||!dialog.isConnected)return;
     if(result.error){message.textContent=result.error.message;return;}
     const person=result.data.admins?.find(admin=>admin.player_id===id);
     if(person)void (async()=>{
       const r=await supabase.rpc('club_monthly_archive_recipients');
       if(token!==revision||!permissionBox.isConnected||r.error)return;
       const recipient=(r.data||[]).find(x=>x.id===person.id);if(!recipient)return;
       const box=document.createElement('section');box.className='manager-monthly-permission';box.style.cssText='border:1px solid #9bbecb;border-radius:12px;padding:12px;margin:12px 0;background:#e8f4f5;color:#173957';
       box.innerHTML='<h3>AYLIK ARŞİV YETKİLENDİRME</h3><label class="staff-check"><input type="checkbox"> Aylık arşivi görsün ve bildirim alsın</label><button type="button">Arşiv yetkisini kaydet</button><p role="status"></p>';
       const check=box.querySelector('input'),button=box.querySelector('button'),status=box.querySelector('[role=status]');check.checked=!!recipient.selected;
       button.onclick=async()=>{button.disabled=true;try{const saved=await supabase.rpc('club_monthly_archive_set_recipient',{p_user_id:person.id,p_enabled:check.checked});if(saved.error)throw saved.error;status.textContent='Aylık arşiv yetkisi kaydedildi.';}catch(error){status.textContent=error.message||'Yetki kaydedilemedi.';}finally{button.disabled=false;}};
       permissionBox.append(box);
     })();
     if(!person||person.owner){
       message.textContent=person?.owner?'Ana yönetici · Tüm yetkiler açık.':'Yönetici kaydı bulunamadı.';
       return;
     }
     const groups=staffAreaGroups.map(([label,keys])=>[label,keys.filter(key=>staffLabels[key])]);
     const field=(label,attributes,checked)=>'<label class="staff-check"><input type="checkbox" '+attributes+(checked?' checked':'')+'> '+safe(label)+'</label>';
     const form=document.createElement('form');
     form.innerHTML='<h3>İşlem yetkileri</h3>'+field('İşlem yetkisi açık','name="enabled"',person.enabled)+
       groups.map(([label,keys],index)=>'<details'+(index===0?' open':'')+'><summary>'+label+'</summary>'+keys.map(key=>field(staffLabels[key],'data-area="'+key+'"',person.areas?.[key])).join('')+'</details>').join('')+
       '<button type="submit">Yetkileri kaydet</button>';
     permissionBox.prepend(form);
     message.textContent='';
     form.onsubmit=async event=>{
       event.preventDefault();
       const button=form.querySelector('button');
       const areas={...person.areas,...Object.fromEntries(Array.from(form.querySelectorAll('[data-area]'),node=>[node.dataset.area,node.checked]))};
       button.disabled=true;
       select.disabled=true;
       dialog.querySelector('.role').disabled=true;
       message.textContent='Kaydediliyor…';
       try{
         const saved=await supabase.rpc('club_staff',{p_action:'permissions',p_data:{user_id:person.id,enabled:form.elements.enabled.checked,areas,version:person.version}});
         if(saved.error)throw saved.error;
         await showPermissions();
         const status=permissionBox.querySelector('[role=status]');
         if(status&&!status.textContent)status.textContent='Yetkiler kaydedildi.';
       }catch(error){
         message.textContent=error.message;
         button.disabled=false;
       }finally{
         select.disabled=false;
         dialog.querySelector('.role').disabled=false;
       }
     };
   }
   select.addEventListener('change',()=>{syncRole();void showPermissions();});
   const roleButton=dialog.querySelector('.role');
   const changeRole=roleButton.onclick;
   roleButton.onclick=async()=>{
     const id=select.value;
     const previousRole=accountRoles[id];
     await changeRole();
     if(accountRoles[id]!==previousRole){
       addingManager=false;
       renderManagerOptions(id);
     }else{
       syncRole();
       await showPermissions();
     }
   };
   renderManagerOptions();
   save.onclick=async function(){var id=select.value;if(!id)return;save.disabled=true;feedback.textContent='KAYDEDİLİYOR…';try{var result=await supabase.rpc('club_set_management_role',{p_player_id:id,p_role:input.value.trim()});if(result.error)throw result.error;var person=managerPerson(id);if(person)person.management_role=input.value.trim()||null;var form=document.querySelector('.player-edit[data-id="'+CSS.escape(id)+'"]');var old=form?.querySelector('[name=management_role]');if(old)old.value=input.value.trim();feedback.textContent='UNVAN KAYDEDİLDİ. LİSTEDE GÖRÜNÜR.';renderActiveManagers(activeBox);}catch(error){feedback.textContent='UNVAN KAYDEDİLEMEDİ: '+error.message;}finally{save.disabled=false;}};
   dialog.addEventListener('close',function(){roleBox.remove();activeBox.remove();});
 };
})();


/* mksk-sectioned-menu-light-only-20261105: separated manager/player menus */
(function(){
 if(window.__mkskSectionedMenu)return;window.__mkskSectionedMenu=true;
 function addMenuButton(parent,label,sub,icon,action){var b=document.createElement('button');b.type='button';b.className='sectioned-menu-item';b.innerHTML='<i data-lucide="'+icon+'"></i><span><strong>'+label+'</strong>'+(sub?'<small>'+sub+'</small>':'')+'</span><b aria-hidden="true">›</b>';b.onclick=action;parent.appendChild(b);return b;}
 function section(parent,title,icon){var d=document.createElement('details');d.className='sectioned-menu-group';d.open=true;d.innerHTML='<summary><i data-lucide="'+icon+'"></i><span>'+title+'</span><b aria-hidden="true">⌄</b></summary><div></div>';parent.appendChild(d);return d.querySelector('div');}
 function logoHeader(label,sub){return '<div class="sectioned-menu-brand"><img src="güncel logo.jfif" alt="MKSK logosu"><span><strong>'+label+'</strong><small>'+sub+'</small><em>TAKIM KURULUŞ: 11.06.2008</em></span></div>';}
 var sectionedAdminBase=simpleAdminShell;
 simpleAdminShell=function(){
  sectionedAdminBase();
  const box=el('simple-admin-menu');if(!box)return;
  box.classList.add('sectioned-admin-menu','mksk-organized-menu');
  box.replaceChildren();
  box.insertAdjacentHTML('beforeend',logoHeader('YÖNETİCİ PANELİ','KULÜP YÖNETİM MERKEZİ'));
  const quick=section(box,'HIZLI İŞLEMLER','zap');
  if(staffCan('smart_alerts')){
    const alertButton=addMenuButton(quick,'AKILLI UYARILAR','EKSİK VE ÇAKIŞAN KAYITLARI KONTROL ET','bell-ring',()=>openSmartAlerts(smartAlertContext()));
    void alertButton;
    warmSmartAlerts(smartAlertContext());
  }
  if(staffCan('roster'))addMenuButton(quick,'OYUNCU İŞLEMLERİ','OYUNCU SEÇ · BİLGİ, İSTATİSTİK VE CEZA','user-round-cog',()=>playerHubInstance?.openDirectory('active',null,true));
  else if(staffCanEnterPlayerData())addMenuButton(quick,'OYUNCU İŞLEMLERİ','YETKİLİ OLDUĞUN İSTATİSTİKLER','user-round-cog',()=>quickEntryApp?.open());
  if(staffCan('matches'))addMenuButton(quick,'MAÇ İŞLEME MERKEZİ','YENİ MAÇ · KAYITLI MAÇLAR · TAKIM DURUMU','trophy',()=>void matchCards.open());
  if(staffCan('lineup'))addMenuButton(quick,'KADRO OLUŞTUR','İLK KADRO VE YEDEKLER','users-round',()=>simpleActivate(simplePick('lineup')));
  if(staffCan('tactics'))addMenuButton(quick,'TAKTİK TAHTASI','TAKTİK HAZIRLA VE VİDEO PAYLAŞ','route',async()=>{if(!staffCan('tactics'))return;try{if(!window.MKSK_OPEN_TACTICS)throw Error('Taktik tahtası yükleniyor. Birazdan tekrar dene.');await window.MKSK_OPEN_TACTICS();}catch(e){alert(e.message||'Taktik tahtası açılamadı.');}});
  if(staffCan('roster'))addMenuButton(quick,'TRANSFER GİRİŞİ','YENİ OYUNCU EKLE','user-plus',openTransferEntry);
  if(staffCan('live_match'))addMenuButton(quick,'CANLI MAÇ TAKİBİ','GOL, ASİST VE CANLI MAÇ ÖZETİ','radio',()=>openLiveMatch({db:supabase,season:selectedSeason}));
  if(staffCan('matches')||staffCan('statistics'))addMenuButton(quick,'OYUNCU MAÇ GEÇMİŞİ','İSİM SEÇ · MAÇ, GOL, ASİST VE YENİLEN GOL','calendar-days',()=>openPlayerMatchHistory(supabase,selectedSeason));
  if(staffState?.owner)addMenuButton(quick,'VERİ KONTROL MERKEZİ','KAYITLARI TARA · LİSTEYLE KARŞILAŞTIR','scan-search',()=>openDataControl({
    db:supabase,season:()=>selectedSeason,can:staffCan,owner:()=>!!staffState?.owner,
    openCorrection:(domain,row)=>{
      if(!staffState?.owner)return;
      const pid=row?.player_id||row?.id;
      if(domain==='oyuncular'){if(row?.archived_at)void playerHubInstance?.openDirectory('archived');else void playerHubInstance?.dossier(pid);return;}
      if(domain==='istatistik'){void quickEntryApp?.open(pid);return;}
      if(domain==='maclar'){void matchCards.open('saved');return;}
      if(domain==='mac_oyunculari'){void openPlayerMatchHistory(supabase,selectedSeason);return;}
      if(domain==='takim'){void quickEntryApp?.open(null,'team');return;}
      if(domain==='kadrolar'){simpleActivate(simplePick('lineup'));return;}
      if(domain==='cezalar'||domain==='uyarilar'){simpleActivate(simplePick('penalties'));return;}
      if(domain==='izinler'){simpleActivate(simplePick('leaves'));return;}
      if(domain==='savunmalar'){void defenseCenter.open('admin');return;}
      if(domain==='gorevler'){openControlList(supabase,'assign');return;}
      if(domain==='yetkiler'){openManagerAccess();return;}
      if(domain==='giris'||domain==='katilim'){void playerHubInstance?.dossier(pid);return;}
      if(domain==='arsiv'){openMonthlyArchive(supabase,{openAuthorization:()=>openManagerAccess()});return;}
      if(domain==='rekorlar'||domain==='raporlar'){openClubMonthlyReport();return;}
    }
  }));

  if(staffCan('puantaj'))addMenuButton(quick,'MKSK PUANTAJ','AYLIK VE SEZONLUK KATILIM ÇİZELGESİ','calendar-check',()=>openClubPuantaj());
  const canPlan=mode=>{const row=planningModes.find(x=>x[0]===mode);return !!row&&(staffCan(row[2])||(mode==='changes'&&staffCan('lineup'))||(mode==='check'&&staffCan('matches'))||(mode==='fair'&&(staffCan('lineup')||staffCan('analytics'))));};
  const planRows=planningModes.filter(([id])=>canPlan(id));
  if(planRows.length){const planning=section(box,'MAÇ VE KULÜP PLANLAMA','clipboard-list');for(const [id,label] of planRows)addMenuButton(planning,label.toLocaleUpperCase('tr-TR'),'AÇ VE İNCELE','clipboard-list',()=>window.MKSK_OPEN_CLUB_PLANNING(id));}
  const reports=section(box,'RAPORLAR VE ANALİZLER','chart-column');
  if(staffCan('archives')||staffCan('analytics')||staffCan('settings'))addMenuButton(reports,'SEZON SONU GENEL RAPORU','KAPANAN SEZON · TAKIM, OYUNCU VE WHATSAPP','file-chart-column',()=>void openSeasonFinalReport(supabase));
  if(staffCan('history'))addMenuButton(reports,'REKOR YÖNETİMİ','REKOR EKLE, DÜZENLE VE ÖNERİLERİ İNCELE','trophy',()=>window.MKSK_OPEN_CLUB_PLANNING('history'));
  if(staffCan('analytics'))addMenuButton(reports,'GENEL RAPOR','TAKIM VE OYUNCU ANALİZLERİ','chart-column',()=>openClubMonthlyReport());
  if(supabase)void supabase.rpc('club_monthly_archive_access').then(({data,error})=>{
    if(!error&&data?.allowed&&reports.isConnected){
      const archive=addMenuButton(reports,'AYLIK ARŞİV','AYLARI VE OYUNCULARI KARŞILAŞTIR','calendar-days',()=>openMonthlyArchive(supabase,{openAuthorization:()=>openManagerAccess()}));
      const general=Array.from(reports.children).find(b=>b.querySelector('strong')?.textContent==='GENEL RAPOR');
      if(general)general.after(archive);else reports.prepend(archive);
    }
  }).catch(()=>{});
  addMenuButton(reports,'OYUNCU İSTATİSTİK ÖZETİ','SEZON LİDERLERİ VE KISA İSTATİSTİKLER','chart-column',()=>ensureSeasonOverview().open());
  if(staffCan('statistics')||staffCan('visual_center')){
    const visuals=section(box,'GÖRSELLER VE PAYLAŞIM','image');
    if(staffCan('statistics'))addMenuButton(visuals,'GÖRSEL VE ANALİZ PAYLAŞIMLARI','TAKIM LİSTESİ VE İSTATİSTİK GÖRSELLERİ','chart-column',openShareMenu);
    if(staffCan('visual_center'))addMenuButton(visuals,'GÖRSEL MERKEZİ','MAÇ SONUCU VE OYUNCU KARTLARI','image',()=>openVisualCenter({db:supabase,season:()=>selectedSeason,can:staffCan}));
  }
  const manage=section(box,'YÖNETİM VE İLETİŞİM','shield-check');
  if(staffState?.owner)addMenuButton(manage,'YETKİLENDİRME','YÖNETİCİ VE İŞLEM İZİ VER','key-round',openManagerAccess);
  if(staffCan('messages'))addMenuButton(manage,'GÖREV VER','YÖNETİCİYE GÖREV VE OKUNMA ONAYI','file-check-2',()=>openTaskAssignment());
  addMenuButton(manage,'RESMÎ YAZILAR VE TEBLİĞLER','YAZI HAZIRLA VE OKUNMA BİLGİSİNİ GÖR','file-check-2',()=>openOfficialLetters({db:supabase}));
  if(staffCan('messages'))addMenuButton(manage,'MESAJLAR','GELEN, GÖNDERİLEN VE TOPLU MESAJLAR','mail',()=>simpleActivate(simplePick('messages')));
  if(staffCan('notifications'))addMenuButton(manage,'E-POSTA GÖNDER','OYUNCULARA KULÜP DUYURUSU YOLLA','mail',()=>openClubEmail());
  if(staffCan('messages'))addMenuButton(manage,'ÖZEL KUTLAMA GÖNDER','OYUNCU SEÇ · BAŞLIK VE YAZI HAZIRLA','gift',()=>openCelebrationComposer({db:supabase}));
  if(staffCan('links'))addMenuButton(manage,'UYGULAMA LİNKLERİ','GİRİŞ LİNKİNİ KOPYALA VE PAYLAŞ','link-2',()=>window.clubToolOpen?.('links'));
  const discipline=section(box,'DİSİPLİN VE KURALLAR','shield-alert');
  if(staffCan('penalties'))addMenuButton(discipline,'DİSİPLİN KURULU','SEVK, CEZA VE UYARI İŞLEMLERİ','shield-alert',()=>simpleActivate(simplePick('penalties')));
  if(staffCan('defense_send')||staffCan('defense_read'))addMenuButton(discipline,'GELEN SAVUNMALAR','TALEPLER VE OYUNCU YANITLARI','file-text',()=>void defenseCenter.open('admin'));
  addMenuButton(discipline,'KURALLAR VE DİSİPLİN','TAKIM MADDELERİ VE İDARİ KISIM','book-open-check',()=>openClubRules({db:supabase}));
  if(staffCan('purge_records'))addMenuButton(manage,'KALICI SİLME MERKEZİ','SİLİNMİŞ VE İPTAL EDİLMİŞ KAYITLAR','trash-2',()=>openPurgeBin(supabase));
  const all=section(box,'DİĞER BÖLÜMLER','layout-grid');
  addMenuButton(all,'TÜM BÖLÜMLER','GEÇMİŞ, YEDEK VE DİĞER İŞLEMLER','menu',function(){simpleCatalog(true,this);});
  mountMenuLayouts({host:box,db:supabase,owner:!!staffState?.owner});
  window.lucide?.createIcons({attrs:{width:22,height:22}});
 };
 var sectionedPlayerBase=simplePlayerShell;
 simplePlayerShell=function(){sectionedPlayerBase();var box=el('simple-player-menu');if(!box)return;var task=!!profileStaffData&&(profileStaffData.enabled||(profileStaffData.tasks||[]).length>0);box.classList.add('sectioned-player-menu');box.replaceChildren();box.insertAdjacentHTML('beforeend',logoHeader('OYUNCU PANELİ','BANA AİT BİLGİLER'));
  var main=section(box,'BANA AİT','user-round');
  addMenuButton(main,'İSTATİSTİKLERİM','MAÇ, GOL, ASİST, PUAN VE GRAFİK','chart-column',function(){setPlayerPage('stats');});
  addMenuButton(main,'MAÇ KARTLARIM','TARİH, SAAT VE MAÇ PERFORMANSLARIM','calendar-days',function(){setPlayerPage('stats');document.getElementById('player-match-cards')?.scrollIntoView({block:'start'});});
  addMenuButton(main,'MESAJLARIM','YÖNETİMDEN GELEN MESAJLAR','message-circle',function(){setPlayerPage('manager_messages');});
  var team=section(box,'TAKIMIM','users-round');
  addMenuButton(team,'TAKIM VE SEZON LİDERLERİ','KADRO, LİDERLER VE TAKIM DURUMU','medal',function(){setPlayerPage('hub_team');});
  if(task){var duties=section(box,'GÖREVLERİM','clipboard-check');addMenuButton(duties,'BEKLEYEN İŞLERİM','YÖNETİMİN VERDİĞİ GÖREVLER','list-checks',function(){setPlayerPage('staff_tasks');});}
  var nav=el('player-nav');if(nav)nav.hidden=true;if(window.lucide)window.lucide.createIcons({attrs:{width:22,height:22}});
 };
 var sectionedPlayerPage=setPlayerPage;
 setPlayerPage=function(page){sectionedPlayerPage(page);queueMicrotask(function(){if(el('simple-player-menu'))simplePlayerShell();});};
 var sectionedAdminLoad=loadAdmin;loadAdmin=async function(){await sectionedAdminLoad();simpleAdminShell();};
 var sectionedPlayerLoad=loadPlayer;loadPlayer=async function(id){await sectionedPlayerLoad(id);simplePlayerShell();};
 var css=document.createElement('style');css.id='sectioned-menu-light-style-20261105';css.textContent='body{background:#f2f6fc!important;color:#17324e!important}.sectioned-admin-menu,.sectioned-player-menu{margin:16px 0;padding:14px;border:1px solid #b7c7db;border-radius:18px;background:#edf3fb;color:#17324e}.sectioned-menu-brand{display:flex;align-items:center;gap:12px;padding:14px;border-radius:14px;background:linear-gradient(135deg,#1d4676,#60438b);color:#fff}.sectioned-menu-brand img{width:54px;height:54px;object-fit:contain;border-radius:12px;background:#fff;border:2px solid #aecbf0}.sectioned-menu-brand span{min-width:0}.sectioned-menu-brand strong,.sectioned-menu-brand small,.sectioned-menu-brand em{display:block}.sectioned-menu-brand strong{font-size:17px}.sectioned-menu-brand small{margin-top:3px;font-size:12px;opacity:.92}.sectioned-menu-brand em{margin-top:6px;font-size:11px;color:#c3dbff;font-style:normal;font-weight:800}.sectioned-menu-group{margin-top:10px;border:1px solid #c3cfdf;border-radius:14px;background:#fff;overflow:hidden}.sectioned-menu-group>summary{display:flex;align-items:center;gap:10px;padding:14px;cursor:pointer;font-weight:900;list-style:none;color:#214770}.sectioned-menu-group>summary::-webkit-details-marker{display:none}.sectioned-menu-group>summary span{flex:1}.sectioned-menu-group>summary>b{font-size:18px}.sectioned-menu-group[open]>summary{border-bottom:1px solid #d8e1ed;background:#f6f9fd}.sectioned-menu-group[open]>summary>b{transform:rotate(180deg)}.sectioned-menu-item{display:flex;align-items:center;gap:12px;width:100%;border:0;border-bottom:1px solid #e0e7f0;background:#fff;color:#193854;text-align:left;padding:14px;font:inherit}.sectioned-menu-item:last-child{border-bottom:0}.sectioned-menu-item:hover{background:#f0f5fc}.sectioned-menu-item>span{flex:1;min-width:0}.sectioned-menu-item strong,.sectioned-menu-item small{display:block}.sectioned-menu-item strong{font-size:15px}.sectioned-menu-item small{margin-top:4px;color:#59708a;font-size:12px;line-height:1.35}.sectioned-menu-item>b{font-size:24px;color:#375f96}.sectioned-menu-item:focus-visible,.sectioned-menu-group>summary:focus-visible{outline:3px solid #7d5cac;outline-offset:-3px}@media(max-width:600px){.sectioned-admin-menu,.sectioned-player-menu{padding:10px;border-radius:14px}.sectioned-menu-item{padding:13px 12px}.sectioned-menu-item strong{font-size:14px}.sectioned-menu-brand{padding:12px}.sectioned-menu-brand strong{font-size:16px}}';document.head.appendChild(css);
})();

/* mksk-navy-section-strips-20261105: section headings distinguish management areas */
(function(){
 const css=document.createElement('style'); css.id='mksk-navy-section-strips-20261105';
 css.textContent='.sectioned-menu-group>summary{background:linear-gradient(100deg,#133b68,#24598e)!important;color:#fff!important;border-bottom:0!important;min-height:54px}.sectioned-menu-group>summary i,.sectioned-menu-group>summary b{color:#fff!important;stroke:#fff!important}.sectioned-menu-group[open]>summary{background:linear-gradient(100deg,#123863,#315f91)!important;border-bottom:3px solid #6fa0cf!important}.sectioned-menu-group>summary span{letter-spacing:.2px}.sectioned-menu-group{border-color:#9db5cf!important;box-shadow:0 3px 10px #12386314}.sectioned-menu-item{background:#fff!important;color:#163553!important}.sectioned-menu-item small{color:#526d89!important}.sectioned-menu-item:hover{background:#edf5fc!important}.mcc-list-title{background:#163f70!important;color:#fff!important;padding:13px 16px!important;border-radius:10px 10px 0 0!important;margin:18px 0 0!important;letter-spacing:.3px}.mcc-list{border:1px solid #a8bfd8!important;border-top:0!important;border-radius:0 0 12px 12px!important;padding:10px!important;background:#f7fbff!important}.mcc-status{font-weight:800!important;color:#183c67!important}';
 document.head.appendChild(css);
})();

/* mksk-player-card-readability-20261105: high contrast player names on blue cards */
(function(){const css=document.createElement('style');css.id='mksk-player-card-readability-20261105';css.textContent='.statistics-player-card .statistics-player-heading{background:linear-gradient(115deg,#123f70,#286aa5)!important}.statistics-player-card .statistics-player-heading h4{color:#fff!important;-webkit-text-fill-color:#fff!important;font-weight:900!important;text-shadow:0 2px 3px #061d36b8!important;letter-spacing:.2px!important}.statistics-player-card .statistics-player-heading small{color:#e6effb!important;-webkit-text-fill-color:#e6effb!important;font-weight:850!important;text-shadow:0 1px 2px #061d36b8!important;opacity:1!important}.statistics-player-card .statistics-shirt{background:#aecbf0!important;color:#133a68!important;-webkit-text-fill-color:#133a68!important;font-weight:900!important;box-shadow:0 2px 5px #061d3670!important}.statistics-player-card .statistics-attendance{color:#173d6b!important;font-weight:850!important}.statistics-player-card .statistics-quick-grid div span{color:#183b66!important;font-weight:900!important}.statistics-player-card .statistics-quick-grid div strong{color:#123e70!important;font-weight:900!important}';document.head.appendChild(css);})();


/* mksk-player-profile-center-20261105: player-only profile center; admin menu stays unchanged */
(function(){
 if(window.__mkskPlayerProfileCenter)return;
 window.__mkskPlayerProfileCenter=true;
 function profileCenterButton(parent,label,sub,icon,action,large){
   var b=document.createElement('button');
   b.type='button';
   b.className='profile-center-link'+(large?' profile-center-primary':'');
   b.innerHTML='<i data-lucide="'+icon+'"></i><span><strong>'+label+'</strong><small>'+sub+'</small></span><b aria-hidden="true">›</b>';
   b.onclick=action;
   parent.appendChild(b);
   return b;
 }
 var previousPlayerShell=simplePlayerShell;
 simplePlayerShell=function(){
   previousPlayerShell();
   var box=el('simple-player-menu');
   if(!box)return;
   var task=!!profileStaffData&&(profileStaffData.enabled||(profileStaffData.tasks||[]).length>0);
   box.classList.remove('sectioned-player-menu');
   box.classList.add('profile-center-player-menu');
   box.replaceChildren();
   box.insertAdjacentHTML('beforeend','<div class="profile-center-brand"><img src="güncel logo.jfif" alt="MKSK logosu"><span><strong>OYUNCU PANELİ</strong><small>BANA AİT BİLGİLER</small><em>TAKIM KURULUŞ: 11.06.2008</em></span></div><p class="profile-center-caption">HIZLI ERİŞİM</p>');
   var main=document.createElement('div');main.className='profile-center-main';box.appendChild(main);
   profileCenterButton(main,'PERFORMANSIM','MAÇ, GOL, ASİST VE PUAN','chart-no-axes-combined',function(){setPlayerPage('stats');},true);
   var mini=document.createElement('div');mini.className='profile-center-mini';box.appendChild(mini);


   if(task)profileCenterButton(mini,'GÖREVLERİM','BEKLEYEN İŞLERİM','clipboard-check',function(){setPlayerPage('staff_tasks');});
   var nav=el('player-nav');if(nav)nav.hidden=true;
   if(window.lucide)window.lucide.createIcons({attrs:{width:22,height:22}});
 };
 var profileCenterLoad=loadPlayer;
 loadPlayer=async function(id){await profileCenterLoad(id);simplePlayerShell();};
 var profileCenterPage=setPlayerPage;
 setPlayerPage=function(page){profileCenterPage(page);queueMicrotask(function(){if(el('simple-player-menu'))simplePlayerShell();});};
 var css=document.createElement('style');
 css.id='mksk-player-profile-center-style-20261105';
 css.textContent='.profile-center-player-menu{margin:16px 0;padding:14px;border:1px solid #b8c9dc;border-radius:18px;background:#edf3fb!important;color:#17324e!important}.profile-center-brand{display:flex;align-items:center;gap:12px;padding:14px;border-radius:14px;background:linear-gradient(135deg,#1d4676,#60438b);color:#fff}.profile-center-brand img{width:54px;height:54px;object-fit:contain;border-radius:12px;background:#fff;border:2px solid #aecbf0}.profile-center-brand span{min-width:0}.profile-center-brand strong,.profile-center-brand small,.profile-center-brand em{display:block}.profile-center-brand strong{font-size:17px}.profile-center-brand small{margin-top:3px;font-size:12px;color:#fff}.profile-center-brand em{margin-top:6px;font-size:11px;color:#c3dbff;font-style:normal;font-weight:800}.profile-center-caption{margin:14px 2px 9px;color:#516d89;font-size:12px;font-weight:900;letter-spacing:.08em}.profile-center-main{display:grid;gap:9px}.profile-center-link{display:flex;align-items:center;gap:11px;width:100%;border:1px solid #c5d5e5;border-radius:13px;background:#fff;color:#173858;text-align:left;padding:12px;font:inherit}.profile-center-link>i{display:grid;place-items:center;width:34px;height:34px;border-radius:10px;background:#e8f1fb;color:#225991;flex:0 0 auto}.profile-center-link>span{flex:1;min-width:0}.profile-center-link strong,.profile-center-link small{display:block}.profile-center-link strong{font-size:14px;font-weight:900}.profile-center-link small{margin-top:3px;color:#5b7590;font-size:11px;line-height:1.35}.profile-center-link>b{font-size:23px;line-height:1;color:#28609a}.profile-center-primary{background:#fff;border-left:5px solid #2866a0;padding-left:10px}.profile-center-primary>i{background:#183f70;color:#fff}.profile-center-mini{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px;margin-top:9px}.profile-center-mini .profile-center-link{display:block;min-height:96px}.profile-center-mini .profile-center-link>i{margin-bottom:8px}.profile-center-mini .profile-center-link>b{display:none}.profile-center-mini .profile-center-link strong{font-size:13px}.profile-center-mini .profile-center-link small{font-size:10px}@media(max-width:420px){.profile-center-player-menu{padding:10px;border-radius:14px}.profile-center-brand{padding:12px}.profile-center-brand strong{font-size:16px}.profile-center-link{padding:11px}.profile-center-mini{grid-template-columns:1fr 1fr;gap:8px}}';
 document.head.appendChild(css);
})();


/* mksk-player-performance-home-20261105: player home uses personal performance summary without changing admin menu */
(function(){
 if(window.__mkskPlayerPerformanceHome)return;
 window.__mkskPlayerPerformanceHome=true;
 function n(v){var x=Number(v);return Number.isFinite(x)?x:0;}
 function getSeasonStat(p){return (p?.player_season_stats||[]).find(function(s){return s.season===selectedSeason;})||{};}
 function playerSummaryMarkup(p){
   var s=getSeasonStat(p), played=n(s.matches), total=n(window.teamMatchCount), missed=Math.max(0,total-played);
   var success=s.success_rate==null?'—':Math.round(n(s.success_rate))+'%';
   var score=formatMatchGrade(autoSuccessOverview?.players?.[p.id]?.average_rating);
   return '<section class="player-home-performance" aria-label="Sezon katkım">'+
    '<div class="player-home-performance-head"><span>SEZON KATKIM</span><small>'+safe(selectedSeason)+' · KİŞİSEL DOSYAM</small></div>'+
    '<div class="player-home-stat-grid">'+
      '<div><b>'+played+'</b><span>MAÇ</span></div><div><b>'+n(s.goals)+'</b><span>GOL</span></div><div><b>'+n(s.assists)+'</b><span>ASİST</span></div>'+
      '<div><b>'+score+'</b><span>MAÇ PUANI ORTALAMASI</span></div><div><b>'+formatMatchGrade(autoSuccessOverview?.players?.[p.id]?.last_match_rating)+'</b><span>SON MAÇ PUANI</span></div><div><b>'+missed+'</b><span>KAÇIRDIĞI MAÇ</span></div><div><b>'+n(s.attendance_matches)+'</b><span>ANTRENMAN</span></div>'+
    '</div>'+
    '<button type="button" class="player-home-form"><span>📈</span><b>FORM GRAFİĞİM</b><small>SON MAÇ PERFORMANSIMI GÖR</small><em>›</em></button>'+
   '</section>';
 }
 function injectPlayerPerformance(p){
   var box=el('simple-player-menu');if(!box)return;
   box.querySelector('.player-home-performance')?.remove();
   var brand=box.querySelector('.profile-center-brand');
   if(!brand)return;
   brand.insertAdjacentHTML('afterend',playerSummaryMarkup(p));
   box.querySelector('.player-home-form').onclick=function(){setPlayerPage('form_graph');};
 }
 var inheritedLoadPlayer=loadPlayer;
 loadPlayer=async function(id){
   await inheritedLoadPlayer(id);
   simplePlayerShell();
 };
 var inheritedSimplePlayerShell=simplePlayerShell;
 simplePlayerShell=function(){
   inheritedSimplePlayerShell();
   if(window.__mkskPlayerHomeRecord)injectPlayerPerformance(window.__mkskPlayerHomeRecord);
 };
 var css=document.createElement('style');css.id='mksk-player-performance-home-style-20261105';
 css.textContent='.profile-center-player-menu .player-home-performance{margin:12px 0 2px;padding:13px;border:1px solid #c6d5e5;border-radius:15px;background:#fff;color:#163858}.player-home-performance-head{display:flex;align-items:end;justify-content:space-between;gap:10px;margin-bottom:10px}.player-home-performance-head span{font-weight:900;font-size:15px}.player-home-performance-head small{font-weight:800;font-size:10px;color:#617993;text-align:right}.player-home-stat-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px}.player-home-stat-grid>div{min-height:63px;padding:8px 5px;border-radius:11px;text-align:center;background:#edf4fc}.player-home-stat-grid>div:nth-child(1){background:#e6effb}.player-home-stat-grid>div:nth-child(2){background:#dcf1e7}.player-home-stat-grid>div:nth-child(3){background:#dceefa}.player-home-stat-grid>div:nth-child(4){background:#eee2fa}.player-home-stat-grid>div:nth-child(5){background:#f9e2e5}.player-home-stat-grid>div:nth-child(6){background:#e1ebf8}.player-home-stat-grid b,.player-home-stat-grid span{display:block}.player-home-stat-grid b{font-size:19px;line-height:1.05;color:#173c68;font-weight:900}.player-home-stat-grid span{margin-top:5px;font-size:9px;line-height:1.1;color:#35516d;font-weight:900}.player-home-form{display:grid;grid-template-columns:26px 1fr 16px;align-items:center;column-gap:8px;width:100%;margin-top:9px;padding:10px;border:1px solid #bdd0e5;border-radius:11px;background:#f7fbff;color:#173d69;text-align:left;font:inherit}.player-home-form span{grid-row:span 2;font-size:18px}.player-home-form b{font-size:12px;font-weight:900}.player-home-form small{font-size:9px;color:#5d7590;font-weight:800}.player-home-form em{grid-column:3;grid-row:span 2;font-size:22px;font-style:normal;color:#2864a0}@media(max-width:420px){.player-home-performance{padding:11px!important}.player-home-performance-head span{font-size:14px}.player-home-stat-grid{gap:6px}.player-home-stat-grid>div{min-height:60px}.player-home-stat-grid b{font-size:18px}}';
 document.head.appendChild(css);
})();

/* mksk-player-profile-layout-repair-20261105: prevent narrow text and blank icons on player profile home */
(function(){
 if(window.__mkskPlayerProfileLayoutRepair)return;
 window.__mkskPlayerProfileLayoutRepair=true;
 var labels={
  'PERFORMANSIM':'📊','FORM GRAFİĞİM':'📈','MAÇ KARTLARIM':'📅',
  'MESAJLARIM':'💬','TAKIMIM':'👥','GÖREVLERİM':'✓','BAŞARILARIM':'🏆'
 };
 function repair(){
   var box=el('simple-player-menu');if(!box)return;
   box.querySelectorAll('.profile-center-link').forEach(function(b){
     var strong=b.querySelector('strong'),label=strong?.textContent.trim(),icon=b.querySelector('i');
     if(icon){icon.remove();}
     if(label&&labels[label]&&!b.querySelector('.profile-center-symbol')){
       var s=document.createElement('span');s.className='profile-center-symbol';s.textContent=labels[label];b.prepend(s);
     }
   });
 }
 var previousShell=simplePlayerShell;
 simplePlayerShell=function(){previousShell();repair();};
 var css=document.createElement('style');css.id='mksk-player-profile-layout-repair-style-20261105';
 css.textContent='.profile-center-player-menu .profile-center-main{display:grid!important;grid-template-columns:minmax(0,1fr)!important;gap:9px!important}.profile-center-player-menu .profile-center-main .profile-center-link{display:grid!important;grid-template-columns:36px minmax(0,1fr) 22px!important;align-items:center!important;min-height:74px!important;width:100%!important;max-width:100%!important;overflow:hidden!important}.profile-center-player-menu .profile-center-link>span:not(.profile-center-symbol){display:block!important;min-width:0!important;width:auto!important;overflow:hidden!important}.profile-center-player-menu .profile-center-link strong,.profile-center-player-menu .profile-center-link small{overflow-wrap:normal!important;word-break:normal!important;white-space:normal!important}.profile-center-player-menu .profile-center-link small{max-width:100%!important}.profile-center-player-menu .profile-center-symbol{display:grid!important;place-items:center!important;width:34px!important;height:34px!important;border-radius:10px!important;background:#183f70!important;color:#fff!important;font-size:17px!important;line-height:1!important}.profile-center-player-menu .profile-center-link>b{display:block!important;width:auto!important;min-width:0!important;text-align:right!important}.profile-center-player-menu .profile-center-mini{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important}.profile-center-player-menu .profile-center-mini .profile-center-link{display:block!important;min-height:104px!important}.profile-center-player-menu .profile-center-mini .profile-center-symbol{margin-bottom:8px!important}.profile-center-player-menu .profile-center-mini .profile-center-link>b{display:none!important}@media(max-width:420px){.profile-center-player-menu .profile-center-main .profile-center-link{grid-template-columns:36px minmax(0,1fr) 20px!important;padding:11px!important}.profile-center-player-menu .profile-center-link strong{font-size:14px!important}.profile-center-player-menu .profile-center-link small{font-size:11px!important}}';
 document.head.appendChild(css);
 setTimeout(repair,0);
})();

/* mksk-admin-quick-overview-20261105: compact management summary with club logo */
(function(){
 if(window.__mkskAdminQuickOverview)return;
 window.__mkskAdminQuickOverview=true;
 function statOf(p){return (p.player_season_stats||[]).find(function(s){return s.season===selectedSeason;})||{};}
 function renderAdminQuickOverview(players){
   try{
    var o=autoSuccessOverview||{}, list=(players||[]).filter(function(p){return !p.archived_at;});
    var pending=0;list.forEach(function(p){pending+=Number(o.players?.[p.id]?.pending_matches||0);});
    var lead=list.map(function(p){var s=statOf(p),rate=o.players?.[p.id]?.manager_rating;return {p:p,s:s,score:Number.isFinite(rate)?rate:Number(s.goals||0)/10};}).sort(function(a,b){return b.score-a.score||Number(b.s.goals||0)-Number(a.s.goals||0);})[0];
    var box=el('admin-quick-overview');if(!box){box=document.createElement('section');box.id='admin-quick-overview';box.className='admin-quick-overview';var roster=el('roster');if(roster)roster.before(box);else el('admin-view')?.prepend(box);}
    var leadName=lead?.p?.full_name||'HENÜZ VERİ YOK',leadInfo=lead?('GOL: '+numberValue(lead.s.goals)+' · PUAN: '+(lead.s.manager_rating??'—')):'MAÇ VERİSİ GİRİLDİKÇE GÖRÜNÜR';
    box.innerHTML='<div class="admin-quick-head"><img src="güncel logo.jfif" alt="MKSK logosu"><div><strong>YÖNETİCİ ÖZETİ</strong><small>'+safe(selectedSeason)+' · MECİDİYE KARAHİSAR SK</small></div></div><div class="admin-quick-grid"><button type="button" data-go="team"><b>'+numberValue(o.matches)+'</b><span>MAÇ</span></button><button type="button" data-go="team"><b>'+numberValue(o.wins)+'</b><span>GALİBİYET</span></button><button type="button" data-go="scores"><b>'+pending+'</b><span>EKSİK PUAN</span></button><button type="button" data-go="leaders"><b>🏆</b><span>SEZONUN ÖNE ÇIKANI</span></button></div><button type="button" class="admin-quick-leader" data-go="leaders"><span>⭐</span><div><b>'+safe(leadName)+'</b><small>'+safe(leadInfo)+'</small></div><em>›</em></button>';
    box.querySelectorAll('[data-go]').forEach(function(b){b.onclick=function(){var dest=b.dataset.go;if(dest==='scores'){document.querySelector('[data-section="missing-scores"],#missing-scores')?.scrollIntoView({behavior:'smooth',block:'start'});}else if(dest==='leaders'){document.querySelector('#season-leaders,.season-leaders,.season-overview')?.scrollIntoView({behavior:'smooth',block:'start'});}else{el('team-summary')?.scrollIntoView({behavior:'smooth',block:'start'});}};});
   }catch(e){console.warn('Yönetici özeti hazırlanamadı:',e);}
 }
 var formerTeamSummary=teamSummary;
 teamSummary=async function(players){var result=await formerTeamSummary(players);renderAdminQuickOverview(players);return result;};
 var css=document.createElement('style');css.id='mksk-admin-quick-overview-style-20261105';
 css.textContent='.admin-quick-overview{margin:14px 0;padding:14px;border:1px solid #b9cadf;border-radius:18px;background:#f4f8fd;color:#173957}.admin-quick-head{display:flex;align-items:center;gap:11px;padding:11px;border-radius:13px;background:linear-gradient(120deg,#173e6d,#376fa6 60%,#694892);color:#fff}.admin-quick-head img{width:45px;height:45px;object-fit:contain;border-radius:12px;background:#fff;border:2px solid #aecbf0}.admin-quick-head strong,.admin-quick-head small{display:block}.admin-quick-head strong{font-size:16px}.admin-quick-head small{margin-top:3px;color:#fff;font-size:10px;font-weight:800}.admin-quick-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px;margin-top:10px}.admin-quick-grid button{min-height:67px;padding:7px 4px;border:1px solid #cbd8e7;border-radius:12px;background:#fff;color:#173957;font:inherit}.admin-quick-grid button:nth-child(1){background:#e6eff9}.admin-quick-grid button:nth-child(2){background:#def0e7}.admin-quick-grid button:nth-child(3){background:#e6effb}.admin-quick-grid button:nth-child(4){background:#ece0fa}.admin-quick-grid b,.admin-quick-grid span{display:block}.admin-quick-grid b{font-size:18px;font-weight:900}.admin-quick-grid span{margin-top:5px;font-size:9px;line-height:1.1;font-weight:900}.admin-quick-leader{display:flex;align-items:center;gap:9px;width:100%;margin-top:10px;padding:10px;border:1px solid #c7d6e6;border-radius:12px;background:#fff;color:#173957;text-align:left;font:inherit}.admin-quick-leader>span{width:28px;height:28px;border-radius:9px;display:grid;place-items:center;background:#e8f1fc}.admin-quick-leader div{min-width:0;flex:1}.admin-quick-leader b,.admin-quick-leader small{display:block}.admin-quick-leader b{font-size:12px;font-weight:900}.admin-quick-leader small{margin-top:2px;color:#617a94;font-size:10px;font-weight:800}.admin-quick-leader em{font-size:22px;font-style:normal;color:#2c659e}@media(max-width:460px){.admin-quick-overview{padding:10px}.admin-quick-grid{grid-template-columns:repeat(2,minmax(0,1fr))!important}.admin-quick-grid button{min-height:62px}.admin-quick-head{padding:10px}.admin-quick-head strong{font-size:15px}}';
 document.head.appendChild(css);
})();

/* mksk-critical-ui-repair-20261105: mobile profile/menu and manager tools */
(function(){
  function node(id){return document.getElementById(id);}
  function text(v){return String(v==null?'':v);}
  function playerMenuRepair(){
    var box=node('simple-player-menu');
    if(!box)return;
    box.querySelectorAll('.player-home-form').forEach(function(card){card.remove();});
    var symbols={
      'PERFORMANSIM':'📊','FORM GRAFİĞİM':'📈','MAÇ KARTLARIM':'🗓️',
      'MESAJLARIM':'✉️','TAKIMIM':'⚽','GÖREVLERİM':'✅','BAŞARILARIM':'🏆'
    };
    box.querySelectorAll('.profile-center-link').forEach(function(button){
      button.querySelectorAll('i').forEach(function(icon){icon.remove();});
      var strong=button.querySelector('strong');
      var label=strong?text(strong.textContent).trim():'';
      if(label&&symbols[label]&&!button.querySelector('.profile-center-symbol')){
        var mark=document.createElement('span');
        mark.className='profile-center-symbol';
        mark.setAttribute('aria-hidden','true');
        mark.textContent=symbols[label];
        button.insertBefore(mark,button.firstChild);
      }
    });
  }
  var oldShell=window.simplePlayerShell;
  if(typeof oldShell==='function'){
    window.simplePlayerShell=function(){
      var r=oldShell.apply(this,arguments);
      playerMenuRepair();
      return r;
    };
  }
  var viewCss=document.createElement('style');
  viewCss.id='mksk-critical-ui-repair-style-20261105';
  viewCss.textContent=[
    '.player-home-form{display:none!important}',
    '#simple-player-menu .profile-center-main{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:10px!important;width:100%!important}',
    '#simple-player-menu .profile-center-link{display:grid!important;grid-template-columns:34px minmax(0,1fr) 18px!important;align-items:center!important;column-gap:9px!important;min-width:0!important;min-height:78px!important;padding:12px!important;overflow:hidden!important}',
    '#simple-player-menu .profile-center-link .profile-center-symbol{display:grid!important;place-items:center!important;width:34px!important;height:34px!important;border-radius:10px!important;background:#e6eff9!important;font-size:18px!important;line-height:1!important}',
    '#simple-player-menu .profile-center-link>span:not(.profile-center-symbol){min-width:0!important;width:auto!important;display:block!important;white-space:normal!important;word-break:normal!important;overflow-wrap:normal!important}',
    '#simple-player-menu .profile-center-link strong{display:block!important;white-space:normal!important;word-break:normal!important;overflow-wrap:normal!important;font-size:14px!important;line-height:1.18!important;color:#193b61!important}',
    '#simple-player-menu .profile-center-link small{display:block!important;margin-top:3px!important;white-space:normal!important;word-break:normal!important;overflow-wrap:normal!important;font-size:10px!important;line-height:1.25!important;color:#60758d!important}',
    '#simple-player-menu .profile-center-link>em{display:block!important;font-size:24px!important;line-height:1!important;color:#23639e!important;font-style:normal!important}',
    '@media(max-width:430px){#simple-player-menu .profile-center-main{grid-template-columns:1fr!important}#simple-player-menu .profile-center-link{min-height:66px!important}}',
    '.admin-profile-launch{margin-left:auto;padding:8px 10px;border:1px solid #d6e5f4;border-radius:9px;background:#fff;color:#173957;font:inherit;font-size:10px;font-weight:900;white-space:nowrap}',
    '@media(max-width:460px){.admin-quick-head{align-items:flex-start!important}.admin-profile-launch{padding:7px 8px;font-size:9px}}'
  ].join('');
  document.head.appendChild(viewCss);

  function installProfileLaunch(){
    var quick=node('admin-quick-overview');
    if(!quick||quick.querySelector('.admin-profile-launch'))return;
    var head=quick.querySelector('.admin-quick-head');
    if(!head)return;
    var b=document.createElement('button');
    b.type='button';b.className='admin-profile-launch';b.textContent='OYUNCU PROFİLİM';
    b.onclick=async function(){
      try{
        if(typeof openOwnPlayerProfile!=='function')throw new Error('Profil geçişi hazır değil.');
        await openOwnPlayerProfile();
      }catch(e){
        if(window.playerHubInstance&&typeof window.playerHubInstance.openDirectory==='function'){
          window.playerHubInstance.openDirectory();
          if(typeof toast==='function')toast('Kendi hesabın bağlı değil; oyuncu dosyaları açıldı.');
        }else if(typeof toast==='function')toast(e&&e.message?e.message:'Oyuncu profili açılamadı.');
      }
    };
    head.appendChild(b);
  }
  function repairAdminSummary(){
    var quick=node('admin-quick-overview');
    if(!quick)return;
    installProfileLaunch();
  }
  var oldLoadAdmin=window.loadAdmin;
  if(typeof oldLoadAdmin==='function'){
    window.loadAdmin=async function(){
      var r=await oldLoadAdmin.apply(this,arguments);
      setTimeout(function(){playerMenuRepair();repairAdminSummary();},80);
      return r;
    };
  }
  function tidyBirthMenu(){
    var seen=false;
    document.querySelectorAll('button,a').forEach(function(item){
      var t=text(item.textContent).replace(/\s+/g,' ').trim().toUpperCase();
      if(t.indexOf('DOĞUM TARİHLERİ')>-1||t.indexOf('TAKIM SÜRESİ')>-1){
        if(seen&&item.closest('#simple-player-menu,.home-menu,.menu'))item.remove();
        else seen=true;
      }
    });
  }
  setTimeout(function(){playerMenuRepair();repairAdminSummary();tidyBirthMenu();},0);
})();

/* mksk-player-season-center-live-20261105: player-only compact season center */
(function(){
  if(window.__mkskPlayerSeasonCenterLive)return;
  window.__mkskPlayerSeasonCenterLive=true;
  function num(v){var n=Number(v);return Number.isFinite(n)?n:0;}
  function esc(v){return String(v==null?'':v).replace(/[&<>"']/g,function(c){return({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c];});}
  function seasonStat(p){return (p&&p.player_season_stats||[]).find(function(s){return s.season===selectedSeason;})||{};}
  function leaderRow(row,key,label,icon){
    var value=row?num(row.s[key]):0;
    return '<div class="season-center-leader"><span>'+icon+'</span><div><b>'+label+'</b><small>'+esc(row&&row.p.full_name||'HENÜZ VERİ YOK')+'</small></div><em>'+value+'</em></div>';
  }
  async function fillLiveLeaders(box){
    var target=box&&box.querySelector('[data-live-season-leaders]');
    if(!target)return;
    try{
      var q=await supabase.from('players').select('id,full_name,player_season_stats(*)').is('archived_at',null).is('team_left_on',null);
      if(q.error)throw q.error;
      var rows=(q.data||[]).map(function(p){return {p:p,s:seasonStat(p)};});
      function best(key){return rows.slice().sort(function(a,b){return num(b.s[key])-num(a.s[key])||String(a.p.full_name).localeCompare(String(b.p.full_name),'tr');})[0];}
      target.innerHTML=leaderRow(best('goals'),'goals','GOL KRALI','⚽')+
        leaderRow(best('assists'),'assists','ASİST KRALI','🎯')+
        leaderRow(best('matches'),'matches','EN ÇOK MAÇA ÇIKAN','📅')+
        leaderRow(best('man_of_match'),'man_of_match','MAÇIN ADAMI','⭐');
    }catch(e){
      target.innerHTML='<p class="season-center-leader-note">Liderlik verisi şu an yüklenemedi.</p>';
    }
  }
  function openPage(page){
    try{ if(typeof setPlayerPage==='function')setPlayerPage(page); }catch(e){ if(typeof toast==='function')toast('Bölüm açılırken sorun oluştu.'); }
  }
  function render(p){
    var box=el('simple-player-menu');if(!box||!p)return;
    var brand=box.querySelector('.profile-center-brand');
    if(!brand)return;
    box.querySelectorAll('.player-home-performance,.profile-center-main,.mksk-season-center').forEach(function(x){x.remove();});
    var s=seasonStat(p), played=num(s.matches), missed=missedMatches(played,p.id);
    var score=formatMatchGrade(autoSuccessOverview?.players?.[p.id]?.average_rating);

    var html='<section class="mksk-season-center" aria-label="Sezon merkezim">'+
      '<div class="season-center-title"><div><strong>SEZON MERKEZİ</strong><small>'+esc(selectedSeason)+' · KENDİ PERFORMANSIM</small></div><img src="güncel logo.jfif" alt="MKSK"></div>'+
      '<div class="season-center-grid">'+
      '<div><b>'+played+'</b><span>MAÇ SAYISI</span></div><div><b>'+num(s.goals)+'</b><span>GOL SAYISI</span></div><div><b>'+num(s.assists)+'</b><span>ASİST</span></div>'+
      '<div><b>'+num(s.man_of_match)+'</b><span>MAÇIN ADAMI</span></div><div><b>'+(s.manager_percent!=null?num(s.manager_percent)+'%':(s.manager_rating!=null?num(s.manager_rating)*10+'%':'—'))+'</b><span>BAŞARI YÜZDESİ</span></div><div><b>'+missed+'</b><span>KAÇIRDIĞI MAÇ</span></div></div>'+
      '<button type="button" class="season-center-form" data-season-page="form_graph"><span>📈</span><div><b>MAÇLARIM VE FORM</b><small>MAÇ KARTLARI VE PUAN GRAFİĞİ</small></div><em>›</em></button>'+
      '<div class="season-center-links">'+
      '<button type="button" data-season-page="stats"><span>📊</span><b>PERFORMANSIM</b><small>MAÇ, GOL, ASİST VE PUAN</small></button>'+
      (window.MKSK_PLAYER_PREVIEW?'':'<button type="button" data-season-page="monthly_report"><span aria-hidden="true">📋</span><b>AYLIK RAPORLARIM</b><small>AYLIK PERFORMANS VE GELİŞİM</small></button>')+
      '<button type="button" data-season-page="messages"><span>✉️</span><b>MESAJLARIM</b><small>OKUNMAMIŞ MESAJLAR</small></button>'+
      '<button type="button" data-season-page="team"><span>⚽</span><b>TAKIMIM</b><small>KADRO VE LİDERLER</small></button>'+
      '</div>'+
      '<div class="season-center-leaders season-center-live-leaders"><strong>SEZONUN LİDERLERİ</strong><div data-live-season-leaders><p class="season-center-leader-note">Liderler yükleniyor…</p></div></div>'+
      '</section>';
    brand.insertAdjacentHTML('afterend',html);
    var center=box.querySelector('.mksk-season-center');
    center?.querySelector('.season-center-grid')?.after(center.querySelector('.season-center-leaders'));
    box.querySelectorAll('[data-season-page]').forEach(function(b){b.onclick=function(){
      var page=b.dataset.seasonPage;
      if(page==='monthly_report'){openClubMonthlyReport(true);return;}
      openPage({messages:'manager_messages',team:'hub_team'}[page]||page);
    };});
    fillLiveLeaders(box);
  }
  var previousLoadPlayer=loadPlayer;
  loadPlayer=async function(id){
    var result=await previousLoadPlayer.apply(this,arguments);
    var p=window.__mkskPlayerHomeRecord;
    if(!p||String(p.id)!==String(id)){
      var r=await supabase.from('players').select('*,player_season_stats(*)').eq('id',id).single();
      if(!r.error)p=r.data;
    }
    if(p){window.__mkskPlayerHomeRecord=p;render(p);}
    return result;
  };
  var css=document.createElement('style');css.id='mksk-player-season-center-live-style-20261105';
  css.textContent='.profile-center-player-menu .mksk-season-center{margin:12px 0;padding:13px;border:1px solid #c5d6e8;border-radius:17px;background:#f7fbff;color:#173a60}.season-center-title{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 11px;border-radius:12px;background:linear-gradient(120deg,#173f6f,#2b6fa5 62%,#65458e);color:#fff}.season-center-title strong,.season-center-title small{display:block}.season-center-title strong{font-size:15px;font-weight:900}.season-center-title small{margin-top:3px;font-size:10px;font-weight:800;color:#edf5ff}.season-center-title img{width:39px;height:39px;object-fit:contain;border-radius:10px;background:#fff;border:2px solid #aecbf0}.season-center-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px;margin-top:10px}.season-center-grid>div{min-height:61px;padding:8px 4px;border-radius:11px;background:#fff;text-align:center;border:1px solid #d2dfed}.season-center-grid>div:nth-child(1){background:#e6effb}.season-center-grid>div:nth-child(2){background:#dcf1e7}.season-center-grid>div:nth-child(3){background:#dceefa}.season-center-grid>div:nth-child(4){background:#eee2fa}.season-center-grid>div:nth-child(5){background:#f9e2e5}.season-center-grid>div:nth-child(6){background:#e1ebf8}.season-center-grid b,.season-center-grid span{display:block}.season-center-grid b{font-size:18px;line-height:1.05;font-weight:900;color:#173d69}.season-center-grid span{margin-top:5px;font-size:9px;line-height:1.1;font-weight:900;color:#35516d}.season-center-form{display:grid;grid-template-columns:25px minmax(0,1fr) 15px;align-items:center;gap:7px;width:100%;margin-top:10px;padding:10px;border:1px solid #c3d4e7;border-radius:12px;background:#fff;color:#1b568f;text-align:left;font:inherit}.season-center-form>span{font-size:18px}.season-center-form b,.season-center-form small{display:block}.season-center-form b{font-size:13px;color:#183e67}.season-center-form small{margin-top:3px;font-size:9px;font-weight:800;color:#61758b}.season-center-form svg{width:90px;height:45px;color:#2774ad}.season-center-form em{font-size:22px;font-style:normal}.season-center-links{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px}.season-center-links button{display:grid;grid-template-columns:28px minmax(0,1fr);column-gap:8px;align-items:center;min-height:68px;padding:10px;border:1px solid #cad9e8;border-radius:12px;background:#fff;color:#183e67;text-align:left;font:inherit}.season-center-links span{grid-row:span 2;font-size:18px}.season-center-links b,.season-center-links small{display:block;min-width:0}.season-center-links b{font-size:12px;font-weight:900}.season-center-links small{margin-top:3px;font-size:9px;line-height:1.2;color:#60758d;font-weight:800}.season-center-leaders{margin-top:13px;padding-top:11px;border-top:1px solid #d8e4ef}.season-center-leaders>strong{font-size:13px;color:#173c67}.season-center-leader{display:grid;grid-template-columns:27px minmax(0,1fr) auto;gap:8px;align-items:center;padding:8px 0;border-bottom:1px solid #e0eaf3}.season-center-leader>span{width:27px;height:27px;display:grid;place-items:center;border-radius:8px;background:#e5f0fa}.season-center-leader b,.season-center-leader small{display:block}.season-center-leader b{font-size:11px}.season-center-leader small{margin-top:2px;font-size:9px;color:#60758d}.season-center-leader em{font-style:normal;font-weight:900;font-size:16px;color:#225f99}.season-center-live-leaders{background:#edf5fc;border-radius:13px;padding:11px}.season-center-live-leaders>strong{display:block;margin-bottom:3px}.season-center-live-leaders .season-center-leader:last-child{border-bottom:0}.season-center-leader-note{margin:7px 0;font-size:11px;color:#60758d}.discipline-panel-note{margin:8px 0 14px;color:#47617c;font-size:13px;font-weight:700}@media(max-width:390px){.season-center-form{grid-template-columns:23px minmax(0,1fr) 12px}.season-center-form svg{display:none}.season-center-links{grid-template-columns:1fr}.season-center-grid{gap:5px}.season-center-grid>div{min-height:58px}}';
  document.head.appendChild(css);
})();

/* mksk-admin-season-summary-direct-20261105 */
(function(){
  if(window.__mkskAdminSeasonSummaryDirect)return;
  window.__mkskAdminSeasonSummaryDirect=true;
  function renderDirectSeasonSummary(){
    try{
      var box=el('admin-quick-overview'),o=autoSuccessOverview||{};
      if(!box)return;
      var leader=box.querySelector('.admin-quick-leader');
      var title=box.querySelector('.admin-quick-head strong');
      if(title)title.textContent='SEZON ÖZETİ';
      var subtitle=box.querySelector('.admin-quick-head small');
      if(subtitle)subtitle.textContent=safe(selectedSeason)+' · TAKIM DURUMU';
      var grid=box.querySelector('.admin-quick-grid');
      if(!grid)return;
      var metrics=[
        ['MAÇ',numberValue(o.matches)],
        ['GALİBİYET',numberValue(o.wins)],
        ['BERABERLİK',numberValue(o.draws)],
        ['MAĞLUBİYET',numberValue(o.losses)],
        ['ATILAN GOL',numberValue(o.goals)],
        ['YENİLEN GOL',numberValue(o.conceded)],
        ['BAŞARI',o.success==null?'—':Math.round(Number(o.success))+'%']
      ];
      grid.innerHTML=metrics.map(function(metric){return '<button type="button" data-go="team"'+(metric[0]==='ÜST ÜSTE GALİBİYET'?' data-win-streak':'')+'><b>'+metric[1]+'</b><span>'+metric[0]+'</span></button>';}).join('');
      grid.querySelectorAll('button').forEach(function(button){button.onclick=function(){el('team-summary')?.scrollIntoView({behavior:'smooth',block:'start'});};});
      if(leader){leader.style.display='none';}
      box.classList.add('mksk-direct-season-summary');var streakNote=box.querySelector('.win-streak-note');if(!streakNote){streakNote=document.createElement('p');streakNote.className='win-streak-note club-result-streak';grid.after(streakNote);}streakNote.textContent=resultStreakText(o);streakNote.dataset.result=o.loss_streak>0?'loss':'win';
    }catch(error){console.warn('Sezon özeti güncellenemedi',error);}
  }
  var priorTeamSummary=teamSummary;
  teamSummary=async function(players){
    var result=await priorTeamSummary(players);
    renderDirectSeasonSummary();
    return result;
  };
  var css=document.createElement('style');
  css.id='mksk-direct-season-summary-style-20261105';
  css.textContent='.mksk-direct-season-summary .admin-quick-grid{grid-template-columns:repeat(3,minmax(0,1fr))!important}.mksk-direct-season-summary .admin-quick-grid button{min-height:62px!important}.mksk-direct-season-summary .admin-quick-grid button:nth-child(1){background:#e6eff9!important}.mksk-direct-season-summary .admin-quick-grid button:nth-child(2){background:#def0e7!important}.mksk-direct-season-summary .admin-quick-grid button:nth-child(3){background:#fde8ea!important}.mksk-direct-season-summary .admin-quick-grid button:nth-child(4){background:#e7f2fc!important}.mksk-direct-season-summary .admin-quick-grid button:nth-child(5){background:#f0e7fa!important}.mksk-direct-season-summary .admin-quick-grid button:nth-child(6){background:#e6effb!important}@media(max-width:460px){.mksk-direct-season-summary .admin-quick-grid span{font-size:8px!important}.mksk-direct-season-summary .admin-quick-grid b{font-size:17px!important}}';
  document.head.appendChild(css);
})();


/* mksk-menu-birth-entry-single-20261105 */
(function(){
  if(window.__mkskBirthMenuSingle)return;
  window.__mkskBirthMenuSingle=true;
  var baseCatalog=simpleCatalog;
  simpleCatalog=function(admin,opener){
    var result=baseCatalog.apply(this,arguments);
    setTimeout(function(){
      var dialog=Array.from(document.querySelectorAll('dialog')).reverse().find(function(item){return item.open&&item.querySelector('.easy-catalog-groups');});
      if(!dialog)return;
      var first=null;
      dialog.querySelectorAll('.easy-catalog-groups button').forEach(function(button){
        var label=String(button.textContent||'').replace(/\s+/g,' ').trim().toLocaleUpperCase('tr-TR');
        if(!label.includes('DOĞUM TARİH')&&!label.includes('TAKIM SÜRESİ'))return;
        if(first){button.remove();return;}
        first=button;
      });
      var count=dialog.querySelector('.simple-catalog-count');
      if(count)count.textContent=String(dialog.querySelectorAll('.easy-catalog-groups button').length)+' BÖLÜM';
    },0);
    return result;
  };
})();


/* mksk-manager-own-player-menu-20261105 */
(function(){
  if(window.__mkskManagerOwnPlayerMenu)return;
  window.__mkskManagerOwnPlayerMenu=true;
  function addOwnPlayerMenu(){
    var box=el('simple-admin-menu');
    if(!box||box.querySelector('.manager-own-player-menu'))return;
    var group=Array.from(box.querySelectorAll('details.sectioned-menu-group')).find(function(item){
      return String(item.querySelector('summary span')?.textContent||'').trim()==='OYUNCULAR';
    });
    var host=group?.querySelector(':scope > div');
    if(!host)return;
    var button=document.createElement('button');
    button.type='button';
    button.className='sectioned-menu-item manager-own-player-menu';
    button.innerHTML='<i data-lucide="circle-user-round"></i><span><strong>OYUNCU MENÜM</strong><small>İSTATİSTİKLERİM, MESAJLARIM VE GÖREVLERİM</small></span><b aria-hidden="true">›</b>';
    button.onclick=async function(){
      button.disabled=true;
      try{await openOwnPlayerProfile();}
      catch(error){if(typeof toast==='function')toast(error?.message||'Oyuncu menüsü açılamadı.');else el('admin-message').textContent=error?.message||'Oyuncu menüsü açılamadı.';}
      finally{button.disabled=false;}
    };
    host.prepend(button);
    window.lucide?.createIcons({attrs:{width:22,height:22}});
  }
  var priorAdminMenu=simpleAdminShell;
  simpleAdminShell=function(){
    var result=priorAdminMenu.apply(this,arguments);
    addOwnPlayerMenu();
    return result;
  };
  setTimeout(addOwnPlayerMenu,0);
})();


/* mksk-season-finish-center-20261105 */
(function(){
  if(window.__mkskSeasonFinishCenter)return;
  window.__mkskSeasonFinishCenter=true;
  function safeText(value){return String(value==null?'':value).replace(/[&<>"']/g,function(c){return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c];});}
  function nextSeasonName(value){
    var match=String(value||'').match(/^(\d{4})-(\d{4})$/);
    if(!match)return '';
    var year=Number(match[1])+1;
    return year+'-'+(year+1);
  }
  function closeDialog(dialog){ if(dialog?.open)dialog.close(); dialog?.remove(); }
  function openFinishDialog(){
    var current=selectedSeason;
    var dialog=document.createElement('dialog');
    dialog.className='mksk-season-finish-dialog';
    dialog.innerHTML='<form method="dialog" class="mksk-season-finish-card">'+
      '<button class="mksk-season-x" type="button" value="cancel" aria-label="Kapat">×</button>'+
      '<span class="mksk-season-kicker">SEZON MERKEZİ</span><h2>SEZONU BİTİR</h2>'+
      '<p class="mksk-season-current"><b>'+safeText(current)+'</b> sezonunun maçları ve istatistikleri geçmiş sezonda saklanır.</p>'+
      '<div class="mksk-season-safe"><b>VERİLER SİLİNMEZ</b><span>Arşivden her zaman açıp bakabilirsin.</span></div>'+
      '<label>YENİ SEZON ADI<input class="mksk-next-season" value="'+safeText(nextSeasonName(current))+'" inputmode="numeric" pattern="[0-9]{4}-[0-9]{4}" required></label>'+
      '<label class="mksk-season-check"><input type="checkbox" class="mksk-season-confirm"> <span>'+safeText(current)+' sezonundan yeni sezona geçmek istediğimi onaylıyorum.</span></label>'+
      '<p class="mksk-season-message" role="status"></p>'+
      '<div class="mksk-season-actions"><button type="button" class="mksk-season-cancel">VAZGEÇ</button><button type="submit" class="mksk-season-submit" disabled>SEZONU BİTİR VE YENİSİNİ AÇ</button></div>'+
    '</form>';
    document.body.appendChild(dialog);
    var form=dialog.querySelector('form'), input=dialog.querySelector('.mksk-next-season'), confirm=dialog.querySelector('.mksk-season-confirm'), submit=dialog.querySelector('.mksk-season-submit'), message=dialog.querySelector('.mksk-season-message');
    dialog.addEventListener('close',function(){dialog.remove();});
    dialog.querySelectorAll('.mksk-season-cancel,.mksk-season-x').forEach(button=>button.onclick=()=>closeDialog(dialog));
    confirm.onchange=function(){submit.disabled=!confirm.checked;};
    form.onsubmit=async function(event){
      event.preventDefault();
      var next=String(input.value||'').trim();
      if(!confirm.checked)return;
      if(!/^\d{4}-\d{4}$/.test(next)||Number(next.slice(5))!==Number(next.slice(0,4))+1){message.textContent='Yeni sezonu 2027-2028 gibi yaz.';return;}
      if(next===current){message.textContent='Yeni sezon, mevcut sezondan farklı olmalı.';return;}
      submit.disabled=true;input.disabled=true;message.textContent='YENİ SEZON OLUŞTURULUYOR...';
      try{
        var result=await supabase.from('club_season_summary').insert({season:next,matches:0});
        if(result.error){
          if(result.error.code==='23505')throw new Error('Bu sezon zaten var. Sezon seçicisinden açabilirsin.');
          throw result.error;
        }
        selectedSeason=next;
        await setupSeasons(true);
        var selector=el('season-select');
        if(selector){selector.value=next;selector.dispatchEvent(new Event('change'));}
        message.textContent=current+' GEÇMİŞ SEZONDA KORUNDU. '+next+' YENİ SEZON OLARAK AÇILDI.';
        setTimeout(function(){closeDialog(dialog);void openSeasonFinalReport(supabase,current);if(typeof toast==='function')toast('YENİ SEZON AÇILDI. ÖNCEKİ SEZON KAYITLARI KORUNUYOR.');},900);
      }catch(error){
        message.textContent='AÇILAMADI: '+(error?.message||'Sezon oluşturulamadı.');
        submit.disabled=false;input.disabled=false;
      }
    };
    dialog.showModal();
  }
  function addSeasonCenter(){
    var controls=el('season-controls');
    if(!controls||controls.querySelector('.mksk-season-center-actions'))return;
    var details=controls.querySelector('details');
    if(details)details.hidden=true;
    var section=document.createElement('section');
    section.className='mksk-season-center-actions';
    section.innerHTML='<div><span>SEZON YÖNETİMİ</span><strong>'+safeText(selectedSeason)+' AKTİF</strong><small>Önceki sezonu koruyarak yeni sezonu aç.</small></div><button type="button">SEZONU BİTİR / YENİ SEZON</button>';
    section.querySelector('button').onclick=openFinishDialog;
    controls.appendChild(section);
  }
  var originalSetupSeasons=setupSeasons;
  setupSeasons=async function(isAdmin){
    var result=await originalSetupSeasons.apply(this,arguments);
    if(isAdmin)addSeasonCenter();
    return result;
  };
  var originalAdminLoad=loadAdmin;
  loadAdmin=async function(){var result=await originalAdminLoad.apply(this,arguments);setTimeout(addSeasonCenter,0);return result;};
  var style=document.createElement('style');style.id='mksk-season-finish-center-style-20261105';
  style.textContent='.mksk-season-center-actions{display:flex;align-items:center;justify-content:space-between;gap:14px;margin-top:12px;padding:15px;border:1px solid #b9cde0;border-left:6px solid #244f80;border-radius:14px;background:#f5f9ff;color:#193c64}.mksk-season-center-actions span,.mksk-season-center-actions strong,.mksk-season-center-actions small{display:block}.mksk-season-center-actions span{font-size:10px;font-weight:900;color:#54708c;letter-spacing:.06em}.mksk-season-center-actions strong{margin-top:3px;font-size:14px}.mksk-season-center-actions small{margin-top:4px;font-size:11px;line-height:1.35;color:#60758c}.mksk-season-center-actions button{flex:0 0 auto;min-height:45px;padding:10px 13px;border:1px solid #385f8b;border-radius:11px;background:linear-gradient(125deg,#254f7d,#67428f);color:#fff;-webkit-text-fill-color:#fff;font:inherit;font-size:11px;font-weight:900}.mksk-season-finish-dialog{box-sizing:border-box;width:min(92vw,470px);padding:0;border:1px solid #91a8c2;border-radius:20px;background:#f8fbff;color:#183b63;box-shadow:0 18px 55px #081b3559}.mksk-season-finish-dialog::backdrop{background:#07162acb}.mksk-season-finish-card{position:relative;padding:24px}.mksk-season-x{position:absolute;right:15px;top:15px;width:35px;height:35px;border:1px solid #a5b7cc;border-radius:50%;background:#fff;color:#24456d;font:inherit;font-size:22px}.mksk-season-kicker{font-size:10px;font-weight:900;color:#58799b;letter-spacing:.08em}.mksk-season-finish-card h2{margin:5px 42px 10px 0;font-size:24px;color:#1d4676}.mksk-season-current{margin:0;line-height:1.55;font-size:14px}.mksk-season-safe{display:grid;gap:3px;margin:15px 0;padding:12px;border-left:4px solid #557fb0;border-radius:10px;background:#e4effa;font-size:12px}.mksk-season-safe span{color:#516c86}.mksk-season-finish-card label{display:grid;gap:7px;margin:14px 0;font-size:11px;font-weight:900}.mksk-season-finish-card input.mksk-next-season{box-sizing:border-box;width:100%;min-height:46px;padding:10px;border:1px solid #90a7c1;border-radius:10px;background:#fff;color:#173b63;font:inherit;font-size:16px;font-weight:800}.mksk-season-check{display:flex!important;grid-template-columns:20px minmax(0,1fr);align-items:start;line-height:1.45;text-transform:none}.mksk-season-check input{width:17px;height:17px;margin:1px 0 0}.mksk-season-message{min-height:20px;margin:9px 0;font-size:12px;font-weight:800;color:#435f7d}.mksk-season-actions{display:flex;justify-content:flex-end;gap:9px;margin-top:16px}.mksk-season-actions button{min-height:45px;padding:10px 12px;border:1px solid #8ba3bc;border-radius:10px;font:inherit;font-size:11px;font-weight:900}.mksk-season-cancel{background:#fff;color:#264a72}.mksk-season-submit{background:linear-gradient(125deg,#28517f,#65418c);color:#fff}.mksk-season-submit:disabled{opacity:.48}@media(max-width:500px){.mksk-season-center-actions{display:grid}.mksk-season-center-actions button{width:100%}.mksk-season-actions{display:grid;grid-template-columns:1fr}.mksk-season-actions button{width:100%}}';
  document.head.appendChild(style);
})();


/* mksk-player-stats-compact-20261106: player-friendly mobile statistics */
(function(){
  if(window.__mkskPlayerStatsCompact)return;
  window.__mkskPlayerStatsCompact=true;
  function esc(v){return String(v==null?'':v).replace(/[&<>"']/g,function(c){return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c];});}
  function n(v){return Number(v||0);}
  function statCard(icon,label,value,tone){return '<article class="mksk-ps-card '+tone+'"><i>'+icon+'</i><strong>'+esc(value)+'</strong><span>'+esc(label)+'</span></article>';}
  function renderCompactStats(player){
    var host=el('player-stats');if(!host||!player)return;
    var s=(player.player_season_stats||[]).find(function(x){return x.season===selectedSeason;})||{};
    var played=n(s.matches), goals=n(s.goals), assists=n(s.assists), motm=n(s.man_of_match), training=n(s.attendance_matches);
    var rating=s.manager_percent??s.success_rate??(s.manager_rating==null?null:Number(s.manager_rating)*10);
    var pct=rating==null||!Number.isFinite(Number(rating))?'—':Math.round(Math.max(0,Math.min(100,Number(rating))))+'%';
    var missed=missedMatches(played,player.id);
    host.innerHTML='<section class="mksk-player-stats-compact">'+
      '<header><span>'+esc(selectedSeason)+' · KİŞİSEL İSTATİSTİKLERİM</span><h3>SEZON PERFORMANSIM</h3></header>'+
      '<div class="mksk-ps-core">'+
        '<div class="mksk-ps-section-title">MAÇ VE HÜCUM</div>'+
        '<div class="mksk-ps-cards">'+statCard('⚽','MAÇ',played,'gold')+statCard('🥅','GOL',goals,'blue')+statCard('🎯','ASİST',assists,'purple')+statCard('🏅','MAÇIN ADAMI',motm,'pink')+'</div>'+
        '<section class="mksk-ps-form"><button type="button">📈 MAÇLARIM VE FORM</button></section>'+
        '<div class="mksk-ps-foot"><div><span>📅 KAÇIRDIĞIM MAÇ</span><strong data-mksk-missed>'+missed+'</strong></div><div><span>🏃 ANTRENMAN</span><strong>'+training+'</strong></div><div><span>⭐ BAŞARI</span><strong>'+pct+'</strong></div></div>'+
      '</div></section>';
    host.querySelector('.mksk-ps-form button').onclick=()=>setPlayerPage('form_graph');
  }
  var priorLoadPlayer=loadPlayer;
  loadPlayer=async function(id){
    var result=await priorLoadPlayer.apply(this,arguments);
    var player=window.__mkskPlayerHomeRecord;
    if(String(player?.id)===String(id))renderCompactStats(player);
    return result;
  };

  var style=document.createElement('style');style.id='mksk-player-stats-compact-style-20261106';
  style.textContent='#player-stats .mksk-player-stats-compact{max-width:720px;margin:0 auto;border:1px solid #b9cce0;border-radius:20px;overflow:hidden;background:#f8fbff;color:#153a62;box-shadow:0 10px 25px #254b7214}#player-stats .mksk-player-stats-compact header{padding:18px 20px;background:linear-gradient(120deg,#123f70,#60428c);color:#fff}#player-stats .mksk-player-stats-compact header span{display:block;font-size:10px;font-weight:900;letter-spacing:.06em;opacity:.8}#player-stats .mksk-player-stats-compact h3{margin:5px 0 0;color:#fff!important;-webkit-text-fill-color:#fff!important;font-size:22px;letter-spacing:.01em}.mksk-ps-core{padding:17px}.mksk-ps-section-title{font-size:12px;font-weight:900;letter-spacing:.07em;color:#446582;margin-bottom:11px}.mksk-ps-cards{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:9px}.mksk-ps-card{min-width:0;padding:12px 6px;border:1px solid #cad8e7;border-top:4px solid #6a91bb;border-radius:14px;background:#fff;text-align:center}.mksk-ps-card.gold{border-top-color:#aecbf0}.mksk-ps-card.blue{border-top-color:#4386be}.mksk-ps-card.purple{border-top-color:#8054aa}.mksk-ps-card.pink{border-top-color:#bd6281}.mksk-ps-card i{display:block;font-style:normal;font-size:17px;line-height:1}.mksk-ps-card strong{display:block;margin:4px 0 2px;font-size:24px;color:#143d69}.mksk-ps-card span{display:block;font-size:9px;font-weight:900;line-height:1.2;color:#526f8b}.mksk-ps-form{margin:14px 0;padding:13px 14px 11px;border-radius:15px;background:linear-gradient(135deg,#193f69,#315d8a);color:#fff}.mksk-ps-form>div:first-child{display:flex;justify-content:space-between;align-items:center;font-size:12px}.mksk-ps-form b{font-size:12px}.mksk-ps-form strong{font-size:17px;color:#fff!important;-webkit-text-fill-color:#fff!important}.mksk-ps-bars{display:flex;gap:7px;align-items:flex-end;height:46px;margin-top:9px}.mksk-ps-bars i{display:block;flex:1;min-height:10px;border-radius:5px 5px 2px 2px;background:#83b4db}.mksk-ps-bars i.b1,.mksk-ps-bars i.b3{background:#aecbf0}.mksk-ps-foot{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px}.mksk-ps-foot div{padding:11px 7px;border:1px solid #cbd9e8;border-radius:12px;background:#fff;text-align:center}.mksk-ps-foot span{display:block;font-size:9px;font-weight:900;line-height:1.25;color:#59748d}.mksk-ps-foot strong{display:block;margin-top:4px;font-size:21px;color:#173f6c}@media(max-width:480px){#player-stats .mksk-player-stats-compact{border-radius:16px}.mksk-ps-core{padding:13px}.mksk-ps-cards{gap:7px}.mksk-ps-card{padding:10px 3px}.mksk-ps-card strong{font-size:20px}.mksk-ps-card span{font-size:8px}.mksk-ps-foot{gap:6px}.mksk-ps-foot strong{font-size:18px}}';
  document.head.appendChild(style);
})();


/* mksk-visible-mode-switch-20261106 */
(function(){
  if(window.__mkskVisibleModeSwitch)return;
  window.__mkskVisibleModeSwitch=true;
  function mount(mode){
    var root=el(mode==='admin'?'admin-view':'player-view');
    if(!root)return;
    var old=root.querySelector('.mksk-visible-mode-switch');
    if(old)old.remove();
    if(mode==='player'&&(activeRole!=='admin'||window.MKSK_PLAYER_PREVIEW))return;
    var bar=document.createElement('section');
    bar.className='mksk-visible-mode-switch '+mode;
    if(mode==='admin'){
      bar.innerHTML='<span><b>YÖNETİCİ MODU</b><small>OYUNCU EKRANINA GEÇİŞ</small></span><button type="button">👤 OYUNCU GÖRÜNÜMÜNE GEÇ</button>';
      bar.querySelector('button').onclick=async function(){
        var b=this;b.disabled=true;
        try{await openOwnPlayerProfile();}catch(error){if(typeof toast==='function')toast(error?.message||'Oyuncu görünümü açılamadı.');else alert(error?.message||'Oyuncu görünümü açılamadı.');}
        finally{b.disabled=false;}
      };
    }else{
      bar.innerHTML='<span><b>OYUNCU GÖRÜNÜMÜ</b><small>YÖNETİCİ ARAÇLARINA DÖN</small></span><button type="button">🛡️ YÖNETİCİ PANELİNE DÖN</button>';
      bar.querySelector('button').onclick=async function(){
        var b=this;b.disabled=true;
        try{await loadAdmin();show('admin-view');window.scrollTo({top:0,behavior:'smooth'});}
        finally{b.disabled=false;}
      };
    }
    root.prepend(bar);
  }
  var previousAdmin=loadAdmin;
  loadAdmin=async function(){var result=await previousAdmin.apply(this,arguments);mount('admin');return result;};
  var previousPlayer=loadPlayer;
  loadPlayer=async function(){var result=await previousPlayer.apply(this,arguments);mount('player');return result;};
  var css=document.createElement('style');
  css.id='mksk-visible-mode-switch-style';
  css.textContent='.mksk-visible-mode-switch{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:12px 0 16px;padding:12px 14px;border:1px solid #9eb4cc;border-radius:14px;background:#edf4fc;color:#183c64}.mksk-visible-mode-switch span{display:grid;gap:2px}.mksk-visible-mode-switch b{font-size:12px;letter-spacing:.04em}.mksk-visible-mode-switch small{font-size:10px;font-weight:800;color:#52718f}.mksk-visible-mode-switch button{min-height:42px;padding:9px 13px;border:0;border-radius:10px;background:linear-gradient(120deg,#194779,#68448b);color:#fff!important;-webkit-text-fill-color:#fff!important;font:800 11px/1.2 Arial,sans-serif;white-space:nowrap}.mksk-visible-mode-switch.player{background:#f3effa;border-color:#b7a7cd}@media(max-width:520px){.mksk-visible-mode-switch{align-items:stretch;flex-direction:column}.mksk-visible-mode-switch button{width:100%}}html[data-theme=dark] .mksk-visible-mode-switch{background:#1b2c45;color:#f5f8ff;border-color:#5f7592}html[data-theme=dark] .mksk-visible-mode-switch small{color:#c4d5e8}';
  document.head.appendChild(css);
  setTimeout(function(){if(!el('admin-view')?.classList.contains('hidden'))mount('admin');if(!el('player-view')?.classList.contains('hidden'))mount('player');},0);
})();

/* mksk-player-season-controls-admin-only-20261106 */
(function(){
  var base=setupSeasons;
  setupSeasons=async function(isAdmin){
    var result=await base.apply(this,arguments);
    var controls=el('season-controls');
    if(controls)controls.hidden=!isAdmin;
    return result;
  };
})();



window.addEventListener('mksk-match-changed',()=>{if(activeRole==='admin')void loadAdmin().catch(console.error);});

function personalNotificationPage(page){
  return async()=>{await openOwnPlayerProfile();setPlayerPage(page);};
}
const refreshPlayerNotifications = installPlayerNotifications({
  db: () => supabase,
  active: () => !window.MKSK_PLAYER_PREVIEW && el('player-view')?.classList.contains('hidden') === false,
  openMessage: () => setPlayerPage('manager_messages'),
  destinations: {celebration:['Kutlamalarımı aç',()=>openCelebrationHistory({db:supabase})],discipline_defense:['Savunmamı aç',()=>void defenseCenter.open('player')],official_letter:['Tebliğlerimi aç',()=>openOfficialLetters({db:supabase,inbox:true})],lineup:['Kadro görevimi aç',()=>setPlayerPage('my_lineup')],stats:['İstatistiklerimi aç',()=>setPlayerPage('stats')],profile:['Profilimi aç',()=>setPlayerPage('hub_profile')],discipline:['Disiplin bilgilerimi aç',()=>setPlayerPage('penalties')],report:['Raporumu aç',()=>setPlayerPage('reports')],correction:['Talebimi aç',()=>setPlayerPage('corrections')]}
});
const refreshAdminNotifications = installPlayerNotifications({
  db: () => supabase,
  active: () => !window.MKSK_PLAYER_PREVIEW && el('admin-view')?.classList.contains('hidden') === false,
  tableName: 'club_admin_notifications',
  scope: 'admin',
  openSmartAlerts:()=>openSmartAlerts(smartAlertContext()),
  smartAlertsAllowed:()=>staffCan('smart_alerts'),
  canHistory:()=>staffCan('history'),
  openHistory:()=>window.clubToolOpen?.('history'),
  extraSources: [{
    tableName:'club_player_notifications',label:'Oyuncu Profilim',
    destinations:{
      celebration:['Kutlamalarımı aç',()=>openCelebrationHistory({db:supabase})],
      official_letter:['Tebliğlerimi aç',()=>openOfficialLetters({db:supabase,inbox:true})],
      message:['Kişisel mesajlarımı aç',personalNotificationPage('manager_messages')],
      lineup:['Kadro görevimi aç',personalNotificationPage('my_lineup')],
      stats:['İstatistiklerimi aç',personalNotificationPage('stats')],
      profile:['Profilimi aç',personalNotificationPage('hub_profile')],
      discipline:['Disiplin bilgilerimi aç',personalNotificationPage('penalties')],
      report:['Raporumu aç',personalNotificationPage('reports')],
      correction:['Talebimi aç',personalNotificationPage('corrections')]
    }
  }],
  destinations: {
    club_record:['Rekoru incele',()=>{if(!staffCan('history'))throw Error('Kulüp tarihi yetkin kapalı.');return window.MKSK_OPEN_CLUB_PLANNING('history');}],
    system_update:['Yeniliği aç',item=>{
      const key=String(item?.source_key||'').split(':')[1];
      const modes=['smart','history','check','fair','opponent','alternative','handover'];
      if(modes.includes(key)&&window.MKSK_CAN_PLANNING?.(key)){void window.MKSK_OPEN_CLUB_PLANNING(key);return;}
      if(key==='share'&&staffCan('analytics')){openClubMonthlyReport();return;}
      const d=document.createElement('dialog');d.className='mksk-release-info';d.style.cssText='width:min(420px,calc(100vw - 24px));max-height:85dvh;overflow:auto;border:1px solid #6793a6;border-radius:14px;background:#eef5fa;color:#173b60;padding:16px;box-sizing:border-box';
      const h=document.createElement('h2');h.textContent=item?.title||'Sistem güncellemesi';const p=document.createElement('p');p.textContent=item?.detail||'';const b=document.createElement('button');b.type='button';b.textContent='Kapat ×';b.onclick=()=>d.close();d.append(h,p,b);document.body.append(d);d.onclose=()=>d.remove();d.showModal();
    }],
    celebration:['Kutlamalarımı aç',()=>openCelebrationHistory({db:supabase})],
    puantaj:['Puantajı aç',item=>{const key=String(item?.source_key||'');openClubPuantaj(/^\d{4}-\d{2}$/.test(key)?key+'-01':null);}],
    monthly_archive:['Aylık arşivi aç',()=>openMonthlyArchive(supabase,{openAuthorization:()=>openManagerAccess()})],
    discipline_defense:['Gelen savunmaları aç',()=>void defenseCenter.open('admin')],
    official_letter:['Tebliğlerimi aç',()=>openOfficialLetters({db:supabase,inbox:true})],
    official_letter_read:['Tebliğ arşivini aç',()=>openOfficialLetters({db:supabase,sent:true})],
    task_overdue:['Geciken görevi aç',item=>openOverdueTask(supabase,item.source_key,()=>void openStaffPanel())],
    task: ['Görevleri aç', () => openControlList(supabase)],
    message: ['Mesajları aç', () => setDashboardPage('messages')],
    correction: ['Talepleri aç', () => setDashboardPage('corrections')],
    roster_change:['Oyuncu dosyasını aç',async item=>{
      if(!staffCan('roster'))throw Error('Oyuncu yönetimi yetkin kapalı.');
      const id=String(item?.source_key||'');
      if(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)){
        const result=await supabase.from('players').select('id').eq('id',id).is('archived_at',null).is('team_left_on',null).maybeSingle();
        if(result.error)throw result.error;
        if(result.data){if(!playerHubInstance)await loadAdmin();if(!playerHubInstance)throw Error('Oyuncu merkezi açılamadı.');await playerHubInstance.dossier(id);return;}
      }
      setDashboardPage('roster');
    }],
    stats_change:['İstatistikleri aç',()=>setDashboardPage('statistics')],
    match_change:['Maç kayıtlarını aç',()=>entryOpen('match')],
    lineup_change:['Kadroları aç',()=>simpleActivate(simplePick('lineup'))],
    discipline_change:['Disiplin kurulunu aç',()=>setDashboardPage('penalties')],
    leave_change:['İzinleri aç',()=>simpleActivate(el('dashboard-nav')?.querySelector('.leave-nav'))],
    report_change:['Oyuncu dosyalarını aç',()=>simpleActivate(el('dashboard-nav')?.querySelector('.hub-directory'))],
    season_change:['Sezon ayarlarını aç',()=>setDashboardPage('settings')],
    archive_change:['Sezon arşivini aç',()=>setDashboardPage('season_archive')],
    contact_change:['Yönetim iletişimini aç',()=>simpleActivate(el('dashboard-nav')?.querySelector('[data-directory="contacts"]'))],
    permission_change:['Yönetici yetkilerini aç',()=>void openStaffPanel()],
    announcement_change:['Ana ekranı aç',()=>simpleHome()]
  }
});
const showWithNotifications = show;
show = function(view) {
  const result = showWithNotifications(view);
  void refreshPlayerNotifications();
  void refreshAdminNotifications();
  return result;
};

const adminSectionStarts={
  hub_home:['simple-admin-menu'],roster:['roster-list'],statistics:['share-actions','roster-list'],
  messages:['admin-inbox'],visits:['visit-panel'],settings:['season-controls'],penalties:['admin-penalties'],
  jerseys:['jersey-panel'],player_info:['player-info-panel'],staff:['staff-panel'],
  corrections:['admin-corrections'],comparison:['club-comparison'],missing_ratings:['missing-ratings-panel'],
  team_history:['admin-team-history'],season_archive:['admin-season-archive'],
  season_awards:['admin-season-awards'],season_cards:['club-season-cards']
};
const playerSectionStarts={
  hub_profile:['simple-player-menu'],hub_team:['player-team-overview'],stats:['player-stat-order'],
  form_graph:['player-form-chart'],manager_messages:['unified-player-message-center','player-manager-messages'],
  reports:['player-report'],penalties:['player-penalties'],self_growth:['player-self-growth'],
  season_card:['player-season-card'],corrections:['player-corrections'],my_lineup:['player-own-duty'],staff_tasks:['player-staff-tasks'],team_history:['player-team-history'],
  season_archive:['player-season-archive'],season_awards:['player-season-awards'],my_awards:['player-season-awards']
};
let sectionScrollTicket=0,sectionScrollCleanup=()=>{};
function positionSection(resolve,valid=()=>true){
  const ticket=++sectionScrollTicket;sectionScrollCleanup();
  let frame=0,stopped=false;
  const stop=()=>{if(stopped)return;stopped=true;cancelAnimationFrame(frame);
    ['wheel','touchstart','pointerdown','keydown'].forEach(type=>window.removeEventListener(type,stop,true));
    document.documentElement.classList.remove('section-navigation-pending');};
  ['wheel','touchstart','pointerdown','keydown'].forEach(type=>window.addEventListener(type,stop,{capture:true,passive:true}));
  sectionScrollCleanup=stop;
  frame=requestAnimationFrame(()=>{frame=requestAnimationFrame(()=>{
    if(!stopped&&ticket===sectionScrollTicket&&valid()&&!document.querySelector('dialog[open]')){
      const target=resolve();
      if(target?.isConnected&&target.getClientRects().length){
        const top=Math.max(0,window.scrollY+target.getBoundingClientRect().top-12);
        if(Math.abs(window.scrollY-top)>2)window.scrollTo({top,behavior:'instant'});
      }
    }
    stop();
  });});
}
window.MKSK_SCROLL_SECTION=function(target){positionSection(()=>target);};
function showSectionStart(view,page,getPage,starts){
  positionSection(()=>{
    const root=el(view);
    if(!root?.getClientRects().length)return null;
    return (starts[page]||[]).map(el).find(node=>node&&(root.contains(node)||node.id==='season-controls')&&node.getClientRects().length)||root.querySelector('.admin-heading')||root;
  },()=>getPage()===page);
}
{const style=document.createElement('style');style.textContent='html.section-navigation-pending,html.section-navigation-pending body,html.section-navigation-pending #admin-view,html.section-navigation-pending #player-view{overflow-anchor:none!important;scroll-behavior:auto!important}';document.head.append(style);}
const dashboardPageBeforeStableNavigation=setDashboardPage;
setDashboardPage=function(page){
  const prior=dashboardPage;
  const result=dashboardPageBeforeStableNavigation.apply(this,arguments);
  if(prior!==dashboardPage&&dashboardPage===page){
    ['club-tools-panel','club-directory-panel','lineup-panel'].forEach(id=>{if(el(id))el(id).hidden=true;});
    document.querySelectorAll('#admin-view .leave-panel').forEach(panel=>panel.hidden=true);
  }
  if(prior!==dashboardPage&&dashboardPage===page)showSectionStart('admin-view',page,()=>dashboardPage,adminSectionStarts);
  return result;
};
const playerPageBeforeStableNavigation=setPlayerPage;
setPlayerPage=function(page){
  const prior=playerDashboardPage;
  const result=playerPageBeforeStableNavigation.apply(this,arguments);
  if(prior!==playerDashboardPage){
    document.querySelectorAll('#player-view .directory-panel').forEach(panel=>panel.hidden=true);
  }
  if(prior!==playerDashboardPage)showSectionStart('player-view',playerDashboardPage,()=>playerDashboardPage,playerSectionStarts);
  return result;
};

document.addEventListener('click',event=>{
  const button=event.target.closest('#dashboard-nav button[data-page="settings"]');
  const controls=el('season-controls');
  if(button&&dashboardPage==='settings'&&controls&&!controls.hidden)window.MKSK_SCROLL_SECTION(controls);
});

{const style=document.createElement('style');style.textContent='#transfer-feedback{display:block;padding:18px;border:2px solid #26725b;border-radius:16px;background:#effaf5;color:#123c31;margin:16px 0}#transfer-feedback:empty{display:none}.transfer-invite-box h3{font-size:18px;color:#153859;margin:16px 0 8px}.transfer-invite-box p{font-size:15px;line-height:1.5}.transfer-invite-box button{display:block;width:100%;min-height:48px;margin:10px 0;background:#173d63!important;color:white!important;border-radius:12px;padding:12px;font-weight:700;white-space:normal}.transfer-invite-box input{width:100%;box-sizing:border-box;font-size:14px;margin-top:12px;background:white;color:#183957}.transfer-invite-box [role=status]{overflow-wrap:anywhere}';document.head.append(style);}

/* Preserve the pinned player in recipient and manager selectors built by other modules. */
{
 const pinSelect=select=>{
  if(select.closest('.monthly-report'))return;
  const options=Array.from(select.options);
  const pinned=options.find(option=>clubPlayerPriority({full_name:option.textContent.split(' · ')[0]}, {})<0);
  const first=options.find(option=>option.value!=='');
  if(!pinned||!first||pinned===first)return;
  const selected=options.filter(option=>option.selected);
  select.insertBefore(pinned,first);
  options.forEach(option=>option.selected=selected.includes(option));
 };
 new MutationObserver(records=>{
  const selects=new Set();
  records.forEach(record=>{
   const parent=record.target.nodeType===1?record.target:record.target.parentElement;
   const select=parent?.closest('select');if(select)selects.add(select);
   record.addedNodes.forEach(node=>{if(node.nodeType!==1)return;if(node.matches('select'))selects.add(node);node.querySelectorAll('select').forEach(s=>selects.add(s));});
  });
  selects.forEach(pinSelect);
 }).observe(document.body,{childList:true,subtree:true});
 document.querySelectorAll('select').forEach(pinSelect);
}

{const style=document.createElement('style');style.textContent='.staff-areas{display:block!important}.staff-area-group{border:1px solid #bfd0e2;border-radius:14px;padding:12px;margin:16px 0;background:#f7faff}.staff-area-group legend{font-weight:800;color:#173d63;padding:0 8px}.staff-area-group .staff-check{display:flex;align-items:flex-start;gap:12px;border-bottom:1px solid #dce5ef;padding:13px 6px;line-height:1.4}.staff-area-group input{flex:0 0 auto;width:22px;height:22px;accent-color:#214f78}.staff-area-group span{min-width:0}.staff-area-group strong{display:block;font-size:14px;color:#173d63;overflow-wrap:anywhere}.staff-area-group small{display:block;font-size:13px;color:#4b6077;margin-top:5px}.staff-area-group .staff-check:last-child{border-bottom:0}';document.head.append(style);}

/* Visible dismissal action, protected by owner checks in the database. */
(function(){const style=document.createElement('style');style.textContent='.player-hub-dialog .role,.manager-active-rows .manager-dismiss{min-height:46px!important}.player-hub-dialog .role.manager-dismiss,.manager-active-rows .manager-dismiss{background:#943b50!important;color:#fff!important;-webkit-text-fill-color:#fff!important;border-color:#943b50!important}.manager-active-rows p{display:flex;flex-wrap:wrap;align-items:center;gap:8px}.manager-active-rows p strong{flex:1 1 180px}.manager-active-rows p span{flex:1 1 180px}.manager-active-rows .manager-dismiss{font-size:13px!important;padding:10px 14px!important}';document.head.append(style);})();

/* Unified player management: reuse the existing editors without losing player context. */
function hubChildDialog(title){
 const d=document.createElement('dialog');d.className='player-hub-dialog hub-player-child';
 d.innerHTML='<header><h2>'+safe(title)+'</h2><button type="button">‹ DOSYAYA DÖN</button></header><div class="hub-child-content"></div>';
 d.querySelector('button').onclick=()=>d.close();document.body.append(d);d.showModal();return d;
}
async function hubOpenPlayerEditor(id,focusArea,navigation){
 if(!staffCan('roster'))return false;
 let form=Array.from(document.querySelectorAll('.player-edit')).find(f=>f.dataset.id===id);
 if(!form){await loadAdmin();form=Array.from(document.querySelectorAll('.player-edit')).find(f=>f.dataset.id===id);}
 if(!form)throw Error('Oyuncu düzenleme alanı yüklenemedi.');
 const row=form.closest('.player-row');if(!row)throw Error('Oyuncu dosyası hazır değil.');
 const marker=document.createComment('player-editor-return');row.before(marker);
 const hidden=row.hidden,classes=row.className,oldSubmit=form.onsubmit;
 const dialog=hubChildDialog(form.querySelector('[name=full_name]')?.value||'Oyuncu bilgileri');
 dialog.querySelector('.hub-child-content').append(row);row.hidden=false;row.classList.add('editing');
 row.querySelectorAll('details').forEach(node=>node.open=true);playerAccessControls(form);staffApply();
 const snapshot=()=>JSON.stringify([...new FormData(form)]);
 const initialValues=Array.from(form.elements).filter(n=>n.name&&!['submit','button'].includes(n.type)).map(n=>[n,n.value,n.checked]);
 let baseline=snapshot(),busy=false,destination=null;
 const saved=event=>{busy=false;saveButton.disabled=false;if(event.detail){baseline=snapshot();initialValues.forEach(v=>{v[1]=v[0].value;v[2]=v[0].checked;});}};
 const submitting=()=>{busy=true;saveButton.disabled=true;};
 form.addEventListener('submit',submitting);
 form.addEventListener('mksk-player-editor-saved',saved);
 function permit(){return !busy&&(baseline===snapshot()||confirm('Kaydedilmemiş değişikliklerden vazgeçilsin mi?'));}
 function discard(){initialValues.forEach(([n,value,checked])=>{n.value=value;if(n.type==='checkbox'||n.type==='radio')n.checked=checked;});}
 const footer=document.createElement('footer');footer.className='hub-editor-footer';
 const players=navigation?.players||[],index=players.findIndex(p=>p.id===id);
 const nav=document.createElement('div');nav.className='hub-editor-nav';
 const saveButton=document.createElement('button');saveButton.type='button';saveButton.textContent='DEĞİŞİKLİKLERİ KAYDET';saveButton.onclick=()=>{if(!busy)form.requestSubmit();};
 for(const [direction,label] of [[-1,'← ÖNCEKİ'],[1,'SONRAKİ →']]){
  const button=document.createElement('button');button.type='button';button.textContent=label;
  const target=index>=0?players[index+direction]:null;button.disabled=!target;
  if(target)button.title=target.name;
  button.onclick=()=>{if(!target||!permit())return;if(baseline!==snapshot())discard();destination=target.id;dialog.close();};
  nav.append(button);
 }
 form.querySelector('button[type=submit]')?.classList.add('hub-editor-native-save');
 footer.append(saveButton,nav);dialog.append(footer);
 dialog.classList.add('hub-editor-with-nav');
 dialog.querySelector('header button').onclick=()=>{if(permit())dialog.close();};
 dialog.oncancel=event=>{if(!permit())event.preventDefault();};
 if(focusArea==='reports')form.querySelector('[name=player_note]')?.focus({preventScroll:false});
 return new Promise(resolve=>dialog.addEventListener('close',()=>{
  form.removeEventListener('submit',submitting);form.removeEventListener('mksk-player-editor-saved',saved);form.onsubmit=oldSubmit;row.className=classes;row.hidden=hidden;
  if(marker.isConnected){marker.replaceWith(row);}else row.remove();
  dialog.remove();if(!destination)document.dispatchEvent(new CustomEvent('mksk-player-directory-refresh',{detail:{id}}));resolve(destination?{navigate:destination}:true);
 },{once:true}));
}
async function hubDossierAction(kind,id,name){
 if(['match','discipline','training'].includes(kind))return openDossierAction(kind,id,name);
 const area={penalties:'penalties',leave:'leaves',messages:'messages'}[kind];
 if(!area||!staffCan(area))return;
 await openDossierAction(kind,id,name);
 const panel=kind==='penalties'?el('admin-penalties'):kind==='messages'?el('admin-inbox'):el('admin-view')?.querySelector('.leave-panel:not([hidden])');
 if(!panel)throw Error('İşlem alanı yüklenemedi.');
 const previousSelectedPlayer=panel.dataset.hubSelectedPlayer;panel.dataset.hubSelectedPlayer=id;
 const marker=document.createComment('player-panel-return');panel.before(marker);
 const wasHidden=panel.hidden,dialog=hubChildDialog(name+' · '+({penalties:'Disiplin',leave:'İzin',messages:'Mesajlar'}[kind]));
 dialog.querySelector('.hub-child-content').append(panel);panel.hidden=false;
 // Keep the selected recipient explicit. Changing person belongs in the management list.
 const selects=kind==='messages'?panel.querySelectorAll('.cm-compose select[name=player],.cm-mail-player'):panel.querySelectorAll('select[name=player_id],select[name=player],select.warning-player');
 const scoped=()=>panel.querySelectorAll('[data-hub-player]').forEach(row=>row.hidden=row.dataset.hubPlayer!==id);scoped();const watcher=new MutationObserver(scoped);watcher.observe(panel,{childList:true,subtree:true});
 const locked=[];selects.forEach(select=>{if([...select.options].some(o=>o.value===id)){const values=[...select.options].map(o=>[o,o.disabled,o.defaultSelected]);select.value=id;select.dispatchEvent(new Event('change',{bubbles:true}));values.forEach(([o])=>{o.disabled=o.value!==id;o.defaultSelected=o.value===id;});locked.push(()=>values.forEach(([o,disabled,selected])=>{o.disabled=disabled;o.defaultSelected=selected;}));}});
 const leaveName=kind==='leave'?panel.querySelector('[name=person_name]'):null;const readonly=leaveName?.readOnly;if(leaveName){leaveName.value=name;leaveName.readOnly=true;}
 const leaveSearch=kind==='leave'?panel.querySelector('.leave-search'):null;const oldSearch=leaveSearch?.value;if(leaveSearch){leaveSearch.value=name;leaveSearch.readOnly=true;leaveSearch.dispatchEvent(new Event('input',{bubbles:true}));}
 const keepPerson=()=>queueMicrotask(()=>{if(!dialog.open)return;if(leaveName)leaveName.value=name;(kind==='messages'?panel.querySelectorAll('.cm-compose select[name=player],.cm-mail-player'):selects).forEach(select=>select.value=id);});panel.addEventListener('reset',keepPerson);
 dialog.addEventListener('close',()=>{watcher.disconnect();if(previousSelectedPlayer===undefined)delete panel.dataset.hubSelectedPlayer;else panel.dataset.hubSelectedPlayer=previousSelectedPlayer;panel.removeEventListener('reset',keepPerson);if(leaveSearch){leaveSearch.value=oldSearch;leaveSearch.readOnly=false;leaveSearch.dispatchEvent(new Event('input',{bubbles:true}));}panel.querySelectorAll('[data-hub-player]').forEach(row=>row.hidden=false);locked.forEach(restore=>restore());if(leaveName)leaveName.readOnly=readonly;panel.hidden=wasHidden;if(marker.isConnected)marker.replaceWith(panel);else panel.remove();dialog.remove();},{once:true});
}
document.addEventListener('click',event=>{
 const button=event.target.closest('#easy-bottom button');
 if(button&&button.dataset.easyTab==='players'&&activeRole==='admin'&&staffCan('roster')){
  event.preventDefault();event.stopImmediatePropagation();void playerHubInstance?.openDirectory();
 }
},true);

const hubLegacyPlayerEditor=openPlayerEditor;
openPlayerEditor=function(id){if(playerHubInstance&&staffCan('roster'))return playerHubInstance.dossier(id);return hubLegacyPlayerEditor(id);};
const hubLegacyPlayerStatistics=showPlayerStatistics;
showPlayerStatistics=function(id){if(playerHubInstance&&staffCan('roster'))return playerHubInstance.dossier(id);return hubLegacyPlayerStatistics(id);};

// Display-only uppercase in the team list; stored profile values stay unchanged.
{const style=document.createElement('style');style.textContent='#roster-list .roster-table-view,#roster-list .name-info{text-transform:uppercase}';document.head.append(style);}

/* Explicit navigation opens the selected section in view, with its existing handlers intact. */
installCenteredStyle();
let centerIntentUntil=0,centerRouteTicket=0;
document.addEventListener('click',event=>{if(event.target.closest('#dashboard-nav button,#player-nav button,#simple-admin-menu button,#simple-player-menu button,#simple-catalog button,#easy-bottom button'))centerIntentUntil=Date.now()+2500;},true);
function centerMappedSection(ids,title,stillValid){
 const ticket=++centerRouteTicket,started=Date.now();
 function attempt(){
  if(ticket!==centerRouteTicket||!stillValid())return;
  if(document.querySelector('dialog[open]'))return;
  const nodes=(ids||[]).map(el).filter(node=>node&&!node.hidden&&node.getClientRects().length);
  if(nodes.length){sectionScrollCleanup();openCenteredSection({id:'navigation-center',title,nodes,isAllowed:()=>typeof activeRole==='undefined'||activeRole!=='admin'||staffPageAllowed(dashboardPage),root:el('admin-view')?.contains(nodes[0])?el('admin-view'):el('player-view')?.contains(nodes[0])?el('player-view'):document.body});return;}
  if(Date.now()-started<6000)setTimeout(attempt,100);
 }
 requestAnimationFrame(attempt);
}
const centerDashboardBase=setDashboardPage;
setDashboardPage=function(page){if(page==='roster'&&Date.now()<centerIntentUntil&&staffCan('roster')&&playerHubInstance){sectionScrollCleanup();void playerHubInstance.openDirectory();return;}const value=centerDashboardBase.apply(this,arguments);if(Date.now()<centerIntentUntil&&page!=='hub_home'&&dashboardPage===page){const ids=adminSectionStarts[page];if(ids)centerMappedSection(ids,document.querySelector('.admin-heading h2')?.textContent||'BÖLÜM',()=>dashboardPage===page);}return value;};
const centerPlayerBase=setPlayerPage;
setPlayerPage=function(page){const value=centerPlayerBase.apply(this,arguments);if(Date.now()<centerIntentUntil&&page!=='hub_profile'){const ids=playerSectionStarts[playerDashboardPage];if(ids)centerMappedSection(ids,'OYUNCU PANELİ',()=>playerDashboardPage===page);}return value;};
const centerActivateBase=simpleActivate;
simpleActivate=function(target){centerIntentUntil=Date.now()+2500;return centerActivateBase.apply(this,arguments);};
const oldSectionScroll=window.MKSK_SCROLL_SECTION;
window.MKSK_SCROLL_SECTION=function(target){
 if(!target?.isConnected)return;
 if(target.closest('dialog[open]')){target.scrollIntoView({block:'nearest'});return;}
 if(target===el('admin-view')||target===el('player-view')||target.matches('h1,h2,h3,h4,nav,.entry-toolbar,#entry-toolbar'))return oldSectionScroll(target);
 sectionScrollCleanup();return openCenteredSection({id:'navigation-center',title:target.querySelector('h2,h3,summary')?.textContent||'BÖLÜM',nodes:[target],isAllowed:()=>target.id==='lineup-panel'?staffCan('lineup'):target.id==='add-player-area'?staffCan('roster'):true,root:target.closest('#admin-view,#player-view')||document.body});
};
let adminLoadPending=null,adminLoadAgain=false;
const queuedAdminLoad=loadAdmin;
loadAdmin=function(){
 if(adminLoadPending){adminLoadAgain=true;return adminLoadPending;}
 document.querySelectorAll('.mksk-load-error').forEach(node=>node.remove());
 let notice=null;
 const timer=setTimeout(()=>{notice=document.createElement('div');notice.className='mksk-load-notice';notice.setAttribute('role','status');notice.textContent='Bilgiler güncelleniyor…';document.body.append(notice);},700);
 adminLoadPending=(async()=>{try{let before;do{adminLoadAgain=false;before=selectedSeason;await queuedAdminLoad();}while(adminLoadAgain||before!==selectedSeason);}catch(error){if(!notice){notice=document.createElement('div');notice.className='mksk-load-notice';document.body.append(notice);}notice.classList.add('mksk-load-error');notice.setAttribute('role','alert');notice.textContent='Bilgiler yüklenemedi. Sayfayı kapatmadan yeniden deneyebilirsin.';const retry=document.createElement('button');retry.type='button';retry.textContent='YENİDEN DENE';retry.onclick=()=>{notice.remove();void loadAdmin().catch(()=>{});};notice.append(retry);throw error;}finally{clearTimeout(timer);if(!notice?.classList.contains('mksk-load-error'))notice?.remove();adminLoadPending=null;}})();
 return adminLoadPending;
};
let fullRefreshPending=null;const singleRefreshBase=refresh;
refresh=function(){if(fullRefreshPending)return fullRefreshPending;fullRefreshPending=Promise.resolve().then(()=>singleRefreshBase()).finally(()=>fullRefreshPending=null);return fullRefreshPending;};

/* The player's own card reuses their authenticated profile and own-record endpoints. */
let selfPlayerCard=null;
const cardOwnLoad=loadPlayer;
loadPlayer=async function(id){
 selfPlayerCard?.clear();const root=el('player-view');root?.classList.add('player-card-enabled');let pending=el('own-card-loading');if(!pending){pending=document.createElement('p');pending.id='own-card-loading';pending.setAttribute('role','status');pending.textContent='Oyuncu kartın yükleniyor…';root?.prepend(pending);}try{await cardOwnLoad.apply(this,arguments);}catch(error){pending.remove();throw error;}pending.remove();
 if(!selfPlayerCard)selfPlayerCard=initSelfPlayerCard({db:supabase,season:()=>selectedSeason,record:()=>window.__mkskPlayerHomeRecord,page:()=>playerDashboardPage,monthly:(root,month)=>openClubMonthlyReport(true,null,root,month)});
 await selfPlayerCard.refresh();
};
const cardOwnPage=setPlayerPage;
setPlayerPage=function(page){const result=cardOwnPage.apply(this,arguments);selfPlayerCard?.visibility(playerDashboardPage);return result;};

{const s=document.createElement('style');s.textContent='#easy-bottom button{display:flex!important;flex-direction:column;align-items:center;justify-content:center;gap:5px;min-height:57px!important;min-width:0!important}#easy-bottom button svg{width:24px;height:24px;flex:0 0 auto}#easy-bottom button span{font-size:clamp(8px,2.2vw,11px)!important;line-height:1.2!important;max-width:100%;white-space:normal;overflow-wrap:anywhere}#easy-bottom button[aria-current=true]{background:#a3e5df!important;color:#143b5e!important;-webkit-text-fill-color:#143b5e!important}';document.head.append(s);}

installDialogScrollGuards();

/* Every match shortcut uses the same three-tab centre; player totals stay in that player's card. */
matchCards.configure({can:staffCan,openPlayer:id=>{if(staffCan('roster'))return playerHubInstance?.dossier(id);if(staffCanEnterPlayerData())return quickEntryApp?.open(id);}});
const simplifyActionsBase=easyActions;
easyActions=function(){return staffCan('matches')?matchCards.open():simplifyActionsBase();};

// Keep the public rules entry visible in every version of the player menu.
const rulesPlayerShellBase=simplePlayerShell;
simplePlayerShell=function(){rulesPlayerShellBase.apply(this,arguments);const host=el('simple-player-menu');if(!host||host.querySelector('[data-team-rules]'))return;const b=document.createElement('button');b.type='button';b.className='sectioned-menu-item';b.dataset.teamRules='true';b.innerHTML='<i data-lucide="book-open-check" aria-hidden="true"></i><span><strong>TAKIM MADDELERİ</strong><small>TAKIM KURALLARI VE CEZA MADDELERİ</small></span><b aria-hidden="true">›</b>';b.onclick=()=>openClubRules({db:supabase,personal:true});const brand=host.querySelector('.profile-center-brand,.sectioned-menu-brand');if(brand)brand.after(b);else host.prepend(b);window.lucide?.createIcons({attrs:{width:22,height:22}});};

// Calculated match grades are distinct from both the general-success percentage and internal ledger totals.
const gradeRosterBase=renderRosterList;
renderRosterList=function(forms){const result=gradeRosterBase.apply(this,arguments);document.querySelectorAll('.statistics-player-card').forEach(card=>{const id=card.querySelector('[data-id]')?.dataset.id;if(id&&!card.querySelector('.club-grade-pair'))card.querySelector('.statistics-quick-grid')?.insertAdjacentHTML('afterend',gradePairHtml(autoSuccessOverview?.players?.[id]));});return result;};
const gradePlayerLoad=loadPlayer;
loadPlayer=async function(id){const result=await gradePlayerLoad.apply(this,arguments);const box=el('player-stats');if(box){box.querySelector(':scope>.club-grade-pair')?.remove();box.insertAdjacentHTML('afterbegin',gradePairHtml(autoSuccessOverview?.players?.[id]));}return result;};

// Each recipient has a direct route to their delivered letters.
const lettersPlayerShellBase=simplePlayerShell;
simplePlayerShell=function(){lettersPlayerShellBase.apply(this,arguments);const host=el('simple-player-menu');if(!host||host.querySelector('[data-my-letters]'))return;const b=document.createElement('button');b.type='button';b.className='sectioned-menu-item';b.dataset.myLetters='true';b.innerHTML='<i data-lucide="file-check-2" aria-hidden="true"></i><span><strong>TEBLİĞLERİM</strong><small>BANA GÖNDERİLEN RESMÎ YAZILAR</small></span><b aria-hidden="true">›</b>';b.onclick=()=>openOfficialLetters({db:supabase,inbox:true});const rules=host.querySelector('[data-team-rules]');if(rules)rules.after(b);else host.append(b);window.lucide?.createIcons({attrs:{width:22,height:22}});};

const checkOfficialLetters=installOfficialLetterDelivery({db:()=>supabase,active:()=>!window.MKSK_PLAYER_PREVIEW&&['admin','player'].includes(activeRole)&&[el('admin-view'),el('player-view')].some(n=>n&&!n.classList.contains('hidden')),isAdmin:()=>activeRole==='admin'&&!el('admin-view')?.classList.contains('hidden')});
const letterDeliveryAdminBase=loadAdmin;loadAdmin=async function(){const result=await letterDeliveryAdminBase.apply(this,arguments);void checkOfficialLetters();return result;};
const letterDeliveryPlayerBase=loadPlayer;loadPlayer=async function(){const result=await letterDeliveryPlayerBase.apply(this,arguments);void checkOfficialLetters();return result;};
const letterDeliveryShowBase=show;show=function(){const result=letterDeliveryShowBase.apply(this,arguments);queueMicrotask(()=>void checkOfficialLetters());return result;};

async function showOwnPenaltyBanner(id){
 penaltyTopStyle();let host=el('own-penalty-top');if(!host){host=document.createElement('div');host.id='own-penalty-top';el('player-summary')?.before(host);}if(!host)return;
 host.textContent='';if(window.MKSK_PLAYER_PREVIEW||!id)return;
 const q=await supabase.from('player_penalties').select('id,reason,total_matches,served_matches,cancelled').eq('player_id',id).eq('season',selectedSeason).eq('cancelled',false);
 if(q.error){host.textContent='Ceza bilgisi yüklenemedi.';return;}
 try{const rows=await attachPenaltyService(q.data||[],id);if(host.isConnected)host.innerHTML=penaltyTopHtml(rows);}catch(e){if(host.isConnected)host.textContent='Ceza hesabı yüklenemedi.';}
}
const ownPenaltyBannerBase=loadPlayer;loadPlayer=async function(id){const result=await ownPenaltyBannerBase.apply(this,arguments);void showOwnPenaltyBanner(id);return result;};

Object.assign(staffLabels,{defense_send:'SAVUNMA İSTE / GÖNDER',defense_read:'GELEN SAVUNMALARI OKU'});
Object.assign(staffAreaDescriptions,{defense_send:'Ceza kaydından oyuncuya savunma talebi gönderir.',defense_read:'Oyuncuların gönderdiği savunmaları okur ve incelendi olarak işaretler.'});
staffAreaGroups.push(['SAVUNMA YÖNETİMİ',['defense_send','defense_read']]);
Object.assign(staffLabels,{join_window:'OYUNCU GİRİŞ MAÇI',report_selection:'ÇOKLU OYUNCU RAPOR SEÇİMİ',purge_records:'KALICI SİLME MERKEZİ'});
Object.assign(staffAreaDescriptions,{join_window:'Oyuncu için sezonun ilk sayılacak maçını elle belirler. Oyuncu dosyası yetkisi de gerekir.',report_selection:'Genel rapor ve oyuncu istatistiklerinde birden fazla oyuncu seçer.',purge_records:'Silinmiş kayıtları kalıcı siler. İşlem geri alınamaz; bağlı kayıtlar korunur.'});
Object.assign(staffLabels,{report_share:'RAPOR PAYLAŞIMI / WHATSAPP'});
Object.assign(staffAreaDescriptions,{report_share:'Erişebildiği raporları, oyuncu istatistiklerini ve maç geçmişini WhatsApp, görsel veya metin olarak paylaşır ve indirir.'});
staffAreaGroups.push(['YENİ İŞLEMLER',['join_window','report_selection','purge_records','report_share']]);

const defenseCenter=initDefenseCenter({
 db:supabase,can:staffCan,owner:()=>!!staffState?.owner,
 mode:()=>window.MKSK_PLAYER_PREVIEW?'none':activeRole==='admin'&&!el('admin-view')?.classList.contains('hidden')?'admin':activeRole==='player'&&!el('player-view')?.classList.contains('hidden')?'player':'none',
 openTasks:()=>void openStaffPanel()
});
const defenseShowBase=show;show=function(){const result=defenseShowBase.apply(this,arguments);queueMicrotask(()=>{void defenseCenter.refresh();defenseCenter.mount();});return result;};
const defenseAdminLoad=loadAdmin;loadAdmin=async function(){const result=await defenseAdminLoad.apply(this,arguments);void defenseCenter.refresh();defenseCenter.mount();return result;};
const defensePlayerLoad=loadPlayer;loadPlayer=async function(){const result=await defensePlayerLoad.apply(this,arguments);void defenseCenter.refresh();return result;};
const defenseStaffAction=staffAction;staffAction=async function(){const result=await defenseStaffAction.apply(this,arguments);void defenseCenter.refresh();return result;};
const defensePlayerShell=simplePlayerShell;simplePlayerShell=function(){defensePlayerShell.apply(this,arguments);const host=el('simple-player-menu');if(!host||host.querySelector('[data-defense-menu]')||window.MKSK_PLAYER_PREVIEW)return;const b=document.createElement('button');b.type='button';b.className='sectioned-menu-item';b.dataset.defenseMenu='true';b.innerHTML='<i data-lucide="file-text" aria-hidden="true"></i><span><strong>SAVUNMALARIM</strong><small>TALEPLERİ VE GÖNDERDİĞİN YANITLARI GÖR</small></span><b aria-hidden="true">›</b>';b.onclick=()=>void defenseCenter.open('player');const anchor=host.querySelector('[data-team-rules]');if(anchor)anchor.after(b);else host.append(b);window.lucide?.createIcons({attrs:{width:22,height:22}});};


/* Compact, touch-friendly administrator navigation */
{
 const style=document.createElement('style');
 style.textContent=`
 #simple-admin-menu.mksk-organized-menu {box-sizing:border-box;min-width:0;gap:10px}
 #simple-admin-menu.mksk-organized-menu .sectioned-menu-brand{background:#123353!important;color:#fff!important;border:0!important;border-radius:16px;padding:14px!important;margin:0 0 12px!important}
 #simple-admin-menu.mksk-organized-menu .sectioned-menu-brand :is(strong,small,em){color:#fff!important;-webkit-text-fill-color:#fff!important}
 #simple-admin-menu.mksk-organized-menu .sectioned-menu-brand img{width:48px;height:48px;object-fit:contain}
 #simple-admin-menu.mksk-organized-menu .sectioned-menu-group{margin:10px 0!important;border:1px solid #c0d2df!important;border-radius:14px!important;overflow:hidden;box-shadow:none!important}
 #simple-admin-menu.mksk-organized-menu .sectioned-menu-group>summary{padding:12px!important;background:#e0efef!important;color:#123b55!important;min-height:44px;box-sizing:border-box}
 #simple-admin-menu.mksk-organized-menu .sectioned-menu-group>summary span{font-size:14px!important;letter-spacing:.02em;white-space:normal}
 #simple-admin-menu.mksk-organized-menu .sectioned-menu-item{box-sizing:border-box;min-width:0;gap:10px;padding:10px 12px!important;min-height:54px;border-radius:0!important;margin:0!important}
 #simple-admin-menu.mksk-organized-menu .sectioned-menu-item>i,#simple-admin-menu.mksk-organized-menu .sectioned-menu-item>svg{color:#087e86!important;flex:0 0 22px}
 #simple-admin-menu.mksk-organized-menu .sectioned-menu-item>span{min-width:0;overflow-wrap:anywhere}
 #simple-admin-menu.mksk-organized-menu .sectioned-menu-item strong{font-size:14px!important;line-height:1.3!important;white-space:normal}
 #simple-admin-menu.mksk-organized-menu .sectioned-menu-item small{font-size:11px!important;line-height:1.4!important;margin-top:3px;white-space:normal}
 #simple-admin-menu.mksk-organized-menu .sectioned-menu-item>b{flex:0 0 auto;color:#087e86!important}
 @media(max-width:480px){#simple-admin-menu.mksk-organized-menu{padding:8px!important}#simple-admin-menu.mksk-organized-menu .sectioned-menu-item{padding:9px!important;gap:8px}#simple-admin-menu.mksk-organized-menu .sectioned-menu-item strong{font-size:13px!important}}
 `;
 document.head.appendChild(style);
}

/* Message centre layout */
{
 const s=document.createElement('style');
 s.textContent=`
 #admin-inbox .cm-message-body,#unified-player-message-center{min-width:0;box-sizing:border-box}
 #admin-inbox .message-center-tabs,#unified-player-message-center .message-center-tabs{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px;margin:12px 0 16px}
 #unified-player-message-center .message-center-tabs{grid-template-columns:repeat(3,minmax(0,1fr))}
 #admin-inbox .message-center-tabs button,#unified-player-message-center .message-center-tabs button{min-width:0!important;padding:9px 5px!important;font-size:12px!important;line-height:1.35!important;border-radius:10px;overflow-wrap:normal}
 #admin-inbox .cm-admin-list-pane{display:grid;gap:10px;min-width:0}
 #admin-inbox .cm-advanced-filters{border:1px solid #a9bdcf;border-radius:12px;padding:10px 12px;margin:0;background:#eef4fa;color:#173a57}
 #admin-inbox .cm-advanced-filters>summary{font-size:13px;font-weight:700;cursor:pointer;min-height:26px}
 #admin-inbox .cm-advanced-filters .awards-filters{margin:8px 0 0;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(160px,100%),1fr));gap:8px}
 #admin-inbox .cm-primary-search,#admin-inbox .cm-advanced-filters label{min-width:0;margin:0}
 #admin-inbox .cm-primary-search input,#admin-inbox .cm-advanced-filters select{width:100%;min-width:0;box-sizing:border-box}
 #admin-inbox .cm-mail-card{margin:0;padding:14px!important;border-radius:13px;border-left:4px solid #288791;min-width:0;overflow-wrap:anywhere}
 #admin-inbox .cm-mail-list{display:grid;gap:10px;min-width:0}
 #admin-inbox .cm-mail-card h4{margin:0 0 4px;font-size:16px!important}
 #admin-inbox .cm-mail-card small{font-size:11px!important}
 #admin-inbox .cm-message-text{font-size:15px!important;line-height:1.55!important;margin:10px 0;white-space:pre-wrap;overflow-wrap:anywhere}
 #admin-inbox .cm-compose,#unified-player-message-center .cm-compose{padding:14px!important;margin:8px 0!important;border-radius:14px}
 #admin-inbox .unified-mail-pane[hidden],#admin-inbox .cm-advanced-filters label[hidden]{display:none!important}
 html[data-theme=dark] #admin-inbox .cm-advanced-filters{background:#24314c;color:#f2f5ff;border-color:#8490b3}
 @media(max-width:520px){
 #admin-inbox .message-center-tabs{grid-template-columns:repeat(2,minmax(0,1fr))}
 #admin-inbox .cm-mail-card .awards-actions{display:flex;flex-wrap:wrap;gap:6px}
 #admin-inbox .cm-mail-card .awards-actions button{width:auto!important;flex:1 1 auto}
 }
 `;document.head.appendChild(s);
}

/* Colour-coded main administrator menu headings */
{
 const palette={
  'HIZLI İŞLEMLER':['#08747b','#0a5868'],
  'RAPORLAR VE ANALİZLER':['#684392','#50327b'],
  'GÖRSELLER VE PAYLAŞIM':['#245e9b','#1c477d'],
  'YÖNETİM VE İLETİŞİM':['#286b59','#20513f'],
  'DİSİPLİN VE KURALLAR':['#a34c29','#813b26'],
  'DİĞER BÖLÜMLER':['#52647a','#37485e']
 };
 const style=document.createElement('style');
 style.textContent=`
 #simple-admin-menu .sectioned-menu-group[data-menu-color]>summary{
  background:linear-gradient(110deg,var(--menu-start),var(--menu-end))!important;
  color:#fff!important;-webkit-text-fill-color:#fff!important;
  border:0!important;border-radius:11px!important;min-height:46px;
  box-shadow:inset 4px 0 0 #ffffff55;
 }
 #simple-admin-menu .sectioned-menu-group[data-menu-color]>summary :is(span,b,svg,i){
  color:#fff!important;-webkit-text-fill-color:#fff!important;
 }
 #simple-admin-menu .sectioned-menu-group[data-menu-color]>summary span{
  font-weight:750!important;letter-spacing:.025em;
 }
 #simple-admin-menu .sectioned-menu-group[data-menu-color]>summary :is(svg,i){
  flex-shrink:0;filter:drop-shadow(0 1px 2px #0003);
 }
 #simple-admin-menu .sectioned-menu-group[data-menu-color]>summary:focus-visible{
  outline:3px solid #39b9bb;outline-offset:2px;
 }
 `;
 document.head.appendChild(style);
 const previousAdminShell=simpleAdminShell;
 simpleAdminShell=function(){
  const result=previousAdminShell.apply(this,arguments);
  const host=el('simple-admin-menu');
  host?.querySelectorAll('.sectioned-menu-group').forEach(group=>{
   const summary=group.querySelector(':scope > summary');
   const title=summary?.querySelector('span')?.textContent.trim();
   const colors=palette[title];
   if(!colors)return;
   group.dataset.menuColor=title;
   group.style.setProperty('--menu-start',colors[0]);
   group.style.setProperty('--menu-end',colors[1]);
  });
  return result;
 };
}

{const s=document.createElement('style');s.textContent='.manager-role-slot form[hidden]{display:none!important}.manager-role-slot form{margin-top:12px}.manager-role-slot form label:has(input[type=checkbox]){display:flex;align-items:center;gap:8px}';document.head.appendChild(s);}

{
 const checkCelebrations=installCelebrationDisplay({db:()=>supabase,active:()=>!window.MKSK_PLAYER_PREVIEW&&['admin','player'].includes(activeRole)&&
  [el('admin-view'),el('player-view')].some(n=>n&&!n.classList.contains('hidden'))});
 const previousShow=show;
 show=function(){const result=previousShow.apply(this,arguments);setTimeout(()=>void checkCelebrations(true),0);return result;};
 const previousPlayerMenu=simplePlayerShell;
 simplePlayerShell=function(){
  const result=previousPlayerMenu.apply(this,arguments),host=el('simple-player-menu');
  if(host&&!window.MKSK_PLAYER_PREVIEW&&!host.querySelector('[data-celebration-history]')){
   const b=document.createElement('button');b.type='button';b.className='sectioned-menu-item';b.dataset.celebrationHistory='true';
   b.innerHTML='<i data-lucide="gift" aria-hidden="true"></i><span><strong>KUTLAMALARIM</strong><small>DOĞUM GÜNÜ VE ÖZEL KUTLAMALAR</small></span><b aria-hidden="true">›</b>';
   b.onclick=()=>openCelebrationHistory({db:supabase});host.append(b);window.lucide?.createIcons({attrs:{width:22,height:22}});
  }
  return result;
 };
 setTimeout(()=>void checkCelebrations(true),1000);
}


/* Compact birthday and season leader lists */
(function(){
 var s=document.createElement('style');s.id='mksk-compact-season-20261226';
 s.textContent=`
 #birthday-notice{padding:9px 12px!important;margin:10px 0!important}
 #birthday-notice h3{font-size:14px!important;margin:0 0 3px!important}
 #birthday-notice .birthday-period{font-size:10px!important;margin:3px 0!important}
 #birthday-notice ul{list-style:none;padding:0!important;margin:5px 0!important;display:grid;gap:3px}
 #birthday-notice li{display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;padding:4px 7px!important;margin:0!important;font-size:12px!important;border-radius:6px;background:#ffffff90}
 #birthday-notice li span{font-size:10px!important}
 #birthday-notice button{font-size:11px!important;padding:6px 9px!important;min-height:0!important}
 .so-leaders{padding:9px 11px!important;margin:8px 0!important}
 .so-leaders h3{font-size:15px!important;margin:0 0 3px!important}
 .so-leaders .so-leader-list{gap:4px!important}
 .so-leaders .so-leader-list button{padding:5px 8px!important;min-height:0!important}
 .so-leaders .so-leader-list strong{font-size:12px!important}
 .so-leaders .so-leader-list small{font-size:10px!important}
 .season-center-live-leaders{padding:8px!important}
 .season-center-live-leaders .season-center-leader{padding:4px 2px!important;min-height:0!important}
 .season-center-live-leaders .season-center-leader small{font-size:9px!important}
 @media(max-width:480px){.so-leaders .so-leader-list{grid-template-columns:1fr!important}}
 `;document.head.appendChild(s);
})();

(function(){var s=document.createElement('style');s.textContent='#admin-quick-overview[hidden],.so-leaders[hidden],#birthday-notice[hidden]{display:none!important}';document.head.appendChild(s);})();

window.MKSK_CAN_PLANNING=mode=>{const row=planningModes.find(x=>x[0]===mode);return !!row&&(staffCan(row[2])||(mode==='changes'&&staffCan('lineup'))||(mode==='check'&&staffCan('matches'))||(mode==='fair'&&(staffCan('lineup')||staffCan('analytics'))));};
window.MKSK_OPEN_CLUB_PLANNING=(mode,context=null)=>openClubPlanning({db:supabase,season:selectedSeason,can:staffCan,mode,context});

installExportTools();

function smartAlertContext(){
 return {db:supabase,season:()=>selectedSeason,can:staffCan,owner:()=>!!staffState?.owner,
 active:()=>staffCan('smart_alerts')&&!window.MKSK_PLAYER_PREVIEW&&el('admin-view')?.classList.contains('hidden')===false,
 openRoute:async(route,row)=>{
  if(route==='matches'&&staffCan('matches')){await matchCards.openRecord(row);return;}
  if(route==='history'&&staffCan('matches')){await matchCards.openRecord(row);return;}
  if(route==='history'&&staffCan('statistics')){await openPlayerMatchHistory(supabase,selectedSeason);return;}
  if(route==='penalties'&&staffCan('penalties')){simpleActivate(simplePick('penalties'));return;}
  if(route==='task'){await openOverdueTask(supabase,row.id,()=>void openStaffPanel());return;}
  throw Error('Bu bölüme erişim yetkin yok.');
 }};
}

window.addEventListener('mksk-match-changed',()=>{invalidateSmartAlerts();warmSmartAlerts(smartAlertContext());});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)warmSmartAlerts(smartAlertContext());});
window.addEventListener('mksk-smart-alert-count',e=>{
 document.querySelectorAll('#simple-admin-menu .sectioned-menu-item').forEach(b=>{
  if(b.querySelector('strong')?.textContent==='AKILLI UYARILAR'){
   const small=b.querySelector('small');const label='EKSİK VE ÇAKIŞAN KAYITLARI KONTROL ET'+(e.detail?' · '+e.detail+' UYARI':'');
   if(small&&small.textContent!==label)small.textContent=label;
  }
 });
});

/* Route legacy task buttons to the current personal task list as well. */
document.addEventListener('click',event=>{
 const button=event.target instanceof Element?event.target.closest('button,a,[role="button"]'):null;
 if(!button||!staffState||window.MKSK_PLAYER_PREVIEW)return;
 const label=button.textContent.trim().replace(/\s+/g,' ').toLocaleUpperCase('tr-TR');
 if(label!=='GÖREVLERİMİ AÇ')return;
 event.preventDefault();event.stopImmediatePropagation();
 try{openControlList(supabase,'mine');}catch(e){alert(e.message||'Görevler açılamadı.');}
},true);

window.addEventListener('mksk-open-legacy-task',async event=>{
 if(!staffState||window.MKSK_PLAYER_PREVIEW)return;
 await openStaffPanel();
 const card=Array.from(document.querySelectorAll('#staff-panel [data-task-id]')).find(n=>n.dataset.taskId===event.detail);
 if(card){card.scrollIntoView({block:'center'});card.setAttribute('tabindex','-1');card.focus({preventScroll:true});}
});

async function canDismissManager(id){
 if(!staffCan('manager_dismiss')||!staffCan('roster')||accountRoles[id]!=='admin'||!staffState?.user_id)return false;
 try{const r=await supabase.from('profiles').select('player_id').eq('id',staffState.user_id).maybeSingle();return !r.error&&!!r.data&&r.data.player_id!==id;}catch{return false;}
}

/* Monthly reports stay on the administrator home screen until acknowledged. */
var reportHomeShowBase=show;
show=function(id){var result=reportHomeShowBase(id);if(id==='admin-view')mountPuantajSummary();return result;};
var reportHomeApplyBase=staffApply;
staffApply=function(){var result=reportHomeApplyBase();mountPuantajSummary();return result;};

var playerCaseShowBase=show;
show=function(id){var result=playerCaseShowBase(id);if((id==='admin-view'||id==='player-view')&&supabase)installPlayerNameCase(supabase);return result;};



function mkskAssistantPrepareAction(text){
 const n=s=>String(s||'').toLocaleLowerCase('tr-TR').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i').replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
 const parts=text.split('|').map(x=>x.trim()),head=parts[0].match(/^(.+?)\s*:\s*(.+)$/s);if(!head)return null;
 const kind=n(head[1]),name=head[2].trim(),message=['mesaj gonder','mesaj yaz'].includes(kind),penalty=['ceza isle','ceza ver'].includes(kind);
 const leave=['izin ver','izin isle','sakat isaretle','kaydi donuk isaretle'].includes(kind);
 if(!message&&!penalty&&!leave)return null;
 if(!mkskAssistantAdmin()||!staffCan(message?'messages':leave?'leaves':'penalties'))return {summary:'Bu işlem için yönetici yetkin yok.'};
 if(message&&(parts.length!==2||!parts[1]||parts[1].length>2000))return {summary:'Mesaj gönder: Ad Soyad | Mesaj metni şeklinde yaz.'};
 const isoDate=s=>/^\d{4}-\d{2}-\d{2}$/.test(s||'')&&Number.isFinite(Date.parse(s+'T12:00:00Z'))&&new Date(s+'T12:00:00Z').toISOString().slice(0,10)===s;
 if(leave&&(parts.length<3||parts.length>4||!isoDate(parts[1])||!isoDate(parts[2])||parts[2]<parts[1]||(parts[3]||'').length>500))return {summary:'İzin ver: Ad Soyad | 2026-12-30 | 2027-01-02 | Açıklama şeklinde yaz.'};
 const count=Number(parts[1]);
 if(penalty&&(parts.length!==3||!Number.isInteger(count)||count<1||count>100||!parts[2]||parts[2].length>2000))return {summary:'Ceza işle: Ad Soyad | Maç sayısı | Ceza nedeni şeklinde yaz.'};
 return {summary:leave?name+' · '+head[1]+' · '+parts[1]+' – '+parts[2]+(parts[3]?' · '+parts[3]:''):message?'Mesaj alıcısı: '+name+' · Mesaj: '+parts[1]:'Ceza: '+name+' · '+count+' maç · Neden: '+parts[2],
  run:async()=>{
   if(!mkskAssistantAdmin()||!staffCan(message?'messages':leave?'leaves':'penalties'))throw Error('İşlem yetkin kapatılmış.');
   let form;
   if(leave){
    const r=await supabase.from('players').select('full_name').is('archived_at',null).is('team_left_on',null).eq('full_name',name.toLocaleUpperCase('tr-TR'));
    if(r.error)throw r.error;if(r.data.length!==1)throw Error('Aktif oyuncu tek kayda eşleşmedi. Tam adı kontrol et.');
    const nav=document.querySelector('#dashboard-nav [data-leave-nav]');if(!nav)throw Error('İzin ekranı açılamadı.');
    nav.click();form=[...document.querySelectorAll('.leave-panel:not([hidden]) form')].find(f=>f.elements.person_name);
    if(!form)throw Error('İzin formu açılamadı.');
    form.elements.person_kind.value='player';form.elements.person_name.value=r.data[0].full_name;
    form.elements.attendance_status.value=kind==='sakat isaretle'?'injured':kind==='kaydi donuk isaretle'?'frozen':'leave';
    form.elements.starts_on.value=parts[1];form.elements.ends_on.value=parts[2];form.elements.public_reason.value=parts[3]||'';
   }
   else if(message){setDashboardPage('messages');await cmMessages(true);form=document.querySelector('#admin-inbox .cm-compose');}
   else{setDashboardPage('penalties');await penaltiesPanel(true);form=document.querySelector('#admin-penalties .new-penalty');}
   if(!form)throw Error('İşlem ekranı açılamadı.');
   if(!leave){
   const select=form.elements[message?'player':'player_id'],matches=[...select.options].filter(o=>o.value&&n(o.textContent)===n(name));
   if(matches.length!==1)throw Error('Oyuncu tam adıyla tek bir kayda eşleşmedi. Adı kontrol et.');
   select.value=matches[0].value;
   if(message){form.elements.body.value=parts[1];form.elements.reply.value='';}
   else{form.elements.reason.value=parts[2];form.elements.total_matches.value=String(count);}
   }
   if(!form.reportValidity())throw Error('Eksik işlem bilgisi var.');
   form.closest('details')?.setAttribute('open','');form.requestSubmit();form.scrollIntoView({block:'center'});
  }};
}

function mkskAssistantAdmin(){return activeRole==='admin'&&!window.MKSK_PLAYER_PREVIEW&&!el('admin-view')?.classList.contains('hidden');}

const assistantNorm=s=>String(s||'').toLocaleLowerCase('tr-TR').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i').replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
async function assistantWait(get){
 for(let i=0;i<100;i++){const value=get();if(value)return value;await new Promise(r=>setTimeout(r,100));}
 throw Error('İlgili ekran hazırlanamadı. Yetkini ve bağlantını kontrol et.');
}
function assistantSelect(select,name){
 const options=[...select.options].filter(o=>o.value&&assistantNorm(o.textContent)===assistantNorm(name));
 if(options.length!==1)throw Error('Kişi tek bir kayda eşleşmedi. Tam adını yaz.');
 select.value=options[0].value;return options[0];
}
async function assistantPlayers(){
 let rows=[];for(let i=0;;i+=500){const r=await supabase.from('players').select('id,full_name').is('archived_at',null).is('team_left_on',null).order('id').range(i,i+499);if(r.error)throw r.error;rows.push(...r.data);if(r.data.length<500)return rows;}
}
async function assistantVisual({kind,player,metric}){
 if(!mkskAssistantAdmin()||!staffCan('visual_center'))throw Error('Görsel yetkin yok.');
 const r=await supabase.from('club_season_summary').select('season').order('season',{ascending:false});if(r.error)throw r.error;
 const parts=Object.fromEntries(new Intl.DateTimeFormat('en',{timeZone:'Europe/Istanbul',year:'numeric',month:'numeric'}).formatToParts(new Date()).map(x=>[x.type,x.value]));
 const start=Number(parts.year)-(Number(parts.month)<7?1:0),season=(r.data||[]).find(x=>Number(x.season.split('-')[0])<=start)?.season;
 if(!season)throw Error('Güncel sezon bulunamadı.');
 await openVisualCenter({db:supabase,season:()=>season,can:staffCan,initialKind:kind,initialPlayer:player,initialMetric:metric});
}
async function assistantExecute(cmd){
 if(!mkskAssistantAdmin())throw Error('Yönetici yetkin yok.');
 const {name,parts,task,letter,grant,revoke,lineup,tactic}=cmd;
 if(task){
  openControlList(supabase,'assign');
  const f=await assistantWait(()=>document.querySelector('#cc-dialog[open] [data-panel=assign] form[data-form]'));
  assistantSelect(f.elements.assignee,name);f.elements.title.value=parts[1];f.elements.description.value=parts[2]||'';if(parts[3])f.elements.due_on.value=parts[3];
  if(!f.reportValidity())throw Error('Görev bilgilerini kontrol et.');f.requestSubmit();return;
 }
 if(letter){
  if(!staffCan('messages'))throw Error('Tebliğ yetkin yok.');
  await openOfficialLetters({db:supabase});
  const f=await assistantWait(()=>document.querySelector('#official-letters-dialog[open] .ol-form'));
  assistantSelect(f.elements.recipient,name);f.elements.recipient.dispatchEvent(new Event('change',{bubbles:true}));
  f.elements.kind.value='Diğer';f.elements.title.value=parts[1];f.elements.body.value=parts[2];
  if(!f.reportValidity())throw Error('Tebliğ bilgilerini kontrol et.');f.querySelector('[data-send]').click();return;
 }
 if(grant||revoke){
  if(!staffState?.owner)throw Error('Yetki değiştirmek için ana yönetici olmalısın.');
  await openStaffPanel();const select=await assistantWait(()=>document.querySelector('.staff-person'));
  assistantSelect(select,name);select.dispatchEvent(new Event('change',{bubbles:true}));
  const f=await assistantWait(()=>document.querySelector('.staff-permission-form form'));
  const key=Object.keys(staffLabels).find(k=>assistantNorm(k)===assistantNorm(parts[1])||assistantNorm(staffLabels[k])===assistantNorm(parts[1]));
  if(!key||key==='manager_dismiss')throw Error('İşlem alanı bulunamadı. Yetki ekranındaki tam başlığı kullan.');
  const box=[...f.querySelectorAll('[data-area]')].find(b=>b.dataset.area===key);if(!box)throw Error('Bu alan düzenlenemiyor.');
  if(grant&&!f.elements.enabled.checked){f.querySelectorAll('[data-area]').forEach(b=>b.checked=false);f.elements.enabled.checked=true;}
  box.checked=grant;f.requestSubmit();return;
 }
 if(lineup){
  if(!staffCan('lineup')||!window.MKSK_ASSISTANT_LINEUP)throw Error('Kadro yetkin yok.');
  simpleActivate(simplePick('lineup'));await window.MKSK_ASSISTANT_LINEUP(Number(name),parts[1].split(',').map(x=>x.trim()));return;
 }
 if(tactic){
  if(!staffCan('tactics')||!window.MKSK_OPEN_TACTICS)throw Error('Taktik yetkin yok.');
  await window.MKSK_OPEN_TACTICS();
  const dlg=await assistantWait(()=>document.querySelector('dialog[open] [data-command]')?.closest('dialog'));
  const input=dlg.querySelector('[data-command]');input.value=parts[1];input.dispatchEvent(new Event('input',{bubbles:true}));dlg.querySelector('[data-build]').click();
  if(!dlg.querySelector('[data-command-result]')?.textContent.includes('Uygulanacak plan:'))throw Error('Bazı taktik talimatları anlaşılamadı. Açılan tahtada kontrol et.');
  dlg.querySelector('[data-field=name]').value=name;
  dlg.querySelector('[data-action=save]').click();return;
 }
}
let assistantExtensions=null;
function getAssistantExtensions(){
 if(assistantExtensions)return assistantExtensions;
 assistantExtensions=createAssistantExtensions({
  admin:mkskAssistantAdmin,personal:()=>activeRole==='player'&&!window.MKSK_PLAYER_PREVIEW,
  can:k=>mkskAssistantAdmin()&&(k==='owner'?!!staffState?.owner:k==='tasks'?true:staffCan(k)),
  players:assistantPlayers,visual:assistantVisual,execute:assistantExecute,
  share:async(name,format)=>{
   if(!mkskAssistantAdmin()||!staffCan('report_share')||!staffCan('analytics'))throw Error('Rapor paylaşma yetkin yok.');
   const routes=await getAssistantExtensions().discover(name+' raporu aç');
   if(routes.length)await routes[0].open();
   else if(['genel rapor','takim ozeti','sezon geneli'].includes(assistantNorm(name)))await openClubMonthlyReport(false);
   else throw Error('Rapor bulunamadı. Önce rapor adını kontrol et.');
   const toolbar=await assistantWait(()=>document.querySelector('.monthly-report[open] .ra-share-tools'));
   const key=format==='gorsel'?'image':format==='pdf'?'print':'whatsapp';
   const b=toolbar.querySelector('[data-export='+key+']');if(!b||b.disabled)throw Error('Bu paylaşım biçimi için yetkin yok.');
   toolbar.open=true;b.click();
  },
  report:(id,route)=>openClubMonthlyReport(!mkskAssistantAdmin(),id,null,null,route)
 });return assistantExtensions;
}

function mkskAssistantTargets(){
 const admin=mkskAssistantAdmin(),rows=simpleNative(admin);
 const targets=rows.filter(b=>!b.hidden&&!b.disabled&&!b.classList.contains('own-admin-return')&&!b.classList.contains('own-profile-launch')&&(!admin||!b.dataset.page||staffPageAllowed(b.dataset.page))).map(b=>({label:b.textContent.trim(),key:b.dataset.page||b.dataset.clubTool||'',open:()=>b.click()}));
 if(admin&&staffCan('visual_center')){
  const showVisual=async kind=>{try{const y=Number(new Intl.DateTimeFormat('en',{timeZone:'Europe/Istanbul',year:'numeric'}).format(new Date())),month=Number(new Intl.DateTimeFormat('en',{timeZone:'Europe/Istanbul',month:'numeric'}).format(new Date())),start=y-(month<7?1:0);const r=await supabase.from('club_season_summary').select('season').order('season',{ascending:false});if(r.error)throw r.error;const current=(r.data||[]).find(x=>Number(x.season.split('-')[0])<=start)?.season;if(!current)throw Error('Güncel sezon bulunamadı.');await openVisualCenter({db:supabase,season:()=>current,can:staffCan,initialKind:kind});}catch(e){alert(e.message||'Görsel Merkezi açılamadı.');}};
  targets.push({key:'visual_center',label:'Görsel Merkezi · Görseller',open:()=>showVisual(null)});
  if(staffCan('visual_roster'))targets.push({key:'visual_roster',label:'Takım Listesi Görseli · Güncel sezon',open:()=>showVisual('roster')});
 }
 if(admin&&staffCan('analytics'))targets.push({key:'general_report',label:'Genel Rapor · Takım ve oyuncu analizleri',open:()=>openClubMonthlyReport(false)});
 if(!admin&&!window.MKSK_PLAYER_PREVIEW)targets.push({key:'personal_report',label:'Oyuncu Raporum · Kişisel analizler',open:()=>openClubMonthlyReport(true)});
 if(admin){targets.push({label:'Veri girişi · Maç, gol, asist ve puan',key:'data_entry',open:()=>simpleActivate(simplePick('data_entry'))});}
 else{for(const [key,label] of [['hub_profile','Profilim'],['stats','İstatistiklerim'],['hub_team','Takımım'],['manager_messages','Mesajlarım'],['staff_tasks','Görevlerim']]){if(key==='staff_tasks'&&!profileStaffData?.enabled&&!(profileStaffData?.tasks||[]).length)continue;targets.push({key,label,open:()=>setPlayerPage(key)});}}
 if(admin){for(const t of assistantMenu().targets())if(!targets.some(x=>assistantNorm(x.label)===assistantNorm(t.label)))targets.push(t);}
 return targets;
}
async function mkskAssistantReply(q){
 if(!supabase||!activeRole)return null;
 if(!/(kac|toplam|istatistik|gol|asist|mac sayisi|puan)/.test(q)||/\b(ekle|sil|duzenle|ac|goster|gecen)\b|son [0-9]/.test(q))return null;
 const admin=mkskAssistantAdmin(),season=selectedSeason;
 if(!admin&&/(benim|kac golum|kac macim|asistim|istatistiklerim|ben )/.test(q)&&!window.MKSK_PLAYER_PREVIEW){
  const id=window.__mkskPlayerHomeRecord?.id||selfGrowthPlayer;if(!id)return null;
  const r=await supabase.from('players').select('full_name,player_season_stats(season,matches,goals,assists,goals_conceded)').eq('id',id).single();if(r.error)throw r.error;
  const st=(r.data.player_season_stats||[]).find(x=>x.season===season);return st?season+' · '+r.data.full_name+' · '+st.matches+' maç, '+st.goals+' gol, '+st.assists+' asist, '+(st.goals_conceded||0)+' yenilen gol.':'Bu sezonda istatistik kaydın yok.';
 }
 if(admin&&staffCan('analytics')&&/(gol lider|en cok gol|gol kralligi|asist lider|en cok asist)/.test(q)){
  let all=[];for(let i=0;;i+=500){const r=await supabase.from('players').select('full_name,player_season_stats(season,goals,assists)').is('archived_at',null).is('team_left_on',null).order('id').range(i,i+499);if(r.error)throw r.error;all.push(...r.data);if(r.data.length<500)break;}
  const field=/asist/.test(q)?'assists':'goals',vals=all.map(p=>({name:p.full_name,n:Number((p.player_season_stats||[]).find(x=>x.season===season)?.[field]||0)})),max=Math.max(0,...vals.map(x=>x.n));
  return max?season+' · '+vals.filter(x=>x.n===max).map(x=>x.name).join(', ')+' · '+max+' '+(field==='goals'?'gol':'asist'):'Bu sezonda ilgili kayıt bulunamadı.';
 }
 return null;
}
var assistantAdminLoad=loadAdmin;loadAdmin=async function(){var r=await assistantAdminLoad();installClubAssistant({targets:mkskAssistantTargets,reply:mkskAssistantReply,prepareAction:t=>mkskAssistantPrepareAction(t)||assistantMenu().action(t)||assistantSystem().action(t)||getAssistantExtensions().action(t),discover:t=>getAssistantExtensions().discover(t),openMatchText:mkskAssistantAdmin()&&staffCan('matches')?text=>matchCards.openText(text):null});return r;};
var assistantPlayerLoad=loadPlayer;loadPlayer=async function(id){var r=await assistantPlayerLoad(id);installClubAssistant({targets:mkskAssistantTargets,reply:mkskAssistantReply,prepareAction:t=>mkskAssistantPrepareAction(t)||assistantMenu().action(t)||assistantSystem().action(t)||getAssistantExtensions().action(t),discover:t=>getAssistantExtensions().discover(t),openMatchText:mkskAssistantAdmin()&&staffCan('matches')?text=>matchCards.openText(text):null});return r;};


// Assistant commands use the same permission checks and save paths as the corresponding screens.
function assistantSystem(){
 return createSystemAssistant({
  admin:mkskAssistantAdmin,
  can:k=>mkskAssistantAdmin()&&(k==='owner'?!!staffState?.owner:k==='inbox'?true:staffCan(k)),
  open:assistantSystemOpen,run:assistantSystemRun
 });
}
async function assistantPerson(name){
 const rows=await assistantPlayers(),hits=rows.filter(p=>assistantNorm(p.full_name)===assistantNorm(name));
 if(hits.length!==1)throw Error('Ad, tek bir aktif oyuncuya eşleşmedi. Tam adı kontrol et.');
 return hits[0];
}
async function assistantSystemOpen(screen){
 if(!mkskAssistantAdmin())throw Error('Yönetici yetkin yok.');
 const need={transfer:'roster',roster:'roster',statistics:'statistics',live:'live_match',lineup:'lineup',penalties:'penalties',puantaj:'puantaj',archive:'archives',season_report:'archives',records:'history',data:'owner',visual:'visual_center'};
 if(need[screen]&&(need[screen]==='owner'?!staffState?.owner:screen==='season_report'?( !staffCan('archives')&&!staffCan('analytics')&&!staffCan('settings')):!staffCan(need[screen])))throw Error('Bu bölüme yetkin yok.');
 switch(screen){
  case 'transfer':return openTransferEntry();
  case 'roster':return playerHubInstance?.openDirectory('active',null,true);
  case 'statistics':return quickEntryApp?.open();
  case 'live':return openLiveMatch({db:supabase,season:selectedSeason});
  case 'lineup':return simpleActivate(simplePick('lineup'));
  case 'penalties':return simpleActivate(simplePick('penalties'));
  case 'puantaj':return openClubPuantaj();
  case 'archive':setDashboardPage('season_archive');return openSeasonArchive(true);
  case 'season_report':return openSeasonFinalReport(supabase,selectedSeason);
  case 'records':return window.MKSK_OPEN_CLUB_PLANNING('history');
  case 'visual':return openVisualCenter({db:supabase,season:()=>selectedSeason,can:staffCan});
  case 'data':return openDataControl({db:supabase,season:()=>selectedSeason,can:staffCan,owner:()=>!!staffState?.owner,openCorrection:(domain,row)=>{
   if(!staffState?.owner)return;
   const id=row?.player_id||row?.id;
   if(domain==='oyuncular'||domain==='giris'||domain==='katilim')return playerHubInstance?.dossier(id);
   if(domain==='istatistik')return quickEntryApp?.open(id);
   if(domain==='maclar'||domain==='mac_oyunculari')return matchCards.open('saved');
   if(domain==='takim')return quickEntryApp?.open(null,'team');
   if(domain==='kadrolar')return simpleActivate(simplePick('lineup'));
   if(domain==='cezalar'||domain==='uyarilar')return simpleActivate(simplePick('penalties'));
   if(domain==='izinler')return simpleActivate(simplePick('leaves'));
   if(domain==='savunmalar')return defenseCenter.open('admin');
   if(domain==='gorevler')return openControlList(supabase,'assign');
   if(domain==='yetkiler')return openManagerAccess();
   if(domain==='arsiv')return openMonthlyArchive(supabase,{openAuthorization:()=>openManagerAccess()});
   if(domain==='rekorlar'||domain==='raporlar')return openClubMonthlyReport();
   throw Error('İlgili düzeltme ekranını Veri Kontrol Merkezi üzerinden aç.');
  }});
  case 'notifications':
  case 'mark_read':{
   const bell=[...document.querySelectorAll('.mksk-notification-bell')].find(b=>!b.hidden&&b.getClientRects().length);
   if(!bell)throw Error('Bildirim kutusu bulunamadı.');bell.click();
   if(screen==='mark_read'){
    const d=await assistantWait(()=>document.querySelector('.mksk-notifications[open]'));
    const b=[...d.querySelectorAll('button')].find(x=>assistantNorm(x.textContent)==='tumunu okundu isaretle');
    if(!b||b.disabled)throw Error('Okunmamış bildirim yok.');b.click();
   }return;
  }
  default:throw Error('Bölüm bulunamadı.');
 }
}
function assistantInviteDisplay(name,token){
 const d=document.createElement('dialog');d.className='player-hub-dialog';
 const title=document.createElement('h2');title.textContent='KİŞİSEL DAVET · '+name;
 const p=document.createElement('p');p.textContent='7 gün geçerli, tek kullanımlık bağlantı. Yalnız ilgili oyuncuyla paylaş.';
 const input=document.createElement('input');input.readOnly=true;input.value=location.origin+location.pathname+'#davet='+encodeURIComponent(token);input.setAttribute('aria-label','Kişisel davet bağlantısı');input.style.width='100%';
 const copy=document.createElement('button');copy.type='button';copy.textContent='BAĞLANTIYI KOPYALA';
 const close=document.createElement('button');close.type='button';close.textContent='KAPAT';
 const status=document.createElement('p');status.setAttribute('role','status');
 copy.onclick=async()=>{try{await navigator.clipboard.writeText(input.value);status.textContent='Bağlantı kopyalandı.';}catch{input.focus();input.select();status.textContent='Seçili bağlantıyı kopyala.';}};
 close.onclick=()=>d.close();d.append(title,p,input,copy,close,status);document.body.append(d);d.onclose=()=>d.remove();d.showModal();
}
async function assistantSystemRun(kind,args,field){
 if(!mkskAssistantAdmin())throw Error('Yönetici yetkin yok.');
 const requireArea=k=>{if(!staffCan(k))throw Error('Bu işlem için yetkin kapalı.');};
 if(kind==='sezon kapat'||kind==='sezonu kapat'){
  requireArea('settings');
  if(args[0]!==selectedSeason)throw Error('Önce kapatılacak sezonu seç.');
  const q=await supabase.from('club_season_summary').select('season').in('season',args);
  if(q.error)throw q.error;
  if(!(q.data||[]).some(x=>x.season===args[0]))throw Error('Eski sezon bulunamadı.');
  if((q.data||[]).some(x=>x.season===args[1]))throw Error('Yeni sezon zaten var. Mevcut arşivi sezon sonu raporundan kontrol et.');
  const r=await supabase.from('club_season_summary').insert({season:args[1],matches:0});
  if(r.error)throw r.error;
  await setupSeasons(true);
  el('season-controls')?.insertAdjacentHTML('beforeend','<p>Yeni sezon oluşturuldu. Önceki sezon arşivlendi. Yeni sezona geçmek için listeden seç.</p>');
  return;
 }
 if(kind==='oyuncu ekle'){
  requireArea('roster');openTransferEntry();
  const f=await assistantWait(()=>document.querySelector('#transfer-center[open] #add-player-form')||document.querySelector('dialog[open] #add-player-form'));
  for(const [k,v] of Object.entries({full_name:args[0],jersey_number:args[1],position:args[2],birth_date:args[3],joined_at:args[4]})){
   const n=f.elements[k];if(!n)throw Error('Transfer formu hazır değil.');n.value=v;n.dispatchEvent(new Event('change',{bubbles:true}));
  }
  if(!f.reportValidity())throw Error('Transfer bilgilerini kontrol et.');f.requestSubmit();return;
 }
 if(kind==='oyuncu cikar'||kind==='davet olustur'){
  requireArea('roster');const p=await assistantPerson(args[0]);
  const r=kind==='oyuncu cikar'?await supabase.rpc('club_archive_player',{target_player:p.id,restore_player:false}):await supabase.rpc('create_player_invite',{target_player:p.id});
  if(r.error)throw r.error;
  if(kind==='davet olustur'){assistantInviteDisplay(p.full_name,r.data);return;}
  await refreshClubMetadata();document.dispatchEvent(new Event('mksk-player-directory-refresh'));return;
 }
 if(kind==='istatistik duzelt'){
  requireArea('statistics');const p=await assistantPerson(args[0]);if(!quickEntryApp)throw Error('İstatistik ekranı hazır değil.');
  await quickEntryApp.assistantSet(p.id,field,Number(args[2]));return;
 }
 if(kind==='mac puani duzelt'||kind==='mac istatistik duzelt'){
  requireArea('matches');const key=kind==='mac puani duzelt'?'points':({gol:'goals',asist:'assists','yenilen gol':'goals_conceded'})[assistantNorm(args[2])];
  await matchCards.assistantCorrect(args[0],args[1],key,Number(args[kind==='mac puani duzelt'?2:3]));return;
 }
 if(kind.startsWith('canli ')){
  requireArea('live_match');await openLiveMatch({db:supabase,season:selectedSeason,command:[kind,args]});return;
 }
 if(kind.startsWith('kadro ')){
  requireArea('lineup');if(!window.MKSK_ASSISTANT_EDIT_LINEUP)throw Error('Kadro ekranı hazır değil.');
  await window.MKSK_ASSISTANT_EDIT_LINEUP(kind,args);return;
 }
 if(kind==='ceza duzenle'||kind==='ceza kaldir'){
  requireArea('penalties');const p=await assistantPerson(args[0]);
  const q=await supabase.from('player_penalties').select('id').eq('player_id',p.id).eq('season',selectedSeason).eq('cancelled',false);
  if(q.error)throw q.error;if(q.data.length!==1)throw Error('Oyuncunun tek aktif cezası bulunmalı. Disiplin Kurulundan seç.');
  setDashboardPage('penalties');penaltiesPanel(true);
  const row=await assistantWait(()=>[...document.querySelectorAll('#admin-penalties [data-penalty]')].find(n=>n.dataset.penalty===q.data[0].id));
  if(kind==='ceza kaldir'){row.querySelector('.cancel-penalty').click();return;}
  row.querySelector('.edit-penalty').click();
  const f=await assistantWait(()=>document.querySelector('dialog[open] .close-penalty')?.closest('dialog')?.querySelector('form'));
  f.elements.total_matches.value=args[1];f.elements.reason.value=args[2];if(!f.reportValidity())throw Error('Ceza bilgilerini kontrol et.');f.requestSubmit();return;
 }
 if(kind==='puantaj duzelt'){
  requireArea('puantaj');const p=await assistantPerson(args[0]),date=args[1],status=({oynadi:'played',gelmedi:'no_show',izinli:'leave',sakat:'injured',cezali:'suspended','kaydi donuk':'frozen'})[assistantNorm(args[2])];
  const q=await supabase.rpc('club_puantaj',{p_action:'view',p_data:{season:selectedSeason,month:date.slice(0,7)+'-01'}});
  if(q.error)throw q.error;
  const matches=(q.data.matches||[]).filter(m=>String(m.date).slice(0,10)===date),person=(q.data.players||[]).find(x=>x.id===p.id);
  if(matches.length!==1||!person)throw Error('Bu tarihte tek maç ve oyuncu kaydı bulunmalı.');
  const period=['leave','injured','frozen'].includes(status);
  const r=await supabase.rpc('club_puantaj',{p_action:period?'save_period':'save',p_data:period?{player_id:p.id,status,starts_on:date,ends_on:date}:{player_id:p.id,match_id:matches[0].id,status}});
  if(r.error)throw r.error;window.dispatchEvent(new Event('mksk-attendance-updated'));openClubPuantaj(date.slice(0,7)+'-01');return;
 }
 if(kind.startsWith('gorsel ')){
  requireArea('visual_center');const key=assistantNorm(args[0]),[visual,area,metric]=({
   'takim listesi':['roster','visual_roster'], 'oyuncu karti':['player','visual_player'],
   'mac sonucu':['match','visual_match'],'aylik rapor':['monthly','visual_monthly'],
   'gol kralligi':['leaders','visual_leaders','goals'],'asist kralligi':['leaders','visual_leaders','assists'],
   'yeni transfer':['transfer','visual_transfer']
  })[key];requireArea(area);
  if(kind!=='gorsel hazirla')requireArea('visual_export');
  const p=args[1]?await assistantPerson(args[1]):null;
  if(['player','transfer'].includes(visual)&&!p)throw Error('Oyuncu adını da yaz.');
  if(document.querySelector('.visual-center[open]'))throw Error('Açık görsel merkezini önce kapat.');
  await assistantVisual({kind:visual,player:p?.id||null,metric:metric||null});
  if(kind!=='gorsel hazirla'){
   const d=await assistantWait(()=>document.querySelector('.visual-center[open]'));
   const b=d.querySelector(kind==='gorsel indir'?'[data-download]':'[data-share]');
   if(!b||b.disabled)throw Error('Görsel hazır değil. Önizlemeyi kontrol et.');
   b.click();
  }return;
 }
 throw Error('İşlem tanınmadı.');
}

// Right-menu actions reuse the same controls and permissions as the menu.
function assistantMenu(){return createMenuAssistant({
 admin:mkskAssistantAdmin,owner:()=>!!staffState?.owner,wait:assistantWait,
 native:()=>simpleNative(true).filter(b=>!b.hidden&&!b.disabled&&!b.classList.contains('own-admin-return')&&!b.classList.contains('own-profile-launch')&&(!b.dataset.page||staffPageAllowed(b.dataset.page))).map(b=>({label:b.textContent.trim(),key:b.dataset.page||b.dataset.clubTool||'',open:()=>{if(!b.isConnected||b.hidden||b.disabled||!mkskAssistantAdmin()||(b.dataset.page&&!staffPageAllowed(b.dataset.page)))throw Error('Bölüm veya yetkin değişti.');b.click();}})),
 openMenu:()=>simpleCatalog(true,null),
 openTheme:async()=>{if(!document.querySelector('#simple-catalog[open]'))simpleCatalog(true,null);const p=await assistantWait(()=>document.querySelector('#simple-catalog[open] .ma-settings'));p.open=true;p.scrollIntoView({block:'nearest'});return p;}
});}
