const roles = {
  public: 'صفحه عمومی|Public site',
  student: 'پنل محصل|Student Hub',
  parent: 'والدین|Parent Connect',
  advertiser: 'استودیو تبلیغات|Advertiser Studio',
  seller: 'فروشنده|Seller',
  provider: 'ارائه‌دهنده خدمات|Provider',
  partner: 'پذیرنده پاداش|Reward Partner',
  school: 'مؤسسه آموزشی|Institution',
  business: 'سازمان تجاری|Organization',
  admin: 'مدیریت مرکزی|Control Center',
  manager: 'مدیر میانی|Manager',
  finance: 'مالی و تسویه|Finance',
  analytics: 'هوش تجاری|Analytics',
  security: 'امنیت و اعتماد|Trust',
  support: 'پشتیبانی|Support',
}
const today = (offset = 0) =>
  new Date(Date.now() + offset * 86400000).toISOString().slice(0, 10)
const uid = () =>
  crypto.randomUUID?.().slice(0, 12) ||
  Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
const levels = ['آغازگر', 'کاوشگر', 'نقره‌ای', 'طلایی', 'پلاتینی', 'نخبه']
const stages = ['همه', 'مدرسه', 'دانشگاه', 'فارغ‌التحصیل']
const types = [
  'ویدئو',
  'بنر',
  'محتوای تعاملی',
  'کشف محصول',
  'نظرسنجی',
  'آگاهی از برند',
  'معرفی محصول',
  'درخواست مشاوره',
  'دعوت',
  'خرید',
  'حمایت آموزشی',
  'پیشنهاد ویژه',
]
const shops = ['آوای دیجیتال', 'رایان', 'روزنو', 'مسیر', 'کارا', 'ورزش‌یار']
const tutors = [
  'آکادمی دانش',
  'زبان‌نو',
  'سارا امینی',
  'مرکز راه',
  'مهارت‌جو',
  'آموزش فردا',
]
const partners = [
  'کتاب‌خانه',
  'داده‌نت',
  'دانش‌پلاس',
  'کافه پردیس',
  'مداد',
  'باشگاه پویا',
  'آوا',
  'سفرنو',
]
const categories = {
  classes: 'کلاس آنلاین|Classes',
  tutors: 'تدریس خصوصی|Tutors',
  counsel: 'مشاوره تحصیلی|Counseling',
  exam: 'آزمون‌ها|Exams',
  resources: 'منابع درسی|Resources',
  university: 'خدمات دانشگاهی|Campus services',
  research: 'ابزار پژوهش|Research',
  digital: 'مهارت دیجیتال|Digital skills',
  books: 'کتاب و نوشت‌افزار|Books',
  career: 'مسیر شغلی|Careers',
  benefits: 'مزایای دانشجویی|Benefits',
  gear: 'تجهیزات دیجیتال|Devices',
}
const listings = [
  ['دوره طراحی تجربه کاربری', 'classes', 0],
  ['مکالمه گروهی زبان انگلیسی', 'classes', 1],
  ['تدریس خصوصی ریاضی', 'tutors', 5],
  ['برنامه‌ریزی انتخاب رشته', 'counsel', 8],
  ['آزمون آزمایشی جامع', 'exam', 6],
  ['بانک نمونه سؤال فیزیک', 'resources', 3],
  ['ویرایش و صفحه‌آرایی مقاله', 'university', 2],
  ['کارگاه ارجاع علمی', 'research', 7],
  ['برنامه‌نویسی پایتون', 'digital', 4],
  ['کارآموزی تحلیل داده', 'career', 19],
  ['رزومه‌سازی و مصاحبه', 'career', 9],
  ['مشاوره انتخاب درس', 'counsel', 1],
  ['هدفون بی‌سیم مطالعه', 'gear', 10],
  ['صفحه‌کلید مکانیکی', 'gear', 11],
  ['ساعت مطالعه', 'gear', 12],
  ['کوله‌پشتی دانشجویی', 'benefits', 13],
  ['ماوس بی‌سیم', 'gear', 14],
  ['کتانی ورزشی', 'benefits', 15],
  ['تی‌شرت دانشگاه', 'benefits', 16],
  ['لپ‌تاپ دانشجویی', 'gear', 17],
  ['دفتر برنامه‌ریزی', 'books', 2],
  ['مجموعه کتاب انگلیسی', 'books', 3],
]
const catalog = listings.map(([title, category, image], i) => ({
  id: 'P' + i,
  title,
  category,
  image,
  live: true,
  stock: 10 + i,
  price: [
    680000, 490000, 250000, 350000, 180000, 120000, 210000, 260000, 570000,
    80000, 150000, 320000, 1450000, 990000, 780000, 680000, 420000, 1290000,
    320000, 32400000, 120000, 280000,
  ][i],
  discount: i % 3 === 0 ? 15 : 0,
  owner: i >= 12 ? 'seller' : i % 4 ? 'provider' : 'school',
  shop: (i >= 12 ? shops : tutors)[i % 6],
  stage:
    i >= 12 || i === 1
      ? 'همه'
      : i >= 2 && i <= 5
        ? 'مدرسه'
        : i === 10
          ? 'فارغ‌التحصیل'
          : 'دانشگاه',
  city: ['تهران', 'آنلاین', 'شیراز', 'اصفهان'][i % 4],
  rating: 4 + (i % 6) * 0.18,
}))
const tasks = [
  'کتاب بعدی من',
  'سبک مطالعه',
  'چالش زبان',
  'آشنایی با هدفون',
  'طراحی برای همه',
  'آینده شغلی',
  'دوچرخه تا دانشگاه',
  'آموزش آنلاین',
  'بازخورد فروشگاه',
  'خرید کتاب',
  'کارگاه رایگان',
  'باشگاه دانشجویی',
].map((title, i) => ({
  title,
  id: 'M' + i,
  question: [
    'چه کتابی می‌خواهی بخوانی؟',
    'برنامهٔ مطالعه‌ات را شرح بده.',
    'یک واژهٔ تازه بنویس.',
    'کدام ویژگی برای تمرکز مفیدتر است؟',
    'یک پیشنهاد برای دسترسی بهتر بنویس.',
    'کدام مهارت برایت اولویت دارد؟',
    'مزیت مسیر سبز چیست؟',
    'برای کدام دوره مشاوره می‌خواهی؟',
    'کد دعوت تأییدشده را وارد کن.',
    'شناسهٔ سفارش آزمایشی پرداخت‌شده را وارد کن.',
    'موضوع دلخواه کارگاه چیست؟',
    'پیشنهاد مورد علاقه‌ات را شرح بده.',
  ][i],
  type: types[i],
  cost: 120 + i * 15,
  budget: 3000000,
  value: 10000,
  brand: partners[i % 8],
  audience: 'همه',
  end: today(14 + i),
  status: 'live',
  reach: 0,
}))
function seed() {
  const orders = catalog
    .slice(4, 14)
    .map((o, i) => ({
      ...o,
      id: 'O' + (120 + i),
      product: o.id,
      qty: 1,
      total: Math.round((o.price * (100 - o.discount)) / 100),
      commission: 12,
      date: today(-i - 1),
      status: i < 2 ? 'paid' : 'closed',
    }))
  const ledger = Array.from({ length: 15 }, (_, i) => ({
    id: 'L' + i,
    date: today(-i),
    title: i === 14 ? 'هدیه عضویت' : i % 3 ? 'فعالیت آموزشی' : 'اعتبار کتاب',
    cost: i === 14 ? 1000 : i % 3 ? 150 : -100,
  }))
  return {
    version: 2,
    offers: catalog,
    ads: tasks,
    orders,
    ledger,
    age: 20,
    independent: true,
    profiles: {
      student: {
        title: 'رها نادری',
        stage: 'دانشگاه',
        major: 'مهندسی کامپیوتر',
        school: 'دانشگاه علم و صنعت',
        city: 'تهران',
        interest: 'digital',
      },
    },
    alerts: orders.map((o, i) => ({
      title: o.title,
      to: 'student',
      kind: 'سفارش',
      date: o.date,
      read: i > 2,
    })),
    tickets: orders
      .slice(0, 8)
      .map((o, i) => ({
        title: o.title,
        from: 'student',
        note: [
          'پیگیری زمان تحویل',
          'درخواست راهنمایی ثبت‌نام',
          'اصلاح مشخصات فاکتور',
        ][i % 3],
        status: i < 3 ? 'new' : 'closed',
        reply: i < 3 ? '' : 'درخواست بررسی شد.',
        priority: 'عادی',
        id: 'T' + i,
      })),
    cases: [
      'تعامل مشکوک',
      'حساب تکراری',
      'فعالیت خودکار',
      'کد دعوت تکراری',
      'صدور غیرعادی امتیاز',
      'گزارش تخلف',
    ].map((title, i) => ({
      title,
      risk: 90 - i * 9,
      status: i < 4 ? 'new' : 'closed',
    })),
    prizes: [
      'تخفیف کتاب',
      'بسته اینترنت',
      'اعتبار آموزشی',
      'کارت هدیه',
      'اعتبار نوشت‌افزار',
      'ورزش دانشجویی',
      'تخفیف هدفون',
      'اعتبار سفر',
      'کلاس رایگان',
      'دسترسی ویژه',
    ].map((title, i) => ({
      title,
      shop: partners[i % 8],
      stock: 8 + i,
      cost: 150 + i * 90,
      credit: 25000 + i * 5000,
      live: true,
    })),
    cart: {},
    coupons: [],
    favorites: [],
    plans: {},
    permissions: [],
    upgrades: [],
    messages: [],
    audit: [],
    records: {},
    rate: 12,
    events: [{ title: 'کارگاه مسیر شغلی', date: today(5) }],
    settings: {},
    limits: {},
    reviews: [],
    settlements: [],
    reports: [],
    members: [],
    draft: {},
    team: [],
    segments: [],
    assets: [],
    invites: [],
    flags: {},
  }
}
function loadData() {
  const prior = JSON.parse(localStorage.termoData || 'null')
  if (prior?.version === 2) return prior
  const base = seed()
  if (!prior) return base
  const merged = { ...base, ...prior }
  merged.offers = [
    ...prior.offers.map((o) => ({
      ...o,
      id: uid(),
      stock: 10,
      category: 'gear',
      image: 3,
      shop: roles[o.owner].split('|')[0],
    })),
    ...catalog,
  ]
  merged.ads = [
    ...prior.ads.map((a) => ({
      ...a,
      id: uid(),
      type: 'نظرسنجی',
      audience: 'همه',
      legacy: true,
    })),
    ...tasks,
  ]
  for (const key of ['ledger', 'orders', 'tickets'])
    merged[key].forEach((x) => (x.id ??= uid()))
  return merged
}
const db = loadData()
const balance = () => db.ledger.reduce((sum, x) => sum + x.cost, 0)
const notify = (to, title, kind = 'سامانه') =>
  db.alerts.unshift({ to, title, kind, date: today(), read: false })
function post(title, cost, ref = uid()) {
  if (balance() + cost < 0 || db.ledger.some((x) => x.id === ref))
    throw Error('موجودی یا شناسه تراکنش معتبر نیست')
  db.ledger.unshift({ title, cost, id: ref, date: today() })
  notify('student', title, 'امتیاز')
}
const student = () => db.profiles.student || {}
const minor = () => db.age < 18
const allowed = (key) => !minor() || !!db.limits[key]
const available = (a) =>
  a.status === 'live' &&
  (!a.start || a.start <= today()) &&
  (!a.end || a.end >= today()) &&
  (!a.audience || a.audience === 'همه' || a.audience === student().stage) &&
  allowed('ads')
const activeTasks = () => db.ads.filter(available)
const price = (o) => Math.round((o.price * (100 - (o.discount || 0))) / 100)
const shopOrders = () => db.orders.filter((o) => o.owner === role)
const moneyOrders = () =>
  db.orders.filter(
    (o) =>
      o.total != null &&
      ['paid', 'shipping', 'closed', 'refund'].includes(o.status),
  )
const total = (list, fn) => list.reduce((v, x) => v + (Number(fn(x)) || 0), 0)
const fee = (o) => Math.round((o.total * o.commission) / 100)
const myAlerts = () => db.alerts.filter((x) => x.to === role)
const pool = (key) => (db.records[role + key] ??= [])
