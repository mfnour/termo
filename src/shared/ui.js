const root = document.querySelector('#root'),
  modal = document.querySelector('#modal')
let en = localStorage.termoLang === 'en',
  role = 'public',
  page = 'home',
  state = {},
  actions = [],
  toastTimer
const panels = {},
  views = {},
  titles = {
    home: 'نمای کلی|Overview',
    profile: 'حساب کاربری|Profile',
    tickets: 'پشتیبانی|Support',
    alerts: 'اعلان‌ها|Notifications',
    messages: 'پیام‌ها|Messages',
    plans: 'پلن‌های عضویت|Plans',
    settings: 'تنظیمات|Settings',
    search: 'جست‌وجو|Search',
    ai: 'دستیار هوشمند|AI Insights',
    map: 'نقشه اکوسیستم|Ecosystem',
    reports: 'گزارش عملکرد|Reports',
    family: 'خانواده|Family',
    review: 'بررسی و تأیید|Approvals',
    team: 'اعضای تیم|Team',
    cart: 'سبد خرید|Cart',
    orders: 'سفارش‌ها|Orders',
    market: 'بازار|Marketplace',
    wallet: 'کیف امتیاز|Wallet',
    missions: 'آگهی و مأموریت|Ad missions',
    rewards: 'مرکز پاداش|Rewards',
    ads: 'کمپین‌ها|Campaigns',
    events: 'رویدادها|Events',
    ...categories,
  }
const t = (x) => {
  const parts = String(x ?? '').split('|')
  return en && parts[1] ? parts[1] : parts[0]
}
const esc = (x) =>
  String(x ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
const txt = (x) => esc(t(x))
const n = (x) =>
  Number(x).toLocaleString(en ? 'en-US' : 'fa-IR', { maximumFractionDigits: 1 })
const money = (x) => n(x) + ' ' + t('تومان|IRT'),
  pts = (x) => n(x) + ' ' + t('امتیاز|pts')
const icon = (k) =>
  '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
  (icons[k] || icons.Layers) +
  '</svg>'
const statusText = {
  pending: 'منتظر بررسی|Pending',
  new: 'جدید|New',
  submitted: 'در صف اعتبارسنجی|Submitted',
  live: 'فعال|Active',
  done: 'تأیید شده|Approved',
  rejected: 'رد شده|Rejected',
  paid: 'پرداخت آزمایشی|Demo payment',
  shipping: 'در مسیر|Shipping',
  closed: 'تکمیل شده|Complete',
  refund: 'درخواست بازگشت|Refund requested',
  refunded: 'بازگشت وجه|Refunded',
  quoted: 'پیشنهاد قیمت|Quote',
  accepted: 'پذیرفته شده|Accepted',
  started: 'در حال انجام|Started',
  escalated: 'ارجاع به مدیر|Escalated',
  used: 'مصرف شد|Used',
}
const badge = (k) =>
  '<span class="badge ' + esc(k) + '">' + txt(statusText[k] || k) + '</span>'
function button(html, fn, cls = '', label = '') {
  return (
    '<button type="button" class="' +
    cls +
    '" data-action="' +
    (actions.push(fn) - 1) +
    '" ' +
    (label
      ? 'aria-label="' + txt(label) + '" title="' + txt(label) + '"'
      : '') +
    '>' +
    html +
    '</button>'
  )
}
const btn = (label, fn, cls = '', i) =>
  button((i ? icon(i) : '') + txt(label), fn, cls)
const link = (p, label = titles[p], r = role, cls = '', i) =>
  btn(label, () => go(p, r), cls, i)
const act = (label, fn, cls = 'primary') =>
  btn(label, () => change(t(label), fn), cls)
const row = (...body) => '<div class="row">' + body.join('') + '</div>'
const empty = (msg = 'هنوز موردی ثبت نشده است.|No records yet.') =>
  '<p class="empty">' + txt(msg) + '</p>'
const grid = (items) =>
  '<div class="grid">' + (items.filter(Boolean).join('') || empty()) + '</div>'
const panel = (title, body, more = '') =>
  '<section class="panel"><div class="heading"><h2>' +
  txt(title) +
  '</h2>' +
  more +
  '</div>' +
  body +
  '</section>'
const card = (title, body = '', actions = '') =>
  '<article><h3>' +
  txt(title) +
  '</h3>' +
  body +
  (actions ? row(actions) : '') +
  '</article>'
const line = (title, sub = '', end = '', i) =>
  '<div class="line">' +
  (i ? '<span class="tile">' + icon(i) + '</span>' : '') +
  '<div><b>' +
  txt(title) +
  '</b><small>' +
  txt(sub) +
  '</small></div>' +
  end +
  '</div>'
const metrics = (items) =>
  '<div class="metrics">' +
  items
    .map(
      ([label, value, i, sub]) =>
        '<article><small>' +
        txt(label) +
        icon(i) +
        '</small><strong>' +
        esc(value) +
        '</strong>' +
        (sub ? '<small>' + txt(sub) + '</small>' : '') +
        '</article>',
    )
    .join('') +
  '</div>'
const progress = (v) =>
  '<progress max="100" value="' +
  Math.max(0, Math.min(v, 100)) +
  '"></progress>'
function toast(msg, win = false) {
  const el = document.querySelector('#toast')
  el.className = win ? 'show win' : 'show'
  el.textContent = t(msg)
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => (el.className = ''), 3200)
}
function change(label, fn, win = false) {
  const old = JSON.stringify(db)
  try {
    const next = fn()
    db.audit.unshift({ title: label, role, date: today() })
    localStorage.termoData = JSON.stringify(db)
    if (typeof next === 'function') next()
    else render()
    toast(
      win
        ? 'پاداش به کیف امتیاز اضافه شد|Points awarded'
        : 'ثبت شد · نسخه نمایشی|Saved · Demo',
      win,
    )
  } catch (e) {
    for (const key of Object.keys(db)) delete db[key]
    Object.assign(db, JSON.parse(old))
    render()
    toast(
      e.name === 'QuotaExceededError'
        ? 'فضای مرورگر کافی نیست|Storage full'
        : e.message,
    )
  }
}
function show(title, html, cls = '') {
  modal.className = cls
  modal.innerHTML =
    '<div class="heading"><h2>' +
    txt(title) +
    '</h2>' +
    button(icon('X'), () => modal.close(), 'square', 'بستن|Close') +
    '</div>' +
    html
  if (!modal.open) modal.showModal()
  modal.scrollTop = 0
}
function field([key, label, type = 'text', value = '', optional = false]) {
  const attr = 'name="' + key + '" ' + (optional ? '' : 'required')
  let control
  if (Array.isArray(type))
    control =
      '<select ' +
      attr +
      '>' +
      type
        .map((opt) => {
          const [v, l] = Array.isArray(opt) ? opt : [opt, opt]
          return (
            '<option value="' +
            esc(v) +
            '" ' +
            (String(value) === String(v) ? 'selected' : '') +
            '>' +
            txt(l) +
            '</option>'
          )
        })
        .join('') +
      '</select>'
  else if (type === 'area')
    control =
      '<textarea maxlength="500" ' + attr + '>' + esc(value) + '</textarea>'
  else
    control =
      '<input ' +
      attr +
      ' type="' +
      type +
      '" ' +
      (type === 'number'
        ? 'min="0" max="100000000000" step="1"'
        : 'maxlength="160"') +
      ' value="' +
      esc(value) +
      '">'
  return '<label>' + txt(label) + control + '</label>'
}
function form(
  title,
  fields,
  save,
  submit = 'ثبت|Save',
  intro = '',
  back = null,
  validate = null,
) {
  show(
    title,
    intro +
      '<form>' +
      fields.map(field).join('') +
      '<p class="error" role="alert"></p>' +
      row(
        '<button class="primary">' + txt(submit) + '</button>',
        btn(
          back ? 'بازگشت|Back' : 'انصراف|Cancel',
          back || (() => modal.close()),
        ),
      ) +
      '</form>',
  )
  const f = modal.querySelector('form')
  f.onsubmit = async (e) => {
    e.preventDefault()
    const data = {},
      err = f.querySelector('.error')
    for (const [key, , type, , optional] of fields) {
      const v = f.elements.namedItem(key)
      if (type === 'file') {
        const file = v.files[0]
        if (!file) continue
        if (file.size > 180000) {
          err.textContent = t(
            'حداکثر حجم پیوست ۱۸۰ کیلوبایت است|Maximum 180 KB',
          )
          return
        }
        data[key] = {
          name: file.name,
          url: await new Promise((resolve) => {
            const reader = new FileReader()
            reader.onload = () => resolve(reader.result)
            reader.onerror = () => resolve('')
            reader.readAsDataURL(file)
          }),
        }
      } else
        data[key] =
          type === 'number'
            ? Number(v.value)
            : v.value.trim().replaceAll('|', ' ')
      if (!optional && data[key] === '') {
        err.textContent = t('این قسمت را تکمیل کنید|Required')
        return
      }
    }
    if (!f.isConnected) return
    const message = validate?.(data)
    if (message) {
      err.textContent = t(message)
      return
    }
    change(t(title), () => save(data))
  }
}
const attachment = (file) =>
  file?.url?.startsWith('data:')
    ? '<a download="' +
      esc(file.name) +
      '" href="' +
      esc(file.url) +
      '">' +
      esc(file.name) +
      '</a>'
    : ''
const confirmAction = (title, description, fn) =>
  show(
    title,
    '<p>' +
      txt(description) +
      '</p>' +
      row(
        act('تأیید|Confirm', fn),
        btn('انصراف|Cancel', () => modal.close()),
      ),
  )
function tabs(options, key = 'tab') {
  return (
    '<div class="tabs">' +
    options
      .map(([id, label]) =>
        btn(
          label,
          () => {
            state[key] = id
            state.offset = 0
            render()
          },
          (state[key] ?? options[0][0]) === id ? 'active' : '',
        ),
      )
      .join('') +
    '</div>'
  )
}
function table(headers, rows) {
  if (!rows.length) return empty()
  const clean = (x) =>
    String(x)
      .replace(/<[^>]*>/g, '')
      .replace(/[۰-۹]/g, (c) => c.charCodeAt(0) - 1776)
      .replace(/[٬,]/g, '')
  const sorted = rows.slice()
  if (state.sort != null)
    sorted.sort(
      (a, b) =>
        clean(a[state.sort]).localeCompare(clean(b[state.sort]), 'fa', {
          numeric: true,
        }) * (state.dir || 1),
    )
  const offset = state.offset < rows.length ? state.offset : 0
  return (
    '<div class="scroll"><table><thead><tr>' +
    headers
      .map(
        (h, i) =>
          '<th>' +
          btn(
            t(h) + (state.sort === i ? (state.dir === 1 ? ' ↑' : ' ↓') : ' ↕'),
            () => {
              state.dir = state.sort === i ? -state.dir : 1
              state.sort = i
              render()
            },
            'plain',
          ) +
          '</th>',
      )
      .join('') +
    '</tr></thead><tbody>' +
    sorted
      .slice(offset, offset + 8)
      .map(
        (r) => '<tr>' + r.map((c) => '<td>' + c + '</td>').join('') + '</tr>',
      )
      .join('') +
    '</tbody></table></div>' +
    (rows.length > 8
      ? row(
          offset
            ? btn('قبلی|Previous', () => {
                state.offset = offset - 8
                render()
              })
            : '',
          n(offset / 8 + 1) + ' / ' + n(Math.ceil(rows.length / 8)),
          offset + 8 < rows.length
            ? btn('بعدی|Next', () => {
                state.offset = offset + 8
                render()
              })
            : '',
        )
      : '')
  )
}
function records(
  title,
  list,
  fields = [
    ['title', 'عنوان|Title'],
    ['note', 'شرح|Description'],
  ],
  extra = '',
) {
  const edit = (item) =>
    form(
      title,
      fields.map(([k, l, y, v, opt]) => [k, l, y, item?.[k] ?? v, opt]),
      (d) => {
        if (item) Object.assign(item, d)
        else list.unshift(d)
      },
    )
  return panel(
    title,
    extra +
      list
        .map((item) =>
          line(
            item.title || item.name,
            fields
              .slice(1)
              .map(([k]) => item[k]?.name || item[k])
              .join(' · '),
            attachment(item.file) + btn('ویرایش|Edit', () => edit(item)),
          ),
        )
        .join('') +
      (!list.length ? empty() : ''),
    btn('افزودن|Add', () => edit(), 'primary', 'Plus'),
  )
}
function register(r, groups, handlers) {
  panels[r] = { groups, handlers }
}
function routes(r = role) {
  return [
    ...new Set(
      Object.values(panels[r].groups)
        .flat()
        .filter(
          (p) =>
            r !== 'manager' ||
            [
              'home',
              'profile',
              'alerts',
              'messages',
              'settings',
              'ai',
            ].includes(p) ||
            db.permissions.includes(p),
        ),
    ),
  ]
}
const go = (p, r = role, params = {}) => {
  role = r
  page = p
  state = params
  const hash = '#' + role + '/' + page
  if (location.hash !== hash) history.pushState(null, '', hash)
  render()
  window.scrollTo(0, 0)
}
