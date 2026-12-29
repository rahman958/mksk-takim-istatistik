const norm=s=>String(s??'').toLocaleLowerCase('tr-TR').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i').replace(/[^a-z0-9]+/g,' ').trim();
export function matchTextPlayer(name,players){
 const key=norm(name),tokens=key.split(' ').filter(Boolean);if(!key)return [];
 const exact=players.filter(p=>norm(p.full_name)===key);if(exact.length)return exact;
 return players.filter(p=>{const words=norm(p.full_name).split(' ');return tokens.every(t=>words.includes(t));});
}
export function parseMatchText(text,players,choices={}){
 const result={meta:{},entries:[],issues:[],allAward:false};const byId=new Map();
 const issue=s=>result.issues.push(s);let section='';const seen=new Set();
 function entry(name,key,value){name=name.replace(/^[\s:*•,;\-]+|[\s:*•,;\-]+$/g,'').trim();if(!name)return;
  const matches=matchTextPlayer(name,players),chosen=choices[name],p=chosen?players.find(p=>p.id===chosen):matches.length===1?matches[0]:null;
  if(!p){result.issues.push({name,candidates:matches,message:matches.length?'Birden fazla oyuncu eşleşiyor':'Oyuncu bulunamadı'});return;}
  if(!byId.has(p.id))byId.set(p.id,{player_id:p.id,name:p.full_name});const e=byId.get(p.id);
  if(key){const token=p.id+':'+key;if(seen.has(token)){issue(p.full_name+' · '+key+' birden fazla yazılmış; kontrol et.');return;}seen.add(token);const n=Number(String(value).replace(',','.'));if(!Number.isFinite(n)||n<0||n>(key==='points'?10:200)||!Number.isInteger(n)){issue(p.full_name+' · geçersiz değer: '+value+' (tam sayı gir)');return;}e[key]=n;}
 }
 for(let raw of String(text).replace(/\\\r?\n/g,'\n').split(/\r?\n/)){
  let line=raw.replace(/[*_]/g,'').trim();if(!line)continue;
  const isoDate=line.match(/\b(20\d{2})-(\d{2})-(\d{2})\b/);if(isoDate){const dt=new Date(isoDate[0]+'T12:00:00Z');if(Number.isFinite(dt.getTime())&&dt.toISOString().slice(0,10)===isoDate[0])result.meta.date=isoDate[0];else issue('Tarih geçersiz: '+isoDate[0]);line=line.replace(isoDate[0],'').trim();}
  const date=line.match(/\b(\d{1,2})[./](\d{1,2})[./](20\d{2})\b/);if(date){const [,d,m,y]=date,iso=y+'-'+m.padStart(2,'0')+'-'+d.padStart(2,'0');const dt=new Date(iso+'T12:00:00Z');if(Number.isFinite(dt.getTime())&&dt.toISOString().slice(0,10)===iso)result.meta.date=iso;else issue('Tarih geçersiz: '+date[0]);line=line.replace(date[0],'').trim();}
  const time=line.match(/\b([01]?\d|2[0-3])[:.]([0-5]\d)(?:\s*[-–]\s*(?:[01]?\d|2[0-3])[:.][0-5]\d)?\b/);if(time){result.meta.time=time[1].padStart(2,'0')+':'+time[2];line=line.replace(time[0],'').trim();}
  line=line.replace(/^(?:TAR[İI]H|SAAT)\s*:\s*/i,'').replace(/^[\s·|,;–-]+|[\s·|,;–-]+$/g,'').trim();
  if(!line||/^(?:TAR[İI]H|SAAT)\s*:?$/i.test(line))continue;
  if(/^SAHA\s*:/i.test(line))continue;
  const both=line.match(/^MKSK\s*:?\s*(\d{1,3})\s*[-–:]\s*(\d{1,3})(?:\s+(.+))?$/i);if(both){result.meta.our=Number(both[1]);result.meta.against=Number(both[2]);if(both[3])result.meta.opponent=both[3].trim();continue;}
  // Accept a named opponent on its own line or both team scores on one line.
  const namedBoth=line.match(/^MKSK\s*:?\s*(\d{1,3})\s+([^\d:]+?)\s*:?\s*(\d{1,3})\s*$/i);
  if(namedBoth&&!section){result.meta.our=Number(namedBoth[1]);result.meta.opponent=namedBoth[2].trim();result.meta.against=Number(namedBoth[3]);continue;}
  if(!section&&result.meta.our!=null&&result.meta.against==null){
   const named=line.match(/^([^\d:]+?)\s*:\s*(\d{1,3})\s*$/)||line.match(/^([^\d:]+?)\s+(\d{1,3})\s*$/);
   if(named){result.meta.against=Number(named[2]);if(!/^RAK[İI]P$/i.test(named[1].trim()))result.meta.opponent=named[1].trim();continue;}
  }
  const score=line.match(/^(MKSK|RAK[İI]P)\s*:\s*(\d{1,3})\s*$/i);if(score){result.meta[norm(score[1])==='mksk'?'our':'against']=Number(score[2]);continue;}
  const opponent=line.match(/^RAK[İI]P(?:\s+ADI)?\s*:\s*(.+)$/i);if(opponent){result.meta.opponent=opponent[1].trim();continue;}
  const header=norm(line).match(/^(gollerimiz|goller|gol|asistlerimiz|asistler|asist|puanlar|puan|yenilen goller|yenilen gol|kaleci|macin adami|oynayanlar|kadro)(?:\s+(.*))?$/);
  if(header){const h=header[1];section=h.startsWith('gol')?'goals':h.startsWith('asist')?'assists':h.startsWith('puan')?'points':h==='macin adami'?'award':h==='kadro'||h==='oynayanlar'?'roster':'goals_conceded';const rawHeader=line.match(/^[^:]+:\s*/);if(rawHeader)line=line.slice(rawHeader[0].length).trim();else for(let n=0;n<h.split(' ').length;n++)line=line.replace(/^\S+\s*/,'').trim();if(!line)continue;}
  if(section==='award'&&/^(tum takim(?: oyunculari)?|herkes)$/.test(norm(line))){result.allAward=true;continue;}
  if(section==='award'||section==='roster'){for(const name of line.split(/[,;]+/))entry(name,section==='award'?'man_of_match':null,1);continue;}
  // WhatsApp: NAME 5 P 9 (goals/assists and match rating).
  if(section==='goals'||section==='assists'){
   const inline=line.match(/^(.+?)\s*[:=]?\s+(\d+)\s+P(?:UAN)?\s*[:=]?\s*(-?\d+(?:[.,]\d+)?)\s*$/i);
   if(inline){entry(inline[1],section,inline[2]);entry(inline[1],'points',inline[3]);continue;}
  }
  if(['goals','assists','points','goals_conceded'].includes(section)){
   const regex=/(.+?)\s*[:=]?\s+(-?\d+(?:[.,]\d+)?)\s*(?:[,;]|$|(?=[A-Za-zÇĞİÖŞÜçğıöşü]))/g;let m,found=false,last=0;
   while((m=regex.exec(line))){found=true;entry(m[1],section,m[2]);last=regex.lastIndex;}
   if(!found||line.slice(last).trim())issue('Okunamadı: '+line);continue;
  }
  if(!/^(mksk.*hafta.*(?:mac skoru)?|mac skoru|tarih|saat)\s*:?$/.test(norm(line)))issue('Okunamadı: '+line);
 }
 result.entries=[...byId.values()];for(const k of ['our','against'])if(result.meta[k]>200){issue('Skor 0–200 arasında olmalı.');delete result.meta[k];}
 return result;
}

export function mountMatchText({form,players,addPlayers,syncKeeper,esc}){
 const panel=document.createElement('details');panel.className='mcc-text-import';panel.innerHTML='<summary>MAÇ METNİNİ YAPIŞTIR</summary><p>WhatsApp maç notunu buraya yapıştır. Yalnız açıkça yazılan bilgiler taslağa aktarılır. Eksik bilgiler tahmin edilmez; mevcut elle giriş devam eder.</p><label>MAÇ NOTU<textarea rows="9" maxlength="16000" placeholder="29.11.2026 21:15&#10;MKSK 20–6 Beylerbeyi SK&#10;Goller: İhsan Kocaoğlu 5 P 9&#10;Asistler: Safi Ahmet 7&#10;Puanlar: Nadim Fazlı 8&#10;Maçın adamı: Tüm takım"></textarea></label><button type="button" data-text-read>METNİ KONTROL ET</button><div class="mcc-text-preview" aria-live="polite"></div><button type="button" data-text-apply hidden>BİLGİLERİ TASLAĞA AKTAR</button><p class="mcc-text-status" role="status"></p>';
 form.prepend(panel);const input=panel.querySelector('textarea'),preview=panel.querySelector('.mcc-text-preview'),apply=panel.querySelector('[data-text-apply]'),status=panel.querySelector('.mcc-text-status');let parsed=null,choices={};
 const current=()=>[...form.querySelectorAll('.mcc-player.selected')];
 function read(){parsed=parseMatchText(input.value,players,choices);status.textContent='';apply.hidden=!input.value.trim();
  const m=parsed.meta,issues=parsed.issues.map(x=>typeof x==='string'?'<li>'+esc(x)+'</li>':'<li>'+esc(x.name)+' · '+esc(x.message)+'<label>DOĞRU OYUNCUYU SEÇ<select data-name="'+esc(x.name)+'"><option value="">Elle kontrol edeceğim</option>'+players.map(p=>'<option value="'+esc(p.id)+'">'+esc(p.full_name)+'</option>').join('')+'</select></label></li>').join('');
  const our=m.our??Number(form.elements.our.value),against=m.against??Number(form.elements.against.value),scoreKnown=m.our!=null&&m.against!=null;
  preview.innerHTML='<p><strong>'+esc(m.date||'Tarih metinde yok')+' · '+esc(m.opponent||form.elements.opponent.value||'Rakip adı eksik')+'</strong></p><p>'+ (scoreKnown?'SKOR '+our+'–'+against+' · '+(our>against?'GALİBİYET':our<against?'MAĞLUBİYET':'BERABERLİK'):'Skor eksik; elle tamamla.')+'</p><ul>'+parsed.entries.map(e=>'<li>'+esc(e.name)+' · '+Object.entries(e).filter(([k])=>!['name','player_id'].includes(k)).map(([k,v])=>esc(({goals:'Gol',assists:'Asist',points:'Puan',goals_conceded:'Yenilen gol',man_of_match:'Maçın adamı'})[k])+': '+v).join(' · ')+'</li>').join('')+'</ul>'+(parsed.allAward?'<p>TÜM TAKIM: yalnız taslakta OYNADI seçili oyuncular ödüllendirilecek.</p>':'')+(issues?'<strong>KONTROL GEREKİYOR</strong><ul>'+issues+'</ul>':'')+'<p>Metinde bulunmayan sıfır gollü oyuncuları kadrodan veya elle ekle. Puanı yazılmayan oyuncuya puan verilmez.</p>';
  const total=parsed.entries.reduce((n,e)=>n+(e.goals||0),0);if(m.our!=null&&total!==m.our){const p=document.createElement('p');p.textContent='Metindeki oyuncu golleri '+total+' · takım skoru '+m.our+'. Farkı kaydetmeden önce kontrol et.';preview.append(p);}
 }
 panel.querySelector('[data-text-read]').onclick=read;input.oninput=()=>{parsed=null;choices={};apply.hidden=true;preview.replaceChildren();status.textContent='';};
 preview.onchange=e=>{if(e.target.matches('select[data-name]')){choices[e.target.dataset.name]=e.target.value;read();}};
 apply.onclick=()=>{if(!parsed)return;
  if(parsed.issues.length&&!confirm('Metinde çözülemeyen veya geçersiz bilgiler var. Bunlar aktarılmayacak; yalnız eşleşen alanlar gelecek. Eksikleri elle kontrol ederek devam etmek istiyor musun?'))return;
  if((form.dataset.matchDirty==='1'||form.querySelector('.mcc-player'))&&!confirm('Metindeki değerler mevcut taslaktaki aynı alanların üzerine yazılacak. Metinde olmayan bilgiler korunacak. Devam edilsin mi?'))return;
  const m=parsed.meta;for(const key of ['date','time','opponent','our','against'])if(m[key]!=null)form.elements[key].value=m[key];
  addPlayers(parsed.entries.map(e=>e.player_id));for(const e of parsed.entries){const row=[...form.querySelectorAll('.mcc-player')].find(r=>r.dataset.person===e.player_id);if(!row)continue;
   const played=row.querySelector('.mcc-played input');played.checked=true;played.dispatchEvent(new Event('change',{bubbles:true}));
   for(const key of ['goals','assists','points','goals_conceded'])if(e[key]!=null)row.querySelector('[data-field="'+key+'"]').value=e[key];
   if(e.goals_conceded>0){row.querySelector('[data-match-keeper]').checked=true;syncKeeper(row);}
   if(e.man_of_match){const b=row.querySelector('.mcc-award');if(b.getAttribute('aria-pressed')!=='true')b.click();}
  }
  if(parsed.allAward)for(const row of current()){const b=row.querySelector('.mcc-award');if(b.getAttribute('aria-pressed')!=='true')b.click();}
  form.dataset.matchDirty='1';form.dispatchEvent(new Event('input',{bubbles:true}));status.textContent='Taslağa aktarıldı; HENÜZ KAYDEDİLMEDİ. Eksikleri elle tamamla, oynayanların tümünü kontrol et ve Kaydetmeden Önce Kontrol düğmesini kullan.';apply.hidden=true;parsed=null;
 };
}