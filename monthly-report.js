import {specialAnalyses,bindSpecial} from './special-analyses.js?v=20261226-advanced-1';
import {bindScouting} from './scouting-reports.js?v=20261224-scout-1';
import {mountPlayerSelection} from './player-selection.js?v=20261224-compact-1';
import {personalAnalytics,managementAnalytics,installAnalyticsStyles,teamTotals,playerGames} from './report-analytics.js?v=20261227-keeper-center-1';
import {installReportSharing} from './report-sharing.js?v=20261228-share-permission-1';
const fmt=new Intl.NumberFormat('tr-TR',{maximumFractionDigits:2});
const monthFmt=new Intl.DateTimeFormat('tr-TR',{month:'long',year:'numeric',timeZone:'UTC'});
const monthLabel=key=>monthFmt.format(new Date(key+'-01T00:00:00Z'));
const monthKey=game=>String(game.match_date||'').slice(0,7);
const number=value=>value==null||value===''||!Number.isFinite(Number(value))?null:Number(value);
const award=value=>value===true?1:number(value);
const display=value=>value==null?'—':fmt.format(value);
const esc=value=>String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));

export function playerMonth(games){
  const played=games.filter(g=>g.status==='OYNADI');
  const sum=key=>{
    const values=played.map(g=>key==='man_of_match'?award(g[key]):number(g[key])).filter(v=>v!==null);
    return values.length?values.reduce((a,b)=>a+b,0):null;
  };
  const ratings=played.filter(g=>number(g.points)!==null);
  const avg=ratings.length?sum('points')/ratings.length:null;
  const best=ratings.reduce((a,b)=>!a||Number(b.points)>Number(a.points)?b:a,null);
  return {played:played.length,rated:ratings.length,ratingsAbove:ratings.filter(g=>Number(g.points)>=8).length,avg,best,min:ratings.length?Math.min(...ratings.map(g=>Number(g.points))):null,goals:sum('goals'),assists:sum('assists'),against:sum('goals_conceded'),awards:sum('man_of_match'),
    rate:key=>played.length&&played.every(g=>number(g[key])!==null)?sum(key)/played.length:null};
}
function teamMonth(games){
  const scores=games.filter(g=>number(g.our_score)!==null&&number(g.opponent_score)!==null);
  const wins=scores.filter(g=>Number(g.our_score)>Number(g.opponent_score)).length;
  const draws=scores.filter(g=>Number(g.our_score)===Number(g.opponent_score)).length;
  const goals=scores.reduce((n,g)=>n+Number(g.our_score),0);
  const against=scores.reduce((n,g)=>n+Number(g.opponent_score),0);
  return {matches:games.length,scored:scores.length,goalsRate:scores.length?goals/scores.length:null,wins,draws,losses:scores.length-wins-draws,goals: scores.length?goals:null,against:scores.length?against:null,difference:scores.length?goals-against:null,winRate:scores.length?100*wins/scores.length:null,againstRate:scores.length?against/scores.length:null,clean:scores.filter(g=>Number(g.opponent_score)===0).length};
}
function table(headers,rows){
  return '<div class="monthly-scroll"><table><thead><tr>'+headers.map(h=>'<th scope="col">'+esc(h)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(v=>'<td>'+esc(v)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
}
function remarks(items){
  return '<ul>'+items.map(item=>'<li>'+esc(item)+'</li>').join('')+'</ul>';
}
function change(label,before,after){
  if(before==null||after==null)return '';
  const delta=Math.round((after-before)*100)/100;
  return label+' '+display(before)+' → '+display(after)+(delta===0?' · aynı':' · '+(delta>0?'+':'−')+display(Math.abs(delta)))+'.';
}
function compare(previous,current,metrics){
  return metrics.map(([label,key])=>[label,display(previous[key]),display(current[key])]);
}

function metricCard(label,before,after,{lowerIsBetter=false,suffix=''}={}){
  const delta=before==null||after==null?null:Math.round((after-before)*100)/100;
  const trend=delta===null?'Karşılaştırma yok':delta>0?'↑ Artış':delta<0?'↓ Düşüş':'→ Aynı';
  const direction=lowerIsBetter?-delta:delta;
  const tone=direction>0?'up':direction<0?'down':'steady';
  const value=n=>display(n)+(n==null?'':suffix);
  return '<div class="monthly-metric" data-tone="'+tone+'"><b>'+esc(label)+'</b><strong>'+value(before)+' → '+value(after)+'</strong><small>'+trend+'</small></div>';
}
function reportCard(title,content){
  return '<section class="monthly-card"><h3>'+esc(title)+'</h3><div>'+content+'</div></section>';
}
function playerFocus(old,cur,keeper){
  if(!cur.played)return 'Bu ay için kayıtlı maç yok. Yeni performans kayıtları geldikçe odak burada görünür.';
  const declined=(a,b)=>a!=null&&b!=null&&Math.round((a-b)*100)>0;
  if(keeper&&old.played>=2&&cur.played>=2&&declined(cur.rate('goals_conceded'),old.rate('goals_conceded'))){
    return 'Savunma iletişimi. Maç başına yediğin gol '+display(old.rate('goals_conceded'))+' → '+display(cur.rate('goals_conceded'))+' oldu. Savunmayla yerleşim ve markaj iletişimine odaklan.';
  }
  if(!keeper&&old.played>=2&&cur.played>=2&&declined(old.rate('assists'),cur.rate('assists'))){
    return 'Asist katkısı. Maç başına asistin '+display(old.rate('assists'))+' → '+display(cur.rate('assists'))+' oldu. Ceza sahası çevresinde pas seçeneklerini daha erken kontrol et.';
  }
  if(cur.rated>=2&&number(cur.best.points)-cur.min>=2)return 'Performans istikrarı. Puanların '+display(cur.min)+'–'+display(number(cur.best.points))+' arasında değişti. En iyi maçındaki hazırlık rutinini gelecek maçlarda da uygula.';
  return cur.rated<2?'Performans eğilimini değerlendirmek için en az iki puanlı maç kaydı gerekiyor.':'İyi giden yönlerini sürdür. Gelecek ay maç başına katkını ve puan ortalamanı yeniden karşılaştır.';
}
let monthlyInstance=0;
export async function openMonthlyReport({load,season,player=false,formatDate,initialPlayer=null,inlineRoot=null,lockedPlayer=false,initialMonth=null,initialRoute=null,allowSelection=false,canEditGoalLinks=false,saveGoalLinks=null,openArchive=null,archiveAccess=null}){
  if(!inlineRoot&&document.querySelector('.monthly-report[open]'))return;
  installAnalyticsStyles();
  const dialog=document.createElement(inlineRoot?'section':'dialog'),titleId='monthly-report-title-'+(++monthlyInstance);
  dialog.className='player-hub-dialog monthly-report'+(inlineRoot?' monthly-inline':'');
  if(inlineRoot){inlineRoot.querySelector('.monthly-inline')?.close();dialog.open=true;dialog.close=()=>{if(!dialog.open||!dialog.isConnected)return;dialog.open=false;dialog.dispatchEvent(new Event('close'));};}
  dialog.setAttribute('aria-labelledby',titleId);
  dialog.innerHTML='<header><h2 id="'+titleId+'"><img src="güncel logo.jfif" alt="" width="36" height="36">'+(player?'AYLIK RAPORLARIM':'GENEL RAPOR')+'</h2><button type="button">Kapat ×</button></header><p role="status">Rapor hazırlanıyor…</p><div class="monthly-body"></div>';
  dialog.querySelector('header button').onclick=()=>{dialog.close();if(inlineRoot?.closest('details'))inlineRoot.closest('details').open=false;};
  dialog.addEventListener('close',()=>dialog.remove(),{once:true});
  if(inlineRoot)inlineRoot.append(dialog);else{document.body.append(dialog);dialog.showModal();}
  const status=dialog.querySelector('[role=status]'),body=dialog.querySelector('.monthly-body');
  try{
    let {games,players,teamMonths={},overview=null,goalLinks=null,special=null}=await load();
    if(!dialog.open)return;
    let months=[...new Set(games.map(monthKey).filter(key=>/^\d{4}-\d{2}$/.test(key)))].sort().reverse();
    
    status.textContent='';
    body.innerHTML='<div class="report-period-controls" aria-label="Rapor dönemi"><button type="button" data-season-all aria-pressed="false">SEZON GENELİ</button><button type="button" data-month-mode aria-pressed="false">AY SEÇ</button><label data-month-picker hidden>Rapor ayı <select data-month></select></label></div><p>'+esc(season)+' · Rapor dönemi</p>'+
      (player?'':'<nav aria-label="Rapor türü"><button type="button" data-view="team">Takım Özeti</button> <button type="button" data-view="group">TÜM OYUNCULAR</button> <button type="button" data-view="selected">SEÇTİKLERİM</button> <button type="button" data-view="player">Tek Oyuncu</button></nav><label data-player-label>Oyuncu <select data-player></select></label>')+
      '<div data-report aria-live="polite"></div>';
    const month=body.querySelector('[data-month]'),picker=body.querySelector('[data-player]'),out=body.querySelector('[data-report]');
    let allPlayers=players.slice(),selection=null;
    function syncSelection(ids){
      if(picker){const old=picker.value;picker.replaceChildren(...allPlayers.map(p=>new Option(p.full_name,p.id)));if(allPlayers.some(p=>p.id===old))picker.value=old;}
    }
    if(!player&&!lockedPlayer&&allowSelection){
      const host=document.createElement('div');host.dataset.reportSelection='';body.querySelector('[data-player-label]').before(host);
      selection=mountPlayerSelection(host,{players:allPlayers,live:false,onChange:ids=>{syncSelection(ids);view='selected';render();}});
      selection.root.open=false;
    }
    if(!allowSelection)body.querySelector('[data-view=selected]')?.remove();
    if(lockedPlayer&&picker){picker.disabled=true;picker.closest('label').hidden=true;body.querySelector('[data-view]')?.closest('nav')?.setAttribute('hidden','');}
    months.forEach(key=>month.add(new Option(monthLabel(key),key)));if(!months.length){month.add(new Option('Aylık maç kaydı yok',''));month.disabled=true;}
    players.forEach(p=>picker?.add(new Option(p.full_name,p.id)));
    if(picker&&initialPlayer&&players.some(p=>p.id===initialPlayer)){picker.value=initialPlayer;picker.dataset.userChosen='1';}
    let view=player||initialPlayer?'player':'team',shareMetric='goals',allSeason=!(initialMonth&&months.includes(initialMonth));if(!allSeason)month.value=initialMonth;
    const allButton=body.querySelector('[data-season-all]');
    if(!document.getElementById('report-period-style')){const style=document.createElement('style');style.id='report-period-style';style.textContent='.report-period-controls{display:flex;gap:12px;align-items:center;flex-wrap:wrap}.report-period-controls label{flex:1;min-width:130px}.report-period-controls button{min-height:46px!important;padding:12px!important;background:#244d76!important;color:#fff!important}.report-period-controls button[aria-pressed=true]{background:#176478!important;box-shadow:inset 0 -3px #9de0e8}.report-season-note{font-size:14px!important;line-height:1.6}';document.head.append(style);}

    const reportPalette=document.createElement('style');
    reportPalette.textContent=`
      .monthly-report .extra-reports{display:grid;gap:8px;min-width:0;margin:12px 0}.monthly-report .extra-reports>h3{font-size:15px!important;color:#194b61}.monthly-report .extra-report-card{margin:0!important;padding:10px!important;background:#f1f8fa}.monthly-report .extra-report-card>summary{font-size:14px!important;overflow-wrap:anywhere;color:#20586d!important}

      .monthly-report .player-special-reports{display:grid;gap:8px;min-width:0;margin-top:12px}
      .monthly-report .player-special-reports>h3{font-size:15px!important;margin:4px 0;color:#194b61}
      .monthly-report .player-special-detail{margin:0!important;padding:10px!important;background:#f1f8fa;border:1px solid #afcbd5;border-radius:10px}
      .monthly-report .player-special-detail>summary{font-size:14px!important;font-weight:750;color:#20586d!important;overflow-wrap:anywhere}
      .player-special-lines{display:grid;gap:5px;margin-top:8px}
      .player-special-lines>div{display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:6px;background:#e1eef2;border-radius:6px;font-size:12px;overflow-wrap:anywhere}

      .monthly-report .report-heading-tools{border:1px solid #a7c9d3;background:#e4f2f4;border-radius:10px;padding:10px;margin:10px 0;min-width:0}
      .monthly-report .report-heading-tools strong{font-size:14px;color:#194b61;overflow-wrap:anywhere}
      .monthly-report .report-heading-tools p{font-size:12px;margin:4px 0}
      .monthly-report .report-heading-tools .report-heading-index{display:flex;gap:5px;flex-wrap:wrap;margin-top:8px}
      .monthly-report .report-heading-index button{background:#d5e8ef!important;color:#17445a!important;border:1px solid #a8c5d1!important;border-radius:8px!important;font-size:11px!important;padding:5px 7px!important;white-space:normal!important}
      .monthly-report .report-heading-tools div{display:flex;gap:6px;flex-wrap:wrap}
      .monthly-report .report-heading-tools button{font-size:12px!important;min-height:34px!important;padding:6px 9px!important}
      .monthly-report [data-roster-detail] .ra-analysis details>summary,.monthly-report [data-report] .ra-analysis details>summary{font-size:15px!important;line-height:1.4!important;overflow-wrap:anywhere}

      .monthly-report .report-roster-cards{display:grid;gap:10px;min-width:0}
      .monthly-report .report-roster-cards h3,.monthly-report .report-roster-cards p{margin:0;overflow-wrap:anywhere}
      .monthly-report .report-roster-person{border:1px solid #bfd3df;background:#f5f9fc;border-radius:12px;padding:12px;min-width:0}
      .monthly-report .report-roster-person>summary{cursor:pointer;display:block;font-size:15px;color:#173957;overflow-wrap:anywhere}
      .monthly-report .report-roster-person>summary>strong{font-size:16px;display:inline}
      .monthly-report .report-roster-person>summary>span{display:block;font-size:11px;color:#176478;margin:4px 0}
      .monthly-report .report-roster-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(58px,1fr));gap:5px;margin-top:8px}
      .monthly-report .report-roster-stats span{background:#e2eff3;border-radius:7px;padding:6px;text-align:center;min-width:0}
      .monthly-report .report-roster-stats b,.monthly-report .report-roster-stats small{display:block;font-size:13px}
      .monthly-report .report-roster-stats small{font-size:11px}
      .monthly-report .report-roster-actions{display:flex;gap:6px;flex-wrap:wrap}
      .monthly-report .report-roster-actions button{font-size:12px!important;min-height:36px!important;padding:7px!important}
      .monthly-report [data-report-selection][hidden]{display:none!important}

      .monthly-report nav[aria-label="Rapor türü"]{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}
      .monthly-report nav[aria-label="Rapor türü"][hidden]{display:none!important}
      .monthly-report nav[aria-label="Rapor türü"] button{font-size:13px!important;line-height:1.25!important;min-height:38px!important;padding:7px 9px!important;min-width:0!important;width:100%!important;overflow-wrap:anywhere}
      .monthly-report button[data-view=group]{background:#6b4396!important;color:white!important;-webkit-text-fill-color:white!important}
      .monthly-report .ra-card[data-report-section] > :is(h3,h4,summary){background:var(--report-color,#285374)!important;color:white!important;-webkit-text-fill-color:white!important;border-radius:8px;padding:7px 10px!important;font-size:15px!important;line-height:1.35!important;overflow-wrap:anywhere}
      .monthly-report [data-report-section=overview]{--report-color:#245478}
      .monthly-report [data-report-section=contribution]{--report-color:#147269}
      .monthly-report [data-report-section=stability]{--report-color:#67458c}
      .monthly-report [data-report-section=keeper]{--report-color:#285d91}
      .monthly-report [data-report-section=results]{--report-color:#a04f29}
      .monthly-report [data-report-section=partners]{--report-color:#316b76}
      .monthly-report [data-report-section=comeback]{--report-color:#79558b}
      .monthly-report [data-report-section=players]{--report-color:#365a85}
      .monthly-report [data-report-section=performance]{--report-color:#78562c}
      .monthly-report .special-hub-nav button{background:var(--soft,#e4eef4)!important;color:var(--ink,#21435d)!important;-webkit-text-fill-color:var(--ink,#21435d)!important}
      .monthly-report .special-hub-nav button[aria-pressed=true]{background:var(--ink,#176d78)!important;color:white!important;-webkit-text-fill-color:white!important}
      .special-hub-nav button:nth-child(8n+1){--soft:#dceef6;--ink:#205579}
      .special-hub-nav button:nth-child(8n+2){--soft:#e8e1f5;--ink:#60408b}
      .special-hub-nav button:nth-child(8n+3){--soft:#d8eee7;--ink:#17674f}
      .special-hub-nav button:nth-child(8n+4){--soft:#f7e7d7;--ink:#884a21}
      .special-hub-nav button:nth-child(8n+5){--soft:#f4dfeb;--ink:#844068}
      .special-hub-nav button:nth-child(8n+6){--soft:#dce9fa;--ink:#294e89}
      .special-hub-nav button:nth-child(8n+7){--soft:#d6eeef;--ink:#226168}
      .special-hub-nav button:nth-child(8n+8){--soft:#e8e8d7;--ink:#55572c}
    `;dialog.append(reportPalette);
    const sharing=installReportSharing(body,{content:out,title:()=>view==='selected'?'SEÇİLİ OYUNCULAR RAPORU':view==='group'?'TÜM OYUNCULAR RAPORU':allSeason?(view==='team'?'SEZON GENEL RAPORU':'OYUNCU SEZON RAPORU'):view==='team'?'GENEL RAPOR':'AYLIK OYUNCU RAPORU',subtitle:()=> (allSeason?'Sezonun tamamı':monthLabel(month.value))+' · '+season+(view==='player'?' · '+(player?players[0]?.full_name:players.find(p=>p.id===picker.value)?.full_name||''):''),status});
    dialog.addEventListener('close',sharing.destroy,{once:true});
    const forPlayer=(rows,id)=>player?rows:playerGames(rows,id);
    const refresh=document.createElement('button');refresh.type='button';refresh.textContent='GÜNCEL VERİLERİ YENİLE';refresh.className='report-refresh';body.querySelector('[data-report]').before(refresh);
    refresh.onclick=async()=>{if(refresh.disabled)return;refresh.disabled=true;status.textContent='Güncel kadro ve maç kayıtları yükleniyor…';try{const next=await load();if(!dialog.open)return;({games,players,teamMonths={},overview=null,goalLinks=null,special=null}=next);allPlayers=players.slice();const ids=selection?.update(allPlayers)??null;syncSelection(ids);if(view==='selected'&&!ids)view='group';const selected=month.value,available=[...new Set(games.map(monthKey))].filter(key=>/^\d{4}-\d{2}$/.test(key)).sort().reverse();months=available;body.querySelector('[data-month-mode]').disabled=!available.length;month.replaceChildren(...available.map(key=>new Option(monthLabel(key),key)));if(available.includes(selected))month.value=selected;if(!available.length){month.add(new Option('Aylık maç kaydı yok',''));allSeason=true;}month.disabled=!available.length;render();status.textContent='Güncel kadro ve kayıtlarla yenilendi.';}catch(error){status.textContent='Yenilenemedi. '+error.message;}finally{refresh.disabled=false;}};
    function extraReports(current,p=null){
      const ordered=current.slice().sort((a,b)=>String(a.match_date).localeCompare(String(b.match_date))||String(a.id).localeCompare(String(b.id)));
      const roster=p?[p]:allPlayers;
      const played=(g,id)=>forPlayer([g],id)[0]?.status==='OYNADI';
      const rows=roster.map(person=>{
        const matches=ordered.filter(g=>played(g,person.id)).map(g=>({...g,...(g.player_entries||[]).find(e=>e.player_id===person.id)}));
        const rated=matches.filter(g=>number(g.points)!==null&&number(g.points)>=0&&number(g.points)<=10);
        return {p:person,matches,rated};
      });
      const avg=rs=>rs.length?rs.reduce((n,g)=>n+number(g.points),0)/rs.length:null;
      const detail=(title,body)=>'<details class="ra-card extra-report-card" data-scout-section="special"><summary>'+esc(title)+'</summary>'+body+'</details>';
      const lines=items=>'<div class="player-special-lines">'+items.map(([label,value])=>'<div><span>'+esc(label)+'</span><b>'+esc(value)+'</b></div>').join('')+'</div>';
      const date=s=>/^\d{4}-\d{2}-\d{2}/.test(String(s))?String(s).slice(0,10).split('-').reverse().join('.'):'—';
      const day=s=>/^\d{4}-\d{2}-\d{2}/.test(String(s))?Date.parse(String(s).slice(0,10)+'T00:00:00Z')/86400000:null;
      const intervals=rows.map(r=>{const short=[],rest=[];r.matches.forEach((g,i)=>{if(!i)return;const a=day(r.matches[i-1].match_date),b=day(g.match_date);if(a===null||b===null||b<=a)return;(b-a<=3?short:rest).push(g);});return {name:r.p.full_name,short,rest};});
      const intervalText=intervals.map(r=>[r.name,r.short.length+' kısa aralık · '+display(avg(r.short.filter(g=>number(g.points)!==null)))+' ort. puan / '+r.rest.length+' diğer maç · '+display(avg(r.rest.filter(g=>number(g.points)!==null)))+' puan']);
      const forms=rows.map(r=>{
        const last=r.rated.slice(-5),values=last.map(g=>number(g.points));
        const points=values.map((v,i)=>[12+i*76/Math.max(1,values.length-1),48-v*4]);
        const graph=points.length?'<svg viewBox="0 0 100 56" role="img" aria-label="'+esc('Puanlar '+values.join(', '))+'" style="width:100%;max-width:180px;height:50px"><polyline fill="none" stroke="#14768a" stroke-width="2" points="'+points.map(v=>v.join(',')).join(' ')+'"/>'+points.map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="2.5" fill="#164c71"/>').join('')+'</svg>':'';
        return '<div class="player-special-lines"><strong>'+esc(r.p.full_name)+'</strong>'+graph+'<p>'+esc(values.map(display).join(' → ')||'Puan kaydı yok')+'</p><p>'+esc(last.map(g=>display(number(g.goals))+' gol / '+display(number(g.assists))+' asist').join(' · '))+'</p></div>';
      }).join('');
      const impact=rows.map(r=>{
        const yes=ordered.filter(g=>played(g,r.p.id)),no=ordered.filter(g=>forPlayer([g],r.p.id)[0]?.status==='OYNAMADI');
        const rate=rs=>{const valid=rs.filter(g=>number(g.our_score)!==null&&number(g.opponent_score)!==null);return valid.length?'%'+display(100*valid.filter(g=>number(g.our_score)>number(g.opponent_score)).length/valid.length)+' · '+valid.length+' skorlu maç':'Veri yok';};
        return [r.p.full_name,'Oynadı '+rate(yes)+' / doğrulanmış yok '+rate(no)];
      });
      const improved=rows.filter(r=>r.rated.length>=4).map(r=>{const mid=Math.floor(r.rated.length/2),first=avg(r.rated.slice(0,mid)),last=avg(r.rated.slice(mid));return [r.p.full_name,last-first,display(first)+' → '+display(last)];}).filter(r=>r[1]>0).sort((a,b)=>b[1]-a[1]);
      const keeperRows=rows.filter(r=>r.p.keeper).map(r=>{
        let streak=0,best=0;for(const g of r.matches){const conceded=number(g.goals_conceded);streak=conceded===0?streak+1:0;best=Math.max(best,streak);}
        const known=r.matches.map(g=>number(g.goals_conceded)).filter(v=>v!==null);
        const months=new Map();for(const g of r.matches){const k=String(g.match_date||'').slice(0,7),v=number(g.goals_conceded);if(/^\d{4}-\d{2}$/.test(k)&&v!==null){const a=months.get(k)||[];a.push(v);months.set(k,a);}}
        const bestMonth=[...months].filter(([,a])=>a.length>=2).map(([k,a])=>[k,a.reduce((x,y)=>x+y,0)/a.length]).sort((a,b)=>a[1]-b[1])[0];
        return [r.p.full_name,known.length?'En uzun gol yememe serisi '+best+' maç · '+display(known.reduce((a,b)=>a+b,0)/known.length)+' gol/maç'+(bestMonth?' · En düşük aylık ortalama '+bestMonth[0]+': '+display(bestMonth[1]):''):'Yenilen gol kaydı yok'];
      });
      const links=new Map();
      for(const g of ordered)for(const l of goalLinks?.[g.id]||[]){if(p&&l.scorer_id!==p.id&&l.assist_id!==p.id)continue;const key=l.scorer_id+'|'+l.assist_id;const row=links.get(key)||{s:l.scorer_id,a:l.assist_id,count:0};row.count+=number(l.count)||0;links.set(key,row);}
      const name=id=>allPlayers.find(x=>x.id===id)?.full_name||'Eski oyuncu';
      const partners=[...links.values()].sort((a,b)=>b.count-a.count).map(l=>[name(l.a)+' → '+name(l.s),l.count+' gol']);
      return '<section class="extra-reports"><h3>EK PERFORMANS RAPORLARI</h3>'+
        detail('MAÇ ARALIĞI PERFORMANSI','<p>Önceki oynadığı maça göre 3 gün veya daha kısa arayla oynanan maçlar. İlk maçın öncesi bilinmiyor.</p>'+lines(intervalText))+
        detail('SON 5 MAÇ FORMU',forms||'<p>Puan kaydı yok.</p>')+
        detail('SONUÇ BELİRLEYEN KATKILAR','<p>Gol sırası ve maç anındaki skor kaydı gerekir. Mevcut gol–asist toplamlarıyla galibiyet golü belirlenemez.</p>')+
        detail('KALECİ DAYANIKLILIK RAPORU',keeperRows.length?lines(keeperRows):'<p>Bu seçimde kaleci kaydı yok.</p>')+
        detail('KATILIM ETKİSİ','<p>Galibiyet oranları yalnız skoru ve katılımı doğrulanan maçlardan hesaplanır.</p>'+lines(impact))+
        detail('SEZONUN SÜRPRİZ OYUNCUSU','<p>En az 4 puanlı maçın ilk ve ikinci yarısındaki ortalama farkı.</p>'+(improved.length?lines(improved.map(([name,d,v])=>[name,v+' · '+(d>0?'+':'')+display(d)])):'<p>Yeterli puanlı maç veya artış kaydı yok.</p>'))+
        detail('GOL ORTAKLIĞI SIRALAMASI',partners.length?lines(partners):'<p>Kaydedilmiş gol–asist eşleşmesi yok.</p>')+'</section>';
    }
    function playerSpecial(p,current,isSeason){
      if(!p)return '';
      const played=forPlayer(current,p.id).filter(g=>g.status==='OYNADI');
      const sum=(rows,key)=>rows.length&&rows.every(g=>number(g[key])!==null)?rows.reduce((a,g)=>a+number(g[key]),0):null;
      const average=(rows,key)=>{const v=rows.map(g=>number(g[key])).filter(v=>v!==null);return v.length?v.reduce((a,b)=>a+b,0)/v.length:null;};
      const detail=(title,body)=>'<details class="ra-card player-special-detail"><summary>'+esc(title)+'</summary>'+body+'</details>';
      const lines=rows=>'<div class="player-special-lines">'+rows.map(([label,value])=>'<div><span>'+esc(label)+'</span><b>'+esc(value??'—')+'</b></div>').join('')+'</div>';
      const opponents=new Map();
      played.forEach(g=>{const name=String(g.opponent||'').trim();if(!name)return;if(!opponents.has(name))opponents.set(name,[]);opponents.get(name).push(g);});
      const opp=[...opponents].sort((a,b)=>b[1].length-a[1].length).map(([name,rs])=>[name,rs.length+' maç · '+display(sum(rs,'goals'))+' gol · '+display(sum(rs,'assists'))+' asist · '+display(average(rs,'points'))+' puan']);
      const scored=played.filter(g=>number(g.our_score)!==null&&number(g.opponent_score)!==null);
      const resultRows=[['Galibiyet',g=>number(g.our_score)>number(g.opponent_score)],['Beraberlik',g=>number(g.our_score)===number(g.opponent_score)],['Mağlubiyet',g=>number(g.our_score)<number(g.opponent_score)]].map(([label,test])=>{const rs=scored.filter(test);return [label,rs.length+' maç · '+display(average(rs,'points'))+' ort. puan'];});
      const teamScored=current.filter(g=>number(g.our_score)!==null),teamGoals=teamScored.length?sum(teamScored,'our_score'):null,goals=sum(played,'goals');
      const share=teamGoals>0&&goals!==null&&teamScored.length===current.length&&played.every(g=>number(g.goals)!==null)?Math.round(10000*goals/teamGoals)/100:null;
      const pairs=new Map();
      for(const g of current)for(const l of goalLinks?.[g.id]||[]){if(l.scorer_id!==p.id&&l.assist_id!==p.id)continue;const other=l.scorer_id===p.id?l.assist_id:l.scorer_id;const name=allPlayers.find(x=>x.id===other)?.full_name||'Eski oyuncu';const label=(l.scorer_id===p.id?'Asisti yapan · ':'Golü atan · ')+name;pairs.set(label,(pairs.get(label)||0)+(number(l.count)||0));}
      const mates=new Map();
      for(const g of played)for(const entry of g.player_entries||[]){if(entry.player_id===p.id)continue;const name=allPlayers.find(x=>x.id===entry.player_id)?.full_name;if(name)mates.set(name,(mates.get(name)||0)+1);}
      const records=isSeason?(special?.records||[]):[];
      const recordRows=[['goals','Gol'],['assists','Asist'],['matches','Maç'],['man_of_match','Maçın adamı']].map(([key,label])=>{
        const prior=records.filter(r=>r.metric===key&&String(r.season)!==String(season)&&number(r.value)!==null).sort((a,b)=>number(b.value)-number(a.value))[0],value=number(p.season_stats?.[key]);
        return [label,!prior||value===null?'Veri yok':value>number(prior.value)?'Rekor geçildi':value===number(prior.value)?'Rekor eşitlendi':display(number(prior.value)-value+1)+' daha gerekli'];
      });
      const teamMatches=number(special?.team_matches);
      const projection=isSeason&&teamMatches>0?[['Maç',number(p.season_stats?.matches)],['Gol',number(p.season_stats?.goals)],['Asist',number(p.season_stats?.assists)]].map(([label,v])=>[label,v===null?'—':display(Math.round(v/teamMatches*(teamMatches+5)*10)/10)]):[];
      return '<section class="player-special-reports"><h3>ÖZEL OYUNCU ANALİZLERİ</h3>'+
        detail('RAKİBE GÖRE PERFORMANS',opp.length?lines(opp):'<p>Rakip bazında maç kaydı yok.</p>')+
        detail('GALİBİYET / MAĞLUBİYET ANALİZİ',lines(resultRows))+
        detail('TAKIMA GOL KATKI PAYIM',lines([['Takım golleri içindeki payım',share===null?'Veri eksik':'%'+display(share)],['Golüm',display(goals)],['Takımın golü',display(teamGoals)]]))+
        detail('GOL / ASİST ORTAKLIKLARIM',pairs.size?lines([...pairs].sort((a,b)=>b[1]-a[1]).map(([k,v])=>[k,v+' gol'])):'<p>Doğrulanmış gol–asist eşleşmesi yok.</p>')+
        detail('BİRLİKTE OYNADIĞIM OYUNCULAR',mates.size?lines([...mates].sort((a,b)=>b[1]-a[1]).map(([k,v])=>[k,v+' ortak maç'])):'<p>Ortak maç kaydı yok.</p>')+
        detail('REKORA KALAN',isSeason?lines(recordRows):'<p>Rekor karşılaştırması için Sezon Geneli seç.</p>')+
        detail('SEZON SONU TAHMİNİ',projection.length?'<p>Mevcut hızla 5 takım maçı sonrası yaklaşık toplam. Kesin sonuç değildir.</p>'+lines(projection):'<p>Sezon geneli ve takım maç sayısı gerekli.</p>')+'</section>';
    }
    function decoratePlayerHeadings(root,p,current,isSeason){
      if(root&&p&&!root.querySelector('.player-special-reports'))root.insertAdjacentHTML('beforeend',playerSpecial(p,current,isSeason)+extraReports(current,p));
      if(!root||root.querySelector(':scope > [data-player-heading-tools]'))return;
      const details=[...root.querySelectorAll('details')];
      const tools=document.createElement('div');tools.dataset.playerHeadingTools='';tools.className='report-heading-tools';
      tools.innerHTML='<strong>OYUNCUNUN TÜM RAPOR BAŞLIKLARI</strong><p>Başlığa dokunarak ayrıntısını açabilirsin.</p><div><button type="button" data-head-open>TÜMÜNÜ AÇ</button><button type="button" data-head-close>AYRINTILARI KAPAT</button></div>';
      const headings=[...root.querySelectorAll('h3, summary')].filter(h=>!h.parentElement.closest('summary')&&!h.closest('[data-player-heading-tools]')&&(!h.parentElement.parentElement?.closest('details')||h.parentElement.tagName==='DETAILS'&& !h.parentElement.parentElement.closest('details')));
      const index=document.createElement('div');index.className='report-heading-index';
      headings.forEach(h=>{const label=h.textContent.trim().split(/\s+/).join(' ');if(!label||label.length>90)return;const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=()=>{if(h.parentElement.tagName==='DETAILS')h.parentElement.open=true;h.scrollIntoView({block:'nearest',behavior:'smooth'});};index.append(b);});
      tools.append(index);
      tools.querySelector('[data-head-open]').onclick=()=>details.forEach(d=>d.open=true);
      tools.querySelector('[data-head-close]').onclick=()=>details.forEach(d=>d.open=false);
      root.prepend(tools);
    }
    function groupReport(current,previous,isSeason){
      const ids=selection?.get(),roster=view==='selected'?allPlayers.filter(p=>ids?.has(p.id)):allPlayers;
      const wrap=document.createElement('section');wrap.className='report-player-browser report-roster-cards';
      out.replaceChildren(wrap);
      wrap.innerHTML='<h3>'+(view==='selected'?'SEÇTİĞİM OYUNCULAR':'TÜM OYUNCULARIN RAPORLARI')+'</h3><p>'+roster.length+' oyuncu · Her oyuncunun özeti aşağıda. Ayrıntılar için kartı aç.</p>'+
        (roster.length?'<div class="report-roster-actions"><button type="button" data-roster-open>TÜM AYRINTILARI AÇ</button><button type="button" data-roster-close>AYRINTILARI KAPAT</button></div>':'<p>Yukarıdan oyuncuları işaretleyip seçimi uygula.</p>')+
        roster.map(p=>{
          const now=forPlayer(current,p.id),cur=playerMonth(now);
          return '<details class="report-roster-person" data-roster-id="'+esc(p.id)+'"><summary><strong>'+esc(p.full_name)+'</strong><span>'+esc(p.keeper?'KALECİ':p.position||'OYUNCU')+'</span><div class="report-roster-stats">'+[['Maç',cur.played],['Gol',cur.goals],['Asist',cur.assists],['Ort. puan',cur.avg],...(p.keeper?[['Yediği gol',cur.against]]:[])].map(([label,value])=>'<span><b>'+display(value)+'</b><small>'+label+'</small></span>').join('')+'</div></summary><div data-roster-detail></div></details>';
        }).join('');
      function fill(node){
        if(!node.open)return;
        const target=node.querySelector('[data-roster-detail]');if(target.dataset.ready)return;
        const p=roster.find(p=>String(p.id)===node.dataset.rosterId);if(!p)return;
        const now=forPlayer(current,p.id),prev=forPlayer(previous,p.id);
        target.innerHTML=personalAnalytics(now,prev,isSeason?teamTotals(current):teamMonth(current),p.keeper,{history:forPlayer(games,p.id),month:isSeason?null:month.value,players:[p],overview});
        decoratePlayerHeadings(target,p,current,isSeason);
        target.dataset.ready='1';
      }
      const cards=[...wrap.querySelectorAll('[data-roster-id]')];
      cards.forEach(node=>node.addEventListener('toggle',()=>fill(node)));
      wrap.querySelector('[data-roster-open]')?.addEventListener('click',()=>cards.forEach(node=>{node.open=true;fill(node);}));
      wrap.querySelector('[data-roster-close]')?.addEventListener('click',()=>cards.forEach(node=>node.open=false));
    }
    function renderContent(){
      sharing.invalidate();status.textContent='';allButton.setAttribute('aria-pressed',String(allSeason));
      if(allSeason){renderSeason();return;}
      const key=month.value,d=new Date(key+'-01T00:00:00Z');
      d.setUTCMonth(d.getUTCMonth()-1);
      const previousKey=d.toISOString().slice(0,7),labels=['Gösterge',monthLabel(previousKey),monthLabel(key)];
      const prev=games.filter(g=>monthKey(g)===previousKey),now=games.filter(g=>monthKey(g)===key);
      if(picker){const selected=picker.value,ordered=players.slice().sort((a,b)=>{const pa=playerMonth(forPlayer(now,a.id)),pb=playerMonth(forPlayer(now,b.id));return Number(pb.played>0)-Number(pa.played>0)||(pb.avg??-1)-(pa.avg??-1);});picker.replaceChildren(...ordered.map(p=>new Option(p.full_name,p.id)));if(picker.dataset.userChosen&&ordered.some(p=>p.id===selected))picker.value=selected;}
      body.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===view)));
      const playerLabel=body.querySelector('[data-player-label]');
      if(playerLabel)playerLabel.hidden=view!=='player';
      if(view==='group'||view==='selected'){groupReport(now,prev,false);return;}
      if(view==='team'){
        const old=teamMonth(prev),cur=teamMonth(now);
        const leaders=players.map(p=>({name:p.full_name,stats:playerMonth(forPlayer(now,p.id))}));
        const top=(key,unit)=>{
          const value=Math.max(0,...leaders.map(p=>p.stats[key]??0));
          return value?leaders.filter(p=>p.stats[key]===value).map(p=>p.name).join(', ')+' · '+display(value)+' '+unit:'—';
        };
        const totals=[['Maç',cur.matches],['Galibiyet',cur.wins],['Beraberlik',cur.draws],['Mağlubiyet',cur.losses],['Atılan gol',cur.goals],['Yenilen gol',cur.against]];
        const summary=cur.scored?'Bu ay skoru kayıtlı '+cur.scored+' maçta maç başına '+display(cur.goalsRate)+' gol attık, '+display(cur.againstRate)+' gol yedik. Galibiyet oranımız %'+display(cur.winRate)+'.':'Bu ay henüz skor kaydı yok.';
        const changes=old.scored&&cur.scored?[
          change('Galibiyet oranı (%)',old.winRate,cur.winRate),
          change('Maç başına atılan gol',old.goalsRate,cur.goalsRate),
          change('Maç başına yenilen gol',old.againstRate,cur.againstRate)
        ]:['Önceki ayla karşılaştırmak için iki ayın da skor kaydı gerekiyor.'];
        const focus=!cur.scored?'Maç skorlarını kaydetmek':
          old.scored&&cur.againstRate>old.againstRate?'Yenilen golü azaltmak':
          old.scored&&cur.goalsRate<old.goalsRate?'Maç başına golü artırmak':
          cur.againstRate>cur.goalsRate?'Gol farkını iyileştirmek':'Gol katkısını ve savunma dengesini sürdürmek';
        out.innerHTML=managementAnalytics(now,prev,players,shareMetric,{history:games,month:key,overview,allPlayers,goalLinks,canEdit:canEditGoalLinks})+extraReports(now)+'<details class="ra-card"><summary>AYLIK TAKIM ÖZETİ VE MAÇLAR</summary><section aria-label="Takım Özeti"><p class="monthly-period">'+esc(monthLabel(previousKey))+' ile karşılaştırma</p>'+
          '<dl class="monthly-totals">'+totals.map(([label,value])=>'<div><dt>'+esc(label)+'</dt><dd>'+display(value)+'</dd></div>').join('')+'</dl>'+
          '<div class="monthly-metrics">'+
          metricCard('Galibiyet oranı',old.winRate,cur.winRate,{suffix:'%'})+
          metricCard('Maç başına atılan gol',old.goalsRate,cur.goalsRate)+
          metricCard('Maç başına yenilen gol',old.againstRate,cur.againstRate,{lowerIsBetter:true})+'</div>'+
          reportCard('Aylık Takım Yorumu','<p>'+esc(summary)+'</p>'+remarks(changes))+
          reportCard('Ayın Öne Çıkanları',table(['Kategori','Oyuncu'],[['Gol lideri',top('goals','gol')],['Asist lideri',top('assists','asist')],['Maçın Adamı',top('awards','kez')]]))+
          reportCard('Gelecek Ayın Odağı','<strong>'+esc(focus)+'</strong>')+
          '<details class="monthly-example"><summary>Maç Sonuçları</summary>'+table(['Tarih','Rakip','Skor'],now.map(g=>[formatDate(g.match_date),g.opponent,number(g.our_score)===null||number(g.opponent_score)===null?'—':display(number(g.our_score))+'–'+display(number(g.opponent_score))]))+'</details></section></details>';
        out.querySelectorAll('[data-share-metric]').forEach(button=>button.onclick=()=>{shareMetric=button.dataset.shareMetric;render();});
        return;
      }
      if(!player&&!picker.value){out.textContent='Oyuncu bulunamadı.';return;}
      const id=picker?.value,oldGames=forPlayer(prev,id),newGames=forPlayer(now,id),old=playerMonth(oldGames),cur=playerMonth(newGames);
      const keeper=player?players[0]?.keeper:players.find(p=>p.id===id)?.keeper;
      const metrics=[['Oynadığı kayıtlı maç','played'],['Gol','goals'],['Asist','assists'],['Ortalama puan','avg'],['Maçın Adamı','awards']];
      if(keeper)metrics.push(['Yediği gol','against']);
      const data=compare(old,cur,metrics);
      data.push(['Puan girilen maç',old.rated+'/'+old.played,cur.rated+'/'+cur.played],['Maç başına gol',display(old.rate('goals')),display(cur.rate('goals'))],['Maç başına asist',display(old.rate('assists')),display(cur.rate('assists'))]);
      const enoughMatches=old.played>=2&&cur.played>=2, enoughRatings=old.rated>=2&&cur.rated>=2;
      const comments=[
        prev.length?change('Kayıtlı maç katılımı',old.played,cur.played):'Önceki ayın maç kaydı yok.',
        enoughMatches?change(keeper?'Maç başına yediği gol':'Maç başına gol',old.rate(keeper?'goals_conceded':'goals'),cur.rate(keeper?'goals_conceded':'goals')):'',
        enoughMatches?change('Maç başına asist',old.rate('assists'),cur.rate('assists')):'',
        old.rated>=2&&cur.rated>=2?change('Ortalama puan',old.avg,cur.avg):'Puan eğilimi için iki ayda da en az iki puanlı maç gerekir.',
        cur.rated?cur.ratingsAbove+' / '+cur.rated+' puanlı maçta 8 ve üzeri puan.':'Bu ay puan kaydı yok.',
        cur.rated>=2?'Bu ay puan aralığı '+display(cur.min)+'–'+display(number(cur.best.points))+'.':''
      ].filter(Boolean);
      const played=newGames.filter(g=>g.status==='OYNADI');
      const best=cur.best||played.find(g=>award(g.man_of_match)>0);
      const bestHtml=best?'<strong>'+esc(formatDate(best.match_date))+' · '+esc(best.opponent)+'</strong><p>'+
        display(number(best.goals))+' gol · '+display(number(best.assists))+' asist · '+display(number(best.points))+' puan'+
        (keeper?' · '+display(number(best.goals_conceded))+' yediği gol':'')+'</p>'+
        (award(best.man_of_match)>0?'<span class="monthly-award">Maçın Adamı</span>':''):'<p>Öne çıkarmak için puan veya Maçın Adamı kaydı yok.</p>';
      const contribution=[cur.goals==null?'':display(cur.goals)+' gol',cur.assists==null?'':display(cur.assists)+' asist'].filter(Boolean);
      const intro='Bu ay '+cur.played+' kayıtlı maçta oynadın.'+
        (contribution.length?' Bu ayın maç kartlarında '+contribution.join(' ve ')+' kayıtlı.':'');
      out.innerHTML=personalAnalytics(newGames,oldGames,player?teamMonths[key]:teamTotals(now),keeper,{history:forPlayer(games,id),month:key,players:player?players:players.filter(p=>p.id===id),overview})+'<details class="ra-card"><summary>AYLIK GELİŞİM AYRINTILARI</summary><div class="monthly-metrics">'+
        metricCard(keeper?'Maç başına yediği gol':'Maç başına gol',enoughMatches?old.rate(keeper?'goals_conceded':'goals'):null,cur.rate(keeper?'goals_conceded':'goals'))+
        metricCard('Ortalama puan',enoughRatings?old.avg:null,cur.avg)+
        metricCard('Maç başına asist',enoughMatches?old.rate('assists'):null,cur.rate('assists'))+'</div>'+
        reportCard('Aylık Yorum','<p>'+esc(intro)+'</p>'+remarks(comments))+
        reportCard('Öne Çıkan Maç',bestHtml)+
        reportCard('Gelecek Ayın Odağı','<p>'+esc(playerFocus(old,cur,keeper))+'</p>')+
        '<h3>Aylar Arası Karşılaştırma</h3>'+table(labels,data)+
        '<p>Katılım sayısı maç kartlarındaki oyuncu kayıtlarına dayanır. Eksik kayıtlar kaçırılan maç olarak sayılmaz. Maçın Adamı sütununda çizgi, maç kartında ödül kaydı bulunmadığını gösterir.</p><h3>Maç Maç Performans</h3>'+
        (played.length?table(['Tarih','Rakip','Skor','Gol','Asist','Puan','Maçın Adamı',...(keeper?['Yediği gol']:[])],played.map(g=>[formatDate(g.match_date),g.opponent,display(number(g.our_score))+'–'+display(number(g.opponent_score)),display(number(g.goals)),display(number(g.assists)),display(number(g.points)),award(g.man_of_match)>0?'Evet':'—',...(keeper?[display(number(g.goals_conceded))]:[])])):'<p>Bu ay oyuncu performans kaydı yok.</p>')+'</details>';
    }

    function seasonPersonalTotals(){const values=Object.values(teamMonths);return values.length?{games:values.reduce((s,v)=>s+Number(v.games||0),0),goals:values.every(v=>number(v.goals)!==null)?values.reduce((s,v)=>s+Number(v.goals),0):null,assists:values.every(v=>number(v.assists)!==null)?values.reduce((s,v)=>s+Number(v.assists),0):null,assists_complete:values.every(v=>v.assists_complete)}:null;}
    function renderSeason(){
      if(picker){const selected=picker.value;picker.replaceChildren(...players.map(p=>new Option(p.full_name,p.id)));if(players.some(p=>p.id===selected))picker.value=selected;}
      body.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===view)));
      const playerLabel=body.querySelector('[data-player-label]');if(playerLabel)playerLabel.hidden=view!=='player';
      const heading='<h3>'+esc(season)+' · SEZONUN GENEL RAPORU</h3>';
      const note='<p class="report-season-note">Sezon toplamları takım listesindeki güncel kayıtlardır. Katkı, istikrar, birlikte oynama ve maç yorumları kayıtlı maç kartlarına dayanır; eksik geçmiş kayıtlar tahmin edilmez.</p>';
      if(view==='group'||view==='selected'){groupReport(games,[],true);return;}
      if(view==='team'){
        const cur=teamMonth(games),total=overview||{};
        const totals=[['Maç',total.matches??cur.matches],['Galibiyet',total.wins??cur.wins],['Beraberlik',total.draws??cur.draws],['Mağlubiyet',total.losses??cur.losses],['Atılan gol',total.goals??cur.goals],['Yenilen gol',total.conceded??cur.against]];
        const monthRows=months.map(key=>{const m=teamMonth(games.filter(g=>monthKey(g)===key));return[monthLabel(key),m.matches,m.wins,m.draws,m.losses,display(m.goals),display(m.against)];});
        out.innerHTML=heading+'<dl class="monthly-totals">'+totals.map(([label,value])=>'<div><dt>'+esc(label)+'</dt><dd>'+display(value)+'</dd></div>').join('')+'</dl>'+note+
          specialAnalyses({season,players:allPlayers,games,goalLinks,special,overview})+extraReports(games)+managementAnalytics(games,[],players,shareMetric,{history:games,month:null,overview,allPlayers,goalLinks,canEdit:canEditGoalLinks,specialGoalLinks:true})+
          reportCard('Ay Ay Takım Durumu',monthRows.length?table(['Ay','Kayıtlı maç','G','B','M','Gol','Yenilen'],monthRows):'<p>Aylık maç kartı yok.</p>')+
          reportCard('Sezonun Bütün Maçları',games.length?table(['Tarih','Rakip','Skor'],games.map(g=>[formatDate(g.match_date),g.opponent,number(g.our_score)===null||number(g.opponent_score)===null?'—':display(number(g.our_score))+'–'+display(number(g.opponent_score))])):'<p>Maç kartı yok.</p>');
        out.querySelectorAll('[data-share-metric]').forEach(b=>b.onclick=()=>{shareMetric=b.dataset.shareMetric;render();});return;
      }
      const chosen=player?players[0]:players.find(p=>p.id===picker.value);
      if(!chosen){out.textContent='Oyuncu bulunamadı.';return;}
      const id=chosen.id,history=forPlayer(games,id),stats=playerMonth(history),played=history.filter(g=>g.status==='OYNADI');
      const monthRows=months.map(key=>{const m=playerMonth(history.filter(g=>monthKey(g)===key));return[monthLabel(key),m.played,display(m.goals),display(m.assists),display(m.avg),display(m.awards),...(chosen.keeper?[display(m.against)]:[])];});
      const rated=history.filter(g=>g.status==='OYNADI'&&number(g.points)!==null);
      const mid=Math.floor(rated.length/2),ordered=rated.slice().sort((a,b)=>String(a.match_date).localeCompare(String(b.match_date)));
      const avg=rows=>rows.length?rows.reduce((n,g)=>n+number(g.points),0)/rows.length:null;
      const earlier=ordered.slice(0,mid),later=ordered.slice(mid),trend=earlier.length>=2&&later.length>=2?change('Puanlı maçların ilk ve ikinci yarısında ortalama puan',avg(earlier),avg(later)):'Gelişim karşılaştırması için en az 4 puanlı maç gerekiyor.';
      out.innerHTML=heading+'<h4>'+esc(chosen.full_name)+'</h4>'+note+personalAnalytics(history,[],player?seasonPersonalTotals():teamTotals(games),chosen.keeper,{history,month:null,players:[chosen],overview})+
       reportCard('Sezon Değerlendirmesi','<p>Bu sezonun maç kartlarında '+stats.played+' katılım, '+stats.rated+' puanlı maç kayıtlı.</p><p>'+esc(trend)+'</p>')+
       reportCard('Ay Ay Oyuncu Gelişimi',monthRows.length?table(['Ay','Kayıtlı maç','Gol','Asist','Ort. puan','Maçın adamı',...(chosen.keeper?['Yediği gol']:[])],monthRows):'<p>Aylık maç kartı yok.</p>')+
       reportCard('Sezonun Bütün Oyuncu Maçları',played.length?table(['Tarih','Rakip','Gol','Asist','Puan','Maçın adamı',...(chosen.keeper?['Yediği gol']:[])],played.map(g=>[formatDate(g.match_date),g.opponent,display(number(g.goals)),display(number(g.assists)),display(number(g.points)),award(g.man_of_match)>0?'Evet':'—',...(chosen.keeper?[display(number(g.goals_conceded))]:[])])):'<p>Kayıtlı oyuncu maç kartı yok.</p>');
    }

    let section=initialRoute?.section||'overview',specialChoice=0;
    const sectionNames={special:'ÖZEL ANALİZLER',overview:'GENEL ÖZET',contribution:'KATKI DAĞILIMI',stability:'İSTİKRAR',keeper:'KALECİLER',results:'GALİBİYET / MAĞLUBİYET',partners:'BİRLİKTE OYNAMA',comeback:'GERİ DÖNÜŞ',players:'OYUNCULAR',performance:'PERFORMANS KARNESİ',chemistry:'UYUM HARİTASI',alternatives:'ALTERNATİF KADRO',dependency:'KADROYA BAĞIMLILIK',goal_links:'GOL / ASİST ORTAKLIĞI',opponents:'RAKİP DOSYASI',all:'TÜMÜNÜ GÖSTER'};
    const sections=document.createElement('nav');sections.className='report-section-tabs';sections.setAttribute('aria-label','Rapor bölümleri');out.before(sections);
    const sectionStyle=document.createElement('style');sectionStyle.textContent='.monthly-report .report-section-tabs{display:grid!important;grid-template-columns:minmax(0,1fr)!important;gap:8px!important;margin:16px 0!important;width:100%;box-sizing:border-box}.monthly-report .report-section-tabs button{display:block!important;width:100%!important;min-width:0!important;min-height:48px!important;margin:0!important;padding:13px 16px!important;background:#e8eff8!important;color:#173957!important;-webkit-text-fill-color:#173957!important;border:1px solid #a9bfd5!important;border-radius:10px!important;font-size:16px!important;font-weight:750!important;line-height:1.4!important;text-align:left!important;white-space:normal!important;overflow-wrap:anywhere}.monthly-report .report-section-tabs button[aria-pressed=true]{background:#245578!important;color:#fff!important;-webkit-text-fill-color:#fff!important;border-color:#245578!important;box-shadow:inset 5px 0 #8ed5e6}.monthly-report .report-section-tabs button:focus-visible{outline:3px solid #277eb2;outline-offset:2px}[data-report-section][hidden]{display:none!important}.monthly-report button[data-view=team]{background:#1763a3!important;border:2px solid #1763a3!important}.monthly-report button[data-view=player]{background:#7142a3!important;border:2px solid #7142a3!important}.monthly-report button[data-season-all]{background:#08766f!important;border:2px solid #08766f!important}.monthly-report button[data-view],.monthly-report button[data-season-all]{color:#fff!important;-webkit-text-fill-color:#fff!important;min-height:48px!important;font-weight:800!important;white-space:normal!important}.monthly-report button[data-view][aria-pressed=true],.monthly-report button[data-season-all][aria-pressed=true]{outline:3px solid #193958!important;outline-offset:3px;box-shadow:inset 0 -4px #ffffff77!important}.monthly-report .report-active-scope{padding:12px 14px!important;border:1px solid #91b7cc;border-radius:10px;background:#e3f2f5;color:#153e55!important;-webkit-text-fill-color:#153e55!important;font-weight:800!important}.monthly-report .report-section-scope{font-size:13px!important;line-height:1.5!important;color:#3b546d!important;-webkit-text-fill-color:#3b546d!important;font-weight:700!important;margin:8px 0!important}';dialog.append(sectionStyle);
    sectionStyle.textContent+=' .monthly-report .report-section-tabs{display:block!important}.monthly-report .report-section-tabs[hidden]{display:none!important}.report-section-tabs label{display:block;font-weight:800}.report-section-tabs select{display:block;width:100%;box-sizing:border-box;border:1px solid #9db8cb;border-radius:10px;padding:12px;background:#eef6fa;color:#173957;font:inherit}';
    sectionStyle.textContent+=' .monthly-report .report-archive-link{font-size:14px!important;min-height:42px!important;padding:10px!important;margin:8px 0!important;background:#08766f!important;color:white!important;border-radius:10px!important}.monthly-report [data-group-player]>summary{font-size:16px!important;line-height:1.35!important;font-weight:750!important;overflow-wrap:anywhere}.monthly-report [data-group-player] h4,.monthly-report [data-report] h4{font-size:16px!important;line-height:1.4!important}.monthly-report .player-multi .pm-list{max-height:150px!important}.monthly-report .player-multi .pm-list label{font-size:13px!important;line-height:1.3!important}.monthly-report .player-multi summary{font-size:15px!important}.monthly-report .ra-scroll td,.monthly-report .ra-scroll th{font-size:12px!important}';
    sectionStyle.textContent+=' .monthly-report [data-group-player]{padding:8px 10px!important;margin:5px 0!important;border-radius:9px!important}.monthly-report [data-group-player]>summary,.monthly-report .monthly-card h4,.monthly-report [data-group-player] h4{font-size:14px!important;line-height:1.35!important;font-weight:650!important;overflow-wrap:anywhere}.monthly-report .ra-scroll td,.monthly-report .ra-scroll th{font-size:12px!important;padding:6px 5px!important}.monthly-report .player-multi:not([open]){padding:9px 12px!important;margin:7px 0!important}.monthly-report .player-multi .pm-list{max-height:135px!important}';
    sectionStyle.textContent+=' .monthly-report .group-player-caption{font-size:13px!important;font-weight:750!important;margin:8px 0!important}.monthly-report [data-group-player]>summary{display:flex!important;align-items:center;gap:6px;list-style:none;cursor:pointer}.monthly-report [data-group-player]>summary::-webkit-details-marker{display:none}.monthly-report [data-group-player]>summary span{flex:1;min-width:0}.monthly-report [data-group-player]>summary small{font-size:11px!important;font-weight:600;white-space:normal;text-align:right;color:#365975}.monthly-report [data-group-player]>summary::after{content:"›";font-size:19px;line-height:1}.monthly-report [data-group-player][open]>summary::after{transform:rotate(90deg)}';
    sectionStyle.textContent+=` .monthly-report .ra-card > h3,.monthly-report .ra-card > h4,.monthly-report .ra-card > summary,.monthly-report .report-player-heading,.monthly-report .report-player-browser > h3{background:#17476b!important;color:#fff!important;-webkit-text-fill-color:#fff!important;border-radius:8px!important;padding:10px 12px!important;line-height:1.35!important;font-size:15px!important;overflow-wrap:anywhere}.monthly-report .ra-analysis .ra-card:nth-of-type(3n+2) > h3,.monthly-report .ra-analysis .ra-card:nth-of-type(3n+2) > summary{background:#08766f!important}.monthly-report .ra-analysis .ra-card:nth-of-type(3n) > h3,.monthly-report .ra-analysis .ra-card:nth-of-type(3n) > summary{background:#36547c!important}.monthly-report .report-player-list{display:grid;gap:6px}.monthly-report .report-player-list button{display:flex!important;justify-content:space-between;align-items:center;gap:8px;width:100%;min-width:0;padding:9px 10px!important;font-size:14px!important;text-align:left;background:#e7f1f7!important;color:#173957!important;-webkit-text-fill-color:#173957!important;border:1px solid #a9bfd5!important;border-radius:8px!important;white-space:normal!important}.monthly-report .report-player-list button span{min-width:0;overflow-wrap:anywhere}.monthly-report .report-player-list small{font-size:11px!important;text-align:right}.monthly-report .report-player-nav{display:grid;gap:8px;padding:8px 0}.monthly-report .report-player-nav label,.monthly-report .report-player-nav select{display:block;width:100%;box-sizing:border-box}.monthly-report .report-player-nav button{font-size:13px!important;padding:8px 10px!important;min-height:36px!important}.monthly-report .report-player-browser{scroll-margin-top:12px} `;
    function organizeSpecial(){
      const cards=[...out.children].filter(node=>node.dataset.scoutSection==='special');
      if(!cards.length)return;
      const hub=document.createElement('section');hub.className='report-special-hub';hub.dataset.scoutSection='special';
      hub.innerHTML='<header><h3>Özel Analizler</h3><p>İncelemek istediğin başlığı seç.</p></header><div class="special-hub-nav" aria-label="Özel analiz başlıkları"></div><div class="special-hub-panels"></div>';
      cards[0].before(hub);
      const nav=hub.querySelector('.special-hub-nav'),panels=hub.querySelector('.special-hub-panels');
      const buttons=[];
      const select=index=>{
        specialChoice=index;
        cards.forEach((card,i)=>{card.hidden=i!==index;card.open=i===index;});
        buttons.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===index)));
      };
      cards.forEach((card,i)=>{
        const summary=card.querySelector(':scope > summary'),label=summary?.textContent.trim()||'Analiz '+(i+1);
        const button=document.createElement('button');button.type='button';button.textContent=label;
        const id=titleId+'-special-'+i;card.id=id;button.setAttribute('aria-controls',id);
        const title=document.createElement('h4');title.className='special-hub-title';title.textContent=label;summary?.after(title);
        button.onclick=()=>select(i);buttons.push(button);nav.append(button);panels.append(card);
      });
      select(Math.min(specialChoice,cards.length-1));
    }
    if(!player){
      const shortcut=body.querySelector('[data-special-shortcut]');
      if(shortcut)shortcut.onclick=()=>{
        view='team';allSeason=true;section='special';render();
        const hub=out.querySelector('.report-special-hub');
        if(hub&&!hub.hidden)hub.scrollIntoView({block:'start',behavior:'smooth'});
      };
      const style=document.createElement('style');style.textContent=`
        .monthly-report [data-special-shortcut]{background:#08766f!important;color:white!important;-webkit-text-fill-color:white!important;border:1px solid #075f60!important;font-size:13px!important;padding:9px 12px!important;min-height:40px!important}
        .monthly-report .report-special-hub{min-width:0;max-width:100%;box-sizing:border-box;background:#f0f6f9;border:1px solid #a9c4d1;border-radius:12px;padding:10px;scroll-margin-top:10px}
        .report-special-hub header h3{font-size:16px!important;line-height:1.3;margin:0!important;color:#183c59!important}
        .report-special-hub header p{font-size:12px!important;margin:4px 0 8px!important}
        .special-hub-nav{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px;margin:8px 0 12px}
        .monthly-report .special-hub-nav button{width:100%!important;min-width:0!important;min-height:36px!important;margin:0!important;padding:6px 8px!important;border:1px solid #adc6d3!important;border-radius:8px!important;background:#e4eef4!important;color:#21435d!important;-webkit-text-fill-color:#21435d!important;font-size:12px!important;font-weight:700!important;line-height:1.3!important;white-space:normal!important;overflow-wrap:anywhere;text-align:left}
        .monthly-report .special-hub-nav button[aria-pressed=true]{background:#176d78!important;color:white!important;-webkit-text-fill-color:white!important;border-color:#176d78!important}
        .special-hub-panels>details{margin:0!important;padding:8px!important;min-width:0;max-width:100%;box-sizing:border-box}
        .special-hub-panels>details[hidden]{display:none!important}
        .special-hub-panels>details>summary{display:none!important}
        .special-hub-title{font-size:14px!important;line-height:1.35!important;margin:3px 0 8px!important;overflow-wrap:anywhere}
        .monthly-report .report-special-hub[hidden]{display:none!important}
        @media(min-width:600px){.special-hub-nav{grid-template-columns:repeat(3,minmax(0,1fr))}}
      `;document.head.append(style);
    }
    function render(){
      body.querySelector('[data-month-picker]').hidden=allSeason;body.querySelector('[data-month-mode]').setAttribute('aria-pressed',String(!allSeason));
      const selectionHost=body.querySelector('[data-report-selection]');if(selectionHost)selectionHost.hidden=view!=='selected';
      renderContent();
      if(view==='group'||view==='selected'){sections.hidden=true;body.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===view)));return;}
      if(view==='player'){sections.hidden=true;body.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===view)));decoratePlayerHeadings(out,player?allPlayers[0]:allPlayers.find(p=>p.id===picker?.value),allSeason?games:games.filter(g=>monthKey(g)===month.value),allSeason);return;}
      // Takıma özel analizler takım özetinde ayrı başlıklar olarak kalır.
      if(view==='team'&&allSeason&&!player)bindSpecial(out,{players:allPlayers,games,goalLinks,special,canEdit:canEditGoalLinks,save:canEditGoalLinks?async(id,links)=>{await saveGoalLinks(id,links);await refresh.onclick();}:null});
      if(view==='team')bindScouting(out,{games:allSeason?games:games.filter(g=>monthKey(g)===month.value),players,allPlayers,goalLinks,save:canEditGoalLinks?async(id,links)=>{await saveGoalLinks(id,links);await refresh.onclick();}:null});
      body.querySelectorAll('[data-view]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.view===view)));
      body.querySelector('[data-special-shortcut]')?.setAttribute('aria-pressed',String(section==='special'&&view==='team'&&allSeason));
      const blocks=[...out.children].flatMap(node=>node.classList.contains('ra-analysis')?[...node.children]:[node]).filter(node=>!/^H[1-6]$/.test(node.tagName));
      for(const node of blocks){
        const title=(node.querySelector('h3,summary,h4')?.textContent||'').toLocaleUpperCase('tr-TR');
        node.dataset.reportSection=(node.dataset.scoutSection==='special'?'overview':node.dataset.scoutSection)|| (node.classList.contains('ra-performance-report')?'performance':node.classList.contains('ra-full-roster')||node.classList.contains('ra-waiting')?'players':
          /KATKI/.test(title)?'contribution':/İSTİKRAR/.test(title)?'stability':/KALECİ/.test(title)?'keeper':/GALİBİYET/.test(title)?'results':/BİRLİKTE OYNAMA/.test(title)?'partners':/GERİ DÖNÜŞ/.test(title)?'comeback':'overview');
      }
      const scopeText=allSeason?'SEZON GENELİ · '+season:monthLabel(month.value)+' · AYLIK RAPOR';
      const scopeBanner=document.createElement('p');scopeBanner.className='report-active-scope';scopeBanner.setAttribute('role','status');scopeBanner.textContent=scopeText+(selection?.get()?' · '+selection.get().size+' SEÇİLİ OYUNCU':'');out.prepend(scopeBanner);
      blocks.forEach(node=>{const label=document.createElement('p');label.className='report-section-scope';label.textContent=node.classList.contains('ra-full-roster')?'SEZON TOPLAMLARI · '+season:scopeText;if(node.tagName==='DETAILS'){node.querySelector(':scope > summary')?.after(label);}else node.prepend(label);});
      const available=new Set(blocks.map(node=>node.dataset.reportSection));
      if(section!=='all'&&!available.has(section))section=available.has('overview')?'overview':[...available][0];
      sections.hidden=available.size<=1;
      const groups=[['Başlangıç',['overview','all']],['Kaleciler',['keeper']],['Oyuncular',['players','performance','stability','contribution']],['Takım ve maçlar',['results','partners','comeback','opponents','chemistry','alternatives','dependency','goal_links','special']]];
      const hints={overview:'Takımın seçilen dönemdeki genel durumu.',keeper:'Her kalecinin maçlarını, yediği golleri ve puanını ayrı aç.',players:'Oyuncuların kayıtlı istatistikleri.',performance:'Oyuncu bazında performans değerlendirmesi.',stability:'Son maç puanlarının ne kadar değiştiğini gösterir.',contribution:'Gol ve asist katkılarının dağılımı.',results:'Galibiyet, beraberlik ve mağlubiyet karşılaştırması.',partners:'Aynı maçlarda oynayan oyuncular.',comeback:'Aradan sonra sahaya dönen oyuncular.',all:'Mevcut tüm rapor bölümlerini açar.'};
      sections.innerHTML='<label>Rapor bölümü<select data-section-select>'+groups.map(([label,keys])=>{const visible=keys.filter(key=>sectionNames[key]&&(key==='all'||available.has(key)));return visible.length?'<optgroup label="'+label+'">'+visible.map(key=>'<option value="'+key+'" '+(key===section?'selected':'')+'>'+sectionNames[key]+'</option>').join('')+'</optgroup>':'';}).join('')+'</select></label>'+(available.has('keeper')?'<button type="button" data-keeper-shortcut aria-pressed="'+(section==='keeper')+'">KALECİ RAPORLARI</button>':'')+'<p class="report-section-help">'+(hints[section]||'Seçilen rapor bölümünü gösterir.')+'</p>';
      sections.querySelector('[data-keeper-shortcut]')?.addEventListener('click',()=>{section='keeper';apply();});
      function apply(){
        blocks.forEach(node=>{node.hidden=section!=='all'&&node.dataset.reportSection!==section;if(!node.hidden&&node.tagName==='DETAILS'&&!node.hasAttribute('data-group-player'))node.open=true;});
        const picker=sections.querySelector('[data-section-select]');if(picker)picker.value=section;const help=sections.querySelector('.report-section-help');if(help)help.textContent=hints[section]||'Seçilen rapor bölümünü gösterir.';const keeperButton=sections.querySelector('[data-keeper-shortcut]');if(keeperButton)keeperButton.setAttribute('aria-pressed',String(section==='keeper'));
        sharing.invalidate();
      }
      sections.onchange=event=>{if(!event.target.matches('[data-section-select]'))return;section=event.target.value;apply();};
      apply();
    }

    const monthMode=body.querySelector('[data-month-mode]'),monthPicker=body.querySelector('[data-month-picker]');monthMode.disabled=!months.length;monthMode.onclick=()=>{if(!months.length)return;allSeason=false;monthPicker.hidden=false;render();};
    month.onchange=()=>{allSeason=false;render();};allButton.onclick=()=>{allSeason=true;render();};
    if(picker)picker.onchange=()=>{picker.dataset.userChosen='1';render();};
    body.querySelectorAll('[data-view]').forEach(button=>button.onclick=()=>{view=button.dataset.view;section=view==='team'?'overview':'all';render();});
    // Keep wide report tables readable on narrow phones.
    const mobileTables=document.createElement('style');
    mobileTables.textContent=`
    @media(max-width:600px){
      .monthly-report .mobile-report-wrap{max-width:100%!important;min-width:0!important;overflow:visible!important}
      .monthly-report table[data-mobile-cards]{display:block!important;width:100%!important;min-width:0!important;border:0!important;table-layout:auto!important}
      .monthly-report table[data-mobile-cards] thead{display:none!important}
      .monthly-report table[data-mobile-cards] tbody{display:grid!important;gap:8px!important;width:100%!important}
      .monthly-report table[data-mobile-cards] tr{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:6px!important;padding:10px!important;border:1px solid #b8cddd!important;border-radius:10px!important;background:#f4f8fb!important;box-sizing:border-box!important}
      .monthly-report table[data-mobile-cards] td{display:block!important;min-width:0!important;padding:5px!important;border:0!important;white-space:normal!important;overflow-wrap:anywhere!important;word-break:normal!important;font-size:14px!important;text-align:left!important}
      .monthly-report table[data-mobile-cards] td::before{content:attr(data-label);display:block;font-size:11px;font-weight:700;color:#456078;margin-bottom:3px}
      .monthly-report table[data-mobile-cards] td:first-child{grid-column:1/-1;font-weight:700!important;border-bottom:1px solid #c8d9e5!important}
    }`;
    function markReportTables(){
      out.querySelectorAll('table').forEach(t=>{
        const heads=[...t.querySelectorAll('thead th')].map(h=>h.textContent.trim());
        if(heads.length<4)return;
        t.setAttribute('data-mobile-cards','');
        if(t.parentElement!==out)t.parentElement?.classList.add('mobile-report-wrap');
        t.querySelectorAll('tbody tr').forEach(row=>[...row.cells].forEach((cell,i)=>cell.dataset.label=heads[i]||''));
      });
    }
    const tableObserver=new MutationObserver(markReportTables);
    tableObserver.observe(out,{childList:true,subtree:true});
    dialog.addEventListener('close',()=>tableObserver.disconnect(),{once:true});
    dialog.append(reportPalette,mobileTables);
    render();
    if(initialRoute?.detail){
      const normalize=t=>String(t||'').toLocaleLowerCase('tr-TR').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i').replace(/[^a-z0-9]+/g,' ').trim();
      const wanted=normalize(initialRoute.detail);
      const heading=[...out.querySelectorAll('summary,h3,h4')].find(h=>normalize(h.textContent)===wanted);
      if(heading){
        let node=heading.parentElement;
        while(node&&node!==out){if(node.tagName==='DETAILS')node.open=true;node.hidden=false;node=node.parentElement;}
        heading.scrollIntoView({block:'nearest'});
      }
    }
  }catch(error){status.textContent='Rapor açılamadı. '+error.message;}
}
