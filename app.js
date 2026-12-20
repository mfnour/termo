const symbol = (k) =>
  ({
    home: 'LayoutDashboard',
    student: 'GraduationCap',
    parent: 'Users',
    market: 'Store',
    services: 'BookOpen',
    classes: 'Laptop',
    tutors: 'School',
    profile: 'User',
    study: 'GraduationCap',
    orders: 'ClipboardList',
    missions: 'Target',
    feedback: 'MessageCircle',
    performance: 'ChartColumn',
    budget: 'Wallet',
    counter: 'Ticket',
    redemptions: 'BadgeCheck',
    prizes: 'Gift',
    settlement: 'CreditCard',
    wallet: 'Wallet',
    rewards: 'Gift',
    coupons: 'Ticket',
    cart: 'ShoppingCart',
    favorites: 'Heart',
    messages: 'Mail',
    alerts: 'Bell',
    plans: 'CreditCard',
    tickets: 'Headphones',
    settings: 'Settings',
    ai: 'Sparkles',
    advertiser: 'Megaphone',
    ads: 'Megaphone',
    admin: 'ShieldCheck',
    analytics: 'ChartColumn',
    finance: 'Wallet',
    security: 'Lock',
    provider: 'BriefcaseBusiness',
    seller: 'Store',
    partner: 'Handshake',
    school: 'School',
    business: 'Users',
    support: 'Headphones',
    public: 'House',
    events: 'Calendar',
    reports: 'ChartColumn',
    career: 'BriefcaseBusiness',
    books: 'Library',
    review: 'BadgeCheck',
    create: 'Plus',
    team: 'Users',
    goals: 'Trophy',
  })[k] || 'Layers'
const isAdmin = () =>
  ['admin', 'security', 'analytics', 'finance'].includes(role)
const visible = () => routes().filter((p) => !db.flags[p] || role === 'admin')
const theme = () => (localStorage.dark ? localStorage.dark === '1' : isAdmin())
function workspaceGrid() {
  return grid(
    Object.entries(roles).map(([k, l]) =>
      link('home', l, k, k === role ? 'active' : '', symbol(k)),
    ),
  )
}
const switcher = () =>
  show('انتخاب محیط نمایشی|Demo workspaces', workspaceGrid(), 'wide')
const brand = () =>
  button(
    icon('GraduationCap') + 'EDUVERSE',
    () => go('home', 'public'),
    'brand',
  )
function nav() {
  return (
    '<input type="search" placeholder="' +
    t('جست‌وجوی منو…|Filter menu…') +
    '" aria-label="' +
    t('جست‌وجوی منو|Filter menu') +
    '" oninput="filterNav(this)">' +
    Object.entries(panels[role].groups)
      .map(([title, keys]) => {
        const list = keys.filter((k) => visible().includes(k))
        if (!list.length) return ''
        return (
          '<details open><summary>' +
          txt(title) +
          icon('ChevronDown') +
          '</summary>' +
          list
            .map((p) =>
              link(p, titles[p], role, p === page ? 'active' : '', symbol(p)),
            )
            .join('') +
          '</details>'
        )
      })
      .join('')
  )
}
function filterNav(input) {
  for (const group of input.parentElement.querySelectorAll('details')) {
    group.open = true
    for (const b of group.querySelectorAll('button'))
      b.hidden = !b.textContent
        .toLowerCase()
        .includes(input.value.toLowerCase())
    group.hidden = !group.querySelector('button:not([hidden])')
  }
}
const drawer = () => show(roles[role], '<nav>' + nav() + '</nav>', 'drawer')
function search() {
  let results = visible().map((k) => link(k, titles[k], role, '', symbol(k)))
  if (role === 'student' || role === 'public')
    results.push(
      ...liveOffers().map((o) => btn(o.title, () => details(o), '', 'Store')),
      ...activeTasks().map((a) =>
        btn(a.title, () => go('missions', 'student'), '', 'Target'),
      ),
    )
  show(
    titles.search,
    '<input autofocus type="search" placeholder="' +
      t('جست‌وجوی بخش‌ها و محتوا|Find pages and content') +
      '" oninput="filterResults(this)"><div class="results">' +
      results.join('') +
      '</div><p hidden>' +
      t('یافت نشد|No results') +
      '</p>',
  )
}
function filterResults(el) {
  const list = el.nextElementSibling
  for (const b of list.children)
    b.hidden = !b.textContent.toLowerCase().includes(el.value.toLowerCase())
  list.nextElementSibling.hidden = !!list.querySelector('button:not([hidden])')
}
function toolsBar() {
  const unread = myAlerts().filter((x) => !x.read).length
  const tool = (i, fn, label, cls = '') =>
    button(icon(i), fn, 'square ' + cls, label)
  return (
    '<div class="tools">' +
    tool('Search', search, titles.search) +
    tool(
      theme() ? 'Sun' : 'Moon',
      () => {
        localStorage.dark = theme() ? '0' : '1'
        render()
      },
      theme() ? 'حالت روشن|Light' : 'حالت تاریک|Dark',
    ) +
    btn(
      en ? 'فا' : 'EN',
      () => {
        en = !en
        localStorage.termoLang = en ? 'en' : 'fa'
        render()
      },
      'square',
    ) +
    (role === 'public'
      ? btn('ورود|Login', switcher, 'primary', 'LogIn')
      : button(
          icon('Bell') + (unread ? '<sup>' + n(unread) + '</sup>' : ''),
          () => go('alerts'),
          'square',
          titles.alerts,
        ) +
        tool('Mail', () => go('messages'), titles.messages, 'desktop') +
        (visible().includes('tickets')
          ? tool('CircleHelp', () => go('tickets'), titles.tickets, 'desktop')
          : '') +
        tool(
          'User',
          () =>
            show(
              roles[role],
              row(
                link('profile'),
                btn('تغییر محیط|Switch', switcher),
                link('home', 'صفحه عمومی|Public', 'public'),
              ),
            ),
          titles.profile,
        )) +
    '</div>'
  )
}
function shell(body) {
  const menu = button(
    icon('Menu'),
    drawer,
    'square mobile',
    'فهرست بخش‌ها|Menu',
  )
  const demo =
    '<small class="demo">' +
    t('نسخه نمایشی · داده‌های آزمایشی|Prototype · Demo data') +
    '</small>'
  if (role === 'public')
    return (
      '<header class="public">' +
      menu +
      brand() +
      '<nav>' +
      link('home', roles.student, 'student') +
      link('market') +
      link('earn') +
      link('solutions') +
      link('map') +
      '</nav>' +
      toolsBar() +
      '</header><main class="landing">' +
      demo +
      body +
      '<footer>' +
      brand() +
      row(
        ...routes()
          .slice(1)
          .map((k) => link(k, titles[k], role, 'plain')),
      ) +
      demo +
      '</footer></main>'
    )
  const shortcuts = [
    'home',
    'market',
    'missions',
    'wallet',
    'orders',
    'ads',
    'review',
    'inventory',
    'reports',
    'tickets',
  ]
    .filter((k) => visible().includes(k))
    .slice(0, 4)
  const sidebar =
    '<aside><div class="heading">' +
    brand() +
    button(
      icon('PanelRight'),
      () => root.classList.toggle('compact'),
      'square',
      'جمع کردن|Collapse',
    ) +
    '</div>' +
    btn(roles[role], switcher, 'role', 'ChevronDown') +
    '<nav>' +
    nav() +
    '</nav>' +
    link(
      'profile',
      db.profiles[role]?.title || titles.profile,
      role,
      'identity',
      'User',
    ) +
    '</aside>'
  const bar =
    '<header>' +
    menu +
    '<div class="crumb">' +
    btn(roles[role], switcher, 'plain') +
    ' / ' +
    txt(titles[page]) +
    '</div>' +
    toolsBar() +
    '</header>'
  const bottom =
    '<nav class="bottom">' +
    shortcuts
      .map((k) =>
        link(k, titles[k], role, k === page ? 'active' : '', symbol(k)),
      )
      .join('') +
    btn('بیشتر|More', drawer, '', 'Menu') +
    '</nav>'
  return (
    sidebar +
    '<div class="workspace">' +
    bar +
    '<main>' +
    demo +
    body +
    '</main>' +
    bottom +
    '</div>'
  )
}
function render() {
  modal.close()
  actions = []
  if (!visible().includes(page)) page = 'home'
  const handler = panels[role].handlers[page] || views[page]
  document.documentElement.lang = en ? 'en' : 'fa'
  document.documentElement.dir = en ? 'ltr' : 'rtl'
  document.body.classList.toggle('dark', theme())
  document.title = t(titles[page]) + ' · EDUVERSE'
  root.classList.toggle('app', role !== 'public')
  const heading =
    page === 'home' && ['student', 'public'].includes(role)
      ? ''
      : '<h1>' + txt(page === 'home' ? roles[role] : titles[page]) + '</h1>'
  const folded = [...root.querySelectorAll('aside details')].map(
    (group) => !group.open,
  )
  const scroll = root.querySelector('aside nav')?.scrollTop || 0
  root.innerHTML = shell(heading + handler())
  if (root.dataset.workspace === role) {
    root.querySelectorAll('aside details').forEach((group, i) => {
      if (
        !root.classList.contains('compact') &&
        folded[i] &&
        !group.querySelector('.active')
      )
        group.open = false
    })
    const nav = root.querySelector('aside nav')
    if (nav) nav.scrollTop = scroll
  }
  root.dataset.workspace = role
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
    for (const el of root.querySelectorAll('.metrics strong'))
      el.animate(
        [
          { opacity: 0.4, transform: 'translateY(4px)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 280 },
      )
}
document.onclick = (e) => {
  const b = e.target.closest('[data-action]')
  if (b) actions[b.dataset.action]?.()
}
function restore() {
  const [r, p] = location.hash.slice(1).split('/')
  role = Object.hasOwn(panels, r) ? r : 'public'
  page = p || 'home'
  state = {}
  render()
}
window.onhashchange = restore
window.onstorage = (e) => {
  if (e.key === 'termoData' && e.newValue) {
    Object.assign(db, JSON.parse(e.newValue))
    render()
    toast('داده‌ها به‌روز شدند|Data updated')
  }
}
restore()
