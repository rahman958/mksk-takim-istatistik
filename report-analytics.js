import {scoutingReports} from './scouting-reports.js?v=20261226-special-1';
import {performanceCards} from './performance-cards.js?v=20261224-performance-1';
const n=v=>v==null||String(v).trim()===''||!Number.isFinite(Number(v))?null:Number(v);
const e=v=>String(v??'—').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const f=v=>v==null?'—':Number(v).toLocaleString('tr-TR',{maximumFractionDigits:2});
export function playerGames(games,id){return games.map(g=>{const entry=(g.player_entries||[]).find(x=>x.player_id===id);const absent=!entry&&Array.isArray(g.match_roster)&&g.match_roster.includes(id);return {...g,...entry,status:entry?'OYNADI':absent?'OYNAMADI':'KAYIT YOK',confirmed_absent:absent};});}
export function consistency(games){
 const played=games.filter(g=>g.status==='OYNADI');
 const rated=played.filter(g=>n(g.points)!==null&&n(g.points)>=0&&n(g.points)<=10).sort((a,b)=>String(a.match_date).localeCompare(String(b.match_date))||String(a.id||'').localeCompare(String(b.id||''))).slice(-5);
 const values=rated.map(g=>n(g.points)),count=values.length,avg=count?values.reduce((a,b)=>a+b,0)/count:null;
 const deviation=count?Math.sqrt(values.reduce((s,v)=>s+(v-avg)**2,0)/count):null;
 return {rated,values,count,avg,deviation,min:count?Math.min(...values):null,max:count?Math.max(...values):null,
 label:count<3?'Veri yetersiz':deviation<=1?'İstikrarlı':deviation<=2?'Değişken':'Dalgalı',unrated:played.filter(g=>n(g.points)===null).length};
}
export function contribution(games,totals){
 const played=games.filter(g=>g.status==='OYNADI');
 const metric=key=>{const known=played.map(g=>n(g[key])).filter(v=>v!==null);return {value:known.length?known.reduce((a,b)=>a+b,0):null,complete:played.length>0&&known.length===played.length};};
 const goals=metric('goals'),assists=metric('assists');
 const ratio=(a,b)=>a.complete&&n(b)>0&&a.value<=n(b)?100*a.value/n(b):null;
 return {goals,assists,goalShare:ratio(goals,totals?.goals),assistShare:ratio(assists,totals?.assists)};
}
export function teamTotals(games){
 const entries=games.flatMap(g=>g.player_entries||[]),goals=games.map(g=>n(g.our_score));
 const assists=entries.map(g=>n(g.assists)).filter(v=>v!==null);
 return {games:games.length,goals:goals.length&&goals.every(v=>v!==null)?goals.reduce((a,b)=>a+b,0):null,assists:assists.length?assists.reduce((a,b)=>a+b,0):null,assists_complete:games.every(g=>(g.player_entries||[]).length>0)&&assists.length===entries.length};
}
export function outcomes(games,personal=false){
 return ['Galibiyet','Beraberlik','Mağlubiyet'].map((label,index)=>{
  const rows=games.filter(g=>(!personal||g.status==='OYNADI')&&n(g.our_score)!==null&&n(g.opponent_score)!==null&&Math.sign(n(g.our_score)-n(g.opponent_score))===[1,0,-1][index]);
  const values=personal?rows.map(g=>n(g.points)):rows.flatMap(g=>(g.player_entries||[]).map(p=>n(p.points)));
  const rated=values.filter(v=>v!==null&&v>=0&&v<=10);
  return {label,matches:rows.length,goals:rows.length?rows.reduce((s,g)=>s+n(g.our_score),0)/rows.length:null,against:rows.length?rows.reduce((s,g)=>s+n(g.opponent_score),0)/rows.length:null,avg:rated.length?rated.reduce((a,b)=>a+b,0)/rated.length:null,rated:rated.length};
 });
}
export function keeperStats(games){const played=games.filter(g=>g.status==='OYNADI'),known=played.filter(g=>n(g.goals_conceded)!==null),rated=played.map(g=>n(g.points)).filter(v=>v!==null);return {played:played.length,known:known.length,against:known.length?known.reduce((s,g)=>s+n(g.goals_conceded),0):null,avg:known.length?known.reduce((s,g)=>s+n(g.goals_conceded),0)/known.length:null,clean:known.length?known.filter(g=>n(g.goals_conceded)===0).length:null,rating:rated.length?rated.reduce((a,b)=>a+b,0)/rated.length:null};}
export function partnerships(games,players){
 const names=new Map(players.map(p=>[p.id,p.full_name])),pairs=new Map();
 for(const g of games){const ids=[...new Set((g.player_entries||[]).map(p=>p.player_id).filter(id=>names.has(id)))].sort();for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++){const key=ids[i]+'|'+ids[j],row=pairs.get(key)||{ids:[ids[i],ids[j]],matches:0,wins:0,draws:0,losses:0,scored:0};row.matches++;if(n(g.our_score)!==null&&n(g.opponent_score)!==null){row.scored++;if(n(g.our_score)>n(g.opponent_score))row.wins++;else if(n(g.our_score)===n(g.opponent_score))row.draws++;else row.losses++;}pairs.set(key,row);}}
 return [...pairs.values()].sort((a,b)=>b.matches-a.matches||a.ids.join().localeCompare(b.ids.join())).slice(0,12).map(p=>({...p,names:p.ids.map(id=>names.get(id)).join(' + ')}));
}
function table(head,rows){return '<div class="ra-scroll'+(head.length>3?' ra-wide':'')+'"><table><thead><tr>'+head.map(h=>'<th>'+e(h)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(c=>'<td>'+e(c)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';}
const card=(title,body,extra='')=>'<section class="ra-card '+extra+'"><h3>'+e(title)+'</h3>'+body+'</section>';
function chart(stats){
 if(!stats.count)return '<p>Henüz puanlı maç kaydı yok.</p>';
 const w=600,h=210,pad=32,step=(w-pad*2)/Math.max(1,stats.count-1);
 const point=(v,i)=>[stats.count===1?w/2:pad+i*step,h-pad-v*(h-2*pad)/10];
 const line=stats.values.map((v,i)=>point(v,i).join(',')).join(' ');
 return '<svg class="ra-chart" viewBox="0 0 600 210" role="img" aria-label="'+e('Son maç puanları '+stats.values.join(', '))+'">'+[0,5,10].map(v=>'<line x1="32" x2="568" y1="'+point(v,0)[1]+'" y2="'+point(v,0)[1]+'" stroke="#ceddeb"/><text x="4" y="'+(point(v,0)[1]+5)+'">'+v+'</text>').join('')+'<polyline points="'+line+'" fill="none" stroke="#173f72" stroke-width="4"/>'+stats.values.map((v,i)=>{const [x,y]=point(v,i);return '<circle cx="'+x+'" cy="'+y+'" r="6" fill="white" stroke="#173f72" stroke-width="3"/><text x="'+x+'" y="'+(y-12)+'" text-anchor="middle">'+v+'</text><text x="'+x+'" y="204" text-anchor="middle">'+(i+1)+'. maç</text>';}).join('')+'</svg>';
}
function stabilityCard(stats){
 return card('İSTİKRARIM','<span class="ra-tag">'+e(stats.label)+'</span><p>Rapor dönemiın son '+stats.count+' puanlı maçı</p>'+chart(stats)+'<div class="ra-duo"><div><small>ORTALAMA PUAN</small><strong>'+f(stats.avg)+'</strong></div><div><small>PUAN ARALIĞI</small><strong>'+f(stats.min)+'–'+f(stats.max)+'</strong></div></div><p>'+(stats.count<3?'İstikrar yorumu için en az 3 puanlı maç gerekir.':stats.label==='İstikrarlı'?'Puanların birbirine yakın. Bu değerlendirme performans yüksekliğini değil, puanların tutarlılığını gösterir.':'Puanların maçlar arasında değişiyor. Aralık ve grafiği birlikte değerlendir.')+(stats.unrated?' '+stats.unrated+' maçta puan eksik.':'')+'</p><details><summary>Nasıl hesaplanır?</summary><p>Son en fazla 5 puanın standart sapması 1 ve altı ise istikrarlı, 1–2 arası değişken, 2 üzeri dalgalı. En az 3 puan gerekir.</p></details>','ra-blue');
}
function shareCard(stats,totals,complete=true){
 const ring=(label,share,value,total,color)=>'<div class="ra-share"><div class="ra-ring" style="--progress:'+(share??0)+'%;--ring:'+color+'"><span>'+e(label)+'<strong>'+(share==null?'—':'%'+f(share))+'</strong></span></div><p>'+f(value)+' / '+f(total)+'</p></div>';
 return card('TAKIMA KATKIM','<div class="ra-duo">'+ring('GOL PAYIM',complete?stats.goalShare:null,stats.goals.value,totals?.goals,'#173f72')+ring('ASİST PAYIM',complete?stats.assistShare:null,stats.assists.value,totals?.assists,'#16786f')+'</div><p>Gol payı takım skoruna, asist payı maç kartlarına girilmiş asist toplamına göre hesaplanır.</p>'+(!complete?'<p class="ra-note">Ayın tüm kayıtlarına erişilemediği için yüzdeler gösterilmiyor.</p>':'')+(!totals?.assists_complete?'<p class="ra-note">Asist kayıtları eksik olabilir. Oran yalnız kayıtlı asistler içindeki paydır.</p>':'')+'<p>Toplam sıfırsa veya oyuncunun verisi eksikse yüzde gösterilmez.</p>','ra-mint');
}
function resultCard(rows,personal){return '<details class="ra-card"><summary>GALİBİYET / MAĞLUBİYET'+(personal?' PERFORMANSIM':' KARŞILAŞTIRMASI')+'</summary>'+table(['Sonuç','Maç',...(personal?[]:['Atılan gol / maç','Yenilen gol / maç']),'Ort. puan','Puan kaydı'],rows.map(r=>[r.label,r.matches,...(personal?[]:[f(r.goals),f(r.against)]),f(r.avg),r.rated]))+'<p>Az sayıda maçtan kesin sonuç çıkarılmaz. Beraberlikler ayrı gösterilir.</p></details>';}
function keeperDeep(games,previous){
 const played=games.filter(g=>g.status==='OYNADI').slice().sort((a,b)=>String(a.match_date).localeCompare(String(b.match_date))||String(a.id).localeCompare(String(b.id)));
 const valid=v=>n(v)!==null&&n(v)>=0;
 const known=played.filter(g=>valid(g.goals_conceded));
 let streak=0,best=0,current=0;
 for(const g of played){streak=valid(g.goals_conceded)&&n(g.goals_conceded)===0?streak+1:0;best=Math.max(best,streak);}current=streak;
 const detail=(label,body)=>'<details class="ra-keeper-detail"><summary>'+e(label)+'</summary>'+body+'</details>';
 const last=played.slice(-5),lastKnown=last.filter(g=>valid(g.goals_conceded));
 const form=last.length?table(['Tarih','Rakip','Yenilen gol','Puan'],last.map(g=>[String(g.match_date||'').slice(0,10).split('-').reverse().join('.')||'—',g.opponent||g.opponent_name||'—',f(n(g.goals_conceded)),f(n(g.points))])):'<p>Maç kaydı yok.</p>';
 const chart=(()=>{
   const series=last.map((g,i)=>({i,goals:valid(g.goals_conceded)?n(g.goals_conceded):null,points:valid(g.points)&&n(g.points)<=10?n(g.points):null}));
   const max=Math.max(1,...series.map(x=>x.goals??0));
   const line=(key,scale,color)=>series.slice(1).map((v,i)=>{const u=series[i];if(u[key]===null||v[key]===null)return '';return '<line x1="'+(12+u.i*76/Math.max(1,series.length-1))+'" y1="'+(49-u[key]/scale*42)+'" x2="'+(12+v.i*76/Math.max(1,series.length-1))+'" y2="'+(49-v[key]/scale*42)+'" stroke="'+color+'" stroke-width="2"/>';}).join('')+series.filter(v=>v[key]!==null).map(v=>'<circle cx="'+(12+v.i*76/Math.max(1,series.length-1))+'" cy="'+(49-v[key]/scale*42)+'" r="2.5" fill="'+color+'"/>').join('');
   return series.length?'<svg viewBox="0 0 100 56" role="img" aria-label="Son maçlarda yenilen gol ve puan eğilimi" style="width:100%;max-width:320px;height:auto"><path d="M12 7 V49 H88" fill="none" stroke="#a4bfcd" stroke-width="1"/>'+line('goals',max,'#b15b30')+line('points',10,'#176d87')+'</svg><p>Turkuaz: puan (0–10) · Turuncu: yenilen gol (0–'+f(max)+')</p>':'';
 })();
 const opponents=new Map();
 for(const g of played){const name=String(g.opponent||g.opponent_name||'').trim();if(!name)continue;if(!opponents.has(name))opponents.set(name,[]);opponents.get(name).push(g);}
 const opp=[...opponents].map(([name,rs])=>{const k=keeperStats(rs);return [name,k.played,f(k.against),f(k.avg),f(k.rating)];});
 const critical=played.filter(g=>n(g.our_score)!==null&&n(g.opponent_score)!==null&&Math.abs(n(g.our_score)-n(g.opponent_score))<=2),ck=keeperStats(critical);
 const old=keeperStats(previous),now=keeperStats(played);
 const comment=now.known?'Kayıtlı '+now.known+' maçta '+f(now.against)+' gol yedin. Maç başına '+f(now.avg)+' gol. '+f(now.clean)+' maçı gol yemeden tamamladın.':'Yenilen gol bilgisi bulunmadığı için gol değerlendirmesi yapılamıyor.';
 const comparison=old.known&&now.known?' Önceki dönemde maç başına '+f(old.avg)+', bu dönemde '+f(now.avg)+' gol yedin.':' Önceki dönem karşılaştırması için yeterli gol kaydı yok.';
 return '<div class="ra-keeper-deep">'+
 detail('GOL YEMEME SERİSİ', '<p>En uzun seri: <b>'+(known.length?best:'—')+' maç</b> · Güncel seri: <b>'+(known.length?current:'—')+' maç</b></p><p>Gol bilgisi eksik maçlar seriyi keser. Seri oynanan maçlar üzerinden hesaplanır.</p>')+
 detail('SAVUNMA İSTİKRARI / SON 5 MAÇ',chart+form+'<p>'+lastKnown.length+' / '+last.length+' maçta gol bilgisi var.</p>')+
 detail('KRİTİK MAÇ PERFORMANSI','<p>Skor farkı en fazla 2 olan maçlar.</p>'+table(['Maç','Yenilen gol','Ort. puan'],[[ck.played,f(ck.against),f(ck.rating)]]))+
 detail('RAKİBE GÖRE KALECİ PERFORMANSI',opp.length?table(['Rakip','Maç','Yenilen gol','Gol / maç','Ort. puan'],opp):'<p>Rakip kaydı yok.</p>')+
 detail('KALECİ REKORLARIM','<p>En uzun gol yememe serisi: '+best+' maç. Gol verisi bulunan maçlarda ortalama: '+f(now.avg)+'.</p>')+
 detail('KALECİ FORM DURUMU',last.length?chart+form:'<p>Form değerlendirmesi için maç kaydı yok.</p>')+
 detail('OTOMATİK KALECİ YORUMU','<p>'+e(comment+comparison+(now.known<now.played?' Bazı maçlarda gol bilgisi eksik.':''))+'</p>')+
 '</div>';
}
function keeperCard(games,previous){const k=keeperStats(games),old=keeperStats(previous);return card('KALECİ RAPORUM',table(['Gösterge','Önceki dönem','Rapor dönemi'],[['Yenilen gol',f(old.against),f(k.against)],['Yenilen gol / maç',f(old.avg),f(k.avg)],['Gol yemeden bitirilen',f(old.clean),f(k.clean)],['Ort. puan',f(old.rating),f(k.rating)],['Gol verisi olan maç',old.known+'/'+old.played,k.known+'/'+k.played]])+'<p>Yalnız kalecinin kendi kaydındaki yenilen gol kullanılır. Takımın yediği gol otomatik olarak kaleciye yazılmaz.</p>'+keeperDeep(games,previous));}
export function personalAnalytics(games,previous,totals,keeper,options={}){
 const shares=contribution(games,totals),stable=consistency(games),complete=totals?.games===games.length;
 const cards=[{ready:complete&&(shares.goalShare!==null||shares.assistShare!==null),html:shareCard(shares,totals,complete)},{ready:stable.count>0,html:stabilityCard(stable)}];cards.sort((a,b)=>Number(b.ready)-Number(a.ready));
 return '<div class="ra-analysis">'+(options.players?.[0]?performanceCards(games,previous,options.players[0],options.month):'')+cards.map(c=>c.html).join('')+resultCard(outcomes(games,true),true)+(keeper?keeperCard(games,previous):'')+comebackCard(options.history||games,options.month)+(options.players?seasonRosterSnapshot(options.players,options.overview,true):'')+'</div>';
}
export function managementAnalytics(games,previous,players,metric='goals',options={}){
 const totals=teamTotals(games),scored=players.map(p=>({p,stats:contribution(playerGames(games,p.id),totals),stable:consistency(playerGames(games,p.id))}));
 const key=metric==='assists'?'assistShare':'goalShare';
 const sorted=scored.slice().sort((a,b)=>(b.stats[key]??-1)-(a.stats[key]??-1));
 const known=sorted.filter(r=>r.stats[key]!==null),unknown=sorted.filter(r=>r.stats[key]===null);
 const bar=r=>'<div class="ra-bar-row"><b>'+e(r.p.full_name)+'</b><div class="ra-track"><span style="width:'+Math.min(100,r.stats[key])+'%"></span></div><strong>%'+f(r.stats[key])+'</strong></div>';
 const bars=known.slice(0,6).map(bar).join('')||'<p>Katkı yüzdesi için yeterli gol / asist kaydı yok.</p>';
 const rest=known.length>6?'<details class="ra-more"><summary>Diğer '+(known.length-6)+' oyuncuyu göster</summary>'+known.slice(6).map(bar).join('')+'</details>':'';
 const ordered=scored.slice().sort((a,b)=>Number(b.stable.count>=3)-Number(a.stable.count>=3)||Number(b.stable.count>0)-Number(a.stable.count>0)||(a.stable.deviation??Infinity)-(b.stable.deviation??Infinity)||(b.stable.avg??-1)-(a.stable.avg??-1));
 const rated=ordered.filter(r=>r.stable.count>0),unrated=ordered.filter(r=>!r.stable.count);
 const stableRows=rows=>table(['Oyuncu','Son puanları','Durum'],rows.map(r=>[r.p.full_name,r.stable.values.join(' · ')||'—',r.stable.label]));
 const firstChart=rated[0];
 const goalKnown=games.flatMap(g=>g.player_entries||[]).map(p=>n(p.goals)).filter(v=>v!==null).reduce((a,b)=>a+b,0);
 const pairs=partnerships(games,players).sort((a,b)=>Number(b.matches>=3)-Number(a.matches>=3)||b.matches-a.matches);
 const goalies=players.filter(p=>p.keeper).map(p=>({p,g:keeperStats(playerGames(games,p.id)),old:keeperStats(playerGames(previous,p.id))})).sort((a,b)=>Number(b.g.known>0)-Number(a.g.known>0)||(a.g.avg??Infinity)-(b.g.avg??Infinity));
 const goalieRows=rows=>rows.map(({p,g,old})=>{
  const gamesOf=playerGames(games,p.id).filter(x=>x.status==='OYNADI').sort((a,b)=>String(b.match_date).localeCompare(String(a.match_date)));
  const metrics=[['Oynadığı maç',g.played],['Yediği gol',g.against],['Maç başına yediği gol',g.avg],['Gol yemediği maç',g.clean],['Ortalama puan',g.rating]];
  return '<details class="ra-keeper-person"><summary><strong>'+e(p.full_name)+'</strong><span>'+f(g.played)+' maç · '+f(g.against)+' yenilen gol</span></summary><div class="ra-keeper-metrics">'+metrics.map(([label,value])=>'<div><strong>'+f(value)+'</strong><small>'+label+'</small></div>').join('')+'</div><p>Gol bilgisi: '+g.known+' / '+g.played+' maç. Önceki dönem puan ortalaması: '+f(old.rating)+'</p><details class="ra-more"><summary>Maç maç kaleci kaydı</summary>'+(gamesOf.length?table(['Tarih','Rakip','Yenilen gol','Puan'],gamesOf.map(x=>[String(x.match_date||'').split('-').reverse().join('.')||'—',x.opponent||x.opponent_name||'—',f(n(x.goals_conceded)),f(n(x.points))])):'<p>Oynadığı maç kaydı yok.</p>')+'</details>'+keeperDeep(gamesOf,playerGames(previous,p.id))+'</details>';
 }).join('');
 return '<div class="ra-analysis">'+scoutingReports(games,players,options)+seasonRosterSnapshot(players,options.overview,false,games)+card('KATKI DAĞILIMI','<p class="ra-subtitle">Takımın gol ve asist payları</p><div class="ra-tabs"><button type="button" data-share-metric="goals" aria-pressed="'+(metric==='goals')+'">Goller</button><button type="button" data-share-metric="assists" aria-pressed="'+(metric==='assists')+'">Asistler</button></div>'+bars+rest+'<p class="ra-footnote">Oranı olanlar büyükten küçüğe sıralanır. Gol payı takım skoruna, asist payı kayıtlı asistlere göre hesaplanır.</p>'+(metric==='goals'&&totals.goals!==goalKnown?'<p class="ra-note">Oyuncu gol kayıtları ile takım skoru farklı. Eksik goller oyunculara dağıtılmaz.</p>':'')+(metric==='assists'&&!totals.assists_complete?'<p class="ra-note">Asist kayıtları eksik olabilir. Yüzdeler kayıtlı asistler içindeki paydır.</p>':''),'ra-blue')+
 card('İSTİKRAR ANALİZİ',stableRows(rated.slice(0,6))+(rated.length>6?'<details class="ra-more"><summary>Diğer puanlı oyuncular</summary>'+stableRows(rated.slice(6))+'</details>':'')+(firstChart?'<h4>'+e(firstChart.p.full_name)+'</h4>'+chart(firstChart.stable):'<p>Bu ay puanlı maç kaydı yok.</p>')+'<p class="ra-footnote">En az 3 puanı olanlar önce, puanı az olanlar sonra gösterilir. İstikrar, yüksek puanla aynı şey değildir.</p>','ra-blue')+
 resultCard(outcomes(games),false)+'<details class="ra-card"><summary>KALECİ RAPORLARI</summary>'+'<details class="ra-more"><summary>KALECİ KARŞILAŞTIRMASI</summary>'+(goalies.length?table(['Kaleci','Maç','Yenilen gol','Gol / maç','Golsüz maç','Ort. puan'],goalies.map(({p,g})=>[p.full_name,g.played,f(g.against),f(g.avg),f(g.clean),f(g.rating)])):'<p>Kaleci kaydı yok.</p>')+'<p>Farklı maç sayıları ve eksik gol kayıtları karşılaştırmayı etkiler.</p></details>'+(goalies.length?goalieRows(goalies):'<p>Bu dönemde kaleci kaydı yok.</p>')+'<p>Her kaleciyi ayrı açabilirsin. Gol bilgisi eksikse çizgi gösterilir; takımın yediği gol otomatik dağıtılmaz.</p>'+'</details>'+
 '<details class="ra-card"><summary>BİRLİKTE OYNAMA ANALİZİ</summary>'+(pairs.length?table(['Oyuncular','Maç','G','B','M','Durum'],pairs.map(p=>[p.names,p.matches,p.wins,p.draws,p.losses,p.matches<3?'Veri az':p.scored<p.matches?'Skor eksik':'Kayıtlı sonuçlar'])):'<p>Ortak oyuncu kaydı yok.</p>')+'<p>En fazla 12 ikili. En az 3 ortak maçı olanlar üstte. Sonuçlar tek başına uyum veya neden-sonuç kanıtı değildir.</p></details>'+
 comebackCard(options.history||games,options.month,players)+'<details class="ra-card ra-waiting"><summary>VERİ BEKLEYEN OYUNCULAR</summary><h4>Katkı oranı hesaplanamayanlar ('+unknown.length+')</h4><p>'+e(unknown.map(r=>r.p.full_name).join(' · ')||'Yok')+'</p><h4>Puan kaydı olmayanlar ('+unrated.length+')</h4><p>'+e(unrated.map(r=>r.p.full_name).join(' · ')||'Yok')+'</p><p>Bu oyuncuların kayıtları eksik olabilir. Başarısız veya oynamadı olarak değerlendirilmezler.</p></details></div>';
}
export function installAnalyticsStyles(){
 if(document.getElementById('report-analytics-style'))return;
 const style=document.createElement('style');style.id='report-analytics-style';style.textContent=
 '.ra-keeper-deep{display:grid;gap:6px;margin-top:10px}.ra-keeper-detail{background:#eaf3f7;border:1px solid #b4cbd9;border-radius:9px;padding:9px;min-width:0}.ra-keeper-detail>summary{font-size:14px!important;line-height:1.35;color:#20556b!important;overflow-wrap:anywhere}.ra-keeper-detail p{font-size:13px}.ra-keeper-person{border:1px solid #b8d3df;border-radius:12px;padding:12px;margin:10px 0;background:#f4f9fc;min-width:0}.ra-keeper-person>summary{margin:0;overflow-wrap:anywhere}.ra-keeper-person>summary strong{font-size:16px}.ra-keeper-person>summary span{display:block;font-size:13px;margin:5px 0;color:#426579}.ra-keeper-metrics{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:12px}.ra-keeper-metrics div{padding:9px;background:#e4f1f4;border-radius:8px;overflow-wrap:anywhere}.ra-keeper-metrics strong,.ra-keeper-metrics small{display:block}.ra-keeper-metrics small{font-size:12px}.ra-keeper-person .ra-more summary{font-size:14px}.monthly-report{width:min(96vw,840px)!important;box-sizing:border-box;color:#15334f;background:#f6faff;max-height:92dvh;overflow:auto}.monthly-report>header{display:flex;align-items:center;justify-content:space-between;gap:10px}.monthly-report>header h2{font-size:clamp(18px,4vw,28px);display:flex;align-items:center;gap:10px}.monthly-report>header img{object-fit:contain}.monthly-report select{max-width:100%;font:inherit;padding:10px}.ra-analysis{font-family:Arial,sans-serif}.ra-card{background:white;border:1px solid #c5d8e7;border-radius:16px;padding:18px;margin:16px 0;color:#163957;overflow:hidden}.ra-blue{background:#eaf3ff}.ra-mint{background:#e4f5ed}.ra-card h3,.ra-card summary{font-size:clamp(17px,4vw,23px);font-weight:800;margin:0 0 14px;color:#153857}.ra-card summary{cursor:pointer}.ra-card p{font-size:14px;line-height:1.6}.ra-duo{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;text-align:center}.ra-duo strong{display:block;font-size:26px;color:#12395e}.ra-duo small{display:block;font-size:12px}.ra-share{min-width:0}.ra-ring{width:min(160px,32vw);aspect-ratio:1;margin:auto;border-radius:50%;background:conic-gradient(var(--ring) var(--progress),#c2d5e7 0);display:grid;place-items:center}.ra-ring span{background:#f9fcff;border-radius:50%;width:78%;height:78%;display:flex;flex-direction:column;justify-content:center;font-size:12px;font-weight:700}.ra-tag{display:inline-block;background:#d1e7fa;color:#163e61;border-radius:12px;padding:7px 12px;font-weight:700}.ra-chart{width:100%;height:auto;display:block;overflow:visible}.ra-chart text{font:15px Arial;fill:#244867}.ra-tabs,.ra-share-tools{display:flex;gap:10px;flex-wrap:wrap;margin:12px 0}.ra-tabs button,.ra-share-tools button{background:#edf5fc;color:#173957;border:1px solid #a9c4dc;padding:12px;border-radius:10px;font-weight:700;min-height:44px}.ra-tabs button[aria-pressed=true]{background:#173f72;color:white}.ra-bar-row{display:grid;grid-template-columns:minmax(110px,1fr) 1fr 60px;gap:10px;align-items:center;margin:16px 0;font-size:14px}.ra-bar-row b{overflow-wrap:anywhere}.ra-track{background:#ccddec;border-radius:7px;overflow:hidden;height:16px}.ra-track span{display:block;background:#176d87;height:100%}.ra-scroll{overflow:auto}.ra-scroll table{border-collapse:collapse;width:100%;min-width:440px;font-size:13px}.ra-scroll th,.ra-scroll td{text-align:left;padding:11px;border-bottom:1px solid #c8d8e6;white-space:normal;min-width:65px}.ra-scroll th{background:#d5e6f5;color:#153452}.ra-note{padding:10px;border-left:4px solid #477a9f;background:#f7fbff}.ra-export-pages img{display:block;width:100%;margin:12px 0}.ra-export-pages a{display:block;padding:12px;background:#173f72;color:white;border-radius:10px;text-align:center;margin-bottom:16px}@media(max-width:460px){.monthly-report{padding:12px}.ra-card{padding:13px}.ra-bar-row{grid-template-columns:minmax(90px,1fr) .8fr 48px;font-size:12px}.ra-duo strong{font-size:23px}}';
 style.textContent+=' .monthly-report .monthly-body{padding:4px}.monthly-report .ra-card{box-shadow:none!important;border:1px solid #bcd4e8!important;padding:20px!important;margin:16px 0!important}.monthly-report .ra-card h3{font-size:22px!important;line-height:1.2!important;letter-spacing:.01em!important}.monthly-report .ra-card p{font-size:14px!important;line-height:1.5!important}.monthly-report .ra-subtitle{margin:4px 0 12px!important}.monthly-report .ra-footnote{font-size:12px!important;border-top:1px solid #b9d0e3;padding-top:12px;margin-bottom:0}.monthly-report .ra-more{padding:10px 0;background:transparent!important;border:0!important}.monthly-report .ra-more summary{font-size:13px!important;margin:5px 0!important;color:#305c7f!important}.monthly-report .ra-scroll table{min-width:0!important;table-layout:fixed;font-size:12px!important}.monthly-report .ra-scroll th,.monthly-report .ra-scroll td{padding:9px 7px!important;min-width:0;overflow-wrap:anywhere;word-break:normal!important}.monthly-report .ra-scroll th:first-child{width:40%}.monthly-report .ra-bar-row{grid-template-columns:minmax(110px,1.2fr) 1fr 58px;font-size:14px!important;margin:15px 0!important}.monthly-report .ra-bar-row b{font-weight:700!important;line-height:1.25!important}.monthly-report .ra-bar-row strong{font-size:14px!important;white-space:nowrap}.monthly-report .ra-waiting{background:#f1f5f9!important}.monthly-report .ra-share-tools{position:sticky;top:70px;z-index:2;background:#f5faff;padding:8px 0}.monthly-report .ra-share-tools button{flex:1;font-size:12px!important;padding:9px!important}.monthly-report .ra-tabs button{min-width:100px;font-size:14px!important}.monthly-report .ra-blue{background:linear-gradient(120deg,#eaf4ff,#dceafa)!important}.monthly-report .ra-mint{background:linear-gradient(120deg,#e7f8ee,#d5eee6)!important}@media(max-width:460px){.monthly-report .ra-card{padding:13px!important}.monthly-report .ra-card h3{font-size:19px!important}.monthly-report .ra-bar-row{grid-template-columns:minmax(95px,1.2fr) .9fr 48px;font-size:12px!important}.monthly-report .ra-bar-row strong{font-size:12px!important}.monthly-report .ra-share-tools{top:62px}.monthly-report .ra-scroll th,.monthly-report .ra-scroll td{padding:8px 5px!important;font-size:11px!important}}';
 style.textContent+='.monthly-report .ra-wide table{min-width:600px!important;table-layout:auto!important}.monthly-report .ra-wide th:first-child{width:auto}';
 document.head.append(style);
}

export function comebackPerformances(games,month){
 const ordered=games.slice().sort((a,b)=>String(a.match_date).localeCompare(String(b.match_date))||String(a.created_at||'').localeCompare(String(b.created_at||''))||String(a.id||'').localeCompare(String(b.id||'')));
 const isPlayed=g=>g.status==='OYNADI',isAbsent=g=>g.confirmed_absent===true;
 const rated=rows=>rows.filter(g=>n(g.points)!==null&&n(g.points)>=0&&n(g.points)<=10);
 const average=rows=>rows.length?rows.reduce((s,g)=>s+n(g.points),0)/rows.length:null;
 const results=[];let gap=0,prior=-1;
 for(let i=0;i<ordered.length;i++){
  const game=ordered[i];
  if(isAbsent(game)){if(prior>=0)gap++;continue;}
  if(!isPlayed(game)){gap=0;prior=-1;continue;}
  if(gap>=2&&prior>=0&&(!month||String(game.match_date).slice(0,7)===month)){
   const before=[];for(let j=prior;j>=0&&before.length<3;j--){if(!isPlayed(ordered[j]))break;before.unshift(ordered[j]);}
   const after=[];for(let j=i;j<ordered.length&&after.length<3;j++){if(!isPlayed(ordered[j]))break;after.push(ordered[j]);}
   const old=rated(before),now=rated(after),oldAvg=average(old),newAvg=average(now),enough=old.length>=2&&now.length>=2;
   results.push({returnGame:game,missed:gap,before,after,beforeRated:old.length,afterRated:now.length,beforeAvg:oldAvg,afterAvg:newAvg,delta:enough?newAvg-oldAvg:null,enough});
  }
  gap=0;prior=i;
 }
 return results;
}
function comebackCard(history,month,players){
 const personal=!players;
 const rows=personal?comebackPerformances(history,month).map(r=>({...r,name:''})):players.flatMap(p=>comebackPerformances(playerGames(history,p.id),month).map(r=>({...r,name:p.full_name})));
 rows.sort((a,b)=>Number(b.enough)-Number(a.enough)||String(b.returnGame.match_date).localeCompare(String(a.returnGame.match_date)));
 return '<details class="ra-card"><summary>GERİ DÖNÜŞ PERFORMANSI'+(personal?'M':'')+'</summary>'+
 (rows.length?table([...(personal?[]:['Oyuncu']),'Dönüş maçı','Ara','Önce → sonra','Puanlı maç','Değişim'],rows.map(r=>[...(personal?[]:[r.name]),r.returnGame.match_date.split('-').reverse().join('.')+' · '+(r.returnGame.opponent||'—'),r.missed+' maç',f(r.beforeAvg)+' → '+f(r.afterAvg),r.beforeRated+' → '+r.afterRated,r.delta==null?'Veri yetersiz':(r.delta>0?'+':'')+f(r.delta)])):'<p>Rapor dönemida doğrulanmış en az 2 maçlık aradan dönüş kaydı bulunamadı. Katılım bilgisi eksik maçlar ara olarak sayılmaz.</p>')+
 '<p>Doğrulanmış en az 2 oynamama kaydından sonraki dönüşler gösterilir. Aradan önceki ve dönüşten sonraki en fazla 3 ardışık oynanan maç karşılaştırılır. Yorum için her iki tarafta en az 2 puan gerekir. Sezon içindeki ay geçişleri dikkate alınır.</p><p>Sakatlık veya izin nedeni bu veriden çıkarılmaz. Eksik katılım kaydı olan yerde analiz durur. Yeni maç veya puan kaydı geldikçe sonuç değişebilir.</p></details>';
}
export function seasonRosterSnapshot(players,overview,personal=false,periodGames=null){
 const rows=players.map(p=>{const s=p.season_stats||{},rate=overview?.players?.[p.id]?.percent;return [p.full_name,n(s.matches)??0,n(s.goals)??0,n(s.assists)??0,n(s.man_of_match)??0,rate==null?'—':'%'+f(rate),...(periodGames?[playerGames(periodGames,p.id).filter(g=>g.status==='OYNADI').length?playerGames(periodGames,p.id).filter(g=>g.status==='OYNADI').length+' maç kaydı':'Bu dönemde maç kaydı yok']:[])];});
 return '<details open class="ra-card ra-full-roster"><summary>'+ (personal?'GÜNCEL SEZON TOPLAMLARIM':'TÜM OYUNCULAR · '+players.length+' KİŞİ · SEZON TOPLAMLARI')+'</summary>'+
 (!personal&&overview?table(['Maç','G','B','M','Atılan gol','Yenilen gol'],[[overview.matches,overview.wins,overview.draws,overview.losses,overview.goals,overview.conceded]]):'')+
 table(['Oyuncu','Maç','Gol','Asist','Maçın adamı','Başarı',...(periodGames?['Dönem kaydı']:[])],rows)+
 '<p>Seçilen sezonun güncel oyuncu ve istatistik kayıtlarıdır. Ay filtresi bu toplamları değiştirmez. Yukarıdaki aylık analizler yalnız tarihli maç kartlarından hesaplanır. Geçmiş toplamların ay bazında kaydı yoksa aylara dağıtılmaz.</p></details>';
}
