Object.assign(titles, {
  services: 'خدمات محصلین|Student services',
  education: 'مرکز آموزش|Education',
  favorites: 'علاقه‌مندی‌ها|Wishlist',
  offers: 'پیشنهاد ویژه|Deals',
  returns: 'مرجوعی‌ها|Returns',
  products: 'محصولات|Products',
})
const liveOffers = () => db.offers.filter((o) => o.live)
const product = (id) => db.offers.find((o) => o.id === id)
const recommendations = () =>
  liveOffers()
    .filter(
      (o) =>
        !student().stage ||
        o.stage === 'همه' ||
        !o.stage ||
        o.stage === student().stage,
    )
    .sort(
      (a, b) =>
        Number(b.category === student().interest) -
        Number(a.category === student().interest),
    )
const shoppingRole = () => (role === 'public' ? 'student' : role)
function offerCard(o) {
  const liked = db.favorites.includes(o.id)
  return (
    '<article class="offer"><div class="photo"><img loading="lazy" src="assets/' +
    o.image +
    '.jpg" alt="' +
    txt(o.title) +
    '">' +
    (o.discount ? '<b>' + n(o.discount) + '٪</b>' : '') +
    button(
      icon('Heart'),
      () =>
        change('علاقه‌مندی', () => {
          db.favorites = liked
            ? db.favorites.filter((id) => id !== o.id)
            : [o.id, ...db.favorites]
        }),
      'square ' + (liked ? 'liked' : ''),
      'علاقه‌مندی|Favorite',
    ) +
    '</div><small>' +
    txt(o.shop) +
    ' · ' +
    txt(o.city) +
    ' ' +
    (o.rating ? '★ ' + n(o.rating) : '') +
    '</small><h3>' +
    txt(o.title) +
    '</h3>' +
    row(
      '<b>' + (o.price ? money(price(o)) : pts(o.cost)) + '</b>',
      btn('مشاهده|Details', () => details(o)),
    ) +
    '</article>'
  )
}
function quote(o) {
  form(
    o.title,
    [['note', 'شرح درخواست|Your request']],
    (d) => {
      db.orders.unshift({
        ...o,
        ...d,
        id: uid(),
        product: o.id,
        date: today(),
        status: 'new',
      })
      notify(o.owner, o.title, 'سفارش')
      return () => go('orders', shoppingRole())
    },
    'ارسال درخواست|Request',
  )
}
function details(o) {
  const reviews = db.reviews.filter((r) => r.product === o.id)
  const cart = () =>
    change('سبد خرید', () => {
      db.cart[o.id] = (db.cart[o.id] || 0) + 1
      return () => go('cart', shoppingRole())
    })
  show(
    o.title,
    '<img class="detail-photo" src="assets/' +
      o.image +
      '.jpg" alt="">' +
      line(
        o.shop,
        o.city,
        btn('پروفایل عرضه‌کننده|Seller', () =>
          show(
            o.shop,
            line(o.city, o.rating ? '★ ' + n(o.rating) : '') +
              liveOffers()
                .filter((x) => x.shop === o.shop)
                .map((x) =>
                  line(
                    x.title,
                    titles[x.category],
                    btn('مشاهده|View', () => details(x)),
                  ),
                )
                .join(''),
          ),
        ),
      ) +
      line(
        titles[o.category],
        o.description || o.stage,
        '<b>' + (o.price ? money(price(o)) : pts(o.cost)) + '</b>',
      ) +
      line('موجودی|Stock', n(o.stock)) +
      (o.promo
        ? line('کد تخفیف|Promo code', o.promo, n(o.percent) + '٪')
        : '') +
      row(
        o.price
          ? (db.cart[o.id] || 0) < o.stock
            ? btn('افزودن به سبد|Add to cart', cart, 'primary', 'ShoppingCart')
            : link('cart', 'سبد خرید|Cart', shoppingRole())
          : '',
        btn('درخواست شرایط|Request quote', () => quote(o)),
      ) +
      '<h3>' +
      t('نظر خریداران|Reviews') +
      '</h3>' +
      (reviews.map((r) => line('★ ' + n(r.rating), r.note)).join('') ||
        empty()),
  )
}
function catalogView() {
  const values = state.filters || {}
  const categoriesList = Object.entries(categories)
  const fields = [
    ['q', 'جست‌وجو|Search', 'search'],
    ['category', 'دسته‌بندی|Category', [['', 'همه|All'], ...categoriesList]],
    ['stage', 'مقطع|Stage', [['', 'همه|All'], ...stages.slice(1)]],
    [
      'city',
      'شهر|City',
      [
        ['', 'همه|All'],
        ...new Set(
          liveOffers()
            .map((o) => o.city)
            .filter(Boolean),
        ),
      ],
    ],
    ['max', 'سقف قیمت (تومان)|Max price', 'number'],
    ['min', 'حداقل امتیاز|Rating', [['', 'همه|All'], '4', '4.5', '4.8']],
  ]
  let list = liveOffers()
  if (categories[page]) list = list.filter((o) => o.category === page)
  if (['education', 'services'].includes(page))
    list = list.filter((o) => o.owner !== 'seller' && o.owner !== 'partner')
  if (page === 'education')
    list = list.filter((o) =>
      ['classes', 'tutors', 'exam', 'resources', 'counsel'].includes(
        o.category,
      ),
    )
  if (page === 'products') list = list.filter((o) => o.owner === 'seller')
  if (page === 'favorites')
    list = list.filter((o) => db.favorites.includes(o.id))
  if (page === 'offers') list = list.filter((o) => o.discount)
  list = list.filter(
    (o) =>
      (!values.q ||
        t(o.title + ' ' + o.shop)
          .toLowerCase()
          .includes(values.q.trim().toLowerCase())) &&
      (!values.category || values.category === o.category) &&
      (!values.city || values.city === o.city) &&
      (!values.stage || o.stage === 'همه' || o.stage === values.stage) &&
      (!values.max || price(o) <= Number(values.max)) &&
      (!values.min || o.rating >= +values.min),
  )
  const categoriesNav =
    page === 'market'
      ? row(
          ...['products', 'services', 'offers', 'cart'].map((k) =>
            link(k, titles[k], shoppingRole()),
          ),
        )
      : ''
  return (
    categoriesNav +
    '<div class="catalog"><form id="filters" class="panel">' +
    fields
      .filter(([k]) => k !== 'category' || !categories[page])
      .map(([k, l, y]) => field([k, l, y, values[k], true]))
      .join('') +
    row(
      '<button class="primary">' + t('اعمال فیلتر|Filter') + '</button>',
      btn('پاک کردن|Reset', () => go(page)),
    ) +
    '</form>' +
    grid(list.map(offerCard)) +
    '</div>'
  )
}
document.addEventListener('submit', (e) => {
  if (e.target.id !== 'filters') return
  e.preventDefault()
  state.filters = Object.fromEntries(new FormData(e.target))
  render()
})
function cartView() {
  const items = Object.keys(db.cart).map(product).filter(Boolean)
  if (!items.length)
    return empty('سبد خرید خالی است.|Your cart is empty.') + link('market')
  const subtotal = total(items, (o) => price(o) * db.cart[o.id])
  const coupons = db.coupons.filter((c) => c.status === 'done')
  function checkout() {
    if (!allowed('buy'))
      return toast('رضایت والد برای خرید لازم است.|Parent approval required')
    form(
      'تسویه آزمایشی|Demo checkout',
      [
        [
          'coupon',
          'اعتبار پاداش|Reward credit',
          [
            ['none', 'بدون اعتبار|No credit'],
            ...coupons.map((c) => [c.id, c.code + ' · ' + money(c.credit)]),
          ],
        ],
        ['promo', 'کد تخفیف فروشنده|Seller code', 'text', '', true],
        ['group', 'نوع سفارش|Order type', ['فردی', 'گروهی']],
        ['address', 'نشانی یا محل دریافت آزمایشی|Demo delivery address'],
      ],
      (d) => {
        const coupon = coupons.find((c) => c.id === d.coupon)
        const promo = items.find((o) => d.promo && d.promo === o.promo)
        const promoDiscount = promo
          ? Math.floor((price(promo) * db.cart[promo.id] * promo.percent) / 100)
          : 0
        const credit = Math.min(coupon?.credit || 0, subtotal - promoDiscount)
        return () =>
          confirmAction(
            'تأیید پرداخت آزمایشی|Confirm demo payment',
            money(subtotal - credit - promoDiscount),
            () => {
              if (
                items.some(
                  (o) => !o.live || !db.cart[o.id] || o.stock < db.cart[o.id],
                ) ||
                (coupon && coupon.status !== 'done')
              )
                throw Error('موجودی یا اعتبار تغییر کرده است')
              let left = credit
              for (const o of items) {
                const qty = db.cart[o.id],
                  value = qty * price(o) - (o === promo ? promoDiscount : 0),
                  discount = Math.min(left, value)
                left -= discount
                o.stock -= qty
                db.orders.unshift({
                  ...d,
                  id: uid(),
                  product: o.id,
                  title: o.title,
                  owner: o.owner,
                  shop: o.shop,
                  qty,
                  total: value - discount,
                  credit: discount,
                  commission: db.rate,
                  date: today(),
                  status: 'paid',
                })
                notify(o.owner, o.title, 'سفارش')
              }
              if (coupon) {
                coupon.status = 'used'
                coupon.used = credit
                coupon.usedDate = today()
                coupon.channel = 'cart'
                notify('partner', coupon.title, 'پاداش')
              }
              db.cart = {}
              notify('student', 'سفارش ثبت شد', 'سفارش')
              return () => go('orders')
            },
          )
      },
      'مرور سفارش|Review',
      line('مجموع|Subtotal', money(subtotal)),
      null,
      (d) =>
        d.promo && !items.some((o) => o.promo === d.promo)
          ? 'کد تخفیف معتبر نیست|Invalid code'
          : '',
    )
  }
  return panel(
    'سبد خرید|Cart',
    items
      .map((o) =>
        line(
          o.title,
          money(price(o) * db.cart[o.id]),
          row(
            act(
              '−',
              () => {
                if (--db.cart[o.id] === 0) delete db.cart[o.id]
              },
              '',
            ),
            n(db.cart[o.id]),
            db.cart[o.id] < o.stock
              ? act(
                  '+',
                  () => {
                    db.cart[o.id]++
                  },
                  '',
                )
              : '',
          ),
        ),
      )
      .join('') +
      line(
        'مجموع|Subtotal',
        money(subtotal),
        btn('تسویه آزمایشی|Checkout', checkout, 'primary'),
      ),
  )
}
function orderActions(o) {
  let buttons = ''
  const own = o.owner === role
  if (own && o.status === 'new')
    buttons = btn('پیشنهاد شرایط|Quote', () =>
      form(
        o.title,
        [
          ['terms', 'شرایط|Terms'],
          ['cost', 'امتیاز|Points', 'number', o.cost],
        ],
        (d) => {
          Object.assign(o, d, { status: 'quoted' })
          notify('student', o.title, 'سفارش')
        },
        'ثبت|Save',
        '',
        null,
        (d) => (!d.cost ? 'امتیاز لازم است' : ''),
      ),
    )
  if (own && ['paid', 'shipping', 'accepted'].includes(o.status))
    buttons = act(o.status === 'paid' ? 'ارسال|Ship' : 'اتمام|Complete', () => {
      o.status = o.status === 'paid' ? 'shipping' : 'closed'
      notify('student', o.title, 'سفارش')
    })
  if (o.status === 'refund' && (own || ['finance', 'admin'].includes(role)))
    buttons =
      act('تأیید مرجوعی|Refund', () => {
        o.status = 'refunded'
        const item = product(o.product)
        if (item) item.stock += o.qty
        if (o.credit)
          db.coupons.unshift({
            id: uid(),
            code: uid(),
            credit: o.credit,
            title: o.title,
            status: 'done',
          })
        notify('student', o.title, 'بازپرداخت')
      }) +
      act(
        'رد مرجوعی|Decline',
        () => {
          o.status = o.previous
        },
        '',
      )
  if (role !== 'student') return buttons
  if (o.status === 'quoted')
    buttons =
      (balance() >= o.cost
        ? act('پذیرش و مصرف امتیاز|Accept quote', () => {
            if (!allowed('buy')) throw Error('رضایت والد لازم است')
            post(o.title, -o.cost, o.id)
            o.paid = true
            o.status = 'accepted'
            notify(o.owner, o.title, 'سفارش')
          })
        : badge('امتیاز ناکافی')) +
      act(
        'رد|Decline',
        () => {
          o.status = 'rejected'
        },
        '',
      )
  if (
    o.total != null &&
    ['closed', 'paid', 'shipping'].includes(o.status) &&
    !o.settlement
  )
    buttons += btn('مرجوعی|Return', () =>
      form(o.title, [['reason', 'علت بازگشت|Reason']], (d) => {
        o.reason = d.reason
        o.previous = o.status
        o.status = 'refund'
        notify(o.owner, o.title, 'بازگشت')
      }),
    )
  if (o.status === 'closed' && !db.reviews.some((x) => x.order === o.id))
    buttons += btn('ثبت نظر|Review', () =>
      form(
        o.title,
        [
          ['rating', 'امتیاز|Rating', ['5', '4', '3', '2', '1']],
          ['note', 'نظر|Feedback'],
        ],
        (d) =>
          db.reviews.unshift({
            ...d,
            product: o.product,
            order: o.id,
            owner: o.owner,
          }),
      ),
    )
  return buttons + btn('شکایت|Complaint', () => openTicket(o.title))
}
function ordersView() {
  let list = ['student', 'admin', 'parent', 'finance'].includes(role)
    ? db.orders
    : shopOrders()
  if (page === 'returns') list = list.filter((o) => o.reason)
  return panel(
    titles[page],
    table(
      [
        'سفارش|Order',
        'تاریخ|Date',
        'مبلغ|Amount',
        'وضعیت|Status',
        'پیگیری|Tracking',
      ],
      list.map((o) => [
        txt(o.title) + '<small>' + esc(o.id) + '</small>',
        esc(o.date),
        o.total != null ? money(o.total) : pts(o.cost),
        badge(o.status),
        btn('جزئیات|Details', () =>
          show(
            o.title,
            line(o.id, o.date, badge(o.status)) +
              line(o.shop, o.note || o.address) +
              line(
                o.terms || o.reason,
                o.qty ? n(o.qty) + ' عدد' : '',
                o.total != null ? money(o.total) : pts(o.cost),
              ) +
              row(orderActions(o)),
          ),
        ),
      ]),
    ),
  )
}
for (const key of [
  'market',
  'education',
  'products',
  'favorites',
  'offers',
  'services',
  ...Object.keys(categories),
])
  views[key] = catalogView
Object.assign(views, {
  cart: cartView,
  orders: ordersView,
  returns: ordersView,
})
