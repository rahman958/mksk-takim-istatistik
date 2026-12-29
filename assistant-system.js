const norm=s=>String(s||'').toLocaleLowerCase('tr-TR').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i').replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
const iso=s=>/^\d{4}-\d{2}-\d{2}$/.test(s||'')&&Number.isFinite(Date.parse(s+'T12:00:00Z'))&&new Date(s+'T12:00:00Z').toISOString().slice(0,10)===s;
const fields={'gol':'goals','asist':'assists','mac':'matches','mac sayisi':'matches','yenilen gol':'goals_conceded','macin adami':'man_of_match','genel basari':'general_success_override'};
const commands={
 'sezon kapat':['settings','Eski sezon YYYY-YYYY | Yeni sezon YYYY-YYYY'],
 'sezonu kapat':['settings','Eski sezon YYYY-YYYY | Yeni sezon YYYY-YYYY'],
 'oyuncu ekle':['roster','Ad Soyad | Forma no (boş olabilir) | Mevki | Doğum YYYY-MM-DD | Giriş YYYY-MM-DD'],
 'oyuncu cikar':['roster','Ad Soyad'],
 'davet olustur':['roster','Ad Soyad'],
 'istatistik duzelt':['statistics','Ad Soyad | Gol / Asist / Maç / Yenilen gol / Maçın adamı / Genel başarı | Yeni toplam'],
 'canli gol':['live_match','Rakip | Gol atan | Asist (isteğe bağlı)'],
 'canli asist':['live_match','Rakip | Gol atan | Asist yapan'],
 'canli yenilen gol':['live_match','Rakip | Kaleci'],
 'canli mac bitir':['live_match','Rakip'],
 'kadro yayimla':['lineup','Kayıtlı kadro başlığı'],
 'kadro oyuncu degistir':['lineup','Kadro başlığı | Eski oyuncu | Yeni oyuncu'],
 'kadro yedek ekle':['lineup','Kadro başlığı | Ad Soyad'],
 'ceza duzenle':['penalties','Ad Soyad | Yeni toplam maç cezası | Neden'],
 'ceza kaldir':['penalties','Ad Soyad'],
 'mac puani duzelt':['matches','Ad Soyad | YYYY-MM-DD | 0–10'],
 'mac istatistik duzelt':['matches','Ad Soyad | YYYY-MM-DD | Gol / Asist / Yenilen gol | Yeni sayı'],
 'gorsel hazirla':['visual_center','Takım listesi / Oyuncu kartı / Maç sonucu / Aylık rapor / Gol krallığı / Asist krallığı / Yeni transfer | Oyuncu adı (gerekiyorsa)'],
 'gorsel indir':['visual_export','Görsel türü | Oyuncu adı (gerekiyorsa)'],
 'gorsel paylas':['visual_export','Görsel türü | Oyuncu adı (gerekiyorsa)'],
 'puantaj duzelt':['puantaj','Ad Soyad | YYYY-MM-DD | Oynadı / Gelmedi / İzinli / Sakat / Cezalı / Kaydı donuk']
};
const screens={
 'transfer girisi':['roster','transfer'],'oyuncu ekleme':['roster','transfer'],
 'oyuncu cikarma':['roster','roster'],'davetler':['roster','roster'],
 'istatistik duzeltme':['statistics','statistics'],'canli mac takibi':['live_match','live'],
 'kadro olustur':['lineup','lineup'],'disiplin kurulu':['penalties','penalties'],
 'bildirimler':['inbox','notifications'],'bildirimleri okundu isaretle':['inbox','mark_read'],'sezonu kapat':['archives','season_report'],'puantaj':['puantaj','puantaj'],
 'sezon arsivi':['archives','archive'],'sezon sonu raporu':['archives','season_report'],
 'rekor yonetimi':['history','records'],'veri kontrolu':['owner','data'],
 'gorsel merkezi':['visual_center','visual']
};
export function createSystemAssistant(api){
 function action(text){
  const raw=String(text||'').trim();
  const natural=raw.match(/^(.+?)\s+(gol|asist|maç sayısı|mac sayisi)\s+(?:sayısını\s+)?(\d+)\s+(?:yap|olarak düzelt)$/i);
  if(natural)text='İstatistik düzelt: '+natural[1].replace(/[’'](?:ün|un|ın|in|nın|nin)$/i,'')+' | '+natural[2]+' | '+natural[3];
  const parts=text.split('|').map(x=>x.trim()),h=parts[0].match(/^(.+?)\s*:\s*(.+)$/s);
  let key=h?norm(h[1]):norm(text).replace(/ (ac|goster)$/,'');
  const cmd=h&&commands[key],screen=!h&&screens[key];
  if(!cmd&&!screen)return null;
  if(!api.admin()||!api.can((cmd||screen)[0]))return {summary:'Bu işlem için yetkin yok.'};
  if(screen)return {summary:(screen[1]==='mark_read'?'Tüm bildirimler okundu işaretlenecek':key==='sezonu kapat'?'Sezon sonu raporu açılacak. Sezon otomatik kapatılmaz.':'Açılacak bölüm · '+key),run:()=>api.open(screen[1])};
  const args=[h[2].trim(),...parts.slice(1)];
  const invalid=()=>({summary:h[1]+': '+cmd[1]});
  if(args.some(x=>x.length>2000)||!args[0])return invalid();
  if(['sezon kapat','sezonu kapat'].includes(key)){
   const season=x=>/^\d{4}-\d{4}$/.test(x||'')&&Number(x.slice(5))===Number(x.slice(0,4))+1;
   if(args.length!==2||!season(args[0])||!season(args[1])||args[0].slice(5)!==args[1].slice(0,4))return invalid();
  }
  if(key==='oyuncu ekle'&&(args.length!==5||!args[2]||!iso(args[3])||!iso(args[4])||args[3]>args[4]||(args[1]!==''&&(!/^\d+$/.test(args[1])||+args[1]>999))))return invalid();
  if(['oyuncu cikar','davet olustur','kadro yayimla','ceza kaldir','canli mac bitir'].includes(key)&&args.length!==1)return invalid();
  if(key==='istatistik duzelt'&&(args.length!==3||!fields[norm(args[1])]||!/^\d+(\.\d+)?$/.test(args[2])||+args[2]>100000||(norm(args[1])==='genel basari'&&+args[2]>100)||(norm(args[1])!=='genel basari'&&!Number.isInteger(+args[2]))))return invalid();
  if(key==='canli gol'&&![2,3].includes(args.length))return invalid();
  if(['canli asist','kadro oyuncu degistir'].includes(key)&&(args.length!==3||args.some(x=>!x)))return invalid();
  if(['canli yenilen gol','kadro yedek ekle'].includes(key)&&(args.length!==2||args.some(x=>!x)))return invalid();
  if(key==='ceza duzenle'&&(args.length!==3||!/^\d+$/.test(args[1])||+args[1]<1||+args[1]>100||!args[2]))return invalid();
  if(key==='mac puani duzelt'&&(args.length!==3||!iso(args[1])||!/^\d+(\.\d+)?$/.test(args[2])||+args[2]>10))return invalid();
  if(key==='mac istatistik duzelt'&&(args.length!==4||!iso(args[1])||!['gol','asist','yenilen gol'].includes(norm(args[2]))||!/^\d+$/.test(args[3])||+args[3]>1000))return invalid();
  if(['gorsel hazirla','gorsel indir','gorsel paylas'].includes(key)&&(args.length>2||!['takim listesi','oyuncu karti','mac sonucu','aylik rapor','gol kralligi','asist kralligi','yeni transfer'].includes(norm(args[0]))))return invalid();
  if(key==='puantaj duzelt'&&(args.length!==3||!iso(args[1])||!['oynadi','gelmedi','izinli','sakat','cezali','kaydi donuk'].includes(norm(args[2]))))return invalid();
  return {summary:h[1]+' · '+args.join(' · ')+(['sezon kapat','sezonu kapat'].includes(key)?' · Eski sezon arşivlenir, sezon sonu raporu saklanır ve yeni sezon oluşturulur.':key==='istatistik duzelt'?' · Sezon toplamı değişecek.':key==='oyuncu cikar'?' · Aktif listeden çıkarılır, geçmiş korunur.':key==='canli mac bitir'?' · Canlı maç özeti tamamlanır.':'') ,run:()=>{
   if(!api.admin()||!api.can(cmd[0]))throw Error('İşlem yetkin kapatılmış.');
   return api.run(key,args,fields[norm(args[1])]);
  }};
 }
 return {action};
}
