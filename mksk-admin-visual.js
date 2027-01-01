const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=v=>v==null?'—':Number(v).toLocaleString('tr-TR',{maximumFractionDigits:1});
const day=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Istanbul'}).format(new Date());
const fmt=d=>d?String(d).slice(0,10).split('-').reverse().join('.'):'—';
const paths={
 bell:'<path d="M18 9a6 6 0 0 0-12 0c0 5-3 5-3 8h18c0-3-3-3-3-8ZM10 20h4"/>',
 users:'<circle cx="9" cy="7" r="3"/><path d="M3 21v-3a6 6 0 0 1 12 0v3M16 4a3 3 0 0 1 0 6m1 3a5 5 0 0 1 4 5v3"/>',
 user:'<circle cx="12" cy="7" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',
 calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18m-14 4h3m3 0h3m-9 3h3"/>',
 search:'<circle cx="10" cy="10" r="6"/><path d="m15 15 6 6"/>',
 trophy:'<path d="M8 3h8v7a4 4 0 0 1-8 0V3Zm0 2H4v2a4 4 0 0 0 4 4m8-6h4v2a4 4 0 0 1-4 4m-4 3v5m-5 2h10"/>',
 ball:'<circle cx="12" cy="12" r="9"/><path d="m12 8 4 3-2 5h-4l-2-5 4-3Zm0-5v5m9 3h-5m-2 5 3 4m-7-4-3 4m1-9H3"/>',
 chart:'<path d="M3 21h18M6 17v-5m6 5V7m6 10V3"/>',
 medal:'<circle cx="12" cy="15" r="5"/><path d="m8 11-4-8h5l3 6 3-6h5l-4 8"/>',
 shield:'<path d="m12 3-8 3v6c0 5 4 8 8 10 4-2 8-5 8-10V6l-8-3Z"/>',
 cake:'<path d="M3 13h18v8H3Zm0 3c3 3 5-3 8 0s5-3 10 0M7 13V9m5 4V8m5 5V9M7 6v1m5-2v1m5 0v1"/>',
 bolt:'<path d="m13 2-9 12h7l-1 8 10-13h-8Z"/>',
 radio:'<circle cx="12" cy="12" r="2"/><path d="M8 8a6 6 0 0 0 0 8m8-8a6 6 0 0 1 0 8M5 5a10 10 0 0 0 0 14M19 5a10 10 0 0 1 0 14"/>',
 check:'<rect x="4" y="4" width="16" height="17" rx="2"/><path d="M9 4V2h6v2m-7 9 3 3 5-6"/>',
 gear:'<circle cx="12" cy="12" r="4"/><path d="m9 3 1-1h4l1 3 3 1 3-1 2 4-2 2v3l2 2-2 4-3-1-3 1-1 3h-4l-1-3-3-1-3 1-2-4 2-2v-3L1 9l2-4 3 1 3-1Z"/>',
 file:'<path d="M5 3h10l5 5v13H5Zm10 0v6h5M8 13h9m-9 4h9"/>',
 arrow:'<path d="m9 5 7 7-7 7"/>'
};
const ico=k=>`<svg class="av-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${paths[k]||paths.chart}</svg>`;
const css=`
body[data-mksk-admin-visual="on"]{background:#071e36!important}
body[data-mksk-admin-visual="on"] .shell > .topbar,body[data-mksk-admin-visual="on"] .shell > .mksk-header-tools{display:none!important}
body[data-mksk-admin-visual="on"] #admin-view > .admin-heading{display:none!important}
body[data-mksk-admin-visual="on"] .shell{max-width:850px!important;padding:12px!important;margin:0 auto!important}
body[data-mksk-admin-visual="on"] #easy-bottom{background:#09243e!important;border:1px solid #24566b!important;box-shadow:0 -3px 16px #102c4926!important}
body[data-mksk-admin-visual="on"] #easy-bottom button{color:#e1f0fa!important;background:transparent!important;border-color:transparent!important}
body[data-mksk-admin-visual="on"] #easy-bottom button[aria-current="true"]{color:#38e2d2!important;background:#10505b!important;border-radius:12px!important}
#mksk-admin-visual{--nav:#102d4b;--teal:#007c80;--ink:#102d49;--line:#a9c8da;display:grid;gap:9px;color:var(--ink);font-family:system-ui,-apple-system,Segoe UI,sans-serif;font-size:13px;line-height:1.35;width:100%;min-width:0;padding:12px 12px 16px;background:linear-gradient(155deg,#071e36,#103454 65%,#0b3448);border-radius:19px}
#mksk-admin-visual[hidden]{display:none!important}#mksk-admin-visual *{box-sizing:border-box;min-width:0;overflow-wrap:anywhere}
#mksk-admin-visual .av-icon{width:22px;height:22px;flex:0 0 22px;display:block}
#mksk-admin-visual button{font:inherit;cursor:pointer;white-space:normal;line-height:1.25;min-height:40px}
#mksk-admin-visual button:focus-visible{outline:3px solid #00acb3;outline-offset:2px}
#mksk-admin-visual .av-header{background:linear-gradient(120deg,#081d35,#103958);color:#fff;border-radius:13px;padding:12px;border:1px solid #36657c;position:relative;overflow:hidden}
#mksk-admin-visual .av-brand{display:flex;align-items:center;gap:10px;position:relative;z-index:1}
#mksk-admin-visual .av-logo{width:56px;height:56px;object-fit:contain;border:2px solid #40d9ce;border-radius:50%;background:#102a54;flex-shrink:0}
#mksk-admin-visual .av-brand-text{flex:1;display:grid;gap:3px}#mksk-admin-visual .av-brand-text b{font-size:clamp(13px,3.8vw,20px);line-height:1.18;font-weight:850}#mksk-admin-visual .av-brand-text small{font-size:10px;color:#5ce4da;font-weight:750;letter-spacing:.04em}
#mksk-admin-visual .av-header-actions{display:flex;gap:5px;align-items:center}#mksk-admin-visual .av-header-actions button{display:grid;place-items:center;position:relative;background:#154663;border:1px solid #46748c;color:#6bf0e1;border-radius:10px;padding:7px;min-height:38px;min-width:38px}#mksk-admin-visual .av-count{font-size:12px;font-weight:800;color:#fff}#mksk-admin-visual .av-badge{position:absolute;right:-3px;top:-5px;background:#b8293b;color:white;border-radius:20px;padding:1px 5px;font-size:10px;font-weight:800}
#mksk-admin-visual .av-dates{display:grid;grid-template-columns:1fr 1.25fr;gap:7px;margin-top:10px}#mksk-admin-visual .av-date{border:1px solid #54869c;border-radius:9px;padding:6px 8px;display:flex;align-items:center;gap:6px;color:#e9f9ff;font-size:11px;font-weight:750}#mksk-admin-visual .av-date .av-icon{width:16px;height:16px;flex-basis:16px;color:#56e3d8}
#mksk-admin-visual .av-tools{display:grid;gap:6px}#mksk-admin-visual .av-tools button{display:flex;align-items:center;gap:9px;border-radius:9px;padding:8px 12px;font-size:13px;font-weight:800}#mksk-admin-visual .av-mode{background:#0c2b48;color:#fff;border:1px solid #80a9bf}#mksk-admin-visual .av-search{background:#eff6fa;color:#24445e;border:1px solid #a7cbdc}#mksk-admin-visual .av-tools .av-icon{color:#008d8c}#mksk-admin-visual .av-mode .av-icon{color:#4ce4d6}#mksk-admin-visual .av-tools button span{flex:1;text-align:left}
#mksk-admin-visual .av-flag{display:flex;align-items:center;gap:10px;background:linear-gradient(105deg,#09233b,#164663 75%,#087d83);border:1px solid #54839a;border-radius:9px;padding:7px 11px;color:#fff;position:relative;overflow:hidden}#mksk-admin-visual .av-flag img{width:29px;height:29px;object-fit:contain;border-radius:50%}#mksk-admin-visual .av-flag b{font-size:17px;font-style:italic}#mksk-admin-visual .av-flag small{font-size:12px;color:#d9edf4}
#mksk-admin-visual .av-box{background:#f1f7fa;border:1px solid #80aac1;border-radius:12px;overflow:hidden;box-shadow:0 2px 5px #001b3220}
#mksk-admin-visual .av-head{display:flex;align-items:center;gap:8px;background:linear-gradient(110deg,#10314f 0%,#123956 80%,#087d83 100%);color:#fff;font-size:14px;font-weight:850;padding:8px 11px;margin:0;letter-spacing:.02em;border-bottom:2px solid #23bdb7}#mksk-admin-visual .av-head .av-icon{color:#65e6d8;width:19px;height:19px;flex-basis:19px}#mksk-admin-visual .av-head span{flex:1}#mksk-admin-visual .av-head b{font-size:11px;border-radius:12px;background:#1b6773;color:#fff;padding:3px 7px}
#mksk-admin-visual .av-body{padding:8px}#mksk-admin-visual .av-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px}#mksk-admin-visual .av-metric{background:#dfedf4;border-radius:8px;padding:7px 3px;text-align:center;display:grid;align-content:center;gap:2px}#mksk-admin-visual .av-metric b{font-size:20px;line-height:1.15}#mksk-admin-visual small{font-size:11px;line-height:1.35}#mksk-admin-visual .av-win{background:#ccefe1;color:#104b3d}#mksk-admin-visual .av-loss{background:#f6dce0;color:#732333}#mksk-admin-visual .av-metric small{font-size:10px;font-weight:750}
#mksk-admin-visual .av-leaders{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:5px}#mksk-admin-visual .av-leader{background:#e4eff5;border:1px solid #b6cedd;border-radius:8px;padding:7px 4px;display:grid;justify-items:center;align-content:start;text-align:center;gap:3px}#mksk-admin-visual .av-leader .av-icon{color:#087b78;width:20px;height:20px}#mksk-admin-visual .av-leader b{font-size:13px;color:#0e394d}#mksk-admin-visual .av-leader strong{font-size:14px}#mksk-admin-visual .av-leader small{color:#35546a;font-size:10px;font-weight:650}
#mksk-admin-visual .av-pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}#mksk-admin-visual .av-pair .av-head{font-size:12px;padding:7px;gap:5px}#mksk-admin-visual .av-pair .av-head .av-icon{width:16px;height:16px;flex-basis:16px}#mksk-admin-visual .av-row{display:flex;align-items:center;justify-content:space-between;gap:6px;padding:6px 2px;border-bottom:1px solid #b6cddc;font-size:12px}#mksk-admin-visual .av-row:last-child{border:0}#mksk-admin-visual .av-row span{color:#34536a}#mksk-admin-visual .av-muted{font-size:11px;color:#405b70}
#mksk-admin-visual .av-yellow{background:#f0c65e;border-color:#a77720;color:#382600}#mksk-admin-visual .av-yellow .av-head{background:#e2b247;color:#352300;border-color:#b1842b}#mksk-admin-visual .av-yellow .av-head .av-icon{color:#573900}#mksk-admin-visual .av-yellow .av-row{background:#fff3d3;border:1px solid #d4a640;border-radius:7px;padding:7px 9px;margin:3px 0;color:#382600}#mksk-admin-visual .av-yellow .av-row span{color:#543800}
#mksk-admin-visual .av-actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}#mksk-admin-visual .av-action{display:flex;align-items:center;gap:8px;text-align:left;color:#102d49;background:#e8f2f7;border:1px solid #9ebed2;border-radius:9px;padding:8px;font-weight:750;min-height:45px}#mksk-admin-visual .av-action > .av-icon{color:#087c78}#mksk-admin-visual .av-action .av-copy{flex:1;display:grid;gap:2px}#mksk-admin-visual .av-action small{font-size:10px;color:#38556b;font-weight:500}#mksk-admin-visual .av-action .av-arrow{width:13px;height:13px;flex-basis:13px;color:#284d67}#mksk-admin-visual .av-management .av-actions{grid-template-columns:1fr}#mksk-admin-visual .av-management .av-head{background:linear-gradient(110deg,#22294c,#493476 80%,#7751a5);border-color:#9a79d0}
@media(max-width:520px){#mksk-admin-visual{padding:8px;gap:7px;border-radius:13px}#mksk-admin-visual .av-header{padding:8px}#mksk-admin-visual .av-logo{width:43px;height:43px}#mksk-admin-visual .av-brand{gap:6px}#mksk-admin-visual .av-header-actions{gap:3px}#mksk-admin-visual .av-header-actions button{padding:5px;min-width:30px;min-height:32px}#mksk-admin-visual .av-header-actions .av-icon{width:17px;height:17px;flex-basis:17px}#mksk-admin-visual .av-leaders{grid-template-columns:repeat(3,minmax(0,1fr))}#mksk-admin-visual .av-action{gap:5px;padding:6px}#mksk-admin-visual .av-action > .av-icon{width:17px;height:17px;flex-basis:17px}#mksk-admin-visual .av-action .av-arrow{width:10px;height:10px;flex-basis:10px}#mksk-admin-visual .av-action b{font-size:12px}#mksk-admin-visual .av-date{font-size:10px;padding:5px;gap:3px}#mksk-admin-visual .av-pair .av-row{flex-wrap:wrap}}
@media(max-width:350px){#mksk-admin-visual .av-pair{grid-template-columns:1fr}#mksk-admin-visual .av-grid{grid-template-columns:repeat(2,minmax(0,1fr))}#mksk-admin-visual .av-dates{grid-template-columns:1fr}#mksk-admin-visual .av-actions{grid-template-columns:1fr}}

#mksk-admin-visual .av-team-layout{display:grid;grid-template-columns:minmax(76px, .9fr) minmax(0,3fr);gap:6px;align-items:stretch}
#mksk-admin-visual .av-success{display:grid;align-content:center;justify-items:center;text-align:center;background:#a8eac7;color:#103d30;border:1px solid #66b693;border-radius:8px;padding:5px}
#mksk-admin-visual .av-success b{font-size:clamp(23px,6vw,42px);line-height:1.1;font-weight:900}
#mksk-admin-visual .av-team-numbers{display:grid;gap:5px}
#mksk-admin-visual .av-team-stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px}
#mksk-admin-visual .av-team-stats .av-metric{padding:4px 2px}
#mksk-admin-visual .av-team-stats .av-metric b{font-size:17px}
#mksk-admin-visual .av-leaders{grid-template-columns:repeat(5,minmax(0,1fr))}
#mksk-admin-visual .av-leader{padding:6px 3px;gap:3px}
#mksk-admin-visual .av-leader b{background:#a8eac7;border-radius:6px;padding:3px;width:100%}
#mksk-admin-visual .av-flag:after{content:"";position:absolute;right:0;top:0;width:42px;height:100%;background:#12d2c2;clip-path:polygon(100% 0,100% 100%,0 100%);pointer-events:none}
#mksk-admin-visual .av-action > .av-icon{color:#087a58}
@media(max-width:520px){
#mksk-admin-visual .av-leaders .av-leader{padding:5px 2px}
#mksk-admin-visual .av-leader b,#mksk-admin-visual .av-leader strong{font-size:10px;line-height:1.25}
#mksk-admin-visual .av-leader small{font-size:8px;line-height:1.25}
#mksk-admin-visual .av-leader .av-icon{width:17px;height:17px;flex-basis:17px}
#mksk-admin-visual .av-metric b{font-size:17px}
#mksk-admin-visual .av-metric small{font-size:8px}
}
 #mksk-admin-visual .av-penalty{align-items:flex-start;flex-direction:column;gap:2px}#mksk-admin-visual .av-penalty span{display:grid;gap:2px}#mksk-admin-visual .av-penalty small{font-weight:650;color:#543800}
body[data-mksk-admin-visual="on"] #simple-admin-menu{margin-top:12px!important}
#mksk-admin-visual .av-actions{grid-template-columns:1fr}
#mksk-admin-visual .av-all-menu{background:#0d3653;color:#fff;border:1px solid #42bfb9;border-radius:9px;font-weight:800;padding:10px}


/* Keep the same club palette on the other administrator pages and catalogs. */
body:has(#admin-view:not(.hidden)) .shell > .topbar{background:linear-gradient(110deg,#081d35,#123c55)!important;color:#fff!important;border:1px solid #49758a!important;border-radius:14px!important;padding:12px!important}
body:has(#admin-view:not(.hidden)) .shell > .topbar :is(h1,p){color:#edfaff!important;-webkit-text-fill-color:#edfaff!important;overflow-wrap:break-word}
body:has(#admin-view:not(.hidden)) .shell > .topbar .club-logo{border:2px solid #40d9ce!important;border-radius:50%!important}
body:has(#admin-view:not(.hidden)) #simple-admin-menu{background:#102e49!important;color:#e8f4fa!important;border:1px solid #49758a!important;border-radius:12px!important}
body:has(#admin-view:not(.hidden)) #simple-admin-menu .sectioned-menu-group>summary{background:#173d59!important;color:#fff!important;-webkit-text-fill-color:#fff!important}
body:has(#admin-view:not(.hidden)) #simple-admin-menu .sectioned-menu-item{background:#e6f0f5!important;color:#13344d!important;-webkit-text-fill-color:#13344d!important}
body:has(#admin-view:not(.hidden)) #simple-catalog{background:#102e49!important;color:#e8f4fa!important;border:1px solid #49758a!important}
body:has(#admin-view:not(.hidden)) #simple-catalog .simple-catalog-list button{background:#e6f0f5!important;color:#13344d!important;border:1px solid #83a7bb!important}
/* Keep labels intact on narrow screens and retain the existing menu actions. */
body[data-mksk-admin-visual="on"] .shell > .theme-controls{display:none!important}
#mksk-admin-visual *{overflow-wrap:normal;word-break:normal}
#mksk-admin-visual .av-flag img,#mksk-admin-visual .av-flag b{flex:0 0 auto}
#mksk-admin-visual .av-flag b,#mksk-admin-visual .av-success b{white-space:nowrap}
#mksk-admin-visual .av-flag small{flex:1;overflow-wrap:break-word;padding-right:12px}
#mksk-admin-visual .av-success b{font-size:clamp(21px,5.5vw,38px);letter-spacing:-.04em}
#mksk-admin-visual .av-success small{white-space:normal}
#mksk-admin-visual .av-leader b{overflow-wrap:break-word;word-break:normal}
#mksk-admin-visual .av-leader small{overflow-wrap:normal}
#mksk-admin-visual .av-head span{overflow-wrap:normal}
body[data-mksk-admin-visual="on"] #simple-admin-menu{background:#102e49!important;border:1px solid #49758a!important;border-radius:12px!important;color:#e8f4fa!important;padding:10px!important}
body[data-mksk-admin-visual="on"] #simple-admin-menu .simple-mode-row{color:#e8f4fa!important}
body[data-mksk-admin-visual="on"] #simple-admin-menu :is(button,.sectioned-menu-group>summary){background:#173d59!important;color:#fff!important;-webkit-text-fill-color:#fff!important;border:1px solid #4c8295!important;border-radius:9px!important}
body[data-mksk-admin-visual="on"] #simple-admin-menu .sectioned-menu-item{background:#e6f0f5!important;color:#13344d!important;-webkit-text-fill-color:#13344d!important}
body[data-mksk-admin-visual="on"] #simple-admin-menu .sectioned-menu-item :is(strong,small){color:#13344d!important;-webkit-text-fill-color:#13344d!important}
body[data-mksk-admin-visual="on"] #simple-admin-menu .simple-menu-help{color:#b8d4e2!important}
body:has(#mksk-admin-visual:not([hidden])) #simple-catalog{background:#102e49!important;color:#e8f4fa!important;border:1px solid #49758a!important}
body:has(#mksk-admin-visual:not([hidden])) #simple-catalog .simple-catalog-list button{background:#e6f0f5!important;color:#13344d!important;border:1px solid #83a7bb!important}
@media(max-width:760px){
#mksk-admin-visual .av-leaders{grid-template-columns:repeat(3,minmax(0,1fr))}
#mksk-admin-visual .av-leader b{font-size:12px}
}
@media(max-width:480px){
#mksk-admin-visual .av-team-layout{grid-template-columns:minmax(80px, .8fr) minmax(0,2fr)}
#mksk-admin-visual .av-team-numbers .av-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
#mksk-admin-visual .av-team-stats{grid-template-columns:repeat(2,minmax(0,1fr))}
#mksk-admin-visual .av-leaders{grid-template-columns:repeat(2,minmax(0,1fr))}
#mksk-admin-visual .av-leader:last-child:nth-child(odd){grid-column:1/-1}
#mksk-admin-visual .av-leader b,#mksk-admin-visual .av-leader strong{font-size:13px}
#mksk-admin-visual .av-leader small{font-size:10px}
#mksk-admin-visual .av-pair{grid-template-columns:1fr}
}

body[data-mksk-admin-visual="on"] #easy-bottom button[aria-current="true"] :is(span,svg){color:#38e2d2!important;-webkit-text-fill-color:#38e2d2!important}
body[data-mksk-admin-visual="on"] #easy-bottom button:not([aria-current="true"]) :is(span,svg){color:#e1f0fa!important;-webkit-text-fill-color:#e1f0fa!important}
#mksk-admin-visual .av-leader b{white-space:normal;overflow-wrap:break-word}

/* The home dashboard owns the header and summaries. Keep the full menu below it. */
body[data-mksk-admin-visual="on"] :is(.club-foundation-banner,.mksk-visible-mode-switch.admin,#club-search-launch,#admin-quick-overview,#team-summary,#birthday-notice,#easy-leave-home){display:none!important}
body[data-mksk-admin-visual="on"] #admin-view > .club-team-overview{display:none!important}
body[data-mksk-admin-visual="on"] #simple-admin-menu > .sectioned-menu-brand{display:none!important}
body[data-mksk-admin-visual="on"] #simple-admin-menu .sectioned-menu-group{border:1px solid #608da5!important;border-radius:11px!important;overflow:hidden;margin:7px 0!important}
body[data-mksk-admin-visual="on"] #simple-admin-menu .sectioned-menu-group>summary{background:linear-gradient(110deg,#10314f,#087d83)!important;color:white!important;-webkit-text-fill-color:white!important;padding:9px 11px!important;min-height:38px!important}
body[data-mksk-admin-visual="on"] #simple-admin-menu .sectioned-menu-item{padding:7px 10px!important;min-height:42px!important;gap:8px!important}
body[data-mksk-admin-visual="on"] #simple-admin-menu .sectioned-menu-item strong{font-size:13px!important}
body[data-mksk-admin-visual="on"] #simple-admin-menu .sectioned-menu-item small{font-size:10px!important}
#mksk-admin-visual .av-flag b{font-size:15px;white-space:nowrap;flex:none}
#mksk-admin-visual .av-success b{font-size:clamp(17px,4.5vw,28px);white-space:nowrap;letter-spacing:-.04em}
#mksk-admin-visual .av-birth-edit{margin-top:7px;background:#164963;color:#fff;border:1px solid #5894a5;border-radius:8px;padding:6px 9px;font-size:11px;min-height:34px}
body[data-mksk-admin-visual="on"] #admin-view .so-leaders{display:none!important}

#mksk-admin-visual .av-header-actions [data-av-open="notifications"]{color:#39e5d5!important;background:#123d54!important;border:1px solid #4b9eaa!important}
#mksk-admin-visual .av-header-actions [data-av-open="notifications"] .av-badge{background:#e43d4e!important;color:#fff!important;border:1px solid #ff9aa1}
#mksk-admin-visual .av-quick .av-actions{grid-template-columns:repeat(2,minmax(0,1fr))}
#mksk-admin-visual .av-management .av-actions{grid-template-columns:1fr}
#mksk-admin-visual .av-action>.av-icon{color:#087a58}
@media(max-width:350px){#mksk-admin-visual .av-quick .av-actions{grid-template-columns:1fr}}
body[data-mksk-admin-visual="on"]:has(#mksk-admin-visual [data-av-open="roster"]) #simple-admin-menu [data-menu-label="OYUNCU İŞLEMLERİ"]{display:none!important}
body[data-mksk-admin-visual="on"]:has(#mksk-admin-visual [data-av-open="match"]) #simple-admin-menu [data-menu-label="MAÇ İŞLEME MERKEZİ"]{display:none!important}
body[data-mksk-admin-visual="on"]:has(#mksk-admin-visual [data-av-open="lineup"]) #simple-admin-menu [data-menu-label="KADRO OLUŞTUR"]{display:none!important}
body[data-mksk-admin-visual="on"]:has(#mksk-admin-visual [data-av-open="live"]) #simple-admin-menu [data-menu-label="CANLI MAÇ TAKİBİ"]{display:none!important}
body[data-mksk-admin-visual="on"]:has(#mksk-admin-visual [data-av-open="report"]) #simple-admin-menu [data-menu-label="GENEL RAPOR"]{display:none!important}
body[data-mksk-admin-visual="on"]:has(#mksk-admin-visual [data-av-open="attendance"]) #simple-admin-menu [data-menu-label="MKSK PUANTAJ"]{display:none!important}
body[data-mksk-admin-visual="on"]:has(#mksk-admin-visual [data-av-open="access"]) #simple-admin-menu [data-menu-label="YETKİLENDİRME"]{display:none!important}
body[data-mksk-admin-visual="on"]:has(#mksk-admin-visual [data-av-open="letters"]) #simple-admin-menu [data-menu-label="RESMÎ YAZILAR VE TEBLİĞLER"]{display:none!important}

#mksk-admin-visual .av-leave-person{font-size:12px;color:#23465d;line-height:1.45;padding:3px 2px}
#mksk-admin-visual .av-leave-person b{font-weight:750;color:#102d49}
#mksk-admin-visual .av-leave-person span{font-weight:500;color:#45657b}
body[data-mksk-admin-visual="on"] #simple-admin-menu .sectioned-menu-item strong,
body[data-mksk-admin-visual="on"] #simple-admin-menu .sectioned-menu-item span{color:#102d49!important;-webkit-text-fill-color:#102d49!important}
body[data-mksk-admin-visual="on"] #simple-admin-menu .sectioned-menu-item small{color:#38556b!important;-webkit-text-fill-color:#38556b!important}
#mksk-admin-visual .av-header-actions [data-av-open="notifications"]{border:2px solid #38e2d2!important;box-shadow:0 0 0 2px #10344d,0 0 0 4px #178d93,0 0 12px #38e2d266!important;color:#5df6e5!important;margin:4px}
#mksk-admin-visual .av-header-actions [data-av-open="notifications"] .av-badge{background:#e43d4e!important;color:#fff!important}

/* Compact layout matching the selected mobile design. */
#mksk-admin-visual .av-team-layout{grid-template-columns:minmax(85px,28%) minmax(0,1fr);gap:8px}
#mksk-admin-visual .av-team-numbers{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}
#mksk-admin-visual .av-team-numbers .av-grid,#mksk-admin-visual .av-team-numbers .av-team-stats{display:contents}
#mksk-admin-visual .av-team-numbers .av-metric{padding:7px 3px;min-width:0}
#mksk-admin-visual .av-success b{font-size:clamp(20px,4.6vw,34px);white-space:nowrap}
#mksk-admin-visual .av-leaders{grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}
#mksk-admin-visual .av-leader{padding:8px 5px;gap:4px}
#mksk-admin-visual .av-leader:last-child:nth-child(odd){grid-column:1/-1}
#mksk-admin-visual .av-leader b{font-size:clamp(11px,2.9vw,15px);overflow-wrap:break-word}
#mksk-admin-visual .av-leader strong{font-size:14px}
#mksk-admin-visual .av-leader small{font-size:11px}
#mksk-admin-visual .av-header-actions [data-av-open="notifications"]{
 min-width:46px!important;min-height:46px!important;padding:8px!important;
 border:2px solid #ffd34d!important;border-radius:14px!important;
 color:#ffe16a!important;background:#163b51!important;
 box-shadow:0 0 0 3px #ffd34d,0 0 13px #ffd34d66!important;margin:3px!important;
}
#mksk-admin-visual .av-header-actions [data-av-open="notifications"] .av-icon{width:26px;height:26px}
#mksk-admin-visual .av-header-actions [data-av-open="notifications"] .av-badge{background:#c72d3f!important;color:white!important}
@media(max-width:360px){
 #mksk-admin-visual .av-header-actions [data-av-open="notifications"]{min-width:38px!important;min-height:38px!important;padding:5px!important}
 #mksk-admin-visual .av-team-layout{grid-template-columns:minmax(75px,27%) minmax(0,1fr);gap:4px}
}

/* Paired permission and weekly birthday cards. */
#mksk-admin-visual .av-pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;align-items:start}
#mksk-admin-visual .av-pair .av-head{font-size:clamp(10px,2.8vw,14px);padding:8px 6px;gap:5px;flex-wrap:wrap;line-height:1.25}
#mksk-admin-visual .av-pair .av-head span{flex:1;min-width:0}
#mksk-admin-visual .av-pair .av-head>b{font-size:10px;white-space:nowrap;background:#08787b;color:#fff;padding:3px 6px;border-radius:10px}
#mksk-admin-visual .av-compact .av-body{padding:5px 8px}
#mksk-admin-visual .av-compact-detail summary{display:flex;justify-content:space-between;align-items:center;gap:4px;cursor:pointer;list-style:none;padding:7px 0;color:#16384d;font-size:12px}
#mksk-admin-visual .av-compact-detail summary::-webkit-details-marker{display:none}
#mksk-admin-visual .av-compact-detail summary span{display:flex;align-items:center;gap:4px;min-width:0}
#mksk-admin-visual .av-compact-detail summary .av-icon{width:15px;height:15px;flex-basis:15px;color:#087e80}
#mksk-admin-visual .av-compact-detail summary strong{white-space:nowrap;color:#086568}
#mksk-admin-visual .av-compact-detail+.av-compact-detail,#mksk-admin-visual .av-compact-person+.av-compact-person{border-top:1px solid #b6cddc}
#mksk-admin-visual .av-compact-person{display:flex;align-items:center;justify-content:space-between;gap:4px;padding:6px 0;font-size:12px;color:#153b50;flex-wrap:wrap}
#mksk-admin-visual .av-compact-person b{font-weight:800;overflow-wrap:anywhere}
#mksk-admin-visual .av-compact-person small{font-size:11px;color:#385b70;white-space:nowrap}
#mksk-admin-visual .av-compact .av-birth-edit{font-size:10px;min-height:30px;padding:4px 6px}

/* Compact team summary and leaders. */
#mksk-admin-visual .av-box:has(.av-team-layout) .av-body{padding:6px}
#mksk-admin-visual .av-team-layout{gap:5px}
#mksk-admin-visual .av-team-numbers{gap:4px}
#mksk-admin-visual .av-team-numbers .av-metric{padding:4px 2px;gap:1px}
#mksk-admin-visual .av-team-numbers .av-metric b{font-size:17px}
#mksk-admin-visual .av-team-numbers .av-metric small{font-size:9px}
#mksk-admin-visual .av-success b{font-size:clamp(19px,4.3vw,30px)}
#mksk-admin-visual .av-success small{font-size:10px}
#mksk-admin-visual .av-streak{margin:5px 0 0;padding:4px 7px;border-radius:6px;font-size:12px;font-weight:750;background:#e1eaf1;color:#294b61}
#mksk-admin-visual .av-streak[data-kind="win"]{background:#d2efdf;color:#14543a}
#mksk-admin-visual .av-streak[data-kind="loss"]{background:#f6dce0;color:#782537}
#mksk-admin-visual .av-box:has(.av-leaders) .av-body{padding:6px}
#mksk-admin-visual .av-leaders{gap:5px}
#mksk-admin-visual .av-leader{padding:4px 5px!important;gap:2px;align-content:center}
#mksk-admin-visual .av-leader .av-icon{width:15px;height:15px}
#mksk-admin-visual .av-leader b,#mksk-admin-visual .av-leader strong{font-size:12px!important;line-height:1.2}
#mksk-admin-visual .av-leader small{font-size:9px!important;line-height:1.2}

/* Match other menu names to the quick-action typography. */
body[data-mksk-admin-visual="on"] #simple-admin-menu :is(.sectioned-menu-item strong,.sectioned-menu-group>summary),
#simple-catalog .easy-catalog-groups button strong{
 font-family:system-ui,-apple-system,Segoe UI,sans-serif!important;
 font-size:13px!important;font-weight:750!important;font-style:normal!important;
 line-height:1.3!important;letter-spacing:normal!important;text-transform:none!important;
}
body[data-mksk-admin-visual="on"] #simple-admin-menu .sectioned-menu-item small,
#simple-catalog .easy-catalog-groups button small{
 font-family:system-ui,-apple-system,Segoe UI,sans-serif!important;
 font-size:10px!important;font-weight:500!important;line-height:1.35!important;
}

/* Compact team summary: eight small tiles, with a compact success tile. */
#mksk-admin-visual .av-team-layout{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;align-items:stretch}
#mksk-admin-visual .av-team-numbers,#mksk-admin-visual .av-team-numbers .av-grid,#mksk-admin-visual .av-team-numbers .av-team-stats{display:contents}
#mksk-admin-visual .av-success{display:grid;align-content:center;gap:1px;padding:4px 2px;border-radius:7px}
#mksk-admin-visual .av-success b{font-size:18px!important;line-height:1.1;letter-spacing:0;white-space:nowrap}
#mksk-admin-visual .av-success small{font-size:9px!important;line-height:1.2}
#mksk-admin-visual .av-team-layout .av-metric{padding:4px 2px!important;border-radius:7px;gap:1px}
#mksk-admin-visual .av-team-layout .av-metric b{font-size:16px!important;line-height:1.1}
#mksk-admin-visual .av-team-layout .av-metric small{font-size:9px!important;line-height:1.15}
#mksk-admin-visual .av-box:has(.av-team-layout) .av-body,#mksk-admin-visual .av-box:has(.av-leaders) .av-body{padding:5px!important}
#mksk-admin-visual .av-box:has(.av-team-layout) .av-head,#mksk-admin-visual .av-box:has(.av-leaders) .av-head{padding:6px 8px;min-height:0;font-size:13px}
#mksk-admin-visual .av-leaders{gap:4px!important}
#mksk-admin-visual .av-leader{padding:3px 4px!important;gap:1px!important;border-radius:6px;min-height:0}
#mksk-admin-visual .av-leader .av-icon{width:13px!important;height:13px!important;flex-basis:13px}
#mksk-admin-visual .av-leader b{font-size:11px!important;padding:2px!important;line-height:1.15}
#mksk-admin-visual .av-leader strong{font-size:12px!important;line-height:1.15}
#mksk-admin-visual .av-leader small{font-size:9px!important;line-height:1.15}

/* Use the same compact tile layout for season leaders. */
#mksk-admin-visual .av-leaders{display:grid;grid-template-columns:repeat(4,minmax(0,1fr))!important;gap:4px!important;align-items:stretch}
#mksk-admin-visual .av-leaders .av-leader{grid-column:auto!important;min-width:0;padding:4px 2px!important;gap:2px!important;align-content:start}
#mksk-admin-visual .av-leaders .av-leader b{font-size:10px!important;line-height:1.2!important;overflow-wrap:break-word;word-break:normal}
#mksk-admin-visual .av-leaders .av-leader small{font-size:9px!important;line-height:1.2!important}
#mksk-admin-visual .av-leaders .av-leader strong{font-size:12px!important;line-height:1.15!important}
`;
const box=(title,icon,body,extra='',badge='')=>`<section class="av-box ${extra}"><h3 class="av-head">${ico(icon)}<span>${title}</span>${badge?`<b>${esc(badge)}</b>`:''}</h3><div class="av-body">${body}</div></section>`;
const metric=(label,v,cls='')=>`<div class="av-metric ${cls}"><b>${esc(v)}</b><small>${label}</small></div>`;
function leader(label,icon,rows,field,format,ratings={}){
 const valid=rows.filter(p=>p[field]!=null&&Number.isFinite(Number(p[field]))&&Number(p[field])>0);
 if(!valid.length)return `<div class="av-leader">${ico(icon)}<small>${label}</small><b>—</b></div>`;
 const max=Math.max(...valid.map(p=>Number(p[field]))),w=valid.filter(p=>Number(p[field])===max);
 const p=w[0],rated=ratings?.[p.id]?.rated_matches;
 const sub=w.length!==1?'Eşit lider · '+w.length+' oyuncu':field==='average_rating'?(rated==null?'':num(rated)+' puanlı maç'):field==='matches'?'Oynanan maç':field==='man_of_match'?num(p.matches)+' maç':'';
 return `<div class="av-leader">${ico(icon)}<small>${label}</small><b>${w.map(p=>esc(p.full_name)).join(' / ')}</b><strong>${format(max)}</strong>${sub?'<small>'+esc(sub)+'</small>':''}</div>`;
}
function birthdays(players){const now=day(),base=Date.parse(now+'T00:00:00Z'),year=Number(now.slice(0,4)),weekday=(new Date(base).getUTCDay()+6)%7;return players.filter(p=>p.birth_date).map(p=>{let md=p.birth_date.slice(5,10),d=Date.parse(year+'-'+md+'T00:00:00Z');if(d<base-weekday*86400000)d=Date.parse((year+1)+'-'+md+'T00:00:00Z');return {p,days:Math.round((d-base)/86400000)};}).filter(x=>x.days>=-weekday&&x.days<7-weekday).sort((a,b)=>a.days-b.days);}
function upcomingBirthdays(players){
 const now=day(),base=Date.parse(now+'T00:00:00Z'),year=Number(now.slice(0,4));
 return players.filter(p=>p.birth_date).map(p=>{
  const md=String(p.birth_date).slice(5,10);
  let date=Date.parse(year+'-'+md+'T00:00:00Z');
  if(date<base)date=Date.parse((year+1)+'-'+md+'T00:00:00Z');
  return {p,date,days:Math.round((date-base)/86400000)};
 }).filter(x=>Number.isFinite(x.days)&&x.days>=0&&x.days<=30).sort((a,b)=>a.days-b.days);
}
function clock(){return new Intl.DateTimeFormat('tr-TR',{timeZone:'Europe/Istanbul',hour:'2-digit',minute:'2-digit'}).format(new Date());}
const action=(label,key,icon,sub)=>`<button type="button" class="av-action" data-av-open="${key}">${ico(icon)}<span class="av-copy"><b>${label}</b><small>${sub}</small></span><svg class="av-icon av-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m9 5 7 7-7 7"/></svg></button>`;
let generation=0,cache=null,stamp=0,seasonKey='',ticker=null,bellObserver=null;
const adminBell=()=>document.querySelector('.mksk-notification-bell[data-notification-scope="admin"]');
export function renderAdminVisual(ctx){
 if(!document.getElementById('mksk-admin-visual-style')){let s=document.createElement('style');s.id='mksk-admin-visual-style';s.textContent=css;document.head.append(s);}
 if(!ctx.home){bellObserver?.disconnect();bellObserver=null;document.body.removeAttribute('data-mksk-admin-visual');generation++;if(ticker){clearInterval(ticker);ticker=null;}return;}
 const anchor=document.getElementById('simple-admin-menu');if(!anchor)return;
 document.body.dataset.mkskAdminVisual='on';let root=document.getElementById('mksk-admin-visual');if(!root){root=document.createElement('div');root.id='mksk-admin-visual';anchor.before(root);}root.hidden=false;
 const ticket=++generation;
 const draw=data=>{
  if(ticket!==generation||!root.isConnected)return;
  const o=data?.overview||{},players=data?.players||[],activeIds=new Set(players.map(p=>p.id)),rows=(data?.rows||[]).filter(p=>activeIds.has(p.id)),pen=data?.penalties,leaves=data?.leaves,birth=birthdays(players);
  const bell=adminBell(),countNode=bell?.querySelector('.notification-count'),badge=countNode&&!countNode.hidden?countNode.textContent.trim():'';
  const header=`<section class="av-header"><div class="av-brand"><img class="av-logo" src="güncel logo.jfif" alt="MKSK logosu"><div class="av-brand-text"><b>MECİDİYE KARAHİSAR SPOR KULÜBÜ</b><small>MKSK KULÜP YÖNETİM SİSTEMİ</small></div><div class="av-header-actions"><button type="button" data-av-open="notifications" aria-label="Bildirimler">${ico('bell')}${badge&&Number(badge)>0?`<span class="av-badge">${esc(badge)}</span>`:''}</button><button type="button" data-av-open="roster" aria-label="Takım listesi">${ico('users')}<span class="av-count">${data?.players?players.length:'—'}</span></button></div></div><div class="av-dates"><div class="av-date">${ico('calendar')}<span data-av-clock>${fmt(day())} · ${clock()}</span></div><div class="av-date">${ico('calendar')}<span>TAKIM KURULUŞ TARİHİ · 11.06.2008</span></div></div></section>
  <div class="av-tools"><button class="av-mode" type="button" data-av-open="profile">${ico('user')}<span>OYUNCU GÖRÜNÜMÜNE GEÇ</span>${ico('arrow')}</button><button class="av-search" type="button" data-av-open="search">${ico('search')}<span>OYUNCU ARA / FİLTRELE</span></button></div>
  <div class="av-flag"><img src="güncel logo.jfif" alt=""><b>MKSK</b><small>Kulüp Yönetimi, Kadro ve Sezon İşlemleri</small></div>`;
  const success=o.results_complete===false?null:(o.success??(Number(o.matches)>0?Number(o.wins)*100/Number(o.matches):null));
  const streakText=o.win_streak_complete===false?'Seri için maç kayıtları tamamlanmalı.':Number(o.win_streak)>0?Number(o.win_streak)+' maçtır kazanıyoruz':Number(o.loss_streak)>0?Number(o.loss_streak)+' maçtır kaybediyoruz':o.win_streak_complete===true?'Devam eden galibiyet veya mağlubiyet serisi yok.':'Seri bilgisi henüz yok.';
  const streakKind=Number(o.loss_streak)>0?'loss':Number(o.win_streak)>0?'win':'neutral';
  const team=box('TAKIM BAŞARISI','trophy',`<div class="av-team-layout"><div class="av-success"><b>${success==null?'—':'%'+num(success)}</b><small>${num(o.wins)} galibiyet / ${num(o.matches)} maç</small></div><div class="av-team-numbers"><div class="av-grid">${metric('MAÇ',num(o.matches))}${metric('GALİBİYET',num(o.wins),'av-win')}${metric('BERABERLİK',num(o.draws))}${metric('MAĞLUBİYET',num(o.losses),'av-loss')}</div><div class="av-team-stats">${metric('ATILAN GOL',num(o.goals))}${metric('YENİLEN GOL',num(o.conceded))}${metric('GALİBİYET SERİSİ',num(o.win_streak))}</div></div></div><p class="av-streak" data-kind="${streakKind}">${esc(streakText)}</p>`);
  const leaders=box('SEZON LİDERLERİ','medal',`<div class="av-leaders">${leader('GOL KRALI','ball',rows,'goals',v=>num(v)+' gol')}${leader('ASİST KRALI','radio',rows,'assists',v=>num(v)+' asist')}${leader('MAÇIN ADAMI','medal',rows,'man_of_match',v=>num(v)+' kez')}${leader('EN ÇOK MAÇA ÇIKAN','users',rows,'matches',v=>num(v)+' maç')}</div>`);
  const leaveBody=leaves==null?'<span class="av-muted">İzin bilgisi alınamadı.</span>':['player','manager'].map((kind,i)=>{
   const people=leaves.filter(x=>x.person_kind===kind);
   return `<details class="av-compact-detail"><summary><span>${ico('user')}<b>İzinli ${i?'yöneticiler':'oyuncular'}</b></span><strong>${people.length} ›</strong></summary>${people.map(x=>`<div class="av-compact-person"><b>${esc(x.person_name)}</b><small>${fmt(x.ends_on)}</small></div>`).join('')||'<small>İzinli kişi yok.</small>'}</details>`;
  }).join('');
  const upcomingTen=upcomingBirthdays(players).filter(x=>x.days<=10);
  const birthBody=data?.players==null?'<span class="av-muted">Doğum bilgileri alınamadı.</span>':upcomingTen.map(({p,date,days})=>`<div class="av-compact-person"><b>${esc(p.full_name)}</b><small>${fmt(new Date(date).toISOString())} · ${days===0?'Bugün':days+' gün kaldı'}</small></div>`).join('')||'<span class="av-muted">Önümüzdeki 10 günde doğum günü yok.</span>';
  const discipline=pen==null?'<span>Ceza bilgisi alınamadı.</span>':pen.map(p=>{
   const name=players.find(x=>x.id===p.player_id)?.full_name||rows.find(x=>x.id===p.player_id)?.full_name||'Oyuncu';
   const records=(data?.penaltyDetails||[]).filter(x=>x.player_id===p.player_id);
   const details=data?.served==null?'':records.map(x=>{
    const served=(x.served_matches||[]).length+(data?.served||[]).filter(y=>y.penalty_id===x.id).length;
    const total=Number(x.total_matches)||0,remaining=Math.max(0,total-served);
    if(!remaining)return '';
    const article=String(x.reason||'').match(/(?:T[İIıi]DM\s*)?madde\s*(\d+(?:[./-]\d+)?)/iu);
    const rule=article?(/t[ıiİI]dm/iu.test(article[0])?'TİDM ':'')+'MADDE '+article[1]:'Madde belirtilmemiş';
    return `<small>${esc(rule)} · ${num(total)} maç ceza · ${num(remaining)} maç kaldı</small>`;
   }).join('');
   return `<div class="av-row av-penalty"><b>${esc(name)}</b><span>${details||num(p.remaining)+' maç kaldı · Madde bilgisi alınamadı'}</span></div>`;
  }).join('')||'<span>Devam eden ceza yok.</span>';
  const actions=items=>`<div class="av-actions">${items.filter(x=>!x[4]||ctx.can(x[4])).map(([l,k,i,s])=>action(l,k,i,s)).join('')}</div>`;
  root.innerHTML=header+team+leaders+'<div class="av-pair">'+box('İZİN DURUMU','calendar',leaveBody,'av-compact')+box('10 GÜN İÇİNDE DOĞUM GÜNLERİ','cake',birthBody+(ctx.can('roster')?'<button type="button" class="av-birth-edit">Doğum tarihlerini düzenle</button>':''),'av-compact',data?.players==null?'—':upcomingTen.length+' kişi')+'</div>'+box('DİSİPLİN CEZASI','shield',discipline,'av-yellow',pen==null?'—':pen.length+' oyuncu')+
  box('HIZLI İŞLEMLER','bolt',actions([['Maç İşle','match','calendar','Maç planla, sonuç gir','matches'],['Kadro Oluştur','lineup','users','İlk 11 ve maç kadrosu','lineup'],['Canlı Maç Takibi','live','radio','Maçları anlık takip et','live_match'],['Oyuncu Yönetimi','roster','user','Oyuncu kaydı, sözleşme, durum','roster'],['Genel Rapor','report','chart','Sezon, performans, özet','analytics'],['MKSK Puantaj','attendance','check','Personel ve ekip puantajı','puantaj']]),'av-quick')+
  box('YÖNETİM VE İLETİŞİM','gear',actions([['Görevler','staff','check','Atanan ve bekleyen görevler','messages'],['Yetkilendirme','access','users','Panel erişim ve yetkiler','access'],['Resmî Yazılar','letters','file','Giden ve gelen yazılar']]),'av-management');
  root.querySelector('.av-birth-edit')?.addEventListener('click',()=>document.querySelector('#birthday-notice button')?.click());
  bellObserver?.disconnect();
  if(bell){const updateBadge=()=>{const target=root.querySelector('[data-av-open="notifications"]');if(!target)return;let mark=target.querySelector('.av-badge');const value=countNode&&!countNode.hidden?countNode.textContent.trim():'';if(value&&Number(value)>0){if(!mark){mark=document.createElement('span');mark.className='av-badge';target.append(mark);}mark.textContent=value;}else mark?.remove();};
   bellObserver=new MutationObserver(updateBadge);bellObserver.observe(bell,{attributes:true,childList:true,subtree:true,characterData:true});}
  root.querySelectorAll('[data-av-open]').forEach(b=>b.onclick=()=>{if(b.dataset.avOpen==='notifications'){const source=adminBell();if(source&&!source.hidden){source.click();}else{const status=root.querySelector('.av-bell-status')||document.createElement('span');status.className='av-bell-status';status.setAttribute('role','status');status.textContent='Bildirimler henüz yüklenmedi. Biraz sonra tekrar dene.';if(!status.isConnected)root.prepend(status);}return;}ctx.open(b.dataset.avOpen);});
 };
 if(!ticker)ticker=setInterval(()=>{const el=root.querySelector('[data-av-clock]');if(el)el.textContent=fmt(day())+' · '+clock();},15000);
 if(cache&&seasonKey===ctx.season&&Date.now()-stamp<60000){draw(cache);return;}
 draw(null);const db=ctx.db,season=ctx.season;
 void Promise.allSettled([db.rpc('club_dashboard_totals',{p_season:season}),db.rpc('club_season_overview',{p_season:season}),db.from('players').select('id,full_name,birth_date').is('archived_at',null).is('team_left_on',null),db.rpc('club_roster_active_penalties',{p_season:season}),ctx.can('leaves')?db.from('club_leave_periods').select('person_name,person_kind,ends_on').eq('enabled',true).lte('starts_on',day()).gte('ends_on',day()):Promise.resolve({data:null}),db.from('player_penalties').select('id,player_id,reason,total_matches,served_matches').eq('season',season).eq('cancelled',false),db.rpc('club_penalty_service',{p_season:season,p_player:null})]).then(rs=>{
  if(ticket!==generation)return;const v=rs.map(r=>r.status==='fulfilled'&&!r.value.error?r.value.data:null);cache={overview:v[0],rows:v[1]?.rows,players:v[2],penalties:v[3],leaves:v[4],penaltyDetails:v[5],served:v[6]};seasonKey=season;stamp=Date.now();draw(cache);
  if(v[0]==null||v[1]==null||v[2]==null||v[3]==null){const note=document.createElement('button');note.type='button';note.textContent='Eksik bilgileri yeniden yükle';note.onclick=()=>{cache=null;renderAdminVisual(ctx);};root.append(note);}
 });
}