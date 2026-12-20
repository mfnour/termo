Object.assign(titles, {
  inventory: 'کالاها و خدمات|Inventory',
  sales: 'فروش|Sales',
  settlement: 'تسویه|Settlement',
  reviews: 'نظرات|Reviews',
  reservation: 'تقویم رزرو|Bookings',
  documents: 'مدارک و احراز|Documents',
  customers: 'مشتریان|Customers',
  discounts: 'تخفیف‌ها|Discounts',
})
function inventory() {
  function edit(o) {
    const fields = [
      ['title', 'عنوان|Title'],
      ['shop', 'فروشگاه|Store'],
      ['category', 'دسته|Category', Object.entries(categories)],
      ['price', 'قیمت تومان|Price', 'number'],
      ['discount', 'درصد تخفیف|Discount %', 'number', 0],
      ['stock', 'موجودی|Stock', 'number', 1],
      ['description', 'توضیحات|Description', 'area'],
    ]
    form(
      titles.inventory,
      fields.map(([k, l, y, v]) => [k, l, y, o?.[k] ?? v]),
      (d) => {
        const item = {
          ...d,
          owner: role,
          image: o?.image ?? (role === 'seller' ? 13 : 0),
          live: false,
          denied: false,
        }
        if (o) Object.assign(o, item)
        else db.offers.unshift({ ...item, id: uid() })
        notify('admin', d.title, 'عرضه')
      },
      'ارسال برای بررسی|Submit',
      '',
      null,
      (d) => (!d.price || d.discount > 100 ? 'قیمت یا تخفیف معتبر نیست' : ''),
    )
  }
  const list = db.offers.filter((o) => o.owner === role)
  return panel(
    titles.inventory,
    table(
      [
        'عنوان|Title',
        'قیمت|Price',
        'تعداد|Qty',
        'وضعیت|Status',
        'مدیریت|Manage',
      ],
      list.map((o) => [
        txt(o.title),
        o.price ? money(price(o)) : pts(o.cost),
        n(o.stock),
        badge(o.live ? 'live' : o.denied ? 'rejected' : 'pending'),
        btn('ویرایش|Edit', () => edit(o)),
      ]),
    ),
    btn('افزودن|Add', () => edit(), 'primary', 'Plus'),
  )
}
function sellerReport() {
  const orders = moneyOrders().filter((o) => o.owner === role)
  const eligible = orders.filter((o) => o.status === 'closed' && !o.settlement)
  const net = total(eligible, (o) => o.total - fee(o))
  return (
    metrics([
      [
        'فروش آزمایشی|Gross sales',
        money(total(orders, (o) => o.total)),
        'ShoppingCart',
      ],
      ['کمیسیون|Commission', money(total(orders, fee)), 'Wallet'],
      ['قابل تسویه|Payable', money(net), 'CreditCard'],
    ]) +
    panel(
      titles.settlement,
      db.settlements
        .filter((x) => x.owner === role)
        .map((x) => line(x.id, money(x.amount), badge(x.status)))
        .join('') || empty(),
      net
        ? act('درخواست تسویه|Request settlement', () => {
            const id = uid()
            eligible.forEach((o) => (o.settlement = id))
            db.settlements.unshift({
              id,
              amount: net,
              owner: role,
              status: 'pending',
            })
            notify('finance', titles.settlement)
          })
        : '',
    ) +
    ordersView()
  )
}
const sellerViews = {
  home: sellerReport,
  inventory,
  discounts: sellerDiscounts,
  reports: sellerReport,
  settlement: sellerReport,
  reservation: () =>
    records(titles.reservation, pool('bookings'), [
      ['title', 'خدمت|Service'],
      ['date', 'تاریخ|Date', 'date'],
      ['time', 'زمان|Time', 'time'],
    ]),
  reviews: () =>
    panel(
      titles.reviews,
      db.reviews
        .filter((r) => r.owner === role)
        .map((x) => line(product(x.product)?.title, x.note, '★ ' + n(x.rating)))
        .join('') || empty(),
    ),
  customers: () =>
    panel(
      titles.customers,
      line('خریدار نمونه|Demo buyer', n(shopOrders().length) + ' سفارش'),
    ),
}
views.documents = () =>
  records(titles.documents, pool('docs'), [
    ['title', 'نام سند نمونه|Demo document'],
    ['file', 'مدرک نمایشی|Sample file', 'file'],
  ]) +
  btn('درخواست احراز نمایشی|Request verification', () =>
    change('احراز', () => {
      db.verifications ??= {}
      db.verifications[role] = 'pending'
      notify('admin', roles[role])
    }),
  ) +
  (db.verifications?.[role] ? badge(db.verifications[role]) : '')
const sellerGroups = {
  'مدیریت فروشگاه|Store': [
    'home',
    'inventory',
    'discounts',
    'orders',
    'returns',
    'reviews',
    'customers',
    'reservation',
  ],
  'مالی|Finance': ['settlement', 'reports', 'documents', 'team'],
  'حساب|Account': accountPages,
}
register('seller', sellerGroups, sellerViews)

function sellerDiscounts() {
  const items = db.offers.filter((o) => o.owner === role && o.price)
  return panel(
    titles.discounts,
    items
      .map((o) =>
        line(
          o.title,
          o.promo ? o.promo + ' · ' + n(o.percent) + '٪' : money(price(o)),
          row(
            btn('کد تخفیف|Coupon', () =>
              form(
                o.title,
                [
                  ['promo', 'کد|Code', 'text', o.promo],
                  ['percent', 'درصد|Percent', 'number', o.percent || 10],
                ],
                (d) => Object.assign(o, d),
                'ذخیره|Save',
                '',
                null,
                (d) =>
                  !d.percent ||
                  d.percent > 100 ||
                  db.offers.some((x) => x !== o && x.promo === d.promo)
                    ? 'درصد یا کد نامعتبر است|Invalid discount'
                    : '',
              ),
            ),
            o.promo
              ? act(
                  'حذف کد|Clear',
                  () => {
                    delete o.promo
                  },
                  '',
                )
              : '',
          ),
        ),
      )
      .join('') || empty(),
  )
}
