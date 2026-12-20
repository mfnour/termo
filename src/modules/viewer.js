const adPriority = { gold: 2, featured: 1, normal: 0 }
const resumable = (a) =>
  a.status === 'started' && available({ ...a, status: 'live' })
const viewerPool = () => db.ads.filter((a) => available(a) || resumable(a))
function mission(a) {
  if (!allowed('ads'))
    return toast('رضایت والد لازم است|Parental consent required')
  if (!available(a) && !resumable(a)) {
    const prize = prizeFor(a)
    const completed = a.status === 'done'
    return show(
      a.title,
      adPreview(a) +
        line(statusText[a.status], a.answer) +
        (completed
          ? row(
              link('wallet'),
              prize && balance() >= prize.cost
                ? btn(
                    'دریافت پاداش پیشنهادی|Claim offer',
                    () => redeem(prize, a),
                    'primary',
                  )
                : link('rewards'),
            )
          : ''),
    )
  }
  const start = () =>
    change('شروع مأموریت', () => {
      a.status = 'started'
      a.reach = 1
      a.seenDate ??= today()
      return () => watchAd(a)
    })
  show(
    a.title,
    adPreview(a) +
      line(
        'شرط تکمیل|Requirement',
        a.quiz ? 'پاسخ درست به آزمون|Pass the quiz' : a.question,
      ) +
      line('پایان|Deadline', a.end || '—', badge(a.status)) +
      '<small>' +
      t(
        'امتیاز پس از بررسی مدیریت ثبت می‌شود.|Points are credited after review.',
      ) +
      '</small>' +
      row(
        btn(
          a.status === 'started'
            ? 'ادامه|Resume'
            : 'شروع مأموریت|Start mission',
          start,
          'primary',
          'Target',
        ),
      ),
  )
}
function watchAd(a) {
  const seconds = Number(a.seconds || 0)
  if (!seconds || a.viewed) return respondToAd(a)
  show(
    a.title,
    adPreview(a) +
      '<div class="watch-progress">' +
      progress(0) +
      '<small role="status"></small><button type="button" disabled>' +
      t('ادامه|Continue') +
      '</button></div>',
  )
  const wrap = modal.querySelector('.watch-progress')
  const video = modal.querySelector('video')
  if (video) video.loop = true
  const bar = wrap.querySelector('progress'),
    button = wrap.querySelector('button')
  let elapsed = 0,
    previous = performance.now()
  function tick(now) {
    if (!modal.open || !wrap.isConnected) return
    if (
      !document.hidden &&
      (!video || (!video.paused && !video.seeking && video.readyState >= 2))
    )
      elapsed += Math.min(now - previous, 200)
    previous = now
    const remaining = Math.ceil(seconds - elapsed / 1000)
    bar.value = (100 * elapsed) / (1000 * seconds)
    wrap.querySelector('small').textContent =
      remaining > 0
        ? (video ? t('پخش ویدئو · |Play video · ') : '') +
          n(remaining) +
          t(' ثانیه تا پرسش| seconds to question')
        : t('آماده پاسخ|Ready')
    if (remaining > 0) requestAnimationFrame(tick)
    else button.disabled = false
  }
  button.onclick = () =>
    change('مشاهدهٔ آگهی', () => {
      a.viewed = true
      return () => respondToAd(a)
    })
  requestAnimationFrame(tick)
}
function respondToAd(a) {
  const fields = a.quiz ? [] : [['answer', a.question, 'area']]
  const intro = adPreview(a)
  form(
    a.title,
    fields,
    (d) => {
      const controls = modal.querySelector('form')
      if (a.quiz) d.answer = a.options[Number(controls.elements.choice.value)]
      Object.assign(a, d, {
        liked: controls.elements.liked.checked,
        rating: Number(controls.elements.rating.value),
        feedback: controls.elements.feedback.value.trim().replaceAll('|', ' '),
        date: today(),
        status: 'submitted',
      })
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
      if (!resumable(a)) return 'شرایط نمایش تغییر کرده است|No longer eligible'
      if (
        a.quiz &&
        Number(modal.querySelector('form').elements.choice.value) !== a.correct
      )
        return 'پاسخ درست نیست. متن آگهی را دوباره بررسی کن.|Try again after reading the ad.'
      if (
        (a.type === 'خرید' || a.activity === 'تأیید سفارش') &&
        !db.orders.some(
          (o) =>
            o.id === d.answer &&
            ['paid', 'shipping', 'closed'].includes(o.status),
        )
      )
        return 'شناسه سفارش پرداخت‌شده لازم است|Paid order required'
      if (
        (a.type === 'دعوت' || a.activity === 'دعوت رضایتی') &&
        !db.invites.some((x) => x.code === d.answer && x.consent)
      )
        return 'کد دعوت دارای رضایت لازم است|Consented invitation required'
    },
  )
  const f = modal.querySelector('form')
  if (a.quiz)
    f.insertAdjacentHTML(
      'afterbegin',
      '<fieldset class="quiz"><legend>' +
        txt(a.question) +
        '</legend>' +
        a.options
          .map(
            (o, i) =>
              '<label><input required type="radio" name="choice" value="' +
              i +
              '">' +
              txt(o) +
              '</label>',
          )
          .join('') +
        '</fieldset>',
    )
  f.querySelector('.error').insertAdjacentHTML(
    'beforebegin',
    '<div class="feedback"><label><input name="liked" type="checkbox">' +
      icon('Heart') +
      t('این آگهی را پسندیدم|I like this ad') +
      '</label>' +
      field([
        'rating',
        'ارزیابی آگهی|Rate this ad',
        [['0', 'اختیاری|Optional'], '1', '2', '3', '4', '5'],
      ]) +
      '</div>' +
      field([
        'feedback',
        'نظر اختیاری برای برند، بدون اطلاعات شخصی|Optional brand feedback, no personal details',
        'area',
        '',
        true,
      ]),
  )
}
function missionCard(a) {
  const locked = ['submitted', 'done', 'rejected'].includes(a.status)
  return (
    '<article class="campaign-card">' +
    adCover(a) +
    '<div class="heading"><small>' +
    txt(a.brand) +
    ' · ' +
    txt(adTopics[a.topic]) +
    '</small>' +
    badge(a.status) +
    '</div><h3>' +
    txt(a.title) +
    '</h3><small>' +
    txt(a.quiz ? 'آزمون|Quiz' : a.type) +
    ' · ' +
    (a.seconds ? n(a.seconds) + t(' ثانیه · | sec · ') : '') +
    txt(a.end || '') +
    '</small>' +
    '<div class="card-actions">' +
    btn(
      locked
        ? 'نتیجه|Result'
        : a.status === 'started'
          ? 'ادامه|Continue'
          : 'مشاهده|View',
      () => mission(a),
      'primary',
      'Target',
    ) +
    '<b>' +
    pts(a.cost) +
    '</b>' +
    button(
      icon('Heart'),
      () =>
        change('نشان آگهی', () => {
          a.saved = !a.saved
        }),
      'square ' + (a.saved ? 'liked' : ''),
      a.saved ? 'حذف نشان|Unsave' : 'ذخیره|Save',
    ) +
    '</div></article>'
  )
}
function dailyChallenge() {
  const day = today(),
    id = 'daily-' + day
  const approved = db.ads.filter(
    (a) => a.status === 'done' && a.approvedDate === day,
  )
  const goals = [
    [
      'مشاهدهٔ آگهی|View an ad',
      db.ads.some((a) => a.seenDate === day),
      'Target',
    ],
    [
      'ارسال پاسخ|Respond',
      db.ads.some((a) => a.answer && a.date === day),
      'Send',
    ],
    ['تأیید تعامل|Get verified', approved.length > 0, 'BadgeCheck'],
  ]
  const unlocked = goals.every((x) => x[1]),
    claimed = db.ledger.some((x) => x.id === id)
  const reward = claimed
    ? badge('دریافت شد|Claimed')
    : unlocked
      ? btn(
          'دریافت جایزه|Collect',
          () =>
            change(
              'چالش روزانه',
              () => {
                if (day !== today()) throw Error('روز تغییر کرد')
                post('چالش روزانه', 35, id)
              },
              true,
            ),
          'gold-button',
          'Gift',
        )
      : icon('Lock')
  return (
    '<section class="quests">' +
    goals
      .map(
        ([title, done, i]) =>
          '<div class="' +
          (done ? 'complete' : '') +
          '">' +
          icon(done ? 'Check' : i) +
          '<div>' +
          txt(title) +
          progress(done ? 100 : 0) +
          '</div></div>',
      )
      .join('') +
    '<div class="treasure">' +
    txt('جایزه روزانه|Daily bonus') +
    ' +' +
    n(35) +
    reward +
    '</div></section>'
  )
}
function estimateRewards() {
  if (!allowed('ads'))
    return empty('رضایت والد لازم است|Parental consent required')
  const tasks = viewerPool().sort((a, b) => b.cost - a.cost)
  if (!tasks.length) return empty('فعلاً آگهی جدیدی موجود نیست|No new ads')
  const current = Math.min(3, tasks.length)
  return panel(
    'برآورد امتیاز از آگهی‌های موجود|Reward estimator',
    '<label>' +
      t('تعداد تعامل تأییدشده با بالاترین پاداش|Highest-reward approvals') +
      '<input id="estimate" type="range" min="1" max="' +
      tasks.length +
      '" value="' +
      current +
      '"></label><output id="projection">' +
      project(current) +
      '</output>',
    link('missions', titles.missions, 'student'),
  )
}
function project(count) {
  const estimate = total(
    viewerPool()
      .sort((a, b) => b.cost - a.cost)
      .slice(0, count),
    (a) => a.cost,
  )
  const prize = db.prizes
    .filter((p) => p.live && p.stock && p.cost <= balance() + estimate)
    .sort((a, b) => b.cost - a.cost)[0]
  return line(
    n(count) + ' ' + t('تعامل|responses'),
    pts(estimate),
    prize ? txt(prize.title) : '',
    'Gift',
  )
}
document.addEventListener('input', (e) => {
  if (e.target.id === 'estimate')
    document.querySelector('#projection').innerHTML = project(+e.target.value)
})
function viewerFeed() {
  const f = state.filters || {}
  let list = db.ads.filter(
    (a) =>
      (available(a) ||
        resumable(a) ||
        (a.answer && ['done', 'rejected', 'submitted'].includes(a.status))) &&
      (!state.tab ||
        state.tab === 'all' ||
        state.tab === a.status ||
        (state.tab === 'saved' && a.saved)) &&
      (!f.q ||
        [a.title, a.brand].some((x) =>
          t(x).toLowerCase().includes(f.q.trim().toLowerCase()),
        )) &&
      (!f.topic || a.topic === f.topic) &&
      (!f.format || adFormat(a) === f.format) &&
      (!f.min || a.cost >= +f.min) &&
      (!f.seconds || a.seconds <= +f.seconds),
  )
  if (f.order === 'high') list.sort((a, b) => b.cost - a.cost)
  else if (f.order === 'low') list.sort((a, b) => a.cost - b.cost)
  else if (f.order !== 'new')
    list.sort((a, b) => adPriority[b.placement] - adPriority[a.placement])
  const fields = [
    ['q', 'آگهی یا برند|Ad or brand', 'search'],
    ['topic', 'موضوع|Topic', [['', 'همه|All'], ...Object.entries(adTopics)]],
    ['format', 'قالب|Format', [['', 'همه|All'], ...Object.entries(adFormats)]],
    ['min', 'حداقل امتیاز|Min points', 'number'],
    ['seconds', 'حداکثر ثانیه|Max seconds', 'number'],
    [
      'order',
      'ترتیب|Sort',
      [
        ['priority', 'ویژه|Featured'],
        ['new', 'جدید|Newest'],
        ['high', 'بیشترین امتیاز|Highest'],
        ['low', 'کمترین امتیاز|Lowest'],
      ],
    ],
  ]
  const filters =
    '<form id="ad-filter" class="ad-filter">' +
    fields.map(([k, l, y]) => field([k, l, y, f[k], true])).join('') +
    row(
      '<button class="primary">' + t('فیلتر|Filter') + '</button>',
      btn('پاک کردن|Reset', () => go('missions')),
    ) +
    '</form>'
  return panel(
    'بانک آگهی‌ها|Ad feed',
    tabs([
      ['all', 'همه|All'],
      ['live', 'فعال|Active'],
      ['started', 'در حال انجام|Started'],
      ['submitted', 'در بررسی|Pending'],
      ['done', 'تکمیل‌شده|Done'],
      ['saved', 'ذخیره شده|Saved'],
    ]) +
      filters +
      grid(list.map(missionCard)),
    badge(n(list.length) + ' ' + t('آگهی|ads')),
  )
}
document.addEventListener('submit', (e) => {
  if (e.target.id !== 'ad-filter') return
  e.preventDefault()
  state.filters = Object.fromEntries(new FormData(e.target))
  render()
})
views.missions = () => {
  if (!allowed('ads'))
    return empty(
      'رضایت والد برای نمایش مأموریت‌ها لازم است.|Parent consent required.',
    )
  const pick = viewerPool().find((a) => a.placement === 'gold')
  const hero = campaignHero(
    'تماشا و پاداش|Watch & earn',
    pick?.title || 'چالش‌های امروز|Daily challenges',
    pick?.content ||
      'بعد از تأیید تعامل، امتیاز به کیف شما اضافه می‌شود.|Points are awarded after approval.',
    'کیف امتیاز|Wallet',
    pts(balance()),
    pick
      ? btn(
          t('تماشا · |View · ') + pts(pick.cost),
          () => mission(pick),
          'gold-button',
          'Target',
        )
      : link('rewards', titles.rewards, 'student', 'gold-button'),
  )
  return hero + dailyChallenge() + viewerFeed() + estimateRewards()
}
