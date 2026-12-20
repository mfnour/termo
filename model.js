const roles = {
 student:['محصل|Student','market','orders','missions','wallet','family'],
 parent:['والد|Parent','family','orders','wallet','missions','market'],
 seller:['فروشنده|Seller','products','orders','reports'],
 provider:['ارائه‌دهنده خدمات|Service provider','services','orders','reports'],
 partner:['پذیرنده|Reward partner','rewards','orders','reports'],
 advertiser:['تبلیغ‌دهنده|Advertiser','ads','reports'],
 school:['مؤسسه آموزشی|Institution','courses','orders','reports'],
 admin:['مدیریت ترمو|Administration','review','access','family','reports'],
 support:['پشتیبانی|Support','tickets'],
 manager:['مدیر میانی|Manager']
}
const labels={
 home:'خانه|Home',market:'بازار و خدمات|Marketplace',orders:'درخواست‌ها|Requests',missions:'مأموریت‌ها|Missions',wallet:'کیف امتیاز|Points',family:'خانواده|Family',products:'محصولات|Products',services:'خدمات|Services',courses:'دوره‌ها|Courses',rewards:'پاداش‌ها|Rewards',ads:'کمپین‌ها|Campaigns',review:'بررسی و تأیید|Review',access:'مجوزهای مدیر میانی|Manager permissions',reports:'گزارش‌ها|Reports',tickets:'پیگیری و شکایت|Support',profile:'حساب کاربری|Account',alerts:'اعلان‌ها|Notifications'
}
const vendors={seller:'products',provider:'services',school:'courses',partner:'rewards'}
const initial={
 offers:[['provider','مشاوره مسیر شغلی|Career guidance',350],['seller','دفتر برنامه‌ریزی|Study planner',220],['partner','کد تخفیف کتاب|Book voucher',500],['school','کارگاه طراحی رابط|UI workshop',900]].map(([owner,title,cost])=>({owner,title,cost,live:true})),
 ads:[{title:'کتابخانه فردا|Tomorrow library',question:'دوست داری چه کتابی بخوانی؟|What would you like to read?',budget:2000,cost:120,status:'live'}],
 ledger:[{title:'هدیه آغاز|Welcome gift',cost:1200}],orders:[],tickets:[],alerts:[],permissions:[],profiles:{},age:17,independent:false,upgrades:[]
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
