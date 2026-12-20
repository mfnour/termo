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
      n(list.filter((a) => adState(a) === 'live').length),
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
function adState(a) {
  if (a.status === 'live' || a.status === 'started') {
    if (a.end < today()) return 'پایان‌یافته|Expired'
    if (a.paused) return 'متوقف|Paused'
    if (a.start > today()) return 'زمان‌بندی شده|Scheduled'
  }
  return a.status
}
function campaignDetail(a) {
  const canPause =
    role === 'advertiser' &&
    ['live', 'started'].includes(a.status) &&
    (!a.end || a.end >= today())
  show(
    a.title,
    adPreview(a) +
      line(a.activity || a.type, a.question, badge(adState(a))) +
      line(a.audience, a.city || 'همه') +
      line(a.start, a.end) +
      line('هزینهٔ تعامل|Unit cost', money(a.value || 0)) +
      (a.legacy ? '' : estimateCampaign(a.budget, a.value, a.cost)) +
      (verified(a)
        ? line(
            'بازخورد تأییدشده|Verified feedback',
            a.feedback || '—',
            a.rating ? '★ ' + n(a.rating) : '',
          )
        : '') +
      row(
        btn('پیش‌نمایش بیننده|Viewer preview', () => previewQuiz(a)),
        canPause
          ? act(a.paused ? 'ادامه نمایش|Resume' : 'توقف نمایش|Pause', () => {
              a.paused = !a.paused
            })
          : '',
      ),
    'wide',
  )
}
function previewQuiz(a) {
  show(
    'پیش‌نمایش · بدون امتیاز|Preview · No points',
    adPreview(a) +
      (a.quiz
        ? '<fieldset class="quiz"><legend>' +
          txt(a.question) +
          '</legend>' +
          a.options
            .map((o, i) =>
              btn(o, () => {
                modal.querySelector('output').textContent = t(
                  i === a.correct
                    ? 'پاسخ درست|Correct'
                    : 'دوباره امتحان کنید|Try again',
                )
              }),
            )
            .join('') +
          '<output aria-live="polite"></output></fieldset>'
        : line(a.activity || a.type, a.question)) +
      row(btn('بازگشت|Back', () => campaignDetail(a))),
  )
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
        badge(adState(a)),
        a.legacy ? pts(a.budget) : money(a.budget),
        money(spent(a)),
        btn('جزئیات|Details', () => campaignDetail(a)),
      ]),
    ),
    role === 'advertiser'
      ? btn('ساخت کمپین|Create campaign', () => builder(), 'primary', 'Plus')
      : '',
  )
}
const studioKeys = [
  'home',
  'ads',
  'create',
  'budget',
  'performance',
  'feedback',
]
titles.feedback = 'بازخورد مخاطبان|Audience feedback'
function adResponses() {
  const list = db.ads.filter(verified)
  const ratings = list.filter((a) => a.rating)
  return (
    metrics([
      ['تعامل تأییدشده|Verified', n(list.length), 'BadgeCheck'],
      ['پسندها|Likes', n(list.filter((a) => a.liked).length), 'Heart'],
      [
        'امتیاز میانگین از ۵|Mean score / 5',
        ratings.length
          ? n(total(ratings, (a) => a.rating) / ratings.length)
          : '—',
        'Star',
      ],
      [
        'نظرها|Comments',
        n(list.filter((a) => a.feedback).length),
        'MessageCircle',
      ],
    ]) +
    panel(
      titles.feedback,
      list
        .map((a) =>
          line(
            a.title,
            a.feedback || 'بدون نظر|No comment',
            row(
              a.liked ? icon('Heart') : '',
              a.rating ? '★ ' + n(a.rating) : '',
              btn('جزئیات|Details', () => campaignDetail(a)),
            ),
          ),
        )
        .join('') ||
        empty(
          'بازخوردها بعد از تأیید تعامل نمایش داده می‌شوند.|Feedback appears after approval.',
        ),
    )
  )
}
function funding() {
  const funds = studioFunds()
  return (
    campaignNav(studioKeys) +
    metrics([
      ['اعتبار تأمین‌شده|Funded', money(funds.deposit), 'Wallet'],
      ['رزرو کمپین‌ها|Reserved', money(funds.reserved), 'Lock'],
      ['مصرف تأییدشده|Spent', money(funds.consumed), 'BadgeCheck'],
      ['اعتبار آزاد|Available', money(funds.free), 'CreditCard'],
    ]) +
    '<div class="columns">' +
    campaignPlanner() +
    panel(
      'تاریخچه شارژ آزمایشی|Demo deposits',
      db.adTopups.map((x) => line(x.date, money(x.amount))).join('') +
        line('اعتبار اولیه|Initial credit', money(5000000)),
      btn('شارژ آزمایشی|Top up', chargeBrand, 'primary'),
    ) +
    '</div>' +
    campaigns(db.ads.filter((a) => a.funded))
  )
}
function studioHome() {
  const portfolio = db.ads.filter((a) => a.status !== 'rejected').slice(0, 3)
  return (
    campaignHero(
      'استودیو تبلیغات|Advertiser studio',
      'مدیریت کمپین و بازخورد|Campaigns and feedback',
      'هزینهٔ هر تعامل پس از تأیید پاسخ محصل ثبت می‌شود.|Campaign spend follows verified responses.',
      'اعتبار آزاد تبلیغات|Available funds',
      money(studioFunds().free),
      btn('شارژ آزمایشی|Top up', chargeBrand, 'gold-button', 'Plus'),
    ) +
    campaignNav(studioKeys) +
    panel(
      'ویترین کمپین‌ها|Campaign portfolio',
      '<div class="showcase">' +
        portfolio
          .map((a) =>
            button(
              adCover(a) +
                '<small>' +
                txt(a.brand) +
                ' · ' +
                txt(adTopics[a.topic]) +
                '</small><b>' +
                txt(a.title) +
                '</b>' +
                badge(adState(a)),
              () => campaignDetail(a),
              'portfolio-item',
            ),
          )
          .join('') +
        '</div>',
      link('create', 'کمپین جدید|New campaign', role, 'primary', 'Plus'),
    ) +
    metrics([
      ['مشاهده|Reach', n(total(db.ads, (a) => a.reach)), 'Target'],
      [
        'پسند تأییدشده|Verified likes',
        n(db.ads.filter((a) => verified(a) && a.liked).length),
        'Heart',
      ],
      [
        'بازخورد تأییدشده|Approved comments',
        n(db.ads.filter((a) => verified(a) && a.feedback).length),
        'MessageCircle',
      ],
      ['هزینه تعامل‌ها|Spend', money(total(db.ads, spent)), 'Wallet'],
    ]) +
    performanceChart() +
    campaigns()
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
  if (defaults.activity === quizType) db.draft = { ...defaults, step: 0 }
  else Object.assign(db.draft, defaults, { step: 0 })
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
      'feedback',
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
    home: studioHome,
    ads: () => campaignNav(studioKeys) + campaigns(),
    create: campaignCreation,
    feedback: () => campaignNav(studioKeys) + adResponses(),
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
    budget: funding,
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
    performance: () => campaignNav(studioKeys) + adReport(),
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
