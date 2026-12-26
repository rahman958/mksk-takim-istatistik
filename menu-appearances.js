/* MKSK menu layouts. All shortcuts invoke the original authorized actions. */
(() => {
 const key='mksk-menu-appearance-v1',listKey='mksk-player-list-appearance-v1',favKey='mksk-menu-favorites-v1';
 const options=[['original','Mevcut görünüm'],['favorites','Favorilerim'],['live','Canlı şerit'],['colors','Renkli başlıklar'],['icons','İkonlu liste']];
 const read=k=>{try{return localStorage.getItem(k)}catch{return null}};
 const save=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
 const choice=()=>options.some(x=>x[0]===read(key))?read(key):'original';
 const normalize=s=>String(s||'').trim().replace(/\s+/g,' ').toLocaleUpperCase('tr-TR');
 function labelOf(b){return (b.querySelector('strong')?.textContent||b.querySelector('span')?.textContent||b.textContent||'').trim().replace(/\s+/g,' ')}
 function favorites(){try{let a=JSON.parse(read(favKey)||'["OYUNCU İŞLEMLERİ","MAÇ İŞLE","GENEL RAPOR"]');return Array.isArray(a)?a:[]}catch{return []}}
 const paths={
  people:'<circle cx="9" cy="7" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2M16 4a4 4 0 0 1 0 8m1 2a5 5 0 0 1 4 5v1"/>',
  match:'<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 3h6v4H9zM8 11h8m-8 4h6"/>',
  chart:'<path d="M3 3v18h18M7 16l5-6 4 3 5-8"/>',
  shield:'<path d="m12 3 9 4v6c0 4-9 9-9 9s-9-5-9-9V7z"/>',
  mail:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 7 9-7"/>',
  image:'<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8" cy="8" r="2"/><path d="m3 18 6-6 4 4 4-5 4 5"/>',
  transfer:'<path d="M3 8h17l-4-4m4 4-4 4M21 16H4l4-4m-4 4 4 4"/>',
  shirt:'<path d="m8 3-6 4 3 5 3-2v11h8V10l3 2 3-5-6-4a4 4 0 0 1-8 0z"/>',
  eye:'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  compare:'<path d="M4 7h16l-4-4m4 4-4 4M20 17H4l4-4m-4 4 4 4"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 2v6m10-6v6M3 10h18m-14 4h3m4 0h3m-10 4h3"/>',
  edit:'<path d="m4 20 5-1L21 7l-4-4L5 15zM14 6l4 4"/>',
  search:'<circle cx="10" cy="10" r="6"/><path d="m15 15 6 6"/>',
  archive:'<rect x="3" y="3" width="18" height="5" rx="1"/><path d="M5 8v13h14V8m-10 4h6"/>',
  settings:'<path d="m10 3-1 3-3 1-2-1-2 4 3 2v3l-1 2 4 3 3-2 3 1 2 2 4-3-1-3 2-3 1-2-3-4-3 1-2-3z"/><circle cx="12" cy="12" r="3"/>'
 };
 function icon(label){
  let k=/ÖNİZLE|GÖRÜNÜM/.test(label)?'eye':/KARŞILAŞTIR/.test(label)?'compare':/TRANSFER/.test(label)?'transfer':/FORMA/.test(label)?'shirt':/DOĞUM|TARİH|TAKVİM/.test(label)?'calendar':/ARA|FİLTRE/.test(label)?'search':/DÜZENLE|DÜZELTME/.test(label)?'edit':/ARŞİV|YEDEK|GEÇMİŞ/.test(label)?'archive':/AYAR|YETKİ/.test(label)?'settings':/RAPOR|ANALİZ|İSTATİSTİK|LİDER/.test(label)?'chart':/MAÇ|KADRO|TAKTİK/.test(label)?'match':/MESAJ|POSTA|İLETİŞİM/.test(label)?'mail':/GÖRSEL|PAYLAŞ/.test(label)?'image':/YÖNET|DİSİPLİN|CEZA|SAVUNMA/.test(label)?'shield':'people';
  return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+paths[k]+'</svg>';
 }
 const colorFor=s=>/TRANSFER|FORMA/.test(s)?'#087e84':/ÖNİZLE|GÖRÜNÜM|ARA|FİLTRE/.test(s)?'#2874a1':/DÜZELTME|DÜZENLE/.test(s)?'#a86b28':/DOĞUM|TARİH|TAKVİM/.test(s)?'#267b60':/KARŞILAŞTIR|RAPOR|ANALİZ|İSTATİSTİK|LİDER/.test(s)?'#6652ad':/DİSİPLİN|CEZA|SAVUNMA|KURAL/.test(s)?'#a94d65':/MAÇ|KADRO|TAKTİK/.test(s)?'#078b89':/MESAJ|POSTA|YÖNET|YETKİ/.test(s)?'#276d9a':/GÖRSEL|PAYLAŞ/.test(s)?'#b16c26':'#167b87';
 function apply(){
  document.documentElement.dataset.mkskPlayerList=read(listKey)==='original'?'original':'compact';
  const m=document.getElementById('simple-catalog');if(!m)return;
  options.forEach(([v])=>m.classList.remove('ma-'+v));m.classList.add('ma-'+choice());
 }
 function shortcut(b,extra){
  const x=document.createElement('button');x.type='button';x.className='ma-shortcut '+(extra||'');
  x.innerHTML='<span class="ma-icon">'+icon(normalize(labelOf(b)))+'</span>';
  const t=document.createElement('span');t.textContent=labelOf(b);x.append(t);x.onclick=()=>{if(b.isConnected)b.click()};return x;
 }
 function setup(m){
  if(m.querySelector('.ma-settings'))return;
  const panel=document.createElement('details');panel.className='ma-settings';
  panel.innerHTML='<summary>◈ TEMA SEÇİMLERİ</summary><div class="ma-settings-body"><label>MENÜ GÖRÜNÜMÜ<select class="ma-theme-select"></select></label><p>Menü düzeni bu cihazda saklanır. İşlemler ve yetkiler aynı kalır.</p><details class="ma-fav-settings"><summary>FAVORİLERİ SEÇ</summary><div class="ma-fav-choices"></div></details><label>OYUNCU LİSTESİ<select class="ma-list-select"><option value="original">Mevcut liste</option><option value="compact">Durum etiketli liste</option></select></label></div>';
  options.forEach(([v,n])=>panel.querySelector('.ma-theme-select').add(new Option(n,v)));
  const sel=panel.querySelector('.ma-theme-select'),ls=panel.querySelector('.ma-list-select'),f=panel.querySelector('.ma-fav-settings');
  sel.value=choice();ls.value=read(listKey)==='original'?'original':'compact';f.hidden=choice()!=='favorites';
  sel.onchange=()=>{save(key,sel.value);f.hidden=sel.value!=='favorites';m._maSig='';apply();render(m)};
  ls.onchange=()=>{save(listKey,ls.value);apply();document.dispatchEvent(new Event('mksk-player-list-style-changed'))};
  m.append(panel);
  const head=m.querySelector('.simple-catalog-head');if(head){
   const banner=document.createElement('div');banner.className='ma-brand';
   const img=document.createElement('img');img.src='./güncel logo.jfif';img.alt='MKSK logo';
   const title=document.createElement('div');title.innerHTML='<strong>MECİDİYE KARAHİSAR SPOR KULÜBÜ</strong><small>MKSK · KULÜP YÖNETİMİ</small>';
   const btn=document.createElement('button');btn.type='button';btn.textContent='TEMA';btn.onclick=()=>{panel.open=true;panel.scrollIntoView({block:'nearest'});sel.focus({preventScroll:true})};
   banner.append(img,title,btn);head.after(banner);
  }
 }
 function render(m){
  if(!m?.open)return;setup(m);apply();
  const area=m.querySelector('.easy-catalog-groups');if(!area)return;
  const buttons=[...area.querySelectorAll('button')];
  const sig=choice()+'|'+JSON.stringify(favorites())+'|'+buttons.map(b=>normalize(labelOf(b))).join('|');
  if(m._maSig===sig&&m._maArea===area&&buttons.every(b=>b.querySelector('.ma-icon')))return;
  m._maSig=sig;m._maArea=area;
  m.querySelector('.ma-feature')?.remove();
  buttons.forEach(b=>{
   let n=normalize(labelOf(b));b.dataset.maName=n;b.style.setProperty('--ma-accent',colorFor(n));
   if(!b.querySelector('.ma-icon')){let i=document.createElement('span');i.className='ma-icon';i.innerHTML=icon(n);b.prepend(i)}
   b.classList.toggle('ma-is-favorite',favorites().includes(n));
  });
  area.querySelectorAll('section').forEach((s,i)=>s.style.setProperty('--ma-group',['#155779','#087d7b','#4c609d','#207760'][i%4]));
  const host=m.querySelector('.ma-fav-choices'),fs=m.querySelector('.ma-fav-settings');
  if(host){
   const fsig=buttons.map(b=>b.dataset.maName).join('|');
   if(host.dataset.sig!==fsig){
    host.dataset.sig=fsig;host.replaceChildren();
    buttons.forEach(b=>{let n=b.dataset.maName,l=document.createElement('label'),c=document.createElement('input');c.type='checkbox';c.checked=favorites().includes(n);l.append(c,document.createTextNode(labelOf(b)));host.append(l);
     c.onchange=()=>{let f=favorites().filter(v=>v!==n);if(c.checked)f.push(n);save(favKey,JSON.stringify(f));m._maSig='';render(m)};
    });
   }
  }
  if(choice()==='favorites'){
   const feature=document.createElement('section');feature.className='ma-feature ma-favorite-feature';
   const h=document.createElement('div');h.className='ma-feature-title';h.innerHTML='<strong>★ FAVORİLERİM</strong>';
   const edit=document.createElement('button');edit.type='button';edit.textContent='DÜZENLE';edit.onclick=()=>{const p=m.querySelector('.ma-settings');p.open=true;fs.open=true;p.scrollIntoView({block:'nearest'})};h.append(edit);feature.append(h);
   const fav=buttons.filter(b=>favorites().includes(b.dataset.maName));
   if(!fav.length){const p=document.createElement('p');p.textContent='Düzenle ile favori bölümlerini seç.';feature.append(p)}
   fav.forEach(b=>feature.append(shortcut(b)));area.before(feature);
  }
  if(choice()==='live'){
   const feature=document.createElement('section');feature.className='ma-feature ma-live-feature';
   const h=document.createElement('div');h.className='ma-feature-title';h.innerHTML='<strong>◉ CANLI ŞERİT</strong><small>HIZLI ERİŞİM</small>';feature.append(h);
   const strip=document.createElement('div');strip.className='ma-live-tiles';
   const used=new Set();
   [/CANLI MAÇ/,/MAÇ İŞLE|MAÇ İŞLEME/,/OYUNCULAR/,/KADRO OLUŞTUR/,/MESAJLAR/,/GENEL RAPOR/].forEach(re=>{let b=buttons.find(x=>re.test(x.dataset.maName)&&!used.has(x));if(b){used.add(b);strip.append(shortcut(b))}});
   if(!used.size)buttons.slice(0,4).forEach(b=>strip.append(shortcut(b)));
   feature.append(strip);area.before(feature);
  }
 }
 let frame=0;
 function schedule(){if(!frame)frame=requestAnimationFrame(()=>{frame=0;const m=document.getElementById('simple-catalog');if(m?.open)render(m)})}
 new MutationObserver(schedule).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['open']});
 window.addEventListener('storage',()=>{apply();const m=document.getElementById('simple-catalog');if(m){m._maSig='';schedule()}});apply();schedule();
})();