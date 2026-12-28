const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const monthLabel=m=>new Intl.DateTimeFormat('tr-TR',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(m+'T12:00:00Z'));
function style(){
 if(document.getElementById('mksk-report-screen-style'))return;
 const s=document.createElement('style');s.id='mksk-report-screen-style';s.textContent=
 '#mksk-report-screen{display:grid;gap:10px;margin:12px 0 18px;color:#173b56}'+
 '#mksk-report-screen .rs-card{border:1px solid #96b6c6;border-left:5px solid #28547a;border-radius:13px;background:#eef4fa;padding:12px;min-width:0;overflow-wrap:anywhere}'+
 '#mksk-report-screen .rs-puantaj{border-left-color:#087c78;background:#e3f3f0}'+
 '#mksk-report-screen .rs-head{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}'+
 '#mksk-report-screen strong{font-size:15px}#mksk-report-screen small{font-size:12px;color:#415c70}'+
 '#mksk-report-screen .rs-stats{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0}'+
 '#mksk-report-screen .rs-stats span{background:#fff;border:1px solid #bbcfdb;border-radius:8px;padding:5px 9px;font-size:13px}'+
 '#mksk-report-screen .rs-row{display:flex;justify-content:space-between;gap:8px;border-bottom:1px solid #c6d8e2;padding:6px 2px;font-size:12px}'+
 '#mksk-report-screen .rs-list{max-height:240px;overflow:auto}#mksk-report-screen .rs-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:9px}'+
 '#mksk-report-screen button{border:0;border-radius:8px;padding:8px 12px;background:#224d70;color:white;font:inherit;font-size:12px;font-weight:700;cursor:pointer}'+
 '#mksk-report-screen .rs-ack{background:#087c78}#mksk-report-screen summary{cursor:pointer;font-size:12px;font-weight:700;padding:5px 0}';
 document.head.append(s);
}
function contents(item){
 const r=item.report||{};
 if(item.kind==='puantaj'){
  const ps=r.players||[],ms=r.matches||[],sum=k=>ps.reduce((n,p)=>n+Number(p.counts?.[k]||0),0);
  return {stats:[ms.length+' maç',ps.length+' oyuncu',sum('played')+' katılım',sum('unknown')+' eksik bilgi'],
   rows:ps.map(p=>[p.name,(p.counts?.played||0)+' oynadı · '+(p.counts?.absent||0)+' oynamadı · '+(p.counts?.leave||0)+' izinli'])};
 }
 const gs=(r.games||[]).filter(g=>String(g.match_date).slice(0,7)===item.month.slice(0,7)&&g.our_score!=null&&g.opponent_score!=null);
 const wins=gs.filter(g=>+g.our_score>+g.opponent_score).length,draws=gs.filter(g=>+g.our_score===+g.opponent_score).length;
 const names=new Map((r.players||[]).map(p=>[p.id,p.full_name])),tot=new Map();
 for(const g of gs)for(const e of (Array.isArray(g.player_entries)?g.player_entries:[])){
  if(!e.player_id)continue;
  const v=tot.get(e.player_id)||{g:0,a:0};v.g+=Number(e.goals||0);v.a+=Number(e.assists||0);tot.set(e.player_id,v);
 }
 return {stats:[gs.length+' maç',wins+' galibiyet',draws+' beraberlik',(gs.length-wins-draws)+' mağlubiyet'],
 rows:[...tot].map(([id,v])=>[names.get(id)||'Oyuncu',v.g+' gol · '+v.a+' asist'])};
}
export function mountReportScreen({db,userId,openPuantaj,openGeneral}){
 const anchor=document.querySelector('#admin-view .admin-heading');if(!anchor||!db)return;
 style();let box=document.getElementById('mksk-report-screen');if(box&&box.dataset.user!==String(userId)){box.remove();box=null;}
 if(!box){box=document.createElement('section');box.id='mksk-report-screen';anchor.after(box);}
 if(box.dataset.started)return;box.dataset.started='1';box.dataset.user=String(userId);
 let busy=false;
 async function refresh(){
  if(busy||!box.isConnected||document.hidden||document.querySelector('#admin-view')?.classList.contains('hidden'))return;
  busy=true;
  try{
   const {data,error}=await db.rpc('club_report_screen',{p_action:'list',p_data:{}});if(error)throw error;
   box.replaceChildren();
   for(const item of (data||[])){
    const c=document.createElement('article');c.className='rs-card rs-'+item.kind;
    const v=contents(item),title=item.kind==='puantaj'?'MKSK PUANTAJ':'GENEL AYLIK RAPOR';
    c.innerHTML='<div class="rs-head"><strong>'+title+'</strong><small>'+esc(monthLabel(item.month))+' · '+esc(item.season)+'</small></div>'+
     '<div class="rs-stats">'+v.stats.map(x=>'<span>'+esc(x)+'</span>').join('')+'</div>'+
     (v.rows.length?'<details '+(!item.read?'open':'')+'><summary>Oyuncu ayrıntıları · '+v.rows.length+'</summary><div class="rs-list">'+v.rows.map(x=>'<div class="rs-row"><b>'+esc(x[0])+'</b><span>'+esc(x[1])+'</span></div>').join('')+'</div></details>':'')+
     '<div class="rs-actions"><button type="button" data-open>Raporu aç</button>'+(item.read?'<small>Okundu</small>':'<button type="button" class="rs-ack" data-ack>Okudum</button>')+'</div><small data-error role="status"></small>';
    c.querySelector('[data-open]').onclick=()=>item.kind==='puantaj'?openPuantaj(item.month,item.season):openGeneral(item.month,item.season);
    const ack=c.querySelector('[data-ack]');if(ack)ack.onclick=async()=>{ack.disabled=true;try{
     const r=await db.rpc('club_report_screen',{p_action:'ack',p_data:{kind:item.kind,season:item.season,month:item.month}});if(r.error)throw r.error;
     setTimeout(()=>void refresh(),0);
    }catch(e){c.querySelector('[data-error]').textContent='Onay kaydedilemedi. Tekrar dene.';ack.disabled=false;}};
    box.append(c);
   }
  }catch(e){if(!box.children.length){const b=document.createElement('button');b.textContent='Aylık raporları yeniden yükle';b.onclick=()=>void refresh();box.append(b);}}
  finally{busy=false;}
 }
 void refresh();
 const timer=setInterval(()=>{if(!box.isConnected){clearInterval(timer);document.removeEventListener('visibilitychange',onVisible);return;}void refresh();},900000);
 const onVisible=()=>{if(!document.hidden)void refresh();};document.addEventListener('visibilitychange',onVisible);
}