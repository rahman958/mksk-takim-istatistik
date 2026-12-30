import {loadPlayerDossierSections,openPlayerDossierShare} from './player-dossier-share.js?v=20270101-general-1';
import {canReportShare} from './report-share-policy.js?v=20261228-permission-1';

const node=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;};
const norm=s=>String(s||'').toLocaleLowerCase('tr-TR').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i');
async function pages(fn){const rows=[];for(let i=0;;i+=500){const r=await fn().range(i,i+499);if(r.error)throw r.error;rows.push(...(r.data||[]));if((r.data||[]).length<500)return rows;}}
function styles(){
 if(document.getElementById('mksk-general-dossier-style'))return;
 const s=node('style');s.id='mksk-general-dossier-style';s.textContent=
 '.mgd{box-sizing:border-box;width:min(850px,calc(100vw - 18px));max-width:calc(100vw - 18px);max-height:91dvh;overflow:auto;overscroll-behavior:contain;background:#eef5f8;color:#173953;border:1px solid #91aebd;border-radius:16px;padding:12px;font:15px/1.4 Arial}'+
 '.mgd::backdrop{background:#10273eaa}.mgd *{box-sizing:border-box;min-width:0;overflow-wrap:anywhere}.mgd [hidden]{display:none!important}.mgd header{background:#123452;color:#fff;border-radius:10px;padding:10px;display:flex;align-items:center;justify-content:space-between;gap:8px}.mgd header h2{font:700 18px Arial;color:white!important;margin:0}.mgd button{font:700 13px/1.3 Arial;background:#176675!important;color:white!important;-webkit-text-fill-color:white!important;border:1px solid #6292a4;border-radius:8px;padding:9px 11px;min-height:40px;white-space:normal;cursor:pointer;max-width:100%}.mgd input[type=search],.mgd select{width:100%;font:16px Arial;background:white;color:#173953;border:1px solid #92acbb;border-radius:8px;padding:9px}.mgd label{display:block;margin:8px 0;font-weight:700}.mgd .mgd-check{display:flex;align-items:center;gap:8px;font-weight:400;margin:5px 0}.mgd input[type=checkbox]{width:18px;height:18px;flex:none}.mgd .mgd-actions{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0}.mgd .mgd-picks{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(155px,100%),1fr));gap:3px 8px;max-height:220px;overflow:auto;padding:6px;background:#fff;border-radius:8px}.mgd details{border:1px solid #a9c0cd;border-radius:9px;background:white;margin:8px 0;padding:9px}.mgd summary{font-weight:700;cursor:pointer;color:#173953}.mgd .mgd-person>summary{font-size:16px}.mgd .mgd-block{border-left:3px solid #199f9a;background:#edf5f7;padding:8px;margin:6px 0}.mgd .mgd-block h3{font:700 14px Arial;color:#164b60!important;margin:2px 0 6px}.mgd .mgd-block p{white-space:pre-line;margin:4px 0;font-size:14px}.mgd .mgd-calendar{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(135px,100%),1fr));gap:5px}.mgd .mgd-day{padding:6px;border:1px solid #a9c0cd;border-radius:7px;background:#fff;font-size:12px}.mgd .mgd-day.played{background:#d5eee3}.mgd .mgd-day.absent{background:#f8e3e0}.mgd .mgd-day.other{background:#eee8d5}.mgd .mgd-note{font-size:13px;color:#36566a}.mgd .mgd-chart{display:flex;align-items:end;gap:8px;height:72px;margin:8px 0}.mgd .mgd-bar{flex:1;max-width:65px;text-align:center;background:#128b89;color:#fff;border-radius:4px 4px 0 0;font:700 12px Arial;min-height:18px;padding-top:2px}.mgd .mgd-sections{margin-top:9px}@media(max-width:420px){.mgd{padding:8px}.mgd header h2{font-size:15px}.mgd details{padding:7px}.mgd button{padding:8px}}';
 document.head.append(s);
}
function sectionView(s){
 const box=node('section',null,'mgd-block');box.append(node('h3',s.title));
 if(s.calendar?.length){
  const grid=node('div',null,'mgd-calendar');
  for(const m of s.calendar){const status=norm(m.status),cls=status==='oynadi'?'played':/oynamadi|gelmedi/.test(status)?'absent':'other';const cell=node('div',null,'mgd-day '+cls);cell.append(node('strong',String(m.date||'').slice(0,10).split('-').reverse().join('.')+' · '+(m.opponent||'—')),node('div',m.status));grid.append(cell);}box.append(grid);
 }else{
  if(s.chart?.some(v=>v!=null&&v>=0&&v<=10)){const chart=node('div',null,'mgd-chart');for(const v of s.chart){const bar=node('div',v==null?'—':String(v).replace('.',','),'mgd-bar');bar.style.height=Math.max(18,(Number(v)||0)*6)+'px';chart.append(bar);}box.append(chart);}
  for(const line of s.lines)box.append(node('p',line));
 }return box;
}
export function openPlayerGeneralDossier({db,can,season}){
 if(!db||!can('statistics')||!can('analytics'))return;
 styles();if(document.querySelector('.mgd[open]'))return;
 const d=node('dialog',null,'mgd');d.dataset.exportUi='true';d.innerHTML=
 '<header><h2>OYUNCU GENEL DOSYASI</h2><button type="button" data-close>KAPAT ×</button></header>'+
 '<p class="mgd-note">Oyuncuları seç, dönemi belirle ve tüm başlıkları aynı dosyada incele.</p>'+
 '<label>DÖNEM<select data-season></select></label>'+
 '<details open><summary>OYUNCU SEÇİMİ <span data-count></span></summary><label>ARA<input type="search" data-search placeholder="İsim veya forma numarası"></label>'+
 '<div class="mgd-actions"><button type="button" data-all>TÜMÜNÜ SEÇ</button><button type="button" data-none>SEÇİMİ TEMİZLE</button></div><div class="mgd-picks" data-picks></div></details>'+
 '<label class="mgd-check" data-private-label hidden><input type="checkbox" data-private> Yetkim olan özel kayıtları da göster</label>'+
 '<div class="mgd-actions"><button type="button" data-show>SEÇİLEN DOSYALARI GÖSTER</button></div>'+
 '<p role="status" class="mgd-note"></p><div data-results></div>';
 document.body.append(d);const q=s=>d.querySelector(s),period=q('[data-season]'),search=q('[data-search]'),picks=q('[data-picks]'),status=q('[role=status]'),results=q('[data-results]');
 q('[data-close]').onclick=()=>d.close();d.onclose=()=>d.remove();d.showModal();
 const chosen=new Set();let people=[],generation=0;
 period.append(new Option(season,season),new Option('Tüm sezonlar','all'));q('[data-private-label]').hidden=!(can('penalties')||can('leaves')||can('reports')||can('puantaj'));
 function drawPicks(){
  const term=norm(search.value);picks.replaceChildren();
  for(const p of people.filter(p=>norm(p.full_name+' '+(p.jersey_number??'')).includes(term))){
   const label=node('label',null,'mgd-check'),input=node('input');input.type='checkbox';input.checked=chosen.has(p.id);
   input.onchange=()=>{if(input.checked)chosen.add(p.id);else chosen.delete(p.id);q('[data-count]').textContent='· '+chosen.size+' seçili';};
   label.append(input,node('span',p.full_name.toLocaleUpperCase('tr-TR')+(p.jersey_number==null?'':' · #'+p.jersey_number)));picks.append(label);
  }q('[data-count]').textContent='· '+chosen.size+' seçili';
 }
 search.oninput=drawPicks;q('[data-all]').onclick=()=>{people.forEach(p=>chosen.add(p.id));drawPicks();};q('[data-none]').onclick=()=>{chosen.clear();drawPicks();};
 function show(){
  if(!chosen.size){status.textContent='Önce en az bir oyuncu seç.';return;}
  generation++;const ticket=generation,scope=period.value,priv=q('[data-private]').checked;results.replaceChildren();
  const selected=people.filter(p=>chosen.has(p.id));status.textContent=selected.length+' oyuncu seçildi. Dosyayı açmak için ismine dokun.';
  for(const p of selected){
   const card=node('details',null,'mgd-person'),summary=node('summary',p.full_name.toLocaleUpperCase('tr-TR')+' · '+(p.position||'—')),body=node('div',null,'mgd-sections');card.append(summary,body);results.append(card);
   let loaded=false,loading=false;
   card.ontoggle=async()=>{
    if(!card.open||loaded||loading)return;loading=true;body.textContent='Dosya yükleniyor…';
    try{
     const sections=await loadPlayerDossierSections(db,p,can,scope,priv);
     if(!card.isConnected||ticket!==generation)return;
     body.replaceChildren();
     if(canReportShare()){const actions=node('div',null,'mgd-actions'),b=node('button','PAYLAŞ / İNDİR');b.type='button';b.onclick=()=>openPlayerDossierShare({db,p,can,season,initialScope:scope});actions.append(b);body.append(actions);}
     for(const s of sections)body.append(sectionView(s));loaded=true;
    }catch{body.textContent='Dosya yüklenemedi. Kapatıp yeniden açarak tekrar deneyebilirsin.';}finally{loading=false;}
   };
  }
  results.firstElementChild.open=true;
 }
 q('[data-show]').onclick=show;
 period.onchange=q('[data-private]').onchange=()=>{generation++;results.replaceChildren();status.textContent='Yeni dönem için seçilen dosyaları göster.';};
 void(async()=>{
  try{
   status.textContent='Oyuncular yükleniyor…';
   people=await pages(()=>db.from('players').select('id,full_name,jersey_number,position,management_role,joined_at,join_year,status').is('archived_at',null).is('team_left_on',null).order('full_name').order('id'));
   if(!d.isConnected)return;drawPicks();status.textContent=people.length+' aktif oyuncu.';
   const rows=await pages(()=>db.from('player_season_stats').select('season,player_id').order('season').order('player_id'));
   if(!d.isConnected)return;for(const s of [...new Set(rows.map(r=>r.season).filter(Boolean))].sort().reverse())if(s!==season)period.insertBefore(new Option(s,s),period.lastChild);
  }catch{status.textContent='Oyuncu veya sezon listesi yüklenemedi. Yeniden açmayı dene.';}
 })();
}