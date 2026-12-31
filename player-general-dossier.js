import {loadPlayerDossierSections,openPlayerDossierShare} from './player-dossier-share.js?v=20270103-compact-1';
import {canReportShare} from './report-share-policy.js?v=20261228-permission-1';
const el=(tag,txt,cls)=>{const n=document.createElement(tag);if(txt!=null)n.textContent=txt;if(cls)n.className=cls;return n;};
const upper=s=>String(s||'').toLocaleUpperCase('tr-TR');
const norm=s=>String(s||'').toLocaleLowerCase('tr-TR').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i');
const day=s=>s?String(s).slice(0,10).split('-').reverse().join('.'):'—';
async function pages(fn){const a=[];for(let i=0;;i+=500){const r=await fn().range(i,i+499);if(r.error)throw r.error;a.push(...(r.data||[]));if((r.data||[]).length<500)return a;}}
const paths={
 user:'M20 21v-2a7 7 0 0 0-14 0v2 M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
 match:'M4 5h16v14H4z M12 5v14 M9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
 shield:'M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11z M8 12l3 3 5-6',
 chart:'M4 20h16 M7 16v-5 M12 16V7 M17 16V4',
 health:'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',
 trophy:'M8 3h8v6a4 4 0 0 1-8 0z M8 5H4v3a4 4 0 0 0 4 4 M16 5h4v3a4 4 0 0 1-4 4 M12 13v6 M8 21h8',
 clock:'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z M12 6v6l4 3'
};
function icon(k){const n=el('span',null,'mgd-icon');n.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[k]+'"/></svg>';return n;}
function kind(t){t=norm(t);if(/ceza|disiplin|sevk|uyari/.test(t))return 'shield';if(/izin|sakat|saglik/.test(t))return 'health';if(/mac gecmisi|maclar|kadro/.test(t))return 'match';if(/odul|adam|basari|rekor/.test(t))return 'trophy';if(/giris|kullanim|katilim/.test(t))return 'clock';if(/bilgi|kimlik|gorev/.test(t))return 'user';return 'chart';}
function styles(){
 if(document.getElementById('mgd-b-style'))return;
 const s=el('style');s.id='mgd-b-style';s.textContent=
 '.mgd{box-sizing:border-box;width:min(820px,calc(100vw - 16px));max-width:calc(100vw - 16px);max-height:92dvh;overflow:auto;overscroll-behavior:contain;background:#edf3f7;color:#173650;border:1px solid #91adbf;border-radius:16px;padding:12px;font:15px/1.4 Arial;text-transform:none}'+
 '.mgd::backdrop{background:#10273eaa}.mgd *{box-sizing:border-box;min-width:0;overflow-wrap:anywhere}.mgd [hidden]{display:none!important}.mgd button,.mgd select,.mgd input{font-family:Arial;text-transform:none}.mgd button{font:700 13px/1.25 Arial!important;color:#fff!important;-webkit-text-fill-color:#fff!important;background:#185978!important;border:1px solid #6292a4;border-radius:9px;padding:9px 12px;min-height:40px;cursor:pointer;white-space:normal}.mgd input,.mgd select{width:100%;font:16px Arial;color:#173650;background:#fff;border:1px solid #91adbf;border-radius:8px;padding:9px;min-height:40px}.mgd label{font-weight:700;display:block;margin:8px 0 4px}.mgd .mgd-top{background:#102e50;border-radius:12px;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:12px;color:#fff}.mgd .mgd-top h2{font:700 17px Arial!important;color:#fff!important;margin:0}.mgd .mgd-picker{background:#fff;border:1px solid #adc3d0;border-radius:12px;padding:10px;margin:10px 0}.mgd .mgd-actions{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0}.mgd .mgd-chips{display:flex;gap:5px;flex-wrap:wrap;margin:8px 0}.mgd .mgd-chips button{background:#e0f1f0!important;color:#154f58!important;-webkit-text-fill-color:#154f58!important;min-height:32px;padding:5px 8px;font-size:12px!important}.mgd .mgd-note{font:13px/1.4 Arial;color:#37576a;margin:8px 0}.mgd .mgd-card{background:#fff;border:1px solid #a4bdcc;border-radius:14px;overflow:hidden;margin:12px 0}.mgd .mgd-brand{display:flex;align-items:center;gap:9px;background:#123253;color:#fff;padding:11px 13px;border-bottom:4px solid #14a5a1}.mgd .mgd-brand img{width:38px;height:38px;object-fit:contain;border-radius:8px;background:#223e68}.mgd .mgd-brand span{font:700 12px/1.3 Arial;letter-spacing:.2px;color:#fff}.mgd .mgd-inner{padding:12px}.mgd .mgd-name{font:700 23px/1.16 Arial!important;color:#123253!important;margin:0 0 5px}.mgd .mgd-meta{display:flex;flex-wrap:wrap;gap:5px;margin:5px 0}.mgd .mgd-tag{border-radius:7px;background:#e1f1f0;color:#14595c;padding:5px 8px;font:700 12px/1.3 Arial}.mgd .mgd-role{font:700 13px Arial;color:#31536a;margin:8px 0}.mgd .mgd-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));border:1px solid #a9c3d0;border-radius:10px;overflow:hidden;margin:10px 0;background:#eaf3f6}.mgd .mgd-stat{text-align:center;border-right:1px solid #b8cbd5}.mgd .mgd-stat:last-child{border:0}.mgd .mgd-stat b{display:block;background:#173c5d;color:#fff;font:700 10px/1.25 Arial;padding:6px 2px;min-height:26px}.mgd .mgd-stat strong{display:block;color:#123253;font:700 21px/1.2 Arial;padding:6px 2px}.mgd details.mgd-row{border:1px solid #b9ccd6;border-radius:9px;margin:6px 0;background:#f6f9fb;overflow:hidden}.mgd .mgd-row summary{display:flex;align-items:center;gap:8px;padding:8px;cursor:pointer;list-style:none;color:#173650;font:700 13px/1.3 Arial}.mgd .mgd-row summary::-webkit-details-marker{display:none}.mgd .mgd-row summary:after{content:"›";font:700 20px Arial;color:#167875;margin-left:auto}.mgd .mgd-row[open] summary:after{content:"⌄"}.mgd .mgd-icon{display:grid;place-items:center;background:#d6edec;color:#146968;border-radius:8px;width:32px;height:32px;flex:none}.mgd .mgd-icon svg{width:19px;height:19px}.mgd .mgd-rowtext{flex:1}.mgd .mgd-preview{display:block;color:#496477;font:12px/1.3 Arial;margin-top:2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.mgd .mgd-rowbody{padding:7px 10px;border-top:1px solid #cbdbe3;font:14px/1.4 Arial;white-space:pre-line}.mgd .mgd-rowbody p{margin:5px 0}.mgd .mgd-calendar{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(130px,100%),1fr));gap:5px}.mgd .mgd-day{border:1px solid #b7ccd7;border-radius:7px;padding:6px;background:#e2f1ee;font:12px Arial}.mgd .mgd-chart{display:flex;align-items:end;gap:6px;height:70px}.mgd .mgd-bar{flex:1;max-width:60px;background:#168783;color:white;text-align:center;border-radius:4px 4px 0 0;font:700 12px Arial}.mgd .mgd-share{width:100%;background:#123253!important;margin-top:9px;border-bottom:3px solid #17a7a1}.mgd .mgd-private{display:flex;gap:8px;align-items:center;font:13px Arial}.mgd .mgd-private input{width:18px;min-height:18px;flex:none}@media(max-width:420px){.mgd{padding:8px}.mgd .mgd-inner{padding:8px}.mgd .mgd-name{font-size:20px!important}.mgd .mgd-stat strong{font-size:18px}.mgd .mgd-brand{padding:8px}.mgd .mgd-brand span{font-size:10px}}';
 s.textContent+=' .mgd .mgd-calendar{grid-template-columns:repeat(2,minmax(0,1fr));gap:5px}.mgd .mgd-day{padding:5px;font:12px/1.3 Arial;overflow-wrap:anywhere}.mgd .mgd-day strong{display:block;font-size:12px}.mgd .mgd-day small{color:#31566b}.mgd .mgd-pair{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:6px;padding:6px 7px;margin:4px 0;border:1px solid #b9ccd6;border-radius:7px;background:#fff;font:12px/1.35 Arial}.mgd .mgd-pair b{background:#d7edeb;color:#125952;border-radius:6px;padding:4px 6px}.mgd .mgd-matchline{padding:6px 8px;margin:4px 0;border:1px solid #c0d2db;border-radius:7px;background:white;font:12px/1.35 Arial}.mgd .mgd-matchline strong{display:block;color:#123253}.mgd .mgd-matchline small{color:#31566b}.mgd .mgd-best>summary{background:#176c72;color:white!important}.mgd .mgd-best>summary .mgd-preview{color:#e1f2f0}.mgd .mgd-rank{border-left:4px solid #168783}.mgd .mgd-rank.r1{border-color:#bd8624;background:#fff3d5}.mgd .mgd-rank.r2{border-color:#70899e;background:#e8eff5}.mgd .mgd-rank.r3{border-color:#a66b42;background:#f7e9de}@media(min-width:700px){.mgd .mgd-calendar{grid-template-columns:repeat(3,minmax(0,1fr))}}';
 document.head.append(s);
}
function rowView(s){
 const row=el('details',null,'mgd-row'),summary=el('summary'),t=el('span',null,'mgd-rowtext');
 if(norm(s.title).startsWith('en iyi 3 mac'))row.classList.add('mgd-best');
 t.append(el('span',s.title),el('small',String(s.lines?.[0]||'Kayıt yok.').split('\n')[0],'mgd-preview'));summary.append(icon(kind(s.title)),t);row.append(summary);
 const body=el('div',null,'mgd-rowbody'),fmt=v=>v==null?'—':String(v).replace('.',',');
 if(s.calendar?.length){
  const grid=el('div',null,'mgd-calendar');
  for(const m of s.calendar){const c=el('div',null,'mgd-day');c.append(el('strong',day(m.date)),el('div',m.opponent||'—'),el('small',m.status||'—'));grid.append(c);}body.append(grid);
 }else if(s.roles?.length){
  for(const m of s.roles){const r=el('div',null,'mgd-pair');r.append(el('span',day(m.date)+' · '+(m.opponent||'—')),el('b',m.role));body.append(r);}
 }else if(s.matches?.length){
  for(const m of s.matches){const r=el('div',null,'mgd-matchline');r.append(el('strong',day(m.date)+' · '+(m.opponent||'—')+' · '+m.score),el('small','Gol '+fmt(m.goals)+' · Asist '+fmt(m.assists)+' · Puan '+fmt(m.points)+(m.conceded!=null?' · Yenilen gol '+fmt(m.conceded):'')+' · Maçın adamı '+(m.award==null?'—':m.award?'Evet':'Hayır')+' · '+m.source));body.append(r);}
 }else if(norm(s.title).startsWith('en iyi 3 mac')&&s.lines?.length){
  s.lines.forEach((v,i)=>body.append(el('p',v,'mgd-rank r'+(i+1))));
 }else{
  if(s.chart?.some(v=>v!=null&&v>=0&&v<=10)){const chart=el('div',null,'mgd-chart');for(const v of s.chart){const bar=el('div',v==null?'—':String(v).replace('.',','),'mgd-bar');bar.style.height=Math.max(18,(Number(v)||0)*6)+'px';chart.append(bar);}body.append(chart);}
  for(const line of s.lines||[])body.append(el('p',line));
 }
 row.append(body);return row;
}
export function openPlayerGeneralDossier({db,can,season}){
 if(!db||!can('statistics')||!can('analytics')||document.querySelector('.mgd[open]'))return;
 styles();const d=el('dialog',null,'mgd');d.dataset.exportUi='true';d.innerHTML=
 '<div class="mgd-top"><h2>OYUNCU GENEL DOSYASI</h2><button type="button" data-close>KAPAT ×</button></div>'+
 '<div class="mgd-picker"><label>DÖNEM<select data-season></select></label><label>OYUNCU ARA<input type="search" data-search placeholder="İsim veya forma numarası"></label>'+
 '<label>OYUNCU SEÇ<select data-pick></select></label><div class="mgd-actions"><button type="button" data-add>SEÇİME EKLE</button><button type="button" data-all>TÜMÜNÜ SEÇ</button><button type="button" data-none>TEMİZLE</button></div><div class="mgd-chips" data-chips></div>'+
 '<label class="mgd-private" data-private-label hidden><input type="checkbox" data-private> Yetkim olan özel kayıtları göster</label>'+
 '<button type="button" data-show>DOSYALARI GÖSTER</button></div><p role="status" class="mgd-note"></p><div data-results></div>';
 document.body.append(d);const q=s=>d.querySelector(s),period=q('[data-season]'),search=q('[data-search]'),pick=q('[data-pick]'),chips=q('[data-chips]'),status=q('[role=status]'),results=q('[data-results]');
 q('[data-close]').onclick=()=>d.close();d.onclose=()=>d.remove();d.showModal();
 period.append(new Option(season,season),new Option('Tüm sezonlar','all'));q('[data-private-label]').hidden=!(can('penalties')||can('leaves')||can('reports')||can('puantaj'));
 let people=[],stats=[],generation=0;const chosen=new Set();
 function options(){const term=norm(search.value);pick.replaceChildren(new Option('Oyuncu seç…',''));for(const p of people.filter(p=>!chosen.has(p.id)&&norm(p.full_name+' '+(p.jersey_number??'')).includes(term)))pick.append(new Option(upper(p.full_name)+(p.jersey_number==null?'':' · #'+p.jersey_number),p.id));}
 function selected(){chips.replaceChildren();for(const p of people.filter(p=>chosen.has(p.id))){const b=el('button',upper(p.full_name)+' ×');b.type='button';b.onclick=()=>{chosen.delete(p.id);selected();};chips.append(b);}options();status.textContent=chosen.size+' oyuncu seçili.';}
 search.oninput=options;pick.onchange=()=>{if(pick.value){chosen.add(pick.value);selected();}};q('[data-add]').onclick=()=>{if(pick.value){chosen.add(pick.value);selected();}};
 q('[data-all]').onclick=()=>{people.forEach(p=>chosen.add(p.id));selected();};q('[data-none]').onclick=()=>{chosen.clear();selected();};
 function stat(p,key,scope){const rows=stats.filter(s=>s.player_id===p.id&&(scope==='all'||s.season===scope));if(!rows.length||rows.some(r=>r[key]==null))return '—';return String(rows.reduce((a,r)=>a+(Number(r[key])||0),0));}
 function show(){
  if(!chosen.size){status.textContent='Önce en az bir oyuncu seç.';return;}
  queue=[];const ticket=++generation,scope=period.value,priv=q('[data-private]').checked;results.replaceChildren();status.textContent=chosen.size+' dosya · Ayrıntıları görmek için başlıklara dokun.';
  for(const p of people.filter(p=>chosen.has(p.id))){
   const card=el('article',null,'mgd-card'),brand=el('div',null,'mgd-brand'),logo=el('img');logo.src=new URL('./güncel logo.jfif',import.meta.url).href;logo.alt='MKSK';brand.append(logo,el('span','MECİDİYE KARAHİSAR SPOR KULÜBÜ'));card.append(brand);
   const inner=el('div',null,'mgd-inner');inner.append(el('h3',upper(p.full_name),'mgd-name'));
   const meta=el('div',null,'mgd-meta');meta.append(el('span','#'+(p.jersey_number??'—')+' · '+upper(p.position||'—'),'mgd-tag'),el('span','Giriş '+(p.joined_at?day(p.joined_at):p.join_year||'—'),'mgd-tag'));inner.append(meta,el('div','Yönetim görevi · '+(p.management_role||'—'),'mgd-role'));
   const strip=el('div',null,'mgd-stats');for(const [label,key] of [['MAÇ','matches'],['GOL','goals'],['ASİST','assists'],['M.O.A.','man_of_match']]){const cell=el('div',null,'mgd-stat');cell.append(el('b',label),el('strong',stat(p,key,scope)));strip.append(cell);}inner.append(strip,el('p','M.O.A. · Maçın adamı','mgd-note'));
   const sections=el('div','Dosya yükleniyor…','mgd-sections');inner.append(sections);
   if(canReportShare()){const b=el('button','PAYLAŞ / İNDİR','mgd-share');b.type='button';b.onclick=()=>openPlayerDossierShare({db,p,can,season,initialScope:scope});inner.append(b);}
   card.append(inner);results.append(card);
   const load=async()=>{if(!card.isConnected||ticket!==generation)return;sections.textContent='Dosya yükleniyor…';try{const data=await loadPlayerDossierSections(db,p,can,scope,priv);if(!card.isConnected||ticket!==generation)return;sections.replaceChildren();for(const s of data)sections.append(rowView(s));}catch{if(!card.isConnected)return;sections.replaceChildren(el('p','Dosya yüklenemedi.','mgd-note'));const b=el('button','YENİDEN DENE');b.onclick=load;sections.append(b);}};
   queue.push(load);
  } pump();
 }
 let queue=[],running=0;function pump(){while(running<2&&queue.length){const f=queue.shift();running++;f().finally(()=>{running--;pump();});}}
 q('[data-show]').onclick=show;period.onchange=q('[data-private]').onchange=()=>{generation++;queue=[];results.replaceChildren();status.textContent='Dosyaları yeniden göster.';};
 void(async()=>{try{status.textContent='Oyuncular yükleniyor…';people=await pages(()=>db.from('players').select('id,full_name,jersey_number,position,management_role,joined_at,join_year,status').is('archived_at',null).is('team_left_on',null).order('full_name').order('id'));if(!d.isConnected)return;options();status.textContent=people.length+' aktif oyuncu.';stats=await pages(()=>db.from('player_season_stats').select('season,player_id,matches,goals,assists,man_of_match').order('season').order('player_id'));if(!d.isConnected)return;for(const s of [...new Set(stats.map(r=>r.season).filter(Boolean))].sort().reverse())if(s!==season)period.insertBefore(new Option(s,s),period.lastChild);}catch{status.textContent='Oyuncu veya sezon listesi tam yüklenemedi. Yeniden açmayı dene.';}})();
}
