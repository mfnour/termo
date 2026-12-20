Object.assign(titles, {
  groups: 'گروه‌های تحصیلی|Study groups',
  members: 'اعضای وابسته|Members',
  opportunities: 'فرصت‌های آموزشی|Opportunities',
  sponsors: 'حمایت و همکاری|Partnerships',
})
const orgViews = {
  ...sellerViews,
  events: () =>
    records(titles.events, db.events, [
      ['title', 'رویداد|Event'],
      ['date', 'تاریخ|Date', 'date'],
    ]),
  groups: () => records(titles.groups, pool('groups')),
  members: () =>
    records(titles.members, pool('members'), [
      ['title', 'نام|Name'],
      ['group', 'گروه|Group'],
      ['access', 'نقش|Role', ['عضو', 'مدرس', 'مدیر']],
    ]),
  opportunities: () => records(titles.opportunities, pool('open')),
  sponsors: () => records(titles.sponsors, pool('partners')),
  home: () =>
    metrics([
      ['اعضا|Members', n(pool('members').length), 'Users'],
      ['گروه‌ها|Groups', n(pool('groups').length), 'Library'],
      ['رویدادها|Events', n(db.events.length), 'Calendar'],
    ]) + inventory(),
}
register(
  'school',
  {
    'مؤسسه|Institution': [
      'home',
      'members',
      'groups',
      'events',
      'opportunities',
      'sponsors',
      'team',
    ],
    'خدمات|Services': [
      'inventory',
      'orders',
      'discounts',
      'returns',
      'reports',
      'settlement',
      'documents',
    ],
    'حساب|Account': accountPages,
  },
  orgViews,
)
