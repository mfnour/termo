Object.assign(titles, {
  adjust: 'اصلاح و انقضا|Adjustments',
  users: 'حساب‌ها|Accounts',
  access: 'مجوزها|Permissions',
  flags: 'مدیریت ماژول‌ها|Modules',
  content: 'محتوا و بنرها|Content',
  system: 'وضعیت سامانه|System health',
  finance: 'مالی|Finance',
  analytics: 'هوش تجاری|Analytics',
  security: 'نظارت|Trust',
  support: 'نظارت پشتیبانی|Support',
  catalog: 'کاتالوگ|Catalog',
  policies: 'قواعد اجرایی|Policies',
  broadcast: 'اطلاعیه‌ها|Announcements',
})
function queue() {
  const list = []
  const add = (title, body, approve, reject, win = false) =>
    list.push(
      card(
        title,
        body,
        btn(
          'تأیید|Approve',
          () => change('تأیید ' + t(title), approve, win),
          'primary',
        ) + act('رد|Reject', reject, ''),
      ),
    )
  for (const a of db.ads) {
    if (a.status === 'pending')
      add(
        a.title,
        line(
          'کمپین|Campaign',
          a.question,
          a.legacy ? pts(a.budget) : money(a.budget),
        ) +
          adPreview(a) +
          line(
            'ظرفیت برآوردی|Projected capacity',
            n(Math.floor(a.budget / (a.value || a.cost))),
          ),
        () => {
          a.status = 'live'
          notify('advertiser', a.title)
          notify('student', a.title, 'کمپین')
        },
        () => {
          a.status = 'rejected'
          notify('advertiser', a.title)
        },
      )
    if (a.status === 'submitted')
      add(
        a.title,
        line(a.question, a.answer, pts(a.cost)),
        () => {
          if (
            a.status !== 'submitted' ||
            a.value > a.budget ||
            (a.quiz && a.answer !== a.options[a.correct])
          )
            throw Error('امکان تأیید وجود ندارد')
          post(a.title, a.cost, 'mission-' + a.id)
          a.status = 'done'
          a.approvedDate = today()
          notify('advertiser', a.title, 'تعامل')
        },
        () => {
          a.status = 'rejected'
          notify('student', a.title)
        },
        true,
      )
  }
  for (const o of db.offers.filter((o) => !o.live && !o.denied))
    add(
      o.title,
      line(roles[o.owner], o.price ? money(price(o)) : pts(o.cost)),
      () => {
        o.live = true
        notify(o.owner, o.title)
      },
      () => {
        o.denied = true
      },
    )
  for (const u of db.upgrades.filter((u) => u.status === 'pending'))
    add(
      'ارتقای حساب|Access',
      line(roles[u.from], roles[u.to]),
      () => {
        u.status = 'done'
        notify(u.from, roles[u.to])
      },
      () => {
        u.status = 'rejected'
      },
    )
  for (const [r, s] of Object.entries(db.verifications || {}))
    if (s === 'pending')
      add(
        roles[r],
        (db.records[r + 'docs'] || []).map((x) => attachment(x.file)).join(''),
        () => {
          db.verifications[r] = 'done'
        },
        () => {
          db.verifications[r] = 'rejected'
        },
      )
  return list
}
const review = () => grid(queue())
function access() {
  return panel(
    'مجوزهای مدیر میانی|Manager permissions',
    ['review', 'reports', 'family', 'tickets', 'audit']
      .map((k) =>
        line(
          titles[k],
          '',
          act(
            db.permissions.includes(k) ? 'لغو|Revoke' : 'اعطای مجوز|Grant',
            () => {
              db.permissions = db.permissions.includes(k)
                ? db.permissions.filter((p) => p !== k)
                : [...db.permissions, k]
            },
          ),
        ),
      )
      .join(''),
  )
}
function controls() {
  const orders = moneyOrders()
  return (
    metrics([
      ['حساب‌ها|Accounts', n(Object.keys(db.profiles).length), 'Users'],
      ['سفارش‌ها|Orders', n(db.orders.length), 'ShoppingCart'],
      ['حجم بازار|GMV', money(total(orders, (o) => o.total)), 'Store'],
      ['کمیسیون|Commission', money(total(orders, fee)), 'Wallet'],
      [
        'کمپین فعال|Active ads',
        n(db.ads.filter((a) => a.status === 'live').length),
        'Megaphone',
      ],
      ['تعامل معتبر|Verified', n(db.ads.filter(verified).length), 'BadgeCheck'],
      ['صدور امتیاز|Points issued', n(earned()), 'Gift'],
      ['مصرف|Redeemed', n(earned() - balance()), 'Ticket'],
      ['منتظر بررسی|Approvals', n(queue().length), 'Clock'],
      [
        'هشدار|Alerts',
        n(db.cases.filter((c) => c.status === 'new').length),
        'ShieldCheck',
      ],
      [
        'پذیرندگان|Partners',
        n(new Set(db.prizes.map((p) => p.shop)).size),
        'Handshake',
      ],
      [
        'سلامت محلی|Local health',
        navigator.onLine ? 'آنلاین' : 'آفلاین',
        'Globe',
      ],
    ]) +
    '<div class="columns">' +
    panel(titles.review, grid(queue().slice(0, 2)), link('review')) +
    panel(
      'دسترسی مدیریتی|Operations',
      row(
        ...['finance', 'analytics', 'security', 'support'].map((r) =>
          link('home', roles[r], r, '', 'Layers'),
        ),
      ),
    ) +
    '</div>' +
    audit()
  )
}
const adminGroups = {
  'اکوسیستم|Platform': ['home', 'map', 'flags', 'policies'],
  'کاربران|Users': ['users', 'access', 'verification', 'family'],
  'بازار|Marketplace': ['catalog', 'orders', 'returns', 'commission'],
  'تبلیغات|Advertising': ['ads', 'review', 'budget'],
  'پاداش|Rewards': ['wallet', 'adjust', 'prizes', 'redemptions'],
  'مالی|Finance': ['finance', 'settlement', 'billing'],
  'امنیت|Trust': ['security', 'audit', 'privacy'],
  'محتوا|Publishing': ['content', 'broadcast'],
  'پشتیبانی|Support': ['support', 'tickets', 'disputes'],
  'تحلیل|Insights': ['analytics', 'reports', 'ai'],
  'سامانه|System': [
    'system',
    'api',
    'settings',
    'alerts',
    'messages',
    'profile',
  ],
  'اشتراک|Plans': ['plans'],
}
register('admin', adminGroups, {
  home: controls,
  adjust: () =>
    panel(
      titles.adjust,
      line(
        titles.wallet,
        pts(balance()),
        btn('تراکنش جدید|New transaction', () =>
          form(
            titles.adjust,
            [
              ['title', 'علت|Reason'],
              ['mode', 'نوع|Type', ['افزایش', 'کاهش', 'انقضا']],
              ['points', 'امتیاز|Points', 'number'],
            ],
            (d) => {
              post(d.title, d.mode === 'افزایش' ? d.points : -d.points)
              db.ledger[0].expired = d.mode === 'انقضا'
            },
            'ثبت|Save',
            '',
            null,
            (d) =>
              !d.points || (d.mode !== 'افزایش' && d.points > balance())
                ? 'مقدار نامعتبر'
                : '',
          ),
        ),
      ),
    ) + wallet(),
  access,
  review,
  verification: review,
  users: () =>
    panel(
      titles.users,
      Object.entries(roles)
        .filter(([r]) => r !== 'public')
        .map(([r, l]) =>
          line(
            l,
            db.profiles[r]?.title || 'پروفایل نمونه',
            badge(db.verifications?.[r] || 'نمایشی'),
          ),
        )
        .join(''),
    ),
  catalog: () =>
    panel(
      titles.catalog,
      db.offers
        .map((o) =>
          line(
            o.title,
            roles[o.owner],
            o.live
              ? act(
                  'توقف|Pause',
                  () => {
                    o.live = false
                    o.denied = true
                  },
                  '',
                )
              : act('فعال|Activate', () => {
                  o.live = true
                  o.denied = false
                }),
          ),
        )
        .join(''),
    ),
  commission: () =>
    panel(
      titles.commission,
      line(
        'نرخ سفارش‌های جدید|New order rate',
        n(db.rate) + '٪',
        btn('تغییر|Change', () =>
          form(
            titles.commission,
            [['rate', 'درصد|Percent', 'number', db.rate]],
            (d) => {
              db.rate = d.rate
            },
            'ذخیره|Save',
            '',
            null,
            (d) => (d.rate > 100 ? 'حداکثر ۱۰۰' : ''),
          ),
        ),
      ),
    ),
  ads: () => campaigns(),
  budget: adReport,
  prizes: prizeCatalog,
  redemptions,
  finance: financial,
  settlement: settlements,
  billing: () => campaigns(db.ads.filter(verified)),
  security: trust,
  audit,
  privacy: family,
  support: supportOverview,
  disputes: tickets,
  analytics,
  reports: analytics,
  api: () =>
    empty('اتصال به وب‌هوک و API · به‌زودی|Webhooks and API · Coming soon'),
  flags: () =>
    panel(
      titles.flags,
      ['ai', 'events', 'referrals', 'goals']
        .map((k) =>
          line(
            titles[k],
            '',
            act(db.flags[k] ? 'غیرفعال|Off' : 'فعال|On', () => {
              db.flags[k] = !db.flags[k]
            }),
          ),
        )
        .join(''),
    ),
  content: () => records(titles.content, pool('posts')),
  policies: () => records(titles.policies, pool('policies')),
  broadcast: () =>
    panel(
      titles.broadcast,
      btn(
        'اعلان جدید|New announcement',
        () =>
          form(titles.broadcast, [['title', 'متن|Text']], (d) =>
            Object.keys(roles).forEach((r) => notify(r, d.title)),
          ),
        'primary',
      ),
    ),
  system: () =>
    panel(
      titles.system,
      line('فضای محلی|Storage', n(new Blob([JSON.stringify(db)]).size) + ' B') +
        line('آخرین رویداد|Latest activity', db.audit[0]?.date) +
        empty(
          'پایش سرور، پشتیبان‌گیری و استقرار · به‌زودی|Server monitoring, backups and deployment · Coming soon',
        ),
    ),
})
