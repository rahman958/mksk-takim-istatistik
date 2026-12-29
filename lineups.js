import {matchCards} from './match-cards.js?v=20261229-system-1';
import {renderLineupPoster} from './lineup-poster.js?v=20261124-lineup-designs-1';
import {prioritizeClubPlayers,clubPlayerPriority} from './roster-export.js?v=20261119-player-order-1';
import {readTacticDuty} from './tactic-duty.js?v=20261117-player-tactic-1';
import {openTactics} from './tactic-board.js?v=20261125-smooth-tactics-1';
import { formatClubDate } from './club-date.js?v=20261114-date-format-1';
import {chooseLineupPlayer,wireLineupInteraction} from './lineup-interaction.js?v=20261026-lineup-touch-1';
// Reuse the application's authenticated client; do not create a second session.
const db={rpc(...args){if(!window.MKSK_DB)throw new Error('BAĞLANTI HENÜZ HAZIR DEĞİL.');return window.MKSK_DB.rpc(...args);},from(...args){if(!window.MKSK_DB)throw new Error('BAĞLANTI HENÜZ HAZIR DEĞİL.');return window.MKSK_DB.from(...args);}};
const html=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const upper=v=>String(v||'').toLocaleUpperCase('tr-TR');
const $=s=>document.querySelector(s);
let roster=[],penalties=[],saved=[],draft=null,panel,navButton,drag=-1,dirty=false,loading=false,logo,kit,renderVersion=0;
let lineupPointerController=null;
const layouts={
  7:[['GK',50,86],['STP',30,65],['STP',70,65],['SLK',20,38],['OS',50,42],['SĞK',80,38],['F',50,13]],
  8:[['GK',50,86],['SĞB',80,65],['STP',50,65],['SLB',20,65],['OS',50,42],['SĞK',80,25],['SLK',20,25],['F',50,9]],
  11:[['GK',50,86],['SLB',14,65],['STP',38,65],['STP',62,65],['SĞB',86,65],['OS',24,41],['OS',50,44],['OS',76,41],['SLK',20,13],['F',50,9],['SĞK',80,13]]
};

const lineupThemes={
 navy:{label:'LACİVERT · MEVCUT',page:'#0b2447',header:'#f7f9ff',ink:'#122755',accent:'#ffda44',pitch:['#193573','#0b173c'],line:'#a8bff2',light:'#f7f9ff',card:'#183e6d',cardInk:'#ffffff',footer:'#f6db31',role:'#101f47',roleInk:'#f7f9ff',number:'#fff4cf'},
 white:{label:'BEYAZ',page:'#f5f7fb',header:'#ffffff',ink:'#122755',accent:'#e0eaf7',pitch:['#f2f5f9','#e4ebf3'],line:'#7891b0',light:'#ffffff',card:'#e1eaf5',cardInk:'#122755',footer:'#183e6d',role:'#193f6b',roleInk:'#ffffff',number:'#ffffff'},
 blue:{label:'AÇIK MAVİ',page:'#e9f5ff',header:'#ffffff',ink:'#122755',accent:'#cee9fc',pitch:['#d9efff','#b8ddf5'],line:'#5c85ab',light:'#ffffff',card:'#d1e9fa',cardInk:'#122755',footer:'#183e6d',role:'#193f6b',roleInk:'#ffffff',number:'#ffffff'},
 mint:{label:'AÇIK SAHA',page:'#f2faf6',header:'#ffffff',ink:'#122755',accent:'#d7eee3',pitch:['#dff3e7','#bfe3d0'],line:'#638b7c',light:'#ffffff',card:'#dceee4',cardInk:'#122755',footer:'#183e6d',role:'#193f6b',roleInk:'#ffffff',number:'#ffffff'}
};
let lineupLayout='classic';
try{const k=localStorage.getItem('mksk-lineup-layout-v1');if(['classic','poster','cards','split'].includes(k))lineupLayout=k;}catch{}
let lineupTheme='navy';
try{const key=localStorage.getItem('mksk-lineup-color-v1');if(Object.hasOwn(lineupThemes,key))lineupTheme=key;}catch{}
function colorPreferences(){
 const box=document.createElement('section');box.className='lineup-color-preferences';
 box.innerHTML='<label>KADRO RENK TERCİHLERİ<select class="lineup-color-select">'+Object.entries(lineupThemes).map(([key,t])=>'<option value="'+key+'" '+(key===lineupTheme?'selected':'')+'>'+t.label+'</option>').join('')+'</select></label><p>Renk seçimi önizlemeye ve indirilen görsele uygulanır. Kulüp logosu, formalar ve maç bilgileri bütün seçeneklerde aynıdır.</p>';
 const choice=document.createElement('label');choice.textContent='KADRO ŞABLONU';const select=document.createElement('select');select.className='lineup-layout-select';[['classic','MEVCUT TASARIM'],['poster','MAÇ AFİŞİ'],['cards','KARTLI KADRO'],['split','SAHA + LİSTE']].forEach(([key,name])=>select.add(new Option(name,key)));select.value=lineupLayout;choice.append(select);box.prepend(choice);
 select.hidden=true;const choices=document.createElement('div');choices.className='lineup-template-options';choices.setAttribute('role','group');choices.setAttribute('aria-label','Kadro şablonu');[['classic','MEVCUT TASARIM','Formalarla saha görünümü'],['poster','MAÇ AFİŞİ','Maç bilgileri ve büyük saha'],['cards','KARTLI KADRO','Oyuncular ayrı kartlarda'],['split','SAHA + LİSTE','Saha ve isimler birlikte']].forEach(([key,title,description])=>{const b=document.createElement('button');b.type='button';b.dataset.lineupTemplate=key;b.setAttribute('aria-pressed',String(key===lineupLayout));b.innerHTML='<strong>'+title+'</strong><small>'+description+'</small>';b.onclick=()=>{select.value=key;select.dispatchEvent(new Event('change',{bubbles:true}));choices.querySelectorAll('button').forEach(item=>item.setAttribute('aria-pressed',String(item.dataset.lineupTemplate===key)));};choices.append(b);});choice.after(choices);
 select.onchange=()=>{lineupLayout=select.value;const editor=panel.querySelector('.lineup-position-editor');if(editor)editor.open=lineupLayout==='classic';if(lineupLayout!=='classic'&&lineupTheme==='navy'){lineupTheme='white';box.querySelector('.lineup-color-select').value='white';}try{localStorage.setItem('mksk-lineup-layout-v1',lineupLayout);localStorage.setItem('mksk-lineup-color-v1',lineupTheme);}catch{}void draw();};
 box.querySelector('.lineup-color-select').onchange=e=>{lineupTheme=e.target.value;try{localStorage.setItem('mksk-lineup-color-v1',lineupTheme);}catch{}void draw();};
 panel.querySelector('.lineup-preview').before(box);
}

function season(){return $('#season-select')?.value||'2026-2027';}
// Only the current roster and match metadata cross into live tracking, never private duties.
window.MKSK_CURRENT_LINEUP=()=>draft&&window.MKSK_CAN_LINEUP?.()?{id:draft.id,season:draft.season,title:draft.title,match_date:draft.match_date,match_time:draft.match_time,venue:draft.venue,opponent:draft.opponent,positions:draft.positions.map(({player_id,role})=>({player_id,role})),bench:[...(draft.bench||[])]}:null;
window.MKSK_ASSISTANT_LINEUP=async(size,names)=>{
 if(!window.MKSK_CAN_LINEUP?.()||!layouts[size])throw Error('Kadro yetkin yok veya kişi sayısı geçersiz.');
 await data();
 const norm=s=>String(s||'').toLocaleLowerCase('tr-TR').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i').trim();
 const ids=names.map(name=>{const hits=roster.filter(p=>available(p)&&norm(p.full_name)===norm(name));if(hits.length!==1)throw Error(name+' tek bir aktif oyuncuya eşleşmedi.');return hits[0].id;});
 if(ids.length!==size||new Set(ids).size!==size)throw Error('Oyuncu sayısı veya tekrarlar hatalı.');
 if(dirty&&!confirm('Mevcut kaydedilmemiş kadro taslağı bırakılsın mı?'))return;
 draft=blank(size);draft.positions.forEach((p,i)=>p.player_id=ids[i]);dirty=true;
 if(!panel)throw Error('Kadro ekranı hazır değil.');
 form();panel.querySelector('.lineup-editor').requestSubmit();
};
function blank(size=8){return {id:null,season:season(),title:size+' KİŞİLİK KADRO',size,match_date:'',match_time:'',venue:'',opponent:'',positions:layouts[size].map(([role,x,y])=>({role,x,y,player_id:''})),bench:[],player_tasks:{}};}
function who(id){return roster.find(p=>p.id===id);}
function available(p){return !p.access_disabled&&!p.team_left_on;}
function warning(id){const p=who(id);if(!p)return '';const remaining=penalties.filter(c=>c.player_id===id&&!c.cancelled).reduce((n,c)=>n+Math.max(0,c.total_matches-c.served_matches.length),0);return [!available(p)?'ERİŞİMİ KAPALI / TAKIMDAN AYRILMIŞ':'',/sakat/i.test(p.status||'')?'SAKAT OYUNCU':'',remaining?remaining+' MAÇ CEZASI VAR':''].filter(Boolean).join(' · ');}
function options(id){return '<option value="">OYUNCU SEÇ</option>'+roster.filter(p=>available(p)||p.id===id).map(p=>'<option value="'+p.id+'" '+(p.id===id?'selected':'')+'>'+html(upper(p.full_name))+' · '+html(p.jersey_number??'—')+'</option>').join('');}
function status(message){$('.lineup-status').textContent=message;}
async function data(){const p=await db.from('players').select('id,full_name,jersey_number,position,status,access_disabled,team_left_on').is('archived_at',null).is('team_left_on',null).order('full_name');if(p.error)throw p.error;roster=prioritizeClubPlayers(p.data);const c=await db.from('player_penalties').select('player_id,total_matches,served_matches,cancelled').eq('season',season());if(c.error)throw c.error;penalties=c.data;const s=await db.from('match_lineups').select('*').eq('season',season()).order('updated_at',{ascending:false}).limit(1000);if(s.error)throw s.error;saved=s.data;}
async function open(){
  panel.hidden=false;
  window.MKSK_SCROLL_SECTION?.(panel);
  if(loading)return;
  loading=true;
  if(!panel.querySelector('form'))panel.innerHTML='<h3>KADRO OLUŞTUR</h3><p class="lineup-status" role="status"></p>';
  status('KADRO YÜKLENİYOR…');
  try{await data();if(panel.hidden&&!panel.closest('dialog[open]'))return;if(!draft||draft.season!==season()){draft=saved.length?structuredClone(saved[0]):blank();dirty=false;}form();}
  catch(e){if(!panel.hidden||panel.closest('dialog[open]')){status('KADRO YÜKLENEMEDİ: '+e.message);let retry=panel.querySelector('.lineup-load-retry');if(!retry){retry=document.createElement('button');retry.type='button';retry.className='lineup-load-retry';retry.textContent='YENİDEN DENE';panel.append(retry);}retry.onclick=open;}}
  finally{loading=false;}
}
function tidyLineupScreen(){
 const editor=panel.querySelector('.lineup-editor'),top=panel.querySelector(':scope > .lineup-actions'),preview=panel.querySelector('.lineup-preview');
 if(top){top.classList.add('lineup-top-actions');const library=document.createElement('details');library.className='lineup-library';library.innerHTML='<summary>KAYITLI KADROLAR / KOPYALA</summary>';const saved=top.querySelector('label'),copy=top.querySelector('[data-action=copy]');if(saved)library.appendChild(saved);if(copy)library.appendChild(copy);top.appendChild(library);}
 const add=editor.querySelector('[data-action=add-bench]');if(add&&preview)preview.after(add);
 const actions=editor.querySelector('.lineup-actions');if(actions){actions.classList.add('lineup-savebar');if(add)add.after(actions);}
 const more=editor.querySelector('.lineup-more'),written=editor.querySelector('.lineup-written');if(more)editor.appendChild(more);if(written)editor.appendChild(written);
 const publication=panel.querySelector('.lineup-publication');if(publication){const wrap=document.createElement('details');wrap.className='lineup-publish-details';wrap.open=true;wrap.innerHTML='<summary>OYUNCULARA YAYIMLA / YAYINI YÖNET</summary>';publication.before(wrap);wrap.appendChild(publication);}
}

function fields(){return '<div class="lineup-meta lineup-main-meta"><label>MAÇ GÜNÜ<input name="match_date" type="date" value="'+html(draft.match_date||'')+'"></label><label>MAÇ SAATİ<input name="match_time" type="time" value="'+html((draft.match_time||'').slice(0,5))+'"></label><label>KAÇ KİŞİLİK<select name="size">'+[7,8,11].map(n=>'<option '+(n===draft.size?'selected':'')+'>'+n+'</option>').join('')+'</select></label><label>RAKİP<input name="opponent" maxlength="150" value="'+html(draft.opponent||'')+'"></label><label>SAHA<input name="venue" maxlength="150" value="'+html(draft.venue||'')+'"></label></div><details class="lineup-more"><summary>KADRO BAŞLIĞINI DÜZENLE</summary><label>KADRO BAŞLIĞI<input name="title" maxlength="120" required value="'+html(draft.title)+'"></label></details>';}
function form(){panel.innerHTML='<div class="lineup-screen-heading"><span>MAÇ KADROSU</span><h3>KADRO OLUŞTUR</h3><p>Formaya dokun, oyuncunu seç. Yedeği sürükleyerek yer değiştir.</p></div><div class="lineup-actions"><label>KAYITLI KADROLAR<select class="saved-lineups"><option value="">KADRO SEÇ</option>'+saved.map(s=>'<option value="'+s.id+'" '+(s.id===draft.id?'selected':'')+'>'+html(s.title)+(s.match_date?' · '+html(formatClubDate(s.match_date)):'')+'</option>').join('')+'</select></label><button type="button" data-action="new">YENİ KADRO</button><button type="button" data-action="copy">BU KADROYU KOPYALA</button></div><form class="lineup-editor">'+fields()+'<details class="lineup-written"><summary>YAZILI LİSTE / OYUNCU GÖREVLERİ</summary><div class="lineup-slots"></div><h4>YEDEKLER</h4><div class="lineup-bench"></div></details><button type="button" data-action="add-bench">+ YEDEK EKLE</button><div class="lineup-actions"><button type="submit">KADROYU KAYDET</button><button type="button" data-action="download">GÖRSELİ İNDİR</button><button type="button" data-action="share">GÖRSELİ PAYLAŞ</button></div></form><p class="lineup-status" role="status"></p><div class="lineup-preview"><canvas id="lineup-canvas" aria-label="KADRO SAHA GÖRSELİ"></canvas></div>';
 const preview=panel.querySelector('.lineup-preview');panel.querySelector('.lineup-written').before(preview);slots();publicationControls();tidyLineupScreen();colorPreferences();panel.querySelector('.saved-lineups').onchange=e=>{if(!e.target.value)return;if(dirty&&!confirm('KAYDEDİLMEMİŞ DEĞİŞİKLİKLER BIRAKILSIN MI?')){e.target.value=draft.id||'';return;}draft=structuredClone(saved.find(s=>s.id===e.target.value));dirty=false;form();};
 panel.querySelector('.lineup-editor').oninput=e=>{const n=e.target.name;if(['title','match_date','match_time','venue','opponent'].includes(n)){draft[n]=e.target.value;dirty=true;draw();}};
 panel.querySelector('[name=size]').onchange=e=>{const size=Number(e.target.value);if(/^\d+ KİŞİLİK KADRO$/.test(upper(draft.title).trim())){draft.title=size+' KİŞİLİK KADRO';panel.querySelector('[name=title]').value=draft.title;}const old=draft.positions;draft.positions=layouts[size].map(([role,x,y],i)=>({role,x,y,player_id:old[i]?.player_id||''}));old.slice(size).forEach(p=>{if(p.player_id&&!draft.bench.includes(p.player_id))draft.bench.push(p.player_id);});draft.size=size;dirty=true;slots();};
 const planningNav=document.createElement('div');planningNav.className='lineup-actions lineup-planning-actions';
 for(const [mode,label] of [['smart','AKILLI KADRO'],['alternative','ALTERNATİF KADRO'],['check','MAÇ ÖNCESİ KONTROL'],['fair','KADRO ADALET TAKİBİ']]){if(!window.MKSK_CAN_PLANNING?.(mode))continue;const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=()=>window.MKSK_OPEN_CLUB_PLANNING(mode);planningNav.append(b);}
 if(planningNav.childElementCount)panel.querySelector('.lineup-actions').after(planningNav);
 panel.querySelector('form').onsubmit=save;panel.querySelectorAll('[data-action]').forEach(b=>b.onclick=()=>action(b.dataset.action));const canvas=$('#lineup-canvas');

 const startMatch=document.createElement('button');startMatch.type='button';startMatch.className='lineup-start-match';startMatch.textContent='BU KADROYLA MAÇ İŞLE';startMatch.hidden=!matchCards.canStartFromLineup();
 startMatch.style.cssText='min-height:48px;padding:12px 16px;border:1px solid #2b667b;border-radius:10px;background:#17677d;color:#fff;font-weight:800;white-space:normal;max-width:100%';
 startMatch.onclick=async()=>{if(!matchCards.canStartFromLineup()){status('MAÇ İŞLEME YETKİN YOK.');return;}startMatch.disabled=true;const snapshot={id:draft.id,season:draft.season,title:draft.title,match_date:draft.match_date,match_time:draft.match_time,opponent:draft.opponent,positions:draft.positions.map(({player_id,role})=>({player_id,role})),bench:[...(draft.bench||[])]};try{const opened=await matchCards.openFromLineup(snapshot);if(opened)status('KADRO MAÇ TASLAĞINA AKTARILDI. MAÇI KAYDETMEDEN İSTATİSTİKLER DEĞİŞMEZ.');}catch(error){status('MAÇ TASLAĞI AÇILAMADI: '+error.message);}finally{if(startMatch.isConnected)startMatch.disabled=false;}};
 panel.querySelector('.lineup-savebar').append(startMatch);
 const enlarge=document.createElement('button');enlarge.type='button';enlarge.className='lineup-preview-expand';enlarge.textContent='GÖRSELİ BÜYÜT';enlarge.onclick=async()=>{const canvas=await draw();if(!canvas)return;const view=document.createElement('dialog');view.className='lineup-poster-viewer';view.innerHTML='<header><button type="button" data-close>KAPAT ×</button><button type="button" data-zoom aria-pressed="false">YAKINLAŞTIR</button></header><div class="lineup-poster-zoom"><img alt="Hazırlanan maç kadrosu"></div>';view.querySelector('img').src=canvas.toDataURL('image/png');view.querySelector('[data-close]').onclick=()=>view.close();view.querySelector('[data-zoom]').onclick=e=>{const zoomed=e.currentTarget.getAttribute('aria-pressed')==='true';view.querySelector('img').style.width=zoomed?'100%':'200%';e.currentTarget.setAttribute('aria-pressed',String(!zoomed));e.currentTarget.textContent=zoomed?'YAKINLAŞTIR':'TAMAMINI GÖSTER';};view.onclose=()=>view.remove();document.body.append(view);view.showModal();};preview.before(enlarge);
 const tactics=document.createElement('button');
 tactics.type='button';tactics.className='lineup-tactics-launch';tactics.textContent='TAKTİK TAHTASI';
 tactics.hidden=!window.MKSK_CAN_TACTICS?.();tactics.onclick=()=>{if(window.MKSK_CAN_TACTICS?.())openTactics(draft,who,()=>{dirty=true;slots();publicationDraftNotice();});};canvas.before(tactics);
 lineupPointerController?.cancel();lineupPointerController=wireLineupInteraction(canvas,{draft:()=>draft,roster:()=>roster,pick:openLineupPicker,changed:()=>{dirty=true;slots();}});draw();}
function openLineupPlayer(id){if(roster.some(p=>p.id===id))window.dispatchEvent(new CustomEvent('mksk-open-lineup-player',{detail:{id}}));}
function openLineupPicker(source){
 const snapshot=draft,current=source.kind==='field'?draft.positions[source.index]?.player_id:draft.bench[source.index];
 const d=document.createElement('dialog');d.className='lineup-player-picker';d.innerHTML='<header><h3 tabindex="-1">OYUNCU SEÇ</h3><button type="button" class="lineup-picker-close">KAPAT ×</button></header><p class="lineup-picker-context"></p><label>AD / FORMA ARA<input type="search" class="lineup-picker-search" placeholder="Arama isteğe bağlı"></label><div class="lineup-picker-list"></div><button type="button" class="lineup-picker-clear">'+(source.kind==='bench'?'YEDEĞİ KALDIR':'MEVKİYİ BOŞALT')+'</button>';
 d.querySelector('.lineup-picker-context').textContent=(source.kind==='field'?draft.positions[source.index].role+' · İLK KADRO':'YEDEK '+(source.index+1))+' · '+(who(current)?.full_name||'OYUNCU SEÇ');
 const normalize=v=>String(v||'').toLocaleLowerCase('tr-TR').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i');
 function select(id){if(draft!==snapshot){d.close();return;}if(chooseLineupPlayer(draft,source,id)){dirty=true;slots();}d.close();}
 function render(){const q=normalize(d.querySelector('input').value),ids=new Set([...draft.positions.map(p=>p.player_id),...draft.bench]);const rows=roster.filter(p=>(available(p)||p.id===current)&&normalize(p.full_name+' '+(p.jersey_number??'')+' '+(p.position||'')).includes(q));d.querySelector('.lineup-picker-list').innerHTML=rows.map(p=>'<button type="button" data-picker-player="'+html(p.id)+'"><strong>'+html(upper(p.full_name))+'</strong><small>FORMA '+html(p.jersey_number??'—')+' · '+html(p.position||'MEVKİ YOK')+(p.id===current?' · SEÇİLİ':ids.has(p.id)?' · KADRODA — YER DEĞİŞTİR':'')+'</small>'+(warning(p.id)?'<span>'+html(warning(p.id))+'</span>':'')+'</button>').join('')||'<p>Oyuncu bulunamadı.</p>';d.querySelectorAll('[data-picker-player]').forEach(b=>b.onclick=()=>select(b.dataset.pickerPlayer));}
 d.querySelector('input').oninput=render;d.querySelector('.lineup-picker-close').onclick=()=>d.close();d.querySelector('.lineup-picker-clear').onclick=()=>select('');d.onclose=()=>d.remove();document.body.appendChild(d);render();d.showModal();d.querySelector('h3').focus({preventScroll:true});
}
function lineupPlayerLinks(){const c=$('#lineup-canvas');if(!c)return;let box=panel.querySelector('.lineup-open-players');if(!box){box=document.createElement('div');box.className='lineup-open-players';c.after(box);}const ids=[...new Set([...draft.positions.map(p=>p.player_id),...(draft.bench||[])])].filter(Boolean);box.innerHTML='<h4 class="lineup-bench-heading">YEDEKLER</h4><p class="lineup-touch-hint">Bir yedeğe dokun veya sahadaki formaya sürükle.</p><div class="lineup-touch-bench">'+draft.bench.map((id,index)=>'<button type="button" data-touch-bench="'+index+'">YEDEK '+(index+1)+' · '+html(who(id)?.full_name||'OYUNCU SEÇ')+'</button>').join('')+'</div><details><summary>OYUNCU BİLGİLERİNİ AÇ</summary>'+ids.map(id=>'<button type="button" data-open-lineup-player="'+html(id)+'">'+html(who(id)?.full_name||'OYUNCU')+'</button>').join('')+'</details>';box.querySelectorAll('[data-touch-bench]').forEach(b=>lineupPointerController?.bench(b,Number(b.dataset.touchBench)));box.querySelectorAll('[data-open-lineup-player]').forEach(b=>b.onclick=()=>openLineupPlayer(b.dataset.openLineupPlayer));}
function point(e){const r=$('#lineup-canvas').getBoundingClientRect(),c=$('#lineup-canvas');return {x:((e.clientX-r.left)*c.width/r.width-65)/950*100,y:((e.clientY-r.top)*c.height/r.height-370)/1120*100};}
function slots(){panel.querySelector('.lineup-slots').innerHTML=draft.positions.map((s,i)=>'<article class="lineup-slot"><label>MEVKİ '+(i+1)+'<input data-role="'+i+'" maxlength="30" value="'+html(s.role)+'"></label><label>OYUNCU<select data-slot="'+i+'">'+options(s.player_id)+'</select></label><p class="lineup-warning">'+html(warning(s.player_id))+'</p>'+taskField(s.player_id)+'</article>').join('');panel.querySelectorAll('[data-slot]').forEach(s=>s.onchange=()=>{if(chooseLineupPlayer(draft,{kind:'field',index:Number(s.dataset.slot)},s.value)){dirty=true;slots();}});panel.querySelectorAll('[data-role]').forEach(s=>s.oninput=()=>{draft.positions[Number(s.dataset.role)].role=s.value;dirty=true;draw();});panel.querySelector('.lineup-bench').innerHTML=draft.bench.map((id,i)=>'<article class="bench-slot"><label>YEDEK '+(i+1)+'<select data-bench="'+i+'">'+options(id)+'</select></label><button type="button" data-remove="'+i+'">KALDIR</button><p class="lineup-warning">'+html(warning(id))+'</p>'+taskField(id)+'</article>').join('');panel.querySelectorAll('[data-bench]').forEach(s=>s.onchange=()=>{if(chooseLineupPlayer(draft,{kind:'bench',index:Number(s.dataset.bench)},s.value)){dirty=true;slots();}});panel.querySelectorAll('[data-task-player]').forEach(t=>t.oninput=()=>{draft.player_tasks??={};const old=draft.player_tasks[t.dataset.taskPlayer];draft.player_tasks[t.dataset.taskPlayer]=readTacticDuty(old).moves.length?{...old,note:t.value}:t.value;dirty=true;publicationDraftNotice();});panel.querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>{draft.bench.splice(Number(b.dataset.remove),1);dirty=true;slots();draw();});draw();}
function validate(){const ids=[...draft.positions.map(p=>p.player_id),...draft.bench];if(draft.positions.some(p=>!p.player_id)||draft.bench.some(id=>!id))throw new Error('HER MEVKİ VE YEDEK İÇİN OYUNCU SEÇ.');if(new Set(ids).size!==ids.length)throw new Error('AYNI OYUNCU İLK KADRODA VE YEDEKLERDE TEKRARLANAMAZ.');if(!draft.title.trim())throw new Error('KADRO BAŞLIĞINI YAZ.');return ids.map(warning).filter(Boolean);}
async function save(e){e.preventDefault();const b=e.target.querySelector('[type=submit]');b.disabled=true;try{const tooLong=Object.values(draft.player_tasks||{}).some(task=>typeof task==='string'?task.length>2000:JSON.stringify(task).length>2000);if(tooLong){status('BİR OYUNCUNUN GÖREV METNİ VE HAREKETLERİ 2000 KARAKTERİ AŞIYOR. GÖREV NOTUNU KISALT.');return;}const warnings=validate();if(warnings.length&&!confirm(warnings.join('\n')+'\nBU UYARILARLA KADRO KAYDEDİLSİN Mİ?'))return;const payload={season:season(),title:draft.title.trim(),match_date:draft.match_date||null,match_time:draft.match_time||null,venue:draft.venue?.trim()||'BELİRTİLMEDİ',opponent:draft.opponent,size:draft.size,positions:draft.positions,bench:draft.bench,player_tasks:draft.player_tasks||{},updated_at:new Date().toISOString()};const q=draft.id?db.from('match_lineups').update(payload).eq('id',draft.id):db.from('match_lineups').insert(payload);const r=await q.select().single();if(r.error)throw r.error;draft=r.data;dirty=false;await data();form();status('TASLAK KAYDEDİLDİ. OYUNCULARA GÖSTERMEK İÇİN AYRICA YAYIMLA DÜĞMESİNİ KULLAN.');}catch(e){status('KAYDEDİLEMEDİ: '+e.message);}finally{b.disabled=false;}}
async function action(type){if(type==='add-bench'){if(draft.bench.length>=20){status('EN FAZLA 20 YEDEK EKLENEBİLİR.');return;}draft.bench.push('');dirty=true;slots();return;}if(type==='new'||type==='copy'){if(dirty&&!confirm('KAYDEDİLMEMİŞ DEĞİŞİKLİKLER BIRAKILSIN MI?'))return;if(type==='new')draft=blank(draft.size);else draft={...structuredClone(draft),id:null,title:(draft.title+' KOPYA').slice(0,120),match_date:'',match_time:''};dirty=true;form();return;}try{const warnings=validate();if(warnings.length&&!confirm(warnings.join('\n')+'\nGÖRSEL HAZIRLANSIN MI?'))return;const canvas=await draw();const blob=await new Promise(r=>canvas.toBlob(r,'image/png'));if(!blob)throw new Error('GÖRSEL OLUŞTURULAMADI.');const file=new File([blob],'mksk-kadro-'+(draft.match_date||draft.size)+'-'+draft.size+'.png',{type:'image/png'});if(type==='share'&&navigator.share&&navigator.canShare?.({files:[file]})){await navigator.share({title:'MECİDİYE KARAHİSAR SPOR KULÜBÜ KADROSU',files:[file]});return;}const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=file.name;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);status(type==='share'?'BU TARAYICI DOĞRUDAN PAYLAŞAMIYOR. GÖRSELİ İNDİRİP WHATSAPP’TAN GÖNDEREBİLİRSİN.':'GÖRSEL İNDİRİLDİ.');}catch(e){if(e.name!=='AbortError')status('GÖRSEL HAZIRLANAMADI: '+e.message);}}
function image(path){return new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=()=>reject(new Error('FORMA VEYA LOGO YÜKLENEMEDİ.'));i.src=new URL(path,import.meta.url).href;});}
function textLines(ctx,text,maxWidth){const lines=[''];upper(text).split(' ').forEach(word=>{const n=lines.length-1,test=(lines[n]+' '+word).trim();if(ctx.measureText(test).width>maxWidth&&lines[n])lines.push(word);else lines[n]=test;});return lines;}
function fitText(ctx,text,x,y,width,size=26){ctx.font='bold '+size+'px Arial';while(ctx.measureText(upper(text)).width>width&&size>16)ctx.font='bold '+(--size)+'px Arial';ctx.fillText(upper(text),x,y,width);}
function shirt(ctx,x,y,goalkeeper=false){ctx.save();ctx.translate(x-60,y-80);ctx.beginPath();ctx.moveTo(45,0);ctx.lineTo(27,7);ctx.lineTo(12,22);ctx.lineTo(0,59);ctx.lineTo(24,66);ctx.lineTo(27,46);ctx.lineTo(27,142);ctx.quadraticCurveTo(60,148,95,142);ctx.lineTo(95,46);ctx.lineTo(99,66);ctx.lineTo(120,59);ctx.lineTo(111,23);ctx.lineTo(94,8);ctx.lineTo(76,0);ctx.quadraticCurveTo(60,20,45,0);ctx.closePath();ctx.clip();if(goalkeeper){ctx.fillStyle="#f6d32d";ctx.fillRect(0,0,120,146);ctx.fillStyle="#173f72";ctx.fillRect(44,0,34,8);ctx.fillRect(0,57,25,8);ctx.fillRect(96,57,24,8);if(logo)ctx.drawImage(logo,74,30,18,18);}else ctx.drawImage(kit,14,0,267,325,0,0,120,146);ctx.restore();}
function pill(ctx,x,y,width,height,color){
 ctx.beginPath();
 ctx.roundRect(x,y,width,height,9);
 ctx.fillStyle=color;
 ctx.fill();
}
function crest(ctx,x,y,size,opacity=1){
 const crop=Math.min(logo.width,logo.height)*.79;
 ctx.save();
 ctx.globalAlpha=opacity;
 ctx.beginPath();
 ctx.arc(x,y,size/2,0,Math.PI*2);
 ctx.clip();
 ctx.drawImage(logo,(logo.width-crop)/2,(logo.height-crop)/2,crop,crop,x-size/2,y-size/2,size,size);
 ctx.restore();
}
async function draw(){publicationDraftNotice();const version=++renderVersion;try{if(!logo||!kit)[logo,kit]=await Promise.all([image('güncel logo.jfif'),image('forma.jpg')]);if(version!==renderVersion)return $('#lineup-canvas');const c=$('#lineup-canvas');if(!c)return;const bench=draft.bench.filter(Boolean),rows=Math.ceil(bench.length/3);c.width=1080;c.height=1700+Math.max(1,rows)*105;const x=c.getContext('2d'),theme=lineupThemes[lineupTheme];x.fillStyle=theme.page;x.fillRect(0,0,c.width,c.height);x.fillStyle=theme.header;x.fillRect(0,0,1080,337);x.fillStyle=theme.ink;x.fillRect(0,0,1080,9);crest(x,918,167,200);x.fillStyle=theme.ink;x.textAlign='left';fitText(x,'MKSK',45,109,735,86);pill(x,45,125,720,64,theme.accent);x.fillStyle=theme.ink;fitText(x,draft.title,65,169,678,36);fitText(x,'TARİH: '+(draft.match_date?draft.match_date.split('-').reverse().join('.'):'—')+'     SAAT: '+((draft.match_time||'').slice(0,5)||'—'),45,235,720,29);fitText(x,'SAHA: '+(draft.venue||'—'),45,279,720,29);fitText(x,'RAKİP: '+(draft.opponent||'—'),45,321,720,28);
 const pitch=x.createLinearGradient(45,360,1035,1510);pitch.addColorStop(0,theme.pitch[0]);pitch.addColorStop(1,theme.pitch[1]);pill(x,45,360,990,1150,pitch);x.strokeStyle=theme.line;x.lineWidth=4;x.strokeRect(65,380,950,1110);x.beginPath();x.moveTo(65,935);x.lineTo(1015,935);x.stroke();x.beginPath();x.arc(540,935,120,0,Math.PI*2);x.stroke();x.strokeRect(300,380,480,185);x.strokeRect(390,380,300,72);x.strokeRect(300,1305,480,185);x.strokeRect(390,1418,300,72);crest(x,540,935,198,lineupTheme==='navy'?.42:.14);
 draft.positions.forEach(s=>{const p=who(s.player_id),px=65+s.x/100*950,py=370+s.y/100*1120;shirt(x,px,py,/^(GK|KL|KALE|KALECİ|KALECI)$/i.test(upper(s.role).trim()));x.fillStyle=theme.number;x.beginPath();x.moveTo(px-22,py+65);x.lineTo(px+22,py+65);x.quadraticCurveTo(px+31,py+65,px+31,py+74);x.lineTo(px+31,py+90);x.quadraticCurveTo(px+31,py+99,px+22,py+99);x.lineTo(px-22,py+99);x.quadraticCurveTo(px-31,py+99,px-31,py+90);x.lineTo(px-31,py+74);x.quadraticCurveTo(px-31,py+65,px-22,py+65);x.closePath();x.fill();x.fillStyle='#173f72';x.textAlign='center';x.font='bold 26px Arial';x.fillText(String(p?.jersey_number??'—'),px,py+91);x.font='bold 22px Arial';
 const nameX=Math.max(101,Math.min(979,px)),nameTop=Math.min(py+100,1440);
 let lines=textLines(x,p?.full_name||'OYUNCU SEÇ',156);
 if(lines.length>2)lines=[lines[0],lines.slice(1).join(' ')];
 const keeper=/^(GK|KL|KALE|KALECİ|KALECI)$/i.test(upper(s.role).trim());
 pill(x,nameX-86,nameTop,172,12+lines.length*22,keeper?theme.accent:theme.light);
 x.fillStyle=theme.ink;
 lines.forEach((line,i)=>fitText(x,line,nameX,nameTop+22+i*22,156,22));
 const roleTop=Math.max(363,py-111);
 pill(x,px-34,roleTop,68,27,theme.role);
 x.fillStyle=theme.roleInk;
 fitText(x,s.role,px,roleTop+20,58,18);});
 x.textAlign='left';x.fillStyle=theme.footer;x.font='bold 31px Arial';x.fillText('YEDEKLER',45,1587);bench.forEach((id,i)=>{const p=who(id),left=45+i%3*335,top=1610+Math.floor(i/3)*105;x.fillStyle=theme.card;x.fillRect(left,top,320,90);x.fillStyle=theme.footer;x.font='bold 24px Arial';x.fillText('#'+(p?.jersey_number??'—'),left+12,top+28);x.fillStyle=theme.cardInk;x.font='bold 21px Arial';textLines(x,p?.full_name||'OYUNCU',290).slice(0,2).forEach((line,j)=>x.fillText(line,left+12,top+55+j*23));});if(!bench.length){x.fillStyle=theme.cardInk;x.font='24px Arial';x.fillText('YEDEK BELİRTİLMEDİ',45,1653);}x.textAlign='center';x.fillStyle=theme.footer;x.font='bold 24px Arial';x.fillText('ŞEREFİNLE OYNA, ŞEREFİNLE KAZAN',540,c.height-35);lineupPlayerLinks();return showLineupPoster(c);}catch(e){status(e.message);throw e;}}
function setup(){const admin=$('#admin-view'),nav=$('#dashboard-nav');if(!admin||!nav)return;if(!panel){panel=document.createElement('section');panel.id='lineup-panel';panel.className='card';panel.hidden=true;panel.innerHTML='<p class="lineup-status" role="status"></p>';admin.appendChild(panel);}if(!nav.querySelector('[data-page=lineups]')){navButton=document.createElement('button');navButton.type='button';navButton.dataset.page='lineups';navButton.textContent='KADRO OLUŞTUR';navButton.onclick=()=>{nav.querySelectorAll('button').forEach(b=>{b.classList.toggle('active',b===navButton);b.setAttribute('aria-pressed',String(b===navButton));});$('.admin-heading h2').textContent='KADRO OLUŞTUR';open();};nav.appendChild(navButton);}nav.querySelectorAll('button:not([data-page=lineups])').forEach(b=>{if(b.dataset.lineupHook)return;b.dataset.lineupHook='1';b.addEventListener('click',()=>panel.hidden=true);});}
new MutationObserver(setup).observe(document.body,{childList:true,subtree:true});setup();
document.addEventListener('change',e=>{if(e.target.id==='season-select'&&panel){panel.hidden=true;navButton?.classList.remove('active');}});


function taskField(id){return id?'<label class="lineup-task-field">OYUNCUYA ÖZEL MAÇ GÖREVİ'+(readTacticDuty(draft.player_tasks?.[id]).moves.length?' · TAKTİK HAREKETİ EKLİ':'')+'<textarea data-task-player="'+html(id)+'" rows="3" maxlength="2000" placeholder="BU MAÇTA OYUNCUDAN BEKLEDİĞİN GÖREVİ YAZ">'+html(readTacticDuty(draft.player_tasks?.[id]).note)+'</textarea></label>':'<p class="lineup-task-hint">GÖREV YAZMAK İÇİN ÖNCE OYUNCUYU SEÇ.</p>';}
function publicationDraftNotice(){const box=panel?.querySelector('.lineup-publication');if(!box)return;const b=box.querySelector('.lineup-publish');if(b)b.disabled=dirty||!draft?.id;const n=box.querySelector('.lineup-draft-note'),text=dirty?'KAYDEDİLMEMİŞ TASLAK VAR. ÖNCE KADROYU KAYDET; OYUNCULAR ESKİ YAYINI GÖRMEYE DEVAM EDER.':'KAYITLI TASLAK, YAYIMLA DEMEDEN OYUNCULARA GÖSTERİLMEZ.';if(n?.textContent!==text)n.textContent=text;}
function publicationControls(){const box=document.createElement('section');box.className='lineup-publication';box.innerHTML='<h4>KADROYU OYUNCULARA YAYIMLA</h4><p>YAYIN İÇİN MAÇ GÜNÜ VE SAATİNİ DOLDUR. SAHA BİLGİSİ İSTEĞE BAĞLIDIR. OYUNCU YALNIZCA KENDİ MEVKİSİNİ, İLK KADRO / YEDEK DURUMUNU VE ONA YAZDIĞIN GÖREVİ GÖRÜR. BU SEZONUN ÖNCEKİ YAYINI YENİSİYLE DEĞİŞİR.</p><p class="lineup-draft-note"></p><div class="lineup-actions"><button type="button" class="lineup-publish">KADROYU OYUNCULARA YAYIMLA</button><button type="button" class="lineup-withdraw" disabled>YAYINI GERİ ÇEK</button></div><p class="lineup-publication-state" role="status"></p>';panel.querySelector('.lineup-editor').after(box);box.querySelector('.lineup-publish').onclick=async()=>{if(dirty||!draft.id){status('ÖNCE KADROYU KAYDET.');return;}if(!draft.match_date||!draft.match_time){status('YAYIM İÇİN MAÇ GÜNÜ VE SAATİ GEREKLİ.');return;}if(!confirm('KAYITLI BU KADRO VE KİŞİSEL GÖREVLER OYUNCULARA YAYIMLANSIN MI? BU SEZONUN ÖNCEKİ YAYINI YENİSİYLE DEĞİŞİR.'))return;const b=box.querySelector('.lineup-publish');b.disabled=true;try{const r=await db.rpc('club_publish_lineup',{p_lineup:draft.id});if(r.error)throw r.error;status(r.data.unchanged?'BU KADRONUN AYNI SÜRÜMÜ ZATEN YAYIMDA.':'KADRO YAYIMLANDI. OYUNCULAR KENDİ GÖREVLERİNİ GÖREBİLİR.');await publicationInfo();}catch(e){status('YAYIMLANAMADI: '+e.message);}finally{publicationDraftNotice();}};box.querySelector('.lineup-withdraw').onclick=async()=>{if(!draft.id||!confirm('BU KADRONUN OYUNCULARDAKİ YAYINI GERİ ÇEKİLSİN Mİ? KAYITLI TASLAK SİLİNMEZ.'))return;const b=box.querySelector('.lineup-withdraw');b.disabled=true;try{const r=await db.rpc('club_withdraw_lineup',{p_lineup:draft.id});if(r.error)throw r.error;status('YAYIN GERİ ÇEKİLDİ. TASLAK KORUNDU.');await publicationInfo();}catch(e){status('İŞLEM YAPILAMADI: '+e.message);b.disabled=false;}};publicationDraftNotice();void publicationInfo();}
async function publicationInfo(){const id=draft?.id,box=panel?.querySelector('.lineup-publication');if(!box)return;const out=box.querySelector('.lineup-publication-state'),withdraw=box.querySelector('.lineup-withdraw');if(!id){out.textContent='YENİ TASLAK · HENÜZ KAYDEDİLMEDİ / YAYIMLANMADI.';return;}const r=await db.from('club_lineup_publications').select('revision,published_at,withdrawn_at').eq('lineup_id',id).order('published_at',{ascending:false}).limit(1);if(draft?.id!==id||!box.isConnected)return;if(r.error){out.textContent='YAYIN DURUMU OKUNAMADI: '+r.error.message;return;}const row=r.data?.[0];withdraw.disabled=!row||Boolean(row.withdrawn_at);out.textContent=!row?'BU KADRO HENÜZ YAYIMLANMADI.':row.withdrawn_at?'ÖNCEKİ YAYIN GERİ ÇEKİLMİŞ.':'YAYIMDA · SÜRÜM '+row.revision+' · '+new Date(row.published_at).toLocaleString('tr-TR',{timeZone:'Europe/Istanbul'})+' · SONRADAN KAYDETTİĞİN DEĞİŞİKLİKLERİ TEKRAR YAYIMLAMALISIN.';}


window.MKSK_OPEN_TACTICS=async()=>{
 if(!window.MKSK_CAN_TACTICS?.())throw Error('Taktik tahtası yetkin kapalı.');
 const r=await db.rpc('club_tactics_data',{p_season:season()});if(r.error)throw r.error;
 const players=r.data.players||[],editable=!!window.MKSK_CAN_LINEUP?.();
 const target=editable&&draft?.season===season()?draft:structuredClone(r.data.lineup||blank());
 openTactics(target,id=>players.find(p=>p.id===id),editable&&target===draft?()=>{dirty=true;if(panel?.querySelector('.lineup-editor'))form();}:null,{allowDuty:editable&&target===draft});
};


{const style=document.createElement('style');style.textContent='.lineup-color-preferences{margin:14px 0;padding:14px;border:1px solid #b8cce0;border-radius:14px;background:#f4f8fd;color:#173859}.lineup-color-preferences label{font-weight:800;color:#173859}.lineup-color-preferences select{display:block;width:100%;margin-top:8px;background:white!important;color:#173859!important;-webkit-text-fill-color:#173859!important;min-height:48px}.lineup-color-preferences p{font-size:13px;line-height:1.5;margin:8px 0 0;color:#36536f}';document.head.append(style);}

function showLineupPoster(editCanvas){
 const preview=panel.querySelector('.lineup-preview');let output=preview.querySelector('.lineup-share-preview');
 if(!output){output=document.createElement('section');output.className='lineup-share-preview';preview.prepend(output);}
 let editor=preview.querySelector('.lineup-position-editor');
 if(!editor){editor=document.createElement('details');editor.className='lineup-position-editor';editor.innerHTML='<summary>OYUNCU YERLEŞİMİNİ DÜZENLE</summary>';editCanvas.before(editor);editor.append(editCanvas);const tactics=preview.querySelector('.lineup-tactics-launch');if(tactics)editor.prepend(tactics);}
 if(lineupLayout==='classic'){output.hidden=true;editor.open=true;return editCanvas;}
 const canvas=renderLineupPoster({draft,findPlayer:who,layout:lineupLayout,theme:lineupThemes[lineupTheme],paintShirt:shirt,paintCrest:crest});
 canvas.className='lineup-poster-canvas';canvas.setAttribute('aria-label','PAYLAŞILACAK KADRO GÖRSELİ');output.hidden=false;output.replaceChildren(canvas);
 return canvas;
}



window.MKSK_APPLY_PLANNING_LINEUP=ids=>{if(!draft||!window.MKSK_CAN_LINEUP?.())throw Error('Kadro yetkisi yok.');if(ids.length!==draft.positions.length||new Set(ids).size!==ids.length||ids.some(id=>!who(id)||!available(who(id))))throw Error('Oyuncu seçimini kontrol et.');const old=draft.positions.map(p=>p.player_id).filter(Boolean);draft.positions.forEach((p,i)=>p.player_id=ids[i]);draft.bench=[...new Set([...(draft.bench||[]),...old])].filter(id=>!ids.includes(id));dirty=true;if(panel?.querySelector('.lineup-editor'))form();};

window.MKSK_ASSISTANT_EDIT_LINEUP=async(kind,args)=>{
 if(!window.MKSK_CAN_LINEUP?.())throw Error('Kadro yetkin yok.');
 if(dirty)throw Error('Kaydedilmemiş kadro taslağını önce kaydet veya kapat.');
 await open();await data();
 const norm=v=>String(v||'').toLocaleLowerCase('tr-TR').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i').trim();
 const matches=saved.filter(x=>norm(x.title)===norm(args[0]));
 if(matches.length!==1)throw Error('Kadro başlığı tek kayda eşleşmedi.');
 draft=structuredClone(matches[0]);dirty=false;panel.hidden=false;form();
 if(kind==='kadro yayimla'){
  if(!draft.match_date||!draft.match_time)throw Error('Yayım için maç tarihi ve saati gerekli.');
  panel.querySelector('.lineup-publish').click();return;
 }
 const find=n=>{const p=roster.filter(x=>available(x)&&norm(x.full_name)===norm(n));if(p.length!==1)throw Error(n+' tek aktif oyuncuya eşleşmedi.');return p[0].id;};
 if(kind==='kadro oyuncu degistir'){
  const old=find(args[1]),next=find(args[2]),index=draft.positions.findIndex(p=>p.player_id===old);
  if(index<0||old===next)throw Error('Çıkan oyuncu ilk kadroda bulunamadı.');
  const benchIndex=(draft.bench||[]).indexOf(next);
  if(draft.positions.some(p=>p.player_id===next))throw Error('Giren oyuncu zaten ilk kadroda.');
  draft.positions[index].player_id=next;
  if(benchIndex>=0)draft.bench[benchIndex]=old;else (draft.bench??=[]).push(old);
 }else if(kind==='kadro yedek ekle'){
  const id=find(args[1]);if(draft.positions.some(p=>p.player_id===id)||(draft.bench||[]).includes(id))throw Error('Oyuncu zaten kadroda.');
  (draft.bench??=[]).push(id);
 }else throw Error('Kadro işlemi tanınmadı.');
 dirty=true;form();await save({preventDefault(){},target:panel.querySelector('.lineup-editor')});
 if(dirty)throw Error('Kadro kaydedilmedi. Kadro ekranındaki uyarıyı kontrol et.');
};
