Object.assign(titles, {
  about: 'درباره ما|About',
  how: 'راهنمای استفاده|How it works',
  earn: 'کسب پاداش|Earn rewards',
  partnersInfo: 'همکاران|Partners',
  institutions: 'مؤسسات|Institutions',
  blog: 'دانش‌نامه|Blog',
  faq: 'پرسش‌های متداول|FAQ',
  contact: 'تماس|Contact',
  solutions: 'راهکار تبلیغات|Advertising',
})
const plans = {
  student: ['رایگان', 'پلاس', 'ویژه', 'نخبه'],
  advertiser: ['شروع', 'رشد', 'حرفه‌ای', 'سازمانی'],
  seller: ['پایه', 'تجاری', 'حرفه‌ای', 'سازمانی'],
  school: ['مؤسسه پایه', 'مؤسسه حرفه‌ای', 'مؤسسه سازمانی'],
}
function planPage() {
  const groups = { provider: 'seller', partner: 'seller', business: 'seller' }
  const target = state.tab || groups[role] || (plans[role] ? role : 'student')
  const cycle = state.cycle || 'month'
  const select = (name, cost) =>
    confirmAction(name, money(cost), () => {
      db.plans[target] = { name, cost, cycle }
      notify(target, name)
    })
  const typeTabs = tabs(Object.keys(plans).map((k) => [k, roles[k]]))
  const cards = plans[target].map((name, i) => {
    const key = target + i
    const config = db.planConfig?.[key] || {
      monthly: (target === 'student' ? i : i + 1) * 99000,
      seats: 1 + i * 3,
      limit: (i + 1) * 10,
      support: i > 1 ? 'اولویت‌دار' : 'عادی',
      analysis: i > 1 ? 'پیشرفته' : 'پایه',
    }
    const cost = config.monthly * (cycle === 'year' ? 10 : 1)
    const selected =
      db.plans[target]?.name === name && db.plans[target].cycle === cycle
    function configure() {
      form(
        name,
        [
          ['monthly', 'نرخ ماهانه|Monthly rate', 'number', config.monthly],
          ['seats', 'کاربران|Seats', 'number', config.seats],
          ['limit', 'سقف اقلام|Limit', 'number', config.limit],
          ['support', 'پشتیبانی|Support', 'text', config.support],
          ['analysis', 'تحلیل|Analytics', 'text', config.analysis],
        ],
        (d) => {
          db.planConfig ??= {}
          db.planConfig[key] = d
        },
      )
    }
    return card(
      name,
      '<strong>' +
        money(cost) +
        '</strong>' +
        line('تعداد کاربران|Seats', n(config.seats)) +
        line('پشتیبانی|Support', config.support) +
        line('گزارش|Analytics', config.analysis) +
        (target !== 'student'
          ? line(target === 'advertiser' ? 'کمپین' : 'محصول', n(config.limit))
          : ''),
      (selected
        ? badge('live')
        : btn(
            'انتخاب آزمایشی|Select demo',
            () => select(name, cost),
            'primary',
          )) + (role === 'admin' ? btn('تنظیمات|Configure', configure) : ''),
    )
  })
  return (
    typeTabs +
    tabs(
      [
        ['month', 'ماهانه|Monthly'],
        ['year', 'سالانه|Yearly'],
      ],
      'cycle',
    ) +
    grid(cards)
  )
}
views.plans = planPage
const layers = [
  ['هسته و هویت|Identity', 'student', 'profile'],
  ['خدمات آموزشی|Learning', 'student', 'services'],
  ['بازار|Commerce', 'student', 'market'],
  ['تبلیغات|Advertising', 'advertiser', 'ads'],
  ['پاداش|Rewards', 'student', 'rewards'],
  ['شبکه همکاران|Partners', 'partner', 'home'],
  ['مالی|Finance', 'finance', 'home'],
  ['تحلیل|Analytics', 'analytics', 'home'],
  ['اعتماد|Trust', 'security', 'home'],
  ['مدیریت|Control', 'admin', 'home'],
]
views.map = () =>
  '<div class="map">' +
  layers
    .map(([l, r, p], i) => link(p, n(i + 1) + ' · ' + t(l), r, '', symbol(p)))
    .join('') +
  '</div>'
function landing() {
  const hero =
    '<section class="hero"><div><div class="eyebrow">' +
    icon('GraduationCap') +
    t('اکوسیستم خدمات و پاداش محصلین|Student services & rewards') +
    '</div><h1>' +
    t('یاد بگیر، کشف کن،|Learn. Discover.') +
    '<br><em>' +
    t('امتیاز بگیر.|Earn rewards.') +
    '</em></h1><p>' +
    t(
      'از کلاس و کارآموزی تا خرید لوازم تحصیل، با انجام مأموریت‌ها برای انتخاب بعدی‌ات اعتبار بگیر.|Discover classes, internships and study gear. Complete missions to unlock credit for your next purchase.',
    ) +
    '</p>' +
    row(
      link(
        'home',
        'ورود به پنل محصل|Student Hub',
        'student',
        'primary',
        'ArrowLeft',
      ),
      btn('ثبت‌نام آزمایشی|Demo sign-up', signupForm, '', 'User'),
    ) +
    '</div><div class="visual"><img src="assets/18.jpg" alt=""><div class="float first">' +
    icon('Gift') +
    pts(balance()) +
    '</div><div class="float second">' +
    icon('Target') +
    n(activeTasks().length) +
    ' ' +
    t('مأموریت فعال|open missions') +
    '</div></div></section>'
  const overview = metrics([
    [
      'خدمات آموزشی|Services',
      n(
        liveOffers().filter((o) => ['provider', 'school'].includes(o.owner))
          .length,
      ),
      'GraduationCap',
    ],
    [
      'کالاهای بازار|Products',
      n(liveOffers().filter((o) => o.owner === 'seller').length),
      'Store',
    ],
    ['پاداش‌ها|Rewards', n(db.prizes.filter((p) => p.live).length), 'Gift'],
    [
      'پذیرندگان|Partners',
      n(new Set(db.prizes.map((p) => p.shop)).size),
      'Handshake',
    ],
  ])
  return (
    hero +
    overview +
    '<div class="columns">' +
    panel(
      'آموزش و رشد شغلی|Learning & careers',
      line(
        'کلاس، مشاوره و مهارت‌آموزی|Classes, counseling and skills',
        '',
        link('services'),
        'BookOpen',
      ),
    ) +
    panel(
      'تبلیغات و پاداش|Engagement & rewards',
      line(
        'از طراحی کمپین تا تأیید تعامل|From brief to verified engagement',
        '',
        link('home', 'استودیو|Studio', 'advertiser'),
        'Megaphone',
      ),
    ) +
    '</div>' +
    panel(
      'منتخب بازار|Featured',
      grid(
        [0, 8, 12, 13]
          .map((i) => product('P' + i))
          .filter((o) => o?.live)
          .map(offerCard),
      ),
      link('market'),
    ) +
    panel(
      'مأموریت‌های فعال|Open missions',
      grid(
        activeTasks()
          .slice(0, 3)
          .map((a) =>
            card(
              a.title,
              line(a.type, pts(a.cost)),
              link('missions', 'شرکت|Join', 'student'),
            ),
          ),
      ),
      link('earn'),
    ) +
    panel(
      'همکاران|Partners',
      row(...partners.map((x) => '<b>' + x + '</b>')),
      link('partnersInfo'),
    ) +
    panel(
      'عضویت و مزایا|Membership',
      line(
        'از عضویت رایگان تا دسترسی ویژه|Free through Elite',
        plans.student.join(' · '),
        link('plans'),
      ),
    ) +
    panel(
      'تجربه اعضا · نمونه|Demo testimonials',
      grid([
        card('آیدا، دانشجو', '«با امتیاز نظرسنجی برای خرید کتاب تخفیف گرفتم.»'),
        card('سام، مدرس', '«کلاس‌ها و درخواست‌های رزرو را یکجا می‌بینم.»'),
      ]),
    ) +
    row(btn('ساخت حساب نمایشی|Sign up', signupForm, 'primary'), link('map'))
  )
}
function information() {
  const info = {
    about: [
      'خدمات آموزشی، خرید و پاداش در یک حساب نمایشی.|Learning, commerce and rewards in one demo account.',
      'map',
      'public',
    ],
    how: [
      'پروفایل را تکمیل کنید، مأموریت انجام دهید و پس از تأیید مدیریت، پاداش بگیرید.|Complete a mission, get reviewed and claim credit.',
      'missions',
      'student',
    ],
    earn: [
      'با امتیاز تأییدشده، اعتبار سبد دریافت کنید.|Redeem points for cart credit.',
      'rewards',
      'student',
    ],
    solutions: [
      'کمپین را با هدف، مخاطب، بودجه و شرایط اعتبارسنجی بسازید.|Set a goal, audience and budget.',
      'create',
      'advertiser',
    ],
    partnersInfo: [partners.join(' · '), 'prizes', 'partner'],
    institutions: [
      'گروه‌های آموزشی، رویدادها و خدمات را مدیریت کنید.|Manage groups, events and services.',
      'home',
      'school',
    ],
  }
  const [copy, p, r] = info[page]
  return (
    panel(
      titles[page],
      '<p>' + txt(copy) + '</p>' + link(p, roles[r], r, 'primary'),
    ) + (page === 'about' ? views.map() : '')
  )
}
register(
  'public',
  {
    'کاوش|Explore': [
      'home',
      'about',
      'map',
      'how',
      'services',
      'market',
      'earn',
      'solutions',
      'partnersInfo',
      'plans',
      'institutions',
      'blog',
      'faq',
      'contact',
      'login',
      'signup',
    ],
  },
  {
    home: landing,
    about: information,
    how: information,
    earn: information,
    solutions: information,
    partnersInfo: information,
    institutions: information,
    login: () => workspaceGrid(),
    signup: () => btn('شروع ثبت‌نام|Get started', signupForm, 'primary'),
    contact: () =>
      btn(
        'پیام به پشتیبانی|Contact support',
        () => openTicket('تماس عمومی'),
        'primary',
      ),
    faq: () =>
      [
        ['چگونه امتیاز می‌گیرم؟', 'پاسخ مأموریت را برای بررسی مدیریت بفرستید.'],
        ['چطور از کوپن استفاده کنم؟', 'در تسویه، اعتبار فعال را انتخاب کنید.'],
        [
          'داده‌ها کجا هستند؟',
          'در همین مرورگر. پرداخت و احراز هویت نمایشی‌اند.',
        ],
      ]
        .map(
          ([q, a]) =>
            '<details class="panel"><summary>' +
            q +
            '</summary><p>' +
            a +
            '</p></details>',
        )
        .join(''),
    blog: () =>
      grid(
        [
          {
            title: 'انتخاب دوره',
            note: 'مقطع و شهر را در فیلتر خدمات انتخاب کنید و نظر خریداران را بخوانید.',
          },
          {
            title: 'راه استفاده از اعتبار',
            note: 'در باشگاه، جایزه را دریافت و هنگام تسویه انتخاب کنید.',
          },
          ...(db.records.adminposts || []),
        ].map((x) => card(x.title, esc(x.note))),
      ),
  },
)
