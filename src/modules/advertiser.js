const studioSteps = [
  [
    'هدف|Objective',
    [
      ['title', 'عنوان کمپین|Campaign title'],
      ['goal', 'هدف|Goal', ['آگاهی', 'یادگیری', 'تعامل', 'خرید']],
    ],
  ],
  ['نوع تبلیغ|Ad type', [['type', 'نوع|Format', types]]],
  [
    'مخاطبان|Audience',
    [['audience', 'گروه تحصیلی مجاز|Eligible cohort', stages]],
  ],
  [
    'تعریف مأموریت|Mission',
    [
      [
        'activity',
        'نوع فعالیت|Activity',
        [
          'مطالعه و پاسخ',
          'نظرسنجی',
          'بازخورد',
          'بررسی ویژگی',
          'تأیید سفارش',
          'دعوت رضایتی',
        ],
      ],
      ['question', 'شرط تکمیل و سؤال|Task and question', 'area'],
    ],
  ],
  [
    'محتوا|Creative',
    [
      ['brand', 'نام برند|Brand'],
      ['content', 'متن معرفی|Content', 'area'],
      ['file', 'پیوست اختیاری|Optional file', 'file', '', true],
    ],
  ],
  [
    'بودجه|Budget',
    [['budget', 'بودجه به تومان|Budget (IRT)', 'number', 1000000]],
  ],
  [
    'تعرفه و پاداش|Pricing',
    [
      [
        'value',
        'هزینه تعامل معتبر (تومان)|Verified engagement cost',
        'number',
        10000,
      ],
      ['cost', 'امتیاز غیرنقدی|Points', 'number', 150],
    ],
  ],
  [
    'زمان‌بندی|Schedule',
    [
      ['start', 'شروع|Start', 'date', today()],
      ['end', 'پایان|End', 'date', today(30)],
    ],
  ],
  ['پیش‌نمایش|Preview', []],
  ['بررسی نهایی|Final review', []],
]
function builder(i = db.draft.step || 0) {
  const draft = db.draft
  const [title, fields] = studioSteps[i]
  const preview =
    i >= 8
      ? studioSteps
          .slice(0, 8)
          .flatMap((x) => x[1])
          .filter((x) => draft[x[0]])
          .map(([k, l]) => line(l, k === 'file' ? draft[k].name : draft[k]))
          .join('')
      : ''
  form(
    title,
    fields.map(([k, l, y, v, opt]) => [
      k,
      l,
      y,
      y === 'file' ? '' : (draft[k] ?? v),
      opt,
    ]),
    (d) => {
      Object.assign(draft, d)
      if (i === 9) {
        db.ads.unshift({ ...draft, id: uid(), status: 'pending', reach: 0 })
        db.draft = {}
        notify('admin', draft.title, 'کمپین')
        return () => go('ads')
      }
      draft.step = i + 1
      return () => builder(i + 1)
    },
    i === 9 ? 'ارسال برای تأیید|Submit for review' : 'بعدی|Next',
    line('ساخت کمپین|Campaign builder', n(i + 1) + ' / ' + n(10)) +
      progress((i + 1) * 10) +
      preview,
    i ? () => builder(i - 1) : null,
    (d) => {
      if (i === 6 && (!d.value || !d.cost || d.value > draft.budget))
        return 'بودجه و پاداش را بررسی کنید|Check budget and reward'
      if (i === 7 && (d.end < d.start || d.end < today()))
        return 'زمان‌بندی معتبر نیست|Invalid dates'
    },
  )
}
const verified = (a) => a.status === 'done'
const spent = (a) => (verified(a) ? a.value || 0 : 0)
function adMetrics(list) {
  const budget = total(list, (a) => (a.legacy ? 0 : a.budget)),
    cost = total(list, spent),
    reach = total(list, (a) => a.reach),
    done = list.filter(verified).length
  return metrics([
    ['کل کمپین‌ها|Campaigns', n(list.length), 'Megaphone'],
    [
      'فعال|Active',
      n(list.filter((a) => a.status === 'live').length),
      'Target',
    ],
    ['بودجه|Budget', money(budget), 'Wallet'],
    ['هزینه|Spend', money(cost), 'CreditCard'],
    ['مانده|Remaining', money(budget - cost), 'Wallet'],
    ['دسترسی|Reach', n(reach), 'Users'],
    ['تعامل معتبر|Verified', n(done), 'BadgeCheck'],
    ['هزینه هر تعامل|CPE', money(done ? cost / done : 0), 'ChartColumn'],
    [
      'تبدیل به خرید|Purchase rate',
      n(
        reach
          ? (100 *
              list.filter((a) => a.type === 'خرید' && verified(a)).length) /
              reach
          : 0,
      ) + '٪',
      'ShoppingCart',
    ],
  ])
}
function campaigns(list = db.ads) {
  return panel(
    titles.ads,
    table(
      [
        'عنوان|Campaign',
        'وضعیت|Status',
        'بودجه|Budget',
        'هزینه|Spent',
        'گزارش|Report',
      ],
      list.map((a) => [
        txt(a.title),
        badge(a.status),
        a.legacy ? pts(a.budget) : money(a.budget),
        money(spent(a)),
        btn('جزئیات|Details', () =>
          show(
            a.title,
            line(a.type, a.audience) +
              line(a.activity || a.type, a.goal) +
              line(a.start, a.end) +
              line(a.question, pts(a.cost)) +
              attachment(a.file) +
              adMetrics([a]),
          ),
        ),
      ]),
    ),
    role === 'advertiser'
      ? btn('ساخت کمپین|Create campaign', () => builder(), 'primary', 'Plus')
      : '',
  )
}
Object.assign(titles, {
  create: 'ساخت کمپین|Create campaign',
  library: 'کتابخانه قالب‌ها|Library',
  audience: 'مخاطبان|Audience builder',
  segments: 'گروه‌ها|Segments',
  task: 'طراحی مأموریت|Mission builder',
  creative: 'استودیو محتوا|Creative studio',
  assets: 'دارایی‌ها|Assets',
  budget: 'مدیریت بودجه|Budget',
  bid: 'قیمت‌گذاری|Bidding',
  schedule: 'زمان‌بندی|Schedule',
  conversion: 'تبدیل|Conversion',
  insights: 'تحلیل مخاطب|Audience insights',
  ab: 'آزمون دو نسخه|A/B testing',
  billing: 'صورتحساب|Billing',
  api: 'اتصال‌ها|Integrations',
  performance: 'عملکرد|Performance',
})
function performanceChart() {
  const list = db.ads
  const reached = total(list, (a) => a.reach)
  const sent = list.filter((a) => a.answer).length
  const done = list.filter(verified).length
  const trend = Array.from({ length: 7 }, (_, i) => [
    today(i - 6),
    list.filter((a) => a.seenDate === today(i - 6)).length,
  ])
  return (
    '<div class="columns">' +
    panel('روند مشاهدهٔ محتوا · هفته اخیر|Daily views', chart(trend, 'line')) +
    panel(
      'مسیر تعامل|Engagement funnel',
      chart(
        [
          ['مشاهده|Viewed', reached],
          ['ارسال|Submitted', sent],
          ['تأیید|Verified', done],
          [
            'خرید معتبر|Verified purchase',
            list.filter((a) => verified(a) && a.type === 'خرید').length,
          ],
        ],
        'funnel',
      ) +
        line(
          'نرخ مشارکت|Submission rate',
          n(reached ? (100 * sent) / reached : 0) + '٪',
        ) +
        line(
          'تکمیل معتبر|Completion rate',
          n(reached ? (100 * done) / reached : 0) + '٪',
        ),
    ) +
    '</div>'
  )
}
function compareAds() {
  const first = db.ads.find((a) => a.id === state.a) || db.ads[0]
  const second = db.ads.find((a) => a.id === state.b) || db.ads[1]
  const choices = db.ads.map((a) => [a.id, a.title])
  return panel(
    titles.ab,
    table(
      ['شاخص|Metric', first.title, second.title],
      [
        ['دسترسی', n(first.reach), n(second.reach)],
        ['تعامل تأییدشده', n(+verified(first)), n(+verified(second))],
        ['هزینه', money(spent(first)), money(spent(second))],
        ['پاداش', pts(first.cost), pts(second.cost)],
      ],
    ),
    btn('انتخاب کمپین‌ها|Choose campaigns', () =>
      form(
        titles.ab,
        [
          ['a', 'نسخه اول|A', choices, first.id],
          ['b', 'نسخه دوم|B', choices, second.id],
        ],
        (d) => Object.assign(state, d),
        'مقایسه|Compare',
        '',
        null,
        (d) => (d.a === d.b ? 'دو کمپین متفاوت انتخاب کنید' : ''),
      ),
    ),
  )
}
const adReport = () =>
  adMetrics(db.ads) +
  performanceChart() +
  panel(
    'عملکرد گروه‌ها|Audience cohorts',
    stages
      .map((s) => {
        const list = db.ads.filter((a) => a.audience === s)
        return (
          line(
            s,
            n(list.length) + ' کمپین',
            badge(n(list.filter(verified).length) + ' تعامل معتبر'),
          ) +
          progress(
            list.length
              ? (100 * list.filter(verified).length) / list.length
              : 0,
          )
        )
      })
      .join(''),
  ) +
  campaigns()
const startCampaign = (defaults = {}) => {
  Object.assign(db.draft, defaults, { step: 0 })
  builder(0)
}
register(
  'advertiser',
  {
    'استودیو|Studio': [
      'home',
      'ads',
      'create',
      'library',
      'audience',
      'segments',
      'task',
      'creative',
      'assets',
    ],
    'مدیریت|Manage': [
      'budget',
      'bid',
      'schedule',
      'performance',
      'conversion',
      'insights',
      'ab',
      'billing',
      'reports',
    ],
    'سازمان|Organization': [
      'team',
      'api',
      'plans',
      'ai',
      'tickets',
      'messages',
      'alerts',
      'profile',
      'settings',
    ],
  },
  {
    home: () => adMetrics(db.ads) + performanceChart() + campaigns(),
    ads: () => campaigns(),
    create: () =>
      panel(
        titles.create,
        progress((db.draft.step || 0) * 10) +
          btn(
            db.draft.step ? 'ادامه پیش‌نویس|Continue draft' : 'شروع ساخت|Start',
            () => builder(),
            'primary',
          ),
      ),
    library: () =>
      grid(
        types.map((type) =>
          card(
            type,
            '',
            btn('استفاده از قالب|Use template', () => startCampaign({ type })),
          ),
        ),
      ),
    audience: () =>
      grid(
        stages.map((audience) =>
          card(
            audience,
            line(
              'کمپین‌ها|Campaigns',
              n(db.ads.filter((a) => a.audience === audience).length),
            ),
            btn('انتخاب|Use', () => startCampaign({ audience })),
          ),
        ),
      ),
    segments: () =>
      records(titles.segments, db.segments, [
        ['title', 'نام|Name'],
        ['stage', 'مقطع|Stage', stages],
      ]),
    task: () =>
      records(titles.task, pool('tasks'), [
        ['title', 'قالب|Template'],
        ['question', 'شرط تکمیل|Requirement'],
      ]) +
      pool('tasks')
        .map((x) => btn(x.title, () => startCampaign({ question: x.question })))
        .join(''),
    creative: () =>
      records(titles.creative, db.assets, [
        ['title', 'عنوان|Title'],
        ['file', 'فایل|File', 'file'],
      ]),
    assets: () =>
      panel(
        titles.assets,
        [...db.assets, ...db.ads.filter((a) => a.file)]
          .map((a) =>
            line(
              a.title,
              '',
              attachment(a.file) +
                btn('استفاده|Use', () => startCampaign({ file: a.file })),
            ),
          )
          .join('') || empty(),
      ),
    budget: () => adMetrics(db.ads) + campaigns(),
    bid: () =>
      panel(
        titles.bid,
        db.ads
          .map((x) => line(x.title, pts(x.cost), money(x.value || 0)))
          .join(''),
      ),
    schedule: () =>
      panel(
        titles.schedule,
        db.ads
          .map((a) =>
            line(
              a.title,
              (a.start || '—') + ' / ' + (a.end || '—'),
              badge(a.status),
            ),
          )
          .join(''),
      ),
    performance: adReport,
    conversion: () =>
      performanceChart() + campaigns(db.ads.filter((a) => a.type === 'خرید')),
    insights: adReport,
    reports: adReport,
    ab: compareAds,
    billing: () => campaigns(db.ads.filter(verified)),
    api: () =>
      empty('اتصال به سرویس بیرونی · به‌زودی|External API · Coming soon'),
  },
)
