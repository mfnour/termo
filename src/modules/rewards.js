Object.assign(titles, {
  coupons: 'کوپن‌ها|Coupons',
  goals: 'اهداف و نشان‌ها|Goals',
  referrals: 'دعوت‌ها|Referrals',
})
const earned = () =>
  total(
    db.ledger.filter((x) => x.cost > 0),
    (x) => x.cost,
  )
function loyalty() {
  const points = earned(),
    index = Math.min(5, Math.floor(points / 1000))
  return (
    line('سطح وفاداری|Loyalty', levels[index], badge(pts(points)), 'Award') +
    progress(index === 5 ? 100 : (points % 1000) / 10) +
    (index < 5
      ? '<small>' +
        pts(1000 - (points % 1000)) +
        ' ' +
        t('تا سطح بعد|to next tier') +
        '</small>'
      : '')
  )
}
function wallet() {
  const pending = db.ads
    .filter((a) => a.status === 'submitted')
    .map((a) => ({ ...a, date: a.date, title: a.title }))
  const list = {
    all: db.ledger,
    available: db.ledger.filter((x) => x.cost > 0),
    pending,
    earned: db.ledger.filter((x) => x.cost > 0),
    spent: db.ledger.filter((x) => x.cost < 0 && !x.expired),
    expired: db.ledger.filter((x) => x.expired),
  }[state.tab || 'all']
  return (
    metrics([
      ['موجودی|Balance', pts(balance()), 'Wallet'],
      ['منتظر تأیید|Pending', pts(total(pending, (x) => x.cost)), 'Clock'],
      [
        'دریافتی این ماه|Monthly points',
        pts(
          total(
            db.ledger.filter(
              (x) => x.date?.slice(0, 7) === today().slice(0, 7) && x.cost > 0,
            ),
            (x) => x.cost,
          ),
        ),
        'Award',
      ],
    ]) +
    panel(
      'دفتر امتیاز غیرنقدی|Non-cash ledger',
      loyalty() +
        tabs([
          ['all', 'تاریخچه|History'],
          ['available', 'قابل استفاده|Available'],
          ['pending', 'در انتظار|Pending'],
          ['earned', 'کسب‌شده|Earned'],
          ['spent', 'مصرف|Redeemed'],
          ['expired', 'منقضی|Expired'],
        ]) +
        (state.tab === 'available'
          ? line('قابل استفاده|Available', pts(balance()))
          : table(
              [
                'فعالیت|Activity',
                'تاریخ|Date',
                'مقدار|Amount',
                'نوع|Type',
                'مرجع|Reference',
              ],
              list.map((x) => [
                txt(x.title),
                esc(x.date) || '—',
                pts(x.cost),
                badge(
                  x.status ||
                    (x.expired ? 'منقضی' : x.cost < 0 ? 'برداشت' : 'واریز'),
                ),
                esc(x.id),
              ]),
            )),
      role === 'student' ? link('rewards') : '',
    )
  )
}
function mission(a) {
  const submitted = a.status === 'submitted'
  const open =
    available(a) ||
    (a.status === 'started' && available({ ...a, status: 'live' }))
  const creative = a.file?.url?.startsWith('data:video/')
    ? '<video controls width="100%" src="' + esc(a.file.url) + '"></video>'
    : a.file?.url?.startsWith('data:image/')
      ? '<img class="detail-photo" src="' + esc(a.file.url) + '" alt="">'
      : attachment(a.file)
  const intro =
    line(a.brand || a.type, a.activity || a.type, badge(a.status)) +
    line('پاداش پس از تأیید مدیریت|Reward after review', pts(a.cost)) +
    line(
      'مهلت|Deadline',
      a.end || 'آزاد',
      badge(a.cost >= 200 ? 'متوسط' : 'آسان'),
    ) +
    '<p>' +
    txt(a.content || a.question) +
    '</p>' +
    creative
  if (!open)
    return show(
      a.title,
      intro +
        line(
          submitted
            ? 'در انتظار بررسی مدیر|Awaiting review'
            : statusText[a.status],
          a.answer || '',
        ) +
        (a.status === 'done' ? link('wallet') : ''),
    )
  function answer() {
    form(
      a.title,
      [['answer', a.question, 'area']],
      (d) => {
        Object.assign(a, d, { date: today(), status: 'submitted' })
        notify('admin', a.title, 'مأموریت')
        return () => {
          render()
          mission(a)
        }
      },
      'ارسال برای بررسی|Submit',
      intro,
      null,
      (d) => {
        if (
          (a.type === 'خرید' || a.activity === 'تأیید سفارش') &&
          !db.orders.some(
            (o) =>
              o.id === d.answer &&
              ['paid', 'shipping', 'closed'].includes(o.status),
          )
        )
          return 'شناسه سفارش پرداخت‌شده لازم است'
        if (
          (a.type === 'دعوت' || a.activity === 'دعوت رضایتی') &&
          !db.invites.some((x) => x.code === d.answer && x.consent)
        )
          return 'کد دعوت دارای رضایت لازم است'
      },
    )
  }
  show(
    a.title,
    intro +
      line('شرط تکمیل|Requirement', a.question) +
      btn(
        a.status === 'started'
          ? 'ادامه|Continue'
          : 'شروع مأموریت|Start mission',
        () =>
          change('شروع مأموریت', () => {
            a.status = 'started'
            a.reach = 1
            a.seenDate ??= today()
            return answer
          }),
        'primary',
      ),
  )
}
function missionCard(a) {
  return card(
    a.title,
    line(a.type, a.end || '', badge(a.status)) +
      '<p>' +
      txt(a.question) +
      '</p>',
    btn(
      pts(a.cost) + ' · ' + t('جزئیات|Details'),
      () => mission(a),
      'primary',
      'Target',
    ),
  )
}
views.missions = () => {
  if (!allowed('ads'))
    return empty(
      'رضایت والد برای نمایش مأموریت‌ها لازم است.|Parent consent required.',
    )
  const list = db.ads.filter(
    (a) =>
      available(a) ||
      (['started', 'submitted', 'done', 'rejected'].includes(a.status) &&
        a.answer) ||
      a.status === 'started',
  )
  return (
    tabs([
      ['all', 'همه|All'],
      ['live', 'جدید|New'],
      ['started', 'در حال انجام|Started'],
      ['submitted', 'در بررسی|Pending'],
      ['done', 'تکمیل‌شده|Completed'],
    ]) +
    grid(
      list
        .filter(
          (a) => !state.tab || state.tab === 'all' || a.status === state.tab,
        )
        .map(missionCard),
    )
  )
}
function redeem(p) {
  confirmAction(p.title, pts(p.cost) + ' · ' + money(p.credit), () => {
    if (!p.stock || !allowed('buy'))
      throw Error('موجودی یا رضایت والد را بررسی کنید')
    const id = uid()
    post(p.title, -p.cost, id)
    p.stock--
    db.coupons.unshift({
      id,
      title: p.title,
      code: 'EDU-' + id.slice(0, 6),
      credit: p.credit,
      status: p.manual ? 'pending' : 'done',
      cost: p.cost,
      prize: p.id,
    })
    notify('partner', p.title, 'پاداش')
    return () => go('coupons')
  })
}
views.rewards = () =>
  panel(
    'باشگاه وفاداری|Loyalty club',
    loyalty() + line('قابل استفاده|Available', pts(balance()), link('coupons')),
    link('missions'),
  ) +
  grid(
    db.prizes
      .filter((p) => p.live && p.stock)
      .map((p) =>
        card(
          p.title,
          line(p.shop, money(p.credit), badge(pts(p.cost)), 'Gift'),
          balance() >= p.cost
            ? btn('دریافت پاداش|Redeem', () => redeem(p), 'primary')
            : link('missions', 'کسب امتیاز|Earn points'),
        ),
      ),
  )
views.coupons = () =>
  grid(
    db.coupons.map((c) =>
      card(
        c.title,
        line(
          c.status === 'done' ? c.code : statusText[c.status],
          money(c.credit),
          badge(c.status),
        ),
        c.status === 'done' ? link('cart', 'استفاده در سبد|Use in cart') : '',
      ),
    ),
  )
views.wallet = wallet
views.referrals = () =>
  panel(
    'دعوت با رضایت|Invitations',
    db.invites
      .map((x) =>
        line(
          x.code,
          x.consent ? 'رضایت ثبت شد' : 'منتظر رضایت',
          x.consent
            ? ''
            : act('شبیه‌سازی رضایت|Demo consent', () => {
                x.consent = true
              }),
        ),
      )
      .join('') || empty(),
    act('ایجاد کد دعوت|Invite', () => db.invites.push({ code: uid() })),
  )
function challengeSummary() {
  const done = db.ads.filter((a) => a.status === 'done')
  const days = new Set(done.map((a) => a.date))
  let streak = 0
  while (days.has(today(-streak))) streak++
  const weekly = done.filter((a) => a.date >= today(-6)).length
  return (
    metrics([
      ['زنجیره روزانه|Daily streak', n(streak), 'Award'],
      ['چالش هفتگی|Weekly challenge', n(weekly) + ' / ' + n(3), 'Trophy'],
      ['امروز|Today', days.has(today()) ? '✓' : n(0) + ' / ' + n(1), 'Target'],
    ]) + progress((weekly * 100) / 3)
  )
}
views.goals = () =>
  challengeSummary() +
  panel(
    'هدف شخصی|Personal goal',
    line(pts(db.goal || 3000), pts(earned())) +
      progress((100 * earned()) / (db.goal || 3000)) +
      row(
        btn('ویرایش هدف|Edit goal', () =>
          form('هدف|Goal', [['goal', 'امتیاز|Points', 'number']], (d) => {
            db.goal = d.goal
          }),
        ),
        act(
          db.rank ? 'خروج از رتبه‌بندی|Opt out' : 'رتبه‌بندی ناشناس|Opt in',
          () => {
            db.rank = !db.rank
          },
        ),
      ) +
      (db.rank
        ? [
            ['کاربر ۱۸', 3500],
            ['شما', earned()],
            ['کاربر ۲۳', 1400],
          ]
            .sort((a, b) => b[1] - a[1])
            .map(([k, v]) => line(k, pts(v)))
            .join('')
        : '') +
      levels
        .map((l, i) =>
          line(
            l,
            pts(i * 1000) +
              ' · ' +
              [
                'دسترسی پایه',
                'پیشنهاد ویژه',
                'اولویت کلاس',
                'تخفیف شریک',
                'پشتیبانی ویژه',
                'مزایای کامل',
              ][i],
            earned() >= i * 1000 ? icon('Award') : icon('Lock'),
          ),
        )
        .join(''),
  )
