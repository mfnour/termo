Object.assign(titles, {
  payments: 'پرداخت‌ها|Payments',
  commission: 'کمیسیون|Commission',
  liability: 'تعهد پاداش|Liabilities',
  reconcile: 'تطبیق|Reconciliation',
  invoices: 'فاکتورها|Invoices',
  history: 'سوابق|History',
})
function financial() {
  const list = moneyOrders()
  const gmv = total(list, (o) => o.total),
    fees = total(list, fee)
  return (
    metrics([
      ['حجم فروش آزمایشی|Demo GMV', money(gmv), 'ShoppingCart'],
      ['کمیسیون سفارش‌ها|Fees', money(fees), 'Wallet'],
      [
        'مانده تسویه|Pending payouts',
        money(
          total(
            db.settlements.filter((x) => x.status === 'pending'),
            (x) => x.amount,
          ),
        ),
        'Clock',
      ],
      ['تعهد امتیازی|Points liability', pts(balance()), 'Gift'],
      [
        'اعتبار خرید فعال|Active credit',
        money(
          total(
            db.coupons.filter((x) => x.status === 'done'),
            (x) => x.credit,
          ),
        ),
        'Ticket',
      ],
    ]) +
    panel(
      'تطبیق فروش و کمیسیون|Reconciliation',
      table(
        ['مرجع|ID', 'فروش|Gross', 'کارمزد|Fee', 'خالص|Net'],
        list.map((o) => [
          esc(o.id),
          money(o.total),
          money(fee(o)),
          money(o.total - fee(o)),
        ]),
      ),
    )
  )
}
function settlements() {
  return panel(
    titles.settlement,
    db.settlements
      .map((x) =>
        line(
          roles[x.owner],
          money(x.amount),
          x.status === 'pending'
            ? act('تسویه آزمایشی|Demo payout', () => {
                x.status = 'done'
                notify(x.owner, titles.settlement)
              })
            : badge(x.status),
        ),
      )
      .join('') || empty(),
  )
}
function invoices() {
  return panel(
    'صورتحساب فروش آزمایشی|Demo invoices',
    table(
      ['شماره|Invoice', 'فروشگاه|Store', 'مبلغ|Amount', 'جزئیات|Details'],
      moneyOrders().map((o) => [
        esc(o.id),
        txt(o.shop),
        money(o.total),
        btn('مشاهده|View', () =>
          show(
            o.title,
            line('مرجع|Reference', o.id, o.date) +
              line('تعداد|Quantity', n(o.qty)) +
              line('اعتبار استفاده شده|Credit', money(o.credit || 0)) +
              line('پرداخت آزمایشی|Demo payment', money(o.total)) +
              line('کارمزد|Fee', money(fee(o))) +
              line('سهم فروشنده|Seller', money(o.total - fee(o))),
          ),
        ),
      ]),
    ),
  )
}
function transactionHistory() {
  const rows = db.orders
    .filter((o) => o.total != null)
    .flatMap((o) => {
      const entries = [[esc(o.id), txt('پرداخت|Payment'), money(o.total)]]
      if (o.status === 'refunded')
        entries.push([esc(o.id), txt('بازپرداخت|Refund'), money(-o.total)])
      return entries
    })
  for (const x of db.settlements.filter((x) => x.status === 'done'))
    rows.push([esc(x.id), txt(titles.settlement), money(-x.amount)])
  return panel(
    titles.history,
    table(['مرجع|Ref', 'نوع|Type', 'مبلغ|Amount'], rows),
  )
}
function revenue() {
  const orders = moneyOrders()
  return (
    panel(
      'کارمزد بر اساس فروشگاه · تومان|Fees by store',
      chart(
        [...new Set(orders.map((o) => o.shop))].map((shop) => [
          shop,
          total(
            orders.filter((o) => o.shop === shop),
            fee,
          ),
        ]),
      ),
    ) +
    panel(
      'هزینه تعامل‌های تأییدشده|Verified ad charges',
      line(
        'صورتحساب تبلیغ‌دهنده|Advertiser billing',
        money(total(db.ads, spent)),
      ),
    )
  )
}
register(
  'finance',
  {
    'مالی|Finance': [
      'home',
      'revenue',
      'payments',
      'commission',
      'settlement',
      'billing',
      'liability',
      'returns',
      'invoices',
      'history',
      'reconcile',
      'reports',
    ],
    'حساب|Account': accountPages,
  },
  {
    home: financial,
    revenue,
    payments: ordersView,
    commission: financial,
    settlement: settlements,
    billing: () => campaigns(db.ads.filter(verified)),
    liability: wallet,
    invoices,
    history: transactionHistory,
    reconcile: financial,
    reports: () => revenue() + transactionHistory(),
  },
)
