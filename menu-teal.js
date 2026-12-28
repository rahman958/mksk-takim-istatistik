/* Visual treatment only: existing menu nodes, permissions and handlers are retained. */
(() => {
 const paths={
 users:'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m20 0v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/><circle cx="9" cy="7" r="4"/>',
 match:'<rect x="5" y="4" width="14" height="18" rx="2"/><path d="M9 4V2h6v2M9 10h6M9 14h6M9 18h4"/>',
 shirt:'<path d="m16 3 6 4-3 5-3-2v11H8V10l-3 2-3-5 6-4a4 4 0 0 0 8 0Z"/>',
 chart:'<path d="M3 3v18h18M7 15l4-5 4 3 5-8"/>',
 image:'<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8" cy="8" r="1.5"/><path d="m21 15-5-5L5 21"/>',
 shield:'<path d="m12 3 9 4v6c0 5-9 9-9 9s-9-4-9-9V7Z"/><path d="m8 12 3 3 5-6"/>',
 mail:'<rect x="2" y="4" width="20" height="16" rx="3"/><path d="m2 6 10 7L22 6"/>',
 route:'<circle cx="5" cy="5" r="3"/><circle cx="19" cy="19" r="3"/><path d="M8 5h9a4 4 0 0 1 0 8H7a4 4 0 0 0 0 8h9"/>',
 history:'<path d="M3 11a9 9 0 1 1 2.6 7M3 4v7h7m2-4v6l4 2"/>',
 calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 11h18m-12 5h6"/>'
 };
 function icon(label){
 if(/TAKTİK/.test(label))return 'route';
 if(/RAPOR|ANALİZ|İSTATİSTİK|KARŞILAŞTIR/.test(label))return 'chart';
 if(/GÖRSEL|PAYLAŞ/.test(label))return 'image';
 if(/FORMA|KADRO/.test(label))return 'shirt';
 if(/MAÇ/.test(label))return 'match';
 if(/MESAJ|POSTA|İLETİŞİM/.test(label))return 'mail';
 if(/TARİH|DOĞUM|TAKVİM/.test(label))return 'calendar';
 if(/GEÇMİŞ|ARŞİV|YEDEK/.test(label))return 'history';
 if(/YÖNET|YETKİ|AYAR/.test(label))return 'shield';
 return 'users';
 }
 function decorate(){
 const menu=document.getElementById('simple-catalog');if(!menu)return;
 menu.classList.add('mksk-menu-teal');
 menu.querySelectorAll('.easy-catalog-groups button').forEach(button=>{
 if(button.querySelector('.menu-teal-icon'))return;
 const label=(button.querySelector('strong')?.textContent||button.textContent).toLocaleUpperCase('tr-TR');
 const badge=document.createElement('span');badge.className='menu-teal-icon';badge.setAttribute('aria-hidden','true');
 badge.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+paths[icon(label)]+'</svg>';
 button.prepend(badge);
 });
 }
 let frame=0;const observer=new MutationObserver(changes=>{if(!changes.some(c=>c.target.nodeType===1&&c.target.closest('#simple-catalog')||[...c.addedNodes].some(n=>n.nodeType===1&&(n.matches('#simple-catalog')||n.querySelector('#simple-catalog')))))return;if(!frame)frame=requestAnimationFrame(()=>{frame=0;decorate();});});
 observer.observe(document.body,{childList:true,subtree:true});
 decorate();
})();