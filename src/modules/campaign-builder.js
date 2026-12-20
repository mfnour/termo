const studioSteps = [
  [
    'هدف|Objective',
    [
      ['title', 'عنوان کمپین|Campaign title'],
      ['goal', 'هدف|Goal', ['آگاهی', 'یادگیری', 'تعامل', 'خرید']],
    ],
  ],
  [
    'نوع تبلیغ|Ad type',
    [
      ['type', 'نوع|Format', types],
      ['topic', 'موضوع|Topic', Object.entries(adTopics)],
      ['placement', 'جایگاه نمایش|Placement', Object.entries(placements)],
    ],
  ],
  [
    'مخاطبان|Audience',
    [
      ['audience', 'گروه تحصیلی مجاز|Eligible cohort', stages],
      [
        'city',
        'شهر مخاطب · خالی برای همه|City · blank for all',
        'text',
        '',
        true,
      ],
    ],
  ],
  [
    'تعریف مأموریت|Mission',
    [
      [
        'activity',
        'نوع فعالیت|Activity',
        [
          'مطالعه و پاسخ',
          'آزمون چهارگزینه‌ای',
          'نظرسنجی',
          'بازخورد',
          'بررسی ویژگی',
          'تأیید سفارش',
          'دعوت رضایتی',
        ],
      ],
      ['question', 'شرط تکمیل و سؤال|Task and question', 'area'],
    ],
  ],
  [
    'محتوا|Creative',
    [
      ['brand', 'نام برند|Brand'],
      ['content', 'متن معرفی|Content', 'area'],
      [
        'image',
        'تصویر زمینه|Cover',
        [
          ['', 'متنی|Text'],
          ['3', 'کتاب|Books'],
          ['10', 'هدفون|Audio'],
          ['4', 'فناوری|Tech'],
          ['7', 'آموزش|Learning'],
          ['15', 'ورزش|Sport'],
        ],
        '',
        true,
      ],
      [
        'file',
        'تصویر یا ویدئو · اختیاری، تا ۱۸۰ کیلوبایت|Image or video · optional, up to 180 KB',
        'file',
        '',
        true,
      ],
      [
        'seconds',
        'حداقل زمان مشاهده به ثانیه|Viewing time in seconds',
        'number',
        0,
      ],
    ],
  ],
  [
    'بودجه|Budget',
    [['budget', 'بودجه به تومان|Budget (IRT)', 'number', 1000000]],
  ],
  [
    'تعرفه و پاداش|Pricing',
    [
      [
        'value',
        'هزینه تعامل معتبر (تومان)|Verified engagement cost',
        'number',
        10000,
      ],
      ['cost', 'امتیاز غیرنقدی|Points', 'number', 150],
    ],
  ],
  [
    'زمان‌بندی|Schedule',
    [
      ['start', 'شروع|Start', 'date', today()],
      ['end', 'پایان|End', 'date', today(30)],
    ],
  ],
  ['پیش‌نمایش|Preview', []],
  ['بررسی نهایی|Final review', []],
]
const quizType = 'آزمون چهارگزینه‌ای'
function studioFunds() {
  const funded = db.ads.filter((a) => a.funded)
  const deposit = 5000000 + total(db.adTopups, (x) => x.amount)
  const reserved = total(
    funded.filter(
      (a) =>
        a.status === 'submitted' ||
        (['pending', 'live', 'started'].includes(a.status) && a.end >= today()),
    ),
    (a) => a.budget,
  )
  const consumed = total(funded, spent)
  return { deposit, reserved, consumed, free: deposit - reserved - consumed }
}
function chargeBrand() {
  form(
    'شارژ آزمایشی|Demo top-up',
    [['amount', 'مبلغ به تومان|Amount in IRT', 'number', 1000000]],
    (d) => {
      db.adTopups.unshift({ ...d, date: today() })
    },
    'افزایش موجودی|Add funds',
    '',
    null,
    (d) => (!d.amount ? 'مبلغ لازم است|Amount required' : ''),
  )
}
function estimateCampaign(budget, value, cost) {
  const cap = value > 0 ? Math.floor(budget / value) : 0
  return (
    line('ظرفیت نظری تعامل معتبر|Projected capacity', n(cap), icon('Target')) +
    line('مجموع پاداش احتمالی|Projected rewards', pts(cap * cost)) +
    line('هزینه در ظرفیت کامل|Maximum spend', money(cap * value)) +
    '<small>' +
    t(
      'برآورد ظرفیت بودجه است. نمونهٔ محلی یک محصل دارد.|Budget estimate. This demo has one student.',
    ) +
    '</small>'
  )
}
function campaignPlanner() {
  const d = db.draft
  const fields = [
    ['budget', 'سقف بودجه (تومان)|Budget (IRT)', d.budget || 1000000],
    ['value', 'هزینه تعامل (تومان)|Cost per response', d.value || 10000],
    ['cost', 'امتیاز هر نفر|Points per person', d.cost || 150],
  ]
  return panel(
    'برآورد بازده کمپین|Campaign forecast',
    '<form id="ad-plan">' +
      fields.map(([k, l, v]) => field([k, l, 'number', v])).join('') +
      '<output>' +
      estimateCampaign(...fields.map((f) => f[2])) +
      '</output><button class="primary">' +
      t('استفاده در پیش‌نویس|Apply to draft') +
      '</button></form>',
  )
}
function planInputs(f) {
  return ['budget', 'value', 'cost'].map((k) => Number(f.elements[k].value))
}
document.addEventListener('input', (e) => {
  const f = e.target.form
  if (f?.id === 'ad-plan')
    f.querySelector('output').innerHTML = estimateCampaign(...planInputs(f))
})
document.addEventListener('submit', (e) => {
  if (e.target.id !== 'ad-plan') return
  e.preventDefault()
  const [budget, value, cost] = planInputs(e.target)
  if (!value || !cost || budget < value)
    return toast('بودجه و نرخ را بررسی کنید.|Check amounts.')
  if (role === 'public') go('create', 'advertiser')
  startCampaign({ budget, value, cost })
})
function campaignCreation() {
  return (
    campaignNav(['home', 'ads', 'create', 'budget', 'performance']) +
    '<div class="columns">' +
    panel(
      'طراحی کمپین|Build a campaign',
      line(
        db.draft.title || 'کمپین جدید|New campaign',
        t('مرحله |Step ') + n((db.draft.step || 0) + 1) + ' / ' + n(10),
        icon('Megaphone'),
      ) +
        progress((db.draft.step || 0) * 10) +
        row(
          btn(
            db.draft.step ? 'ادامه پیش‌نویس|Continue draft' : 'شروع ساخت|Start',
            () => builder(),
            'primary',
            'Plus',
          ),
          db.draft.step
            ? btn('شروع دوباره|Reset', () =>
                confirmAction(
                  'حذف پیش‌نویس|Clear draft',
                  'اطلاعات پیش‌نویس پاک می‌شود.|Discard current draft?',
                  () => {
                    db.draft = {}
                  },
                ),
              )
            : '',
        ) +
        line(
          'اعتبار آزاد|Available funding',
          money(studioFunds().free),
          btn('شارژ آزمایشی|Top up', chargeBrand),
        ) +
        '<h3>' +
        t('قالب‌های آمادهٔ آزمون|Quiz templates') +
        '</h3>' +
        quizTemplates
          .map((x) =>
            line(
              x.title,
              x.brand,
              btn('انتخاب|Use', () => startCampaign(x)),
            ),
          )
          .join(''),
    ) +
    campaignPlanner() +
    '</div>'
  )
}
const quizTemplates = [
  {
    title: 'تمرکز در کتابخانه',
    brand: 'آوا',
    topic: 'tech',
    type: 'کشف محصول',
    image: '10',
    content: 'هدفون آوا با حذف نویز، صدای محیط را کاهش می‌دهد.',
    question: 'کدام قابلیت به تمرکز کمک می‌کند؟',
    options: ['رنگ', 'حذف نویز', 'وزن', 'قیمت'],
    correct: 1,
  },
  {
    title: 'کلاس زبان روزانه',
    brand: 'زبان‌نو',
    topic: 'study',
    type: 'معرفی محصول',
    image: '7',
    content: 'کلاس مکالمه هر روز ۱۵ دقیقه تمرین گروهی دارد.',
    question: 'زمان تمرین روزانه چقدر است؟',
    options: ['۵ دقیقه', '۱۰ دقیقه', '۱۵ دقیقه', '۳۰ دقیقه'],
    correct: 2,
  },
].map((x) => ({ ...x, activity: quizType, seconds: 5 }))
function builder(i = db.draft.step || 0) {
  const draft = db.draft
  const [title, base] = studioSteps[i]
  const fields = base.slice()
  if (i === 4 && draft.activity === quizType) {
    for (let j = 0; j < 4; j++)
      fields.push([
        'option' + j,
        t('گزینه |Option ') + n(j + 1),
        'text',
        draft.options?.[j],
      ])
    fields.push([
      'correct',
      'پاسخ درست|Correct answer',
      [0, 1, 2, 3].map((j) => [j, n(j + 1)]),
    ])
  }
  if (i === 6)
    fields.push([
      'prizeId',
      'پاداش پیشنهادی پذیرنده پس از تأیید|Partner offer after approval',
      [
        ['', 'بدون پیشنهاد|None'],
        ...db.prizes
          .filter((p) => p.live && p.stock)
          .map((p) => [p.id, p.shop + ' · ' + p.title + ' · ' + pts(p.cost)]),
      ],
      draft.prizeId,
      true,
    ])
  const preview =
    i === 8
      ? adPreview(draft) +
        line(draft.activity, draft.question) +
        (draft.activity === quizType
          ? draft.options
              .map((o, k) =>
                line(o, '', draft.correct === k ? icon('Check') : ''),
              )
              .join('')
          : '')
      : i === 9
        ? line(draft.title, draft.brand) +
          line(
            draft.audience,
            draft.city || 'همه',
            badge(placements[draft.placement]),
          ) +
          line(draft.start, draft.end) +
          line(
            'اعتبار رزروشده هنگام ارسال|Funds to reserve',
            money(draft.budget),
          ) +
          estimateCampaign(draft.budget, draft.value, draft.cost)
        : ''
  form(
    title,
    fields.map(([k, l, y, v, opt]) => [
      k,
      l,
      y,
      y === 'file' ? '' : (draft[k] ?? v),
      opt,
    ]),
    (d) => {
      if (i === 4 && draft.activity === quizType) {
        d.correct = Number(d.correct)
        d.options = [0, 1, 2, 3].map((j) => {
          const key = 'option' + j
          const option = d[key]
          delete d[key]
          return option
        })
      }
      Object.assign(draft, d)
      if (i === 9) {
        db.ads.unshift({
          ...draft,
          quiz: draft.activity === quizType,
          id: uid(),
          funded: true,
          status: 'pending',
          reach: 0,
        })
        db.draft = {}
        notify('admin', draft.title, 'کمپین')
        return () => go('ads')
      }
      draft.step = i + 1
      return () => builder(i + 1)
    },
    i === 9 ? 'ارسال برای تأیید|Submit for review' : 'بعدی|Next',
    line('ساخت کمپین|Campaign builder', n(i + 1) + ' / ' + n(10)) +
      progress((i + 1) * 10) +
      preview +
      (i === 5
        ? line('موجودی آزاد|Available funds', money(studioFunds().free))
        : '') +
      (i === 4 && draft.file
        ? line(
            'پیوست موجود|Attachment',
            draft.file.name,
            btn('حذف فایل|Remove', () => {
              delete draft.file
              builder(i)
            }),
          )
        : ''),
    i ? () => builder(i - 1) : null,
    (d) => {
      if (
        i === 3 &&
        d.activity === quizType &&
        ['دعوت', 'خرید'].includes(draft.type)
      )
        return 'برای این نوع کمپین، شناسهٔ دعوت یا سفارش لازم است.|Select an invite or order task.'
      if (i === 4) {
        if (d.seconds > 120) return 'حداکثر ۱۲۰ ثانیه|Maximum 120 seconds'
        if (
          draft.activity === quizType &&
          new Set([d.option0, d.option1, d.option2, d.option3]).size !== 4
        )
          return 'گزینه‌ها باید متفاوت باشند.|Use four distinct options.'
        const file = d.file || draft.file
        if (file && !/^data:(image|video)\//.test(file.url))
          return 'تصویر یا ویدئو انتخاب کنید.|Choose an image or video.'
      }
      if (
        (i === 5 && (!d.budget || d.budget > studioFunds().free)) ||
        (i === 9 && draft.budget > studioFunds().free)
      )
        return 'بودجه را با اعتبار آزاد مطابقت دهید.|Check available funds.'
      if (i === 6 && (!d.value || !d.cost || d.value > draft.budget))
        return 'بودجه و پاداش را بررسی کنید|Check budget and reward'
      if (i === 7 && (d.end < d.start || d.end < today()))
        return 'زمان‌بندی معتبر نیست|Invalid dates'
    },
  )
  if (i === 6) {
    const f = modal.querySelector('form'),
      out = document.createElement('output')
    f.querySelector('.error').before(out)
    f.oninput = () => {
      out.innerHTML = estimateCampaign(
        draft.budget,
        +f.elements.value.value,
        +f.elements.cost.value,
      )
    }
    f.oninput()
  }
}
