import {openStatisticsShare,shareButton} from './statistics-share.js?v=20261228-share-permission-1';
import {performanceCards} from './performance-cards.js?v=20261224-performance-1';
const esc=v=>String(v??'—').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const n=v=>v==null||v===''||typeof v==='boolean'||!Number.isFinite(Number(v))?null:Number(v);
const f=v=>v==null?'—':Number(v).toLocaleString('tr-TR',{maximumFractionDigits:2});
const label=m=>new Intl.DateTimeFormat('tr-TR',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(m+'T12:00:00Z'));
const key=r=>r.season+'|'+r.month;
const monthGames=(data,m)=> (data?.games||[]).filter(g=>String(g.match_date).slice(0,7)===m.slice(0,7));
const score=g=>n(g.our_score)!==null&&n(g.opponent_score)!==null;
const entries=g=>Array.isArray(g.player_entries)?g.player_entries:[];
const valid=(v,max=Infinity)=>n(v)!==null&&n(v)>=0&&n(v)<=max?n(v):null;
function team(gs){
 const s=gs.filter(score),w=s.filter(g=>n(g.our_score)>n(g.opponent_score)).length,d=s.filter(g=>n(g.our_score)===n(g.opponent_score)).length;
 return {matches:gs.length,wins:s.length?w:null,draws:s.length?d:null,losses:s.length?s.length-w-d:null,goals:s.length?s.reduce((a,g)=>a+n(g.our_score),0):null,against:s.length?s.reduce((a,g)=>a+n(g.opponent_score),0):null,rate:s.length?100*w/s.length:null,scored:s.length};
}
function player(gs,id){
 const ps=gs.flatMap(g=>entries(g).filter(p=>p.player_id===id));
 const sum=k=>ps.length&&ps.every(p=>valid(p[k])!==null)?ps.reduce((a,p)=>a+valid(p[k]),0):null;
 const ratings=ps.map(p=>valid(p.points,10)).filter(v=>v!==null);
 const awards=ps.map(p=>p.man_of_match===true?1:p.man_of_match===false?0:valid(p.man_of_match));
 return {matches:ps.length,goals:sum('goals'),assists:sum('assists'),avg:ratings.length?ratings.reduce((a,b)=>a+b,0)/ratings.length:null,awards:awards.length&&awards.every(v=>v!==null)?awards.reduce((a,b)=>a+b,0):null,rated:ratings.length,goalRate:ps.length&&sum('goals')!==null?sum('goals')/ps.length:null,assistRate:ps.length&&sum('assists')!==null?sum('assists')/ps.length:null};
}
const teamMetrics=[['Maç','matches'],['Galibiyet','wins'],['Beraberlik','draws'],['Mağlubiyet','losses'],['Atılan gol','goals'],['Yenilen gol','against'],['Galibiyet oranı (%)','rate']];
const playerMetrics=[['Oynanan maç','matches'],['Gol','goals'],['Asist','assists'],['Ort. puan','avg'],['Maçın adamı','awards'],['Gol / maç','goalRate'],['Asist / maç','assistRate']];
function table(metrics,a,b,la,lb){
 return '<div class="ma-table"><table><thead><tr><th>Gösterge</th><th>'+esc(la)+'</th><th>'+esc(lb)+'</th><th>Fark</th></tr></thead><tbody>'+metrics.map(([label,k])=>{const x=a[k]??null,y=b[k]??null,delta=x===null||y===null?null:Math.round((y-x)*100)/100;return '<tr><th>'+esc(label)+'</th><td>'+f(x)+'</td><td>'+f(y)+'</td><td>'+(delta===null?'—':(delta>0?'+':'')+f(delta))+'</td></tr>';}).join('')+'</tbody></table></div>';
}
function singleTable(metrics,values,period){return '<div class="ma-table"><table><thead><tr><th>Gösterge</th><th>'+esc(period)+'</th></tr></thead><tbody>'+metrics.map(([l,k])=>'<tr><th>'+esc(l)+'</th><td>'+f(values[k])+'</td></tr>').join('')+'</tbody></table></div>';}
function note(a,b){
 const parts=[];
 if(a.avg!==null&&b.avg!==null){const d=Math.round((b.avg-a.avg)*100)/100;parts.push(d===0?'Ortalama puan aynı kaldı.':'Ortalama puan '+f(Math.abs(d))+' puan '+(d>0?'arttı.':'azaldı.'));}
 if(a.goalRate!==null&&b.goalRate!==null)parts.push('Gol / maç '+f(a.goalRate)+' → '+f(b.goalRate)+'.');
 if(a.assistRate!==null&&b.assistRate!==null)parts.push('Asist / maç '+f(a.assistRate)+' → '+f(b.assistRate)+'.');
 return parts.join(' ')||'Karşılaştırmalı yorum için yeterli kayıt yok.';
}
export async function openMonthlyArchive(db,{openAuthorization=null,initialPeriod=null}={}){
 if(!db||document.querySelector('.monthly-archive[open]'))return;
 const dialog=document.createElement('dialog');dialog.className='monthly-archive';
 dialog.innerHTML='<header><div><small>MKSK · RAPOR MERKEZİ</small><h2>AYLIK ARŞİV</h2></div><button type="button" data-close>Kapat ×</button></header><p role="status">Arşiv yükleniyor…</p><div data-main hidden></div>';
 if(!document.getElementById('monthly-archive-style')){
  const s=document.createElement('style');s.id='monthly-archive-style';s.textContent='.monthly-archive{width:min(94vw,800px);max-height:92dvh;box-sizing:border-box;overflow:auto;border:1px solid #8db2c8;border-radius:18px;background:#f3f8fc;color:#173957;padding:clamp(12px,3vw,24px)}.monthly-archive header{display:flex;align-items:center;justify-content:space-between;gap:10px}.monthly-archive h2{font-size:22px;margin:4px 0}.monthly-archive button,.monthly-archive select,.monthly-archive input[type=search]{font:inherit;box-sizing:border-box;border:1px solid #93afc1;border-radius:9px;padding:10px;max-width:100%}.monthly-archive button{background:#205578;color:white;font-weight:700;cursor:pointer}.monthly-archive label{display:block;font-size:14px;font-weight:700}.monthly-archive select,.monthly-archive input[type=search]{display:block;width:100%;margin-top:5px;background:white;color:#173957}.ma-periods,.ma-tabs{display:flex;gap:10px;flex-wrap:wrap;margin:12px 0}.ma-periods label{flex:1;min-width:125px}.ma-tabs button[aria-pressed=true]{background:#08766f}.ma-table{overflow:auto}.ma-table table{width:100%;border-collapse:collapse;font-size:13px}.ma-table td,.ma-table th{padding:8px 5px;text-align:left;border-bottom:1px solid #c5d6e2;overflow-wrap:anywhere}.ma-card,.monthly-archive details{border:1px solid #bdd1de;border-radius:12px;background:#fff;padding:12px;margin:10px 0;min-width:0}.monthly-archive summary{cursor:pointer;font-weight:700;font-size:14px;overflow-wrap:anywhere}.ma-choices{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(145px,100%),1fr));gap:6px;max-height:180px;overflow:auto}.ma-choices label{display:flex;align-items:center;gap:6px;font-size:13px}.ma-choices input{width:18px;height:18px;flex:none}.monthly-archive [data-former]{width:18px;height:18px;vertical-align:middle}.monthly-archive [data-compare][aria-pressed=true]{background:#08766f}.ma-card p,.monthly-archive details p{font-size:14px;line-height:1.5}.monthly-archive [hidden]{display:none!important}.monthly-report [data-group-player]>summary{font-size:16px!important;line-height:1.35!important;font-weight:750!important;overflow-wrap:anywhere}.monthly-report .player-multi .pm-list{max-height:155px!important}.monthly-report .player-multi .pm-list label{font-size:13px!important;line-height:1.3!important}.monthly-report .player-multi summary{font-size:15px!important}.monthly-report [data-group-player] h4{font-size:16px!important}';document.head.append(s);
 }
 document.body.append(dialog);dialog.querySelector('[data-close]').onclick=()=>dialog.close();dialog.addEventListener('close',()=>dialog.remove(),{once:true});dialog.showModal();
 const status=dialog.querySelector('[role=status]'),main=dialog.querySelector('[data-main]');
 const rpc=async(name,args={})=>{const r=await db.rpc(name,args);if(r.error)throw r.error;return r.data;};
 try{
  const access=await rpc('club_monthly_archive_access');if(!access.allowed)throw Error('Aylık arşiv erişim yetkin yok.');
  const [list,roster]=await Promise.all([rpc('club_monthly_archive_list'),rpc('club_monthly_archive_roster')]);if(!dialog.open)return;
  if(!list.length){status.textContent='Henüz tamamlanmış ay arşivi yok.';return;}
  main.innerHTML='<p>Bir ay seç veya iki ayı karşılaştır.</p><div class="ma-tabs"><button type="button" data-compare aria-pressed="false">Ay karşılaştır</button></div><div class="ma-periods"><label data-first hidden>İlk ay<select data-a></select></label><label><span data-b-label>Rapor ayı</span><select data-b></select></label></div><div class="ma-tabs"><button type="button" data-view="team">Takım raporu</button><button type="button" data-view="players">Oyuncu raporları</button></div><details data-picker hidden><summary>Oyuncu seç (isteğe bağlı)</summary><input type="search" placeholder="Oyuncu ara" aria-label="Oyuncu ara"><label><input type="checkbox" data-former> Dönemde oynayan eski oyuncuları da göster</label><div class="ma-choices"></div><button type="button" data-all>Herkesi göster</button></details><div data-output></div>'+
   (access.manage?'<details data-settings><summary>Arşiv ayarları</summary><p>Bildirim ve erişim izinleri Yetkilendirme ekranından yönetilir.</p><button type="button" data-auth>Yetkilendirmeye git</button><button type="button" data-refresh>Seçili ay arşivini güncelle</button></details>':'');
  main.hidden=false;const a=main.querySelector('[data-a]'),b=main.querySelector('[data-b]'),out=main.querySelector('[data-output]'),picker=main.querySelector('[data-picker]');
  list.forEach((r,i)=>{a.add(new Option(label(r.month)+' · '+r.season,String(i)));b.add(new Option(label(r.month)+' · '+r.season,String(i)));});a.value=String(Math.min(1,list.length-1));b.value=String(Math.max(0,list.findIndex(r=>initialPeriod&&r.season===initialPeriod.season&&r.month===initialPeriod.month)));
  let view='team',compare=false,selected=new Set(),players=[],revision=0,cache=new Map();
  let currentShare='';const share=shareButton('AYLIK ARŞİV',()=>currentShare);out.before(share);share.hidden=true;
  const compareButton=main.querySelector('[data-compare]'),former=picker.querySelector('[data-former]');
  const fetchData=async i=>{const r=list[Number(i)],k=key(r);if(!cache.has(k))cache.set(k,await rpc('club_monthly_archive_get',{p_season:r.season,p_month:r.month}));return cache.get(k);};
  function drawPicker(){const box=picker.querySelector('.ma-choices'),top=box.scrollTop,query=picker.querySelector('input').value.toLocaleLowerCase('tr-TR');box.replaceChildren();for(const p of players){if(!p.full_name.toLocaleLowerCase('tr-TR').includes(query))continue;const l=document.createElement('label'),c=document.createElement('input');c.type='checkbox';c.checked=selected.has(p.id);c.onchange=()=>{c.checked?selected.add(p.id):selected.delete(p.id);void render();};l.append(c,document.createTextNode(p.full_name+(p.former?' · Eski kadro':'')));box.append(l);}box.scrollTop=top;}
  async function render(){
   const ticket=++revision;status.textContent='Rapor hazırlanıyor…';
   try{
    const [da,dbb]=await Promise.all([fetchData(compare?a.value:b.value),fetchData(b.value)]);if(ticket!==revision||!dialog.open)return;
    const ga=monthGames(da,list[Number(compare?a.value:b.value)].month),gb=monthGames(dbb,list[Number(b.value)].month);
    const la=label(list[Number(compare?a.value:b.value)].month),lb=label(list[Number(b.value)].month);
    const map=new Map(roster.map(p=>[p.id,p]));
    const playedIds=new Set([...ga,...gb].flatMap(g=>entries(g).map(p=>p.player_id)));
    if(former.checked)for(const p of [...(da.players||[]),...(dbb.players||[])])if(playedIds.has(p.id)&&!map.has(p.id))map.set(p.id,{...p,former:true});
    players=[...map.values()].sort((x,y)=>Number(!!x.former)-Number(!!y.former)||x.full_name.localeCompare(y.full_name,'tr'));
    const metricTable=(metrics,x,y)=>compare?table(metrics,x,y,la,lb):singleTable(metrics,y,lb);
    picker.hidden=view!=='players';drawPicker();main.querySelectorAll('[data-view]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.view===view)));
    const metricText=(metrics,x,y)=>metrics.map(([label,k])=>label+': '+(compare?f(x[k])+' → ':'')+f(y[k])).join(' · ');
    const heading='MECİDİYE KARAHİSAR SPOR KULÜBÜ\nAYLIK ARŞİV · '+(compare?la+' / ':'')+lb;
    if(view==='team'){
     const ta=team(ga),tb=team(gb);currentShare=heading+'\nTAKIM RAPORU\n'+metricText(teamMetrics,ta,tb);
     out.innerHTML='<section class="ma-card"><h3>'+(compare?'TAKIM KARŞILAŞTIRMASI':'TAKIM RAPORU')+'</h3>'+metricTable(teamMetrics,ta,tb)+'<p>Skor kaydı olan maçlar sonuç oranına dahil edilir.</p></section>'+
     '<details><summary>'+esc(lb)+' · Takım maçları</summary>'+(gb.length?gb.map(g=>'<p>'+esc(String(g.match_date).split('-').reverse().join('.'))+' · '+esc(g.opponent)+' · '+(score(g)?f(g.our_score)+'–'+f(g.opponent_score):'Skor eksik')+'</p>').join(''):'<p>Maç kaydı yok.</p>')+'</details>';
    }else{
     const rows=players.map(p=>({p,x:player(ga,p.id),y:player(gb,p.id)})).filter(r=>!selected.size||selected.has(r.p.id));
     currentShare=heading+'\nOYUNCU RAPORLARI\n'+rows.map(({p,x,y})=>p.full_name+'\n'+metricText(playerMetrics,x,y)).join('\n\n');
     out.innerHTML='<p>'+rows.length+' oyuncu gösteriliyor · Güncel kadro '+roster.length+' kişi · Seçili dönemlerde '+playedIds.size+' farklı oyuncunun maç kaydı var.</p><p>Ayrıntı için isme dokun.</p>'+rows.map(({p,x,y})=>'<details data-archive-player="'+esc(p.id)+'"><summary>'+esc(p.full_name)+' · '+y.matches+' maç</summary>'+metricTable(playerMetrics,x,y)+'<p>'+esc(note(x,y))+'</p><p>Puanlı maç '+x.rated+' → '+y.rated+'</p></details>').join('');
    }
    share.hidden=false;
    if(view==='players')out.querySelectorAll('[data-archive-player]').forEach(node=>{
     const id=node.dataset.archivePlayer,p=players.find(x=>x.id===id),x=player(ga,id),y=player(gb,id);
     node.append(shareButton('OYUNCU AYLIK RAPORU',()=>heading+'\n'+p.full_name+'\n'+metricText(playerMetrics,x,y)));
     node.addEventListener('toggle',()=>{
     if(!node.open)return;out.querySelectorAll('[data-archive-player][open]').forEach(other=>{if(other!==node)other.open=false;});if(node.dataset.loaded)return;node.dataset.loaded='1';
     const id=node.dataset.archivePlayer,p=players.find(x=>x.id===id);
     const rows=gs=>gs.flatMap(g=>entries(g).filter(x=>x.player_id===id).map(x=>({...g,...x,status:'OYNADI'})));
     node.insertAdjacentHTML('beforeend',performanceCards(rows(gb),[],p,null));
    });});
    status.textContent='Arşiv kayıtları gösteriliyor. Eksik değerler — olarak görünür.';
   }catch(error){status.textContent=error.message||'Arşiv yüklenemedi.';}
  }
  compareButton.disabled=list.length<2;
  compareButton.onclick=()=>{compare=!compare;compareButton.setAttribute('aria-pressed',String(compare));main.querySelector('[data-first]').hidden=!compare;main.querySelector('[data-b-label]').textContent=compare?'İkinci ay':'Rapor ayı';if(compare){const prev=Math.min(Number(b.value)+1,list.length-1);a.value=String(prev);}selected.clear();void render();};
  a.onchange=b.onchange=()=>{selected.clear();void render();};former.onchange=()=>{selected.clear();void render();};main.querySelectorAll('[data-view]').forEach(x=>x.onclick=()=>{view=x.dataset.view;void render();});
  picker.querySelector('input').oninput=drawPicker;picker.querySelector('[data-all]').onclick=()=>{selected.clear();void render();};
  if(access.manage){
   main.querySelector('[data-auth]').onclick=()=>{if(!openAuthorization){status.textContent='Yetkilendirme açılamadı.';return;}dialog.close();openAuthorization();};
   main.querySelector('[data-refresh]').onclick=async()=>{const r=list[Number(b.value)];if(!confirm(label(r.month)+' arşivi güncel maç kayıtlarından yeniden oluşturulsun mu?'))return;try{await rpc('club_monthly_archive_refresh',{p_season:r.season,p_month:r.month});cache.delete(key(r));await render();status.textContent='Arşiv güncellendi.';}catch(e){status.textContent=e.message||'Arşiv güncellenemedi.';}};
  }
  await render();
 }catch(error){status.textContent=error.message||'Arşiv açılamadı.';}
}
