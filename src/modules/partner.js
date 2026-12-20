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
          c.code,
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
function partnerOverview() {
  const used = db.coupons.filter((c) => c.status === 'used')
  return (
    metrics([
      ['صدور|Issued', n(db.coupons.length), 'Ticket'],
      ['استفاده|Used', n(used.length), 'Gift'],
      [
        'اعتبار مصرف شده|Credit applied',
        money(total(used, (c) => c.used)),
        'Wallet',
      ],
    ]) + redemptions()
  )
}
register(
  'partner',
  {
    'پذیرنده|Partner': [
      'home',
      'prizes',
      'redemptions',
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
    reports: partnerOverview,
    settlement: partnerOverview,
  },
)
