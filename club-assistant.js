export function installClubAssistant(options){
 if(document.getElementById('mksk-assistant-launch'))return;
 const norm=s=>String(s||'').toLocaleLowerCase('tr-TR').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i').replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
 const stop=new Set(['ac','acar','misin','mison','musun','lutfen','bana','goster','gosterir','gosterirsen','git','gir','girmek','ekle','sil','duzenle','degistir','yap','ile','ve','icin','bir','su','bu','bolum','bolumu','ekrani','ekranini','istiyorum','ne','nasil']);
 const aliases=[['genel rapor','rapor analiz'],['puantaj','katilim'],['canli mac','canli takip'],['kadro olustur','ilk kadro'],['transfer girisi','oyuncu ekle'],['gorev ver','yonetici gorev'],['izinler','izinli oyuncular'],['kendi raporum','istatistiklerim oyuncu raporu'],['mesajlarim','mesajlar'],['veri girisi','mac isle gol asist puan']];
 const style=document.createElement('style');style.textContent=`.mksk-header-tools{display:flex!important;align-items:center!important;gap:7px!important;flex-wrap:wrap!important}.mksk-header-tools #club-clock time,.mksk-header-tools #club-clock small{display:none!important}.mksk-clock-short{font:700 12px system-ui;white-space:nowrap}.mksk-header-tools #mksk-assistant-launch{flex-shrink:0;white-space:nowrap}#mksk-assistant-launch{order:-10;background:#123f61!important;color:#fff!important;border:1px solid #2a8292!important;border-radius:11px;min-height:40px;padding:7px 12px;font:800 13px system-ui;white-space:nowrap;cursor:pointer}.mksk-header-tools #club-clock{min-height:0!important;padding:6px 10px!important;font-size:12px!important;line-height:1.25!important}.mksk-header-tools #club-clock *{font-size:inherit!important}.mksk-header-tools #club-clock small{font-size:9px!important}#mksk-assistant{box-sizing:border-box;width:min(520px,calc(100vw - 18px));max-height:90dvh;overflow:auto;border:1px solid #91afc5;border-radius:16px;background:#f2f6fa;color:#173957;padding:14px;font:14px/1.45 system-ui}#mksk-assistant::backdrop{background:#132b46a0}#mksk-assistant *{box-sizing:border-box;min-width:0;overflow-wrap:anywhere}#mksk-assistant header{display:flex;justify-content:space-between;align-items:center;background:#153957;color:white;padding:10px;border-radius:10px;gap:8px}#mksk-assistant h2{font-size:18px;margin:0;color:inherit}#mksk-assistant button{background:#176f78!important;color:white!important;border:0;border-radius:9px;padding:9px 12px;min-height:38px;font:700 13px system-ui;cursor:pointer}#mksk-assistant textarea{width:100%;padding:10px;border:1px solid #86a4bb;border-radius:9px;background:white;color:#173957;font:15px system-ui}#mksk-assistant form{display:grid;gap:8px;margin:12px 0}#mksk-assistant .as-actions{display:flex;gap:7px;flex-wrap:wrap}#mksk-assistant .as-results{display:grid;gap:6px}#mksk-assistant .as-results button{text-align:left;background:#e1edf3!important;color:#173957!important}#mksk-assistant .as-status{background:#e1edf3;padding:9px;border-radius:8px} @media(max-width:480px){.mksk-header-tools{gap:4px!important}#mksk-assistant-launch{font-size:11px;padding:5px 7px;min-height:32px}.mksk-header-tools #club-clock{font-size:10px!important;padding:4px 6px!important}.mksk-clock-short{font-size:10px!important}}`;document.head.append(style);
 const host=document.querySelector('.mksk-header-tools');if(!host)return;
 function compactClock(){const clock=document.getElementById('club-clock');if(!clock)return;let short=clock.querySelector('.mksk-clock-short');if(!short){short=document.createElement('span');short.className='mksk-clock-short';clock.append(short);}const parts=Object.fromEntries(new Intl.DateTimeFormat('tr-TR',{timeZone:'Europe/Istanbul',day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date()).map(x=>[x.type,x.value]));short.textContent=parts.day+'.'+parts.month+'.'+parts.year+' · '+parts.hour+':'+parts.minute;}compactClock();setInterval(compactClock,15000);
 const launch=document.createElement('button');launch.id='mksk-assistant-launch';launch.type='button';launch.textContent='✦ MKSK ASİSTAN';host.prepend(launch);
 const d=document.createElement('dialog');d.id='mksk-assistant';d.innerHTML='<header><h2>MKSK ASİSTAN</h2><button type="button" data-close>Kapat ×</button></header><p>Yaz veya mikrofonla söyle. Bölüm bulabilir veya maç metnini taslağa aktarabilirim.</p><form><textarea aria-label="Komut veya maç metni" rows="2" maxlength="16000" placeholder="Komut yaz veya WhatsApp maç metnini yapıştır" required></textarea><div class="as-actions"><button type="submit">GÖNDER</button><button type="button" data-match hidden>⚽ MAÇ METNİNİ İŞLE</button><button type="button" data-mic>🎙️ SESLİ KOMUT</button><button type="button" data-read>🔊 SESLİ OKU</button></div></form><p class="as-status" role="status">Hazırım. Hangi bölümü açalım?</p><div class="as-results"></div><p>Değişiklikler ilgili ekran üzerinden ve mevcut yetkilerinle yapılır.</p>';document.body.append(d);
 const q=s=>d.querySelector(s),input=q('textarea'),status=q('.as-status'),results=q('.as-results');let recognition=null;
 function answer(t){status.textContent=t;}
 q('[data-match]').hidden=!options.openMatchText;
 async function openMatchText(){
  const text=input.value.trim();if(!text){answer('Önce maç metnini yapıştır.');return;}
  if(!options.openMatchText)return;
  try{await options.openMatchText(text);d.close();}catch(e){answer(e.message||'Maç ekranı açılamadı.');}
 }
 q('[data-match]').onclick=openMatchText;
 async function search(){
  if(options.openMatchText&&/\bMKSK\s*:?\s*\d/i.test(input.value)&&/gol|skor|asist|puan/i.test(input.value)){answer('Maç metni bulundu. MAÇ METNİNİ İŞLE ile kontrol ekranını aç.');return;}
  const raw=norm(input.value);results.replaceChildren();if(!raw)return;
  if(/^(neler yapabilirsin|ne yapabilirsin|yardim|komutlar|yetkilerim)$/.test(raw)){
   answer('Yetkine açık bölümler aşağıda. Komut örnekleri: Görev ver: Yönetici | Başlık | Açıklama · Tebliğ gönder: Ad Soyad | Başlık | Metin · Yetki aç: Yönetici | Alan · Taktik oluştur: Plan adı | Talimatlar · Rapor paylaş: İstikrar | WhatsApp · Mesaj gönder: Ad Soyad | Metin · İzin ver: Ad Soyad | 2026-12-30 | 2027-01-02 | Açıklama · Ceza işle: Ad Soyad | 2 | Neden');
   const examples=[
    ['Tema uygula','Tema uygula: Canlı şerit'],['Menü rengi','Menü rengi: RAPORLAR VE ANALİZLER | Mor'],
    ['Menü sırala','Menü sırala: HIZLI İŞLEMLER | GENEL RAPOR, OYUNCU İŞLEMLERİ'],['Tema seçimleri','Tema seçimleri aç'],
    ['Oyuncu listesi','Oyuncu listesi görünümü: Durum etiketli liste'],
    ['Oyuncu ekle','Oyuncu ekle: Ad Soyad | 7 | OS | 2000-01-01 | 2026-12-30'],
    ['Oyuncu çıkar','Oyuncu çıkar: Ad Soyad'],['Davet oluştur','Davet oluştur: Ad Soyad'],
    ['Sezon istatistiği','İstatistik düzelt: Ad Soyad | Gol | 5'],
    ['Maç puanı','Maç puanı düzelt: Ad Soyad | 2026-12-30 | 8'],
    ['Maç gol / asist','Maç istatistik düzelt: Ad Soyad | 2026-12-30 | Gol | 2'],
    ['Canlı gol','Canlı gol: Rakip | Gol atan | Asist yapan'],
    ['Canlı yenilen gol','Canlı yenilen gol: Rakip | Kaleci adı'],
    ['Canlı maçı bitir','Canlı maçı bitir: Rakip'],
    ['Kadro değiştir','Kadro oyuncu değiştir: Kadro başlığı | Çıkan | Giren'],
    ['Kadro yayımla','Kadro yayımla: Kadro başlığı'],
    ['Ceza düzenle','Ceza düzenle: Ad Soyad | 3 | Neden'],
    ['Ceza kaldır','Ceza kaldır: Ad Soyad'],['Bildirimleri aç','Bildirimler aç'],
    ['Puantaj düzelt','Puantaj düzelt: Ad Soyad | 2026-12-30 | İzinli'],
    ['Görsel hazırla','Görsel hazırla: Oyuncu kartı | Ad Soyad'],
    ['Görsel indir','Görsel indir: Gol krallığı'],['Veri kontrolü','Veri kontrolü aç'],
    ['Sezon sonu raporu','Sezon sonu raporu aç'],['Sezon geçişi','Sezon kapat: 2026-2027 | 2027-2028']
   ];
   for(const [label,example] of examples){const b=document.createElement('button');b.type='button';b.textContent=label+' · ÖRNEK';b.onclick=()=>{input.value=example;input.focus();answer('Örnekteki adları ve değerleri kendi bilgilerinle değiştirip çalıştır.');};results.append(b);}
   for(const t of options.targets()){const b=document.createElement('button');b.type='button';b.textContent=t.label+' →';b.onclick=()=>{d.close();t.open();};results.append(b);}return;
  }
  if(options.prepareAction){
   let action;try{action=await options.prepareAction(input.value.trim());}catch(e){answer(e.message||'İşlem hazırlanamadı.');return;}
   if(action){answer(action.summary);if(!action.run)return;
    const b=document.createElement('button');b.type='button';b.textContent='ONAYLA VE UYGULA';b.onclick=async()=>{if(!confirm(action.summary+'\\nBu işlemi uygulamak istiyor musun?'))return;b.disabled=true;try{await action.run();d.close();}catch(e){answer(e.message||'İşlem tamamlanamadı.');b.disabled=false;}};results.append(b);return;
   }
  }
  if(options.discover){
   try{
    const routes=await options.discover(input.value);
    if(routes.length){
     if(routes.length===1&&/\b(ac|goster|goruntule)$/.test(raw)){
      try{await routes[0].open();d.close();}catch(e){answer(e.message||'Bölüm açılamadı.');}return;
     }
     answer('İlgili bölüm bulundu.');
     for(const route of routes){const b=document.createElement('button');b.type='button';b.textContent=route.label+' →';b.onclick=async()=>{try{await route.open();d.close();}catch(e){answer(e.message||'Bölüm açılamadı.');}};results.append(b);}
     return;
    }
   }catch(e){answer(e.message||'Bölüm aranamadı.');return;}
  }
  if(options.reply){try{const reply=await options.reply(raw);if(reply){answer(reply);return;}}catch{answer('Veriye erişemedim. Yetkini ve bağlantını kontrol et.');return;}}
  const available=options.targets();
  const visualKey=/^(takim listesi|takim listesi gorseli|takim gorseli)( ac| goster)?$/.test(raw)?'visual_roster':/^(gorseller|gorsel merkezi|gorselleri ac|gorsel merkezi ac)$/.test(raw)?'visual_center':null;
  const visual=visualKey&&available.find(t=>t.key===visualKey);if(visual){answer('Güncel sezonun görseli açılıyor.');d.close();void visual.open();return;}
  const direct=available.find(t=>t.key==='general_report'||t.key==='personal_report');
  if(direct&&/^(genel )?rapor(lar|lari|u|um|umu|umun)?( ac| goster)?$/.test(raw)){answer('Rapor ekranı açılıyor.');d.close();direct.open();return;}
  let query=raw.replace(/\brapor(?:lari|lar|u)\b/g,'rapor');for(const [a,b] of aliases)if(query.includes(a))query+=' '+b;
  const noise=new Set([...stop,'olan','olur','bak','bakalim','istiyorum','eder','misin','miyim','hakkinda','bilgi','ver','gorebilir','gorebilirim','icin','sonuclar','benzer']);
  const words=[...new Set(query.split(' ').filter(w=>w.length>2&&!noise.has(w)))];
  function stem(w){return w.replace(/(larindan|lerinden|larimizi|lerimizi|larimi|lerimi|larini|lerini|lari|leri|lar|ler|imdan|imden|imin|imin|im|um|ini|unu|ini|yi|yu)$/,'')||w;}
  function distance(a,b){if(Math.abs(a.length-b.length)>2)return 9;let prev=Array.from({length:b.length+1},(_,i)=>i);for(let i=1;i<=a.length;i++){let cur=[i];for(let j=1;j<=b.length;j++)cur[j]=Math.min(cur[j-1]+1,prev[j]+1,prev[j-1]+(a[i-1]===b[j-1]?0:1));prev=cur;}return prev[b.length];}
  const targets=options.targets().filter(x=>x&&x.label&&typeof x.open==='function');
  const ranked=targets.map(t=>{const label=norm(t.label+' '+(t.key||'')),terms=label.split(' ');let score=0;for(const w of words){const a=stem(w);let best=0;for(const term of terms){const b=stem(term);if(w===term||a===b)best=Math.max(best,5);else if(a.length>=3&&b.startsWith(a))best=Math.max(best,3);else if(a.length>=5&&b.length>=4&&distance(a,b)<=2)best=Math.max(best,2);}score+=best;}return {...t,score};}).filter(t=>t.score>=2).sort((a,b)=>b.score-a.score).slice(0,8);
  if(!ranked.length){answer('Bu komut için erişilebilir bir bölüm bulamadım. Bölüm adını yazmayı dene.');return;}
  const openIntent=/(^| )(ac|goster|gir|git)$/.test(raw);
  if(openIntent&&ranked[0].score>=10&&(!ranked[1]||ranked[0].score>=ranked[1].score+5)){answer('İlgili bölüm açılıyor.');d.close();ranked[0].open();return;}
  answer('Söylediğine en yakın bölümler bunlar. Açmak istediğine dokun.');
  for(const t of ranked){const b=document.createElement('button');b.type='button';b.textContent=t.label+' →';b.onclick=()=>{d.close();t.open();};results.append(b);}
 }
 launch.onclick=()=>{results.replaceChildren();input.value='';answer('Hazırım. Hangi bölümü açalım?');d.showModal();input.focus();};
 q('[data-close]').onclick=()=>d.close();q('form').onsubmit=e=>{e.preventDefault();search();};
 q('[data-read]').onclick=()=>{if(!window.speechSynthesis){answer('Sesli okuma bu tarayıcıda desteklenmiyor.');return;}speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(status.textContent+' '+results.textContent);u.lang='tr-TR';speechSynthesis.speak(u);};
 q('[data-mic]').onclick=()=>{const SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SR){answer('Bu tarayıcı sesli komutu desteklemiyor. Yazılı komutu kullanabilirsin.');return;}if(recognition){recognition.stop();return;}recognition=new SR();recognition.lang='tr-TR';recognition.interimResults=false;recognition.onresult=e=>{input.value=e.results[0][0].transcript;search();};recognition.onerror=()=>answer('Mikrofona erişilemedi. Tarayıcı iznini kontrol et veya yaz.');recognition.onend=()=>{recognition=null;q('[data-mic]').textContent='🎙️ SESLİ KOMUT';};try{recognition.start();q('[data-mic]').textContent='DİNLEMEYİ DURDUR';answer('Dinliyorum…');}catch{recognition=null;answer('Sesli komut başlatılamadı.');}};
 d.onclose=()=>{recognition?.stop();window.speechSynthesis?.cancel();};
}
