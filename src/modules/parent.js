function family() {
  const parent = role === 'parent'
  const permissions = {
    ads: 'نمایش مأموریت‌ها|Missions',
    buy: 'خرید و پاداش|Purchases',
    orders: 'نمایش سفارش‌ها|Orders',
    study: 'فعالیت آموزشی|Education',
  }
  const controls =
    minor() && parent
      ? Object.entries(permissions)
          .map(([k, l]) =>
            line(
              l,
              db.limits[k] ? 'مجاز' : 'محدود',
              act(
                db.limits[k] ? 'لغو|Revoke' : 'اجازه|Allow',
                () => {
                  db.limits[k] = !db.limits[k]
                  notify('student', l, 'امنیت')
                },
                '',
              ),
            ),
          )
          .join('')
      : ''
  let action = ''
  if (!db.independent) {
    if (minor())
      action = act('شبیه‌سازی ۱۸ سالگی|Simulate age 18', () => {
        db.age = 18
      })
    else if (parent && !db.consent)
      action = act('درخواست استقلال|Request independence', () => {
        db.consent = true
        notify('admin', titles.family)
      })
    else if (db.consent && ['manager', 'admin'].includes(role))
      action = act('تأیید هویت نمایشی|Verify demo', () => {
        db.independent = true
        notify('student', titles.family)
      })
  }
  return (
    panel(
      'نظارت خانواده|Supervision',
      line(
        db.independent
          ? 'حساب مستقل|Independent'
          : db.consent
            ? 'منتظر بررسی|Pending'
            : 'تحت نظارت|Supervised',
        db.independent && parent ? '' : n(db.age),
        action,
      ) + controls,
    ) +
    (parent && minor() && db.limits.study
      ? panel(
          titles.events,
          db.events
            .filter((e) => e.joined)
            .map((e) => line(e.title, e.date))
            .join('') || empty(),
        )
      : '')
  )
}
views.family = family
register(
  'parent',
  {
    'خانواده|Family': ['home', 'family', 'orders'],
    'ارتباطات|Account': accountPages,
  },
  {
    home: family,
    orders: () =>
      minor() && db.limits.orders
        ? ordersView()
        : empty(
            'اجازه مشاهده سفارش‌ها فعال نیست.|Order visibility restricted.',
          ),
  },
)
