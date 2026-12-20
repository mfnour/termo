// Display metadata for existing demo campaigns. Stored campaign settings take precedence.
const adTopics = {
  tech: 'فناوری و ابزار|Technology',
  study: 'آموزش و یادگیری|Education',
  life: 'سبک زندگی|Lifestyle',
  work: 'شغل و مهارت|Careers',
}
const adFormats = {
  text: 'متن|Text',
  image: 'تصویر|Image',
  video: 'ویدئو|Video',
}
const placements = {
  normal: 'عادی|Standard',
  featured: 'ویژه|Featured',
  gold: 'طلایی|Gold',
}
const adExamples = [
  [
    3,
    'study',
    'باشگاه کتاب‌خانه هر ماه یک کتاب را با رأی محصلان به نشست بعدی می‌برد.',
  ],
  [
    8,
    'study',
    'با برنامه‌ریز روزنو، مطالعه را به بازه‌های ۲۵ دقیقه‌ای تقسیم کنید.',
  ],
  [1, 'study', 'زبان‌نو هر روز یک واژه را با تصویر و مثال معرفی می‌کند.'],
  [
    10,
    'tech',
    'هدفون آوا با حذف فعال نویز، صدای محیط را هنگام مطالعه کاهش می‌دهد. باتری آن برای ۲۴ ساعت پخش طراحی شده است.',
  ],
  [
    0,
    'tech',
    'کارگاه طراحی دسترس‌پذیر به خوانایی رنگ‌ها و استفاده با صفحه‌کلید می‌پردازد.',
  ],
  [19, 'work', 'با کارگاه مسیر، رزومه‌ات را به کمک یک مربی بازبینی کن.'],
  [
    15,
    'life',
    'طرح مسیر سبز برای رفت‌وآمد به دانشگاه با دوچرخه طراحی شده است.',
  ],
  [
    4,
    'study',
    'از بین دوره‌های زبان، تحلیل داده و طراحی، موضوع جلسه مشاوره‌ات را انتخاب کن.',
  ],
  [
    13,
    'life',
    'در بخش دعوت‌ها کد بساز و پس از دریافت رضایت، آن را اینجا ثبت کن.',
  ],
  [
    2,
    'study',
    'از بخش سفارش‌ها شناسهٔ یک خرید پرداخت‌شده را برای بررسی وارد کن.',
  ],
  [
    7,
    'work',
    'برای کارگاه رایگان دانشگاه، از میان مهارت‌های شغلی موضوع پیشنهاد بده.',
  ],
  [
    12,
    'life',
    'باشگاه پردیس برای ورزش، خرید کتاب و کلاس گروهی تخفیف ارائه می‌کند.',
  ],
]
function prepareAdNetwork() {
  db.adTopups ??= []
  db.prizes.forEach((p, i) => {
    p.id ??= 'catalog-' + i
  })
  for (const a of db.ads) {
    const sample = adExamples.find((_, i) => a.id === 'M' + i)
    a.topic ??= sample?.[1] || 'study'
    if (sample) a.image ??= sample[0]
    a.seconds ??= a.id === 'M3' ? 5 : 0
    a.content ??= sample?.[2] || a.question
    a.placement ??= 'normal'
    if (a.id === 'M3' && !a.answer && a.status === 'live' && !a.quiz) {
      Object.assign(a, {
        brand: 'آوا',
        placement: 'gold',
        quiz: true,
        question: 'کدام ویژگی هدفون آوا به تمرکز در محیط شلوغ کمک می‌کند؟',
        options: ['رنگ بدنه', 'حذف فعال نویز', 'شارژ بی‌سیم', 'اندازه جعبه'],
        correct: 1,
      })
    }
  }
}
prepareAdNetwork()
function adFormat(a) {
  if (a.file?.url?.startsWith('data:video/')) return 'video'
  if (
    a.file?.url?.startsWith('data:image/') ||
    (a.image != null && a.image !== '')
  )
    return 'image'
  return 'text'
}
function adMedia(a, play = false) {
  const format = adFormat(a)
  if (format === 'video' && play)
    return (
      '<video controls playsinline preload="metadata" src="' +
      esc(a.file.url) +
      '"></video>'
    )
  if (format === 'text')
    return (
      '<div class="copy-ad">' +
      icon('Megaphone') +
      '<b>' +
      txt(a.brand) +
      '</b></div>'
    )
  const src = a.file?.url?.startsWith('data:image/')
    ? a.file.url
    : 'assets/' + Number(a.image ?? 0) + '.jpg'
  return (
    '<img src="' + esc(src) + '" loading="lazy" alt="' + txt(a.title) + '">'
  )
}
function campaignHero(label, title, body, stat, value, action) {
  return (
    '<section class="campaign-hero"><div><small>' +
    txt(label) +
    '</small><h2>' +
    txt(title) +
    '</h2><p>' +
    txt(body) +
    '</p></div><div class="campaign-balance"><small>' +
    icon('Wallet') +
    txt(stat) +
    '</small><strong>' +
    esc(value) +
    '</strong>' +
    action +
    '</div></section>'
  )
}
function campaignNav(keys) {
  return (
    '<nav class="ad-nav">' +
    keys
      .map((k) =>
        link(k, titles[k], role, k === page ? 'active' : '', symbol(k)),
      )
      .join('') +
    '</nav>'
  )
}
function prizeFor(a) {
  return db.prizes.find((p) => p.id === a.prizeId && p.live && p.stock > 0)
}
function adPreview(a) {
  const prize = prizeFor(a)
  return (
    '<div class="ad-creative">' +
    adMedia(a, true) +
    '</div>' +
    line(a.brand, adTopics[a.topic], badge(pts(a.cost))) +
    '<p>' +
    txt(a.content) +
    '</p>' +
    (prize ? line(prize.title, prize.shop, pts(prize.cost), 'Gift') : '') +
    (a.file && !/^data:(image|video)\//.test(a.file.url)
      ? attachment(a.file)
      : '')
  )
}
function adCover(a) {
  return (
    '<div class="ad-cover">' +
    adMedia(a) +
    '<span>' +
    txt(adFormats[adFormat(a)]) +
    '</span>' +
    (a.placement !== 'normal'
      ? '<b>' + txt(placements[a.placement]) + '</b>'
      : '') +
    '</div>'
  )
}
function networkPublic() {
  const viewer = page === 'earn'
  const panelRole = viewer
    ? 'student'
    : page === 'solutions'
      ? 'advertiser'
      : 'partner'
  const title = viewer
    ? 'از تماشای آگهی تا دریافت جایزه|From viewing to rewards'
    : panelRole === 'advertiser'
      ? 'از ایده تا سنجش تعامل|From brief to engagement'
      : 'پاداش برای محصلان|Rewards for students'
  const copy = viewer
    ? 'آگهی را ببین، به پرسش پاسخ بده و پس از تأیید، امتیازت را خرج کن.|View an ad, respond and redeem approved points.'
    : panelRole === 'advertiser'
      ? 'هزینهٔ هر تعامل را تعیین کنید و بازخورد کمپین را ببینید.|Set the cost per verified response and track feedback.'
      : 'اعتبار خرید تعریف کنید و مصرف کدها را پیگیری کنید.|Create credit offers and track their use.'
  const hero = campaignHero(
    'EDUVERSE',
    title,
    copy,
    viewer
      ? 'موجودی|Balance'
      : panelRole === 'partner'
        ? 'پذیرندگان|Partners'
        : 'کمپین‌ها|Campaigns',
    viewer
      ? pts(balance())
      : n(
          panelRole === 'partner'
            ? new Set(db.prizes.map((p) => p.shop)).size
            : db.ads.length,
        ),
    link(
      viewer ? 'missions' : 'home',
      roles[panelRole],
      panelRole,
      'gold-button',
    ),
  )
  return (
    hero +
    (viewer
      ? estimateRewards()
      : panelRole === 'advertiser'
        ? campaignPlanner()
        : grid(
            db.prizes
              .filter((p) => p.live && p.stock)
              .map((p) =>
                card(
                  p.shop,
                  line(p.title, money(p.credit), pts(p.cost), 'Ticket'),
                  link('rewards', titles.rewards, 'student'),
                ),
              ),
          )) +
    row(link('earn'), link('solutions'), link('partnersInfo'))
  )
}
