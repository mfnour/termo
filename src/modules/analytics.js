const dimensions = {
  executive: 'نمای مدیریتی|Executive',
  growth: 'رشد کاربران|Growth',
  engagement: 'مشارکت|Engagement',
  commerce: 'عملکرد بازار|Commerce',
  advertising: 'تبلیغات|Advertising',
  loyalty: 'پاداش|Rewards',
  revenue: 'درآمد|Revenue',
  partners: 'شرکا|Partners',
  retention: 'بازگشت|Retention',
  funnel: 'قیف تبدیل|Conversion',
  cohort: 'گروه‌ها|Cohorts',
  geography: 'جغرافیا|Geography',
  operations: 'عملیات|Operations',
}
Object.assign(titles, dimensions, {
  saved: 'گزارش‌های ذخیره‌شده|Saved reports',
})
function chart(data, kind = 'bar') {
  const max = Math.max(1, ...data.map((x) => x[1])),
    sum = total(data, (x) => x[1])
  const colors = [
    '#3478f6',
    '#7856e8',
    '#17b8a6',
    '#f2ae43',
    '#a477f5',
    '#22c5d8',
    '#e65a68',
  ]
  let percent = 0
  if (kind === 'pie' && sum)
    return (
      '<div class="pie" style="background:conic-gradient(' +
      data
        .map(([, v], i) => {
          const a = percent
          percent += (100 * v) / sum
          return colors[i % 7] + ' ' + a + '% ' + percent + '%'
        })
        .join(',') +
      ')"></div>' +
      row(
        ...data.map(
          ([k, v], i) =>
            '<small style="border-inline-start:4px solid ' +
            colors[i % 7] +
            ';padding:6px">' +
            txt(k) +
            ' ' +
            n(v) +
            '</small>',
        ),
      )
    )
  if (kind === 'line' && data.length > 1)
    return (
      '<svg class="trend" viewBox="0 0 600 130" preserveAspectRatio="none"><polyline fill="none" stroke="#3478f6" stroke-width="3" points="' +
      data
        .map(
          (x, i) =>
            (i * 600) / (data.length - 1) + ',' + (125 - (120 * x[1]) / max),
        )
        .join(' ') +
      '"/></svg>' +
      row(
        ...data.map(([k, v]) => '<small>' + txt(k) + ' · ' + n(v) + '</small>'),
      )
    )
  return data
    .map(
      ([label, value]) =>
        '<div class="bar ' +
        kind +
        '"><small>' +
        txt(label) +
        '</small><div><i style="width:' +
        (100 * value) / max +
        '%"></i></div><b>' +
        n(value) +
        '</b></div>',
    )
    .join('')
}
function analytics() {
  const id = dimensions[page] ? page : state.dimension || 'executive'
  const period = Number(state.period || 7),
    city = state.city || 'همه'
  const rows = (range) => {
    const since = today(-range * period + 1),
      until = today(-(range - 1) * period)
    const dated = (x) => x.date >= since && x.date <= until
    const orders = moneyOrders().filter(
      (o) => dated(o) && (city === 'همه' || product(o.product)?.city === city),
    )
    const ads = db.ads.filter(dated),
      ledger = db.ledger.filter(dated)
    const groups = (arr, key) =>
      [...new Set(arr.map(key))].map((k) => [
        k || '—',
        arr.filter((v) => key(v) === k).length,
      ])
    const count = (key) => orders.filter((x) => x.status === key).length
    const users = Object.values(db.profiles).filter((x) =>
      x.created ? dated({ date: x.created }) : range === 1,
    )
    const datasets = {
      executive: [
        ['سفارش', orders.length],
        ['تراکنش امتیاز', ledger.length],
        ['پاسخ', ads.length],
      ],
      growth: groups(users, (x) => x.stage || 'سازمان'),
      engagement: groups(ads, (a) => statusText[a.status]),
      commerce: groups(orders, (o) => titles[product(o.product)?.category]),
      advertising: groups(ads, (a) => a.type),
      loyalty: [
        [
          'کسب',
          total(
            ledger.filter((x) => x.cost > 0),
            (x) => x.cost,
          ),
        ],
        [
          'مصرف',
          -total(
            ledger.filter((x) => x.cost < 0),
            (x) => x.cost,
          ),
        ],
      ],
      revenue: orders.map((o) => [o.date, fee(o)]).reverse(),
      partners: groups(orders, (o) => o.shop),
      retention: [
        ['روزهای فعالیت', new Set(ledger.map((x) => x.date)).size],
        [
          'روزهای بدون فعالیت',
          period - new Set(ledger.map((x) => x.date)).size,
        ],
      ],
      funnel: [
        ['پرداخت', orders.length],
        ['ارسال', orders.length - count('paid')],
        ['تکمیل', count('closed')],
      ],
      cohort: groups(ads, (a) => a.audience),
      geography: groups(orders, (o) => product(o.product)?.city),
      operations: groups(db.audit.filter(dated), (x) => roles[x.role]),
    }
    return datasets[id]
  }
  const data = rows(1),
    previous = rows(2)
  return (
    panel(
      dimensions[id],
      tabs(
        [
          ['7', '۷ روز|7 days'],
          ['30', '۳۰ روز|30 days'],
          ['90', '۹۰ روز|90 days'],
        ],
        'period',
      ) +
        tabs(
          [
            ['bar', 'میله‌ای|Bars'],
            ['line', 'خطی|Line'],
            ['pie', 'دایره‌ای|Pie'],
            ['funnel', 'قیف|Funnel'],
          ],
          'kind',
        ) +
        (data.length ? chart(data, state.kind) : empty()) +
        row(
          btn('گزارش سفارشی|Custom', () =>
            form(
              'گزارش سفارشی|Custom report',
              [
                ['dimension', 'شاخص|Metric', Object.entries(dimensions), id],
                [
                  'city',
                  'فیلتر شهر سفارش‌ها|Order city',
                  ['همه', 'تهران', 'آنلاین', 'شیراز', 'اصفهان'],
                  city,
                ],
              ],
              (d) => () => go('home', 'analytics', { ...state, ...d }),
            ),
          ),
          act('ذخیره گزارش|Save', () =>
            db.reports.unshift({ title: dimensions[id], date: today(), data }),
          ),
          btn('پیش‌نمایش خروجی|Export preview', () =>
            show(
              dimensions[id],
              '<pre>' +
                esc(data.map(([k, v]) => t(k) + ',' + v).join('\n')) +
                '</pre>',
            ),
          ),
        ),
    ) +
    panel(
      'مقایسه دوره‌ها|Compare periods',
      table(
        ['عنوان|Metric', 'جاری|Current', 'قبلی|Previous'],
        [...new Set([...data, ...previous].map((x) => x[0]))].map((k) => [
          txt(k),
          n(data.find((x) => x[0] === k)?.[1] || 0),
          n(previous.find((x) => x[0] === k)?.[1] || 0),
        ]),
      ),
    )
  )
}
register(
  'analytics',
  {
    'تحلیل|Analytics': ['home', ...Object.keys(dimensions), 'saved'],
    'حساب|Account': accountPages,
  },
  {
    ...Object.fromEntries(
      ['home', ...Object.keys(dimensions)].map((k) => [k, analytics]),
    ),
    saved: () => grid(db.reports.map((r) => card(r.title, chart(r.data)))),
  },
)
