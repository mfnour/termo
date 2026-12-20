// Small line icons share a stroke and a 24 px coordinate system.
const paths = {
 home:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
 market:'M3 10l2-6h14l2 6 M3 10q2 5 5 0 2 5 4 0 2 5 5 0 2 5 4 0 M5 13v7h14v-7',
 orders:'M6 4h12v17l-3-2-3 2-3-2-3 2z M9 9h6 M9 13h5',
 missions:'M4 20V4q4-3 8 0t8 0v9q-4 3-8 0t-8 0',
 wallet:'M20 8H5a2 2 0 0 1 0-4l12-2v6 M4 8v12h17V8z M21 12h-6v4h6',
 family:'M8 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M2 21v-2a6 6 0 0 1 12 0v2 M16 4q6 2 2 7 M17 14q5 1 5 6',
 alerts:'M4 17h16q-2-3-2-7a6 6 0 0 0-12 0q0 4-2 7 M10 20q2 3 4 0',
 profile:'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M4 21q0-7 8-7t8 7',
 tickets:'M4 14v-3a8 8 0 1 1 16 0v6q0 4-6 4 M3 12h4v6H3z M17 12h4v6h-4z',
 moon:'M20 15a9 9 0 0 1-11-12 9 9 0 1 0 11 12z',
 sun:'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M12 2v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2',
 menu:'M3 6h18 M3 12h18 M3 18h18',down:'m6 9 6 6 6-6', arrow:'m14 6-6 6 6 6',
 star:'m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2-5.5-3-5.5 3 1-6.2L3 9.6l6.2-.9z',
 courses:'M2 9l10-6 10 6-10 6z M6 12v5q6 5 12 0v-5',
 products:'M3 4q5-2 9 1 4-3 9-1v15q-5-2-9 1-4-3-9-1z M12 5v15',
 rewards:'M3 8h18v4H3z M5 12v9h14v-9 M12 8v13 M12 8Q3 8 6 4q3-3 6 4 4-7 6-4 3 4-6 4',
 services:'M3 8h18v12H3z M8 8V5h8v3 M3 12q9 5 18 0',
 reports:'M4 3v18h17 M8 16v-4m5 4V8m5 8v-6',review:'m4 12 5 5L20 6',
 access:'M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0v3',ads:'m3 9 17-5v15L3 14z M6 15l2 6h3l-2-6'
}
function icon(key){
 return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[key]+'"/></svg>'
}
function control(body, label, action, cls=''){
 return `<button type="button" class="${cls}" aria-label="${esc(label)}" data-action="${callbacks.push(action)-1}">${body}</button>`
}
function pageLink(p,body,cls='',label=labels[p]){
 return control(body,label,()=>go(p),cls)
}
function navigation(){
 return pages().map(p=>pageLink(p,icon(p)+labels[p],p===page?'nav-item active':'nav-item')).join('')
}
function chooseRole(){
 show('<h2>انتخاب نقش</h2><div class="role-list">'+Object.keys(roles).map(r=>btn(name(r),()=>go('home',r),r===role?'active':'')).join('')+'</div>'+btn('بستن',()=>modal.close()))
}
function shell(){
 const dark=document.body.classList.contains('dark')
 const brand='<span class="brand-mark" aria-hidden="true"><i></i><i></i><i></i></span><b>ترمو</b>'
 const unread=myAlerts().filter(a=>!a.read).length
 const menu=control(icon('menu'),'فهرست بخش‌ها',()=>show('<h2>فهرست بخش‌ها</h2><nav>'+navigation()+'</nav>'+btn('بستن',()=>modal.close())),'round mobile-menu')
 return `<aside>${pageLink('home',brand,'brand','ترمو، خانه')}<nav aria-label="بخش‌های پنل">${navigation()}</nav><footer><i></i> محیط آزمایشی ترمو</footer></aside>
 <div class="workspace"><header><div class="crumb">${menu}${icon('home')} پنل ${name(role)} ${icon('arrow')} <b>${labels[page]}</b></div>
 <div class="tools">${control(icon(dark?'sun':'moon'),dark?'حالت روشن':'حالت تاریک',()=>{localStorage.dark=dark?'0':'1';render()},'round')}${pageLink('alerts',icon('alerts')+(unread?'<i></i>':''),'round',labels.alerts)}
 ${control('<span class="avatar">'+icon('profile')+'</span>'+name(role)+icon('down'),'تغییر نقش، '+name(role),chooseRole,'role')}</div></header>
 <main><div class="page-title"><h1>${page==='home'?'میز کار '+name(role):labels[page]}</h1>${page==='home'?'<time>'+new Intl.DateTimeFormat('fa-IR',{weekday:'long',day:'numeric',month:'long'}).format(new Date())+'</time>':''}</div>${content()}</main></div>`
}
function sectionHead(title,p){
 return '<div class="section-head"><h2>'+title+'</h2>'+pageLink(p,'مشاهده همه '+icon('arrow'),'text-link')+'</div>'
}
function dashboard(){
 if(!['student','parent'].includes(role)){
  return grid(pages().slice(1).map(p=>pageLink(p,'<span class="tile-icon">'+icon(p)+'</span><b>'+labels[p]+'</b>'+icon('arrow'),'shortcut')))
 }
 const hero=`<section class="balance"><div class="balance-copy"><span>${icon('wallet')} موجودی کیف امتیاز</span><div class="amount">${n(balance())} <small>امتیاز</small></div>${pageLink('wallet','مشاهده کیف امتیاز '+icon('arrow'),'hero-link')}</div>
 <div class="wallet-art" aria-hidden="true"><div class="credit back"></div><div class="credit front"><b>ترمو</b><i class="chip"></i><div class="card-lines"></div><em>✦</em></div></div></section>`
 const metrics=[['missions','مأموریت‌های فعال',db.ads.filter(a=>a.status==='live').length],['orders','درخواست‌های من',db.orders.length],['market','پیشنهادهای بازار',db.offers.filter(o=>o.live).length]]
 const stats='<div class="metrics">'+metrics.map(([p,title,count])=>pageLink(p,'<span class="tile-icon '+p+'">'+icon(p)+'</span><span class="metric-data">'+title+'<strong>'+n(count)+'</strong></span>'+icon('arrow'),'metric',title)).join('')+'</div>'
 const offers=db.offers.filter(o=>o.live).slice(0,4)
 const market='<section class="panel">'+sectionHead('بازار و خدمات','market')+offers.map(o=>pageLink('market','<span class="tile-icon '+o.owner+'">'+icon(vendors[o.owner])+'</span><span class="item-info"><b>'+esc(t(o.title))+'</b><small>'+name(o.owner)+'</small></span><span class="price">'+pts(o.cost)+'</span>','item',t(o.title))).join('')+(!offers.length?'<p>هنوز پیشنهادی ثبت نشده است.</p>':'')+'</section>'
 const mission=db.ads.find(a=>a.status==='live')
 const missions='<section class="panel">'+sectionHead('مأموریت‌های فعال','missions')+(mission?'<div class="mission-feature"><span class="tile-icon missions">'+icon('missions')+'</span><span class="reward">'+icon('star')+pts(mission.cost)+'</span><h3>'+esc(t(mission.title))+'</h3><p>'+esc(t(mission.question))+'</p>'+pageLink('missions','مشاهده مأموریت '+icon('arrow'),'mission-link')+'</div>':'<p class="empty">فعلاً مأموریت فعالی وجود ندارد.</p>')+'</section>'
 return hero+stats+'<div class="dashboard-panels">'+market+missions+'</div>'
}
