const root = document.querySelector('#root')
const modal = document.querySelector('dialog')
const db = JSON.parse(localStorage.termoData || 'null') || initial
let role = 'student', page = 'home'
// Older local records may contain both Persian and English labels.
const t = value => String(value).split('|')[0]
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const n=v=>Number(v).toLocaleString('fa-IR')
const pts=v=>n(v)+' '+t('امتیاز')
let callbacks=[]
function btn(label,fn,cls=''){
 return `<button type="button" class="${cls}" data-action="${callbacks.push(fn)-1}">${esc(t(label))}</button>`
}
document.onclick = event => {
 const button = event.target.closest('[data-action]')
 if (button) callbacks[button.dataset.action]()
}
function show(content){
 modal.innerHTML = content
 if (!modal.open) modal.showModal()
}
function form(title, fields, save) {
 const inputs = fields.map(([key, label, type = 'text', value = '']) => {
  const limits = type === 'number' ? 'min="1" max="100000000" step="1"' : 'maxlength="160"'
  return `<label>${esc(t(label))}<input name="${key}" type="${type}" value="${esc(value)}" ${limits} required></label>`
 })
 show(`<form novalidate><h2>${esc(t(title))}</h2>${inputs.join('')}<p class="form-error" role="alert" hidden></p><button class="primary">ثبت</button>${btn('انصراف', () => modal.close())}</form>`)
 const formElement = modal.querySelector('form')
 formElement.onsubmit = event => {
  event.preventDefault()
  const error = formElement.querySelector('.form-error')
  const data = {}
  for (const input of formElement.querySelectorAll('input')) {
   data[input.name] = input.value.replaceAll('|', ' ').trim()
   const invalid = !input.validity.valid || !data[input.name]
   input.setAttribute('aria-invalid', String(invalid))
   if (invalid) {
    error.textContent = input.type === 'number' ? 'عدد صحیحی بین ۱ تا ۱۰۰٬۰۰۰٬۰۰۰ وارد کنید.' : 'این قسمت را تکمیل کنید.'
    error.hidden = false
    input.focus()
    return
   }
  }
  const message = save(data)
  if (typeof message === 'string') {
   error.textContent = message
   error.hidden = false
   return
  }
  render()
 }
}
function filterMarket(input) {
 const cards = [...input.nextElementSibling.querySelectorAll('article')]
 const term = input.value.trim().toLocaleLowerCase()
 cards.forEach(card => { card.hidden = !card.textContent.toLocaleLowerCase().includes(term) })
 document.querySelector('#no-matches').hidden = !cards.length || cards.some(card => !card.hidden)
}
const card=(title,body='',actions='')=>`<article><h3>${esc(t(title))}</h3>${body}<div class="row">${actions}</div></article>`
const grid=items=>`<div class="grid">${items.filter(Boolean).join('')||'<div class="empty">هنوز موردی ثبت نشده است.</div>'}</div>`
const go=(p,r=role)=>{role=r;page=p;render()}
const name=r=>roles[r][0]
const pages=()=>[...new Set(['home',...(role==='parent'&&db.independent?['family']:roles[role].slice(1)),...(role==='manager'?db.permissions:[]),'tickets','alerts','profile'])]
const myAlerts=()=>db.alerts.filter(x=>x.to===role)
function render(){
 modal.close()
 callbacks=[]
 localStorage.termoData=JSON.stringify(db)
 document.body.classList.toggle('dark',localStorage.dark==='1')
 root.innerHTML=shell()
 document.title=labels[page]+' | ترمو'
}
const act=(label,fn)=>btn(label,()=>{fn();render()},'primary')
const status={live:'فعال',pending:'در انتظار بررسی',done:'تأیید شد',submitted:'در انتظار اعتبارسنجی',rejected:'رد شد',new:'ارسال شد',quoted:'پیشنهاد قیمت',accepted:'پذیرفته شد',closed:'بسته شد'}
const badge=x=>`<p><span class="tag state-${esc(x.status)}">${t(status[x.status])}</span></p>`
function content(){
 if(role==='parent'&&db.independent&&page==='home')return card('حساب فرزند مستقل است')
 if(page==='home')return dashboard()
 if(page==='alerts')return grid(myAlerts().map(x=>card(x.title,'',x.read?'✓':act('خواندم',()=>x.read=true))))
 if(page==='wallet')return `<strong>${pts(balance())}</strong>`+grid(db.ledger.map(x=>card(x.title,pts(x.cost))))
 if(page==='profile'){
 const profile=db.profiles[role]||{}
 return card(profile.title||name(role),`<p>${esc(profile.info||'')}</p>`,btn('تکمیل پروفایل',()=>form(labels.profile,[['title','نام نمایشی','text',profile.title],['info','مقطع، رشته یا معرفی کسب‌وکار','text',profile.info]],d=>db.profiles[role]=d)))+grid(Object.keys({...vendors,advertiser:1}).filter(r=>r!==role).map(r=>{
 let x=db.upgrades.find(u=>u.from===role&&u.to===r)
 return card(name(r),x?badge(x):'',!x?act('درخواست ارتقا',()=>db.upgrades.push({from:role,to:r,status:'pending'})):x.status==='done'?btn('ورود',()=>go('home',r)):'')
 }))
 }
 if(page==='access')return grid(['review','tickets','reports','family'].map(p=>card(labels[p],'',act(db.permissions.includes(p)?'✓ لغو دسترسی':'اعطای دسترسی',()=>db.permissions=db.permissions.includes(p)?db.permissions.filter(a=>a!==p):db.permissions.concat(p)))))
 if(page==='family'){
 let adult=db.age>=18
 return card('استقلال حساب',`<p>${n(db.age)} · ${t(db.independent?'مستقل':db.consent?'منتظر احراز هویت':'تحت نظارت')}</p>`,db.independent?'':!adult?act('شبیه‌سازی تولد ۱۸ سالگی',()=>db.age=18):role==='parent'&&!db.consent?act('درخواست و تأیید والد',()=>{db.consent=true;notify('admin',labels.family)}):db.consent&&['admin','manager'].includes(role)?act('تأیید هویت نمایشی',()=>{db.independent=true;notify('student',labels.family)}):'')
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
 return card(title,`<p>${esc(x.answer||t(x.question||''))} ${x.cost?pts(x.cost):''}</p>`,act('تأیید',yes)+act('رد',no))
}
function workflows(){
 if(page==='market'||vendors[role]===page){
 let browse=page==='market'
 return (browse?`<input aria-label="جست‌وجو در بازار" placeholder="جست‌وجو در بازار و خدمات…" oninput="filterMarket(this)">`:btn('افزودن',()=>form(labels[page],[['title','عنوان'],['cost','امتیاز لازم','number']],d=>db.offers.push({...d,cost:+d.cost,owner:role})),'primary'))+grid(db.offers.filter(o=>browse?o.live:o.owner===role).map(o=>card(o.title,`<p>${t(name(o.owner))} · ${pts(o.cost)}</p>`,browse?btn('ارسال درخواست',()=>form(o.title,[['note','شرح درخواست']],d=>{
 db.orders.unshift({...o,...d,status:'new'});notify(o.owner,o.title);page='orders'
 }),'primary'):t(o.live?status.live:o.denied?status.rejected:status.pending))))+(browse?'<p class="empty" id="no-matches" role="status" hidden>موردی برای این جست‌وجو یافت نشد.</p>':'')
 }
 if(page==='orders')return grid(db.orders.filter(o=>['student','parent',o.owner].includes(role)).map(o=>{
 let own=o.owner===role
 let action=''
 if(own&&o.status==='new')action=btn('پیشنهاد شرایط',()=>form(o.title,[['terms','شرایط'],['cost','امتیاز','number',o.cost]],d=>{Object.assign(o,d,{cost:+d.cost,status:'quoted'});notify('student',o.title)}))
 if(!own&&o.status==='quoted')action=(balance()>=o.cost?act('پذیرش و مصرف امتیاز',()=>{if(settle(o,o.cost)){o.status='accepted';notify(o.owner,o.title)}}):t('امتیاز ناکافی'))+act('رد',()=>o.status='rejected')
 if(o.status==='accepted')action=own?act('اتمام',()=>o.status='closed'):btn('مسیر پذیرنده',()=>show(card(o.title,t('هدایت آزمایشی است و اتصال خارجی فعال نیست.'),btn('بازگشت',render))))
 return card(o.title,badge(o)+esc(o.note)+'<p>'+esc(o.terms||'')+' · '+pts(o.cost)+'</p>',action+ticket(o.title))
 }))
 if(page==='tickets'){
 let staff=['support','admin'].includes(role)||role==='manager'&&db.permissions.includes('tickets')
 return ticket('ترمو')+grid(db.tickets.filter(x=>staff||x.from===role||role==='parent'&&x.from==='student'&&!db.independent).map(x=>card(x.title,badge(x)+esc(x.note)+'<p>'+esc(x.reply||'')+'</p>',staff&&!x.reply?btn('پاسخ',()=>form(x.title,[['reply','پاسخ']],d=>{x.reply=d.reply;x.status='closed';notify(x.from,x.title)})):'')))
 }
 if(['ads','missions'].includes(page)){
 let ads=page==='ads'
 return (ads?btn('کمپین نظرسنجی جدید',()=>form(labels.ads,[['title','عنوان'],['question','سؤال'],['budget','بودجه امتیازی','number'],['cost','پاداش','number']],d=>{
 if (+d.cost > +d.budget) return 'پاداش باید برابر یا کمتر از بودجه باشد.'
 db.ads.push({...d,cost:+d.cost,status:'pending'});notify('admin',d.title)
 }),'primary'):'')+grid(db.ads.filter(a=>ads||a.status!=='pending').map(a=>card(a.title,badge(a)+esc(t(a.question))+'<p>'+pts(a.cost)+'</p>',!ads&&a.status==='live'?btn('شرکت',()=>form(a.title,[['answer',a.question]],d=>{a.answer=d.answer;a.status='submitted';notify('admin',a.title)})) :'')))
 }
 if(page==='reports'){
 const list=role==='advertiser'?db.ads:db.orders.filter(o=>!vendors[role]||o.owner===role)
 return card('تعداد کل',n(list.length))+grid(list.map(x=>card(x.title,badge(x)+pts(x.cost))))
 }
}
function ticket(title){
 return btn('ثبت شکایت یا تیکت',()=>form(title,[['note','شرح موضوع']],d=>{db.tickets.unshift({...d,title,status:'new',from:role});notify('support',title);page='tickets'}))
}
render()
