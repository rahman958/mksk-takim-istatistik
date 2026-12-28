const specs=[
 ['oyuncular','Oyuncu bilgileri','players','roster','full_name','full_name:t jersey_number:n position:t status:t birth_date:d joined_at:d join_year:n'],
 ['istatistik','Sezon istatistikleri','player_season_stats','statistics','player_name season','player_name:t season:t matches:n goals:n assists:n man_of_match:n goals_conceded:n manager_rating:n'],
 ['maclar','Maç sonuçları','club_match_entries','matches','season match_date opponent','season:t match_date:d opponent:t our_score:n opponent_score:n match_time:t'],
 ['mac_oyunculari','Maç oyuncu geçmişi','player_match_history','matches','player_name season match_date opponent','player_name:t season:t match_date:d opponent:t points:n goals:n assists:n goals_conceded:n cancelled:b'],
 ['takim','Takım durumu','club_season_summary','statistics','season','season:t matches:n historical_wins:n historical_draws:n historical_losses:n'],
 ['arsiv','Geçmiş sezonlar','club_team_history','archives','season','season:t matches:n wins:n draws:n losses:n goals:n conceded:n published:b'],
 ['rekorlar','Sezon ödülleri','club_season_awards','archives','season category_key award_rank','season:t category_key:t category:t winner_name:t metric_value:n unit:t award_rank:n published:b'],
 ['kadrolar','Kadrolar','match_lineups','lineup','season match_date title','season:t match_date:d title:t opponent:t match_time:t venue:t size:n'],
 ['cezalar','Cezalar','player_penalties','penalties','player_name season given_on reason','player_name:t season:t given_on:d reason:t total_matches:n served_matches:n cancelled:b'],
 ['uyarilar','Uyarılar','club_player_warnings','penalties','player_name season given_on reason','player_name:t season:t given_on:d reason:t'],
 ['izinler','İzinler','club_leave_periods','leaves','person_name starts_on','person_name:t starts_on:d ends_on:d enabled:b'],
 ['katilim','Katılım kayıtları','availability_records','training','player_name record_date type','player_name:t record_date:d type:t'],
 ['raporlar','Oyuncu raporları','player_reports','reports','player_name report_date','player_name:t report_date:d strengths:t development_areas:t'],
 ['savunmalar','Savunma durumları','club_defense_requests','defense_read','player_name requested_at','player_name:t requested_at:t due_at:t submitted_at:t reviewed_at:t'],
 ['gorevler','Yönetici görevleri','club_staff_tasks','control_list','title due_on area','title:t due_on:d area:t status:t'],
 ['giris','Takıma giriş sırası','club_player_join_windows','roster','player_name season','player_name:t season:t first_match_number:n'],
 ['yetkiler','Yönetici yetkileri','club_staff_permissions','OWNER','user_id','user_id:t enabled:b areas:j']
];
const norm=v=>String(v??'').trim().toLocaleLowerCase('tr-TR').replace(/ı/g,'i').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,' ');
const ident=v=>norm(v).replace(/[^a-z0-9]+/g,'_').replace(/^_|_$/g,'');
const aliases={oyuncu:'player_name',oyuncu_adi:'player_name',isim:'player_name',ad_soyad:'full_name',forma:'jersey_number',mevki:'position',dogum_tarihi:'birth_date',giris_tarihi:'joined_at',sezon:'season',mac:'matches',gol:'goals',asist:'assists',macin_adami:'man_of_match',yenen_gol:'goals_conceded',yedigi_gol:'goals_conceded',puan:'points',mac_puani:'points',basari_puani:'manager_rating',tarih:'match_date',rakip:'opponent',bizim_skor:'our_score',rakip_skor:'opponent_score'};
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fields=s=>Object.fromEntries(s[5].split(' ').map(x=>x.split(':')));
const fmt=v=>v==null?'—':typeof v==='object'?JSON.stringify(v):String(v);
function value(v,t){
 if(v==null||String(v).trim()==='')return null;
 if(t==='n'){let n=Number(String(v).trim().replace(',','.'));if(!Number.isFinite(n))throw Error('Geçersiz sayı: '+v);return n;}
 if(t==='b'){let n=norm(v);if(['true','1','evet','aktif'].includes(n))return true;if(['false','0','hayir','pasif'].includes(n))return false;throw Error('Geçersiz evet/hayır: '+v);}
 if(t==='d'){let x=String(v).trim(),m=x.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/);if(m)x=m[3]+'-'+m[2].padStart(2,'0')+'-'+m[1].padStart(2,'0');x=x.slice(0,10);let d=new Date(x+'T12:00:00Z');if(!/^\d{4}-\d{2}-\d{2}$/.test(x)||isNaN(d)||d.toISOString().slice(0,10)!==x)throw Error('Geçersiz tarih: '+v);return x;}
 if(t==='j'){if(typeof v==='object')return v;try{return JSON.parse(v);}catch{throw Error('Geçersiz JSON');}}
 return String(v).trim().replace(/\s+/g,' ');
}
function parseCSV(s){
 if(s.split(/\r?\n/).some(l=>l.trim().startsWith('|'))){
  let lines=s.split(/\r?\n/).filter(l=>l.trim().startsWith('|')).map(l=>l.trim().replace(/^\||\|$/g,'').split('|').map(x=>x.replace(/\*\*/g,'').trim()));
  let head=lines.shift()||[];return lines.filter(r=>!r.every(x=>/^[:\- ]+$/.test(x))).map(r=>Object.fromEntries(head.map((h,i)=>[h,r[i]??''])));
 }

 s=s.replace(/^\uFEFF/,'');let first=s.split(/\r?\n/)[0],del=['\t',';',','].sort((a,b)=>first.split(b).length-first.split(a).length)[0],rows=[],row=[],cell='',quoted=false;
 for(let i=0;i<s.length;i++){let c=s[i];if(c==='"'){if(quoted&&s[i+1]==='"'){cell+='"';i++;}else quoted=!quoted;}else if(!quoted&&c===del){row.push(cell);cell='';}else if(!quoted&&(c==='\n'||c==='\r')){if(c==='\r'&&s[i+1]==='\n')i++;row.push(cell);if(row.some(x=>x.trim()))rows.push(row);row=[];cell='';}else cell+=c;}
 if(quoted)throw Error('Kapanmamış tırnak var.');row.push(cell);if(row.some(x=>x.trim()))rows.push(row);let head=rows.shift()||[];return rows.map(r=>Object.fromEntries(head.map((h,i)=>[h,r[i]??''])));
}

function canon(k){let a=ident(k);return aliases[a]||a;}
function detectSpec(row,available){
 let keys=new Set(Object.keys(row).map(canon));
 const has=k=>keys.has(k);
 if((has('player_name')||has('full_name'))&&(has('goals')||has('assists')||has('matches')||has('manager_rating'))&&!has('match_date')&&!has('given_on')&&!has('report_date'))return available.find(s=>s[0]==='istatistik');
 if(has('player_name')&&has('match_date')&&has('opponent'))return available.find(s=>s[0]==='mac_oyunculari');
 if(has('match_date')&&has('opponent')&&(has('our_score')||has('opponent_score')))return available.find(s=>s[0]==='maclar');
 if(has('full_name')||has('player_name')&&(has('birth_date')||has('joined_at')||has('position')))return available.find(s=>s[0]==='oyuncular');
 let candidates=available.filter(s=>s[4].split(' ').every(k=>has(k)));
 let scores=candidates.map(s=>[s,Object.keys(fields(s)).filter(k=>has(k)).length]);
 scores.sort((a,b)=>b[1]-a[1]);return scores.length&&(!scores[1]||scores[0][1]>scores[1][1])?scores[0][0]:null;
}
function parseMessage(raw,names,season){
 let rows=[],date=null,opponent=null;
 let lines=raw.split(/\r?\n/).map(x=>x.replace(/^\s*[-•*]+\s*/,'').replace(/\*\*/g,'').trim()).filter(Boolean);
 const nameList=[...names.values()].filter(Boolean).sort((a,b)=>b.length-a.length);
 const firstCounts=new Map();for(let n of nameList){let first=norm(n).split(' ')[0];firstCounts.set(first,(firstCounts.get(first)||0)+1);}
 for(let line of lines){
  let n=norm(line),d=line.match(/\b(\d{1,2}[./-]\d{1,2}[./-]\d{4}|\d{4}-\d{2}-\d{2})\b/);
  if(d){try{date=value(d[1],'d');}catch{}}
  let opp=line.match(/^(?:rakip|rakip adı)\s*[:=]\s*(.+)$/i);if(opp&&!/^\d+$/.test(opp[1].trim()))opponent=opp[1].trim();
 }
 for(let i=0;i<lines.length;i++){
  let line=lines[i],n=norm(line),matches=nameList.filter(v=>(' '+n.replace(/[^a-z0-9 ]/g,' ')+' ').includes(' '+norm(v)+' '));
  let person=matches[0];
  if(!person){let first=n.match(/^[a-z]+/)?.[0];if(first&&firstCounts.get(first)===1)person=nameList.find(v=>norm(v).split(' ')[0]===first);}
  if(!person){if(/\b(?:gol|asist|mac puani|yenen gol)\b/.test(n))rows.push({__error:'Oyuncu adı tanınmadı: '+line});continue;}
  let t=n,vals={};
  function number(label){let a=t.match(new RegExp('(?:^|\\s)(\\d+(?:[.,]\\d+)?)\\s*(?:'+label+')(?:\\s|$|[.,;])'));if(a)return Number(a[1].replace(',','.'));let b=t.match(new RegExp('(?:^|\\s)(?:'+label+')\\s*[:=]\\s*(\\d+(?:[.,]\\d+)?)'));return b?Number(b[1].replace(',','.')):null;}
  let conceded=number('yenen gol|yedigi gol|gol yedi');if(conceded!=null){vals.goals_conceded=conceded;t=t.replace(/\b\d+\s*(?:yenen gol|yedigi gol|gol yedi)\b/g,' ');}
  for(let [key,pattern] of [['goals','gol'],['assists','asist'],['matches','mac(?! puani)'],['points','mac puani'],['manager_rating','yonetici puani']]){let v=number(pattern);if(v!=null)vals[key]=v;}
  if(!Object.keys(vals).length)continue;
  if(date&&opponent){delete vals.matches;delete vals.manager_rating;rows.push({player_name:person,season,match_date:date,opponent,...vals});}
  else {delete vals.points;rows.push({player_name:person,season,...vals});}
 }
 if(date&&opponent){
  let a=norm(raw).match(/\b(?:mksk|bizim skor)\s*[:=]\s*(\d+)/),b=norm(raw).match(/\brakip(?: skoru?)?\s*[:=]\s*(\d+)/);
  if(a&&b)rows.unshift({season,match_date:date,opponent,our_score:Number(a[1]),opponent_score:Number(b[1])});
 }
 return rows;
}
export function openDataControl({db,season,can,owner,openCorrection}){
 if(!db||!owner())return;
 let old=document.getElementById('mksk-data-control');if(old){old.shadowRoot.querySelector('dialog').focus();return;}
 const host=document.createElement('div');host.id='mksk-data-control';document.body.append(host);
 const root=host.attachShadow({mode:'open'});
 root.innerHTML='<style> dialog{border:0;padding:0;width:min(760px,calc(100vw - 20px));max-width:none;max-height:calc(100dvh - 20px);border-radius:16px;background:#f4f8fb;color:#17344d;box-shadow:0 15px 70px #102b4c60;font:15px/1.45 system-ui,sans-serif;overflow:auto;overscroll-behavior:contain}dialog::backdrop{background:#10243a99} *{box-sizing:border-box;min-width:0}header{position:sticky;top:0;z-index:2;background:#173756;color:white;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:12px}h2,h3,p{margin:0}h2{font-size:18px}h3{font-size:16px}main{padding:10px;display:grid;gap:10px}section{padding:10px;background:white;border:1px solid #c8d9e4;border-radius:12px;display:grid;gap:8px}button,select,textarea,input{font:inherit;max-width:100%}button{border:1px solid #9cb9ca;background:#e8f1f6;color:#173756;border-radius:9px;padding:8px 10px;font-weight:650;cursor:pointer;white-space:normal;overflow-wrap:anywhere}.primary{background:#087e83;color:white;border-color:#087e83}button:disabled{opacity:.5}header button{color:white;background:#30516e}select,textarea,input[type=file]{width:100%;border:1px solid #9cb9ca;border-radius:8px;padding:8px;background:white;color:#17344d}textarea{resize:vertical;min-height:100px}label{font-weight:650;display:grid;gap:4px}.row{display:flex;flex-wrap:wrap;gap:6px}.row>*{flex:1 1 110px}.muted,small{color:#4c6478;font-size:12px;overflow-wrap:anywhere}.pill{font-size:12px;font-weight:700;border-radius:20px;padding:3px 8px;display:inline-block;background:#e4eef5}.ok{background:#d9f0e6;color:#195c40}.diff{background:#ffebcb;color:#794300}.missing,.error{background:#fce1e2;color:#862d37}.result{border:1px solid #c8d9e4;border-radius:10px;padding:9px;display:grid;gap:5px;overflow-wrap:anywhere}.change{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;font-size:12px;background:#edf3f8;padding:5px;border-radius:6px}.stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px}.stats div{padding:6px 2px;border-radius:7px;text-align:center;font-size:11px;overflow-wrap:anywhere}.stats b{display:block;font-size:17px}[hidden]{display:none!important}@media(max-width:400px){main,section{padding:7px}h2{font-size:15px}button{font-size:13px}}</style><dialog><header><h2>VERİ KONTROL MERKEZİ</h2><button id="close">Kapat ×</button></header><main><section><h3>Sistem kontrolü</h3><p class="muted">Seçili sezonun kayıtlarını tarar. Verileri değiştirmez.</p><button class="primary" id="scan">Sistemi tara</button></section><section><h3>Listeyle karşılaştır</h3><label>Veri bölümü<select id="category"></select></label><p class="muted" id="fields"></p><label>CSV, TSV veya JSON<input id="file" type="file" accept=".csv,.tsv,.json,.txt"></label><label>Listeyi yapıştır<textarea id="input" placeholder="oyuncu_adi;sezon;gol;asist"></textarea></label><label style="display:flex;align-items:center;gap:8px"><input type="checkbox" id="complete"> Listem tam, yalnız sistemde olanları da göster</label><div class="row"><button class="primary" id="compare">Karşılaştır</button><button id="template">Boş şablon indir</button></div><small>Dosya bu ekranda okunur. Karşılaştırma kayıt değiştirmez.</small></section><section id="results" hidden><h3>Sonuçlar</h3><div class="stats" id="counts"></div><label>Filtre<select id="filter"><option value="">Tümü</option><option value="diff">Fark / uyarı</option><option value="missing">Eksik</option><option value="ok">Eşleşti</option><option value="error">Hata</option></select></label><div id="list" style="display:grid;gap:7px"></div><button id="more" hidden>Daha fazla göster</button></section><section id="preview" hidden></section><p id="status" role="status" class="muted"></p></main></dialog>';
 const q=id=>root.getElementById(id),status=t=>q('status').textContent=t,allowed=s=>s[3]==='OWNER'?owner():can(s[3]),available=specs.filter(allowed);
 let results=[],limit=40,busy=false,names=new Map(),activeIds=new Set(),inactiveNames=new Set();
 q('category').innerHTML='<option value="auto">Otomatik tanı</option>'+available.map(s=>'<option value="'+s[0]+'">'+esc(s[1])+'</option>').join('');
 const selected=()=>available.find(s=>s[0]===q('category').value);
 function describe(){let s=selected();q('fields').textContent=q('category').value==='auto'?'Oyuncu, sezon istatistiği ve maç listelerini otomatik tanır. Belirsizse bölüm seçmeni ister.':s?'Eşleştirme: '+s[4]+' · Alanlar: '+Object.keys(fields(s)).join(', '):'Yetkili bölüm yok.';}
 q('category').onchange=describe;describe();
 async function fetchAll(table,cols,filter){let rows=[];for(let start=0;;start+=500){let query=db.from(table).select(cols);if(filter)query=query.eq(filter[0],filter[1]);let r=await query.range(start,start+499);if(r.error)throw Error(r.error.message);rows.push(...(r.data||[]));if((r.data||[]).length<500)break;if(start>=99500)throw Error('Kayıt sınırına ulaşıldı.');}return rows;}
 async function load(s){if(!allowed(s))throw Error('Erişim izni yok.');let f=Object.keys(fields(s)),cols=f.filter(x=>x!=='player_name');if(f.includes('player_name'))cols.push('player_id');if(s[0]==='oyuncular')cols.push('id','archived_at');let rows=[];for(let offset=0;;offset+=500){let r=await db.rpc('club_data_control_rows',{p_section:s[0],p_season:season(),p_offset:offset,p_limit:500});if(r.error)throw Error(r.error.message);let page=r.data||[];if(!Array.isArray(page))throw Error('Beklenmeyen kayıt yanıtı.');rows.push(...page);if(page.length<500)break;if(offset>=99500)throw Error('Kayıt sınırına ulaşıldı.');}return rows.map(r=>({...r,player_name:names.get(r.player_id)||null}));}
 async function loadNames(){let p=[];for(let offset=0;;offset+=500){let r=await db.rpc('club_data_control_rows',{p_section:'oyuncular',p_season:season(),p_offset:offset,p_limit:500});if(r.error)throw Error(r.error.message);let page=r.data||[];p.push(...page);if(page.length<500)break;if(offset>=99500)throw Error('Oyuncu sınırına ulaşıldı.');}names=new Map(p.map(x=>[x.id,x.full_name]));activeIds=new Set(p.filter(x=>!x.archived_at&&!x.team_left_on).map(x=>x.id));let activeNames=new Set(p.filter(x=>activeIds.has(x.id)).map(x=>norm(x.full_name)));inactiveNames=new Set(p.filter(x=>!activeIds.has(x.id)&&!activeNames.has(norm(x.full_name))).map(x=>norm(x.full_name)));}
 const key=(r,s)=>s[4].split(' ').map(k=>norm(r[k])).join('|');
 const valid=(r,s)=>s[4].split(' ').every(k=>r[k]!=null&&String(r[k]).trim()!=='');
 const title=(r,s)=>s[4].split(' ').map(k=>fmt(r[k])).join(' · ');
 function draw(){
  q('results').hidden=false;
  q('counts').innerHTML=[['ok','Eşleşti'],['diff','Fark'],['missing','Eksik'],['error','Hata']].map(([k,l])=>'<div class="'+k+'"><b>'+results.filter(x=>x.kind===k).length+'</b>'+l+'</div>').join('');
  let list=results.filter(x=>!q('filter').value||x.kind===q('filter').value);
  q('list').innerHTML=list.slice(0,limit).map((x,i)=>'<article class="result"><span class="pill '+x.kind+'">'+({ok:'EŞLEŞTİ',diff:'FARK / UYARI',missing:'EKSİK',error:'HATA'}[x.kind])+'</span><strong>'+esc(x.title)+'</strong><small>'+esc(x.category)+'</small>'+(x.changes||[]).map(c=>'<div class="change"><b>'+esc(c.field)+'</b><span>Sistem<br>'+esc(fmt(c.old))+'</span><span>Liste<br>'+esc(fmt(c.next))+'</span></div>').join('')+(x.note?'<p>'+esc(x.note)+'</p>':'')+(x.edit?'<div class="row"><button data-edit="'+i+'">İlgili ekranı aç</button>'+(x.domain==='istatistik'&&x.changes?.some(c=>['matches','goals','assists','manager_rating'].includes(c.field))?'<button data-apply="'+i+'">Düzeltmeyi incele</button>':'')+'</div>':'')+'</article>').join('')||'<p>Bu filtrede kayıt yok.</p>';
  q('more').hidden=list.length<=limit;q('list').querySelectorAll('[data-apply]').forEach(b=>b.onclick=()=>previewChange(list[Number(b.dataset.apply)]));q('list').querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>{let x=list[Number(b.dataset.edit)];if(x){root.querySelector('dialog').close();openCorrection?.(x.domain,x.row);}});
 }
 function previewChange(x){
  if(!x||x.domain!=='istatistik'||!can('statistics'))return;
  const permitted=['matches','goals','assists','manager_rating'],changes=x.changes.filter(c=>permitted.includes(c.field));
  const box=q('preview');box.hidden=false;
  box.innerHTML='<h3>Değişiklik önizlemesi</h3><p>'+esc(x.title)+'</p><p class="muted">Uygulanacak alanları seç. Diğer değerler korunur.</p>'+changes.map((c,i)=>'<label style="display:flex;align-items:center;gap:8px;overflow-wrap:anywhere"><input type="checkbox" data-field="'+i+'">'+esc(c.field)+' · '+esc(fmt(c.old))+' → '+esc(fmt(c.next))+'</label>').join('')+'<div class="row"><button class="primary" id="save">Seçilenleri kaydet</button><button id="cancel">Vazgeç</button></div><p id="save-status" role="status"></p>';
  q('cancel').onclick=()=>box.hidden=true;
  q('save').onclick=async()=>{
   let chosen=[...box.querySelectorAll('[data-field]:checked')].map(b=>changes[Number(b.dataset.field)]);
   if(!chosen.length){q('save-status').textContent='En az bir alan seç.';return;}
   let before={matches:x.row.matches??0,goals:x.row.goals??0,assists:x.row.assists??0,manager_rating:x.row.manager_rating??null},after={...before};
   for(let c of chosen){if(c.next==null&&c.field!=='manager_rating'){q('save-status').textContent='Maç, gol ve asist boş bırakılamaz.';return;}if(c.next!=null&&(c.next<0||(c.field==='manager_rating'?c.next>10||Math.abs(c.next*10-Math.round(c.next*10))>1e-8:!Number.isInteger(c.next)))){q('save-status').textContent='Sayıları kontrol et.';return;}after[c.field]=c.next;}
   if(!confirm('Seçilen istatistik değişiklikleri kaydedilsin mi?'))return;
   q('save').disabled=true;
   try{let r=await db.rpc('club_bulk_statistics',{p_season:season(),p_rows:[{player_id:x.row.player_id,before,after}]});if(r.error)throw Error(r.error.message);box.hidden=true;status('Kaydedildi. Güncel sonuç için yeniden karşılaştır.');results=results.filter(y=>y!==x);draw();}catch(e){q('save-status').textContent='Kaydedilemedi: '+e.message;}finally{q('save').disabled=false;}
  };
  box.scrollIntoView({block:'start'});
 }
 function finish(r){results=r;limit=40;q('filter').value='';draw();status(r.length+' sonuç.');q('results').scrollIntoView({block:'start'});}
 async function run(fn){if(busy)return;busy=true;q('scan').disabled=q('compare').disabled=true;status('Kontrol ediliyor…');try{await loadNames();await fn();}catch(e){status('Tamamlanamadı: '+(e.message||e));}finally{busy=false;q('scan').disabled=q('compare').disabled=false;}}
 q('filter').onchange=()=>{limit=40;draw();};q('more').onclick=()=>{limit+=40;draw();};
 q('file').onchange=async()=>{let f=q('file').files[0];if(!f)return;if(f.size>5000000){status('Dosya 5 MB sınırını aşıyor.');return;}try{q('input').value=await f.text();status('Dosya hazır. Bölümü seçip karşılaştır.');}catch{status('Dosya okunamadı.');}};
 q('template').onclick=()=>{let s=selected()||available.find(x=>x[0]==='istatistik');if(!s)return;let url=URL.createObjectURL(new Blob(['\uFEFF'+Object.keys(fields(s)).join(';')+'\n'],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download='MKSK-'+s[0]+'-sablon.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};

 q('compare').onclick=()=>run(async()=>{
  let raw=q('input').value.trim(),manual=selected(),groups=new Map(),errors=[];
  if(!raw)throw Error('Önce listeyi gir.');if(raw.length>5000000)throw Error('Liste çok büyük.');
  function add(spec,row,i){if(!spec){errors.push({kind:'error',title:'Satır '+(i+1),category:'Otomatik tanıma',note:'Tür belirsiz. Bölümü elle seçerek tekrar dene.'});return;}if(!groups.has(spec[0]))groups.set(spec[0],{spec,rows:[]});groups.get(spec[0]).rows.push(row);}
  let data,structured=false;
  if(/^[\[{]/.test(raw)){data=JSON.parse(raw);if(!Array.isArray(data)){let named=available.find(s=>s[0]===data.category);if(named&&!manual){manual=named;}data=data.rows??(manual&&data[manual[0]]);}structured=true;}
  else {
   let first=raw.split(/\r?\n/)[0],parts=first.includes('|')?first.split('|').map(x=>x.trim()).filter(Boolean):first.split(/[\t;,]/);
   structured=parts.length>1&&parts.filter(k=>aliases[ident(k)]||available.some(s=>Object.keys(fields(s)).includes(canon(k)))).length>=2;
   data=structured?parseCSV(raw):parseMessage(raw,names,season());
   if(!structured&&!data.length)throw Error('İsim ve değerler tanınamadı. Örnek: İHSAN KOCAOĞLU 5 gol 2 asist. Belirsiz listelerde bölümü seçebilirsin.');
  }
  if(!Array.isArray(data)||!data.length||data.length>10000)throw Error('1–10.000 satır gerekli.');
  data.forEach((row,i)=>{
   if(!row||typeof row!=='object'||Array.isArray(row)){errors.push({kind:'error',title:'Satır '+(i+1),category:'Liste',note:'Satır nesne olmalı.'});return;}
   if(row.__error){errors.push({kind:'error',title:'Satır '+(i+1),category:'Otomatik tanıma',note:row.__error});return;}
   let spec=manual||detectSpec(row,available);
   if(spec){row={...row};if(Object.keys(fields(spec)).includes('season')&&!Object.keys(row).some(k=>canon(k)==='season'))row.season=season();
    if(spec[0]==='istatistik'&&row.full_name&&!row.player_name){row.player_name=row.full_name;delete row.full_name;}}
   add(spec,row,i);
  });
  let all=[...errors];
  for(let {spec:s,rows:data} of groups.values()){
   let system=await load(s),index=new Map(),seen=new Map(),out=[],f=fields(s);
   system.forEach(r=>{let k=key(r,s);index.set(k,[...(index.get(k)||[]),r]);});
   let parsed=data.map((r,i)=>{try{let z={};for(let [k,v] of Object.entries(r)){let a=canon(k);if(a==='player_name'&&s[0]==='oyuncular')a='full_name';if(f[a])z[a]=value(v,f[a]);}if(!valid(z,s))throw Error('Eşleştirme alanları eksik: '+s[4]);return {z,i};}catch(e){return {error:e.message,i};}});
   parsed.forEach(x=>{if(x.z){let k=key(x.z,s);seen.set(k,(seen.get(k)||0)+1);}});
   let external=new Set();
   for(let x of parsed){if(x.error){out.push({kind:'error',title:'Satır '+(x.i+1),category:s[1],note:x.error});continue;}
    let z=x.z,k=key(z,s),matches=index.get(k)||[],label=title(z,s);external.add(k);
    if(seen.get(k)>1||matches.length>1){out.push({kind:'error',title:label,category:s[1],note:'Tekrarlanan eşleştirme anahtarı.'});continue;}
    if(!matches.length){out.push({kind:'missing',title:label,category:s[1],note:'Dış listede var, sistemde eşleşme yok.'});continue;}
    let row=matches[0],changes=[];
    for(let [k,v] of Object.entries(z)){let ov;try{ov=value(row[k],f[k]);}catch{ov=row[k];}if(f[k]==='j'?JSON.stringify(ov)!==JSON.stringify(v):f[k]==='t'?norm(ov)!==norm(v):ov!==v)changes.push({field:k,old:ov,next:v});}
    out.push({kind:changes.length?'diff':'ok',title:label,category:s[1],changes,domain:s[0],row,edit:changes.length>0});
   }
   if(q('complete').checked)for(let [k,rows] of index)if(!external.has(k)&&rows.length===1){let r=rows[0];out.push({kind:'missing',title:title(r,s),category:s[1],note:'Sistemde var, tam listede yok.',domain:s[0],row:r,edit:true});}
   all.push(...out);
  }
  finish(all);status((manual?'Seçilen bölüm: ':'Otomatik tanınan: ')+[...groups.values()].map(g=>g.spec[1]).join(', ')+' · '+all.length+' sonuç. Kayıt değiştirilmedi.');
 });
 q('scan').onclick=()=>run(async()=>{
  let out=[],fail=[];
  let checked=0;const loaded=new Map();
  for(let spec of available){status('Bölümler taranıyor · '+(++checked)+' / '+available.length);try{let rows=(await load(spec)).filter(r=>{if(spec[0]==='oyuncular')return activeIds.has(r.id);if(r.player_id&&!activeIds.has(r.player_id)&&names.has(r.player_id))return false;if(spec[0]==='izinler'&&inactiveNames.has(norm(r.person_name)))return false;if(spec[0]==='maclar'&&r.cancelled_at)return false;return true;});loaded.set(spec[0],rows);const scanKey=r=>key(r,spec)+(spec[0]==='gorevler'?'|'+norm(r.assignee):'');let seen=new Map();for(let r of rows){if(!valid(r,spec))continue;let k=scanKey(r);seen.set(k,(seen.get(k)||0)+1);}for(let [k,n] of seen)if(n>1){let row=rows.find(r=>scanKey(r)===k);let title=spec[0]==='gorevler'?[row.title,row.due_on,row.assignee_name||'Yönetici',row.area].filter(Boolean).join(' · '):k.replaceAll('|',' · ');out.push({kind:'diff',title,category:spec[1],note:n+' kayıt aynı eşleştirme anahtarını kullanıyor. Kayıtları incele.'});}}catch(e){fail.push(spec[1]+': '+e.message);}}
  async function get(id){let s=specs.find(x=>x[0]===id);if(!allowed(s))return [];return loaded.get(id)||[];}
  let matches=await get('maclar'),stats=await get('istatistik'),hist=await get('mac_oyunculari'),pens=await get('cezalar'),leaves=await get('izinler');
  const add=(kind,title,category,note,domain,row)=>out.push({kind,title,category,note,domain,row,edit:!!domain});
  for(let r of pens)if(r.total_matches<0||r.served_matches<0||r.served_matches>r.total_matches)add('diff',r.player_name||'Ceza','Cezalar','Ceza süresi ile çekilen maç sayısını kontrol et.','cezalar',r);
  for(let r of leaves)if(r.starts_on&&r.ends_on&&r.starts_on>r.ends_on)add('diff',r.person_name,'İzinler','Bitiş tarihi başlangıçtan önce.','izinler',r);
  for(let r of matches)if(r.our_score==null||r.opponent_score==null||r.our_score<0||r.opponent_score<0)add('diff',r.opponent,'Maç sonuçları','Skor eksik veya geçersiz.','maclar',r);
  for(let r of stats){
   if([r.matches,r.goals,r.assists].some(v=>v!=null&&v<0))add('diff',r.player_name,'Sezon istatistikleri','Negatif değer var.','istatistik',r);
   let h=hist.filter(x=>x.player_id===r.player_id&&!x.cancelled);
   if(h.length&&r.matches!==h.length)add('diff',r.player_name,'Maç geçmişi / sezon','Sezon maç sayısı '+r.matches+', tarihli kayıt '+h.length+'. Toplu geçmiş kayıtları varsa fark normal olabilir.','istatistik',r);
   if(h.length)for(let f of ['goals','assists','goals_conceded']){let sum=h.reduce((a,x)=>a+Number(x[f]||0),0);if(Number(r[f]||0)!==sum)add('diff',r.player_name,'Maç geçmişi / sezon',f+' · Sezon '+fmt(r[f])+', tarihli kayıtlar '+sum+'. Geçmiş toplu kayıtları kontrol et.','istatistik',r);}
  }
  for(let r of hist)if(!r.cancelled&&r.points!=null&&(r.points<0||r.points>10))add('diff',r.player_name,'Maç geçmişi','Puan 0–10 dışında.','mac_oyunculari',r);
  if(allowed(specs.find(x=>x[0]==='maclar'))){try{
   let cards=await fetchAll('club_match_entries','match_date,opponent,our_score,player_entries,cancelled_at',['season',season()]);
   for(let c of cards){if(c.cancelled_at||!Array.isArray(c.player_entries)||!c.player_entries.length||c.our_score==null)continue;
    let sum=c.player_entries.reduce((n,p)=>n+Number(p.goals||0),0);
    if(sum!==Number(c.our_score))add('diff',c.opponent+' · '+c.match_date,'Skor / gol dağılımı','Takım skoru '+c.our_score+', oyuncu golleri toplamı '+sum+'. Kendi kalesine gol veya eksik giriş olabilir.','maclar',c);
   }
  }catch(e){fail.push('Maç gol dağılımı: '+e.message);}}
  fail.forEach(e=>add('error','Okunamadı','Erişim / bağlantı',e));
  if(!out.length)out.push({kind:'ok',title:'Belirgin uyumsuzluk bulunmadı',category:'Sistem kontrolü',note:'Bu tarama tüm geçmiş kayıtların eksiksiz olduğunu doğrulamaz.'});
  finish(out);
 });
 const dialog=root.querySelector('dialog');q('close').onclick=()=>dialog.close();dialog.addEventListener('close',()=>host.remove(),{once:true});dialog.showModal();
}
