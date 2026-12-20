const roles = {
 student:['محصل','market','orders','missions','wallet','family'],
 parent:['والد','family','orders','wallet','missions','market'],
 seller:['فروشنده','products','orders','reports'],
 provider:['ارائه‌دهنده خدمات','services','orders','reports'],
 partner:['پذیرنده','rewards','orders','reports'],
 advertiser:['تبلیغ‌دهنده','ads','reports'],
 school:['مؤسسه آموزشی','courses','orders','reports'],
 admin:['مدیریت ترمو','review','access','family','reports'],
 support:['پشتیبانی','tickets'],
 manager:['مدیر میانی']
}
const labels={
 home:'خانه',market:'بازار و خدمات',orders:'درخواست‌ها',missions:'مأموریت‌ها',wallet:'کیف امتیاز',family:'خانواده',products:'محصولات',services:'خدمات',courses:'دوره‌ها',rewards:'پاداش‌ها',ads:'کمپین‌ها',review:'بررسی و تأیید',access:'مجوزهای مدیر میانی',reports:'گزارش‌ها',tickets:'پیگیری و شکایت',profile:'حساب کاربری',alerts:'اعلان‌ها'
}
const vendors={seller:'products',provider:'services',school:'courses',partner:'rewards'}
const initial={
 offers:[['provider','مشاوره مسیر شغلی',350],['seller','دفتر برنامه‌ریزی',220],['partner','کد تخفیف کتاب',500],['school','کارگاه طراحی رابط',900]].map(([owner,title,cost])=>({owner,title,cost,live:true})),
 ads:[{title:'کتابخانه فردا',question:'دوست داری چه کتابی بخوانی؟',budget:2000,cost:120,status:'live'}],
 ledger:[{title:'هدیه آغاز',cost:1200}],orders:[],tickets:[],alerts:[],permissions:[],profiles:{},age:17,independent:false,upgrades:[]
}
const balance=()=>db.ledger.reduce((a,b)=>a+b.cost,0)
const notify=(to,title)=>db.alerts.unshift({to,title,read:false})
function settle(item,amount){
 if(item.paid || amount>balance())return false
 db.ledger.unshift({title:item.title,cost:-amount})
 item.paid=true
 notify('student',item.title)
 return true
}
