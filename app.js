const root=document.querySelector('main'),modal=document.querySelector('dialog')
let lang=localStorage.termoLang,db=JSON.parse(localStorage.termoData||'null')||initial
let role='',page='home'
const t=s=>String(s).split('|')[lang==='en'?1:0]||String(s).split('|')[0]
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const n=v=>Number(v).toLocaleString(lang==='fa'?'fa-IR':'en-US')
const pts=v=>n(v)+' '+t('امتیاز|pts')
let callbacks=[]
function btn(label,fn,cls=''){
 return `<button type="button" class="${cls}" data-action="${callbacks.push(fn)-1}">${esc(t(label))}</button>`
}
document.onclick=e=>{let i=e.target.dataset.action;if(i!==undefined)callbacks[i]()}
function show(content,locked=false){
 modal.innerHTML=content
 modal.oncancel=e=>{if(locked)e.preventDefault()}
 if(!modal.open)modal.showModal()
}
function language(){
 show(`<h2 dir="ltr">✦ TERMO</h2><p>زبان خود را انتخاب کنید<br>Choose your language</p><div class="row">${['fa','en'].map((l,i)=>btn(i?'🇬🇧 English':'🇮🇷 فارسی',()=>{lang=localStorage.termoLang=l;render()})).join('')}</div>`,!lang)
}
function form(title,fields,save){
 show(`<form><h3>${esc(t(title))}</h3>${fields.map(([name,label,type='text',value=''])=>`<label>${t(label)}<input name="${name}" type="${type}" value="${esc(value)}" ${type==='number'?'min="1" max="100000000"':'pattern=".*[^ |].*"'} required maxlength="160"></label>`).join('')}<button class="primary">${t('ثبت آزمایشی|Save demo')}</button>${btn('انصراف|Cancel',()=>modal.close())}</form>`)
 modal.querySelector('form').onsubmit=e=>{
 e.preventDefault()
 let data=Object.fromEntries(new FormData(e.target))
 for(let k in data)data[k]=data[k].replaceAll('|',' ').trim()
 if(Object.values(data).some(x=>!x))return
 save(data);render()
 }
}
const card=(title,body='',actions='')=>`<article><h3>${esc(t(title))}</h3>${body}<div class="row">${actions}</div></article>`
const grid=items=>`<div class="grid">${items.filter(Boolean).join('')||t('هنوز موردی ثبت نشده است.|Nothing here yet.')}</div>`
const go=(p,r=role)=>{role=r;page=p;render()}
const name=r=>roles[r][0]
const chooser=()=>grid(Object.keys(roles).map((r,i)=>card(name(r),`<small>TERMO / ${n(i+1)}</small><p></p>`,btn('ورود نمایشی ←|Open demo →',()=>go('home',r),'primary'))))
const pages=()=>[...new Set(['home',...(role==='parent'&&db.independent?['family']:roles[role].slice(1)),...(role==='manager'?db.permissions:[]),'tickets','alerts','profile'])]
const myAlerts=()=>db.alerts.filter(x=>x.to===role)
function render(){
 modal.close();callbacks=[]
 localStorage.termoData=JSON.stringify(db)
 document.documentElement.lang=lang||'fa'
 document.documentElement.dir=lang==='en'?'ltr':'rtl'
 document.body.classList.toggle('dark',localStorage.dark==='1')
 const header=`<header>${btn('TERMO',()=>go('home',''),'logo')}<small>${t('نسخه آزمایشی · داده‌های محلی|Demo · Local data')}</small><nav>${role?btn(name(role)+' ▾',()=>show(chooser())):''}${btn('◐',()=>{localStorage.dark=localStorage.dark==='1'?'0':'1';render()})}${btn(lang==='en'?'فارسی':'English',language)}</nav></header>`
 if(!role){
 root.innerHTML=header+`<section class="hero"><div><span>✦ &nbsp; TERMO CLUB</span><h1>${t('یاد بگیر، امتیاز بگیر، انتخاب کن.|Learn, earn and choose.')}</h1><p>${t('از کلاس و کتاب تا اولین تجربه شغلی، خدمات مناسب خودت را پیدا کن و با انجام مأموریت‌ها پاداش بگیر.|Find courses, books and career support. Complete missions to unlock rewards.')}</p>${btn('ورود به پنل محصل|Explore student hub',()=>go('home','student'))}</div><div class="art"><div class="coin">T</div><b>✦ ${pts(balance())}</b></div></section><h2>${t('انتخاب محیط کار|Choose your workspace')}</h2>`+chooser()
 return
 }
 root.innerHTML=header+`<div class="layout"><aside>${pages().map(p=>btn(labels[p]+(p==='alerts'?' '+n(myAlerts().filter(a=>!a.read).length):''),()=>go(p),p===page?'active':'')).join('')}</aside><section><small>${t(name(role))} / TERMO</small><h2>${t(labels[page])}</h2>${content()}</section></div>`
}
const canReview=()=>role==='admin'||role==='manager'&&db.permissions.includes('review')
const act=(label,fn)=>btn(label,()=>{fn();render()},'primary')
const status={live:'فعال|Live',pending:'در انتظار بررسی|Pending review',done:'تأیید شد|Approved',submitted:'در انتظار اعتبارسنجی|Awaiting validation',rejected:'رد شد|Rejected',new:'ارسال شد|Sent',quoted:'پیشنهاد قیمت|Quoted',accepted:'پذیرفته شد|Accepted',closed:'بسته شد|Closed'}
const badge=x=>`<p><span class="tag">${t(status[x.status])}</span></p>`
function content(){
 if(role==='parent'&&db.independent&&page==='home')return card('حساب فرزند مستقل است|Child account is independent')
 if(page==='home')return grid([card('موجودی محصل|Student balance',role==='student'||role==='parent'?`<strong>${pts(balance())}</strong>`:'')].filter(()=>['student','parent'].includes(role)).concat(pages().slice(1).map(p=>card(labels[p],p==='alerts'?n(myAlerts().filter(a=>!a.read).length):'',btn('مشاهده|Explore',()=>go(p))))))
 if(page==='alerts')return grid(myAlerts().map(x=>card(x.title,'',x.read?'✓':act('خواندم|Mark read',()=>x.read=true))))
 if(page==='wallet')return `<strong>${pts(balance())}</strong>`+grid(db.ledger.map(x=>card(x.title,pts(x.cost))))
 if(page==='profile'){
 const profile=db.profiles[role]||{}
 return card(profile.title||name(role),`<p>${esc(profile.info||'')}</p>`,btn('تکمیل پروفایل|Edit profile',()=>form(labels.profile,[['title','نام نمایشی|Display name','text',profile.title],['info','مقطع، رشته یا معرفی کسب‌وکار|Education or business bio','text',profile.info]],d=>db.profiles[role]=d)))+grid(Object.keys({...vendors,advertiser:1}).filter(r=>r!==role).map(r=>{
 let x=db.upgrades.find(u=>u.from===role&&u.to===r)
 return card(name(r),x?badge(x):'',!x?act('درخواست ارتقا|Request access',()=>db.upgrades.push({from:role,to:r,status:'pending'})):x.status==='done'?btn('ورود|Open',()=>go('home',r)):'')
 }))
 }
 if(page==='access')return grid(['review','tickets','reports','family'].map(p=>card(labels[p],'',act(db.permissions.includes(p)?'✓ لغو دسترسی|✓ Revoke':'اعطای دسترسی|Grant',()=>db.permissions=db.permissions.includes(p)?db.permissions.filter(a=>a!==p):db.permissions.concat(p)))))
 if(page==='family'){
 let adult=db.age>=18
 return card('استقلال حساب|Account independence',`<p>${n(db.age)} · ${t(db.independent?'مستقل|Independent':db.consent?'منتظر احراز هویت|Identity review pending':'تحت نظارت|Supervised')}</p>`,db.independent?'':!adult?act('شبیه‌سازی تولد ۱۸ سالگی|Simulate 18th birthday',()=>db.age=18):role==='parent'&&!db.consent?act('درخواست و تأیید والد|Parent consent and request',()=>{db.consent=true;notify('admin',labels.family)}):db.consent&&['admin','manager'].includes(role)?act('تأیید هویت نمایشی|Simulate verification',()=>{db.independent=true;notify('student',labels.family)}):'')
 }
 if(page==='review'){
 return grid([...db.offers.filter(o=>!o.live&&!o.denied).map(o=>decision(o,()=>o.live=true,()=>o.denied=true)),...db.upgrades.filter(u=>u.status==='pending').map(u=>decision(u,()=>u.status='done',()=>u.status='rejected',t(name(u.from))+' → '+t(name(u.to)))),...db.ads.filter(a=>['pending','submitted'].includes(a.status)).map(a=>decision(a,()=>{
 if(a.status==='pending')a.status='live'
 else{a.status='done';db.ledger.unshift({title:a.title,cost:a.cost});notify('student',a.title)}
 },()=>a.status='rejected'))])
 }
 return workflows()
}
function decision(x,yes,no,title=x.title){
 return card(title,`<p>${esc(x.answer||t(x.question||''))} ${x.cost?pts(x.cost):''}</p>`,act('تأیید|Approve',yes)+act('رد|Reject',no))
}
function workflows(){
 if(page==='market'||vendors[role]===page){
 let browse=page==='market'
 return (browse?`<input placeholder="${t('جست‌وجو|Search')}" oninput="for(let a of this.nextElementSibling.children)a.hidden=!a.innerText.toLowerCase().includes(this.value.toLowerCase())">`:btn('افزودن|Add listing',()=>form(labels[page],[['title','عنوان|Title'],['cost','امتیاز لازم|Required points','number']],d=>db.offers.push({...d,cost:+d.cost,owner:role})),'primary'))+grid(db.offers.filter(o=>browse?o.live:o.owner===role).map(o=>card(o.title,`<p>${t(name(o.owner))} · ${pts(o.cost)}</p>`,browse?btn('ارسال درخواست|Request',()=>form(o.title,[['note','شرح درخواست|Your request']],d=>{
 db.orders.unshift({...o,...d,status:'new'});notify(o.owner,o.title);page='orders'
 }),'primary'):t(o.live?status.live:o.denied?status.rejected:status.pending))))
 }
 if(page==='orders')return grid(db.orders.filter(o=>['student','parent',o.owner].includes(role)).map(o=>{
 let own=o.owner===role
 let action=''
 if(own&&o.status==='new')action=btn('پیشنهاد شرایط|Send quote',()=>form(o.title,[['terms','شرایط|Terms'],['cost','امتیاز|Points','number',o.cost]],d=>{Object.assign(o,d,{cost:+d.cost,status:'quoted'});notify('student',o.title)}))
 if(!own&&o.status==='quoted')action=(balance()>=o.cost?act('پذیرش و مصرف امتیاز|Accept and redeem',()=>{if(settle(o,o.cost)){o.status='accepted';notify(o.owner,o.title)}}):t('امتیاز ناکافی|Insufficient points'))+act('رد|Decline',()=>o.status='rejected')
 if(o.status==='accepted')action=own?act('اتمام|Complete',()=>o.status='closed'):btn('مسیر پذیرنده|Partner handoff',()=>show(card(o.title,t('هدایت آزمایشی است و اتصال خارجی فعال نیست.|Demo handoff. No external connection.'),btn('بازگشت|Back',render))))
 return card(o.title,badge(o)+esc(o.note)+'<p>'+esc(o.terms||'')+' · '+pts(o.cost)+'</p>',action+ticket(o.title))
 }))
 if(page==='tickets'){
 let staff=['support','admin'].includes(role)||role==='manager'&&db.permissions.includes('tickets')
 return ticket('TERMO')+grid(db.tickets.filter(x=>staff||x.from===role||role==='parent'&&x.from==='student'&&!db.independent).map(x=>card(x.title,badge(x)+esc(x.note)+'<p>'+esc(x.reply||'')+'</p>',staff&&!x.reply?btn('پاسخ|Resolve',()=>form(x.title,[['reply','پاسخ|Reply']],d=>{x.reply=d.reply;x.status='closed';notify(x.from,x.title)})):'')))
 }
 if(['ads','missions'].includes(page)){
 let ads=page==='ads'
 return (ads?btn('کمپین نظرسنجی جدید|New survey',()=>form(labels.ads,[['title','عنوان|Title'],['question','سؤال|Question'],['budget','بودجه امتیازی|Points budget','number'],['cost','پاداش|Reward','number']],d=>{
 if(+d.cost>+d.budget){alert(t('بودجه کافی نیست|Budget too low'));return}
 db.ads.push({...d,cost:+d.cost,status:'pending'});notify('admin',d.title)
 }),'primary'):'')+grid(db.ads.filter(a=>ads||a.status!=='pending').map(a=>card(a.title,badge(a)+esc(t(a.question))+'<p>'+pts(a.cost)+'</p>',!ads&&a.status==='live'?btn('شرکت|Participate',()=>form(a.title,[['answer',a.question]],d=>{a.answer=d.answer;a.status='submitted';notify('admin',a.title)})) :'')))
 }
 if(page==='reports'){
 const list=role==='advertiser'?db.ads:db.orders.filter(o=>!vendors[role]||o.owner===role)
 return card('تعداد کل|Total',n(list.length))+grid(list.map(x=>card(x.title,badge(x)+pts(x.cost))))
 }
}
function ticket(title){
 return btn('ثبت شکایت یا تیکت|Open ticket',()=>form(title,[['note','شرح موضوع|Description']],d=>{db.tickets.unshift({...d,title,status:'new',from:role});notify('support',title);page='tickets'}))
}
if(lang)render()
else language()

