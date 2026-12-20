Object.assign(titles, {
  prizes: 'فهرست جوایز|Reward catalog',
  redemptions: 'درخواست‌های پاداش|Redemptions',
})
function prizeCatalog() {
  function edit(p) {
    form(
      titles.prizes,
      [
        ['title', 'نام جایزه|Name', 'text', p?.title],
        ['shop', 'پذیرنده|Partner', 'text', p?.shop],
        ['cost', 'امتیاز|Points', 'number', p?.cost],
        ['credit', 'اعتبار سبد به تومان|Cart credit', 'number', p?.credit],
        ['stock', 'تعداد|Stock', 'number', p?.stock],
      ],
      (d) => {
        if (p) Object.assign(p, d)
        else db.prizes.unshift({ ...d, id: uid(), manual: true, live: true })
      },
      'ذخیره|Save',
      '',
      null,
      (d) => (!d.cost || !d.credit ? 'ارزش پاداش الزامی است' : ''),
    )
  }
  return panel(
    titles.prizes,
    db.prizes
      .map((p) =>
        line(
          p.title,
          pts(p.cost) + ' · ' + money(p.credit),
          row(
            n(p.stock),
            btn('ویرایش|Edit', () => edit(p)),
            act(
              p.live ? 'توقف|Pause' : 'فعال|Enable',
              () => {
                p.live = !p.live
              },
              '',
            ),
          ),
        ),
      )
      .join(''),
    btn('جایزه جدید|New reward', () => edit(), 'primary'),
  )
}
function redemptions() {
  return panel(
    titles.redemptions,
    db.coupons
      .map((c) =>
        line(
          c.title,
          (c.shop || '') +
            ' · ' +
            c.code.slice(0, 4) +
            '•••' +
            c.code.slice(-2),
          c.status === 'pending'
            ? row(
                act('تأیید|Approve', () => {
                  c.status = 'done'
                  notify('student', c.title)
                }),
                act(
                  'رد|Reject',
                  () => {
                    c.status = 'rejected'
                    post(c.title, c.cost, 'refund-' + c.id)
                    db.prizes.find((p) => p.id === c.prize).stock++
                  },
                  '',
                ),
              )
            : badge(c.status),
        ),
      )
      .join('') || empty(),
  )
}
const partnerNav = () =>
  campaignNav([
    'home',
    'prizes',
    'redemptions',
    'counter',
    'reports',
    'settlement',
  ])
titles.counter = 'اعتبارسنجی کد|Redeem code'
function checkCoupon() {
  form(
    titles.counter,
    [['code', 'کد فعال محصل|Student coupon code']],
    (d) => {
      const coupon = findCode(d.code)
      return () =>
        confirmAction(
          coupon.title,
          coupon.code + ' · ' + money(coupon.credit),
          () => {
            if (coupon.status !== 'done' || !allowed('buy'))
              throw Error('کد قابل استفاده نیست')
            Object.assign(coupon, {
              status: 'used',
              used: coupon.credit,
              usedDate: today(),
              channel: 'counter',
            })
            notify('student', coupon.title, 'مصرف حضوری')
          },
        )
    },
    'بررسی اعتبار|Check code',
    '',
    null,
    (d) => {
      const coupon = findCode(d.code)
      if (!coupon || coupon.status !== 'done')
        return 'کد پیدا نشد یا قابل استفاده نیست.|Code unavailable.'
      if (!allowed('buy'))
        return 'رضایت والد لازم است|Parental consent required'
    },
  )
}
const findCode = (code) =>
  db.coupons.find((c) => c.code.toUpperCase() === code.toUpperCase())
function partnerReport() {
  const records = db.coupons.filter((c) => c.status !== 'rejected')
  const data = db.prizes.map((p) => {
    const group = records.filter(
      (c) => c.prize === p.id || (!c.prize && c.title === p.title),
    )
    const used = group.filter((c) => c.status === 'used')
    return [
      txt(p.title),
      n(p.stock),
      n(group.length),
      n(used.length),
      money(total(used, (c) => c.used)),
    ]
  })
  return (
    panel(
      'عملکرد پیشنهادها|Offer performance',
      table(
        [
          'جایزه|Offer',
          'موجودی|Stock',
          'درخواست|Claims',
          'مصرف|Used',
          'اعتبار مصرفی|Credit',
        ],
        data,
      ),
    ) +
    panel(
      'کمپین‌های همکار|Linked campaigns',
      db.ads
        .filter((a) => a.prizeId && a.status !== 'rejected')
        .map((a) =>
          line(
            a.title,
            db.prizes.find((p) => p.id === a.prizeId)?.title,
            n(db.coupons.filter((c) => c.campaign === a.id).length) +
              ' ' +
              t('درخواست|claims'),
          ),
        )
        .join('') ||
        empty(
          'در مرحلهٔ تعرفه و پاداش کمپین، یک جایزه انتخاب کنید.|Attach an offer in campaign pricing.',
        ),
    )
  )
}
function partnerSettlement() {
  const used = db.coupons.filter((c) => c.status === 'used')
  const payable = used.filter((c) => c.channel === 'counter' && !c.settlement)
  const amount = total(payable, (c) => c.used)
  return (
    panel(
      'تسویهٔ اعتبار حضوری|In-person credit settlement',
      line(
        'اعتبار آمادهٔ تسویه|Ready to settle',
        money(amount),
        amount
          ? act('درخواست تسویه|Request settlement', () => {
              const id = uid()
              payable.forEach((c) => (c.settlement = id))
              db.settlements.unshift({
                id,
                amount,
                owner: 'partner',
                status: 'pending',
              })
              notify('finance', titles.settlement)
            })
          : '',
      ) +
        db.settlements
          .filter((x) => x.owner === 'partner')
          .map((x) => line(x.id, money(x.amount), badge(x.status)))
          .join(''),
    ) +
    panel(
      'سوابق مصرف|Usage history',
      used
        .map((c) =>
          line(
            c.title,
            c.usedDate || '—',
            row(
              badge(c.channel === 'counter' ? 'حضوری|In person' : 'سبد|Cart'),
              money(c.used),
            ),
          ),
        )
        .join('') || empty(),
    )
  )
}
function partnerOverview() {
  const used = db.coupons.filter((c) => c.status === 'used')
  const count = (status) =>
    n(db.coupons.filter((c) => c.status === status).length)
  return (
    campaignHero(
      'شبکه پذیرندگان|Reward partners',
      'مدیریت اعتبار و پاداش|Manage rewards',
      'کد محصل را بررسی کنید و مصرف حضوری را ثبت کنید.|Check a student code and record a redemption.',
      'اعتبار مصرف‌شده|Applied credit',
      money(total(used, (c) => c.used)),
      btn('بررسی کد|Check code', checkCoupon, 'gold-button', 'Ticket'),
    ) +
    partnerNav() +
    metrics([
      [
        'جوایز فعال|Live offers',
        n(db.prizes.filter((p) => p.live && p.stock).length),
        'Gift',
      ],
      ['منتظر تأیید|Pending', count('pending'), 'Clock'],
      ['کد فعال|Ready', count('done'), 'Ticket'],
      ['مصرف‌شده|Used', count('used'), 'BadgeCheck'],
    ]) +
    redemptions() +
    partnerReport()
  )
}
register(
  'partner',
  {
    'پذیرنده|Partner': [
      'home',
      'prizes',
      'redemptions',
      'counter',
      'orders',
      'reports',
      'settlement',
      'documents',
    ],
    'حساب|Account': accountPages,
  },
  {
    home: partnerOverview,
    prizes: prizeCatalog,
    redemptions,
    counter: () =>
      partnerNav() +
      panel(
        titles.counter,
        btn('بررسی کد|Check code', checkCoupon, 'primary', 'Ticket'),
      ) +
      partnerSettlement(),
    reports: () => partnerNav() + partnerReport(),
    settlement: () => partnerNav() + partnerSettlement(),
  },
)
