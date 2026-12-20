Object.assign(titles, {
  cases: 'پرونده‌های ریسک|Risk cases',
  audit: 'تاریخچه عملیات|Audit trail',
  privacy: 'حریم خصوصی|Privacy',
  verification: 'احراز هویت|Verification',
})
function trust() {
  return (
    panel(
      'ریسک فعالیت‌های مشکوک|Risk monitoring',
      chart(db.cases.map((x) => [x.title, x.risk])),
    ) +
    panel(
      titles.cases,
      table(
        ['هشدار|Alert', 'ریسک|Risk', 'وضعیت|Status', 'رسیدگی|Review'],
        db.cases.map((x) => [
          txt(x.title),
          n(x.risk),
          badge(x.status),
          x.status === 'closed'
            ? esc(x.note || '—')
            : btn('بررسی دستی|Review', () =>
                form(x.title, [['note', 'نتیجه رسیدگی|Decision']], (d) =>
                  Object.assign(x, d, { status: 'closed' }),
                ),
              ),
        ]),
      ),
      btn('گزارش تخلف|Report', () =>
        form(titles.cases, [['title', 'عنوان|Title']], (d) =>
          db.cases.unshift({ ...d, risk: 50, status: 'new' }),
        ),
      ),
    )
  )
}
const audit = () =>
  panel(
    titles.audit,
    table(
      ['تاریخ|Date', 'نقش|Role', 'عملیات|Action'],
      db.audit.map((x) => [x.date, txt(roles[x.role]), txt(x.title)]),
    ),
  )
register(
  'security',
  {
    'اعتماد|Trust': ['home', 'cases', 'audit', 'privacy'],
    'حساب|Account': accountPages,
  },
  { home: trust, cases: trust, audit, privacy: family },
)
