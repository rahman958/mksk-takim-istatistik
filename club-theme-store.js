/* Club-wide appearance. Database RLS authorizes writes to the club owner only. */
(() => {
 const defaults={theme:'original',player_list:'compact',favorites:['OYUNCU İŞLEMLERİ','MAÇ İŞLE','GENEL RAPOR']};
 const keys={'mksk-menu-appearance-v1':'theme','mksk-player-list-appearance-v1':'player_list','mksk-menu-favorites-v1':'favorites'};
 let state={...defaults},owner=false,userId=null,db=null,started=false,flight=null,lastRefresh=0;
 const valid=new Set(['original','favorites','live','colors','icons']);
 function paint(){
  document.documentElement.dataset.mkskClubTheme=state.theme;
  document.documentElement.dataset.mkskPlayerList=state.player_list;
  decorateHome();
 }
 function announce(){paint();window.dispatchEvent(new Event('mksk-club-theme-changed'))}
 function assign(data){const next={theme:valid.has(data.theme)?data.theme:'original',player_list:data.player_list==='original'?'original':'compact',favorites:Array.isArray(data.favorites)?data.favorites:[]};const changed=JSON.stringify(next)!==JSON.stringify(state);state=next;return changed}
 async function sync(session){
  if(!db)return;
  const id=session?.user?.id||null;
  if(!id){if(userId===null&&!started)return;userId=null;owner=false;started=false;lastRefresh=0;assign(defaults);announce();return}
  userId=id;
  try{
   const [r,p]=await Promise.all([db.from('club_appearance_settings').select('theme,player_list,favorites').eq('id',1).single(),db.rpc('club_appearance_can_edit')]);
   if(userId!==id)return;lastRefresh=Date.now();
   const wasOwner=owner;owner=!p.error&&p.data===true;
   const changed=!r.error&&r.data?assign(r.data):false;
   if(changed||wasOwner!==owner||!started){started=true;announce()}
  }catch(e){console.warn('Kulüp teması yüklenemedi',e)}
 }
 async function refresh(){if(!db||flight)return;flight=(async()=>{let r=await db.auth.getSession();await sync(r.data?.session)})();try{await flight}catch{}finally{flight=null}}
 async function save(key,value){
  if(!db||!owner||!userId)throw Error('Ana temayı yalnız kulüp sahibi değiştirebilir.');
  const field=keys[key];if(!field)throw Error('Geçersiz tema ayarı.');
  if(field==='favorites'){try{value=JSON.parse(value)}catch{throw Error('Favoriler kaydedilemedi.')}if(!Array.isArray(value))throw Error('Favoriler geçersiz.')}
  const r=await db.from('club_appearance_settings').update({[field]:value}).eq('id',1).select('theme,player_list,favorites').single();
  if(r.error||!r.data)throw Error(r.error?.message||'Tema kaydedilemedi.');
  assign(r.data);announce();
 }
 window.MKSK_CLUB_THEME={
  read(k){let f=keys[k];return f?(f==='favorites'?JSON.stringify(state[f]):state[f]):null},
  save,canEdit:()=>owner,ready:()=>started
 };
 const paths={
  people:'<circle cx="9" cy="7" r="3"/><path d="M3 21v-3a6 6 0 0 1 12 0v3M16 4a4 4 0 0 1 0 8m1 2a5 5 0 0 1 4 5v2"/>',
  match:'<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 3h6v4H9zM8 11h8m-8 4h6"/>',
  chart:'<path d="M3 3v18h18M7 16l5-6 4 3 5-8"/>',
  image:'<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8" cy="8" r="2"/><path d="m3 18 6-6 4 4 4-5 4 5"/>',
  shield:'<path d="m12 3 9 4v6c0 4-9 9-9 9s-9-5-9-9V7z"/>',
  mail:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  route:'<circle cx="5" cy="5" r="3"/><circle cx="19" cy="19" r="3"/><path d="M8 5h9a4 4 0 0 1 0 8H7a4 4 0 0 0 0 8h9"/>'
 };
 const titleCase=s=>{let t=String(s).toLocaleLowerCase('tr-TR');return t.replace(/(^|[\s/·-])(\p{L})/gu,(_,p,c)=>p+c.toLocaleUpperCase('tr-TR'))};
 function type(s){return /TAKTİK/.test(s)?'route':/GÖRSEL|PAYLAŞ/.test(s)?'image':/RAPOR|İSTATİSTİK|ARŞİV/.test(s)?'chart':/DİSİPLİN|CEZA|KURAL|YETKİ/.test(s)?'shield':/MESAJ|POSTA|TEBLİĞ|GÖREV/.test(s)?'mail':/MAÇ|KADRO/.test(s)?'match':'people'}
 function decorateHome(){
  const home=document.getElementById('simple-admin-menu');if(!home)return;
  const themed=state.theme==='icons';
  home.querySelectorAll('.sectioned-menu-item').forEach(b=>{
   const label=b.querySelector('strong')?.textContent.trim()||'',sub=b.querySelector('small')?.textContent.trim()||'';
   if(!label)return;
   b.dataset.themeTitle=titleCase(label);
   b.dataset.themeSub=titleCase(sub);
   const strong=b.querySelector('strong'),small=b.querySelector('small');
   if(strong)strong.dataset.themeTitle=titleCase(label);
   if(small)small.dataset.themeSub=titleCase(sub);
   if(themed&&!b.querySelector('.club-home-icon')){
    const s=document.createElement('span');s.className='club-home-icon';s.setAttribute('aria-hidden','true');
    s.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+paths[type(label)]+'</svg>';b.prepend(s);
   }
   b.dataset.themeKind=type(label);
  });
  home.querySelectorAll('.sectioned-menu-group>summary span').forEach(s=>{s.dataset.themeTitle=titleCase(s.textContent.trim())});
  const old=home.querySelector('.club-theme-home-shortcuts');
  if(!['favorites','live'].includes(state.theme)){old?.remove();return}
  const all=[...home.querySelectorAll('.sectioned-menu-item')];
  const chosen=state.theme==='favorites'?all.filter(b=>state.favorites.includes(b.querySelector('strong')?.textContent.trim())):all.filter(b=>/CANLI MAÇ TAKİBİ|MAÇ MERKEZİ|KADRO OLUŞTUR|GENEL RAPOR/.test(b.querySelector('strong')?.textContent||''));
  const sig=state.theme+chosen.map(b=>b.querySelector('strong')?.textContent).join('|');
  if(old?.dataset.signature===sig)return;
  old?.remove();if(!chosen.length)return;
  const box=document.createElement('section');box.className='club-theme-home-shortcuts';box.dataset.signature=sig;
  const heading=document.createElement('h3');heading.textContent=state.theme==='favorites'?'Favoriler':'Hızlı Erişim';box.append(heading);
  const grid=document.createElement('div');chosen.forEach(b=>{const x=document.createElement('button');x.type='button';x.textContent=titleCase(b.querySelector('strong').textContent);x.onclick=()=>b.click();grid.append(x)});box.append(grid);home.prepend(box);
 }
 let raf=0;const observer=new MutationObserver(changes=>{if(!changes.some(c=>c.target.nodeType===1&&c.target.closest('#simple-admin-menu')||[...c.addedNodes].some(n=>n.nodeType===1&&(n.matches('#simple-admin-menu')||n.querySelector('#simple-admin-menu')))))return;if(!raf)raf=requestAnimationFrame(()=>{raf=0;decorateHome()})});
 observer.observe(document.body,{childList:true,subtree:true});
 function poll(){if(Date.now()-lastRefresh>=30000)void refresh()}
 function attach(){
  if(!window.MKSK_DB){setTimeout(attach,500);return}
  db=window.MKSK_DB;
  db.auth.onAuthStateChange((_event,session)=>{setTimeout(()=>void sync(session),0)});
  void refresh();setInterval(()=>{if(!document.hidden)poll()},120000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)poll()});
  window.addEventListener('focus',poll);
 }
 paint();attach();
})();