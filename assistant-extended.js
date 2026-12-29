const norm=s=>String(s||'').toLocaleLowerCase('tr-TR').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i').replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
const reportDefs=[
 ['ozel analizler|tum analizler','all'],['genel rapor|takim ozeti','overview'],['oyuncu raporu','players'],
 ['katki dagilimi|takima katki orani','contribution'],['istikrar analizi|istikrar','stability'],
 ['kaleci raporu|kaleciler','keeper'],['galibiyet maglubiyet|kritik mac performansi','results'],
 ['birlikte oynama','partners'],['geri donus','comeback'],['performans karnesi|oyuncu etki puani|mevkiye gore degerlendirme','performance'],
 ['rakip dosyasi|rakibe gore performans','opponents'],['uyum haritasi','chemistry'],['alternatif kadro','alternatives'],['kadroya bagimlilik','dependency'],['gol asist ortakligi','goal_links'],
 ['sezon sonu tahmini','all','SEZON SONU TAHMİNİ'],['rekora kalan|rekor takip','all','REKORA KALAN'],
 ['kadro derinligi','all','KADRO DERİNLİĞİ'],['gol yuku ve bagimlilik|takimin bagimlilik analizi','all','GOL YÜKÜ VE BAĞIMLILIK'],
 ['skor farki analizi','all','SKOR FARKI ANALİZİ'],['mac sikligi analizi','all','MAÇ SIKLIĞI ANALİZİ'],
 ['sezonlar arasi gelisim','all','SEZONLAR ARASI GELİŞİM'],['gol asist baglanti haritasi','all','GOL–ASİST BAĞLANTI HARİTASI'],
 ['son 5 mac formu|son bes mac formu','all','SON 5 MAÇ FORMU'],['mac araligi performansi','all','MAÇ ARALIĞI PERFORMANSI'],
 ['kaleci dayaniklilik','all','KALECİ DAYANIKLILIK RAPORU'],['katilim etkisi','all','KATILIM ETKİSİ'],
 ['mac gecmisi|butun oyuncu maclari','all','Sezonun Bütün Oyuncu Maçları'],['oyuncu gelisimi|gelisim karnesi|sezon gelisimi|gelisim grafigi','all','Ay Ay Oyuncu Gelişimi'],
 ['sezon degerlendirmesi|otomatik oyuncu yorumu','all','Sezon Değerlendirmesi'],['macin adami analizi','performance']
];
const visualDefs=[
 ['takim listesi|takim gorseli','roster','visual_roster'],['oyuncu karti|oyuncu gorseli','player','visual_player'],
 ['mac sonucu|skor karti|mac afisi','match','visual_match'],['aylik rapor|sezon raporu','monthly','visual_monthly'],
 ['gol kralligi|asist kralligi|liderler','leaders','visual_leaders'],['yeni transfer','transfer','visual_transfer']
];
function matchPlayer(q,players){
 const words=q.split(' '),full=players.filter(p=>q.includes(norm(p.full_name)));
 if(full.length===1)return full[0];if(full.length>1)return null;
 const hits=players.filter(p=>{const first=norm(p.full_name).split(' ')[0];return first.length>2&&words.some(w=>w===first||[first+'in',first+'nin',first+'un',first+'nun',first+'i',first+'a',first+'e'].includes(w));});
 return hits.length===1?hits[0]:null;
}
export function createAssistantExtensions(api){
 async function discover(text){
  const q=norm(text);if(!/\b(ac|goster|bul|git|goruntule|raporu|raporlari|gorseli|grafigi|analizi|karnesi|gorseller|gorselleri)\b/.test(q))return [];
  if(/^(raporlari ac|genel raporu ac|gorsel merkezini ac)$/.test(q))return [];
  const visual=/gorsel|kart|afis|skor karti/.test(q);
  const defs=visual?visualDefs:reportDefs;
  const matches=defs.flatMap(d=>d[0].split('|').filter(alias=>q.includes(alias)).map(alias=>({d,score:alias.length}))).sort((a,b)=>b.score-a.score);
  if(!matches.length)return [];
  const d=matches[0].d;
  if(visual){if(!api.can('visual_center')||!api.can(d[2])||(d[1]==='monthly'&&!api.can('analytics')))return [];}
  else if(!api.admin()&&!api.personal())return [];
  else if(api.admin()&&!api.can('analytics'))return [];
  let p=null;
  if(api.admin()&&((visual&&['player','transfer'].includes(d[1]))||!visual)){
   const players=await api.players();p=matchPlayer(q,players);
   if(/sahilin|ihsanin|furkanin/.test(q)&&!p)return [];
  }
  if(visual){
   const kind=d[1],metric=q.includes('asist')?'assists':q.includes('gol')?'goals':null;
   return [{label:d[0].split('|')[0]+' · Görsel'+(p?' · '+p.full_name:''),open:()=>api.visual({kind,player:p?.id||null,metric})}];
  }
  const personal=!!p||api.personal();
  const personalDetails={contribution:'TAKIMA GOL KATKI PAYIM',results:'GALİBİYET / MAĞLUBİYET ANALİZİ',partners:'BİRLİKTE OYNADIĞIM OYUNCULAR',opponents:'RAKİBE GÖRE PERFORMANS',goal_links:'GOL / ASİST ORTAKLIKLARIM'};
  const route={section:d[1],detail:personal?(personalDetails[d[1]]||d[2]||null):(d[2]||null)};
  return [{label:d[0].split('|')[0]+' · '+(p?p.full_name:'Rapor'),open:()=>api.report(p?.id||null,route)}];
 }
 function action(text){
  const parts=text.split('|').map(x=>x.trim()),head=parts[0].match(/^(.+?)\s*:\s*(.+)$/s);if(!head)return null;
  const kind=norm(head[1]),name=head[2].trim();
  const share=kind==='rapor paylas',task=kind==='gorev ver',letter=kind==='teblig gonder',grant=kind==='yetki ac',revoke=kind==='yetki kapat',lineup=kind==='kadro olustur',tactic=kind==='taktik olustur';
  if(!share&&!task&&!letter&&!grant&&!revoke&&!lineup&&!tactic)return null;
  if(!api.admin())return {summary:'Yönetici yetkin yok.'};
  const area=share?'report_share':task?'tasks':letter?'messages':grant||revoke?'owner':lineup?'lineup':'tactics';
  if(!api.can(area))return {summary:'Bu işlem için yetkin yok.'};
  if(share&&(parts.length!==2||!['whatsapp','gorsel','pdf'].includes(norm(parts[1]))))return {summary:'Rapor paylaş: İstikrar | WhatsApp (veya görsel, PDF)'};
  if(task&&(parts.length<3||parts.length>4||!parts[1]||!parts[2]||parts[2].length>200||(parts[3]&&!/^\d{4}-\d{2}-\d{2}$/.test(parts[3]))))return {summary:'Görev ver: Yönetici adı | Başlık | Açıklama | Son tarih (YYYY-MM-DD, isteğe bağlı)'};
  if(letter&&(parts.length!==3||!parts[1]||!parts[2]||parts[1].length>200||parts[2].length>16000))return {summary:'Tebliğ gönder: Ad Soyad | Başlık | Yazı metni'};
  if((grant||revoke)&&(parts.length!==2||!parts[1]))return {summary:'Yetki aç: Yönetici adı | İşlem alanı'};
  if(lineup&&(parts.length!==2||![7,8,11].includes(Number(name))||parts[1].split(',').length!==Number(name)))return {summary:'Kadro oluştur: 8 | Oyuncu 1, Oyuncu 2, … (7, 8 veya 11 kişi)'};
  if(tactic&&(parts.length!==2||!parts[1]||parts[1].length>6000))return {summary:'Taktik oluştur: Plan adı | Top bizdeyken … . Top rakipteyken …'};
  return {summary:head[1]+' · '+name+' · '+parts.slice(1).join(' · '),run:()=>share?api.share(name,norm(parts[1])):api.execute({kind,name,parts,task,letter,grant,revoke,lineup,tactic})};
 }
 return {discover,action};
}
