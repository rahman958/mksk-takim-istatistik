import {mountMatchText,parseMatchText} from './match-text.js?v=20261229-assistant-2';
import {auditMatchData} from './match-data-audit.js?v=20261227-season-info-1';
import {prioritizeClubPlayers,clubPlayerPriority} from './roster-export.js?v=20261119-player-order-1';
/* Match-card centre: one clear place to add, inspect and remove match cards. */
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const today = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Istanbul' }).format(new Date());
const season = () => document.getElementById('season-select')?.value || '2026-2027';
let initialView='new',entryConfig={},latestCards=[],matchReadyPromise=null,lineupStartTicket=0;
let cardDialog, savingMatch=false, people = [], teamRecord = {matches:0,wins:0,draws:0,losses:0};
const db = () => window.MKSK_DB;
const fmtDate = value => value ? String(value).split('-').reverse().join('.') : '—';
const scoreText = row => Number(row.our_score) > Number(row.opponent_score) ? 'GALİBİYET' : Number(row.our_score) < Number(row.opponent_score) ? 'MAĞLUBİYET' : 'BERABERLİK';

function addStyle(){
  if(document.getElementById('match-card-centre-style')) return;
  const style=document.createElement('style');style.id='match-card-centre-style';
  style.textContent=`
  .mcc-tabs{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:14px}.mcc-tabs button{min-height:46px;border:1px solid #7893b7;border-radius:9px;background:#fff;color:#173857;font-weight:800}.mcc-tabs button[aria-pressed=true]{background:#214f7e;color:#fff}.match-card-centre [hidden]{display:none!important}.mcc-record summary{font-weight:800}
  .match-card-centre{width:min(1100px,96vw);max-height:92dvh;overflow:auto;padding:0;border:0;border-radius:20px;background:#f4f7ff;color:#152b4a}
  .mcc-record{margin:0 0 14px;border:1px solid #86a4ca;border-radius:15px;padding:14px;background:#edf5ff}.mcc-record h3{margin:0 0 4px;font-size:16px}.mcc-record p{margin:0 0 12px;font-size:13px;line-height:1.45;color:#36506f}.mcc-record-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:9px}.mcc-record label{display:grid;gap:5px;font-size:11px;font-weight:900}.mcc-record input{box-sizing:border-box;width:100%;min-height:40px;border:1px solid #8aa0c3;border-radius:9px;background:#fff;color:#172e4e;padding:8px;font:inherit}.mcc-record-save{margin-top:11px;min-height:42px;border:0;border-radius:10px;padding:8px 12px;background:#214f7e;color:#fff;font-weight:900;cursor:pointer}.mcc-record-status{display:inline-block;margin:9px 0 0;font-size:12px;font-weight:800}.match-card-centre::backdrop{background:#07142acc}.mcc-head{position:static;top:auto;z-index:auto;display:flex;justify-content:space-between;gap:12px;align-items:center;padding:18px 20px;background:linear-gradient(120deg,#214f7e,#67479e);color:#fff}.mcc-head h2{margin:0;font-size:22px}.mcc-close,.mcc-head button{border:1px solid #bcd0ed;border-radius:10px;background:#fff;color:#1d3760;padding:10px 14px;font-weight:900;cursor:pointer}.mcc-main{padding:16px}.mcc-intro{margin:0 0 14px;line-height:1.55;color:#36506f}.mcc-new{border:2px solid #7d87b7;border-radius:16px;padding:16px;background:linear-gradient(130deg,#eaf4ff,#eee9ff)}.mcc-new summary{cursor:pointer;font-size:18px;font-weight:900;color:#253e70}.mcc-info{font-size:13px;line-height:1.55}.mcc-meta{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin:14px 0}.mcc-meta label,.mcc-player label{display:grid;gap:6px;font-size:12px;font-weight:900}.mcc-meta input,.mcc-meta select,.mcc-player input{box-sizing:border-box;width:100%;min-height:42px;border:1px solid #8aa0c3;border-radius:10px;background:#fff;color:#172e4e;padding:9px;font:inherit}.mcc-count{display:flex!important;grid-template-columns:auto 1fr!important;align-items:center;gap:8px!important}.mcc-count input{width:20px!important;min-height:20px!important}.mcc-player-tools{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin:12px 0}.mcc-player-tools input{min-height:40px;flex:1 1 220px}.mcc-select-all{border:1px solid #7089b4;border-radius:10px;background:#fff;color:#21426f;padding:10px;font-weight:800;cursor:pointer}.mcc-players{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:10px;max-height:410px;overflow:auto;padding:3px}.mcc-player{border:1px solid #aeb9d2;border-radius:13px;padding:11px;background:#fff}.mcc-player.selected{border-color:#6244a1;background:#f1ebff}.mcc-player-top{display:flex;gap:9px;align-items:start}.mcc-player-top input{width:20px;min-height:20px;margin-top:2px}.mcc-player-top strong{display:block}.mcc-player-top small{display:block;color:#526985;margin-top:3px}.mcc-fields{display:none;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:10px}.mcc-player.selected .mcc-fields{display:grid}.mcc-fields label{font-size:10px}.mcc-fields input{min-height:36px;padding:6px}.mcc-save{display:block;width:100%;margin-top:16px;min-height:50px;border:0;border-radius:12px;background:linear-gradient(120deg,#2d6e88,#5b47a1);color:#fff;font-weight:900;font-size:16px;cursor:pointer}.mcc-status{min-height:22px;font-weight:800;margin:10px 0 0}.mcc-list-title{margin:24px 0 10px}.mcc-list{display:grid;gap:10px}.mcc-row{border:1px solid #aebbd3;border-left:6px solid #567fc4;border-radius:14px;background:#fff;padding:14px;display:grid;grid-template-columns:1fr auto;gap:12px;align-items:center}.mcc-row h4{margin:0 0 6px;font-size:17px}.mcc-row p{margin:3px 0;color:#455c79;font-size:13px}.mcc-row .mcc-result{font-weight:900;color:#415b9a}.mcc-actions{display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end}.mcc-actions button{min-height:40px;border:1px solid #718bb8;border-radius:10px;padding:8px 11px;background:#eef4ff;color:#203b69;font-weight:900;cursor:pointer}.mcc-actions .danger{background:#ffe8ec;border-color:#c97587;color:#89273b}.mcc-empty{padding:22px;border:1px dashed #7e94b7;border-radius:14px;color:#415c7c}.mcc-detail{white-space:pre-line;line-height:1.65}.mcc-detail-dialog{width:min(560px,94vw);border:0;border-radius:18px;padding:20px;background:#f5f8ff;color:#172f50}.mcc-detail-dialog::backdrop{background:#061326b8}.mcc-detail-dialog button{margin-top:12px;min-height:42px;border:0;border-radius:10px;padding:10px 14px;background:#365c9c;color:#fff;font-weight:900}
  html[data-theme=dark] .match-card-centre{background:#101f35;color:#f0f5ff}html[data-theme=dark] .mcc-record{background:#17344f;border-color:#718cb1}html[data-theme=dark] .mcc-record p{color:#d2e1f5}html[data-theme=dark] .mcc-record input{background:#10243d;color:#f2f6ff;border-color:#7891b4}html[data-theme=dark] .mcc-intro{color:#e7f0ff!important;opacity:1!important}html[data-theme=dark] .mcc-new{background:linear-gradient(130deg,#1c3550,#31234a);border-color:#8788bd}html[data-theme=dark] .mcc-new summary{color:#f4f6ff}html[data-theme=dark] .mcc-meta input,html[data-theme=dark] .mcc-meta select,html[data-theme=dark] .mcc-player input,html[data-theme=dark] .mcc-select-all{background:#10243d;color:#f2f6ff;border-color:#7891b4}html[data-theme=dark] .mcc-player{background:#182b46;border-color:#516b93}html[data-theme=dark] .mcc-player.selected{background:#30264c;border-color:#9676c4}html[data-theme=dark] .mcc-player-top small,html[data-theme=dark] .mcc-row p{color:#c8d8ed}html[data-theme=dark] .mcc-row{background:#172b46;border-color:#536f9d}html[data-theme=dark] .mcc-row .mcc-result{color:#b9d1ff}html[data-theme=dark] .mcc-actions button{background:#203c63;border-color:#7393bd;color:#f5f8ff}html[data-theme=dark] .mcc-actions .danger{background:#53243b;border-color:#b76d80;color:#ffe9ee}html[data-theme=dark] .mcc-empty{color:#d6e3f5;border-color:#718cb1}html[data-theme=dark] .mcc-detail-dialog{background:#172941;color:#f3f6ff}
  @media(max-width:640px){.mcc-record-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.mcc-head{padding:14px}.mcc-head h2{font-size:18px}.mcc-main{padding:12px}.mcc-meta{grid-template-columns:repeat(2,minmax(0,1fr))}.mcc-row{grid-template-columns:1fr}.mcc-actions{justify-content:flex-start}.mcc-players{grid-template-columns:1fr}}
  
  .mcc-score-strip{color:#fff;margin:4px 0 0;font-size:13px;overflow-wrap:anywhere}
  .mcc-team{margin-bottom:14px;padding:12px;border:1px solid #a8bfd8;border-radius:14px;background:#edf5ff}
  .mcc-team h3{margin:0;font-size:17px}.mcc-team-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px;margin:9px 0}
  .mcc-team-grid div{background:#fff;border-radius:8px;padding:6px 2px;text-align:center;overflow-wrap:anywhere}.mcc-team-grid dt{font-size:clamp(9px,2.7vw,14px)}.mcc-team-grid dd{margin:0;font-weight:850;font-size:21px}.mcc-team .mcc-record{margin:0;padding:7px}
  .mcc-player-tools select,.mcc-player-tools input{max-width:100%;min-width:0;flex:1 1 170px;min-height:42px}
  .mcc-players{display:grid;grid-template-columns:1fr;max-height:none;overflow:visible}
  .mcc-player.selected{display:grid;grid-template-columns:minmax(155px,1fr) minmax(0,2fr);align-items:center;gap:10px;background:#fff}
  .mcc-player label.mcc-played{display:flex;align-items:center;gap:8px}.mcc-player-top{flex-direction:column;gap:4px}.mcc-fields{margin:0;grid-template-columns:repeat(4,minmax(0,1fr))}
  .mcc-award{font-size:12px;padding:4px 6px;min-height:34px}.mcc-award[aria-pressed=true]{background:#24567d;color:#fff}
  .mcc-check{background:#fff;border:1px solid #9bb6d4;border-radius:12px;margin-top:12px;padding:12px}.mcc-check h3{margin:0}.mcc-goal-check{font-weight:700}
  @media(max-width:620px){.mcc-player.selected{grid-template-columns:1fr}.mcc-player-top{flex-direction:row;justify-content:space-between;align-items:center}.mcc-fields input{font-size:16px}.mcc-fields{gap:5px}.mcc-fields label{overflow-wrap:anywhere}}

`;
  style.textContent+="\n .mcc-tabs{grid-template-columns:repeat(3,minmax(0,1fr))}.mcc-tabs button{min-width:0;font-size:clamp(11px,3vw,15px);padding:10px 4px;overflow-wrap:anywhere}\n .mcc-audit{margin:12px 0;padding:12px;border:1px solid #9bb7ce;border-radius:12px;background:#edf7fb}.mcc-audit>summary{font-weight:800;cursor:pointer}.mcc-audit article{padding:12px 0;border-top:1px solid #c3d5e3}.mcc-audit p{font-size:13px;line-height:1.6}.mcc-audit button{min-height:42px;padding:8px;margin:4px;border-radius:8px;border:1px solid #9bb7ce;background:white;color:#173957}.mcc-audit details button{display:block;text-align:left;width:calc(100% - 8px)}\n .mcc-editor{font-family:Arial,sans-serif;scroll-padding-top:16px;width:min(900px,calc(100vw - 16px));max-height:92dvh;overflow:auto;box-sizing:border-box}.mcc-edit-head{position:static;top:auto;z-index:auto;background:#f5f8ff;padding:8px 0;display:flex;justify-content:space-between;align-items:start;gap:8px}.mcc-edit-head h3{font-size:18px;margin:0;overflow-wrap:anywhere}.mcc-edit-head button{flex-shrink:0;margin:0}.mcc-editor p,.mcc-editor li{font-size:13px;line-height:1.6}.mcc-edit-policy{padding:10px;background:#e3f0f8;border-radius:8px}.mcc-edit-score{padding:10px;border-radius:8px;background:#dcf0e6;font-weight:800}.mcc-edit-score[data-state=warning]{background:#fce4e5;color:#79313d}.mcc-editor input,.mcc-editor select{box-sizing:border-box;min-width:0;max-width:100%}.mcc-editor .mcc-count{grid-column:1/-1;font-size:11px}.mcc-editor form{min-width:0}.mcc-editor .mcc-players{overflow:visible}\n html[data-theme=dark] .mcc-audit,html[data-theme=dark] .mcc-edit-policy{background:#17344f;color:#eef6ff}html[data-theme=dark] .mcc-editor .mcc-check{background:#17344f}\n";style.textContent+=".match-card-centre .mcc-audit,.match-card-centre .mcc-audit>summary,.match-card-centre .mcc-head,.mcc-editor .mcc-edit-head{position:static!important;top:auto!important}.mcc-player .mcc-keeper-option{display:flex!important;gap:7px;align-items:center;grid-column:1/-1;font-size:11px;margin-top:8px}.mcc-keeper-option input{width:18px;min-height:18px}.mcc-fields>label[hidden]{display:none!important}.mcc-keeper-help{display:block;grid-column:1/-1;font-size:11px;margin:5px 0}.mcc-editor .mcc-fields{grid-template-columns:repeat(4,minmax(0,1fr))}";style.textContent+='.mcc-remove-draft{grid-column:1/-1;justify-self:start;border:1px solid #b67b87;border-radius:8px;background:#f8e8ec;color:#732b3c;min-height:38px;padding:8px}.mcc-lineup-source{padding:12px;background:#e3f1f6;border:1px solid #a6cbd8;border-radius:12px;margin:10px 0}.mcc-lineup-source p{font-size:13px;line-height:1.5}.mcc-lineup-source button{margin:4px;padding:8px;min-height:40px;max-width:100%;white-space:normal}';
style.textContent+=`.mcc-text-import{margin:0 0 16px;padding:12px;border:1px solid #84b8c5;border-radius:12px;background:#e6f4f7;color:#173857}.mcc-text-import summary{font-size:15px;font-weight:800;cursor:pointer}.mcc-text-import p,.mcc-text-import li{font-size:14px;line-height:1.6;overflow-wrap:anywhere}.mcc-text-import label{display:grid;gap:6px;margin:8px 0;font-size:14px}.mcc-text-import textarea,.mcc-text-import select{box-sizing:border-box;display:block;width:100%;max-width:100%;min-width:0;padding:10px;background:#fff;color:#173857;border:1px solid #8ba9c3;border-radius:8px;font:inherit;font-size:16px}.mcc-text-import button{padding:11px;min-height:44px;border:0;border-radius:9px;background:#1c526e;color:#fff;font-weight:800;max-width:100%;white-space:normal}.mcc-text-preview{margin:12px 0}.mcc-text-preview ul{padding-left:22px}.mcc-text-status{font-weight:700}html[data-theme=dark] .mcc-text-import{background:#17344a;color:#eef7ff}html[data-theme=dark] .mcc-text-import textarea,html[data-theme=dark] .mcc-text-import select{background:#10243d;color:#eef7ff}`;document.head.appendChild(style);
}
async function loadData(){
  const [players,cards,record]=await Promise.all([
    db().from('players').select('id,full_name,jersey_number,position,joined_at,team_left_on,player_season_stats(season,matches,goals,assists,man_of_match,goals_conceded)').is('archived_at',null).eq('access_disabled',false).is('team_left_on',null).order('full_name'),
    db().from('club_match_entries').select('id,match_date,match_time,opponent,our_score,opponent_score,player_entries,count_team_match,created_at').eq('season',season()).is('cancelled_at',null).order('match_date',{ascending:false}).order('created_at',{ascending:false}),
    db().rpc('club_dashboard_totals',{p_season:season()})
  ]);
  if(players.error) throw players.error;
  if(cards.error) throw cards.error;
  people=prioritizeClubPlayers(players.data);
  if(record.error) throw record.error;
  const {matches,wins,draws,losses}=record.data;
  teamRecord={matches,wins,draws,losses};
  latestCards=cards.data||[];return latestCards;
}
const norm=value=>String(value??'').trim().toLocaleLowerCase('tr-TR').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i').replace(/\s+/g,' ');
const keeper=p=>['gk','kl','k','kaleci'].includes(norm(p.position));
function playerCard(p){
  const field=(key,title,max,value)=>'<label>'+title+'<input data-field="'+key+'" type="number" inputmode="numeric" min="0" max="'+max+'" step="1" value="'+value+'" '+(key==='points'?'placeholder="—"':'required')+'></label>';
  return '<article class="mcc-player selected" data-person="'+esc(p.id)+'"><div class="mcc-player-top"><label class="mcc-played"><input type="checkbox" checked aria-label="'+esc(p.full_name)+' oynadı"><span><strong>'+esc(p.full_name)+'</strong><small>'+esc(p.position||'Mevki belirtilmedi')+' · '+esc(p.jersey_number??'—')+'</small></span></label><button type="button" class="mcc-award" aria-pressed="false" aria-label="'+esc(p.full_name)+' Maçın Adamı">☆ <span>Maçın Adamı</span></button></div><div class="mcc-fields">'+
    field('goals','Gol',200,0)+field('assists','Asist',200,0)+field('points','Puan',10,'')+
    field('goals_conceded','Yediği gol (kaleci)',200,0).replace('<label>','<label '+(keeper(p)?'':'hidden')+'>')+'</div><label class="mcc-keeper-option"><input type="checkbox" data-match-keeper '+(keeper(p)?'checked':'')+'>BU MAÇTA KALECİ</label></article>';
}

function syncKeeperBox(row){
 const toggle=row.querySelector('[data-match-keeper]'),input=row.querySelector('[data-field="goals_conceded"]');
 if(!toggle||!input)return;
 if(!toggle.checked&&Number(input.value)>0){toggle.checked=true;row.querySelector('.mcc-keeper-help')?.remove();const note=document.createElement('small');note.className='mcc-keeper-help';note.textContent='Kaleci seçimini kaldırmak için yediği golü önce 0 yap.';row.append(note);}
 input.closest('label').hidden=!toggle.checked;
}

function entriesFrom(form){
  return [...form.querySelectorAll('.mcc-player.selected')].map(row=>{
    const val=key=>{const input=row.querySelector('[data-field="'+key+'"]');return key==='points'&&input.value===''?null:Number(input?.value||0);};
    return {player_id:row.dataset.person,goals:val('goals'),assists:val('assists'),points:val('points'),goals_conceded:val('goals_conceded'),man_of_match:Number(row.querySelector('.mcc-award').getAttribute('aria-pressed')==='true'),points_mode:'add'};
  });
}
function reviewMatch(entries,score){
  const goals=entries.reduce((sum,row)=>sum+row.goals,0);
  return {goals,missing:score-goals,unrated:entries.filter(row=>row.points===null),awards:entries.filter(row=>row.man_of_match)};
}
function bindPlayerRows(form,formSeason){
  const list=form.querySelector('.mcc-players'), query=form.querySelector('.mcc-player-query'), picker=form.querySelector('.mcc-player-pick');
  let lastRemoved=null;
  const preview=form.querySelector('.mcc-check'), notice=form.querySelector('.mcc-roster-status'), lineup=form.querySelector('.mcc-lineup');
  const summary=cardDialog.querySelector('.mcc-score-strip');
  const name=id=>people.find(p=>p.id===id)?.full_name||'Oyuncu';
  function syncScore(){
    summary.textContent=[fmtDate(form.elements.date.value),form.elements.opponent.value.trim()||'Rakip belirtilmedi',form.elements.our.value+'–'+form.elements.against.value].join(' · ');
  }
  function options(){
    const present=new Set([...list.children].map(row=>row.dataset.person));
    const q=norm(query.value);
    picker.innerHTML='<option value="">Oyuncu seç</option>'+people.filter(p=>!present.has(p.id)&&norm(p.full_name+' '+(p.jersey_number??'')).includes(q)).map(p=>'<option value="'+esc(p.id)+'">'+esc(p.full_name)+'</option>').join('');
  }
  function add(ids){
    const present=new Set([...list.children].map(row=>row.dataset.person));
    let added=0;
    for(const id of new Set(ids)){
      const p=people.find(item=>item.id===id);
      if(!p||present.has(id))continue;
      list.insertAdjacentHTML('beforeend',playerCard(p));
      const remove=document.createElement('button');remove.type='button';remove.dataset.removeDraftPlayer='';remove.className='mcc-remove-draft';remove.textContent='MAÇTAN ÇIKAR';remove.setAttribute('aria-label',p.full_name+' maç taslağından çıkar');list.lastElementChild.append(remove);
      added++;
    }
    form.querySelector('.mcc-no-players').hidden=list.children.length>0;
    options();
    preview.hidden=true;
    return added;
  }
  function setAward(button,on){
    button.setAttribute('aria-pressed',String(on));
    button.firstChild.textContent=on?'★ ':'☆ ';
  }
  const awardTools=document.createElement('div');awardTools.className='mcc-actions';awardTools.innerHTML='<strong>MAÇIN ADAMI · Birden fazla seçebilirsin</strong><button type="button" data-award-all>OYNAYANLARIN TÜMÜNÜ SEÇ</button><button type="button" data-award-clear>SEÇİMLERİ TEMİZLE</button>';list.before(awardTools);
  awardTools.querySelector('[data-award-all]').onclick=()=>{list.querySelectorAll('.mcc-player').forEach(row=>setAward(row.querySelector('.mcc-award'),row.classList.contains('selected')));preview.hidden=true;};
  awardTools.querySelector('[data-award-clear]').onclick=()=>{list.querySelectorAll('.mcc-award').forEach(button=>setAward(button,false));preview.hidden=true;};
  list.onchange=e=>{
    if(e.target.matches('[data-match-keeper]')){syncKeeperBox(e.target.closest('.mcc-player'));preview.hidden=true;return;}
    if(!e.target.matches('.mcc-played input'))return;
    const row=e.target.closest('.mcc-player'),selected=e.target.checked;
    row.classList.toggle('selected',selected);
    row.querySelectorAll('[data-field],.mcc-award,[data-match-keeper]').forEach(input=>input.disabled=!selected);
    if(!selected)setAward(row.querySelector('.mcc-award'),false);preview.hidden=true;
  };
  list.onclick=e=>{
    const remove=e.target.closest('[data-remove-draft-player]');if(remove){const row=remove.closest('.mcc-player');lastRemoved=row;row.remove();options();preview.hidden=true;form.dataset.matchDirty='1';form.querySelector('.mcc-no-players').hidden=list.children.length>0;notice.replaceChildren(document.createTextNode(name(row.dataset.person)+' taslaktan çıkarıldı. '));const undo=document.createElement('button');undo.type='button';undo.textContent='GERİ AL';undo.onclick=()=>{if(!lastRemoved)return;if([...list.children].some(row=>row.dataset.person===lastRemoved.dataset.person)){lastRemoved=null;notice.textContent='Oyuncu zaten taslakta.';return;}list.append(lastRemoved);lastRemoved=null;options();preview.hidden=true;form.querySelector('.mcc-no-players').hidden=true;notice.textContent='Oyuncu değerleriyle birlikte geri alındı.';};notice.append(undo);return;}
    const award=e.target.closest('.mcc-award');
    if(!award)return;
    const on=award.getAttribute('aria-pressed')!=='true';
    setAward(award,on);
    preview.hidden=true;
  };
  query.oninput=options;
  form.querySelector('.mcc-add-player').onclick=()=>{
    if(!picker.value){notice.textContent='Listeden bir oyuncu seç.';return;}
    notice.textContent=add([picker.value])?'Oyuncu listeye eklendi.':'';
  };
  lineup.onclick=async()=>{
    const date=form.elements.date.value, opponent=norm(form.elements.opponent.value), time=form.elements.time.value;
    if(!date||!opponent){notice.textContent='Kadroyu getirmek için tarih ve rakibi yaz.';return;}
    lineup.disabled=true;notice.textContent='Yayımlanan kadro aranıyor…';
    try{
      const r=await db().from('club_lineup_publications').select('lineup_id,snapshot,withdrawn_at').eq('season',formSeason).order('published_at',{ascending:false});
      if(r.error)throw r.error;
      if(date!==form.elements.date.value||opponent!==norm(form.elements.opponent.value)||time!==form.elements.time.value){notice.textContent='Maç bilgileri değişti. Kadroyu yeniden getir.';return;}
      const latest=[...new Map((r.data||[]).slice().reverse().map(row=>[row.lineup_id,row])).values()];
      const candidates=latest.filter(row=>!row.withdrawn_at&&row.snapshot?.match_date===date&&norm(row.snapshot.opponent)===opponent&&(!time||!row.snapshot.match_time||row.snapshot.match_time.slice(0,5)===time)).map(row=>row.snapshot);
      if(candidates.length!==1){notice.textContent=candidates.length?'Birden fazla kadro bulundu. Maç saatini yaz veya oyuncuları elle ekle.':'Bu tarih ve rakip için yayımlanmış kadro bulunamadı. Oyuncuları elle ekleyebilirsin.';return;}
      const ids=(candidates[0].positions||[]).map(slot=>slot.player_id).filter(Boolean);
      const added=add(ids);
      notice.textContent=added+' ilk kadro oyuncusu eklendi. Yedekten girenleri elle ekle veya oynamayanların işaretini kaldır.';
    }catch(error){notice.textContent='Kadro alınamadı. '+error.message;}
    finally{lineup.disabled=false;}
  };
  form.addEventListener('input',e=>{if(e.target!==query&&e.target!==picker){syncScore();preview.hidden=true;}});
  form.addEventListener('change',e=>{if(e.target!==picker){syncScore();preview.hidden=true;}});
  syncScore();options();
  const reset=()=>{
    list.replaceChildren();form.querySelector('.mcc-lineup-source')?.remove();
    form.querySelector('.mcc-no-players').hidden=false;
    preview.hidden=true;
    notice.textContent='';
    options();syncScore();lastRemoved=null;delete form.dataset.matchDirty;
  };
  reset.addPlayers=add;return reset;
}

function showDetail(card,notice){
 const d=document.createElement('dialog');d.className='mcc-detail-dialog mcc-editor';
 const original=JSON.parse(JSON.stringify(card.player_entries||[]));
 let busy=false,dirty=false;
 const known=new Map(people.map(p=>[p.id,p]));
 d.innerHTML='<header class="mcc-edit-head"><div><h3>'+esc(card.opponent)+' · '+fmtDate(card.match_date)+'</h3><p>SKOR '+card.our_score+'–'+card.opponent_score+' · '+esc(card.match_time||'Saat belirtilmedi')+'</p></div><button type="button" data-edit-close>KAPAT ×</button></header><p>Maçı yeniden eklemiyorsun. Mevcut oyuncuları ve bu maça ait değerleri düzeltiyorsun.</p><p class="mcc-edit-policy">'+(card.count_team_match?'Bu kartla eklenmiş oyuncularda yalnız değişiklik kadar sezon toplamı güncellenir.':'Geçmiş maç kartı: sezon toplamları zaten işlendiği için burada korunur.')+'</p><form><div class="mcc-player-tools"><input type="search" data-edit-search placeholder="İsim / forma numarası ara" aria-label="Oyuncu ara"><select data-edit-picker aria-label="Eklenecek oyuncu"></select><button type="button" data-edit-add>OYUNCU EKLE</button></div><div class="mcc-actions"><button type="button" data-edit-all>TÜM OYNAYANLAR MAÇIN ADAMI</button><button type="button" data-edit-none>ÖDÜLLERİ TEMİZLE</button></div><p class="mcc-edit-score" role="status"></p><div class="mcc-players"></div><details class="mcc-edit-archive" hidden><summary>Arşiv kayıtları · değiştirilmeden korunur</summary><div></div></details><p data-edit-status role="status">'+esc(notice||'')+'</p><button type="submit" class="mcc-save">DEĞİŞİKLİKLERİ KONTROL ET</button><section class="mcc-check" hidden><h4>KAYIT ÖNCESİ KONTROL</h4><div></div><button type="button" data-edit-save>DEĞİŞİKLİKLERİ KAYDET</button></section></form>';
 const form=d.querySelector('form'),list=form.querySelector('.mcc-players'),picker=form.querySelector('[data-edit-picker]'),search=form.querySelector('[data-edit-search]'),status=form.querySelector('[data-edit-status]'),review=form.querySelector('.mcc-check');
 const untouched=original.filter(e=>!known.has(e.player_id));
 if(untouched.length){const archive=form.querySelector('.mcc-edit-archive');archive.hidden=false;archive.querySelector('div').textContent=untouched.length+' arşiv kaydı bu düzenlemede değiştirilmez. Görünür kadroya tekrar eklenmez.';}
 function setAward(button,value){button.setAttribute('aria-pressed',String(!!value));button.firstChild.textContent=value?'★ ':'☆ ';}
 function append(p,entry){
  list.insertAdjacentHTML('beforeend',playerCard(p));const row=list.lastElementChild;
  for(const key of ['goals','assists','points','goals_conceded']){let input=row.querySelector('[data-field="'+key+'"]');if(!input&&key==='goals_conceded'){input=document.createElement('input');input.type='hidden';input.dataset.field=key;row.append(input);}if(input)input.value=entry?.[key]??(key==='points'?'':0);}
  if(Number(entry?.goals_conceded)>0)row.querySelector('[data-match-keeper]').checked=true;syncKeeperBox(row);
  setAward(row.querySelector('.mcc-award'),Number(entry?.man_of_match)>0||entry?.man_of_match===true);
  if(!entry&&card.count_team_match){const label=document.createElement('label');label.className='mcc-count';label.innerHTML='<input type="checkbox" data-already>BU OYUNCUNUN MAÇI VE DEĞERLERİ SEZON TOPLAMINDA ZATEN VAR';row.append(label);}
 }
 function options(){const present=new Set([...list.children].map(row=>row.dataset.person)),q=norm(search.value);picker.innerHTML='<option value="">OYUNCU SEÇ</option>'+people.filter(p=>!present.has(p.id)&&norm(p.full_name+' '+p.jersey_number).includes(q)).map(p=>'<option value="'+esc(p.id)+'">'+esc(p.full_name)+'</option>').join('');}
 function draft(){return [...entriesFrom(form).map(e=>({...e,already_counted:form.querySelector('[data-person="'+e.player_id+'"] [data-already]')?.checked??true})),...untouched];}
 function score(){const rows=draft(),sum=rows.reduce((n,e)=>n+Number(e.goals||0),0),gap=Number(card.our_score)-sum;form.querySelector('.mcc-edit-score').textContent='SKOR '+card.our_score+' · OYUNCU GOLLERİ '+sum+(gap>0?' · '+gap+' GOL EKSİK':gap<0?' · '+(-gap)+' GOL FAZLA':' · EŞLEŞİYOR');form.querySelector('.mcc-edit-score').dataset.state=gap===0?'ok':'warning';return gap;}
 function changed(){dirty=true;review.hidden=true;score();}
 original.filter(e=>known.has(e.player_id)).forEach(e=>append(known.get(e.player_id),e));options();score();
 search.oninput=options;
 form.querySelector('[data-edit-add]').onclick=()=>{const p=known.get(picker.value);if(!p){status.textContent='Oyuncu seç.';return;}append(p,null);options();changed();};
 list.addEventListener('change',event=>{if(event.target.matches('[data-match-keeper]'))syncKeeperBox(event.target.closest('.mcc-player'));if(event.target.matches('.mcc-played input')){const row=event.target.closest('.mcc-player');row.classList.toggle('selected',event.target.checked);row.querySelectorAll('[data-field],.mcc-award,[data-already],[data-match-keeper]').forEach(n=>n.disabled=!event.target.checked);}changed();});
 list.addEventListener('input',changed);
 list.addEventListener('click',event=>{const b=event.target.closest('.mcc-award');if(b){setAward(b,b.getAttribute('aria-pressed')!=='true');changed();}});
 form.querySelector('[data-edit-all]').onclick=()=>{list.querySelectorAll('.mcc-player.selected .mcc-award').forEach(b=>setAward(b,true));changed();};
 form.querySelector('[data-edit-none]').onclick=()=>{list.querySelectorAll('.mcc-award').forEach(b=>setAward(b,false));changed();};
 form.onsubmit=event=>{event.preventDefault();if(busy||!form.reportValidity())return;const rows=draft(),gap=score();if(gap<0){status.textContent='Oyuncu golleri skoru aşıyor. Değerleri düzelt.';return;}
  const previous=new Map(original.map(e=>[e.player_id,e])),next=new Map(rows.map(e=>[e.player_id,e])),changes=[];
  for(const [id,old]of previous)if(!next.has(id))changes.push((known.get(id)?.full_name||'Oyuncu')+' · BU MAÇTAN ÇIKARILACAK');
  for(const entry of rows){const old=previous.get(entry.player_id),name=known.get(entry.player_id)?.full_name||'Arşiv kaydı';if(!old){changes.push(name+' · EKLENECEK · '+(card.count_team_match&&!entry.already_counted?'Sezon maç sayısı +1':'Sezon toplamı korunur'));}for(const [key,label]of [['goals','Gol'],['assists','Asist'],['points','Puan'],['goals_conceded','Yediği gol'],['man_of_match','Maçın adamı']])if(!old||old[key]!==entry[key])changes.push(name+' · '+label+': '+(old?.[key]??'—')+' → '+(entry[key]??'—'));}
  if(!changes.length){status.textContent='Değişen değer yok.';return;}
  review.querySelector('div').innerHTML='<p>'+rows.length+' oyuncu · '+(gap?gap+' gol henüz oyunculara dağıtılmadı.':'Goller skorla eşleşiyor.')+'</p><ul>'+changes.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>';review.hidden=false;review.scrollIntoView({block:'nearest'});
 };
 form.querySelector('[data-edit-save]').onclick=async()=>{if(busy||review.hidden||!form.reportValidity())return;busy=true;form.inert=true;status.textContent='Maç güncelleniyor…';try{const r=await db().rpc('club_edit_saved_match',{p_match:card.id,p_expected:original,p_entries:draft()});if(r.error)throw r.error;dirty=false;await refresh();window.dispatchEvent(new Event('mksk-match-changed'));cardDialog.querySelector('.mcc-status').textContent='Maç ve ilgili oyuncu değerleri güncellendi.';d.close();}catch(error){status.textContent='Kaydedilemedi: '+error.message;}finally{busy=false;form.inert=false;}};
 const permit=()=>!busy&&(!dirty||confirm('Kaydedilmemiş maç değişikliklerinden vazgeçilsin mi?'));
 d.querySelector('[data-edit-close]').onclick=()=>{if(permit())d.close();};d.oncancel=event=>{if(!permit())event.preventDefault();};d.onclose=()=>d.remove();document.body.append(d);d.showModal();
}


function renderAudit(cards){
 let root=cardDialog.querySelector('.mcc-audit');if(!root){root=document.createElement('details');root.className='mcc-audit';cardDialog.querySelector('.mcc-tabs').after(root);}
 const report=auditMatchData(cards,people,season()),count=report.scores.length+report.players.length+report.unrated.length+report.outside.length;
 root.innerHTML='<summary>VERİ KONTROLÜ · '+(count?report.players.length+' oyuncu · '+(report.scores.length+report.unrated.length+report.outside.length)+' maç uyarısı':'İncelenecek uyarı yok')+'</summary><p>Maç kartı eksik girilmiş veya sezon toplamı geçmişten elle girilmiş olabilir. Farklar kendiliğinden silinmez.</p>'+
 (report.seasonOnlyConceded.length?'<details class="mcc-season-info"><summary>SEZON TOPLAMLARI · BİLGİ</summary><p>Sezon toplamı kartlarda görünen yenilen gol sayısından yüksek. Geçmiş veya elle girilmiş toplamları içerebilir.</p>'+report.seasonOnlyConceded.map(x=>'<p>'+esc(x.player.full_name)+' · Sezon '+x.season+' / Maç kartları '+x.cards+'</p>').join('')+'</details>':'')+
 report.scores.map(({card,goals,gap})=>'<article><strong>'+esc(fmtDate(card.match_date))+' · '+esc(card.opponent)+'</strong><p>Skor '+card.our_score+' · Oyunculara yazılan gol '+goals+' · '+Math.abs(gap)+(gap>0?' gol eksik':' gol fazla')+'</p><button type="button" data-audit-match="'+esc(card.id)+'">BU MAÇI DÜZENLE</button></article>').join('')+
 report.unrated.map(({card,names})=>'<article><strong>'+esc(fmtDate(card.match_date))+' · '+esc(card.opponent)+'</strong><p>Puanı eksik: '+esc(names.join(', '))+'</p><button type="button" data-audit-match="'+esc(card.id)+'">BU MAÇI DÜZENLE</button></article>').join('')+
 report.outside.map(({card,player})=>'<article><strong>'+esc(player.full_name)+' · '+esc(fmtDate(card.match_date))+'</strong><p>Maç tarihi takım üyeliği dışında. Giriş/çıkış tarihini ve maç kaydını kontrol et.</p><button type="button" data-audit-match="'+esc(card.id)+'">BU MAÇI DÜZENLE</button></article>').join('')+
 report.players.map(({player,fields,played})=>'<article><strong>'+esc(player.full_name)+'</strong><p>'+fields.map(f=>esc(f.label)+': sezon <b>'+f.season+'</b> / maç kartları <b>'+f.cards+'</b>').join(' · ')+'</p><button type="button" data-audit-player="'+esc(player.id)+'">OYUNCU KARTINI AÇ</button><details><summary>İLGİLİ MAÇLAR · '+played.length+'</summary>'+played.map(card=>'<button type="button" data-audit-match="'+esc(card.id)+'">'+esc(fmtDate(card.match_date))+' · '+esc(card.opponent)+'</button>').join('')+'</details></article>').join('');
 root.querySelectorAll('[data-audit-match]').forEach(b=>b.onclick=()=>{const card=cards.find(c=>c.id===b.dataset.auditMatch);if(card)showDetail(card);});
 root.querySelectorAll('[data-audit-player]').forEach(b=>b.onclick=()=>entryConfig.openPlayer?.(b.dataset.auditPlayer));
}

function renderCards(cards){
  renderAudit(cards);
  const list=cardDialog.querySelector('.mcc-list');
  list.innerHTML=cards.length?cards.map((card,i)=>'<article class="mcc-row" data-card-index="'+i+'"><div><h4>'+esc(fmtDate(card.match_date))+' · '+esc(card.opponent)+'</h4><p>'+esc(card.our_score)+'–'+esc(card.opponent_score)+' · <span class="mcc-result">'+esc(scoreText(card))+'</span> · '+(card.match_time?esc(card.match_time):'SAAT YOK')+'</p><p>'+((card.player_entries||[]).length)+' OYUNCU İŞLENDİ · '+(card.count_team_match?'SEZON TOPLAMINA EKLENDİ':'GEÇMİŞ KARTI / TOPLAMA EKLENMEDİ')+'</p></div><div class="mcc-actions"><button type="button" data-action="view">KARTI GÖR / DÜZENLE</button><button type="button" class="danger" data-action="delete">SİL / GERİ AL</button></div></article>').join(''):'<p class="mcc-empty">HENÜZ MAÇ KARTI YOK. AŞAĞIDAKİ “YENİ MAÇ KARTI”NDAN EKLEYEBİLİRSİN.</p>';
  list.querySelectorAll('.mcc-row').forEach(row=>{const card=cards[Number(row.dataset.cardIndex)];row.querySelector('[data-action=view]').onclick=()=>showDetail(card);row.querySelector('[data-action=delete]').onclick=async()=>{if(!confirm(card.opponent+' maç kartını silmek / geri almak istiyor musun?'))return;const status=cardDialog.querySelector('.mcc-status');status.textContent='KART KALDIRILIYOR…';try{const res=await db().rpc('club_remove_match',{p_match:card.id});if(res.error)throw res.error;status.textContent=res.data||'MAÇ KARTI KALDIRILDI.';window.dispatchEvent(new Event('mksk-match-changed'));await refresh();}catch(error){status.textContent='KALDIRILAMADI: '+error.message;}};});
}
async function refresh(){
  const status=cardDialog.querySelector('.mcc-status');status.textContent='MAÇ KARTLARI YÜKLENİYOR…';
  try{const cards=await loadData();renderCards(cards);renderTeamRecord();status.textContent=cards.length+' MAÇ KARTI HAZIR.';}catch(error){status.textContent='YÜKLENEMEDİ: '+error.message;}
}
const teamLabels=[['matches','Maç'],['wins','Galibiyet'],['draws','Beraberlik'],['losses','Mağlubiyet']];
function renderTeamRecord(){
  cardDialog.querySelector('.mcc-team-grid').innerHTML=teamLabels.map(([key,label])=>'<div><dt>'+label+'</dt><dd>'+esc(teamRecord[key]??'—')+'</dd></div>').join('');
}
function draw(){
  const formSeason=season();
  let requestId=crypto.randomUUID();
  cardDialog.innerHTML='<header class="mcc-head"><div><h2>⚽ MAÇ İŞLEME MERKEZİ</h2><p class="mcc-score-strip"></p></div><button type="button" class="mcc-close">KAPAT ×</button></header><main class="mcc-main"><nav class="mcc-tabs" aria-label="Maç işlemleri"><button type="button" data-mcc-view="new" aria-pressed="true">Yeni Maç</button><button type="button" data-mcc-view="saved" aria-pressed="false">Kayıtlı Maçlar</button><button type="button" data-mcc-view="team" aria-pressed="false">Takım Durumu</button></nav><p class="mcc-intro">Her maç burada tek kart olur. Kartı eklediğinde seçtiğin oyuncularda <strong>OYNADI</strong>, seçmediklerinde <strong>OYNAMADI</strong> görünür. Geçmiş maçlar için “sezon toplamına ekle” seçeneğini kapat; sayıların iki kez artmaz.</p><section class="mcc-team" hidden><h3>Takım Genel Durumu</h3><dl class="mcc-team-grid"></dl><button class="mcc-record-save" type="button">TAKIM GENEL DURUMUNU DÜZENLE</button></section><details class="mcc-new" open><summary>Maç Bilgileri ve Oyuncular</summary><form><div class="mcc-meta"><label>TARİH<input name="date" type="date" max="'+today()+'" value="'+today()+'" required></label><label>RAKİP<input name="opponent" maxlength="200" required placeholder="ÖRN. DUMLUPINAR SK"></label><label>BİZİM SKOR<input name="our" type="number" min="0" max="200" value="0" required></label><label>RAKİP SKOR<input name="against" type="number" min="0" max="200" value="0" required></label><label>SAAT<input name="time" type="time"></label><label class="mcc-count"><input name="count" type="checkbox" checked><span>TAKIM MAÇ SAYISINA VE İSTATİSTİKLERE EKLE</span></label></div><p class="mcc-info">Geçmiş maç giriyorsan kutuyu kapat. Yeni maçta açık bırak: takım sonucu ve sadece seçtiğin oyuncuların maç/gol/asist/puanı işlenir.</p><div class="mcc-player-tools"><button type="button" class="mcc-lineup">Kadroyu Getir</button><input class="mcc-player-query" type="search" placeholder="Ad veya forma no" aria-label="Oyuncu ara"><select class="mcc-player-pick" aria-label="Eklenecek oyuncu"></select><button type="button" class="mcc-add-player">+ Oyuncu Ekle</button></div><p class="mcc-roster-status" role="status"></p><p class="mcc-no-players">Kadroyu getir veya oyuncuları elle ekle.</p><div class="mcc-players"></div><button class="mcc-save" type="submit">Kaydetmeden Önce Kontrol</button><section class="mcc-check" hidden><h3>Maç Kontrolü</h3><div class="mcc-check-content"></div><button type="button" class="mcc-commit">Maçı Kaydet</button></section></form></details><p class="mcc-status" role="status"></p><section class="mcc-list" aria-label="Kayıtlı maçlar" hidden></section></main>';
  if(window.MKSK_CAN_PLANNING?.('fair')){const b=document.createElement('button');b.type='button';b.className='mcc-lineup';b.textContent='KADRO ADALET TAKİBİ';b.style.cssText='margin:0 0 12px;padding:9px 12px;border-radius:8px';b.onclick=()=>window.MKSK_OPEN_CLUB_PLANNING('fair');cardDialog.querySelector('.mcc-tabs').after(b);}
  cardDialog.querySelector('.mcc-close').onclick=()=>{if(!savingMatch)cardDialog.close();};
  cardDialog.oncancel=e=>{if(savingMatch)e.preventDefault();};
  renderTeamRecord();
  const tabs=Array.from(cardDialog.querySelectorAll('[data-mcc-view]'));
  tabs.forEach(button=>button.onclick=()=>{
    const view=button.dataset.mccView,saved=view==='saved';
    tabs.forEach(item=>item.setAttribute('aria-pressed',String(item===button)));
    cardDialog.querySelector('.mcc-list').hidden=!saved;
    cardDialog.querySelectorAll('.mcc-intro,.mcc-new').forEach(part=>{part.hidden=view!=='new';});cardDialog.querySelector('.mcc-team').hidden=view!=='team';
  });
  const form=cardDialog.querySelector('.mcc-new form');
  const resetPlayers=bindPlayerRows(form,formSeason);form._rosterTools=resetPlayers;mountMatchText({form,players:people,addPlayers:resetPlayers.addPlayers,syncKeeper:syncKeeperBox,esc});form.addEventListener('input',()=>form.dataset.matchDirty='1');form.addEventListener('change',()=>form.dataset.matchDirty='1');
  const review=form.querySelector('.mcc-check'), button=form.querySelector('.mcc-commit'), status=cardDialog.querySelector('.mcc-status');
  cardDialog.querySelector('.mcc-record-save').onclick=()=>window.MKSK_OPEN_TEAM_TOTALS?.();
  form.onsubmit=event=>{
    event.preventDefault();
    if(savingMatch||form.querySelector('.mcc-lineup').disabled)return;
    if(!form.elements.opponent.value.trim()){form.elements.opponent.focus();status.textContent='Rakip adını yaz.';return;}
    const entries=entriesFrom(form);
    if(!entries.length){status.textContent='En az bir oyuncuyu oynadı olarak işaretle.';return;}
    const existing=latestCards.filter(c=>c.match_date===form.elements.date.value&&norm(c.opponent)===norm(form.elements.opponent.value)&&(!form.elements.time.value||!c.match_time||c.match_time.slice(0,5)===form.elements.time.value));if(existing.length){status.textContent='Bu tarih ve rakiple maç zaten kayıtlı. Kayıtlı Maçlar bölümünden düzenle; yeniden ekleme.';review.hidden=true;return;}
    const score=Number(form.elements.our.value),check=reviewMatch(entries,score);
    const name=id=>people.find(p=>p.id===id)?.full_name||'Oyuncu';
    const goalsText=check.missing===0?'Oyuncu golleri takım skoruyla eşleşiyor.':
      check.missing>0?check.missing+' gol henüz oyuncuya işlenmedi.':'Oyuncu golleri takım skorunu '+Math.abs(check.missing)+' gol aşıyor.';
    review.querySelector('.mcc-check-content').innerHTML='<p><strong>'+entries.length+' oyuncu oynadı</strong> · Takım skoru '+score+'–'+esc(form.elements.against.value)+' · '+scoreText({our_score:score,opponent_score:Number(form.elements.against.value)})+' · Oyuncu golleri '+check.goals+'</p><p class="mcc-goal-check">'+esc(goalsText)+'</p><p>Maçın Adamı · '+esc(check.awards.length?check.awards.map(row=>name(row.player_id)).join(', '):'Seçilmedi')+'</p>'+
      (check.unrated.length?'<p>Puanı eksik · '+esc(check.unrated.map(row=>name(row.player_id)).join(', '))+'</p>':'<p>Tüm oyuncuların puanı girildi.</p>')+
      '<p>'+(form.elements.count.checked?'Oynayanların sezon maç sayısı 1 artacak.':'Geçmiş maç kartı olarak saklanacak.')+'</p>';
    button.disabled=check.missing<0;
    review.hidden=false;status.textContent='';
    review.scrollIntoView({block:'nearest'});
  };
  button.onclick=async()=>{
    if(savingMatch||review.hidden||!form.reportValidity())return;
    const entries=entriesFrom(form);
    savingMatch=true;button.disabled=true;form.inert=true;
    status.textContent='Maç kartı kaydediliyor…';
    try{
      const result=await db().rpc('club_save_match_card',{p_id:requestId,p_season:formSeason,p_date:form.elements.date.value,p_time:form.elements.time.value,p_opponent:form.elements.opponent.value.trim(),p_our:Number(form.elements.our.value),p_against:Number(form.elements.against.value),p_count:form.elements.count.checked,p_entries:entries});
      if(result.error)throw result.error;
      requestId=crypto.randomUUID();
      form.reset();form.elements.date.value=today();resetPlayers();
      await refresh();
      window.dispatchEvent(new Event('mksk-match-changed'));
      status.textContent='Maç kartı kaydedildi.';
    }catch(error){status.textContent='Kaydedilemedi: '+error.message;}
    finally{savingMatch=false;form.inert=false;button.disabled=false;}
  };
}

async function startLineupMatch(lineup){
 if(!entryConfig.can?.('matches'))throw Error('Maç işleme yetkin yok.');
 if(savingMatch)throw Error('Bir maç kaydediliyor. Tamamlanmasını bekle.');
 const ticket=++lineupStartTicket,snapshot=structuredClone(lineup||{});
 if(snapshot.season!==season())throw Error('Kadro farklı bir sezona ait. Önce o sezonu seç.');
 const starters=[...new Set((snapshot.positions||[]).map(s=>s.player_id).filter(id=>typeof id==='string'&&id))];
 if(!starters.length)throw Error('Önce ilk kadroya oyuncu seç.');
 await matchCards.open('new');
 if(ticket!==lineupStartTicket||!cardDialog?.open)return false;
 if(!entryConfig.can?.('matches'))throw Error('Maç işleme yetkin kapatılmış.');
 if(snapshot.season!==season())throw Error('Sezon değişti; kadro yeniden aktarılmalı.');
 const form=cardDialog.querySelector('.mcc-new form');
 if(!form?._rosterTools)throw Error('Maç ekranı henüz hazırlanamadı. Yeniden dene.');
 const accepted=starters.filter(id=>people.some(p=>p.id===id)),missing=starters.length-accepted.length;if(!accepted.length)throw Error('İlk kadroda aktarılabilecek aktif oyuncu yok.');
 const date=String(snapshot.match_date||''),opponent=String(snapshot.opponent||'').trim(),time=String(snapshot.match_time||'').slice(0,5);
 const duplicates=latestCards.filter(c=>date&&opponent&&c.match_date===date&&norm(c.opponent)===norm(opponent)&&(!time||!c.match_time||c.match_time.slice(0,5)===time));
 if(duplicates.length){cardDialog.querySelector('[data-mcc-view=saved]').click();if(duplicates.length===1)showDetail(duplicates[0],'Bu maç zaten kayıtlı. Yeni maç eklemek yerine mevcut kart açıldı.');else cardDialog.querySelector('.mcc-status').textContent='Bu tarih ve rakiple birden fazla maç var. Kayıtlı maçlardan doğru kartı seç.';return false;}
 if(form.dataset.matchDirty==='1'||form.querySelector('.mcc-player')||form.elements.opponent.value.trim()||Number(form.elements.our.value)||Number(form.elements.against.value)){
  if(!confirm('Yeni Maç ekranında bir taslak var. Bu kadroyla değiştirmek istiyor musun? Kaydedilmemiş değerler kaldırılır.'))return false;
 }
 form.reset();form._rosterTools();
 form.elements.date.value=date||today();form.elements.time.value=time;form.elements.opponent.value=opponent.slice(0,200);
 form._rosterTools.addPlayers(accepted);
 for(const slot of snapshot.positions||[]){if(!slot.role)continue;const row=[...form.querySelectorAll('.mcc-player')].find(r=>r.dataset.person===slot.player_id);if(row){row.querySelector('[data-match-keeper]').checked=/^(gk|kl|k|kaleci)$/i.test(String(slot.role).trim());syncKeeperBox(row);}}
 let note=form.querySelector('.mcc-lineup-source');if(!note){note=document.createElement('section');note.className='mcc-lineup-source';form.querySelector('.mcc-player-tools').before(note);}
 note.replaceChildren();const heading=document.createElement('strong');heading.textContent=String(snapshot.title||'Maç kadrosu')+' · '+accepted.length+' oyuncu taslağa aktarıldı';const explanation=document.createElement('p');explanation.textContent='Henüz maç kaydedilmedi. Oynamayanı çıkar; sonradan gireni elle ekle.'+(missing?' '+missing+' oyuncu artık aktif olmadığı için alınmadı.':'');note.append(heading,explanation);
 const benches=[...new Set(snapshot.bench||[])].filter(id=>!accepted.includes(id)&&people.some(p=>p.id===id));
 if(benches.length){const label=document.createElement('p');label.textContent='YEDEKLER · Yalnız oyuna gireni ekle';note.append(label);for(const id of benches){const p=people.find(p=>p.id===id),button=document.createElement('button');button.type='button';button.textContent='+ '+p.full_name;button.onclick=()=>{if(form._rosterTools.addPlayers([id])){button.disabled=true;form.dataset.matchDirty='1';}else form.querySelector('.mcc-roster-status').textContent='Oyuncu zaten taslakta.';};note.append(button);}}
 form.dispatchEvent(new Event('input',{bubbles:true}));cardDialog.scrollTop=0;
 cardDialog.querySelector('.mcc-status').textContent='Kadro hazır. Maçı kontrol edip kaydet.';
 return true;
}

let matchOpenRequest=0;
export const matchCards = {
  canStartFromLineup(){return !!entryConfig.can?.('matches');},
  openFromLineup:startLineupMatch,
  async openText(text){
    if(!entryConfig.can?.('matches'))throw Error('Maç işleme yetkin yok.');
    await this.open('new');
    const form=cardDialog?.querySelector('.mcc-new form'),input=form?.querySelector('.mcc-text-import textarea');
    if(!cardDialog?.open||!input)throw Error('Maç ekranı hazırlanamadı. Tekrar dene.');
    const panel=input.closest('details');
    if(input.value.trim()&&input.value!==text&&!confirm('Maç metni taslağını değiştirmek istiyor musun?'))return;
    panel.open=true;input.value=text;input.dispatchEvent(new Event('input',{bubbles:true}));
    panel.querySelector('[data-text-read]').click();
    panel.scrollIntoView({block:'start'});
    let fast=panel.querySelector('[data-assistant-save]');if(!fast){fast=document.createElement('button');fast.type='button';fast.dataset.assistantSave='1';panel.append(fast);}
    fast.textContent='KONTROL ET VE KAYDET';fast.hidden=false;
    fast.onclick=()=>{
      if(!entryConfig.can?.('matches')||savingMatch)return;
      const checked=parseMatchText(input.value,people),v=checked.meta;
      if(!/oynayanlar|kadro/i.test(input.value)||checked.issues.length||!v.date||!v.opponent||v.our==null||v.against==null||!checked.entries.length||checked.entries.reduce((n,e)=>n+(e.goals||0),0)!==v.our){
        panel.querySelector('.mcc-text-status').textContent='Tarih, rakip, iki skor, oynayanlar listesi, oyuncu eşleşmeleri ve gol toplamını tamamla. Sonra metni yeniden kontrol et.';return;
      }
      if(form.querySelector('.mcc-player')||form.elements.opponent.value.trim()||Number(form.elements.our.value)||Number(form.elements.against.value)){panel.querySelector('.mcc-text-status').textContent='Mevcut taslağı korumak için önce taslağı temizle veya bilgileri taslağa aktar seçeneğini kullan.';return;}
      const missing=checked.entries.filter(e=>e.points==null).length;
      if(!confirm(v.date+' · MKSK '+v.our+'–'+v.against+' '+v.opponent+'\\n'+checked.entries.length+' oyuncu. '+(missing?missing+' oyuncunun puanı yok. ':'')+'\\nSezon istatistiklerine eklenerek kaydedilsin mi?'))return;
      delete form.dataset.matchDirty;
      panel.querySelector('[data-text-read]').click();
      panel.querySelector('[data-text-apply]').click();
      if(!form.querySelector('.mcc-player.selected'))return;
      form.elements.count.checked=true;
      form.requestSubmit();
      const review=form.querySelector('.mcc-check'),commit=form.querySelector('.mcc-commit');
      if(!review.hidden&&!commit.disabled)commit.click();
    };
  },
  async assistantCorrect(name,date,field,value){
    if(entryConfig.can&&!entryConfig.can('matches'))throw Error('Maç düzenleme yetkin yok.');
    if(document.querySelector('.mcc-detail-dialog[open]'))throw Error('Açık maç düzenlemesini önce kapat.');
    await this.open('saved');
    const matches=latestCards.filter(c=>c.match_date===date);
    if(matches.length!==1)throw Error('Bu tarihte tek maç bulunamadı. Kayıtlı maçlardan kontrol et.');
    const p=people.filter(p=>norm(p.full_name)===norm(name));
    if(p.length!==1)throw Error('Oyuncu tek kayda eşleşmedi.');
    const entry=(matches[0].player_entries||[]).find(e=>e.player_id===p[0].id);
    if(!entry)throw Error('Oyuncu bu maç kartında yok. Önce katılımı kontrol et.');
    showDetail(matches[0]);
    const d=document.querySelector('.mcc-detail-dialog[open]'),row=[...d.querySelectorAll('.mcc-player')].find(x=>x.dataset.person===p[0].id);
    if(!row)throw Error('Oyuncu düzenleme satırı bulunamadı.');
    const input=row.querySelector('[data-field="'+field+'"]');if(!input)throw Error('Bu maç alanı düzenlenemiyor.');
    input.value=String(value);input.dispatchEvent(new Event('input',{bubbles:true}));
    d.querySelector('form').requestSubmit();
  },
  async openRecord(row){
    await this.open('saved');
    if(!cardDialog?.open)throw Error('Maç ekranı açılamadı.');
    const card=latestCards.find(c=>row?.id&&c.id===row.id)||latestCards.find(c=>c.match_date===row?.match_date&&norm(c.opponent)===norm(row?.opponent));
    if(!card)throw Error('İlgili maç kartı bulunamadı. Kayıtlı maçlardan kontrol et.');
    showDetail(card);
  },
  configure(options){entryConfig=options||{};},
  async open(view='new'){
    if(entryConfig.can&&!entryConfig.can('matches'))return;
    initialView=['new','saved','team'].includes(view)?view:'new';
    if(savingMatch)return;if(cardDialog?.open){cardDialog.querySelector('[data-mcc-view="'+initialView+'"]')?.click();return matchReadyPromise;}
    addStyle();
    if(!db()) throw new Error('Bağlantı hazırlanıyor. Birkaç saniye sonra tekrar dene.');
    if(!cardDialog){
      cardDialog=document.createElement('dialog');
      cardDialog.className='match-card-centre';
      document.body.appendChild(cardDialog);
    }
    const request=++matchOpenRequest;
    cardDialog.innerHTML='<header class="mcc-head"><h2>Maç İşleme Merkezi</h2><button type="button" class="mcc-close">Kapat ×</button></header><main class="mcc-main"><p class="mcc-status" role="status">Maçlar ve oyuncular yükleniyor…</p><button type="button" class="mcc-load-retry" hidden>Yeniden dene</button></main>';
    cardDialog.querySelector('.mcc-close').onclick=()=>cardDialog.close();
    cardDialog.querySelector('.mcc-load-retry').onclick=()=>{cardDialog.close();void matchCards.open();};
    cardDialog.showModal();
    try{
      matchReadyPromise=loadData();const cards=await matchReadyPromise;
      if(request!==matchOpenRequest||!cardDialog.open)return;
      draw();
      cardDialog.scrollTop=0;
      renderCards(cards);cardDialog.querySelector('[data-mcc-view="'+initialView+'"]')?.click();
      cardDialog.querySelector('.mcc-status').textContent=cards.length+' maç kartı hazır.';
      cardDialog.querySelector('.mcc-close').focus({preventScroll:true});
    }catch(error){
      if(request!==matchOpenRequest||!cardDialog.open)return;
      cardDialog.querySelector('.mcc-status').textContent='Maç İşle açılamadı. '+error.message;
      cardDialog.querySelector('.mcc-load-retry').hidden=false;
    }finally{if(request===matchOpenRequest)matchReadyPromise=null;}
  }
};

window.addEventListener('mksk-team-totals-changed',()=>{if(cardDialog?.open&&!savingMatch)void refresh();});
