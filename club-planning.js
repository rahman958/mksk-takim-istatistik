const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=v=>String(v??'').trim().toLocaleUpperCase('tr-TR').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'I').replace(/\s+/g,' ');
const num=v=>v==null||v===''||!Number.isFinite(Number(v))?null:Number(v);
const date=v=>v?String(v).slice(0,10).split('-').reverse().join('.'):'—';
export const planningModes=[
 ['smart','Akıllı Kadro Önerisi','lineup'],
 ['history','Kulüp Tarihi','history'],['check','Maç Öncesi Kontrol','lineup'],
 ['fair','Kadro Adalet Takibi','matches'],['opponent','Rakip Dosyası','tactics'],
 ['handover','Yönetici Devir Dosyası','messages']
];
function role(v){
 const p=norm(v).replace(/[^A-Z]/g,'');
 if(['GK','KL','KALECI','KALE'].includes(p))return 'GK';
 if(['STP','STOPER','SGB','SLB','SAGB','SOLB','SAGBEK','SOLBEK','DEF','SAVUNMA','CB','RB','LB'].includes(p))return 'DEF';
 if(['OS','MO','DOS','OOS','SGK','SLK','ORTASAHA','CM','CDM','CAM','MID','RM','LM','RW','LW','KANAT'].includes(p))return 'MID';
 if(['F','ST','CF','SF','FORVET','SANTRFOR','FW','FWD','HUCUM','SS'].includes(p))return 'FWD';
 return '';
}
function styles(){
 if(document.getElementById('club-planning-style'))return;
 const s=document.createElement('style');s.id='club-planning-style';s.textContent='.club-plan{width:min(760px,calc(100vw - 18px));max-height:92dvh;overflow:auto;overscroll-behavior:contain;background:#f2f7fa;color:#163750;border:1px solid #90aebe;border-radius:16px;padding:14px;box-sizing:border-box}.club-plan::backdrop{background:#102b4699}.club-plan *{box-sizing:border-box;min-width:0}.club-plan header{display:flex;align-items:center;justify-content:space-between;gap:8px}.club-plan h2,.club-plan h3,.club-plan h4{font-size:16px!important;line-height:1.35;margin:5px 0;overflow-wrap:anywhere}.club-plan p,.club-plan small,.club-plan label{font-size:13px;line-height:1.5;overflow-wrap:anywhere}.club-plan button{background:#205573!important;color:white!important;-webkit-text-fill-color:white!important;border:1px solid #527f93;border-radius:8px;padding:8px 11px;min-height:38px;font-weight:700;font-size:13px!important;white-space:normal}.club-plan button:disabled{opacity:.5}.club-plan input,.club-plan select,.club-plan textarea{width:100%;background:#fff;color:#173950;border:1px solid #91adbd;border-radius:7px;padding:8px;font:inherit;font-size:16px!important}.club-plan label{display:block;margin:8px 0;font-weight:650}.club-plan .cp-actions,.club-plan .cp-tabs{display:flex;gap:6px;flex-wrap:wrap;margin:10px 0}.club-plan .cp-row,.club-plan details{background:#e3eff4;border:1px solid #b6cdd7;border-radius:9px;padding:9px;margin:6px 0;overflow-wrap:anywhere}.club-plan summary{cursor:pointer;font-weight:700;font-size:14px}.club-plan .cp-muted{color:#426174}.club-plan .cp-warning{border-left:3px solid #a65a28;padding:8px;background:#fff0df;color:#71451e}.club-plan .cp-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(145px,100%),1fr));gap:7px}.club-plan [hidden]{display:none!important}.club-plan .cp-row strong{display:block}.club-plan .cp-list{display:grid;gap:4px}.club-plan .cp-list>div{display:flex;justify-content:space-between;gap:8px;border-bottom:1px solid #bed0d9;padding:6px 0;font-size:13px}';document.head.append(s);
}
export async function openClubPlanning({db,season,can,mode='smart',actions={},context=null}){
 if(mode==='alternative')mode='smart';
 const allowed=m=>{const row=planningModes.find(x=>x[0]===m);return !!row&&(can(row[2])||(m==='changes'&&can('lineup'))||(m==='check'&&can('matches'))||(m==='fair'&&(can('lineup')||can('analytics'))));};
 if(!allowed(mode)||!db)return;
 styles();const d=document.createElement('dialog');d.className='club-plan';
 d.innerHTML='<header><h2>'+esc(planningModes.find(x=>x[0]===mode)?.[1]||'Planlama')+'</h2><button type="button" data-close>Kapat ×</button></header><p class="cp-status" role="status"></p><main></main>';
 document.body.append(d);d.showModal();d.querySelector('[data-close]').onclick=()=>d.close();d.onclose=()=>d.remove();
 const nav=d.querySelector('nav'),main=d.querySelector('main'),status=d.querySelector('.cp-status');
 let token=0,cache=null,activeMode=mode,planRow=null,ctx=context;
 const say=t=>{status.textContent=t||'';};
 const name=(p,id)=>p.find(x=>x.id===id)?.full_name||'Oyuncu';
 const button=(label,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=fn;return b;};
 const action=(label,fn)=>{const div=main.querySelector('.cp-actions')||main.appendChild(document.createElement('div'));div.className='cp-actions';div.append(button(label,fn));};
 const rows=(arr)=>'<div class="cp-list">'+arr.map(([k,v])=>'<div><span>'+esc(k)+'</span><b>'+esc(v)+'</b></div>').join('')+'</div>';
 const field=(label,html)=>'<label>'+esc(label)+html+'</label>';
 const select=(id,opts)=>'<select data-'+id+'>'+opts+'</select>';
 const option=(v,t)=>'<option value="'+esc(v)+'">'+esc(t)+'</option>';
 const snapshot=()=>ctx?.lineup||window.MKSK_CURRENT_LINEUP?.()||cache?.lineups?.[0]||null;
 const playerName=id=>name(cache?.allNames||cache?.players||[],id);
 const keyFor=(date,opp)=>String(date||'')+' · '+norm(opp);
 function tabs(){}
 async function getData(){
  if(cache)return cache;
  const requests=[
   db.from('players').select('id,full_name,jersey_number,position,status,joined_at,join_year,team_left_on,access_disabled').is('archived_at',null).is('team_left_on',null).order('full_name'),
   db.from('club_match_entries').select('id,match_date,opponent,our_score,opponent_score,player_entries,count_team_match').eq('season',season).is('cancelled_at',null).order('match_date'),
   db.from('match_lineups').select('*').eq('season',season).order('updated_at',{ascending:false}).limit(100),
   db.from('player_penalties').select('player_id,total_matches,served_matches,cancelled').eq('season',season),
   db.from('players').select('id,full_name').order('full_name')
  ];
  const results=await Promise.all(requests.map(x=>Promise.resolve(x).catch(e=>({error:e}))));
  if(results[0].error&&['smart','alternative','check','fair','changes'].includes(activeMode))throw Error('Oyuncu listesi için erişim yok veya bağlantı kurulamadı.');
  return cache={players:results[0].data||[],matches:results[1].data||[],lineups:results[2].data||[],penalties:results[3].data||[],allNames:results[4].data||[],matchError:!!results[1].error,lineupError:!!results[2].error,penaltyError:!!results[3].error};
 }
 function appearances(id){return (cache?.matches||[]).filter(g=>Array.isArray(g.player_entries)&&g.player_entries.some(e=>e.player_id===id));}
 function eligible(p){
  if(p.access_disabled||p.team_left_on||/SAKAT|IZINLI|CEZALI|PASIF/.test(norm(p.status)))return false;
  return !(cache?.penalties||[]).some(x=>x.player_id===p.id&&!x.cancelled&&num(x.total_matches)!==null&&(Number(x.total_matches)-(Array.isArray(x.served_matches)?x.served_matches.length:Number(x.served_matches)||0)>0));
 }
 function rank(p,slot,used=new Set()){
  const want=role(slot),actual=role(p.position);
  if(!eligible(p)||used.has(p.id)||(want==='GK'&&actual!=='GK')||(want!=='GK'&&actual==='GK'))return -Infinity;
  return (want&&actual===want?100:actual?10:0)-appearances(p.id).length*0.5;
 }
 function suggestions(lineup,exclude=null){
  if(!lineup?.positions?.length)return [];
  const used=new Set(exclude?[exclude]:[]);
  return lineup.positions.map(slot=>{
   const candidates=cache.players.map(p=>[p,rank(p,slot.role,used)]).filter(x=>Number.isFinite(x[1])).sort((a,b)=>b[1]-a[1]||a[0].full_name.localeCompare(b[0].full_name,'tr'));
   const p=candidates[0]?.[0];if(p)used.add(p.id);return {role:slot.role,id:p?.id||null};
  });
 }
 function lineupPicker(l){
  return field('Kadro',select('lineup',option('','Açık / son kadro')+(cache.lineups||[]).map(x=>option(x.id,x.title+' · '+date(x.match_date))).join('')));
 }
 function selectedLineup(){const val=main.querySelector('[data-lineup]')?.value;return val?cache.lineups.find(x=>x.id===val):snapshot();}
 function showSuggestions(l){
  const out=main.querySelector('[data-result]'),suggested=suggestions(l);
  if(!l?.positions?.length){out.innerHTML='<p>Kadro bulunamadı. Önce Kadro Oluştur ekranını aç.</p>';return;}
  out.innerHTML=rows(suggested.map(x=>[x.role,x.id?playerName(x.id):'Aday yok']))+'<p class="cp-muted">Mevki ve kayıtlı katılım sayısına göre öneri. İzin, sakatlık ve ceza kayıtlarını ayrıca kontrol et.</p>';
  const apply=main.querySelector('[data-apply]'),current=window.MKSK_CURRENT_LINEUP?.();if(apply)apply.disabled=!suggested.every(x=>x.id)||!window.MKSK_APPLY_PLANNING_LINEUP||!current||JSON.stringify(current.positions)!==JSON.stringify(l.positions.map(({player_id,role})=>({player_id,role})))||current.id!==l.id;
  if(apply)apply.onclick=()=>{if(!confirm('Öneri açık kadro taslağının oyuncularını değiştirsin mi? Kayıt ve yayın yapılmaz.'))return;try{window.MKSK_APPLY_PLANNING_LINEUP(suggested.map(x=>x.id));say('Taslak güncellendi. Kadro ekranında kontrol edip kaydet.');}catch(e){say(e.message);}};
 }
 async function readNote(kind,key){
  const r=await db.from('club_planning_notes').select('payload,updated_at,updated_by').eq('season',season).eq('kind',kind).eq('context_key',key).maybeSingle();
  if(r.error)throw r.error;return r.data;
 }
 async function writeNote(kind,key,payload,old){
  const uid=(await db.auth.getUser()).data?.user?.id;if(!uid)throw Error('Oturum bulunamadı.');
  const data={payload,updated_by:uid,updated_at:new Date().toISOString()};
  let r=old?await db.from('club_planning_notes').update(data).eq('season',season).eq('kind',kind).eq('context_key',key).eq('updated_at',old.updated_at).select().maybeSingle():
   await db.from('club_planning_notes').insert({season,kind,context_key:key,payload}).select().single();
  if(r.error)throw r.error;if(!r.data)throw Error('Kayıt başka bir yönetici tarafından değiştirildi. Yeniden yükle.');return r.data;
 }
 async function noteEditor(kind,key,host,renderFields){
  if(!key){host.innerHTML='<p>Önce maç tarihi ve rakip bilgisi gir.</p>';return;}
  host.textContent='Not yükleniyor…';
  try{
   let old=await readNote(kind,key);if(!d.open||!host.isConnected)return;
   host.replaceChildren();const form=document.createElement('form');form.innerHTML=renderFields(old?.payload||{})+'<div class="cp-actions"><button type="submit">Kaydet</button></div>';host.append(form);
   form.onsubmit=async e=>{e.preventDefault();const b=form.querySelector('[type=submit]');b.disabled=true;try{const payload=form.readPayload?form.readPayload():Object.fromEntries(new FormData(form));old=await writeNote(kind,key,payload,old);say('Paylaşılan plan kaydedildi.');}catch(e){say(e.message||'Kaydedilemedi.');}finally{b.disabled=false;}};
  }catch(e){host.textContent='Not açılamadı. Yetkini veya bağlantını kontrol et.';}
 }
 async function render(){
  const ticket=++token;tabs();main.replaceChildren();say('Yükleniyor…');
  if(!allowed(activeMode)){say('Bu bölüm için yetkin yok.');return;}
  try{await getData();if(ticket!==token||!d.open)return;say('');
   const l=snapshot();const mode=activeMode;
   if(mode==='smart'){
    main.innerHTML='<h3>'+'AKILLI KADRO ÖNERİSİ'+'</h3>'+lineupPicker(l)+
      field('Yerine oyuncu aranacak (isteğe bağlı)',select('out',option('','Tüm kadroyu öner')+cache.players.map(p=>option(p.id,p.full_name)).join('')))+
      '<div class="cp-actions"><button type="button" data-run>Öneriyi göster</button></div><div data-result></div>'+
      (mode==='smart'?'<div class="cp-actions"><button type="button" data-apply disabled>Taslağa uygula</button></div>':'');
    main.querySelector('[data-run]').onclick=()=>{
     const current=selectedLineup();
     if(!main.querySelector('[data-out]').value){showSuggestions(current);return;}const apply=main.querySelector('[data-apply]');if(apply)apply.disabled=true;
     const id=main.querySelector('[data-out]').value,p=cache.players.find(x=>x.id===id),slot=current?.positions?.find(x=>x.player_id===id),used=new Set((current?.positions||[]).map(x=>x.player_id));
     const list=p?cache.players.filter(x=>x.id!==id&&!used.has(x.id)&&Number.isFinite(rank(x,slot?.role||p.position,used))).sort((a,b)=>rank(b,slot?.role||p.position,used)-rank(a,slot?.role||p.position,used)):[];
     main.querySelector('[data-result]').innerHTML=p?(list.length?rows(list.map(x=>[x.full_name,x.position||'Mevki yok'])):'<p>Uygun aday bulunamadı.</p>'):'<p>Önce oyuncu seç.</p>';
    };main.querySelector('[data-out]').onchange=()=>{main.querySelector('[data-result]').replaceChildren();const b=main.querySelector('[data-apply]');if(b)b.disabled=true;};main.querySelector('[data-lineup]').onchange=()=>{main.querySelector('[data-result]').replaceChildren();const b=main.querySelector('[data-apply]');if(b)b.disabled=true;};return;
   }
   if(mode==='check'){
    main.innerHTML='<h3>MAÇ ÖNCESİ KONTROL</h3>'+lineupPicker(l)+'<div data-result></div>';
    const draw=()=>{const x=selectedLineup(),out=main.querySelector('[data-result]');if(!x){out.innerHTML='<p>Kadro seçilmedi.</p>';return;}
     const ids=(x.positions||[]).map(p=>p.player_id).filter(Boolean),issues=[];
     if(!x.opponent)issues.push('Rakip adı eksik');if(!x.match_date||!x.match_time)issues.push('Tarih veya saat eksik');if(!x.venue||norm(x.venue)==='BELIRTILMEDI')issues.push('Saha eksik');
     if(ids.length!==(x.positions||[]).length)issues.push('Boş mevki var');if(new Set(ids).size!==ids.length)issues.push('Tekrarlanan oyuncu var');
     if(!(x.positions||[]).some(s=>role(s.role)==='GK'&&s.player_id))issues.push('Kaleci seçilmedi');
     ids.filter(id=>!cache.players.some(p=>p.id===id&&eligible(p))).forEach(id=>issues.push(playerName(id)+' uygunluk kontrolü gerekli'));
     out.innerHTML=rows([['Rakip',x.opponent||'—'],['Tarih',date(x.match_date)],['Saat',x.match_time||'—'],['Saha',x.venue||'—'],['Seçili ilk kadro',ids.length]])+
      (issues.length?'<div class="cp-warning">'+issues.map(esc).join('<br>')+'</div>':'<p>Kadro alanlarında eksik görünmüyor.</p>')+
      '<h4>İLK KADRO</h4>'+((x.positions||[]).length?rows(x.positions.map((slot,i)=>[(i+1)+' · '+(slot.role||'Mevki'),slot.player_id?playerName(slot.player_id):'Boş'])):'<p>Kadro yok.</p>')+
      '<h4>YEDEKLER</h4>'+((x.bench||[]).length?rows(x.bench.map((id,i)=>[(i+1)+'. yedek',playerName(id)])):'<p>Yedek seçilmedi.</p>')+
      '<p>Oyuncu onayı ve saha rezervasyonu ayrıca kontrol edilmeli.</p>';
    };main.querySelector('[data-lineup]').onchange=draw;draw();return;
   }
   if(mode==='fair'){
    const {renderFairBoard}=await import('./fair-board.js?v=20261227-suggestions-1');
    if(ticket!==token||!d.open)return;
    await renderFairBoard({main,cache,season,esc,role,date,readNote,writeNote,say,playerName});return;
   }
   if(mode==='opponent'){
    const opponents=[...new Set(cache.matches.map(g=>g.opponent).filter(Boolean))].sort();
    main.innerHTML='<h3>RAKİP DOSYASI</h3>'+field('Rakip adı','<input data-opponent maxlength="150" list="cp-opponents" placeholder="Rakip adı"><datalist id="cp-opponents">'+opponents.map(x=>'<option value="'+esc(x)+'"></option>').join('')+'</datalist>')+
     '<div class="cp-actions"><button type="button" data-load>Dosyayı aç</button></div><div data-note></div>';
    main.querySelector('[data-load]').onclick=()=>{const name=main.querySelector('[data-opponent]').value.trim();if(!name)return;const matches=cache.matches.filter(g=>norm(g.opponent)===norm(name)),host=main.querySelector('[data-note]');host.innerHTML='<h4>Geçmiş maçlar</h4>'+rows(matches.map(g=>[date(g.match_date),g.our_score==null||g.opponent_score==null?'Skor yok':g.our_score+' – '+g.opponent_score]))+'<div data-note-editor></div>';
     void noteEditor('opponent',norm(name),host.querySelector('[data-note-editor]'),p=>field('Gözlem ve taktik notları','<textarea name="text" rows="5" maxlength="5000">'+esc(p.text||'')+'</textarea>'));};return;
   }
   if(mode==='history'){
    const r=await db.rpc('club_read_season_archive',{p_player:null});if(r.error)throw r.error;
    const seasons=r.data?.seasons||[];
    const scored=cache.matches.filter(g=>num(g.our_score)!==null&&num(g.opponent_score)!==null);
    let streak=0,best=0;for(const g of scored){streak=num(g.our_score)>num(g.opponent_score)?streak+1:0;best=Math.max(best,streak);}
    main.innerHTML='<h3>KULÜP TARİHİ</h3><div data-record-center></div><h4>Sezonlar</h4>'+seasons.map(s=>'<details><summary>'+esc(s.season)+' · '+(s.archived?'Arşiv':'Güncel')+'</summary>'+rows(Object.entries(s.summary||{}).filter(([k,v])=>['matches','wins','draws','losses','goals','goals_conceded'].includes(k)&&v!=null).map(([k,v])=>[({matches:'Maç',wins:'Galibiyet',draws:'Beraberlik',losses:'Mağlubiyet',goals:'Gol',goals_conceded:'Yenilen gol'})[k],v]))+((s.summary?.club_records_at_close||[]).length?'<h4>Sezon kapanışındaki rekorlar</h4>'+rows(s.summary.club_records_at_close.map(r=>[r.title,r.value+' '+r.unit+' · '+r.season])):'')+'</details>').join('')+
     '<h4>'+esc(season)+' · Kayıtlı maçlardan</h4>'+rows([['En uzun galibiyet serisi',scored.length?best+' maç':'Veri yok'],['Skorlu maç',scored.length]])+
     '<p class="cp-muted">Seri yalnız yüklenen skorlu maçlar üzerinden hesaplanır. Eksik maçlar sonucu etkileyebilir.</p><h4>Maç zaman çizelgesi</h4>'+
     rows(cache.matches.slice().reverse().map(g=>[date(g.match_date)+' · '+(g.opponent||'Rakip'),g.our_score==null||g.opponent_score==null?'—':g.our_score+' – '+g.opponent_score]));
    const {mountClubRecords}=await import('./club-records.js?v=20261227-records-1');
    await mountClubRecords({db,host:main.querySelector('[data-record-center]')});return;
   }
   if(mode==='handover'){
    const r=await db.rpc('club_control_list',{p_action:'list',p_data:{}});if(r.error)throw r.error;
    const info=r.data||{},tasks=(info.tasks||[]).filter(t=>!['approved','submitted','cancelled'].includes(t.status));
    main.innerHTML='<h3>YÖNETİCİ DEVİR DOSYASI</h3><p>Görev listesi, mevcut yetkinin görmesine izin verdiği kayıtlarla sınırlıdır.</p>'+
      (tasks.length?rows(tasks.map(t=>[t.title,t.assignee_name||'Sorumlu'])):'<p>Görünen bekleyen görev yok.</p>')+'<div data-note></div>';
    void noteEditor('handover','genel',main.querySelector('[data-note]'),p=>field('Devir notu','<textarea name="text" rows="5" maxlength="5000">'+esc(p.text||'')+'</textarea>'));return;
   }
  }catch(e){if(ticket===token)say(e.message||'Bölüm yüklenemedi.');}
 }
 void render();
}
