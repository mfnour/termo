Object.assign(titles, {
  study: 'تحصیلات من|My education',
  signup: 'ثبت‌نام|Sign up',
  login: 'ورود|Login',
})
const accountTypes = [
  ['student', 'محصل|Student'],
  ['pupil', 'دانش‌آموز|School student'],
  ['university', 'دانشجو|University student'],
  ['graduate', 'فارغ‌التحصیل|Graduate'],
  ...[
    'parent',
    'advertiser',
    'seller',
    'provider',
    'partner',
    'school',
    'business',
  ].map((r) => [r, roles[r]]),
]
const studyFields = [
  ['stage', 'وضعیت تحصیلی|Student status', stages.slice(1)],
  ['grade', 'مقطع|Degree'],
  ['major', 'رشته|Major'],
  ['school', 'مدرسه یا دانشگاه|School'],
  ['city', 'شهر|City'],
  ['interest', 'خدمات مورد علاقه|Interests', Object.entries(categories)],
  ['needs', 'نیاز آموزشی|Learning needs', 'text', '', true],
  ['skills', 'مهارت‌ها|Skills', 'text', '', true],
  ['preferences', 'ترجیحات خرید|Preferences', 'text', '', true],
]
function editProfile(r = role, initial = db.profiles[r] || {}, signup = false) {
  const fields = [
    ['title', 'نام نمایشی|Display name'],
    ...(r === 'student'
      ? [['birth', 'تاریخ تولد میلادی|Birth date', 'date'], ...studyFields]
      : [['info', 'معرفی|About']]),
  ]
  form(
    roles[r],
    fields.map(([k, l, y, v, opt]) => [k, l, y, initial[k] ?? v, opt]),
    (d) => {
      if (r === 'student') {
        const age =
          +today().slice(0, 4) -
          Number(d.birth.slice(0, 4)) -
          Number(today().slice(5) < d.birth.slice(5))
        if (d.birth !== student().birth) {
          db.age = age
          db.independent = age >= 18
          db.consent = false
          db.limits = {}
        }
      }
      db.profiles[r] = { ...d, created: db.profiles[r]?.created || today() }
      if (signup) return () => go('home', r)
    },
    signup ? 'ایجاد پروفایل نمایشی|Create demo profile' : 'ذخیره|Save',
    '',
    signup ? signupForm : null,
    (d) =>
      d.birth && d.birth > today() ? 'تاریخ تولد نامعتبر|Invalid birthday' : '',
  )
}
function signupForm() {
  form(
    titles.signup,
    [['type', 'نوع حساب|Account type', accountTypes]],
    (d) => () => {
      const stage = {
        pupil: 'مدرسه',
        university: 'دانشگاه',
        graduate: 'فارغ‌التحصیل',
      }[d.type]
      editProfile(
        stage ? 'student' : d.type,
        { stage: stage || 'دانشگاه' },
        true,
      )
    },
    'بعدی|Next',
    '<p>' +
      t(
        'هر نقش یک پروفایل نمایشی دارد. ثبت‌نام، مشخصات همان نقش را به‌روز می‌کند.|One demo profile per role. Sign-up updates that profile.',
      ) +
      '</p>',
  )
}
views.profile = () => {
  const profile = db.profiles[role] || {}
  return (
    panel(
      profile.title || roles[role],
      Object.entries(profile)
        .filter(([k, v]) => !['title', 'created'].includes(k) && v)
        .map(([k, v]) =>
          line(
            studyFields.find((x) => x[0] === k)?.[1] ||
              (k === 'birth' ? 'تولد' : 'معرفی'),
            categories[v] || v,
          ),
        )
        .join(''),
      btn('ویرایش|Edit', () => editProfile(), 'primary'),
    ) +
    grid(
      ['seller', 'partner', 'provider', 'advertiser', 'school']
        .filter((r) => r !== role)
        .map((r) => {
          const x = db.upgrades.find((u) => u.to === r && u.from === role)
          return card(
            roles[r],
            x ? badge(x.status) : '',
            !x
              ? act('درخواست ارتقا|Request access', () =>
                  db.upgrades.push({ from: role, to: r, status: 'pending' }),
                )
              : x.status === 'done'
                ? link('home', 'ورود|Enter', r)
                : '',
          )
        }),
    )
  )
}
function studentHome() {
  const p = student(),
    list = activeTasks()
  const hero =
    '<div class="welcome"><div><small>' +
    txt([p.stage, p.major, p.school].filter(Boolean).join(' · ')) +
    '</small><h1>' +
    t('خوش آمدید، |Welcome, ') +
    txt(p.title || roles.student) +
    '</h1><p>' +
    txt(db.plans.student?.name || 'عضویت رایگان|Free membership') +
    ' · ' +
    txt(levels[Math.min(5, Math.floor(earned() / 1000))]) +
    '</p></div>' +
    row(
      link('missions', 'شروع مأموریت|Start mission', role, 'primary', 'Target'),
      link('cart', 'سبد خرید|Cart', role, 'glass', 'ShoppingCart'),
    ) +
    '</div>'
  const stats = metrics([
    [
      'امتیاز قابل استفاده|Available',
      n(balance()),
      'Wallet',
      pts(
        total(
          db.ads.filter((a) => a.status === 'submitted'),
          (a) => a.cost,
        ),
      ) +
        ' ' +
        t('در انتظار|pending'),
    ],
    [
      'سطح وفاداری|Loyalty',
      levels[Math.min(5, Math.floor(earned() / 1000))],
      'Award',
      pts(earned()),
    ],
    ['مأموریت‌های فعال|Missions', n(list.length), 'Target'],
    ['سفارش‌ها|Orders', n(db.orders.length), 'ShoppingCart'],
  ])
  const more = (p) => link(p, 'مشاهده همه|View all', role, 'plain')
  const products = panel(
    'پیشنهادهای متناسب با تحصیل شما|Recommended services',
    recommendations()
      .filter((o) => o.owner !== 'seller')
      .slice(0, 4)
      .map((o) =>
        line(
          o.title,
          o.shop,
          row(
            '<b>' + (o.price ? money(price(o)) : pts(o.cost)) + '</b>',
            btn('مشاهده|View', () => details(o)),
          ),
          'BookOpen',
        ),
      )
      .join('') || empty(),
    more('services'),
  )
  const missions = panel(
    'مأموریت‌های پیشنهادی|Top missions',
    (list
      .slice(0, 3)
      .map((a) =>
        line(
          a.title,
          a.type,
          btn('+' + n(a.cost), () => mission(a), 'primary'),
        ),
      )
      .join('') || empty()) + loyalty(),
    more('missions'),
  )
  return (
    hero +
    stats +
    '<div class="columns">' +
    products +
    missions +
    panel(
      'سفارش‌های اخیر|Latest orders',
      db.orders
        .slice(0, 3)
        .map((o) => line(o.title, o.date, badge(o.status)))
        .join('') || empty(),
      more('orders'),
    ) +
    panel(
      'میانبرها|Shortcuts',
      row(
        ...['wallet', 'rewards', 'offers', 'favorites', 'ai', 'events'].map(
          (p) => link(p, titles[p], role, '', symbol(p)),
        ),
      ),
    ) +
    panel(
      'اعلان‌های اخیر|Latest notifications',
      myAlerts()
        .slice(0, 3)
        .map((a) => line(a.title, a.date))
        .join('') || empty(),
      more('alerts'),
    ) +
    panel(
      'رویدادها و جوایز|Events & rewards',
      db.events
        .slice(0, 2)
        .map((e) => line(e.title, e.date))
        .join('') +
        db.prizes
          .filter((p) => p.live && p.cost <= balance() && p.stock)
          .slice(0, 2)
          .map((p) =>
            line(
              p.title,
              pts(p.cost),
              btn('دریافت|Redeem', () => redeem(p)),
            ),
          )
          .join(''),
      more('rewards'),
    ) +
    '</div>'
  )
}
const accountPages = [
  'messages',
  'alerts',
  'tickets',
  'settings',
  'profile',
  'plans',
  'ai',
]
register(
  'student',
  {
    'همراه من|Personal': ['home', 'profile', 'study', 'family', 'ai'],
    'آموزش و رشد|Learning': [
      'services',
      'education',
      'classes',
      'tutors',
      'counsel',
      'exam',
      'resources',
      'university',
      'research',
      'career',
      'events',
    ],
    'بازار و خدمات|Shopping': [
      'market',
      'products',
      'books',
      'digital',
      'benefits',
      'offers',
      'cart',
      'favorites',
      'orders',
      'returns',
    ],
    'امتیاز و پاداش|Rewards': [
      'missions',
      'rewards',
      'wallet',
      'coupons',
      'referrals',
      'goals',
    ],
    'ارتباطات|Account': accountPages.filter(
      (x) => !['profile', 'ai'].includes(x),
    ),
  },
  {
    home: studentHome,
    study: () =>
      panel(
        titles.study,
        studyFields
          .map(([k, l]) =>
            line(l, categories[student()[k]] || student()[k] || '—'),
          )
          .join(''),
        btn('ویرایش|Edit', () => editProfile()),
      ),
    events: () =>
      panel(
        titles.events,
        db.events
          .map((e) =>
            line(
              e.title,
              e.date,
              e.joined
                ? badge('done')
                : act('ثبت‌نام|Join', () => {
                    e.joined = true
                  }),
            ),
          )
          .join(''),
      ),
  },
)
