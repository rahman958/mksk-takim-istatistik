/* Personal menu and player-list appearance. Existing actions and permissions stay in place. */
(() => {
 const key='mksk-menu-appearance-v1', listKey='mksk-player-list-appearance-v1';
 const options=[['original','Mevcut görünüm'],['favorites','Favorilerim'],['live','Canlı şerit'],['colors','Renkli başlıklar'],['icons','İkonlu liste']];
 const valid=v=>options.some(x=>x[0]===v);
 const read=k=>{try{return localStorage.getItem(k)}catch{return null}};
 const save=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
 function apply(){
  const choice=read(key), list=read(listKey);
  document.documentElement.dataset.mkskPlayerList=list==='original'?'original':'compact';
  const menu=document.getElementById('simple-catalog');
  if(menu){options.forEach(([v])=>menu.classList.remove('ma-'+v));menu.classList.add('ma-'+(valid(choice)?choice:'original'));}
 }
 function install(){
  const menu=document.getElementById('simple-catalog');if(!menu)return;
  apply();
  if(menu.querySelector('.ma-settings'))return;
  const panel=document.createElement('details');panel.className='ma-settings';
  panel.innerHTML='<summary><span aria-hidden="true">◈</span> TEMA SEÇİMLERİ</summary><div class="ma-settings-body"><label>MENÜ GÖRÜNÜMÜ<select class="ma-theme-select"></select></label><label>OYUNCU LİSTESİ<select class="ma-list-select"><option value="original">Mevcut liste</option><option value="compact">Durum etiketli liste</option></select></label><p>Seçim yalnızca bu cihazda saklanır. Ana sayfanın renkleri değişmez.</p><details class="ma-fav-settings" hidden><summary>FAVORİLERİ SEÇ</summary><div class="ma-fav-choices"></div></details></div>';
  const select=panel.querySelector('.ma-theme-select'),ls=panel.querySelector('.ma-list-select');
  options.forEach(([v,label])=>select.add(new Option(label,v)));
  select.value=valid(read(key))?read(key):'original';ls.value=read(listKey)==='original'?'original':'compact';
  const favSettings=panel.querySelector('.ma-fav-settings');favSettings.hidden=select.value!=='favorites';
  select.onchange=()=>{save(key,select.value);favSettings.hidden=select.value!=='favorites';apply();decorate(menu);};
  ls.onchange=()=>{save(listKey,ls.value);apply();document.dispatchEvent(new Event('mksk-player-list-style-changed'));};
  menu.append(panel);
 }
 const normalize=s=>String(s||'').trim().replace(/\s+/g,' ').toLocaleUpperCase('tr-TR');
 function labelOf(b){return (b.querySelector('strong')?.textContent||b.querySelector('span')?.textContent||b.textContent||'').trim().replace(/\s+/g,' ');}
 const paths={
  people:'<circle cx="9" cy="7" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2M16 4a4 4 0 0 1 0 8m1 2a5 5 0 0 1 4 5v1"/>',
  match:'<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 3h6v4H9zM8 11h8m-8 4h6"/>',
  chart:'<path d="M3 3v18h18M7 16l5-6 4 3 5-8"/>',
  shield:'<path d="m12 3 9 4v6c0 4-9 9-9 9s-9-5-9-9V7z"/>',
  mail:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 7 9-7"/>',
  image:'<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8" cy="8" r="2"/><path d="m3 18 6-6 4 4 4-5 4 5"/>'
 };
 function icon(label){let k=/RAPOR|ANALİZ|İSTATİSTİK/.test(label)?'chart':/MAÇ|KADRO|TAKTİK/.test(label)?'match':/MESAJ|POSTA|İLETİŞİM/.test(label)?'mail':/GÖRSEL|PAYLAŞ/.test(label)?'image':/YÖNET|YETKİ|DİSİPLİN|CEZA/.test(label)?'shield':'people';return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+paths[k]+'</svg>';}
 function decorate(menu){
  if(!menu||!menu.open)return;
  const choice=valid(read(key))?read(key):'original';
  const buttons=[...menu.querySelectorAll('.easy-catalog-groups button,.simple-catalog-list button')];
  buttons.forEach(b=>{const label=normalize(labelOf(b));if(b.dataset.maLabel===label)return;b.dataset.maLabel=label;if(!b.querySelector('.ma-icon')){const i=document.createElement('span');i.className='ma-icon';i.innerHTML=icon(label);b.prepend(i);}});
  const host=menu.querySelector('.ma-fav-choices');if(!host)return;
  const signature=buttons.map(b=>b.dataset.maLabel).join('|');
  if(host.dataset.signature!==signature){
   host.dataset.signature=signature;host.replaceChildren();
   const saved=read('mksk-menu-favorites-v1');let favs=[];try{favs=saved?JSON.parse(saved):['OYUNCULAR','MAÇ İŞLE','GENEL RAPOR']}catch{}
   if(!Array.isArray(favs))favs=[];
   buttons.forEach(b=>{const name=b.dataset.maLabel;if(!name)return;const l=document.createElement('label'),c=document.createElement('input');c.type='checkbox';c.checked=favs.includes(name);l.append(c,document.createTextNode(labelOf(b)));host.append(l);
    c.onchange=()=>{if(c.checked&&!favs.includes(name))favs.push(name);if(!c.checked)favs=favs.filter(x=>x!==name);save('mksk-menu-favorites-v1',JSON.stringify(favs));drawStrip(menu,buttons,valid(read(key))?read(key):'original',favs);};});
   drawStrip(menu,buttons,choice,favs);
  }else if(menu.dataset.maChoice!==choice){let favs=[];try{favs=JSON.parse(read('mksk-menu-favorites-v1')||'["OYUNCULAR","MAÇ İŞLE","GENEL RAPOR"]')}catch{}drawStrip(menu,buttons,choice,favs);}
  menu.dataset.maChoice=choice;
 }
 function drawStrip(menu,buttons,choice,favs){
  menu.querySelector('.ma-strip')?.remove();
  if(choice!=='favorites'&&choice!=='live')return;
  const group=menu.querySelector('.easy-catalog-groups,.simple-catalog-list');if(!group)return;
  const strip=document.createElement('div');strip.className='ma-strip';strip.setAttribute('aria-label',choice==='favorites'?'Favoriler':'Hızlı erişim');
  const shown=choice==='favorites'?buttons.filter(b=>favs.includes(b.dataset.maLabel)):buttons.slice(0,6);
  if(!shown.length){const p=document.createElement('p');p.textContent='Tema Seçimleri bölümünden favorilerini seç.';strip.append(p);}
  shown.forEach(b=>{const x=document.createElement('button');x.type='button';x.innerHTML=icon(b.dataset.maLabel);x.append(document.createTextNode(labelOf(b)));x.onclick=()=>b.click();strip.append(x);});
  group.before(strip);
 }
 let frame=0;
 function tick(){frame=0;const menu=document.getElementById('simple-catalog');if(menu?.open){install();decorate(menu);}}
 const schedule=()=>{if(!frame)frame=requestAnimationFrame(tick);};
 new MutationObserver(schedule).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['open']});
 window.addEventListener('storage',()=>{apply();schedule();});apply();schedule();
})();
