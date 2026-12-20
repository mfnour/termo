const agents = ['support', 'admin']
function openTicket(title) {
  form(
    title,
    [
      ['kind', 'موضوع|Category', ['درخواست', 'شکایت', 'اختلاف', 'بازپرداخت']],
      ['priority', 'اولویت|Priority', ['عادی', 'فوری']],
      ['note', 'شرح|Description', 'area'],
      ['file', 'پیوست|Attachment', 'file', '', true],
    ],
    (d) => {
      db.tickets.unshift({ ...d, title, id: uid(), from: role, status: 'new' })
      notify('support', title, 'پشتیبانی')
      return () => go('tickets', role === 'public' ? 'student' : role)
    },
  )
}
function tickets() {
  const staff =
    agents.includes(role) ||
    (role === 'manager' && db.permissions.includes('tickets'))
  let list = db.tickets.filter((x) => staff || x.from === role)
  if (page === 'disputes')
    list = list.filter((x) => ['شکایت', 'اختلاف'].includes(x.kind))
  const thread = (x) =>
    show(
      x.title,
      line(x.note, x.priority, attachment(x.file)) +
        line(x.reply || '', x.agent || '') +
        (x.chat || [])
          .map((m) => line(roles[m.from], m.body, attachment(m.file)))
          .join('') +
        row(
          x.status !== 'closed'
            ? btn('پیام|Reply', () =>
                form(
                  x.title,
                  [
                    ['body', 'متن|Message', 'area'],
                    ['file', 'پیوست|Attachment', 'file', '', true],
                  ],
                  (d) => {
                    ;(x.chat ??= []).push({ ...d, from: role })
                    notify(staff ? x.from : 'support', x.title, 'پشتیبانی')
                  },
                ),
              )
            : '',
          staff && x.status !== 'closed'
            ? act('ارجاع به مدیر|Escalate', () => {
                x.status = 'escalated'
                notify('admin', x.title)
              }) +
                btn('تعیین کارشناس|Assign', () =>
                  form(x.title, [['agent', 'کارشناس|Agent']], (d) =>
                    Object.assign(x, d),
                  ),
                ) +
                btn('حل و بستن|Resolve', () =>
                  form(x.title, [['reply', 'پاسخ|Resolution']], (d) => {
                    x.reply = d.reply
                    x.status = 'closed'
                    notify(x.from, x.title)
                  }),
                )
            : x.from === role && x.status === 'closed' && !x.rating
              ? btn('رضایت‌سنجی|Rate', () =>
                  form(
                    x.title,
                    [['rating', 'امتیاز|Rating', ['5', '4', '3', '2', '1']]],
                    (d) => Object.assign(x, d),
                  ),
                )
              : '',
        ),
    )
  return panel(
    'درخواست‌های پشتیبانی|Tickets',
    table(
      [
        'موضوع|Subject',
        'اولویت|Priority',
        'کارشناس|Agent',
        'وضعیت|Status',
        'گفتگو|Thread',
      ],
      list.map((x) => [
        txt(x.title),
        txt(x.priority),
        txt(x.agent || '—'),
        badge(x.status),
        btn('پیگیری|View', () => thread(x)),
      ]),
    ),
    btn('ثبت تیکت|New ticket', () => openTicket('EDUVERSE'), 'primary'),
  )
}
views.tickets = tickets
views.alerts = () => {
  const items = myAlerts()
  const filters = [
    ['all', 'همه|All'],
    ['unread', 'خوانده نشده|Unread'],
    ...[...new Set(items.map((a) => a.kind || 'سامانه'))].map((k) => [k, k]),
  ]
  return (
    tabs(filters) +
    panel(
      titles.alerts,
      items
        .filter(
          (a) =>
            !state.tab ||
            state.tab === 'all' ||
            (state.tab === 'unread' && !a.read) ||
            state.tab === (a.kind || 'سامانه'),
        )
        .map((a) =>
          line(
            a.title,
            a.kind || 'سامانه',
            a.read
              ? icon('Check')
              : act(
                  'خواندم|Read',
                  () => {
                    a.read = true
                  },
                  '',
                ),
            'Bell',
          ),
        )
        .join('') || empty(),
    )
  )
}
views.messages = () => {
  const target = role === 'support' ? state.tab || 'student' : 'support'
  const list = db.messages.filter(
    (x) => [x.to, x.from].includes(role) && [x.to, x.from].includes(target),
  )
  return (
    (role === 'support'
      ? tabs(
          Object.entries(roles).filter(
            ([r]) => !['support', 'public'].includes(r),
          ),
        )
      : '') +
    panel(
      roles[target],
      list
        .map((x) =>
          line(
            x.body,
            roles[x.from],
            attachment(x.file) +
              (x.read
                ? icon('Check')
                : x.to === role
                  ? act('خواندم|Read', () => {
                      x.read = true
                    })
                  : badge('new')),
          ),
        )
        .join('') || empty(),
      btn(
        'پیام جدید|New message',
        () =>
          form(
            roles[target],
            [
              ['body', 'پیام|Message', 'area'],
              ['file', 'پیوست|File', 'file', '', true],
            ],
            (d) => {
              db.messages.push({ ...d, from: role, to: target })
              notify(target, titles.messages, 'پیام')
            },
          ),
        'primary',
      ),
    )
  )
}
views.settings = () =>
  panel(
    'ترجیحات اعلان · نمایشی|Notification preferences · Demo',
    ['ایمیل', 'پیامک', 'پوش', 'اعلان کمپین']
      .map((k) =>
        line(
          k,
          '',
          act(
            db.settings[role + k] ? 'فعال|On' : 'خاموش|Off',
            () => {
              db.settings[role + k] = !db.settings[role + k]
            },
            '',
          ),
        ),
      )
      .join(''),
  )
views.ai = () =>
  panel(
    'دستیار شبیه‌سازی‌شده|Simulated assistant',
    pool('chat')
      .map((m) => line(m.q, m.a))
      .join('') +
      line(
        'پیشنهاد امروز|Suggestion',
        role === 'student'
          ? recommendations()[0]?.title
          : role === 'advertiser'
            ? 'نرخ تکمیل گروه‌های مخاطب را مقایسه کنید'
            : 'صف درخواست‌های باز را بررسی کنید',
        '',
        'Sparkles',
      ),
    btn(
      'سؤال بپرس|Ask',
      () =>
        form('دستیار|Assistant', [['q', 'پرسش|Question']], (d) =>
          pool('chat').unshift({
            ...d,
            a:
              role === 'student'
                ? /امتیاز|پاداش/.test(d.q)
                  ? 'پس از تأیید مأموریت، پاداش در کیف ثبت می‌شود.'
                  : recommendations().find((o) => t(o.title).includes(d.q))
                      ?.title ||
                    'برای جست‌وجوی دقیق‌تر از فیلترهای بازار استفاده کنید.'
                : 'برای بررسی عملکرد، سفارش‌ها و گزارش دوره را مقایسه کنید.',
          }),
        ),
      'primary',
    ),
  )
views.team = () =>
  records(titles.team, pool('team'), [
    ['title', 'نام|Name'],
    ['access', 'سطح دسترسی|Access', ['مشاهده', 'ویرایش', 'مدیریت']],
  ])
function supportOverview() {
  return (
    metrics([
      ['کل تیکت‌ها|Total', n(db.tickets.length), 'Headphones'],
      [
        'باز|Open',
        n(db.tickets.filter((t) => t.status !== 'closed').length),
        'Clock',
      ],
      [
        'ارجاعی|Escalated',
        n(db.tickets.filter((t) => t.status === 'escalated').length),
        'Users',
      ],
    ]) + tickets()
  )
}
titles.disputes = 'شکایات و اختلاف‌ها|Disputes'
register(
  'support',
  {
    'رسیدگی|Resolution': [
      'home',
      'tickets',
      'disputes',
      'messages',
      'alerts',
      'settings',
      'profile',
    ],
  },
  { home: supportOverview, disputes: tickets },
)
