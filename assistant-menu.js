const norm=s=>String(s||'').toLocaleLowerCase('tr-TR').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i').replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
const themes=['Mevcut görünüm','Favorilerim','Canlı şerit','Renkli başlıklar','İkonlu liste'];
const colors=['Mevcut renk','Lacivert','Turkuaz','Mavi','Mor','Yeşil','Bordo','Gri'];
export function createMenuAssistant(api){
 const root=()=>document.getElementById('simple-admin-menu');
 const groups=()=>[...(root()?.querySelectorAll('.sectioned-menu-group')||[])];
 const title=g=>g.querySelector(':scope > summary > span')?.textContent.trim()||'';
 const buttons=()=>[...(root()?.querySelectorAll('.sectioned-menu-item')||[])].filter(b=>!b.hidden&&!b.disabled);
 const label=b=>b.querySelector('strong')?.textContent.trim()||'';
 const enabled=()=>api.admin();
 const owner=()=>enabled()&&api.owner();
 function click(b){if(!enabled()||!b?.isConnected||b.hidden||b.disabled||!root()?.contains(b))throw Error('Bölüm veya yetkin değişti. Menüyü yeniden aç.');b.click();}
 function group(name){const hits=groups().filter(g=>norm(title(g))===norm(name));if(hits.length!==1)throw Error('Bölüm adı bulunamadı. Menüdeki başlığı yaz.');return hits[0];}
 function targets(){
  if(!enabled())return [];
  const out=[];
  for(const b of buttons()){
   const n=label(b);if(!n)continue;
   if(b.hasAttribute('data-layout-editor')){
    const g=b.closest('.sectioned-menu-group');if(g)out.push({label:title(g)+' · Sıralama / Renk',key:'menu_layout',open:()=>click(b)});
   }else if(b.hasAttribute('data-quick-editor'))out.push({label:'Hızlı işlemler sıralaması',key:'quick_order',open:()=>click(b)});
   else out.push({label:n,key:'menu '+norm(n),open:()=>click(b)});
  }
  for(const t of (api.native?.()||[]))if(!out.some(x=>norm(x.label)===norm(t.label)))out.push(t);
  out.push({label:'Tema Seçimleri',key:'menu_theme',open:()=>api.openTheme()});
  return out;
 }
 async function themePanel(){
  if(!enabled())throw Error('Yönetici yetkin yok.');
  return api.openTheme();
 }
 async function themeChange(kind,value){
  if(!owner()||!window.MKSK_CLUB_THEME?.canEdit())throw Error('Tema ayarını yalnız kulüp sahibi değiştirebilir.');
  const p=await themePanel(),sel=p.querySelector(kind==='theme'?'.ma-theme-select':'.ma-list-select');
  const matches=[...sel.options].filter(o=>norm(o.textContent)===norm(value));
  if(matches.length!==1)throw Error('Seçenek bulunamadı.');
  const v=matches[0].value,field=kind==='theme'?'theme':'player_list';
  sel.value=v;sel.dispatchEvent(new Event('change',{bubbles:true}));
  if(kind==='theme')p.querySelector('.ma-apply').click();
  await api.wait(()=>window.MKSK_CLUB_THEME?.read(kind==='theme'?'mksk-menu-appearance-v1':'mksk-player-list-appearance-v1')===v);
 }
 async function layout(kind,name,values){
  if(!owner())throw Error('Menü ayarlarını yalnız kulüp sahibi değiştirebilir.');
  const g=group(name),b=g.querySelector('[data-layout-editor]');
  if(!b)throw Error('Bu bölümün sıralama ayarı bulunamadı.');
  click(b);
  const d=await api.wait(()=>document.querySelector('.mksk-layout-dialog[open] .ml-actions')?.closest('dialog'));
  const save=[...d.querySelectorAll('.ml-actions button')].find(x=>norm(x.textContent)==='kaydet');
  await api.wait(()=>save&&!save.disabled);
  if(kind==='color'){
   const c=[...d.querySelectorAll('.ml-colors button')].find(x=>norm(x.textContent)===norm(values));
   if(!c){d.close();throw Error('Renk bulunamadı.');}c.click();
  }else{
   const rows=()=>[...d.querySelectorAll('.ml-row')];
   const rowName=r=>r.querySelector('span')?.textContent.replace(/^\d+\.\s*/,'').trim()||'';
   const list=Array.isArray(values)?values:[],current=rows().map(rowName);
   if(!list.length||new Set(list.map(norm)).size!==list.length||list.some(v=>current.filter(n=>norm(n)===norm(v)).length!==1)){
    d.close();throw Error('İşlem adları tek tek eşleşmeli. Bölümdeki tam adları kullan.');
   }
   for(let i=0;i<list.length;i++){
    let guard=0;
    while(guard++<current.length){
     const rs=rows(),j=rs.findIndex(r=>norm(rowName(r))===norm(list[i]));
     if(j===i)break;if(j<i||j<0)throw Error('Sıra değiştirilemedi.');
     rs[j].querySelector('button').click();
    }
   }
  }
  save.click();
  await api.wait(()=>{if(!d.open||!d.isConnected)return true;const msg=d.querySelector('[role=status]')?.textContent||'';if(msg&&save&&!save.disabled)throw Error(msg);return false;});
 }
 function action(text){
  if(!enabled())return null;
  const parts=String(text||'').split('|').map(x=>x.trim()),h=parts[0].match(/^(.+?)\s*:\s*(.+)$/s);
  if(h){
   const k=norm(h[1]),v=h[2].trim();
   if(['tema uygula','ana tema uygula','oyuncu listesi gorunumu','menu sirala','menu rengi','hizli islemleri sirala'].includes(k)){
    if(!owner())return {summary:'Bu ayarları yalnız kulüp sahibi değiştirebilir.'};
    const bad=summary=>({summary});
    if(['tema uygula','ana tema uygula'].includes(k)){
     const t=themes.find(x=>norm(x)===norm(v));if(!t||parts.length!==1)return bad('Tema uygula: '+themes.join(' / '));
     return {summary:'Tüm kulüp için ana tema · '+t,run:()=>themeChange('theme',t)};
    }
    if(k==='oyuncu listesi gorunumu'){
     const t=['Mevcut liste','Durum etiketli liste'].find(x=>norm(x)===norm(v));
     if(!t||parts.length!==1)return bad('Oyuncu listesi görünümü: Mevcut liste / Durum etiketli liste');
     return {summary:'Tüm kulüp için oyuncu listesi · '+t,run:()=>themeChange('list',t)};
    }
    if(k==='menu rengi'){
     const c=colors.find(x=>norm(x)===norm(parts[1]));
     if(parts.length!==2||!c)return bad('Menü rengi: Bölüm | '+colors.join(' / '));
     return {summary:v+' · Sıralama / Renk düğmesi · '+c,run:()=>layout('color',v,c)};
    }
    const name=k==='hizli islemleri sirala'?'HIZLI İŞLEMLER':v;
    const list=(k==='hizli islemleri sirala'?v:parts[1]||'').split(',').map(x=>x.trim()).filter(Boolean);
    if(!list.length||parts.length!==(k==='hizli islemleri sirala'?1:2))return bad('Menü sırala: Bölüm | Önce gelecek işlem, sonraki işlem');
    return {summary:name+' · Önce '+list.join(', ')+' · Diğerleri mevcut sırada kalır.',run:()=>layout('order',name,list)};
   }
  }
  const raw=norm(text);
  if(['favorileri sec ac','favori menuler ac'].includes(raw))return {summary:'Favori menü seçimi açılacak.',run:async()=>{const p=await themePanel();p.open=true;p.querySelector('.ma-fav-settings').hidden=false;p.querySelector('.ma-fav-settings').open=true;}};
  if(['tema secimleri ac','ana tema ac','tema ac'].includes(raw))return {summary:'Tema seçimleri açılacak.',run:()=>themePanel()};
  if(['sag menuyu ac','menuyu ac','menuyu ac','menu ac'].includes(raw))return {summary:'Yönetici menüsü açılacak.',run:()=>api.openMenu()};
  const m=raw.match(/^(.+?) (ac|goster|goruntule)$/);
  if(!m)return null;
  const hits=targets().filter(t=>norm(t.label)===m[1]);
  if(hits.length!==1)return null;
  return {summary:hits[0].label+' açılacak.',run:()=>hits[0].open()};
 }
 return {targets,action};
}
