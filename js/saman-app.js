(function () {
  'use strict';

  const STORAGE_KEY = 'saman_life_os_v2';
  const LEGACY_KEY = 'saman_life_os_v1';
  const SYNC_CONFIG_KEY = 'saman_sync_config_v2';
  const REMINDER_LOG_KEY = 'saman_fired_reminders_v1';

  const JALALI_MONTHS = ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'];
  const WEEKDAYS_FA = ['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه'];
  const WEEKDAYS_SHORT = ['ش', '۱ش', '۲ش', '۳ش', '۴ش', '۵ش', 'ج'];
  const SHOPPING_CATS = ['سوپرمارکت', 'میوه و تره‌بار', 'خانه و آشپزخانه', 'بهداشتی و داروخانه', 'سایر'];
  const BILL_CATS = ['قبض و اینترنت', 'قسط و اجاره', 'اشتراک دیجیتال', 'بیمه و سایر'];
  const MIND_TAGS = ['تخلیه ذهن', 'مطالعه و کتاب', 'تأمل و یادداشت', 'سوالات و پژوهش', 'برنامه ذهنی'];
  const RESOURCE_CATS = ['کتاب', 'مقاله و پژوهش', 'فیلم و سریال', 'پادکست و دوره', 'خرید شخصی', 'ابزار و سایت', 'مکان و کافه', 'سایر'];
  const RESOURCE_STATUSES = [
    { id: 'queue', label: 'در صف', cls: 'bg-subtle text-ink' },
    { id: 'active', label: 'در حال انجام', cls: 'bg-brand-50 text-brand-700' },
    { id: 'done', label: 'تمام‌شده', cls: 'bg-emerald-50 text-emerald-700' }
  ];
  const IDEA_STAGES = [
    { id: 'spark', label: 'جرقه اولیه', cls: 'bg-amber-50 text-amber-800 border-amber-200' },
    { id: 'exploring', label: 'در حال بررسی', cls: 'bg-slateIndigo-50 text-slateIndigo-700 border-slateIndigo-100' },
    { id: 'ready', label: 'آماده اجرا', cls: 'bg-brand-50 text-brand-700 border-brand-100' }
  ];
  const PROJECT_STATUSES = [
    { id: 'planning', label: 'برنامه‌ریزی', cls: 'bg-subtle text-muted' },
    { id: 'active', label: 'در حال اجرا', cls: 'bg-brand-50 text-brand-700' },
    { id: 'done', label: 'تکمیل‌شده', cls: 'bg-emerald-50 text-emerald-700' }
  ];

  // --- Jalali Calendar Utilities ---
  function gregorianToJalali(gy, gm, gd) {
    const g_d_m = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
    let gy2 = gm > 2 ? gy + 1 : gy;
    let days = 355666 + 365 * gy + Math.floor((gy2 + 3) / 4) - Math.floor((gy2 + 99) / 100) + Math.floor((gy2 + 399) / 400) + gd + g_d_m[gm - 1];
    let jy = -1595 + 33 * Math.floor(days / 12053);
    days %= 12053;
    jy += 4 * Math.floor(days / 1461);
    days %= 1461;
    if (days > 365) {
      jy += Math.floor((days - 1) / 365);
      days = (days - 1) % 365;
    }
    const jm = days < 186 ? 1 + Math.floor(days / 31) : 7 + Math.floor((days - 186) / 30);
    const jd = 1 + (days < 186 ? days % 31 : (days - 186) % 30);
    return { jy, jm, jd };
  }

  function jalaliToGregorian(jy, jm, jd) {
    let jy2 = jy + 1595;
    let days = -355668 + 365 * jy2 + Math.floor(jy2 / 33) * 8 + Math.floor(((jy2 % 33) + 3) / 4) + jd + (jm < 7 ? (jm - 1) * 31 : (jm - 7) * 30 + 186);
    let gy = 400 * Math.floor(days / 146097);
    days %= 146097;
    if (days > 36524) {
      gy += 100 * Math.floor(--days / 36524);
      days %= 36524;
      if (days >= 365) days++;
    }
    gy += 4 * Math.floor(days / 1461);
    days %= 1461;
    if (days > 365) {
      gy += Math.floor((days - 1) / 365);
      days = (days - 1) % 365;
    }
    let gd = days + 1;
    const isLeap = (gy % 4 === 0 && gy % 100 !== 0) || gy % 400 === 0;
    const sal_a = [0, 31, isLeap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    let gm = 1;
    while (gm <= 12 && gd > sal_a[gm]) {
      gd -= sal_a[gm];
      gm++;
    }
    return { gy, gm, gd };
  }

  function getJalaliMonthLength(jy, jm) {
    if (jm <= 6) return 31;
    if (jm <= 11) return 30;
    const g = jalaliToGregorian(jy, 12, 30);
    const back = gregorianToJalali(g.gy, g.gm, g.gd);
    return back.jm === 12 && back.jd === 30 ? 30 : 29;
  }

  function jalaliToDateKey(jy, jm, jd) {
    const g = jalaliToGregorian(jy, jm, jd);
    return `${g.gy}-${String(g.gm).padStart(2, '0')}-${String(g.gd).padStart(2, '0')}`;
  }

  function dateKeyToJalali(dateKey) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey || '')) return getTodayMeta().j;
    const [gy, gm, gd] = dateKey.split('-').map(Number);
    return gregorianToJalali(gy, gm, gd);
  }

  function formatJalaliKey(dateKey) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey || '')) return '';
    const j = dateKeyToJalali(dateKey);
    return `${fmt(j.jd)} ${JALALI_MONTHS[j.jm - 1]} ${fmt(j.jy)}`;
  }

  function getWeekdayFromDateKey(dateKey) {
    const [gy, gm, gd] = dateKey.split('-').map(Number);
    const d = new Date(gy, gm - 1, gd);
    return (d.getDay() + 1) % 7; // 0 Sat .. 6 Fri
  }

  function getTodayMeta() {
    const now = new Date();
    const j = gregorianToJalali(now.getFullYear(), now.getMonth() + 1, now.getDate());
    const faWeekdayIndex = (now.getDay() + 1) % 7;
    const dateKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const jalaliStr = `${fmt(j.jd)} ${JALALI_MONTHS[j.jm - 1]} ${fmt(j.jy)}`;
    const fullStr = `${WEEKDAYS_FA[faWeekdayIndex]}، ${jalaliStr}`;
    return { dateKey, j, faWeekdayIndex, jalaliStr, fullStr };
  }

  function getOffsetDateKey(daysOffset) {
    const d = new Date();
    d.setDate(d.getDate() + daysOffset);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function getCurrentWeekKey() {
    const meta = getTodayMeta();
    return getOffsetDateKey(-meta.faWeekdayIndex); // Saturday of current week
  }

  function fmt(n) {
    return new Intl.NumberFormat('fa-IR', { useGrouping: false }).format(Number(n) || 0);
  }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function uid(prefix) {
    return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  }

  // --- Starter Seed Data ---
  function buildDefaultData() {
    const today = getTodayMeta();
    const tomorrowKey = getOffsetDateKey(1);
    return {
      theme: 'teal',
      remindersEnabled: true,
      updatedAt: 0,
      familyUpdatedAt: 0,
      classes: [
        { id: 'cls-1', title: 'سمینار فلسفه علوم اجتماعی', weekday: today.faWeekdayIndex, startTime: '10:00', endTime: '12:00', location: 'دانشکده — کلاس ۲۰۴', note: 'آماده‌سازی خلاصه فصل ۳', reminder: true },
        { id: 'cls-2', title: 'کارگاه زبان و ترجمه تخصصی', weekday: (today.faWeekdayIndex + 2) % 7, startTime: '16:30', endTime: '18:00', location: 'آنلاین', note: 'تمرین متن هفته', reminder: true }
      ],
      personalTasks: [
        { id: 'pt-1', title: 'مرور یادداشت‌های کلاس و جمع‌بندی نکات کلیدی', priority: 'high', dueDateKey: today.dateKey, time: '14:30', reminder: true, done: false, createdAt: Date.now() - 3600000 },
        { id: 'pt-2', title: 'تنظیم برنامه مطالعه هفته آینده', priority: 'medium', dueDateKey: today.dateKey, time: '', reminder: false, done: false, createdAt: Date.now() - 7200000 },
        { id: 'pt-3', title: 'مرتب‌سازی پوشه مقالات و PDFها', priority: 'low', dueDateKey: '', time: '', reminder: false, done: true, createdAt: Date.now() - 86400000 }
      ],
      mindNotes: [
        { id: 'mn-1', title: 'نقشه ذهنی مطالعه فصل پاییز', tag: 'برنامه ذهنی', content: 'تمرکز اصلی روی سه کتاب محوری و یادداشت‌برداری پیوسته به جای پراکنده خواندن.', pinned: true, createdAt: Date.now() - 5000000 },
        { id: 'mn-2', title: 'نکته درباره نظم روزانه', tag: 'تأمل و یادداشت', content: 'هر شب ۵ دقیقه قبل از خواب فقط ۳ کار اصلی فردا را مشخص کنم تا ذهن آرام بماند.', pinned: false, createdAt: Date.now() - 9000000 }
      ],
      goals: [
        {
          id: 'gl-1',
          title: 'تکمیل مقاله پژوهشی ترم',
          horizon: 'میان‌مدت',
          targetDate: 'اسفند ۱۴۰۵',
          milestones: [
            { id: 'ms-1', text: 'انتخاب موضوع و گردآوری منابع اولیه', done: true },
            { id: 'ms-2', text: 'نگارش پیش‌نویس بخش مبانی نظری', done: false },
            { id: 'ms-3', text: 'بازخوانی نهایی و ویرایش ساختاری', done: false }
          ]
        },
        {
          id: 'gl-2',
          title: 'مطالعه ۱۲ کتاب غیردرسی در سال',
          horizon: 'بلندمدت',
          targetDate: 'پایان سال',
          milestones: [
            { id: 'ms-4', text: 'فهرست کردن ۶ کتاب اول', done: true },
            { id: 'ms-5', text: 'تثبیت روتین ۲۰ دقیقه مطالعه روزانه', done: true },
            { id: 'ms-6', text: 'نوشتن خلاصه یک‌صفحه‌ای برای هر کتاب', done: false }
          ]
        }
      ],
      shopping: [
        { id: 'sh-1', title: 'شیر و ماست کم‌چرب', qty: '۲ عدد', category: 'سوپرمارکت', done: false, updatedAt: Date.now() },
        { id: 'sh-2', title: 'سیب، پرتقال و سبزی خوردن', qty: '۲ کیلو', category: 'میوه و تره‌بار', done: false, updatedAt: Date.now() },
        { id: 'sh-3', title: 'مایع ظرفشویی', qty: '۱ عدد', category: 'خانه و آشپزخانه', done: false, updatedAt: Date.now() },
        { id: 'sh-4', title: 'نان سنگک تازه', qty: '۲ عدد', category: 'سوپرمارکت', done: true, updatedAt: Date.now() }
      ],
      outings: [
        {
          id: 'out-1',
          title: 'پیاده‌روی عصرانه و شام دونفره',
          dateKey: tomorrowKey,
          dateJalali: formatJalaliKey(tomorrowKey),
          time: '17:30',
          location: 'پارک و کافه نزدیک خانه',
          companions: 'با همسرم',
          done: false,
          updatedAt: Date.now(),
          checklist: [
            { id: 'oc-1', text: 'رزرو میز یا بررسی ساعت باز بودن', done: true },
            { id: 'oc-2', text: 'برداشتن لباس گرم اضافه', done: false }
          ]
        }
      ],
      familyTasks: [
        { id: 'ft-1', title: 'بررسی قبوض و پرداخت‌های ماهانه خانه', assignee: 'خودم', done: false, updatedAt: Date.now() },
        { id: 'ft-2', title: 'هماهنگی دیدار آخر هفته با خانواده', assignee: 'مشترک', done: false, updatedAt: Date.now() }
      ],
      projects: [
        {
          id: 'pr-1',
          title: 'راه‌اندازی آرشیو دیجیتال یادداشت‌ها',
          status: 'active',
          deadline: 'دی ۱۴۰۵',
          note: 'یکپارچه‌سازی یادداشت‌های کلاسی، کتاب‌ها و ایده‌ها در یک ساختار منظم.',
          tasks: [
            { id: 'prt-1', text: 'طراحی ساختار پوشه‌ها و برچسب‌ها', done: true },
            { id: 'prt-2', text: 'انتقال یادداشت‌های ماه گذشته', done: false },
            { id: 'prt-3', text: 'تنظیم پشتیبان‌گیری هفتگی', done: false }
          ]
        },
        {
          id: 'pr-2',
          title: 'برنامه‌ریزی سفر خانوادگی نوروز',
          status: 'planning',
          deadline: 'بهمن ۱۴۰۵',
          note: 'انتخاب مقصد، برآورد هزینه و لیست وسایل ضروری.',
          tasks: [
            { id: 'prt-4', text: 'پیشنهاد ۳ مقصد مناسب', done: false },
            { id: 'prt-5', text: 'بررسی اقامتگاه و مسیر', done: false }
          ]
        }
      ],
      ideas: [
        { id: 'id-1', title: 'کانال یا خبرنامه خلاصه کتاب‌های منتخب', domain: 'محتوا و پژوهش', stage: 'exploring', content: 'هفته‌ای یک یادداشت کوتاه و خواندنی از کتاب‌هایی که می‌خوانم به همراه ۳ پرسش کلیدی.' },
        { id: 'id-2', title: 'فهرست فیلم‌ها و مستندهای آخر هفته دونفره', domain: 'خانواده', stage: 'ready', content: 'یک لیست دسته‌بندی‌شده تا موقع انتخاب فیلم وقت تلف نشود.' }
      ],
      resources: [
        { id: 'res-1', title: 'منطق اکتشاف علمی — کارل پوپر', category: 'کتاب', status: 'queue', recommender: 'معرفی استاد سمینار', link: '', note: 'برای فصل مبانی نظری تهیه و مطالعه شود' },
        { id: 'res-2', title: 'مقاله روش‌شناسی تبیین در علوم اجتماعی', category: 'مقاله و پژوهش', status: 'active', recommender: 'منبع کلاسی', link: '', note: 'تا جلسه هفته آینده خلاصه شود' },
        { id: 'res-3', title: 'مستند تاریخ علم و اندیشه مدرن', category: 'فیلم و سریال', status: 'queue', recommender: 'پیشنهاد آخر هفته', link: '', note: 'مناسب تماشای دونفره' }
      ],
      routines: [
        { id: 'rt-1', title: 'برنامه‌ریزی و مرور کارهای روز', time: '08:00', period: 'صبح', repeat: 'daily', reminder: true, note: 'مشخص کردن ۳ اولویت اصلی روز' },
        { id: 'rt-2', title: 'تخلیه ذهن و آماده کردن کارهای فردا', time: '22:30', period: 'شب', repeat: 'daily', reminder: true, note: '۵ دقیقه آرامش و ثبت یادداشت‌های پراکنده' }
      ],
      routineLogs: {},
      focusLogs: {},
      dailyReflections: {},
      bills: [
        { id: 'bl-1', title: 'شارژ اینترنت ماهانه', amount: '۲۵۰,۰۰۰', dayOfMonth: 1, category: 'قبض و اینترنت', reminder: true, paidMonths: {} },
        { id: 'bl-2', title: 'اشتراک اپلیکیشن یا کتاب صوتی', amount: '۱۲۰,۰۰۰', dayOfMonth: 15, category: 'اشتراک دیجیتال', reminder: true, paidMonths: {} }
      ],
      weeklyReviews: {},
      deletedIds: {}
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          return Object.assign(buildDefaultData(), parsed);
        }
      }
    } catch (e) {}
    return buildDefaultData();
  }

  function loadSyncConfig() {
    try {
      const raw = localStorage.getItem(SYNC_CONFIG_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return Object.assign({ token: '', gistId: '', familyOnly: true, lastSync: '' }, parsed);
      }
    } catch (e) {}
    return { token: '', gistId: '', familyOnly: true, lastSync: '' };
  }

  let state = loadState();
  let syncConfig = loadSyncConfig();
  let syncTimer = null;

  const initToday = getTodayMeta();
  const ui = {
    tab: 'today', // today | work | mind | family | settings
    todaySub: 'day', // day | classes | month | review
    calYear: initToday.j.jy,
    calMonth: initToday.j.jm,
    calSelectedKey: initToday.dateKey,
    workSub: 'tasks', // tasks | goals | projects | ideas
    mindSub: 'resources', // resources | notes
    resCatFilter: 'همه',
    resStatusFilter: 'all',
    mindTagFilter: 'همه',
    mindSearch: '',
    mindView: 'cards',
    mindSort: 'updated',
    mindResourceFilter: '',
    familySub: 'shopping', // shopping | outings | familyTasks
    selectedClassDay: initToday.faWeekdayIndex,
    taskFilter: 'all',
    shoppingCatFilter: 'همه',
    projectStatusFilter: 'all',
    searchQuery: '',
    modalMode: 'task',
    showAllRoutines: false,
    prefillTime: false,
    pendingNoteResourceId: '',
    pendingSharePrefill: null,
    modalExtraReminders: [],
    modalAttachments: [],
    editingId: null,
    confirmCallback: null
  };

  function persist(isFamilyChange, triggerSync) {
    state.updatedAt = Date.now();
    if (isFamilyChange) state.familyUpdatedAt = Date.now();
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {}
    syncNativeReminders();
    if (triggerSync !== false && syncConfig.token && syncConfig.gistId) {
      if (!syncConfig.familyOnly || isFamilyChange) {
        clearTimeout(syncTimer);
        syncTimer = setTimeout(() => pushToGist(true), 1200);
      }
    }
  }

  function saveSyncConfig() {
    try {
      localStorage.setItem(SYNC_CONFIG_KEY, JSON.stringify(syncConfig));
    } catch (e) {}
  }

  function applyTheme() {
    const t = state.theme || 'teal';
    if (t === 'teal') document.documentElement.removeAttribute('data-theme');
    else document.documentElement.setAttribute('data-theme', t);
  }

  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById('toastEl');
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add('hidden'), 2600);
  }

  function openConfirm(title, text, onOk) {
    document.getElementById('confirmModalTitle').textContent = title;
    document.getElementById('confirmModalText').textContent = text;
    ui.confirmCallback = onOk;
    const m = document.getElementById('confirmModal');
    m.classList.remove('hidden');
    m.classList.add('flex');
  }

  function closeConfirm() {
    const m = document.getElementById('confirmModal');
    m.classList.add('hidden');
    m.classList.remove('flex');
    ui.confirmCallback = null;
  }

  // --- Soft Audio Chime & Reminder Engine ---
  function playSoftChime() {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      const ctx = new Ctx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.22);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.55);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.56);
    } catch (e) {}
  }

  const ROUTINE_PERIODS = ['صبح', 'ظهر', 'عصر', 'شب'];
  const ROUTINE_REPEATS = [
    { id: 'daily', label: 'هر روز' },
    { id: 'even', label: 'روزهای زوج (ش، د، چ)' },
    { id: 'odd', label: 'روزهای فرد (ی، س، پ)' },
    { id: 'weekdays', label: 'شنبه تا چهارشنبه' },
    { id: 'weekly', label: 'هفتگی (یک روز مشخص)' },
    { id: 'monthly', label: 'ماهانه (یک روز ماه شمسی)' }
  ];

  function isRoutineForWeekday(r, faIdx) {
    const rep = (r && r.repeat) || 'daily';
    if (rep === 'daily') return true;
    if (rep === 'even') return faIdx === 0 || faIdx === 2 || faIdx === 4;
    if (rep === 'odd') return faIdx === 1 || faIdx === 3 || faIdx === 5;
    if (rep === 'weekdays') return faIdx >= 0 && faIdx <= 4;
    if (rep === 'weekly') return Number(r.weekday ?? 0) === faIdx;
    return false;
  }

  function isRoutineForDate(r, meta) {
    const rep = (r && r.repeat) || 'daily';
    if (rep === 'monthly') {
      const targetDay = Math.max(1, Math.min(31, Number(r.monthDay) || 1));
      const maxD = getJalaliMonthLength(meta.j.jy, meta.j.jm);
      return meta.j.jd === Math.min(targetDay, maxD);
    }
    return isRoutineForWeekday(r, meta.faWeekdayIndex);
  }

  function routineRepeatLabel(r) {
    if (typeof r === 'string') {
      const found = ROUTINE_REPEATS.find((x) => x.id === r);
      return found ? found.label : 'هر روز';
    }
    const rep = (r && r.repeat) || 'daily';
    if (rep === 'weekly') return `هفتگی · ${WEEKDAYS_FA[Number(r.weekday ?? 0) % 7]}`;
    if (rep === 'monthly') return `ماهانه · روز ${fmt(Number(r.monthDay) || 1)} هر ماه`;
    const found = ROUTINE_REPEATS.find((x) => x.id === rep);
    return found ? found.label : 'هر روز';
  }

  function getNextMonthlyDateKeys(monthDay, count) {
    const meta = getTodayMeta();
    const keys = [];
    let jy = meta.j.jy;
    let jm = meta.j.jm;
    const target = Math.max(1, Math.min(31, Number(monthDay) || 1));
    for (let guard = 0; guard < 6 && keys.length < (count || 2); guard++) {
      const maxD = getJalaliMonthLength(jy, jm);
      const jd = Math.min(target, maxD);
      const dk = jalaliToDateKey(jy, jm, jd);
      if (dk >= meta.dateKey) keys.push(dk);
      jm += 1;
      if (jm > 12) { jm = 1; jy += 1; }
    }
    return keys;
  }

  function getCurrentJalaliMonthKey() {
    const j = getTodayMeta().j;
    return `${j.jy}-${String(j.jm).padStart(2, '0')}`;
  }

  function isBillPaidForMonth(bill, ymKey) {
    return Boolean(bill && bill.paidMonths && bill.paidMonths[ymKey]);
  }

  function getRoutineStreak(r) {
    let streak = 0;
    const todayMeta = getTodayMeta();
    for (let offset = 0; offset >= -90; offset--) {
      const dk = getOffsetDateKey(offset);
      const j = dateKeyToJalali(dk);
      const m = { dateKey: dk, j, faWeekdayIndex: getWeekdayFromDateKey(dk) };
      if (!isRoutineForDate(r, m)) continue;
      if (isRoutineDoneOn(r.id, dk)) {
        streak++;
      } else {
        if (offset === 0) continue; // today not done yet doesn't break yesterday's streak
        break;
      }
    }
    return streak;
  }

  function getFocusMinutesOn(dateKey) {
    return (state.focusLogs && state.focusLogs[dateKey] && Number(state.focusLogs[dateKey].totalMinutes)) || 0;
  }

  function exportMonthlyMarkdown() {
    const meta = getTodayMeta();
    const jy = meta.j.jy;
    const jm = meta.j.jm;
    const mName = JALALI_MONTHS[jm - 1];
    const maxD = getJalaliMonthLength(jy, jm);
    let totalFocus = 0;
    let totalRoutineChecks = 0;
    const reflections = [];
    for (let d = 1; d <= maxD; d++) {
      const dk = jalaliToDateKey(jy, jm, d);
      totalFocus += getFocusMinutesOn(dk);
      if (state.routineLogs && state.routineLogs[dk]) {
        totalRoutineChecks += Object.values(state.routineLogs[dk]).filter(Boolean).length;
      }
      if (state.dailyReflections && state.dailyReflections[dk]) {
        reflections.push(`- **${fmt(d)} ${mName}:** ${state.dailyReflections[dk]}`);
      }
    }
    const doneTasks = state.personalTasks.filter((t) => t.done);
    const doneRes = (state.resources || []).filter((r) => r.status === 'done');
    const activeProj = state.projects.filter((p) => p.status === 'active');
    const weekKey = getCurrentWeekKey();
    const weekNote = (state.weeklyReviews && state.weeklyReviews[weekKey]) || '';

    const md = [
      '---',
      `title: گزارش ماهانه سامان — ${mName} ${fmt(jy)}`,
      `date: ${meta.dateKey}`,
      'tags: [سامان, گزارش-ماهانه, رشد-فردی]',
      '---',
      '',
      `# گزارش ماهانه ${mName} ${fmt(jy)}`,
      '',
      '## خلاصه عددی ماه',
      `- **مجموع زمان تمرکز (کار عمیق):** ${fmt(totalFocus)} دقیقه`,
      `- **تعداد تیک روتین‌ها:** ${fmt(totalRoutineChecks)} مورد`,
      `- **کارهای تکمیل‌شده:** ${fmt(doneTasks.length)} از ${fmt(state.personalTasks.length)}`,
      `- **منابع و کتاب‌های تمام‌شده:** ${fmt(doneRes.length)} مورد`,
      `- **پروژه‌های فعال:** ${fmt(activeProj.length)} مورد`,
      '',
      '## کتاب‌ها و منابع تمام‌شده',
      ...(doneRes.length ? doneRes.map((r) => `- [${r.category}] ${r.title}`) : ['- موردی ثبت نشده است.']),
      '',
      '## یادداشت‌های مرور شبانه این ماه',
      ...(reflections.length ? reflections : ['- یادداشتی ثبت نشده است.']),
      '',
      '## آخرین جمع‌بندی هفتگی',
      weekNote || 'جمع‌بندی هفتگی ثبت نشده است.'
    ].join('\n');

    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `saman-report-${jy}-${String(jm).padStart(2, '0')}.md`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast('گزارش ماهانه Markdown دانلود شد');
  }

  function isRoutineDoneOn(routineId, dateKey) {
    return Boolean(state.routineLogs && state.routineLogs[dateKey] && state.routineLogs[dateKey][routineId]);
  }

  function syncNativeReminders() {
    try {
      if (!window.SamanAndroid || typeof window.SamanAndroid.syncReminders !== 'function') return;
      if (!state.remindersEnabled) {
        window.SamanAndroid.syncReminders('[]');
        return;
      }
      const list = [];
      (state.classes || []).forEach((c) => {
        if (c.reminder && c.startTime) {
          list.push({
            id: 'cls-' + c.id,
            kind: 'weekly',
            weekday: Number(c.weekday) || 0,
            time: c.startTime,
            title: c.title || 'کلاس هفتگی',
            body: c.location ? `زمان شروع کلاس (${c.location})` : 'زمان شروع کلاس فرا رسید'
          });
        }
      });
      (state.personalTasks || []).forEach((t) => {
        if (t.reminder && !t.done && t.dueDateKey && t.time) {
          list.push({
            id: 'pt-' + t.id,
            kind: 'once',
            dateKey: t.dueDateKey,
            time: t.time,
            title: t.title || 'برنامه امروز',
            body: 'یادآور برنامه زمان‌بندی‌شده در سامان'
          });
        }
      });
      (state.routines || []).forEach((r) => {
        if (!r.reminder || !r.time) return;
        const rep = r.repeat || 'daily';
        const body = r.note ? r.note : `زمان انجام روتین (${routineRepeatLabel(r)})`;
        if (rep === 'daily') {
          list.push({
            id: 'rt-' + r.id,
            kind: 'daily',
            weekday: 0,
            time: r.time,
            title: r.title || 'روتین روزانه',
            body
          });
        } else if (rep === 'monthly') {
          getNextMonthlyDateKeys(r.monthDay || 1, 2).forEach((dk, idx) => {
            list.push({
              id: 'rt-' + r.id + '-m' + idx,
              kind: 'once',
              dateKey: dk,
              time: r.time,
              title: r.title || 'روتین ماهانه',
              body
            });
          });
        } else {
          for (let d = 0; d < 7; d++) {
            if (isRoutineForWeekday(r, d)) {
              list.push({
                id: 'rt-' + r.id + '-d' + d,
                kind: 'weekly',
                weekday: d,
                time: r.time,
                title: r.title || 'روتین هفتگی',
                body
              });
            }
          }
        }
      });
      (state.bills || []).forEach((b) => {
        if (!b.reminder) return;
        getNextMonthlyDateKeys(b.dayOfMonth || 1, 2).forEach((dk, idx) => {
          list.push({
            id: 'bl-' + b.id + '-m' + idx,
            kind: 'once',
            dateKey: dk,
            time: '10:00',
            title: b.title || 'موعد پرداخت ماهانه',
            body: b.amount ? `موعد پرداخت (${b.amount} تومان)` : 'یادآور موعد ماهانه در سامان'
          });
        });
      });
      const pushExtraList = (prefix, title, body, arr) => {
        (arr || []).forEach((rem, idx) => {
          if (!rem || !rem.time) return;
          if (rem.kind === 'weekly') {
            list.push({
              id: `${prefix}-ex-${idx}`,
              kind: 'weekly',
              weekday: Number(rem.weekday) || 0,
              time: rem.time,
              title: title || 'یادآور سامان',
              body
            });
          } else if (rem.dateKey) {
            list.push({
              id: `${prefix}-ex-${idx}`,
              kind: 'once',
              dateKey: rem.dateKey,
              time: rem.time,
              title: title || 'یادآور سامان',
              body
            });
          }
        });
      };
      (state.personalTasks || []).forEach((t) => {
        if (!t.done && Array.isArray(t.extraReminders) && t.extraReminders.length) {
          pushExtraList('pt-' + t.id, t.title, `یادآور برنامه (${formatJalaliKey(t.dueDateKey)})`, t.extraReminders);
        }
      });
      (state.classes || []).forEach((c) => {
        if (Array.isArray(c.extraReminders) && c.extraReminders.length) {
          pushExtraList('cls-' + c.id, c.title, `یادآور کلاس ${WEEKDAYS_FA[Number(c.weekday) || 0]} ساعت ${c.startTime || ''}`, c.extraReminders);
        }
      });
      (state.routines || []).forEach((r) => {
        if (Array.isArray(r.extraReminders) && r.extraReminders.length) {
          pushExtraList('rt-' + r.id, r.title, r.note || 'یادآور اضافی روتین در سامان', r.extraReminders);
        }
      });
      (state.outings || []).forEach((o) => {
        if (o.done) return;
        if (o.reminder && o.dateKey && o.time) {
          list.push({
            id: 'out-' + o.id,
            kind: 'once',
            dateKey: o.dateKey,
            time: o.time,
            title: o.title || 'برنامه بیرون',
            body: o.location ? `مکان: ${o.location}` : 'زمان برنامه بیرون فرا رسید'
          });
        }
        if (Array.isArray(o.extraReminders) && o.extraReminders.length) {
          pushExtraList('out-' + o.id, o.title, `یادآور برنامه بیرون (${formatJalaliKey(o.dateKey)})`, o.extraReminders);
        }
      });
      window.SamanAndroid.syncReminders(JSON.stringify(list));
    } catch (e) {}
  }

  function fireReminderNotification(title, body) {
    playSoftChime();
    showToast(`یادآور: ${title}`);
    try {
      if (window.SamanAndroid && typeof window.SamanAndroid.testNotification === 'function') {
        window.SamanAndroid.testNotification(`سامان — ${title}`, body || '');
        return;
      }
    } catch (e) {}
    try {
      if ('Notification' in window && Notification.permission === 'granted') {
        if (navigator.serviceWorker && navigator.serviceWorker.ready) {
          navigator.serviceWorker.ready.then((reg) => {
            if (reg && reg.showNotification) {
              reg.showNotification(`سامان — ${title}`, { body, dir: 'rtl', lang: 'fa' });
            }
          }).catch(() => {});
        } else {
          new Notification(`سامان — ${title}`, { body, dir: 'rtl', lang: 'fa' });
        }
      }
    } catch (e) {}
  }

  function checkDueReminders() {
    if (!state.remindersEnabled) return;
    const now = new Date();
    const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const meta = getTodayMeta();
    let fired = {};
    try { fired = JSON.parse(localStorage.getItem(REMINDER_LOG_KEY) || '{}'); } catch (e) {}

    // Check today's classes
    state.classes.forEach((c) => {
      if (!c.reminder || Number(c.weekday) !== meta.faWeekdayIndex) return;
      if (c.startTime === hhmm) {
        const key = `${meta.dateKey}__cls__${c.id}__${hhmm}`;
        if (!fired[key]) {
          fired[key] = true;
          fireReminderNotification(c.title, c.location ? `زمان شروع کلاس (${c.location})` : 'زمان شروع کلاس فرا رسید');
        }
      }
    });

    // Check today's timed tasks
    state.personalTasks.forEach((t) => {
      if (!t.reminder || t.done || t.dueDateKey !== meta.dateKey || !t.time) return;
      if (t.time === hhmm) {
        const key = `${meta.dateKey}__pt__${t.id}__${hhmm}`;
        if (!fired[key]) {
          fired[key] = true;
          fireReminderNotification(t.title, 'یادآور برنامه زمان‌بندی‌شده امروز');
        }
      }
    });

    // Check today's routines
    (state.routines || []).forEach((r) => {
      if (!r.reminder || !r.time || !isRoutineForDate(r, meta)) return;
      if (isRoutineDoneOn(r.id, meta.dateKey)) return;
      if (r.time === hhmm) {
        const key = `${meta.dateKey}__rt__${r.id}__${hhmm}`;
        if (!fired[key]) {
          fired[key] = true;
          fireReminderNotification(r.title, r.note || `زمان انجام روتین ${r.period || 'روزانه'}`);
        }
      }
    });

    const checkExtraArr = (prefix, title, body, arr) => {
      (arr || []).forEach((rem, idx) => {
        if (!rem || rem.time !== hhmm) return;
        const match = rem.kind === 'weekly'
          ? (Number(rem.weekday) === meta.faWeekdayIndex)
          : (rem.dateKey === meta.dateKey);
        if (!match) return;
        const key = `${meta.dateKey}__${prefix}__ex${idx}__${hhmm}`;
        if (!fired[key]) {
          fired[key] = true;
          fireReminderNotification(title, body);
        }
      });
    };
    (state.personalTasks || []).forEach((t) => {
      if (!t.done && t.extraReminders) checkExtraArr('pt_' + t.id, t.title, `یادآور برنامه (${formatJalaliKey(t.dueDateKey)})`, t.extraReminders);
    });
    (state.classes || []).forEach((c) => {
      if (c.extraReminders) checkExtraArr('cls_' + c.id, c.title, `یادآور کلاس ${WEEKDAYS_FA[Number(c.weekday) || 0]}`, c.extraReminders);
    });
    (state.routines || []).forEach((r) => {
      if (r.extraReminders) checkExtraArr('rt_' + r.id, r.title, r.note || 'یادآور روتین', r.extraReminders);
    });
    (state.outings || []).forEach((o) => {
      if (o.done) return;
      if (o.reminder && o.dateKey === meta.dateKey && o.time === hhmm) {
        const key = `${meta.dateKey}__out__${o.id}__${hhmm}`;
        if (!fired[key]) {
          fired[key] = true;
          fireReminderNotification(o.title, o.location ? `مکان: ${o.location}` : 'زمان برنامه بیرون فرا رسید');
        }
      }
      if (o.extraReminders) checkExtraArr('out_' + o.id, o.title, `یادآور برنامه بیرون (${formatJalaliKey(o.dateKey)})`, o.extraReminders);
    });

    try { localStorage.setItem(REMINDER_LOG_KEY, JSON.stringify(fired)); } catch (e) {}
  }

  function exportClassesIcs() {
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    const byDayMap = ['SA', 'SU', 'MO', 'TU', 'WE', 'TH', 'FR'];
    let lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Saman Life OS//FA'];
    state.classes.forEach((c) => {
      const [sh, sm] = (c.startTime || '09:00').split(':').map(Number);
      const [eh, em] = (c.endTime || '10:00').split(':').map(Number);
      const y = now.getFullYear(), m = pad(now.getMonth() + 1), d = pad(now.getDate());
      lines.push(
        'BEGIN:VEVENT',
        `UID:${c.id}@saman.local`,
        `SUMMARY:${c.title}`,
        `LOCATION:${c.location || ''}`,
        `DESCRIPTION:${c.note || ''}`,
        `DTSTART:${y}${m}${d}T${pad(sh)}${pad(sm)}00`,
        `DTEND:${y}${m}${d}T${pad(eh)}${pad(em)}00`,
        `RRULE:FREQ=WEEKLY;BYDAY=${byDayMap[Number(c.weekday) % 7]}`,
        'BEGIN:VALARM',
        'TRIGGER:-PT15M',
        'ACTION:DISPLAY',
        `DESCRIPTION:یادآور ${c.title}`,
        'END:VALARM',
        'END:VEVENT'
      );
    });
    lines.push('END:VCALENDAR');
    const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'saman-classes.ics';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast('فایل تقویم کلاس‌ها (.ics) دانلود شد');
  }

  // --- Privacy-Aware GitHub Private Gist Sync ---
  function buildSyncPayload() {
    if (syncConfig.familyOnly) {
      return {
        syncScope: 'family_only',
        familyUpdatedAt: state.familyUpdatedAt || Date.now(),
        shopping: state.shopping || [],
        outings: state.outings || [],
        familyTasks: state.familyTasks || []
      };
    }
    return Object.assign({ syncScope: 'full' }, state);
  }

  function normalizeGistId(raw) {
    const s = String(raw || '').trim().replace(/\/+$/, '');
    if (!s) return '';
    if (s.includes('/')) return s.split('/').pop().split('?')[0].split('#')[0];
    return s;
  }

  // --- Conflict-Safe Per-Item Two-Way Merge Engine (v20) ---
  function pruneDeletedIds(delMap) {
    const out = {};
    const cutoff = Date.now() - (90 * 86400000);
    Object.keys(delMap || {}).forEach((k) => {
      const ts = Number(delMap[k]) || 0;
      if (ts > cutoff) out[k] = ts;
    });
    return out;
  }

  function mergeDeletedMaps(localDel, remoteDel) {
    const merged = {};
    Object.keys(localDel || {}).forEach((k) => { merged[k] = Number(localDel[k]) || 0; });
    Object.keys(remoteDel || {}).forEach((k) => {
      const rts = Number(remoteDel[k]) || 0;
      if (!merged[k] || rts > merged[k]) merged[k] = rts;
    });
    return pruneDeletedIds(merged);
  }

  function mergeCollectionById(localArr, remoteArr, localStateTs, remoteStateTs, deletedIds, forceRemoteFresh) {
    // If local device is completely unmodified starter seed (localStateTs === 0), trust remote cleanly
    if (forceRemoteFresh && !localStateTs && Array.isArray(remoteArr)) {
      return remoteArr.filter((x) => x && x.id && !((deletedIds[x.id] || 0) > (x.updatedAt || x.createdAt || remoteStateTs || 0)));
    }
    const map = new Map();
    const order = [];
    const addToMap = (arr, fallbackTs, isRemote) => {
      (Array.isArray(arr) ? arr : []).forEach((item) => {
        if (!item || !item.id) return;
        const itemTs = Number(item.updatedAt || item.createdAt || fallbackTs || 0);
        const delTs = Number(deletedIds[item.id] || 0);
        if (delTs > itemTs) return; // Deleted more recently than edited
        if (!map.has(item.id)) {
          map.set(item.id, { item, ts: itemTs, isRemote });
          order.push(item.id);
        } else {
          const prev = map.get(item.id);
          if (itemTs > prev.ts || (itemTs === prev.ts && isRemote && forceRemoteFresh)) {
            map.set(item.id, { item, ts: itemTs, isRemote });
          }
        }
      });
    };
    addToMap(remoteArr, remoteStateTs, true);
    addToMap(localArr, localStateTs, false);
    return order.map((id) => map.get(id).item);
  }

  function mergeNestedBoolMap(localMap, remoteMap) {
    const out = {};
    const keys = new Set([...Object.keys(remoteMap || {}), ...Object.keys(localMap || {})]);
    keys.forEach((dk) => {
      const lm = (localMap && localMap[dk]) || {};
      const rm = (remoteMap && remoteMap[dk]) || {};
      const dayOut = {};
      new Set([...Object.keys(rm), ...Object.keys(lm)]).forEach((id) => {
        dayOut[id] = Boolean(lm[id] || rm[id]);
      });
      out[dk] = dayOut;
    });
    return out;
  }

  function mergeNumericMaxMap(localMap, remoteMap) {
    const out = {};
    new Set([...Object.keys(remoteMap || {}), ...Object.keys(localMap || {})]).forEach((k) => {
      out[k] = Math.max(Number(localMap && localMap[k]) || 0, Number(remoteMap && remoteMap[k]) || 0);
    });
    return out;
  }

  function mergeTextMap(localMap, remoteMap, preferRemote) {
    const out = {};
    new Set([...Object.keys(remoteMap || {}), ...Object.keys(localMap || {})]).forEach((k) => {
      const lv = String((localMap && localMap[k]) || '').trim();
      const rv = String((remoteMap && remoteMap[k]) || '').trim();
      if (lv && !rv) out[k] = lv;
      else if (rv && !lv) out[k] = rv;
      else if (lv && rv) out[k] = preferRemote ? rv : lv;
    });
    return out;
  }

  function applyRemotePayload(remote, forceApply) {
    if (!remote || typeof remote !== 'object') return false;
    const mergedDel = mergeDeletedMaps(state.deletedIds, remote.deletedIds);
    state.deletedIds = mergedDel;

    const localFamTs = Number(state.familyUpdatedAt || 0);
    const remoteFamTs = Number(remote.familyUpdatedAt || 0);
    const localTs = Number(state.updatedAt || 0);
    const remoteTs = Number(remote.updatedAt || 0);

    if (syncConfig.familyOnly || remote.syncScope === 'family_only') {
      state.shopping = mergeCollectionById(state.shopping, remote.shopping, localFamTs, remoteFamTs, mergedDel, forceApply);
      state.outings = mergeCollectionById(state.outings, remote.outings, localFamTs, remoteFamTs, mergedDel, forceApply);
      state.familyTasks = mergeCollectionById(state.familyTasks, remote.familyTasks, localFamTs, remoteFamTs, mergedDel, forceApply);
      state.familyUpdatedAt = Math.max(localFamTs, remoteFamTs, Date.now());
    } else {
      const collections = [
        'classes', 'personalTasks', 'routines', 'mindNotes', 'ideas',
        'resources', 'goals', 'projects', 'shopping', 'outings', 'familyTasks', 'bills'
      ];
      collections.forEach((col) => {
        if (Array.isArray(remote[col]) || Array.isArray(state[col])) {
          state[col] = mergeCollectionById(state[col], remote[col], localTs, remoteTs, mergedDel, forceApply);
        }
      });
      state.routineLogs = mergeNestedBoolMap(state.routineLogs, remote.routineLogs);
      state.focusLogs = mergeNumericMaxMap(state.focusLogs, remote.focusLogs);
      const preferRemote = forceApply || remoteTs >= localTs;
      state.dailyReflections = mergeTextMap(state.dailyReflections, remote.dailyReflections, preferRemote);
      state.weeklyReviews = mergeTextMap(state.weeklyReviews, remote.weeklyReviews, preferRemote);
      if (preferRemote && remote.theme) state.theme = remote.theme;
      if (preferRemote && typeof remote.remindersEnabled === 'boolean') state.remindersEnabled = remote.remindersEnabled;
      state.updatedAt = Math.max(localTs, remoteTs);
      state.familyUpdatedAt = Math.max(localFamTs, remoteFamTs);
      applyTheme();
    }
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
    syncNativeReminders();
    return true;
  }

  async function createSyncGist(token) {
    const filename = syncConfig.familyOnly ? 'saman-family-data.json' : 'saman-life-data.json';
    try {
      const res = await fetch('https://api.github.com/gists', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/vnd.github+json',
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          description: syncConfig.familyOnly ? 'Saman Family Private Sync' : 'Saman Full Workspace Sync',
          public: false,
          files: { [filename]: { content: JSON.stringify(buildSyncPayload(), null, 2) } }
        })
      });
      if (!res.ok) throw new Error('خطا در ساخت فضای ابری گیت‌هاب');
      const json = await res.json();
      syncConfig.token = token;
      syncConfig.gistId = json.id;
      syncConfig.lastSync = new Date().toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' });
      saveSyncConfig();
      return json.id;
    } catch (err) {
      showToast(err.message || 'اتصال به گیت‌هاب ناموفق بود');
      throw err;
    }
  }

  async function pullFromGist(silent, forceApply) {
    if (!syncConfig.token || !syncConfig.gistId) return false;
    const cleanId = normalizeGistId(syncConfig.gistId);
    if (cleanId !== syncConfig.gistId) { syncConfig.gistId = cleanId; saveSyncConfig(); }
    try {
      const res = await fetch(`https://api.github.com/gists/${encodeURIComponent(cleanId)}`, {
        cache: 'no-store',
        headers: {
          Authorization: `Bearer ${syncConfig.token}`,
          Accept: 'application/vnd.github+json'
        }
      });
      if (!res.ok) {
        if (res.status === 401) throw new Error('توکن گیت‌هاب نامعتبر یا منقضی است (401)');
        if (res.status === 403) throw new Error('توکن دسترسی gist ندارد یا محدود شده است (403)');
        if (res.status === 404) throw new Error('شناسه Gist پیدا نشد — شناسه را بررسی کنید (404)');
        throw new Error(`خطای گیت‌هاب (${res.status})`);
      }
      const json = await res.json();
      const files = json.files || {};
      // Auto-detect full workspace file when connecting to an existing Gist or in full mode
      let file = null;
      if (!syncConfig.familyOnly) {
        file = files['saman-life-data.json'] || files['saman-family-data.json'];
      } else if (forceApply && files['saman-life-data.json'] && !files['saman-family-data.json']) {
        syncConfig.familyOnly = false;
        file = files['saman-life-data.json'];
      } else {
        file = files['saman-family-data.json'] || files['saman-life-data.json'];
      }
      if (!file || !file.content) {
        throw new Error('فایل داده سامان در این Gist پیدا نشد');
      }
      const remoteObj = JSON.parse(file.content);
      if (forceApply && remoteObj && remoteObj.syncScope === 'full') {
        syncConfig.familyOnly = false;
      }
      applyRemotePayload(remoteObj, Boolean(forceApply));
      syncConfig.lastSync = new Date().toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' });
      saveSyncConfig();
      if (!silent) showToast(syncConfig.familyOnly ? 'بخش خانواده از گیت‌هاب دریافت شد' : 'اطلاعات کامل از گیت‌هاب دریافت شد');
      render();
      return true;
    } catch (err) {
      if (!silent) showToast(err.message || 'خطا در دریافت اطلاعات از گیت‌هاب');
      return false;
    }
  }

  let syncInFlight = false;
  let lastPullTs = 0;

  async function pushToGist(silent) {
    if (!syncConfig.token || !syncConfig.gistId || syncInFlight) return false;
    const cleanId = normalizeGistId(syncConfig.gistId);
    const filename = syncConfig.familyOnly ? 'saman-family-data.json' : 'saman-life-data.json';
    syncInFlight = true;
    try {
      // Pull & merge remote changes first so simultaneous edits from another device are NEVER overwritten
      try {
        const getRes = await fetch(`https://api.github.com/gists/${encodeURIComponent(cleanId)}`, {
          cache: 'no-store',
          headers: {
            Authorization: `Bearer ${syncConfig.token}`,
            Accept: 'application/vnd.github+json'
          }
        });
        if (getRes.ok) {
          const gJson = await getRes.json();
          const gFiles = gJson.files || {};
          const rFile = syncConfig.familyOnly
            ? (gFiles['saman-family-data.json'] || gFiles['saman-life-data.json'])
            : (gFiles['saman-life-data.json'] || gFiles['saman-family-data.json']);
          if (rFile && rFile.content) {
            applyRemotePayload(JSON.parse(rFile.content), false);
          }
        }
      } catch (e) {}

      const res = await fetch(`https://api.github.com/gists/${encodeURIComponent(cleanId)}`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${syncConfig.token}`,
          Accept: 'application/vnd.github+json',
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          files: { [filename]: { content: JSON.stringify(buildSyncPayload(), null, 2) } }
        })
      });
      if (!res.ok) throw new Error('ارسال اطلاعات ناموفق بود');
      lastPullTs = Date.now();
      syncConfig.lastSync = new Date().toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' });
      saveSyncConfig();
      updateSyncIndicators();
      render();
      if (!silent) showToast(syncConfig.familyOnly ? 'بخش خانواده ادغام و همگام شد' : 'کل برنامه ادغام و با گیت‌هاب همگام شد');
      return true;
    } catch (err) {
      if (!silent) showToast('خطا در اتصال به گیت‌هاب؛ تغییرات محلی ذخیره شد');
      return false;
    } finally {
      syncInFlight = false;
    }
  }

  function updateSyncIndicators() {
    const badge = document.getElementById('sidebarSyncBadge');
    if (!badge) return;
    if (syncConfig.token && syncConfig.gistId) {
      const mode = syncConfig.familyOnly ? 'خانواده' : 'کامل';
      badge.textContent = syncConfig.lastSync ? `${mode} (${syncConfig.lastSync})` : `متصل (${mode})`;
    } else {
      badge.textContent = 'ذخیره محلی';
    }
  }

  // --- Link Goals & Projects <-> Today ---
  function isLinkedToToday(sourceRef) {
    const todayKey = getTodayMeta().dateKey;
    return state.personalTasks.some((t) => t.sourceRef === sourceRef && t.dueDateKey === todayKey && !t.done);
  }

  function sendItemToToday(sourceRef, title, sourceLabel) {
    const today = getTodayMeta();
    if (isLinkedToToday(sourceRef)) {
      showToast('این مورد همین الان در برنامه امروز هست');
      return;
    }
    state.personalTasks.unshift({
      id: uid('pt'),
      title,
      priority: 'high',
      dueDateKey: today.dateKey,
      time: '',
      reminder: false,
      sourceRef,
      sourceLabel,
      done: false,
      createdAt: Date.now()
    });
    persist(false);
    render();
    showToast('به کارهای «امروز» اضافه شد');
  }

  function syncLinkedSourceCompletion(sourceRef, done) {
    if (!sourceRef) return;
    const parts = sourceRef.split(':');
    if (parts[0] === 'goal') {
      const g = state.goals.find((x) => x.id === parts[1]);
      const m = g && (g.milestones || []).find((x) => x.id === parts[2]);
      if (m) m.done = done;
    } else if (parts[0] === 'proj') {
      const p = state.projects.find((x) => x.id === parts[1]);
      const t = p && (p.tasks || []).find((x) => x.id === parts[2]);
      if (t) t.done = done;
    }
  }

  // --- Navigation ---
  const NAV_ITEMS = [
    { id: 'today', label: 'امروز', shortLabel: 'امروز', icon: 'sun' },
    { id: 'work', label: 'برنامه‌ها و اهداف', shortLabel: 'برنامه‌ها', icon: 'layers' },
    { id: 'mind', label: 'ذهن و منابع', shortLabel: 'ذهن و منابع', icon: 'book-open' },
    { id: 'family', label: 'خانواده', shortLabel: 'خانواده', icon: 'home' }
  ];

  function renderSegBar(dataAttr, subs, activeId) {
    return `
      <div class="seg-bar no-scrollbar">
        ${subs.map((s) => `
          <button type="button" ${dataAttr}="${s.id}" class="seg-btn ${activeId === s.id ? 'seg-btn-active' : ''}">
            <span>${s.label}</span>
            ${s.count !== undefined && s.count > 0 ? `<span class="text-[11px] text-muted font-medium">${fmt(s.count)}</span>` : ''}
          </button>
        `).join('')}
      </div>
    `;
  }

  function getNavCount(id) {
    const meta = getTodayMeta();
    if (id === 'today') {
      const rRem = (state.routines || []).filter((r) => isRoutineForDate(r, meta) && !isRoutineDoneOn(r.id, meta.dateKey)).length;
      const tRem = state.personalTasks.filter((t) => !t.done && t.dueDateKey === meta.dateKey).length;
      return rRem + tRem;
    }
    if (id === 'work') return state.personalTasks.filter((t) => !t.done).length;
    if (id === 'mind') return (state.resources || []).filter((r) => r.status !== 'done').length;
    if (id === 'family') return state.shopping.filter((s) => !s.done).length + state.familyTasks.filter((t) => !t.done).length;
    return 0;
  }

  function renderNav() {
    const desktopNav = document.getElementById('desktopNav');
    const mobileNav = document.getElementById('mobileBottomNav');
    if (desktopNav) {
      desktopNav.innerHTML = NAV_ITEMS.map((item) => {
        const active = ui.tab === item.id;
        const cnt = getNavCount(item.id);
        return `
          <button type="button" data-nav="${item.id}" class="h-8 px-3 rounded-xl flex items-center gap-1.5 text-[12px] transition-colors ${
            active ? 'bg-brand-600 text-white font-semibold' : 'text-muted hover:text-ink font-medium'
          }">
            <i data-lucide="${item.icon}" class="w-3.5 h-3.5 shrink-0"></i>
            <span>${item.shortLabel || item.label}</span>
          </button>
        `;
      }).join('');
    }

    if (mobileNav) {
      mobileNav.innerHTML = NAV_ITEMS.map((item) => {
        const active = ui.tab === item.id;
        return `
          <button type="button" data-nav="${item.id}" class="flex-1 py-1.5 flex flex-col items-center gap-0.5 rounded-lg transition-colors ${
            active ? 'text-brand-600 font-semibold' : 'text-muted font-medium'
          }">
            <i data-lucide="${item.icon}" class="w-[18px] h-[18px]"></i>
            <span class="text-[11px]">${item.shortLabel || item.label}</span>
          </button>
        `;
      }).join('');
    }

    const meta = getTodayMeta();
    const cur = NAV_ITEMS.find((n) => n.id === ui.tab) || { id: 'settings', label: 'تنظیمات' };
    const hTitle = document.getElementById('desktopHeaderTitle');
    const hSub = document.getElementById('desktopHeaderSub');
    if (hTitle) hTitle.textContent = cur.id === 'today' ? 'امروز' : cur.label;
    if (hSub) hSub.textContent = meta.fullStr;
    const sbDate = document.getElementById('sidebarTodayDate');
    if (sbDate) sbDate.textContent = meta.fullStr;

    const drawerThemes = document.getElementById('drawerThemeList');
    if (drawerThemes) {
      const themes = [
        { id: 'teal', label: 'فیروزه‌ای', dot: '#146356' },
        { id: 'navy', label: 'سرمه‌ای', dot: '#284E8E' },
        { id: 'clay', label: 'سفالی', dot: '#B35428' },
        { id: 'olive', label: 'زیتونی', dot: '#4C662A' },
        { id: 'dark', label: 'مشکی (شب)', dot: '#161922' }
      ];
      drawerThemes.innerHTML = themes.map((t) => `
        <button type="button" data-set-theme="${t.id}" class="h-8 px-2.5 rounded-lg border text-[12px] flex items-center gap-1.5 transition-colors ${
          (state.theme || 'teal') === t.id ? 'border-brand-600 bg-brand-50 text-ink font-medium' : 'border-line text-muted hover:text-ink'
        }">
          <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:${t.dot}"></span>
          <span>${t.label}</span>
        </button>
      `).join('');
    }
    updateSyncIndicators();
  }

  function priorityBadge(p) {
    if (p === 'high') return '<span class="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-rose-50 text-rose-700">فوری</span>';
    if (p === 'medium') return '<span class="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-warm-50 text-warm-700">مهم</span>';
    return '<span class="text-[10px] font-semibold px-2 py-0.5 rounded-lg bg-subtle text-muted">عادی</span>';
  }

  // --- Timeline builder for any dateKey ---
  function getTimelineBlocksForDate(dateKey) {
    const weekday = getWeekdayFromDateKey(dateKey);
    const blocks = [];
    state.classes.forEach((c) => {
      if (Number(c.weekday) === weekday) {
        blocks.push({
          id: c.id,
          time: c.startTime || '08:00',
          endTime: c.endTime || '',
          title: c.title,
          sub: c.location || c.note || 'کلاس هفتگی',
          kind: 'class',
          badge: 'کلاس',
          cls: 'bg-surface border-line tl-accent-class'
        });
      }
    });
    state.personalTasks.forEach((t) => {
      if (t.dueDateKey === dateKey && t.time) {
        blocks.push({
          id: t.id,
          time: t.time,
          endTime: '',
          title: t.title,
          sub: t.sourceLabel || (t.done ? 'انجام‌شده' : 'زمان‌بندی فردی'),
          kind: 'task',
          done: t.done,
          badge: 'فردی',
          cls: 'bg-surface border-line tl-accent-task'
        });
      }
    });
    state.outings.forEach((o) => {
      if (o.dateKey === dateKey) {
        blocks.push({
          id: o.id,
          time: o.time || '18:00',
          endTime: '',
          title: o.title,
          sub: [o.location, o.companions].filter(Boolean).join(' · ') || 'برنامه خانواده',
          kind: 'outing',
          done: o.done,
          badge: 'خانواده',
          cls: 'bg-surface border-line tl-accent-outing'
        });
      }
    });
    return blocks.sort((a, b) => (a.time || '').localeCompare(b.time || ''));
  }

  // --- Pillar 1: Today, Weekly Classes, Jalali Calendar & Weekly Review ---
  function getTimeOfDayGreeting() {
    const h = new Date().getHours();
    if (h < 12) return { greeting: 'صبح بخیر', sub: 'روزت را با آرامش و تمرکز شروع کن', icon: 'sunrise' };
    if (h < 17) return { greeting: 'روز بخیر', sub: 'گام به گام، با ریتم آرام پیش برو', icon: 'sun' };
    if (h < 20) return { greeting: 'عصر بخیر', sub: 'کارهای اصلی امروز را آرام جمع‌بندی کن', icon: 'sunset' };
    return { greeting: 'شب آرام', sub: 'زمان استراحت و آماده شدن برای فردا', icon: 'moon' };
  }

  function periodChipCls(period) {
    if (period === 'صبح') return 'bg-amber-50 text-amber-700';
    if (period === 'ظهر') return 'bg-sky-50 text-sky-700';
    if (period === 'عصر') return 'bg-orange-50 text-orange-700';
    return 'bg-indigo-50 text-indigo-700';
  }

  function renderTodayTab() {
    const meta = getTodayMeta();
    const tod = getTimeOfDayGreeting();
    const timeline = getTimelineBlocksForDate(meta.dateKey);

    const allRoutines = state.routines || [];
    const todayRoutines = allRoutines
      .filter((r) => isRoutineForDate(r, meta))
      .sort((a, b) => (a.time || '99:99').localeCompare(b.time || '99:99'));
    const doneRoutinesCount = todayRoutines.filter((r) => isRoutineDoneOn(r.id, meta.dateKey)).length;

    const todayAllTasks = state.personalTasks.filter((t) => t.dueDateKey === meta.dateKey || (!t.done && t.dueDateKey && t.dueDateKey < meta.dateKey));
    const todayUntimedTasks = todayAllTasks.filter((t) => !(t.dueDateKey === meta.dateKey && t.time));
    const backlogCount = state.personalTasks.filter((t) => !t.done && (!t.dueDateKey || t.dueDateKey > meta.dateKey)).length;

    const totalTodayItems = todayRoutines.length + todayAllTasks.length;
    const doneTodayItems = doneRoutinesCount + todayAllTasks.filter((t) => t.done).length;
    const pct = totalTodayItems > 0 ? Math.round((doneTodayItems / totalTodayItems) * 100) : 0;
    const ringC = 2 * Math.PI * 24;
    const ringOff = ringC - (ringC * pct) / 100;

    const subs = [
      { id: 'day', label: 'امروز' },
      { id: 'classes', label: 'هفتگی و کلاس‌ها', count: state.classes.length },
      { id: 'month', label: 'تقویم' },
      { id: 'review', label: 'مرور و گزارش' }
    ];

    const heroHeader = `
      <section class="hero-warm rounded-[28px] p-5 sm:p-6 text-white space-y-5">
        <div class="flex items-start justify-between gap-4">
          <div class="space-y-1.5 min-w-0">
            <div class="flex items-center gap-1.5 flex-wrap">
              <div class="inline-flex items-center gap-1.5 text-[11px] font-medium text-white/85 bg-white/15 px-2.5 py-1 rounded-full">
                <i data-lucide="${tod.icon}" class="w-3.5 h-3.5"></i>
                <span>${meta.fullStr}</span>
              </div>
              ${getFocusMinutesOn(meta.dateKey) > 0 ? `<div class="inline-flex items-center gap-1 text-[11px] font-medium text-white bg-white/20 px-2.5 py-1 rounded-full"><i data-lucide="timer" class="w-3 h-3"></i><span>${fmt(getFocusMinutesOn(meta.dateKey))} دقیقه تمرکز</span></div>` : ''}
              <button type="button" id="openShutdownBtn" class="inline-flex items-center gap-1 text-[11px] font-medium text-white bg-white/15 hover:bg-white/25 px-2.5 py-1 rounded-full transition-colors">
                <i data-lucide="moon" class="w-3 h-3"></i>
                <span>مرور شبانه</span>
              </button>
            </div>
            <h2 class="text-[22px] sm:text-[24px] font-semibold leading-snug pt-0.5">${tod.greeting}</h2>
            <p class="text-[12px] text-white/80">${tod.sub}</p>
          </div>
          <div class="relative w-16 h-16 shrink-0 flex items-center justify-center">
            <svg class="w-16 h-16 -rotate-90" viewBox="0 0 56 56" aria-hidden="true">
              <circle cx="28" cy="28" r="24" fill="none" stroke="rgba(255,255,255,0.22)" stroke-width="4.5"></circle>
              <circle cx="28" cy="28" r="24" fill="none" stroke="#FFFFFF" stroke-width="4.5" stroke-linecap="round" stroke-dasharray="${ringC.toFixed(1)}" stroke-dashoffset="${ringOff.toFixed(1)}" style="transition: stroke-dashoffset 0.35s ease;"></circle>
            </svg>
            <div class="absolute inset-0 flex flex-col items-center justify-center">
              <span class="text-[13px] font-semibold leading-none">${fmt(pct)}٪</span>
              <span class="text-[9px] text-white/80 mt-0.5">${fmt(doneTodayItems)}/${fmt(totalTodayItems)}</span>
            </div>
          </div>
        </div>

        <div class="flex items-center gap-1.5 overflow-x-auto no-scrollbar bg-black/15 p-1 rounded-2xl">
          ${subs.map((s) => `
            <button type="button" data-today-sub="${s.id}" class="hero-seg-btn flex-1 justify-center ${ui.todaySub === s.id ? 'hero-seg-active' : ''}">
              <span>${s.label}</span>
              ${s.count ? `<span class="text-[10px] opacity-75">${fmt(s.count)}</span>` : ''}
            </button>
          `).join('')}
        </div>
      </section>
    `;

    if (ui.todaySub === 'classes') return heroHeader + renderClassesSection();
    if (ui.todaySub === 'month') return heroHeader + renderMonthlyCalendarSection();
    if (ui.todaySub === 'review') return heroHeader + renderWeeklyReviewSection();

    return heroHeader + `
      <!-- 1. DAILY ROUTINES (WARM SOFT CARD) -->
      <section class="card-clean rounded-[24px] p-4 sm:p-5 space-y-3.5">
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-2.5">
            <span class="w-8 h-8 rounded-2xl bg-brand-50 text-brand-700 flex items-center justify-center shrink-0">
              <i data-lucide="repeat" class="w-4 h-4"></i>
            </span>
            <div>
              <h3 class="text-[14px] font-semibold text-ink leading-tight">روتین‌های امروز</h3>
              <span class="text-[11px] text-muted">${todayRoutines.length ? `${fmt(doneRoutinesCount)} از ${fmt(todayRoutines.length)} انجام‌شده` : 'عادت‌ها و یادآورهای روزانه'}</span>
            </div>
          </div>
          <div class="flex items-center gap-1.5">
            ${allRoutines.length > todayRoutines.length ? `<button type="button" id="toggleAllRoutinesBtn" class="h-8 px-2.5 rounded-xl bg-subtle text-muted hover:text-ink text-[11px] font-medium transition-colors">${ui.showAllRoutines ? 'فقط امروز' : `همه (${fmt(allRoutines.length)})`}</button>` : ''}
            <button type="button" data-open-modal="routine" class="h-8 px-3 rounded-xl bg-brand-50 text-brand-700 hover:bg-brand-100 text-[12px] font-medium transition-colors">+ روتین</button>
          </div>
        </div>
        ${(ui.showAllRoutines ? allRoutines : todayRoutines).length ? `
          <div class="space-y-2">
            ${(ui.showAllRoutines ? allRoutines : todayRoutines).map((r) => {
              const isTodayRt = isRoutineForDate(r, meta);
              const done = isRoutineDoneOn(r.id, meta.dateKey);
              return `
                <div class="p-3 rounded-2xl transition-colors flex items-center justify-between gap-3 ${done ? 'bg-brand-50/55' : 'bg-subtle/55 hover:bg-subtle/80'}">
                  <div class="flex items-center gap-3 min-w-0 flex-1">
                    <button type="button" data-toggle-routine="${r.id}" aria-label="تیک روتین" class="w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${done ? 'bg-brand-600 border-brand-600 text-white' : 'border-brand-600/45 bg-surface hover:border-brand-600'}">
                      ${done ? '<i data-lucide="check" class="w-3.5 h-3.5"></i>' : ''}
                    </button>
                    <div class="min-w-0 flex-1">
                      <div class="text-[13px] font-medium text-ink truncate ${done ? 'line-through text-muted' : ''}">${esc(r.title)}</div>
                      <div class="flex items-center gap-2 flex-wrap mt-1 text-[11px] text-muted">
                        <span class="px-2 py-0.5 rounded-full text-[10px] font-medium ${periodChipCls(r.period || 'صبح')}">${esc(r.period || 'صبح')}</span>
                        ${(() => { const st = getRoutineStreak(r); return st > 0 ? `<span class="px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 text-amber-700">${fmt(st)} روز پیوسته</span>` : ''; })()}
                        ${r.time ? `<span dir="ltr" class="inline-flex items-center gap-1 ${r.reminder ? 'text-brand-700 font-medium' : ''}">${r.reminder ? '<i data-lucide="bell" class="w-3 h-3"></i>' : ''}${esc(r.time)}</span>` : ''}
                        ${(r.repeat && r.repeat !== 'daily') ? `<span class="px-2 py-0.5 rounded-full text-[10px] font-medium bg-surface text-ink">${routineRepeatLabel(r)}</span>` : ''}${!isTodayRt ? '<span class="text-[10px] text-muted">(روز دیگر)</span>' : ''}
                      </div>
                    </div>
                  </div>
                  <div class="flex items-center gap-0.5 shrink-0">
                    <button type="button" data-edit-item="routine:${r.id}" title="ویرایش" class="w-8 h-8 rounded-xl text-muted hover:text-ink hover:bg-surface flex items-center justify-center transition-colors"><i data-lucide="pencil" class="w-3.5 h-3.5"></i></button>
                    <button type="button" data-delete-item="routines:${r.id}" title="حذف" class="w-8 h-8 rounded-xl text-muted hover:text-rose-600 hover:bg-surface flex items-center justify-center transition-colors"><i data-lucide="trash-2" class="w-3.5 h-3.5"></i></button>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        ` : `
          <div class="py-5 text-center text-[12px] text-muted bg-subtle/40 rounded-2xl">
            ${allRoutines.length ? 'امروز روتینی برنامه‌ریزی نشده است.' : 'روتین‌های تکراری روزانه را از «+ روتین» اضافه کنید.'}
          </div>
        `}
      </section>

      <!-- 2. TIMELINE (COLOR-CODED SOFT BLOCKS) -->
      <section class="card-clean rounded-[24px] p-4 sm:p-5 space-y-3.5">
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-2.5">
            <span class="w-8 h-8 rounded-2xl bg-indigo-50 text-indigo-700 flex items-center justify-center shrink-0">
              <i data-lucide="clock" class="w-4 h-4"></i>
            </span>
            <div>
              <h3 class="text-[14px] font-semibold text-ink leading-tight">برنامه زمانی ${WEEKDAYS_FA[meta.faWeekdayIndex]}</h3>
              <span class="text-[11px] text-muted">کلاس‌ها و زمان‌های مشخص امروز</span>
            </div>
          </div>
          <button type="button" data-open-modal="timedTask" class="h-8 px-3 rounded-xl bg-subtle text-ink hover:bg-subtle/80 text-[12px] font-medium transition-colors">+ برنامه زمانی</button>
        </div>
        ${timeline.length ? `
          <div class="space-y-2.5">
            ${timeline.map((b) => `
              <div class="flex items-stretch gap-3">
                <div dir="ltr" class="w-14 shrink-0 py-2 rounded-2xl bg-subtle/60 flex flex-col items-center justify-center">
                  <span class="text-[12px] font-semibold text-ink leading-tight">${esc(b.time)}</span>
                  ${b.endTime ? `<span class="text-[10px] text-muted">${esc(b.endTime)}</span>` : ''}
                </div>
                <div class="flex-1 min-w-0 p-3 rounded-2xl ${b.cls} ${b.done ? 'opacity-60' : ''} flex items-center justify-between gap-2">
                  <div class="flex items-center gap-2.5 min-w-0 flex-1">
                    ${b.kind === 'task' && b.id ? `
                      <button type="button" data-toggle-ptask="${b.id}" aria-label="انجام کار" class="w-5 h-5 rounded-full border-2 shrink-0 flex items-center justify-center transition-colors ${b.done ? 'bg-brand-600 border-brand-600 text-white' : 'border-indigo-400 bg-surface hover:border-brand-600'}">
                        ${b.done ? '<i data-lucide="check" class="w-3 h-3"></i>' : ''}
                      </button>
                    ` : ''}
                    <div class="min-w-0">
                      <div class="text-[13px] font-medium text-ink truncate ${b.done ? 'line-through text-muted' : ''}">${esc(b.title)}</div>
                      <div class="text-[11px] text-muted mt-0.5 truncate">${esc(b.sub)}</div>
                    </div>
                  </div>
                  <div class="flex items-center gap-1 shrink-0">
                    <span class="text-[10px] font-medium px-2 py-0.5 rounded-full bg-white/85 text-ink">${b.badge}</span>
                    ${b.id ? `<button type="button" data-edit-item="${b.kind}:${b.id}" title="ویرایش" class="w-7 h-7 rounded-xl text-muted hover:text-ink hover:bg-white/80 flex items-center justify-center transition-colors"><i data-lucide="pencil" class="w-3.5 h-3.5"></i></button>` : ''}
                  </div>
                </div>
              </div>
            `).join('')}
          </div>
        ` : `
          <div class="py-5 text-center text-[12px] text-muted bg-subtle/40 rounded-2xl">
            امروز کلاس یا برنامه ساعت‌داری ندارید.
          </div>
        `}
      </section>

      <!-- 3. TODAY'S UNTIMED TASKS -->
      <section class="card-clean rounded-[24px] p-4 sm:p-5 space-y-3.5">
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-2.5">
            <span class="w-8 h-8 rounded-2xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
              <i data-lucide="check-circle-2" class="w-4 h-4"></i>
            </span>
            <div>
              <h3 class="text-[14px] font-semibold text-ink leading-tight">کارهای امروز</h3>
              <span class="text-[11px] text-muted">${todayUntimedTasks.length ? `${fmt(todayUntimedTasks.filter((t) => !t.done).length)} کار در انتظار` : 'کارهای بدون ساعت مشخص'}</span>
            </div>
          </div>
          <button type="button" data-open-modal="task" class="h-8 px-3 rounded-xl bg-subtle text-ink hover:bg-subtle/80 text-[12px] font-medium transition-colors">+ کار</button>
        </div>
        ${todayUntimedTasks.length ? `
          <div class="space-y-2">
            ${todayUntimedTasks.map((t) => `
              <div class="p-3 rounded-2xl transition-colors flex items-center justify-between gap-2.5 ${t.done ? 'bg-brand-50/45' : 'bg-subtle/55 hover:bg-subtle/80'}">
                <button type="button" data-toggle-ptask="${t.id}" class="flex items-center gap-3 min-w-0 flex-1 text-right">
                  <span class="w-6 h-6 rounded-full border-2 shrink-0 flex items-center justify-center transition-colors ${t.done ? 'bg-brand-600 border-brand-600 text-white' : 'border-amber-500/55 bg-surface hover:border-brand-600'}">
                    ${t.done ? '<i data-lucide="check" class="w-3.5 h-3.5"></i>' : ''}
                  </span>
                  <div class="min-w-0">
                    <div class="text-[13px] font-medium truncate ${t.done ? 'line-through text-muted' : 'text-ink'}">${esc(t.title)}</div>
                    ${(t.sourceLabel || (t.dueDateKey && t.dueDateKey < meta.dateKey)) ? `
                      <div class="flex items-center gap-2 text-[11px] text-muted mt-0.5">
                        ${t.dueDateKey && t.dueDateKey < meta.dateKey ? `<span class="text-rose-600">معوق از ${formatJalaliKey(t.dueDateKey)}</span>` : ''}
                        ${t.sourceLabel ? `<span>${esc(t.sourceLabel)}</span>` : ''}
                      </div>
                    ` : ''}
                  </div>
                </button>
                <div class="flex items-center gap-1 shrink-0">
                  ${priorityBadge(t.priority)}
                  <button type="button" data-start-focus="${esc(t.title)}" title="شروع تایمر تمرکز" class="w-8 h-8 rounded-xl text-brand-700 hover:bg-brand-50 flex items-center justify-center transition-colors"><i data-lucide="timer" class="w-3.5 h-3.5"></i></button>
                  <button type="button" data-edit-item="task:${t.id}" title="ویرایش" class="w-8 h-8 rounded-xl text-muted hover:text-ink hover:bg-surface flex items-center justify-center transition-colors"><i data-lucide="pencil" class="w-3.5 h-3.5"></i></button>
                </div>
              </div>
            `).join('')}
          </div>
        ` : `
          <div class="py-5 text-center text-[12px] text-muted bg-subtle/40 rounded-2xl">
            همه کارهای بدون ساعت امروز انجام شده یا ثبت نشده‌اند.
          </div>
        `}
        ${backlogCount > 0 ? `
          <div class="pt-1 flex items-center justify-between text-[12px]">
            <span class="text-muted">${fmt(backlogCount)} کار دیگر در بخش برنامه‌ها</span>
            <button type="button" data-jump="work:tasks" class="text-brand-700 font-medium hover:underline">مشاهده همه</button>
          </div>
        ` : ''}
      </section>
    `;
  }

  function renderMonthlyCalendarSection() {
      const jy = ui.calYear, jm = ui.calMonth;
      const daysInMonth = getJalaliMonthLength(jy, jm);
      const firstKey = jalaliToDateKey(jy, jm, 1);
      const firstOffset = getWeekdayFromDateKey(firstKey); // 0 Sat .. 6 Fri
      const todayKey = getTodayMeta().dateKey;

      let cells = '';
      for (let i = 0; i < firstOffset; i++) {
        cells += `<div class="h-12 rounded-xl"></div>`;
      }
      for (let d = 1; d <= daysInMonth; d++) {
        const dKey = jalaliToDateKey(jy, jm, d);
        const wday = getWeekdayFromDateKey(dKey);
        const hasClass = state.classes.some((c) => Number(c.weekday) === wday);
        const hasTask = state.personalTasks.some((t) => t.dueDateKey === dKey && !t.done);
        const hasOuting = state.outings.some((o) => o.dateKey === dKey);
        const isToday = dKey === todayKey;
        const isSel = dKey === ui.calSelectedKey;

        cells += `
          <button type="button" data-cal-day="${dKey}" class="h-12 rounded-2xl flex flex-col items-center justify-center gap-1 transition-colors border ${
            isSel ? 'bg-brand-600 text-white border-brand-600' : isToday ? 'bg-brand-50 text-brand-700 border-brand-600/40 font-semibold' : 'bg-subtle/40 border-transparent hover:bg-subtle text-ink'
          }">
            <span class="text-[12px] font-bold leading-none">${fmt(d)}</span>
            <span class="flex items-center gap-0.5 h-1.5">
              ${hasClass ? `<span class="w-1.5 h-1.5 rounded-full ${isSel ? 'bg-white' : 'bg-brand-600'}"></span>` : ''}
              ${hasTask ? `<span class="w-1.5 h-1.5 rounded-full ${isSel ? 'bg-white/80' : 'bg-slateIndigo-600'}"></span>` : ''}
              ${hasOuting ? `<span class="w-1.5 h-1.5 rounded-full ${isSel ? 'bg-amber-200' : 'bg-warm-600'}"></span>` : ''}
            </span>
          </button>
        `;
      }

      const selBlocks = getTimelineBlocksForDate(ui.calSelectedKey);
      const selTasksNoTime = state.personalTasks.filter((t) => t.dueDateKey === ui.calSelectedKey && !t.time);

      return `
        <div class="grid grid-cols-1 lg:grid-cols-[1.2fr_1fr] gap-4">
          <section class="card-clean rounded-2xl p-4 space-y-4">
            <div class="flex items-center justify-between">
              <button type="button" data-cal-nav="-1" class="h-9 px-3 rounded-xl bg-subtle text-ink text-[12px] font-bold">ماه قبل</button>
              <h2 class="text-[15px] font-semibold text-ink">${JALALI_MONTHS[jm - 1]} ${fmt(jy)}</h2>
              <button type="button" data-cal-nav="1" class="h-9 px-3 rounded-xl bg-subtle text-ink text-[12px] font-bold">ماه بعد</button>
            </div>
            <div class="grid grid-cols-7 gap-1.5 text-center text-[11px] font-bold text-muted">
              ${WEEKDAYS_SHORT.map((w) => `<div>${w}</div>`).join('')}
            </div>
            <div class="grid grid-cols-7 gap-1.5">${cells}</div>
            <div class="flex items-center gap-3 flex-wrap pt-2 border-t border-line/70 text-[11px] text-muted">
              <span class="flex items-center gap-1"><span class="w-2 h-2 rounded-full bg-brand-600"></span>کلاس</span>
              <span class="flex items-center gap-1"><span class="w-2 h-2 rounded-full bg-slateIndigo-600"></span>کار فردی</span>
              <span class="flex items-center gap-1"><span class="w-2 h-2 rounded-full bg-warm-600"></span>برنامه خانواده</span>
            </div>
          </section>

          <section class="card-clean rounded-2xl p-4 space-y-3">
            <div class="flex items-center justify-between">
              <div>
                <h3 class="text-[14px] font-semibold text-ink">${WEEKDAYS_FA[getWeekdayFromDateKey(ui.calSelectedKey)]}، ${formatJalaliKey(ui.calSelectedKey)}</h3>
                <p class="text-[11px] text-muted mt-0.5">برنامه‌های ثبت‌شده این روز</p>
              </div>
              <button type="button" data-open-modal="task" class="h-8 px-3 rounded-xl bg-brand-50 text-brand-700 text-[11px] font-bold">+ افزودن</button>
            </div>
            <div class="space-y-2">
              ${selBlocks.map((b) => `
                <div class="p-3 rounded-2xl border ${b.cls} flex items-center justify-between gap-2">
                  <div class="min-w-0">
                    <div class="text-[13px] font-bold text-ink truncate">${esc(b.title)}</div>
                    <div class="text-[11px] text-muted">${esc(b.sub)}</div>
                  </div>
                  <span dir="ltr" class="text-[11px] font-semibold shrink-0">${esc(b.time)}</span>
                </div>
              `).join('')}
              ${selTasksNoTime.map((t) => `
                <div class="p-2.5 rounded-2xl bg-subtle/60 border border-line flex items-center justify-between gap-2">
                  <span class="text-[13px] font-semibold ${t.done ? 'line-through text-muted' : 'text-ink'}">${esc(t.title)}</span>
                  ${priorityBadge(t.priority)}
                </div>
              `).join('')}
              ${(!selBlocks.length && !selTasksNoTime.length) ? '<div class="py-8 text-center text-[12px] text-muted bg-subtle/40 rounded-2xl">برای این روز برنامه‌ای ثبت نشده است.</div>' : ''}
            </div>
          </section>
        </div>
      `;
  }

  function renderWeeklyReviewSection() {
    const pDone = state.personalTasks.filter((t) => t.done).length;
    const pOpen = state.personalTasks.filter((t) => !t.done);
    const fDone = state.familyTasks.filter((t) => t.done).length;
    const fOpen = state.familyTasks.filter((t) => !t.done).length;
    const goalPcts = state.goals.map((g) => {
      const ms = g.milestones || [];
      return ms.length ? Math.round((ms.filter((m) => m.done).length / ms.length) * 100) : 0;
    });
    const avgGoal = goalPcts.length ? Math.round(goalPcts.reduce((a, b) => a + b, 0) / goalPcts.length) : 0;
    const weekKey = getCurrentWeekKey();
    const savedNote = (state.weeklyReviews && state.weeklyReviews[weekKey]) || '';

    return `
      <div class="space-y-4">
        <div class="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div class="card-clean rounded-2xl p-4">
            <div class="text-[11px] font-semibold text-muted">کارهای فردی تکمیل‌شده</div>
            <div class="text-[22px] font-semibold text-brand-700 mt-1">${fmt(pDone)} <span class="text-[12px] font-medium text-muted">از ${fmt(state.personalTasks.length)}</span></div>
          </div>
          <div class="card-clean rounded-2xl p-4">
            <div class="text-[11px] font-semibold text-muted">هماهنگی‌های خانواده</div>
            <div class="text-[22px] font-semibold text-warm-700 mt-1">${fmt(fDone)} <span class="text-[12px] font-medium text-muted">انجام‌شده (${fmt(fOpen)} باز)</span></div>
          </div>
          <div class="card-clean rounded-2xl p-4">
            <div class="text-[11px] font-semibold text-muted">میانگین پیشرفت اهداف</div>
            <div class="text-[22px] font-semibold text-slateIndigo-700 mt-1">${fmt(avgGoal)}٪</div>
          </div>
          <div class="card-clean rounded-2xl p-4">
            <div class="text-[11px] font-semibold text-muted">ایده‌ها و یادداشت ذهنی</div>
            <div class="text-[22px] font-semibold text-ink mt-1">${fmt(state.ideas.length + state.mindNotes.length)}</div>
          </div>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <section class="card-clean rounded-2xl p-4 space-y-3">
            <div class="flex items-center justify-between gap-2">
              <h2 class="text-[14px] font-semibold text-ink">کارهای جامانده و باز (${fmt(pOpen.length)})</h2>
              ${pOpen.length ? `<button type="button" id="moveOpenToTodayBtn" class="h-8 px-3 rounded-xl bg-brand-50 text-brand-700 hover:bg-brand-100 text-[11px] font-bold">انتقال همه به امروز</button>` : ''}
            </div>
            <div class="space-y-2">
              ${pOpen.length ? pOpen.map((t) => `
                <div class="p-2.5 rounded-2xl bg-subtle/50 border border-line/70 flex items-center justify-between gap-2">
                  <button type="button" data-toggle-ptask="${t.id}" class="flex items-center gap-2 min-w-0 flex-1 text-right">
                    <span class="w-4 h-4 rounded-md border-2 border-brand-600/60 shrink-0"></span>
                    <span class="text-[13px] font-semibold text-ink truncate">${esc(t.title)}</span>
                  </button>
                  ${priorityBadge(t.priority)}
                </div>
              `).join('') : '<div class="py-6 text-center text-[12px] text-muted">عالی! کار جامانده‌ای ندارید.</div>'}
            </div>
          </section>

          <section class="card-clean rounded-2xl p-4 space-y-3">
            <div>
              <h2 class="text-[14px] font-semibold text-ink">یادداشت جمع‌بندی این هفته</h2>
              <p class="text-[11px] text-muted mt-0.5">هفته شروع‌شده از ${formatJalaliKey(weekKey)} — چه چیزی خوب پیش رفت و تمرکز هفته بعد چیست؟</p>
            </div>
            <form id="weeklyReviewForm" class="space-y-2.5">
              <textarea id="weeklyReviewInput" rows="4" placeholder="مثلاً: این هفته نظم کلاس‌ها عالی بود، هفته بعد روی تکمیل پیش‌نویس مقاله و برنامه آخر هفته خانواده تمرکز می‌کنم..." class="w-full bg-subtle/60 border border-line rounded-2xl p-3 text-[13px] text-ink focus:outline-none focus:bg-surface">${esc(savedNote)}</textarea>
              <button type="submit" class="h-9 px-4 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-[12px] font-medium">ذخیره جمع‌بندی هفته</button>
            </form>
          </section>
        </div>

        <!-- 30-DAY ROUTINE & FOCUS HEATMAP -->
        <section class="card-clean rounded-[24px] p-4 sm:p-5 space-y-3">
          <div class="flex items-center justify-between gap-2 flex-wrap">
            <div>
              <h2 class="text-[14px] font-semibold text-ink">نقشه تداوم ۳۰ روز اخیر</h2>
              <p class="text-[11px] text-muted mt-0.5">شدت رنگ هر خانه نشان‌دهنده انجام روتین‌ها و دقایق تمرکز در آن روز است</p>
            </div>
            <span class="text-[11px] font-medium px-2.5 py-1 rounded-full bg-brand-50 text-brand-700">تمرکز ۷ روز اخیر: ${fmt(Array.from({ length: 7 }, (_, i) => getFocusMinutesOn(getOffsetDateKey(-i))).reduce((a, b) => a + b, 0))} دقیقه</span>
          </div>
          <div class="grid grid-cols-10 sm:grid-cols-15 gap-1.5">
            ${Array.from({ length: 30 }, (_, idx) => {
              const dk = getOffsetDateKey(idx - 29);
              const checks = (state.routineLogs && state.routineLogs[dk]) ? Object.values(state.routineLogs[dk]).filter(Boolean).length : 0;
              const fmin = getFocusMinutesOn(dk);
              const score = checks + (fmin >= 25 ? 2 : fmin > 0 ? 1 : 0);
              const lvl = score === 0 ? 0 : score === 1 ? 1 : score === 2 ? 2 : score <= 4 ? 3 : 4;
              return `<div title="${formatJalaliKey(dk)} — ${fmt(checks)} روتین، ${fmt(fmin)} دقیقه تمرکز" class="aspect-square rounded-lg hm-${lvl} transition-colors"></div>`;
            }).join('')}
          </div>
        </section>

        <!-- MONTHLY JALALI REPORT & EXPORT (OBSIDIAN MARKDOWN / PRINT PDF) -->
        <section class="card-clean rounded-[24px] p-4 sm:p-5 space-y-3">
          <div class="flex items-center justify-between gap-2 flex-wrap">
            <div>
              <h2 class="text-[14px] font-semibold text-ink">گزارش ماهانه ${JALALI_MONTHS[getTodayMeta().j.jm - 1]} ${fmt(getTodayMeta().j.jy)}</h2>
              <p class="text-[11px] text-muted mt-0.5">خروجی مرتب برای بایگانی شخصی، Obsidian یا ذخیره PDF</p>
            </div>
            <div class="flex items-center gap-2">
              <button type="button" id="exportMonthlyMdBtn" class="h-9 px-3.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-[12px] font-medium inline-flex items-center gap-1.5 transition-colors">
                <i data-lucide="file-text" class="w-3.5 h-3.5"></i>
                <span>دانلود Markdown</span>
              </button>
              <button type="button" id="printReportBtn" class="h-9 px-3.5 rounded-xl bg-subtle text-ink hover:bg-subtle/80 text-[12px] font-medium inline-flex items-center gap-1.5 transition-colors">
                <i data-lucide="printer" class="w-3.5 h-3.5"></i>
                <span>چاپ / PDF</span>
              </button>
            </div>
          </div>
        </section>
      </div>
    `;
  }

  function renderClassesSection() {
    const dayClasses = state.classes
      .filter((c) => Number(c.weekday) === ui.selectedClassDay)
      .sort((a, b) => (a.startTime || '').localeCompare(b.startTime || ''));

    return `
        <div class="card-clean rounded-2xl p-4 space-y-4">
          <div class="flex items-center justify-between gap-2 flex-wrap">
            <h2 class="text-[15px] font-semibold text-ink">برنامه هفتگی کلاس‌ها و جلسات</h2>
            <div class="flex items-center gap-2">
              <button type="button" id="exportClassesIcsBtn" class="h-9 px-3 rounded-xl bg-subtle text-ink hover:bg-line text-[11px] font-bold">خروجی تقویم (.ics)</button>
              <button type="button" data-open-modal="class" class="h-9 px-3.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-[12px] font-bold">+ افزودن کلاس</button>
            </div>
          </div>
          <div class="grid grid-cols-7 gap-1.5">
            ${WEEKDAYS_FA.map((day, idx) => {
              const cnt = state.classes.filter((c) => Number(c.weekday) === idx).length;
              const active = ui.selectedClassDay === idx;
              return `
                <button type="button" data-class-day="${idx}" class="py-2 px-1 rounded-2xl flex flex-col items-center gap-1 transition-colors ${
                  active ? 'bg-brand-600 text-white' : 'bg-subtle/70 text-ink hover:bg-subtle'
                }">
                  <span class="text-[11px] font-bold truncate max-w-full">${day}</span>
                  <span class="text-[10px] ${active ? 'text-white/85' : 'text-muted'}">${cnt ? fmt(cnt) + ' کلاس' : 'آزاد'}</span>
                </button>
              `;
            }).join('')}
          </div>
          <div class="space-y-2.5">
            ${dayClasses.length ? dayClasses.map((c) => `
              <div class="p-3.5 rounded-2xl bg-subtle/50 border border-line flex items-start justify-between gap-3">
                <div class="space-y-1 min-w-0">
                  <div class="flex items-center gap-1.5 flex-wrap">
                    <span class="text-[14px] font-bold text-ink">${esc(c.title)}</span>
                    ${c.reminder ? '<span class="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-brand-50 text-brand-700">یادآور فعال</span>' : ''}
                  </div>
                  <div class="flex flex-wrap items-center gap-2 text-[12px] text-muted">
                    <span dir="ltr" class="font-bold text-brand-700">${esc(c.startTime)} تا ${esc(c.endTime)}</span>
                    ${c.location ? `<span>· ${esc(c.location)}</span>` : ''}
                  </div>
                  ${c.note ? `<p class="text-[12px] text-muted pt-0.5">${esc(c.note)}</p>` : ''}
                </div>
                <div class="flex items-center gap-1 shrink-0">
                  <button type="button" data-edit-item="class:${c.id}" aria-label="ویرایش" class="w-8 h-8 rounded-xl bg-surface border border-line text-muted hover:text-ink flex items-center justify-center"><i data-lucide="pencil" class="w-3.5 h-3.5"></i></button>
                  <button type="button" data-delete-item="classes:${c.id}" aria-label="حذف" class="w-8 h-8 rounded-xl bg-surface border border-line text-muted hover:text-rose-600 flex items-center justify-center"><i data-lucide="trash-2" class="w-3.5 h-3.5"></i></button>
                </div>
              </div>
            `).join('') : `
              <div class="py-8 text-center text-[13px] text-muted bg-subtle/40 rounded-2xl">برای روز ${WEEKDAYS_FA[ui.selectedClassDay]} کلاسی ثبت نشده است.</div>
            `}
          </div>
        </div>
      `;
  }

  // --- Pillar 2: Tasks, Goals, Projects & Ideas ---
  function renderWorkTab() {
    const subs = [
      { id: 'tasks', label: 'کارهای فردی', count: state.personalTasks.filter((t) => !t.done).length },
      { id: 'goals', label: 'اهداف', count: state.goals.length },
      { id: 'projects', label: 'پروژه‌ها', count: state.projects.length },
      { id: 'ideas', label: 'بانک ایده‌ها', count: state.ideas.length }
    ];
    const subBar = `<div>${renderSegBar('data-work-sub', subs, ui.workSub)}</div>`;

    if (ui.workSub === 'tasks') {
      const list = state.personalTasks.filter((t) => {
        if (ui.taskFilter === 'active') return !t.done;
        if (ui.taskFilter === 'done') return t.done;
        return true;
      });
      return subBar + `
        <div class="card-clean rounded-2xl p-4 space-y-4">
          <div class="flex items-center justify-between gap-2 flex-wrap">
            <div class="flex items-center gap-1.5">
              ${[['all', 'همه'], ['active', 'در انتظار'], ['done', 'انجام‌شده']].map(([fid, flabel]) => `
                <button type="button" data-task-filter="${fid}" class="h-8 px-3 rounded-xl text-[12px] font-bold ${
                  ui.taskFilter === fid ? 'bg-brand-50 text-brand-700' : 'text-muted hover:bg-subtle'
                }">${flabel}</button>
              `).join('')}
            </div>
            <button type="button" data-open-modal="task" class="h-9 px-3.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-[12px] font-bold">+ کار جدید</button>
          </div>
          <div class="space-y-2">
            ${list.length ? list.map((t) => `
              <div class="p-3 rounded-2xl border ${t.done ? 'bg-subtle/30 border-line/60 opacity-75' : 'bg-surface border-line'} flex items-center justify-between gap-3">
                <button type="button" data-toggle-ptask="${t.id}" class="flex items-center gap-3 min-w-0 flex-1 text-right">
                  <span class="w-5 h-5 rounded-lg border-2 flex items-center justify-center shrink-0 ${
                    t.done ? 'bg-brand-600 border-brand-600 text-white' : 'border-brand-600/60'
                  }">${t.done ? '<i data-lucide="check" class="w-3.5 h-3.5"></i>' : ''}</span>
                  <div class="min-w-0">
                    <div class="text-[13px] font-bold ${t.done ? 'line-through text-muted' : 'text-ink'}">${esc(t.title)}</div>
                    <div class="flex items-center gap-2 flex-wrap text-[11px] text-muted mt-0.5">
                      ${t.dueDateKey ? `<span>${formatJalaliKey(t.dueDateKey)}</span>` : ''}
                      ${t.time ? `<span dir="ltr" class="font-bold text-brand-700">${esc(t.time)}</span>` : ''}
                      ${t.sourceLabel ? `<span class="text-slateIndigo-700 font-semibold">${esc(t.sourceLabel)}</span>` : ''}
                    </div>
                  </div>
                </button>
                <div class="flex items-center gap-1.5 shrink-0">
                  ${!t.done && t.dueDateKey !== getTodayMeta().dateKey ? `<button type="button" data-schedule-today="${t.id}" class="h-7 px-2 rounded-lg text-[11px] font-medium bg-brand-50 text-brand-700 hover:bg-brand-100 transition-colors">امروز</button>` : ''}
                  ${priorityBadge(t.priority)}
                  <button type="button" data-edit-item="task:${t.id}" title="ویرایش" class="w-7 h-7 rounded-lg text-muted hover:text-ink hover:bg-subtle flex items-center justify-center transition-colors"><i data-lucide="pencil" class="w-3.5 h-3.5"></i></button>
                  <button type="button" data-delete-item="personalTasks:${t.id}" aria-label="حذف" class="w-7 h-7 rounded-lg text-muted hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center transition-colors"><i data-lucide="trash-2" class="w-3.5 h-3.5"></i></button>
                </div>
              </div>
            `).join('') : '<div class="py-8 text-center text-[13px] text-muted">موردی در این فیلتر وجود ندارد.</div>'}
          </div>
        </div>
      `;
    }

    if (ui.workSub === 'projects') return subBar + renderProjectsSection();
    if (ui.workSub === 'ideas') return subBar + renderIdeasSection();

    // Goals with "Send to Today" button on every milestone
    return subBar + `
      <div class="space-y-3">
        <div class="flex items-center justify-between">
          <h2 class="text-[15px] font-semibold text-ink">اهداف و گام‌های پیشرفت</h2>
          <button type="button" data-open-modal="goal" class="h-9 px-3.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-[12px] font-bold">+ هدف جدید</button>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          ${state.goals.length ? state.goals.map((g) => {
            const ms = g.milestones || [];
            const doneCount = ms.filter((m) => m.done).length;
            const pct = ms.length ? Math.round((doneCount / ms.length) * 100) : 0;
            return `
              <article class="card-clean rounded-2xl p-4 space-y-3">
                <div class="flex items-start justify-between gap-2">
                  <div>
                    <div class="flex items-center gap-1.5 flex-wrap">
                      <span class="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-brand-50 text-brand-700">${esc(g.horizon)}</span>
                      ${g.targetDate ? `<span class="text-[11px] text-muted">افق: ${esc(g.targetDate)}</span>` : ''}
                      ${(() => {
                        const linked = state.projects.filter((p) => p.goalId === g.id).length;
                        return linked ? `<span class="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-slateIndigo-50 text-slateIndigo-700">${fmt(linked)} پروژه متصل</span>` : '';
                      })()}
                    </div>
                    <h3 class="text-[15px] font-semibold text-ink mt-1.5">${esc(g.title)}</h3>
                  </div>
                  <button type="button" data-edit-item="goal:${g.id}" title="ویرایش" class="w-8 h-8 rounded-xl text-muted hover:text-ink hover:bg-subtle flex items-center justify-center transition-colors"><i data-lucide="pencil" class="w-3.5 h-3.5"></i></button>
                  <button type="button" data-delete-item="goals:${g.id}" aria-label="حذف هدف" class="w-8 h-8 rounded-xl text-muted hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center"><i data-lucide="trash-2" class="w-4 h-4"></i></button>
                </div>
                <div class="space-y-1">
                  <div class="flex items-center justify-between text-[11px]">
                    <span class="text-muted">${fmt(doneCount)} از ${fmt(ms.length)} گام تکمیل شده</span>
                    <span class="font-semibold text-brand-700">${fmt(pct)}٪</span>
                  </div>
                  <div class="h-2 rounded-full bg-subtle overflow-hidden">
                    <div class="h-full rounded-full bg-brand-600 transition-all" style="width:${pct}%"></div>
                  </div>
                </div>
                <div class="space-y-1.5">
                  ${ms.map((m) => {
                    const ref = `goal:${g.id}:${m.id}`;
                    const inToday = isLinkedToToday(ref);
                    return `
                      <div class="p-2 rounded-xl bg-subtle/50 flex items-center justify-between gap-2">
                        <button type="button" data-toggle-milestone="${g.id}:${m.id}" class="flex items-center gap-2 min-w-0 flex-1 text-right">
                          <span class="w-4 h-4 rounded-md border flex items-center justify-center shrink-0 ${m.done ? 'bg-brand-600 border-brand-600 text-white' : 'border-muted/50'}">${m.done ? '<i data-lucide="check" class="w-3 h-3"></i>' : ''}</span>
                          <span class="text-[12px] ${m.done ? 'line-through text-muted' : 'text-ink font-medium'}">${esc(m.text)}</span>
                        </button>
                        ${!m.done ? `<button type="button" data-send-today="${ref}" data-send-title="${esc(m.text)}" data-send-source="هدف: ${esc(g.title)}" class="text-[10px] font-bold px-2 py-1 rounded-lg shrink-0 ${inToday ? 'bg-emerald-50 text-emerald-700' : 'bg-surface border border-line text-brand-700 hover:bg-brand-50'}">${inToday ? 'در امروز ✓' : 'ارسال به امروز'}</button>` : ''}
                      </div>
                    `;
                  }).join('')}
                </div>
                <form data-add-milestone-form="${g.id}" class="flex gap-1.5 pt-1">
                  <input type="text" required placeholder="افزودن گام جدید..." class="flex-1 h-9 bg-subtle/70 border border-line rounded-xl px-3 text-[12px] focus:outline-none focus:bg-surface" />
                  <button type="submit" class="h-9 px-3 rounded-xl bg-brand-50 text-brand-700 hover:bg-brand-100 text-[12px] font-bold">افزودن</button>
                </form>
              </article>
            `;
          }).join('') : '<div class="md:col-span-2 card-clean rounded-2xl py-10 text-center text-[13px] text-muted">هنوز هدفی ثبت نشده است.</div>'}
        </div>
      </div>
    `;
  }

  // --- Tab 4: Family Space ---
  function renderFamilyTab() {
    const curYm = getCurrentJalaliMonthKey();
    const bills = state.bills || [];
    const unpaidBillsCount = bills.filter((b) => !isBillPaidForMonth(b, curYm)).length;
    const subs = [
      { id: 'shopping', label: 'لیست خرید', count: state.shopping.filter((s) => !s.done).length },
      { id: 'outings', label: 'برنامه‌های بیرون', count: state.outings.filter((o) => !o.done).length },
      { id: 'familyTasks', label: 'کارهای جمعی', count: state.familyTasks.filter((t) => !t.done).length },
      { id: 'bills', label: 'موعدها و مالی', count: unpaidBillsCount }
    ];

    const subBar = `<div>${renderSegBar('data-family-sub', subs, ui.familySub)}</div>`;

    if (ui.familySub === 'bills') {
      const mName = JALALI_MONTHS[getTodayMeta().j.jm - 1];
      const sortedBills = bills.slice().sort((a, b) => (Number(a.dayOfMonth) || 1) - (Number(b.dayOfMonth) || 1));
      const paidCnt = sortedBills.filter((b) => isBillPaidForMonth(b, curYm)).length;
      return subBar + `
        <div class="card-clean rounded-[24px] p-4 sm:p-5 space-y-4">
          <div class="flex items-center justify-between gap-2 flex-wrap">
            <div>
              <h2 class="text-[14px] font-semibold text-ink">موعدها، قبوض و اشتراک‌های ${mName}</h2>
              <p class="text-[11px] text-muted mt-0.5">${fmt(paidCnt)} از ${fmt(sortedBills.length)} مورد این ماه پرداخت‌شده (هر ماه شمسی خودکار ریست می‌شود)</p>
            </div>
            <button type="button" data-open-modal="bill" class="h-9 px-3.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-[12px] font-medium">+ موعد جدید</button>
          </div>
          ${sortedBills.length ? `
            <div class="space-y-2">
              ${sortedBills.map((b) => {
                const paid = isBillPaidForMonth(b, curYm);
                return `
                  <div class="p-3 rounded-2xl flex items-center justify-between gap-3 ${paid ? 'bg-brand-50/50' : 'bg-subtle/55'}">
                    <button type="button" data-toggle-bill="${b.id}" class="flex items-center gap-3 min-w-0 flex-1 text-right">
                      <span class="w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${paid ? 'bg-brand-600 border-brand-600 text-white' : 'border-brand-600/45 bg-surface'}">
                        ${paid ? '<i data-lucide="check" class="w-3.5 h-3.5"></i>' : ''}
                      </span>
                      <div class="min-w-0">
                        <div class="text-[13px] font-medium truncate ${paid ? 'line-through text-muted' : 'text-ink'}">${esc(b.title)}</div>
                        <div class="flex items-center gap-2 flex-wrap text-[11px] text-muted mt-0.5">
                          <span class="px-2 py-0.5 rounded-full bg-surface text-ink text-[10px]">${esc(b.category || 'قبض')}</span>
                          <span>روز ${fmt(b.dayOfMonth || 1)} هر ماه</span>
                          ${b.amount ? `<span class="font-semibold text-brand-700">${esc(b.amount)} تومان</span>` : ''}
                        </div>
                      </div>
                    </button>
                    <div class="flex items-center gap-0.5 shrink-0">
                      <button type="button" data-edit-item="bill:${b.id}" title="ویرایش" class="w-8 h-8 rounded-xl text-muted hover:text-ink hover:bg-surface flex items-center justify-center"><i data-lucide="pencil" class="w-3.5 h-3.5"></i></button>
                      <button type="button" data-delete-item="bills:${b.id}" title="حذف" class="w-8 h-8 rounded-xl text-muted hover:text-rose-600 hover:bg-surface flex items-center justify-center"><i data-lucide="trash-2" class="w-3.5 h-3.5"></i></button>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          ` : '<div class="py-8 text-center text-[12px] text-muted">هنوز موعد یا اشتراک ماهانه‌ای ثبت نشده است.</div>'}
        </div>
      `;
    }

    if (ui.familySub === 'shopping') {
      const cats = ['همه', ...SHOPPING_CATS];
      const filtered = state.shopping.filter((s) => ui.shoppingCatFilter === 'همه' || s.category === ui.shoppingCatFilter);
      const doneCount = state.shopping.filter((s) => s.done).length;
      return subBar + `
        <div class="card-clean rounded-2xl p-4 space-y-4">
          <form id="inlineShoppingForm" class="grid grid-cols-1 sm:grid-cols-[1fr_110px_145px_auto] gap-2">
            <input id="inlineShopTitle" type="text" required placeholder="نام قلم خرید (مثلاً نان، برنج، میوه...)" class="h-10 bg-subtle/70 border border-line rounded-xl px-3 text-[13px] focus:outline-none focus:bg-surface" />
            <input id="inlineShopQty" type="text" placeholder="مقدار" class="h-10 bg-subtle/70 border border-line rounded-xl px-3 text-[12px] focus:outline-none focus:bg-surface" />
            <select id="inlineShopCat" class="h-10 bg-subtle/70 border border-line rounded-xl px-2.5 text-[12px] font-semibold text-ink">
              ${SHOPPING_CATS.map((c) => `<option value="${c}">${c}</option>`).join('')}
            </select>
            <button type="submit" class="h-10 px-4 rounded-xl bg-warm-600 hover:bg-warm-700 text-white text-[13px] font-bold">+ افزودن</button>
          </form>

          <div class="flex items-center justify-between gap-2 flex-wrap">
            <div class="flex gap-1.5 overflow-x-auto no-scrollbar">
              ${cats.map((c) => `
                <button type="button" data-shop-cat="${c}" class="h-8 px-3 rounded-xl text-[11px] font-bold shrink-0 ${
                  ui.shoppingCatFilter === c ? 'bg-warm-50 text-warm-700 border border-warm-100' : 'bg-subtle/60 text-muted'
                }">${c}</button>
              `).join('')}
            </div>
            ${doneCount > 0 ? `<button type="button" id="clearDoneShoppingBtn" class="text-[11px] font-bold text-rose-700 hover:underline">پاک‌سازی خریداری‌شده‌ها (${fmt(doneCount)})</button>` : ''}
          </div>

          <div class="space-y-2">
            ${filtered.length ? filtered.map((s) => `
              <div class="p-3 rounded-2xl border ${s.done ? 'bg-subtle/30 border-line/60 opacity-70' : 'bg-surface border-line'} flex items-center justify-between gap-3">
                <button type="button" data-toggle-shop="${s.id}" class="flex items-center gap-3 min-w-0 flex-1 text-right">
                  <span class="w-5 h-5 rounded-lg border-2 flex items-center justify-center shrink-0 ${
                    s.done ? 'bg-warm-600 border-warm-600 text-white' : 'border-warm-600/60'
                  }">${s.done ? '<i data-lucide="check" class="w-3.5 h-3.5"></i>' : ''}</span>
                  <div class="min-w-0">
                    <span class="text-[13px] font-bold ${s.done ? 'line-through text-muted' : 'text-ink'}">${esc(s.title)}</span>
                    ${s.qty ? `<span class="text-[12px] text-muted mr-1.5">(${esc(s.qty)})</span>` : ''}
                  </div>
                </button>
                <div class="flex items-center gap-1.5 shrink-0">
                  <span class="text-[10px] font-semibold px-2 py-0.5 rounded-lg bg-subtle text-muted">${esc(s.category)}</span>
                  <button type="button" data-edit-item="shopping:${s.id}" title="ویرایش" class="w-8 h-8 rounded-xl text-muted hover:text-ink hover:bg-subtle flex items-center justify-center transition-colors"><i data-lucide="pencil" class="w-3.5 h-3.5"></i></button>
                  <button type="button" data-delete-item="shopping:${s.id}" aria-label="حذف" class="w-8 h-8 rounded-xl text-muted hover:text-rose-600 flex items-center justify-center"><i data-lucide="trash-2" class="w-3.5 h-3.5"></i></button>
                </div>
              </div>
            `).join('') : '<div class="py-8 text-center text-[13px] text-muted">لیست خرید در این دسته خالی است.</div>'}
          </div>
        </div>
      `;
    }

    if (ui.familySub === 'outings') {
      return subBar + `
        <div class="space-y-3">
          <div class="flex items-center justify-between">
            <h2 class="text-[15px] font-semibold text-ink">برنامه‌های بیرون، سفرها و دورهمی‌ها</h2>
            <button type="button" data-open-modal="outing" class="h-9 px-3.5 rounded-xl bg-warm-600 hover:bg-warm-700 text-white text-[12px] font-bold">+ برنامه بیرون جدید</button>
          </div>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            ${state.outings.length ? state.outings.map((o) => `
              <article class="card-clean rounded-2xl p-4 space-y-3 ${o.done ? 'opacity-75' : ''}">
                <div class="flex items-start justify-between gap-2">
                  <div>
                    <h3 class="text-[15px] font-semibold text-ink ${o.done ? 'line-through text-muted' : ''}">${esc(o.title)}</h3>
                    <div class="flex flex-wrap gap-2 text-[12px] text-muted mt-1">
                      ${o.dateKey ? `<span class="font-bold text-warm-700">${formatJalaliKey(o.dateKey)}${o.time ? ' · ' + esc(o.time) : ''}</span>` : (o.dateJalali ? `<span class="font-bold text-warm-700">${esc(o.dateJalali)}</span>` : '')}
                      ${o.location ? `<span>· ${esc(o.location)}</span>` : ''}
                      ${o.companions ? `<span>· ${esc(o.companions)}</span>` : ''}
                    </div>
                  </div>
                  <div class="flex items-center gap-1 shrink-0">
                    <button type="button" data-toggle-outing="${o.id}" class="h-8 px-2.5 rounded-xl text-[11px] font-bold ${o.done ? 'bg-emerald-50 text-emerald-700' : 'bg-warm-50 text-warm-700'}">${o.done ? 'انجام شد ✓' : 'تکمیل'}</button>
                    <button type="button" data-edit-item="outing:${o.id}" title="ویرایش" class="w-8 h-8 rounded-xl text-muted hover:text-ink hover:bg-subtle flex items-center justify-center transition-colors"><i data-lucide="pencil" class="w-3.5 h-3.5"></i></button>
                  <button type="button" data-delete-item="outings:${o.id}" aria-label="حذف" class="w-8 h-8 rounded-xl text-muted hover:text-rose-600 flex items-center justify-center"><i data-lucide="trash-2" class="w-3.5 h-3.5"></i></button>
                  </div>
                </div>
                <div class="space-y-1.5">
                  ${(o.checklist || []).map((item) => `
                    <button type="button" data-toggle-outing-check="${o.id}:${item.id}" class="w-full p-2 rounded-xl bg-subtle/50 hover:bg-subtle flex items-center gap-2 text-right">
                      <span class="w-4 h-4 rounded-md border flex items-center justify-center shrink-0 ${item.done ? 'bg-warm-600 border-warm-600 text-white' : 'border-muted/50'}">${item.done ? '<i data-lucide="check" class="w-3 h-3"></i>' : ''}</span>
                      <span class="text-[12px] ${item.done ? 'line-through text-muted' : 'text-ink'}">${esc(item.text)}</span>
                    </button>
                  `).join('')}
                </div>
                <form data-add-outing-check-form="${o.id}" class="flex gap-1.5">
                  <input type="text" required placeholder="افزودن به چک‌لیست وسایل یا هماهنگی..." class="flex-1 h-9 bg-subtle/70 border border-line rounded-xl px-3 text-[12px] focus:outline-none focus:bg-surface" />
                  <button type="submit" class="h-9 px-3 rounded-xl bg-warm-50 text-warm-700 hover:bg-warm-100 text-[12px] font-bold">افزودن</button>
                </form>
              </article>
            `).join('') : '<div class="md:col-span-2 card-clean rounded-2xl py-10 text-center text-[13px] text-muted">برنامه بیرونی ثبت نشده است.</div>'}
          </div>
        </div>
      `;
    }

    return subBar + `
      <div class="card-clean rounded-2xl p-4 space-y-4">
        <div class="flex items-center justify-between">
          <h2 class="text-[15px] font-semibold text-ink">کارها و هماهنگی‌های خانه و خانواده</h2>
          <button type="button" data-open-modal="familyTask" class="h-9 px-3.5 rounded-xl bg-warm-600 hover:bg-warm-700 text-white text-[12px] font-bold">+ کار خانوادگی</button>
        </div>
        <div class="space-y-2">
          ${state.familyTasks.length ? state.familyTasks.map((t) => `
            <div class="p-3 rounded-2xl border ${t.done ? 'bg-subtle/30 border-line/60 opacity-75' : 'bg-surface border-line'} flex items-center justify-between gap-3">
              <button type="button" data-toggle-ftask="${t.id}" class="flex items-center gap-3 min-w-0 flex-1 text-right">
                <span class="w-5 h-5 rounded-lg border-2 flex items-center justify-center shrink-0 ${
                  t.done ? 'bg-warm-600 border-warm-600 text-white' : 'border-warm-600/60'
                }">${t.done ? '<i data-lucide="check" class="w-3.5 h-3.5"></i>' : ''}</span>
                <span class="text-[13px] font-bold ${t.done ? 'line-through text-muted' : 'text-ink'}">${esc(t.title)}</span>
              </button>
              <div class="flex items-center gap-1.5 shrink-0">
                <span class="text-[11px] font-bold px-2.5 py-0.5 rounded-lg bg-warm-50 text-warm-700">${esc(t.assignee || 'مشترک')}</span>
                <button type="button" data-edit-item="familyTask:${t.id}" title="ویرایش" class="w-8 h-8 rounded-xl text-muted hover:text-ink hover:bg-subtle flex items-center justify-center transition-colors"><i data-lucide="pencil" class="w-3.5 h-3.5"></i></button>
                  <button type="button" data-delete-item="familyTasks:${t.id}" aria-label="حذف" class="w-8 h-8 rounded-xl text-muted hover:text-rose-600 flex items-center justify-center"><i data-lucide="trash-2" class="w-3.5 h-3.5"></i></button>
              </div>
            </div>
          `).join('') : '<div class="py-8 text-center text-[13px] text-muted">کار خانوادگی ثبت نشده است.</div>'}
        </div>
      </div>
    `;
  }

  function renderProjectsSection() {
    const list = state.projects.filter((p) => ui.projectStatusFilter === 'all' || p.status === ui.projectStatusFilter);
    return `
        <div class="space-y-3">
          <div class="flex items-center justify-between gap-2 flex-wrap">
            <div class="flex items-center gap-1.5">
              ${[['all', 'همه'], ['planning', 'برنامه‌ریزی'], ['active', 'در حال اجرا'], ['done', 'تکمیل‌شده']].map(([st, lbl]) => `
                <button type="button" data-proj-filter="${st}" class="h-8 px-3 rounded-xl text-[12px] font-bold ${
                  ui.projectStatusFilter === st ? 'bg-slateIndigo-50 text-slateIndigo-700' : 'text-muted hover:bg-subtle'
                }">${lbl}</button>
              `).join('')}
            </div>
            <button type="button" data-open-modal="project" class="h-9 px-3.5 rounded-xl bg-slateIndigo-600 hover:bg-slateIndigo-700 text-white text-[12px] font-bold">+ پروژه جدید</button>
          </div>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            ${list.length ? list.map((p) => {
              const tasks = p.tasks || [];
              const doneCount = tasks.filter((t) => t.done).length;
              const pct = tasks.length ? Math.round((doneCount / tasks.length) * 100) : (p.status === 'done' ? 100 : 0);
              return `
                <article class="card-clean rounded-2xl p-4 space-y-3">
                  <div class="flex items-start justify-between gap-2">
                    <div class="min-w-0">
                      <h3 class="text-[15px] font-semibold text-ink">${esc(p.title)}</h3>
                      <div class="flex items-center gap-2 flex-wrap mt-0.5">
                        ${p.deadline ? `<span class="text-[11px] text-muted">موعد: ${esc(p.deadline)}</span>` : ''}
                        ${(() => {
                          const g = p.goalId ? state.goals.find((x) => x.id === p.goalId) : null;
                          return g ? `<span class="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-brand-50 text-brand-700">هدف: ${esc(g.title)}</span>` : '';
                        })()}
                      </div>
                    </div>
                    <div class="flex items-center gap-1 shrink-0">
                      <select data-proj-status="${p.id}" aria-label="وضعیت پروژه" class="h-8 rounded-xl bg-subtle border border-line px-2 text-[11px] font-bold text-ink">
                        ${PROJECT_STATUSES.map((st) => `<option value="${st.id}"${p.status === st.id ? ' selected' : ''}>${st.label}</option>`).join('')}
                      </select>
                      <button type="button" data-edit-item="project:${p.id}" title="ویرایش" class="w-8 h-8 rounded-xl text-muted hover:text-ink hover:bg-subtle flex items-center justify-center transition-colors"><i data-lucide="pencil" class="w-3.5 h-3.5"></i></button>
                  <button type="button" data-delete-item="projects:${p.id}" aria-label="حذف پروژه" class="w-8 h-8 rounded-xl text-muted hover:text-rose-600 flex items-center justify-center"><i data-lucide="trash-2" class="w-3.5 h-3.5"></i></button>
                    </div>
                  </div>
                  ${p.note ? `<p class="text-[12px] text-muted leading-relaxed">${esc(p.note)}</p>` : ''}
                  <div class="space-y-1">
                    <div class="flex items-center justify-between text-[11px]">
                      <span class="text-muted">${fmt(doneCount)} از ${fmt(tasks.length)} زیرکار</span>
                      <span class="font-semibold text-slateIndigo-700">${fmt(pct)}٪</span>
                    </div>
                    <div class="h-2 rounded-full bg-subtle overflow-hidden">
                      <div class="h-full rounded-full bg-slateIndigo-600 transition-all" style="width:${pct}%"></div>
                    </div>
                  </div>
                  <div class="space-y-1.5">
                    ${tasks.map((t) => {
                      const ref = `proj:${p.id}:${t.id}`;
                      const inToday = isLinkedToToday(ref);
                      return `
                        <div class="p-2 rounded-xl bg-subtle/50 flex items-center justify-between gap-2">
                          <button type="button" data-toggle-proj-task="${p.id}:${t.id}" class="flex items-center gap-2 min-w-0 flex-1 text-right">
                            <span class="w-4 h-4 rounded-md border flex items-center justify-center shrink-0 ${t.done ? 'bg-slateIndigo-600 border-slateIndigo-600 text-white' : 'border-muted/50'}">${t.done ? '<i data-lucide="check" class="w-3 h-3"></i>' : ''}</span>
                            <span class="text-[12px] ${t.done ? 'line-through text-muted' : 'text-ink'}">${esc(t.text)}</span>
                          </button>
                          ${!t.done ? `<button type="button" data-send-today="${ref}" data-send-title="${esc(t.text)}" data-send-source="پروژه: ${esc(p.title)}" class="text-[10px] font-bold px-2 py-1 rounded-lg shrink-0 ${inToday ? 'bg-emerald-50 text-emerald-700' : 'bg-surface border border-line text-slateIndigo-700 hover:bg-slateIndigo-50'}">${inToday ? 'در امروز ✓' : 'ارسال به امروز'}</button>` : ''}
                        </div>
                      `;
                    }).join('')}
                  </div>
                  <form data-add-proj-task-form="${p.id}" class="flex gap-1.5">
                    <input type="text" required placeholder="افزودن زیرکار به پروژه..." class="flex-1 h-9 bg-subtle/70 border border-line rounded-xl px-3 text-[12px] focus:outline-none focus:bg-surface" />
                    <button type="submit" class="h-9 px-3 rounded-xl bg-slateIndigo-50 text-slateIndigo-700 hover:bg-slateIndigo-100 text-[12px] font-bold">افزودن</button>
                  </form>
                </article>
              `;
            }).join('') : '<div class="md:col-span-2 card-clean rounded-2xl py-10 text-center text-[13px] text-muted">پروژه‌ای در این وضعیت ثبت نشده است.</div>'}
          </div>
        </div>
      `;
  }

  function renderIdeasSection() {
    return `
      <div class="space-y-3">
        <div class="flex items-center justify-between">
          <h2 class="text-[15px] font-semibold text-ink">بانک ایده‌ها</h2>
          <button type="button" data-open-modal="idea" class="h-9 px-3.5 rounded-xl bg-slateIndigo-600 hover:bg-slateIndigo-700 text-white text-[12px] font-bold">+ ثبت ایده جدید</button>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          ${state.ideas.length ? state.ideas.map((idea) => {
            const st = IDEA_STAGES.find((s) => s.id === idea.stage) || IDEA_STAGES[0];
            return `
              <article class="card-clean rounded-2xl p-4 space-y-3 flex flex-col justify-between">
                <div class="space-y-2">
                  <div class="flex items-start justify-between gap-2">
                    <h3 class="text-[15px] font-semibold text-ink">${esc(idea.title)}</h3>
                    <span class="text-[10px] font-bold px-2 py-0.5 rounded-lg border shrink-0 ${st.cls}">${st.label}</span>
                  </div>
                  ${idea.domain ? `<div class="text-[11px] font-semibold text-muted">حوزه: ${esc(idea.domain)}</div>` : ''}
                  <p class="text-[13px] text-muted leading-relaxed whitespace-pre-line">${esc(idea.content || '')}</p>
                </div>
                <div class="flex items-center justify-between gap-2 pt-2.5 border-t border-line/70">
                  <button type="button" data-promote-idea="${idea.id}" class="h-8 px-3 rounded-xl bg-slateIndigo-50 text-slateIndigo-700 hover:bg-slateIndigo-100 text-[11px] font-bold flex items-center gap-1.5">
                    <i data-lucide="arrow-up-left" class="w-3.5 h-3.5"></i>
                    <span>تبدیل به پروژه</span>
                  </button>
                  <div class="flex items-center gap-1">
                    <button type="button" data-edit-item="idea:${idea.id}" class="h-8 px-2.5 rounded-xl bg-subtle text-ink text-[11px] font-bold">ویرایش</button>
                    <button type="button" data-delete-item="ideas:${idea.id}" class="h-8 px-2.5 rounded-xl text-rose-700 hover:bg-rose-50 text-[11px] font-bold">حذف</button>
                  </div>
                </div>
              </article>
            `;
          }).join('') : '<div class="md:col-span-2 card-clean rounded-2xl py-10 text-center text-[13px] text-muted">بانک ایده‌ها خالی است. اولین ایده را ثبت کنید!</div>'}
        </div>
      </div>
    `;
  }

  // --- Pillar 3: Mind & Knowledge (Resources/Watchlists + Mind Notes) ---
  function renderMindTab() {
    const resources = state.resources || [];
    const activeResCount = resources.filter((r) => r.status !== 'done').length;
    const subs = [
      { id: 'resources', label: 'فهرست‌ها و منابع', count: activeResCount },
      { id: 'notes', label: 'یادداشت‌ها و تخلیه ذهن', count: state.mindNotes.length }
    ];
    const subBar = `<div>${renderSegBar('data-mind-sub', subs, ui.mindSub)}</div>`;

    if (ui.mindSub === 'resources') {
      const cats = ['همه', ...RESOURCE_CATS];
      const filteredRes = resources.filter((r) => {
        const catOk = ui.resCatFilter === 'همه' || r.category === ui.resCatFilter;
        const stOk = ui.resStatusFilter === 'all' || r.status === ui.resStatusFilter;
        return catOk && stOk;
      });

      return subBar + `
        <div class="card-clean rounded-2xl p-4 space-y-3.5">
          <div class="flex items-center justify-between gap-2">
            <h2 class="text-[14px] font-semibold text-ink">فهرست کتاب، مقاله، فیلم و خرید شخصی</h2>
            <button type="button" data-open-modal="resource" class="text-[12px] font-medium text-brand-700 hover:underline">ثبت با جزئیات کامل</button>
          </div>

          <form id="inlineResourceForm" class="grid grid-cols-1 sm:grid-cols-[1fr_140px_145px_auto] gap-2">
            <input id="inlineResTitle" type="text" required placeholder="نام کتاب، مقاله، فیلم، پادکست یا خرید شخصی..." class="h-10 bg-subtle/70 border border-line rounded-xl px-3 text-[13px] focus:outline-none focus:bg-surface" />
            <input id="inlineResRec" type="text" placeholder="معرفی‌کننده (مثلاً استاد)" class="h-10 bg-subtle/70 border border-line rounded-xl px-3 text-[12px] focus:outline-none focus:bg-surface" />
            <select id="inlineResCat" class="h-10 bg-subtle/70 border border-line rounded-xl px-2.5 text-[12px] font-semibold text-ink">
              ${RESOURCE_CATS.map((c) => `<option value="${c}">${c}</option>`).join('')}
            </select>
            <button type="submit" class="h-10 px-4 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-[13px] font-bold">+ افزودن</button>
          </form>

          <div class="flex items-center justify-between gap-2 flex-wrap">
            <div class="flex gap-1.5 overflow-x-auto no-scrollbar">
              ${cats.map((c) => `
                <button type="button" data-res-cat="${c}" class="h-8 px-3 rounded-xl text-[11px] font-bold shrink-0 ${
                  ui.resCatFilter === c ? 'bg-brand-600 text-white' : 'bg-subtle text-muted hover:text-ink'
                }">${c}</button>
              `).join('')}
            </div>
            <div class="flex items-center gap-1">
              ${[['all', 'همه'], ['queue', 'در صف'], ['active', 'در حال انجام'], ['done', 'تمام‌شده']].map(([st, lbl]) => `
                <button type="button" data-res-status-filter="${st}" class="h-7 px-2.5 rounded-lg text-[11px] font-bold ${
                  ui.resStatusFilter === st ? 'bg-brand-50 text-brand-700' : 'text-muted hover:bg-subtle'
                }">${lbl}</button>
              `).join('')}
            </div>
          </div>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          ${filteredRes.length ? filteredRes.map((r) => `
            <article class="card-clean rounded-2xl p-4 space-y-2.5 flex flex-col justify-between ${r.status === 'done' ? 'opacity-80' : ''}">
              <div class="space-y-2">
                <div class="flex items-start justify-between gap-2">
                  <h3 class="text-[14px] font-semibold text-ink ${r.status === 'done' ? 'line-through text-muted' : ''}">${esc(r.title)}</h3>
                  <span class="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-brand-50 text-brand-700 shrink-0">${esc(r.category)}</span>
                </div>
                <div class="flex items-center gap-2 flex-wrap text-[11px] text-muted">
                  ${r.recommender ? `<span class="font-semibold text-ink/80">منبع/معرفی: ${esc(r.recommender)}</span>` : ''}
                  ${r.link ? (/^https?:\/\//i.test(r.link) ? `<a href="${esc(r.link)}" target="_blank" rel="noopener noreferrer" class="text-brand-700 font-bold hover:underline">مشاهده لینک ↗</a>` : `<span>· ${esc(r.link)}</span>`) : ''}
                </div>
                ${r.note ? `<p class="text-[12px] text-muted leading-relaxed">${esc(r.note)}</p>` : ''}
                ${Number(r.progressTotal) > 0 ? (() => {
                  const cur = Math.min(Number(r.progressTotal), Math.max(0, Number(r.progressCurrent) || 0));
                  const tot = Number(r.progressTotal);
                  const rp = Math.round((cur / tot) * 100);
                  return `
                    <div class="pt-1 space-y-1">
                      <div class="flex items-center justify-between text-[11px]">
                        <span class="text-muted">پیشرفت مطالعه: ${fmt(cur)} از ${fmt(tot)} (${fmt(rp)}٪)</span>
                        ${cur < tot ? `<button type="button" data-res-inc="${r.id}" class="text-[10px] font-semibold px-2 py-0.5 rounded-lg bg-brand-50 text-brand-700 hover:bg-brand-100">+۱۰ واحد</button>` : '<span class="text-emerald-700 font-medium">تکمیل</span>'}
                      </div>
                      <div class="h-1.5 rounded-full bg-subtle overflow-hidden"><div class="h-full rounded-full bg-brand-600" style="width:${rp}%"></div></div>
                    </div>
                  `;
                })() : ''}
                ${(() => {
                  const linkedCnt = state.mindNotes.filter((n) => n.resourceId === r.id).length;
                  return linkedCnt > 0 ? `<button type="button" data-open-res-notes="${r.id}" class="text-[11px] text-brand-700 hover:underline font-medium inline-flex items-center gap-1"><i data-lucide="file-text" class="w-3 h-3"></i><span>${fmt(linkedCnt)} یادداشت متصل در ذهن</span></button>` : '';
                })()}
                ${Array.isArray(r.attachments) && r.attachments.length ? `
                  <div class="pt-1.5 space-y-2">
                    ${r.attachments.some((a) => a && a.isImage) ? `
                      <div class="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
                        ${r.attachments.filter((a) => a && a.isImage).map((a) => `
                          <button type="button" data-view-attach="${r.id}:${a.id}" class="relative w-16 h-16 rounded-xl overflow-hidden border border-line bg-subtle shrink-0 hover:opacity-90 transition-opacity" title="${esc(a.name)}">
                            <img src="${a.dataUrl}" alt="${esc(a.name)}" class="w-full h-full object-cover" />
                          </button>
                        `).join('')}
                      </div>
                    ` : ''}
                    ${r.attachments.some((a) => a && !a.isImage) ? `
                      <div class="flex flex-wrap gap-1.5">
                        ${r.attachments.filter((a) => a && !a.isImage).map((a) => `
                          <button type="button" data-download-attach="${r.id}:${a.id}" class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-subtle hover:bg-brand-50 text-[11px] text-ink hover:text-brand-700 border border-line/70 max-w-full">
                            <i data-lucide="paperclip" class="w-3 h-3 shrink-0"></i>
                            <span class="truncate max-w-[160px]">${esc(a.name)}</span>
                            <span class="text-[10px] text-muted shrink-0">(${formatFileSize(a.size)})</span>
                          </button>
                        `).join('')}
                      </div>
                    ` : ''}
                  </div>
                ` : ''}
              </div>
              <div class="flex items-center justify-between gap-2 pt-2.5 border-t border-line/70 flex-wrap">
                <select data-res-status="${r.id}" aria-label="وضعیت منبع" class="h-8 rounded-xl bg-subtle border border-line px-2 text-[11px] font-bold text-ink">
                  ${RESOURCE_STATUSES.map((st) => `<option value="${st.id}"${r.status === st.id ? ' selected' : ''}>${st.label}</option>`).join('')}
                </select>
                <div class="flex items-center gap-1 flex-wrap">
                  <button type="button" data-start-focus="${esc(r.title)}" title="شروع تایمر مطالعه" class="w-8 h-8 rounded-xl bg-brand-50 text-brand-700 hover:bg-brand-100 flex items-center justify-center"><i data-lucide="timer" class="w-3.5 h-3.5"></i></button>
                  <button type="button" data-res-to-task="${r.id}" title="ساخت کار امروز" class="h-8 px-2 rounded-xl bg-subtle text-ink hover:bg-brand-50 hover:text-brand-700 text-[11px] font-medium">+ کار</button>
                  <button type="button" data-res-to-note="${r.id}" class="h-8 px-2.5 rounded-xl bg-brand-50 text-brand-700 hover:bg-brand-100 text-[11px] font-medium">یادداشت</button>
                  <button type="button" data-edit-item="resource:${r.id}" class="w-8 h-8 rounded-xl bg-subtle text-ink flex items-center justify-center" title="ویرایش"><i data-lucide="pencil" class="w-3.5 h-3.5"></i></button>
                  <button type="button" data-delete-item="resources:${r.id}" aria-label="حذف" class="w-8 h-8 rounded-xl text-muted hover:text-rose-600 flex items-center justify-center"><i data-lucide="trash-2" class="w-3.5 h-3.5"></i></button>
                </div>
              </div>
            </article>
          `).join('') : '<div class="md:col-span-2 card-clean rounded-2xl py-10 text-center text-[13px] text-muted">موردی در این دسته‌بندی ثبت نشده است.</div>'}
        </div>
      `;
    }

    const allNotes = state.mindNotes || [];
    const tagCounts = {};
    allNotes.forEach((n) => {
      getNoteTags(n).forEach((t) => { tagCounts[t] = (tagCounts[t] || 0) + 1; });
    });
    const sortedTagNames = Object.keys(tagCounts).sort((a, b) => tagCounts[b] - tagCounts[a] || a.localeCompare(b, 'fa'));
    if (ui.mindTagFilter !== 'همه' && !tagCounts[ui.mindTagFilter]) ui.mindTagFilter = 'همه';

    const q = (ui.mindSearch || '').trim().toLowerCase();
    const resMap = {};
    (state.resources || []).forEach((r) => { resMap[r.id] = r; });
    const activeResObj = ui.mindResourceFilter ? resMap[ui.mindResourceFilter] : null;

    const filtered = allNotes
      .filter((n) => {
        if (ui.mindTagFilter !== 'همه' && !getNoteTags(n).includes(ui.mindTagFilter)) return false;
        if (ui.mindResourceFilter && n.resourceId !== ui.mindResourceFilter) return false;
        if (q) {
          const hay = (n.title + ' ' + (n.content || '') + ' ' + getNoteTags(n).join(' ') + ' ' + (n.resourceId && resMap[n.resourceId] ? resMap[n.resourceId].title : '')).toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .slice()
      .sort((a, b) => {
        if ((b.pinned ? 1 : 0) !== (a.pinned ? 1 : 0)) return (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0);
        if (ui.mindSort === 'title') return (a.title || '').localeCompare(b.title || '', 'fa');
        return (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0);
      });

    const isList = ui.mindView === 'list';

    return subBar + `
      <div class="card-clean rounded-[24px] p-4 sm:p-5 space-y-3.5">
        <div class="flex items-center justify-between gap-2 flex-wrap">
          <div>
            <h2 class="text-[15px] font-semibold text-ink">یادداشت‌های حرفه‌ای و پایگاه دانش</h2>
            <p class="text-[11px] text-muted mt-0.5">${fmt(allNotes.length)} یادداشت در ${fmt(sortedTagNames.length)} برچسب — آماده خروجی Obsidian</p>
          </div>
          <div class="flex items-center gap-1.5">
            <button type="button" data-export-notes-batch="1" title="دانلود خروجی گروهی Markdown برای Obsidian" class="h-9 px-3 rounded-xl bg-subtle hover:bg-brand-50 text-ink hover:text-brand-700 text-[11px] font-medium flex items-center gap-1.5">
              <i data-lucide="download" class="w-3.5 h-3.5"></i>
              <span>خروجی MD</span>
            </button>
            <button type="button" data-open-modal="mind" class="h-9 px-3.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-[12px] font-medium">+ یادداشت جدید</button>
          </div>
        </div>

        <div class="flex items-center gap-2 flex-wrap">
          <div class="relative flex-1 min-w-[180px]">
            <i data-lucide="search" class="w-4 h-4 text-muted absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"></i>
            <input id="mindSearchInput" type="search" value="${esc(ui.mindSearch || '')}" placeholder="جستجو در عنوان، متن یا #برچسب..." class="w-full h-9 bg-subtle/70 border border-transparent focus:border-line focus:bg-surface rounded-xl pr-9 pl-3 text-[12px] text-ink placeholder:text-muted/80 focus:outline-none" />
          </div>
          <div class="flex items-center gap-1 bg-subtle/80 p-1 rounded-xl">
            <button type="button" data-mind-view="cards" title="نمای کارتی" class="w-7 h-7 rounded-lg flex items-center justify-center ${!isList ? 'bg-surface text-brand-700 shadow-sm' : 'text-muted hover:text-ink'}"><i data-lucide="layout-grid" class="w-3.5 h-3.5"></i></button>
            <button type="button" data-mind-view="list" title="نمای لیستی فشرده" class="w-7 h-7 rounded-lg flex items-center justify-center ${isList ? 'bg-surface text-brand-700 shadow-sm' : 'text-muted hover:text-ink'}"><i data-lucide="list" class="w-3.5 h-3.5"></i></button>
          </div>
          <button type="button" data-mind-sort-toggle="1" class="h-9 px-2.5 rounded-xl bg-subtle/80 hover:bg-subtle text-[11px] text-muted hover:text-ink flex items-center gap-1">
            <i data-lucide="arrow-up-down" class="w-3.5 h-3.5"></i>
            <span>${ui.mindSort === 'title' ? 'الفبایی' : 'جدیدترین'}</span>
          </button>
        </div>

        ${activeResObj ? `
          <div class="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-brand-50 text-brand-700 text-[11px] font-medium">
            <span class="truncate">فیلتر منبع: ${esc(activeResObj.title)}</span>
            <button type="button" data-clear-res-filter="1" class="shrink-0 underline">حذف فیلتر</button>
          </div>
        ` : ''}

        <div class="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          <button type="button" data-mind-tag="همه" class="h-8 px-3 rounded-xl text-[11px] font-semibold shrink-0 flex items-center gap-1.5 ${
            ui.mindTagFilter === 'همه' ? 'bg-brand-600 text-white' : 'bg-subtle text-muted hover:text-ink'
          }"><span>همه</span><span class="opacity-80">(${fmt(allNotes.length)})</span></button>
          ${sortedTagNames.map((t) => `
            <button type="button" data-mind-tag="${esc(t)}" class="h-8 px-3 rounded-xl text-[11px] font-semibold shrink-0 flex items-center gap-1 ${
              ui.mindTagFilter === t ? 'bg-brand-600 text-white' : 'bg-subtle text-muted hover:text-ink'
            }"><span>#${esc(t)}</span><span class="opacity-75">(${fmt(tagCounts[t])})</span></button>
          `).join('')}
        </div>
      </div>

      <div class="${isList ? 'space-y-2.5' : 'grid grid-cols-1 md:grid-cols-2 gap-3.5'}">
        ${filtered.length ? filtered.map((n) => {
          const nTags = getNoteTags(n);
          const linkedRes = n.resourceId ? resMap[n.resourceId] : null;
          const dateLabel = n.updatedAt || n.createdAt ? formatJalaliShortDate(n.updatedAt || n.createdAt) : '';
          if (isList) {
            return `
              <article class="card-clean rounded-2xl px-4 py-3 flex items-center justify-between gap-3">
                <div class="min-w-0 flex-1 space-y-1">
                  <div class="flex items-center gap-2 flex-wrap">
                    ${n.pinned ? '<i data-lucide="pin" class="w-3.5 h-3.5 text-brand-700 shrink-0"></i>' : ''}
                    <h3 class="text-[13px] font-semibold text-ink truncate">${esc(n.title)}</h3>
                    ${dateLabel ? `<span class="text-[10px] text-muted">${dateLabel}</span>` : ''}
                  </div>
                  <p class="text-[12px] text-muted truncate">${esc((n.content || '').replace(/\n+/g, ' '))}</p>
                  <div class="flex items-center gap-1.5 flex-wrap pt-0.5">
                    ${nTags.map((t) => `<button type="button" data-mind-tag="${esc(t)}" class="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-brand-50 text-brand-700 hover:bg-brand-100">#${esc(t)}</button>`).join('')}
                    ${linkedRes ? `<span class="text-[10px] px-2 py-0.5 rounded-full bg-subtle text-ink inline-flex items-center gap-1"><i data-lucide="book-open" class="w-2.5 h-2.5"></i>${esc(linkedRes.title)}</span>` : ''}
                  </div>
                </div>
                <div class="flex items-center gap-1 shrink-0">
                  <button type="button" data-mind-to-task="${n.id}" title="ایجاد کار از این یادداشت" class="h-8 px-2 rounded-xl bg-brand-50 text-brand-700 hover:bg-brand-100 text-[11px] font-medium">+ کار</button>
                  <button type="button" data-export-note-md="${n.id}" title="دانلود Markdown برای Obsidian" class="w-8 h-8 rounded-xl bg-subtle text-muted hover:text-brand-700 flex items-center justify-center"><i data-lucide="download" class="w-3.5 h-3.5"></i></button>
                  <button type="button" data-edit-item="mind:${n.id}" title="ویرایش" class="w-8 h-8 rounded-xl bg-subtle text-ink flex items-center justify-center"><i data-lucide="pencil" class="w-3.5 h-3.5"></i></button>
                  <button type="button" data-delete-item="mindNotes:${n.id}" title="حذف" class="w-8 h-8 rounded-xl text-muted hover:text-rose-600 flex items-center justify-center"><i data-lucide="trash-2" class="w-3.5 h-3.5"></i></button>
                </div>
              </article>
            `;
          }
          return `
            <article class="card-clean rounded-[24px] p-4 space-y-3 flex flex-col justify-between">
              <div class="space-y-2.5">
                <div class="flex items-start justify-between gap-2">
                  <div class="min-w-0">
                    <h3 class="text-[14px] font-semibold text-ink leading-snug">${esc(n.title)}</h3>
                    ${dateLabel ? `<div class="text-[10px] text-muted mt-0.5">${dateLabel}</div>` : ''}
                  </div>
                  <button type="button" data-pin-mind="${n.id}" title="${n.pinned ? 'برداشتن سنجاق' : 'سنجاق کردن'}" class="w-7 h-7 rounded-xl flex items-center justify-center shrink-0 ${n.pinned ? 'bg-brand-50 text-brand-700' : 'text-muted hover:bg-subtle hover:text-ink'}">
                    <i data-lucide="pin" class="w-3.5 h-3.5"></i>
                  </button>
                </div>
                <div class="flex items-center gap-1.5 flex-wrap">
                  ${nTags.map((t) => `<button type="button" data-mind-tag="${esc(t)}" class="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-brand-50 text-brand-700 hover:bg-brand-100">#${esc(t)}</button>`).join('')}
                  ${linkedRes ? `<button type="button" data-open-res-notes="${linkedRes.id}" class="text-[10px] font-medium px-2 py-0.5 rounded-full bg-subtle text-ink hover:bg-brand-50 hover:text-brand-700 inline-flex items-center gap-1 max-w-full truncate"><i data-lucide="book-open" class="w-2.5 h-2.5 shrink-0"></i><span class="truncate">${esc(linkedRes.title)}</span></button>` : ''}
                </div>
                <div class="text-[13px] text-muted leading-relaxed space-y-1.5">${renderNoteMarkdown(n.id, n.content)}</div>
              </div>
              <div class="flex items-center justify-between gap-2 pt-2.5 border-t border-line/70 flex-wrap">
                <div class="flex items-center gap-1.5 flex-wrap">
                  <button type="button" data-mind-to-task="${n.id}" title="ایجاد کار از این یادداشت" class="h-7 px-2.5 rounded-lg bg-brand-50 text-brand-700 hover:bg-brand-100 text-[11px] font-semibold">+ کار</button>
                  <button type="button" data-mind-to-idea="${n.id}" class="h-7 px-2 rounded-lg bg-slateIndigo-50 text-slateIndigo-700 hover:bg-slateIndigo-100 text-[11px] font-medium">ایده</button>
                  <button type="button" data-export-note-md="${n.id}" title="دانلود Markdown برای Obsidian" class="h-7 px-2 rounded-lg bg-subtle text-ink hover:bg-brand-50 hover:text-brand-700 text-[11px] font-medium inline-flex items-center gap-1"><i data-lucide="download" class="w-3 h-3"></i><span>MD</span></button>
                </div>
                <div class="flex items-center gap-1">
                  <button type="button" data-edit-item="mind:${n.id}" title="ویرایش" class="w-7 h-7 rounded-lg bg-subtle text-ink flex items-center justify-center"><i data-lucide="pencil" class="w-3.5 h-3.5"></i></button>
                  <button type="button" data-delete-item="mindNotes:${n.id}" title="حذف" class="w-7 h-7 rounded-lg text-muted hover:text-rose-600 flex items-center justify-center"><i data-lucide="trash-2" class="w-3.5 h-3.5"></i></button>
                </div>
              </div>
            </article>
          `;
        }).join('') : '<div class="md:col-span-2 card-clean rounded-2xl py-10 text-center text-[13px] text-muted">یادداشتی با این فیلتر پیدا نشد.</div>'}
      </div>
    `;
  }

  // --- Tab 6: Settings (Privacy Sync, Reminders, Theme, Backup) ---
  function renderSettingsTab() {
    const themes = [
      { id: 'teal', name: 'زمردی آرام', swatch: '#0F5C52' },
      { id: 'navy', name: 'سرمه‌ای کلاسیک', swatch: '#244B8A' },
      { id: 'clay', name: 'خاکی گرم', swatch: '#A84E24' },
      { id: 'olive', name: 'زیتونی طبیعی', swatch: '#4A6329' },
      { id: 'dark', name: 'مشکی (حالت شب)', swatch: '#161922' }
    ];
    const connected = Boolean(syncConfig.token && syncConfig.gistId);

    return `
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section class="card-clean rounded-2xl p-5 space-y-4">
          <div>
            <h2 class="text-[15px] font-semibold text-ink">تم ظاهری و یادآورها</h2>
            <p class="text-[12px] text-muted mt-0.5">ظاهر محیط کار و هشدار کلاس‌ها و برنامه‌های زمان‌دار</p>
          </div>
          <div class="grid grid-cols-2 gap-2.5">
            ${themes.map((t) => {
              const active = (state.theme || 'teal') === t.id;
              return `
                <button type="button" data-set-theme="${t.id}" class="p-3 rounded-2xl border flex items-center gap-2.5 transition-colors ${
                  active ? 'border-brand-600 bg-brand-50/70' : 'border-line bg-surface hover:bg-subtle/50'
                }">
                  <span class="w-6 h-6 rounded-full shrink-0" style="background:${t.swatch}"></span>
                  <span class="text-[13px] font-bold text-ink">${t.name}</span>
                </button>
              `;
            }).join('')}
          </div>

          <div class="p-3.5 rounded-2xl bg-subtle/60 flex items-center justify-between gap-3">
            <div>
              <div class="text-[13px] font-bold text-ink">یادآور کلاس‌ها و کارهای ساعت‌دار</div>
              <div class="text-[11px] text-muted mt-0.5">اعلان مرورگر و زنگ آرام هنگام رسیدن ساعت برنامه</div>
            </div>
            <button type="button" id="enableRemindersBtn" class="h-9 px-3.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-[12px] font-bold shrink-0">فعال‌سازی و تست</button>
          </div>

          <div class="pt-3 border-t border-line space-y-2.5">
            <h3 class="text-[14px] font-bold text-ink">پشتیبان‌گیری و شروع از صفر</h3>
            <div class="flex flex-wrap gap-2">
              <button type="button" id="exportJsonBtn" class="h-10 px-4 rounded-xl bg-brand-50 text-brand-700 hover:bg-brand-100 text-[12px] font-bold">خروجی پشتیبان (JSON)</button>
              <label class="h-10 px-4 rounded-xl bg-subtle text-ink hover:bg-line/70 text-[12px] font-bold inline-flex items-center cursor-pointer">
                <span>بازیابی از فایل JSON</span>
                <input id="importJsonInput" type="file" accept="application/json" class="hidden" />
              </label>
            </div>
            <button type="button" id="resetEmptyBtn" class="h-9 px-3.5 rounded-xl bg-rose-50 text-rose-700 hover:bg-rose-100 text-[12px] font-bold">پاک‌سازی داده‌های نمونه و شروع از صفر</button>
          </div>
        </section>

        <section class="card-clean rounded-2xl p-5 space-y-3.5">
          <div class="flex items-center justify-between gap-2">
            <div>
              <h2 class="text-[15px] font-semibold text-ink">همگام‌سازی ابری گیت‌هاب (با حریم خصوصی)</h2>
              <p class="text-[12px] text-muted mt-0.5">به‌طور پیش‌فرض فقط بخش «خانواده» با گوشی همسر همگام می‌شود</p>
            </div>
            <span class="text-[11px] font-bold px-2.5 py-1 rounded-xl ${connected ? 'bg-emerald-50 text-emerald-700' : 'bg-subtle text-muted'}">${connected ? 'متصل' : 'محلی'}</span>
          </div>

          <div class="grid grid-cols-2 gap-2">
            <button type="button" data-sync-scope="family" class="p-3 rounded-2xl border text-right transition-colors ${syncConfig.familyOnly ? 'border-brand-600 bg-brand-50/80' : 'border-line bg-subtle/40'}">
              <div class="text-[12px] font-semibold text-ink">فقط بخش خانواده (امن)</div>
              <div class="text-[10px] text-muted mt-0.5">بخش فردی و ایده‌ها کاملاً خصوصی می‌ماند</div>
            </button>
            <button type="button" data-sync-scope="full" class="p-3 rounded-2xl border text-right transition-colors ${!syncConfig.familyOnly ? 'border-brand-600 bg-brand-50/80' : 'border-line bg-subtle/40'}">
              <div class="text-[12px] font-semibold text-ink">همگام‌سازی کامل شخصی</div>
              <div class="text-[10px] text-muted mt-0.5">برای همگام‌سازی گوشی و لپ‌تاپ خودتان</div>
            </button>
          </div>

          <div class="space-y-2.5">
            <div>
              <label for="syncTokenInput" class="block text-[11px] font-bold text-muted mb-1">توکن گیت‌هاب (دسترسی gist)</label>
              <input id="syncTokenInput" dir="ltr" type="password" value="${esc(syncConfig.token || '')}" placeholder="ghp_..." class="w-full h-10 bg-subtle/70 border border-line rounded-xl px-3 text-[12px] font-mono" />
            </div>
            <div>
              <label for="syncGistInput" class="block text-[11px] font-bold text-muted mb-1">شناسه Gist (برای گوشی دوم وارد کنید یا خالی بگذارید تا بسازد)</label>
              <input id="syncGistInput" dir="ltr" type="text" value="${esc(syncConfig.gistId || '')}" placeholder="مثلاً a1b2c3d4..." class="w-full h-10 bg-subtle/70 border border-line rounded-xl px-3 text-[12px] font-mono" />
            </div>
            <div class="flex flex-wrap gap-2 pt-1">
              <button type="button" id="connectGistBtn" class="h-10 px-4 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-[12px] font-bold">${connected ? 'ذخیره و همگام‌سازی' : 'اتصال و ساخت فضای ابری'}</button>
              ${connected ? `<button type="button" id="pullGistBtn" class="h-10 px-3.5 rounded-xl bg-subtle text-ink text-[12px] font-bold">دریافت آخرین نسخه</button>` : ''}
            </div>
          </div>
        </section>
      </div>
    `;
  }

  // --- Global Search ---
  function renderSearch() {
    const panel = document.getElementById('searchResultsPanel');
    if (!panel) return;
    const q = (ui.searchQuery || '').trim().toLowerCase();
    if (!q) { panel.classList.add('hidden'); return; }
    panel.classList.remove('hidden');
    const hits = [];
    (state.routines || []).forEach((r) => {
      if ((r.title + ' ' + (r.period || '') + ' ' + (r.note || '')).toLowerCase().includes(q))
        hits.push({ section: 'روتین', title: r.title, meta: `${r.period || 'روزانه'}${r.time ? ' · ' + r.time : ''}`, jump: 'today:day' });
    });
    state.classes.forEach((c) => {
      if ((c.title + ' ' + (c.location || '') + ' ' + (c.note || '')).toLowerCase().includes(q))
        hits.push({ section: 'کلاس', title: c.title, meta: `${WEEKDAYS_FA[c.weekday]} · ${c.startTime}`, jump: 'today:classes' });
    });
    state.personalTasks.forEach((t) => {
      if (t.title.toLowerCase().includes(q))
        hits.push({ section: 'کار فردی', title: t.title, meta: t.done ? 'انجام‌شده' : 'در انتظار', jump: 'work:tasks' });
    });
    (state.resources || []).forEach((r) => {
      if ((r.title + ' ' + (r.category || '') + ' ' + (r.recommender || '') + ' ' + (r.note || '')).toLowerCase().includes(q))
        hits.push({ section: r.category || 'منبع', title: r.title, meta: r.recommender || '', jump: 'mind:resources' });
    });
    state.mindNotes.forEach((n) => {
      const nTags = getNoteTags(n);
      if ((n.title + ' ' + (n.content || '') + ' ' + nTags.join(' ')).toLowerCase().includes(q))
        hits.push({ section: 'یادداشت', title: n.title, meta: nTags.map((t) => '#' + t).join(' '), jump: 'mind:notes' });
    });
    state.goals.forEach((g) => {
      if (g.title.toLowerCase().includes(q))
        hits.push({ section: 'هدف', title: g.title, meta: g.horizon, jump: 'work:goals' });
    });
    state.shopping.forEach((s) => {
      if ((s.title + ' ' + s.category).toLowerCase().includes(q))
        hits.push({ section: 'لیست خرید', title: s.title, meta: s.category, jump: 'family:shopping' });
    });
    state.outings.forEach((o) => {
      if ((o.title + ' ' + (o.location || '')).toLowerCase().includes(q))
        hits.push({ section: 'برنامه بیرون', title: o.title, meta: o.dateKey ? formatJalaliKey(o.dateKey) : '', jump: 'family:outings' });
    });
    state.projects.forEach((p) => {
      if ((p.title + ' ' + (p.note || '')).toLowerCase().includes(q))
        hits.push({ section: 'پروژه', title: p.title, meta: p.deadline || '', jump: 'work:projects' });
    });
    state.ideas.forEach((i) => {
      if ((i.title + ' ' + (i.content || '') + ' ' + (i.domain || '')).toLowerCase().includes(q))
        hits.push({ section: 'ایده', title: i.title, meta: i.domain || '', jump: 'work:ideas' });
    });

    document.getElementById('searchResultsTitle').textContent = `نتایج جستجو (${fmt(hits.length)} مورد)`;
    document.getElementById('searchResultsList').innerHTML = hits.length
      ? hits.slice(0, 12).map((h) => `
          <button type="button" data-jump="${h.jump}" class="w-full p-2.5 rounded-2xl bg-subtle/60 hover:bg-subtle flex items-center justify-between gap-2 text-right">
            <div class="min-w-0">
              <div class="text-[13px] font-bold text-ink truncate">${esc(h.title)}</div>
              ${h.meta ? `<div class="text-[11px] text-muted">${esc(h.meta)}</div>` : ''}
            </div>
            <span class="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-surface border border-line text-muted shrink-0">${h.section}</span>
          </button>
        `).join('')
      : '<div class="py-4 text-center text-[12px] text-muted">موردی مطابق جستجوی شما پیدا نشد.</div>';
  }

  // --- Universal Modal ---
  const MODAL_TYPES = [
    { id: 'task', label: 'کار فردی' },
    { id: 'routine', label: 'روتین روزانه' },
    { id: 'class', label: 'کلاس هفتگی' },
    { id: 'resource', label: 'کتاب/فیلم/منبع' },
    { id: 'mind', label: 'یادداشت ذهنی' },
    { id: 'goal', label: 'هدف' },
    { id: 'shopping', label: 'قلم خرید' },
    { id: 'outing', label: 'برنامه بیرون' },
    { id: 'familyTask', label: 'کار خانواده' },
    { id: 'bill', label: 'موعد و مالی ماهانه' },
    { id: 'project', label: 'پروژه' },
    { id: 'idea', label: 'ایده' }
  ];

  let drawerCloseTimer = null;
  let modalCloseTimer = null;

  function openMenuDrawer(focusSearch) {
    const drawer = document.getElementById('menuDrawer');
    if (!drawer) return;
    if (drawerCloseTimer) { clearTimeout(drawerCloseTimer); drawerCloseTimer = null; }
    drawer.classList.remove('hidden');
    drawer.classList.add('flex');
    requestAnimationFrame(() => {
      requestAnimationFrame(() => drawer.classList.add('is-open'));
    });
    if (focusSearch) {
      setTimeout(() => {
        const inp = document.getElementById('globalSearchInput');
        if (inp) inp.focus();
      }, 180);
    }
  }

  function closeMenuDrawer() {
    const drawer = document.getElementById('menuDrawer');
    if (!drawer || drawer.classList.contains('hidden')) return;
    drawer.classList.remove('is-open');
    drawerCloseTimer = setTimeout(() => {
      drawer.classList.add('hidden');
      drawer.classList.remove('flex');
      drawerCloseTimer = null;
    }, 260);
  }

  function openModal(type, editObj, prefillObj) {
    if (type === 'mind') {
      closeModal();
      openNoteEditor(editObj || null, prefillObj || null);
      return;
    }
    ui.prefillTime = (type === 'timedTask' && !editObj);
    ui.modalMode = (type === 'timedTask') ? 'task' : (type || 'task');
    ui.editingId = editObj ? editObj.id : null;
    const modal = document.getElementById('itemModal');
    const fab = document.getElementById('mobileQuickAddBtn');
    const typeBar = document.getElementById('modalTypeBar');
    const titleEl = document.getElementById('itemModalTitle');
    const curType = MODAL_TYPES.find((t) => t.id === ui.modalMode) || MODAL_TYPES[0];

    if (editObj) {
      typeBar.classList.add('hidden');
      titleEl.textContent = `ویرایش ${curType.label}`;
    } else {
      typeBar.classList.remove('hidden');
      titleEl.textContent = `ثبت ${curType.label} جدید`;
      typeBar.innerHTML = MODAL_TYPES.map((t) => `
        <button type="button" data-modal-type="${t.id}" class="h-8 px-3 rounded-xl text-[11px] font-bold shrink-0 ${
          ui.modalMode === t.id ? 'bg-brand-600 text-white' : 'bg-subtle text-muted hover:text-ink'
        }">${t.label}</button>
      `).join('');
    }
    const srcRemObj = editObj || prefillObj || null;
    ui.modalExtraReminders = Array.isArray(srcRemObj && srcRemObj.extraReminders)
      ? srcRemObj.extraReminders.map((x) => Object.assign({}, x))
      : [];
    ui.modalAttachments = Array.isArray(srcRemObj && srcRemObj.attachments)
      ? srcRemObj.attachments.map((x) => Object.assign({}, x))
      : [];
    renderModalForm(srcRemObj);
    if (modalCloseTimer) { clearTimeout(modalCloseTimer); modalCloseTimer = null; }
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    if (fab) fab.classList.add('is-open');
    requestAnimationFrame(() => {
      requestAnimationFrame(() => modal.classList.add('is-open'));
    });
  }

  function closeModal() {
    const modal = document.getElementById('itemModal');
    const fab = document.getElementById('mobileQuickAddBtn');
    if (fab) fab.classList.remove('is-open');
    if (!modal || modal.classList.contains('hidden')) { ui.editingId = null; return; }
    modal.classList.remove('is-open');
    modalCloseTimer = setTimeout(() => {
      modal.classList.add('hidden');
      modal.classList.remove('flex');
      ui.editingId = null;
      ui.pendingSharePrefill = null;
      ui.modalExtraReminders = [];
      ui.modalAttachments = [];
      modalCloseTimer = null;
    }, 230);
  }

  function jalaliDatePickerHtml(prefix, dateKey) {
    const j = dateKeyToJalali(dateKey || getTodayMeta().dateKey);
    const maxD = getJalaliMonthLength(j.jy, j.jm);
    let dayOpts = '';
    for (let d = 1; d <= maxD; d++) dayOpts += `<option value="${d}"${d === j.jd ? ' selected' : ''}>${fmt(d)}</option>`;
    return `
      <div class="grid grid-cols-3 gap-2">
        <select name="${prefix}Day" class="h-10 bg-subtle/70 border border-line rounded-xl px-2 text-[12px] font-bold text-ink">${dayOpts}</select>
        <select name="${prefix}Month" class="h-10 bg-subtle/70 border border-line rounded-xl px-2 text-[12px] font-bold text-ink">
          ${JALALI_MONTHS.map((m, idx) => `<option value="${idx + 1}"${idx + 1 === j.jm ? ' selected' : ''}>${m}</option>`).join('')}
        </select>
        <input name="${prefix}Year" dir="ltr" type="number" min="1390" max="1430" value="${j.jy}" class="h-10 bg-subtle/70 border border-line rounded-xl px-2 text-[12px] font-bold text-ink" />
      </div>
    `;
  }

  function formatFileSize(bytes) {
    const b = Number(bytes) || 0;
    if (b < 1024) return `${fmt(b)} B`;
    if (b < 1024 * 1024) return `${fmt(Math.round(b / 1024))} KB`;
    return `${(b / (1024 * 1024)).toFixed(1)} MB`;
  }

  function renderModalAttachmentsHtml() {
    const list = ui.modalAttachments || [];
    if (!list.length) {
      return '<div class="text-[11px] text-muted">هنوز اسکرین‌شات یا فایلی پیوست نشده است.</div>';
    }
    return list.map((a, idx) => `
      <div class="flex items-center justify-between gap-2 p-2 rounded-xl bg-surface border border-line">
        <div class="flex items-center gap-2.5 min-w-0">
          ${a.isImage
            ? `<img src="${a.dataUrl}" alt="${esc(a.name)}" class="w-10 h-10 rounded-lg object-cover border border-line shrink-0" />`
            : '<span class="w-10 h-10 rounded-lg bg-brand-50 text-brand-700 flex items-center justify-center shrink-0"><i data-lucide="file" class="w-4 h-4"></i></span>'}
          <div class="min-w-0">
            <div class="text-[12px] font-medium text-ink truncate">${esc(a.name)}</div>
            <div class="text-[10px] text-muted">${formatFileSize(a.size)}${a.isImage ? ' · فشرده‌شده' : ''}</div>
          </div>
        </div>
        <button type="button" data-del-modal-attach="${idx}" aria-label="حذف پیوست" class="w-7 h-7 rounded-lg text-muted hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center shrink-0">×</button>
      </div>
    `).join('');
  }

  function compressImageFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('خطا در خواندن تصویر'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('فرمت تصویر پشتیبانی نمی‌شود'));
        img.onload = () => {
          const maxDim = 1280;
          let w = img.width;
          let h = img.height;
          if (w > maxDim || h > maxDim) {
            if (w >= h) { h = Math.round((h * maxDim) / w); w = maxDim; }
            else { w = Math.round((w * maxDim) / h); h = maxDim; }
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.78);
          const estBytes = Math.round((dataUrl.length * 3) / 4);
          resolve({
            id: uid('att'),
            name: file.name || `screenshot-${Date.now()}.jpg`,
            type: 'image/jpeg',
            size: estBytes,
            isImage: true,
            dataUrl,
            addedAt: Date.now()
          });
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function readGeneralFile(file) {
    return new Promise((resolve, reject) => {
      const MAX_BYTES = 1.5 * 1024 * 1024;
      if (file.size > MAX_BYTES) {
        reject(new Error(`حجم «${file.name}» بیش از ۱.۵ مگابایت است؛ برای فایل‌های حجیم لینک ابری را در فیلد لینک قرار دهید.`));
        return;
      }
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('خطا در خواندن فایل'));
      reader.onload = () => {
        resolve({
          id: uid('att'),
          name: file.name || 'file',
          type: file.type || 'application/octet-stream',
          size: file.size || 0,
          isImage: false,
          dataUrl: reader.result,
          addedAt: Date.now()
        });
      };
      reader.readAsDataURL(file);
    });
  }

  async function processSelectedAttachments(fileList) {
    if (!fileList || !fileList.length) return;
    if (!ui.modalAttachments) ui.modalAttachments = [];
    let added = 0;
    for (let i = 0; i < fileList.length; i++) {
      const f = fileList[i];
      try {
        const att = (f.type && f.type.startsWith('image/'))
          ? await compressImageFile(f)
          : await readGeneralFile(f);
        ui.modalAttachments.push(att);
        added++;
      } catch (err) {
        showToast(err.message || 'امکان افزودن این فایل نبود');
      }
    }
    const box = document.getElementById('resAttachmentsPreview');
    if (box) {
      box.innerHTML = renderModalAttachmentsHtml();
      if (window.lucide) lucide.createIcons();
    }
    if (added > 0) showToast(`${fmt(added)} پیوست اضافه شد`);
  }

  function openAttachmentLightbox(att) {
    if (!att) return;
    const lb = document.getElementById('attachmentLightbox');
    const img = document.getElementById('lightboxImg');
    const title = document.getElementById('lightboxTitle');
    const dl = document.getElementById('lightboxDownloadBtn');
    if (!lb || !img) return;
    img.src = att.dataUrl;
    img.alt = att.name || 'تصویر';
    if (title) title.textContent = att.name || 'اسکرین‌شات';
    if (dl) { dl.href = att.dataUrl; dl.download = att.name || 'saman-image.jpg'; }
    lb.classList.remove('hidden');
    lb.classList.add('flex');
    if (window.lucide) lucide.createIcons();
  }

  function closeAttachmentLightbox() {
    const lb = document.getElementById('attachmentLightbox');
    if (!lb) return;
    lb.classList.add('hidden');
    lb.classList.remove('flex');
  }

  function shiftDateKeyByDays(dateKey, deltaDays) {
    try {
      const [y, m, d] = String(dateKey || getTodayMeta().dateKey).split('-').map(Number);
      const dt = new Date(y, m - 1, d + deltaDays);
      return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
    } catch (e) {
      return getTodayMeta().dateKey;
    }
  }

  function shiftTimeMinutes(timeStr, deltaMin) {
    const parts = String(timeStr || '09:00').split(':').map(Number);
    let total = ((parts[0] || 9) * 60) + (parts[1] || 0) + deltaMin;
    let dayShift = 0;
    while (total < 0) { total += 1440; dayShift -= 1; }
    while (total >= 1440) { total -= 1440; dayShift += 1; }
    const hh = String(Math.floor(total / 60)).padStart(2, '0');
    const mm = String(total % 60).padStart(2, '0');
    return { time: `${hh}:${mm}`, dayShift };
  }

  function formatExtraReminderLabel(rem) {
    if (!rem) return '';
    if (rem.kind === 'weekly') {
      return `هر ${WEEKDAYS_FA[Number(rem.weekday) || 0]} · ساعت ${fmt(rem.time || '09:00')}`;
    }
    return `${formatJalaliKey(rem.dateKey || getTodayMeta().dateKey)} · ساعت ${fmt(rem.time || '09:00')}`;
  }

  function renderExtraRemindersListHtml() {
    const list = ui.modalExtraReminders || [];
    if (!list.length) {
      return '<div class="text-[11px] text-muted">یادآور اضافه‌ای ثبت نشده است.</div>';
    }
    return list.map((rem, idx) => `
      <div class="flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-surface border border-line text-[12px]">
        <span class="flex items-center gap-1.5 text-ink min-w-0 truncate">
          <i data-lucide="bell" class="w-3.5 h-3.5 text-brand-700 shrink-0"></i>
          <span class="truncate">${formatExtraReminderLabel(rem)}</span>
        </span>
        <button type="button" data-del-extra-rem="${idx}" aria-label="حذف یادآور" class="w-6 h-6 rounded-lg text-muted hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center shrink-0">×</button>
      </div>
    `).join('');
  }

  function renderExtraRemindersBox(mode, defaultDateKey) {
    const isWeeklyMode = (mode === 'class' || mode === 'routine');
    const defKey = defaultDateKey || getTodayMeta().dateKey;
    return `
      <div class="rounded-2xl bg-subtle/55 border border-line/80 p-3 space-y-2.5">
        <div class="flex items-center justify-between gap-2">
          <span class="text-[12px] font-semibold text-ink">یادآورهای چندگانه و تاریخ دلخواه</span>
          <span class="text-[10px] text-muted">حتی برای روزهای دیگر</span>
        </div>

        <div class="flex flex-wrap gap-1.5">
          <button type="button" data-add-rem-preset="m30" class="px-2.5 py-1 rounded-full bg-surface border border-line hover:border-brand-600 hover:text-brand-700 text-[11px] font-medium text-ink">+ ۳۰ دقیقه قبل</button>
          <button type="button" data-add-rem-preset="m60" class="px-2.5 py-1 rounded-full bg-surface border border-line hover:border-brand-600 hover:text-brand-700 text-[11px] font-medium text-ink">+ ۱ ساعت قبل</button>
          <button type="button" data-add-rem-preset="prevEve" class="px-2.5 py-1 rounded-full bg-surface border border-line hover:border-brand-600 hover:text-brand-700 text-[11px] font-medium text-ink">+ شب قبل (۲۰:۰۰)</button>
          ${!isWeeklyMode ? '<button type="button" data-add-rem-preset="prevDay" class="px-2.5 py-1 rounded-full bg-surface border border-line hover:border-brand-600 hover:text-brand-700 text-[11px] font-medium text-ink">+ ۱ روز قبل</button>' : ''}
        </div>

        <div id="extraRemindersList" class="space-y-1.5">
          ${renderExtraRemindersListHtml()}
        </div>

        <div class="pt-2 border-t border-line/70 space-y-2">
          <div class="flex items-center justify-between gap-2">
            <span class="text-[11px] font-medium text-muted">افزودن یادآور با تاریخ یا روز دلخواه:</span>
            ${isWeeklyMode ? `
              <select id="extraRemKindSel" class="h-7 rounded-lg bg-surface border border-line px-2 text-[11px] text-ink">
                <option value="date">تاریخ شمسی مشخص</option>
                <option value="weekly">تکرار هفتگی (روز دیگر)</option>
              </select>
            ` : ''}
          </div>
          <div id="extraRemDateWrap">${jalaliDatePickerHtml('exRem', defKey)}</div>
          ${isWeeklyMode ? `
            <div id="extraRemWeekWrap" class="hidden">
              <select id="extraRemWeekday" class="w-full h-10 bg-surface border border-line rounded-xl px-3 text-[12px] text-ink">
                ${WEEKDAYS_FA.map((d, i) => `<option value="${i}">هر ${d}</option>`).join('')}
              </select>
            </div>
          ` : ''}
          <div class="flex items-center gap-2">
            <input id="extraRemTime" dir="ltr" type="time" value="09:00" class="flex-1 h-10 bg-surface border border-line rounded-xl px-3 text-[12px] text-ink focus:outline-none" />
            <button type="button" id="addCustomExtraRemBtn" class="h-10 px-3.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-[12px] font-medium shrink-0">+ افزودن یادآور</button>
          </div>
        </div>
      </div>
    `;
  }

  function renderModalForm(item) {
    const form = document.getElementById('itemModalForm');
    const inputCls = 'w-full h-11 bg-subtle/70 border border-line rounded-2xl px-3.5 text-[13px] text-ink focus:outline-none focus:bg-surface focus:ring-2 focus:ring-brand-600/20';
    const labelCls = 'block text-[12px] font-bold text-muted mb-1';
    let fields = '';

    if (ui.modalMode === 'task') {
      const defDate = (item && item.dueDateKey) || (ui.tab === 'today' && ui.todaySub === 'month' ? ui.calSelectedKey : getTodayMeta().dateKey);
      fields = `
        <div><label class="${labelCls}">عنوان کار یا بلوک زمانی</label><input name="title" required value="${esc(item && item.title || '')}" placeholder="مثلاً مطالعه فصل چهارم..." class="${inputCls}" /></div>
        <div><label class="${labelCls}">تاریخ شمسی</label>${jalaliDatePickerHtml('due', defDate)}</div>
        <div class="grid grid-cols-2 gap-2.5">
          <div><label class="${labelCls}">ساعت (اختیاری — برای برنامه زمانی)</label><input name="time" dir="ltr" type="time" value="${esc(item && item.time || (ui.prefillTime ? String((new Date().getHours() + 1) % 24).padStart(2, '0') + ':00' : ''))}" class="${inputCls}" /></div>
          <div><label class="${labelCls}">اولویت</label><select name="priority" class="${inputCls}">
            <option value="high"${item && item.priority === 'high' ? ' selected' : ''}>فوری</option>
            <option value="medium"${!item || item.priority === 'medium' ? ' selected' : ''}>مهم</option>
            <option value="low"${item && item.priority === 'low' ? ' selected' : ''}>عادی</option>
          </select></div>
        </div>
        <label class="flex items-center gap-2 text-[12px] font-semibold text-ink cursor-pointer">
          <input name="reminder" type="checkbox" class="w-4 h-4 accent-brand-600"${(item ? item.reminder : ui.prefillTime) ? ' checked' : ''} />
          <span>ارسال یادآور در ساعت انتخاب‌شده</span>
        </label>
        ${renderExtraRemindersBox('task', defDate)}
      `;
    } else if (ui.modalMode === 'routine') {
      const curRep = (item && item.repeat) || 'daily';
      const curWd = item && item.weekday !== undefined ? Number(item.weekday) : getTodayMeta().faWeekdayIndex;
      const curMd = (item && item.monthDay) ? Number(item.monthDay) : getTodayMeta().j.jd;
      fields = `
        <div><label class="${labelCls}">عنوان روتین</label><input name="title" required value="${esc(item && item.title || '')}" placeholder="مثلاً مرور هفته، پرداخت قبوض، مطالعه روزانه..." class="${inputCls}" /></div>
        <div class="grid grid-cols-2 gap-2.5">
          <div><label class="${labelCls}">الگوی تکرار</label><select id="routineRepeatSelect" name="repeat" class="${inputCls}">
            ${ROUTINE_REPEATS.map((rp) => `<option value="${rp.id}"${curRep === rp.id ? ' selected' : ''}>${rp.label}</option>`).join('')}
          </select></div>
          <div><label class="${labelCls}">بازه روز</label><select name="period" class="${inputCls}">
            ${ROUTINE_PERIODS.map((p) => `<option value="${p}"${item && item.period === p ? ' selected' : ''}>${p}</option>`).join('')}
          </select></div>
        </div>
        <div id="routineWeeklyWrap" class="${curRep === 'weekly' ? '' : 'hidden'}">
          <label class="${labelCls}">کدام روز هفته؟</label>
          <select name="weekday" class="${inputCls}">
            ${WEEKDAYS_FA.map((d, i) => `<option value="${i}"${curWd === i ? ' selected' : ''}>${d}</option>`).join('')}
          </select>
        </div>
        <div id="routineMonthlyWrap" class="${curRep === 'monthly' ? '' : 'hidden'}">
          <label class="${labelCls}">کدام روز ماه شمسی؟</label>
          <select name="monthDay" class="${inputCls}">
            ${Array.from({ length: 31 }, (_, i) => i + 1).map((d) => `<option value="${d}"${curMd === d ? ' selected' : ''}>روز ${fmt(d)} هر ماه</option>`).join('')}
          </select>
        </div>
        <div class="grid grid-cols-2 gap-2.5">
          <div><label class="${labelCls}">ساعت یادآور</label><input name="time" dir="ltr" type="time" value="${esc(item && item.time || '09:00')}" class="${inputCls}" /></div>
          <div><label class="${labelCls}">یادداشت کوتاه</label><input name="note" value="${esc(item && item.note || '')}" placeholder="اختیاری..." class="${inputCls}" /></div>
        </div>
        <label class="flex items-center gap-2 text-[12px] font-semibold text-ink cursor-pointer">
          <input name="reminder" type="checkbox" class="w-4 h-4 accent-brand-600"${!item || item.reminder ? ' checked' : ''} />
          <span>ارسال یادآور خودکار در ساعت انتخاب‌شده</span>
        </label>
        ${renderExtraRemindersBox('routine', getTodayMeta().dateKey)}
      `;
    } else if (ui.modalMode === 'class') {
      const defDay = item ? Number(item.weekday) : ui.selectedClassDay;
      fields = `
        <div><label class="${labelCls}">عنوان کلاس یا جلسه</label><input name="title" required value="${esc(item && item.title || '')}" placeholder="مثلاً کلاس زبان، سمینار..." class="${inputCls}" /></div>
        <div class="grid grid-cols-3 gap-2">
          <div><label class="${labelCls}">روز هفته</label><select name="weekday" class="${inputCls}">
            ${WEEKDAYS_FA.map((d, i) => `<option value="${i}"${defDay === i ? ' selected' : ''}>${d}</option>`).join('')}
          </select></div>
          <div><label class="${labelCls}">شروع</label><input name="startTime" dir="ltr" type="time" value="${esc(item && item.startTime || '10:00')}" class="${inputCls}" /></div>
          <div><label class="${labelCls}">پایان</label><input name="endTime" dir="ltr" type="time" value="${esc(item && item.endTime || '11:30')}" class="${inputCls}" /></div>
        </div>
        <div><label class="${labelCls}">مکان یا لینک (اختیاری)</label><input name="location" value="${esc(item && item.location || '')}" placeholder="مثلاً دانشکده یا آنلاین" class="${inputCls}" /></div>
        <div><label class="${labelCls}">یادداشت کوتاه</label><input name="note" value="${esc(item && item.note || '')}" placeholder="تکلیف یا نکته کلاس..." class="${inputCls}" /></div>
        <label class="flex items-center gap-2 text-[12px] font-semibold text-ink cursor-pointer">
          <input name="reminder" type="checkbox" class="w-4 h-4 accent-brand-600"${!item || item.reminder ? ' checked' : ''} />
          <span>فعال‌سازی یادآور شروع کلاس</span>
        </label>
        ${renderExtraRemindersBox('class', getTodayMeta().dateKey)}
      `;
    } else if (ui.modalMode === 'resource') {
      fields = `
        <div><label class="${labelCls}">عنوان کتاب، مقاله، فیلم، پادکست یا خرید شخصی</label><input name="title" required value="${esc(item && item.title || '')}" placeholder="مثلاً کتاب منطق اکتشاف علمی یا فیلم..." class="${inputCls}" /></div>
        <div class="grid grid-cols-2 gap-2.5">
          <div><label class="${labelCls}">دسته‌بندی</label><select name="category" class="${inputCls}">
            ${RESOURCE_CATS.map((c) => `<option value="${c}"${item && item.category === c ? ' selected' : ''}>${c}</option>`).join('')}
          </select></div>
          <div><label class="${labelCls}">وضعیت</label><select name="status" class="${inputCls}">
            ${RESOURCE_STATUSES.map((s) => `<option value="${s.id}"${item && item.status === s.id ? ' selected' : ''}>${s.label}</option>`).join('')}
          </select></div>
        </div>
        <div class="grid grid-cols-2 gap-2.5">
          <div><label class="${labelCls}">معرفی‌کننده یا منبع (اختیاری)</label><input name="recommender" value="${esc(item && item.recommender || '')}" placeholder="مثلاً استاد، دوست، کلاس..." class="${inputCls}" /></div>
          <div><label class="${labelCls}">لینک یا قیمت تقریبی (اختیاری)</label><input name="link" value="${esc(item && item.link || '')}" placeholder="https://... یا ۳۵۰ هزار تومان" class="${inputCls}" /></div>
        </div>
        <div class="grid grid-cols-2 gap-2.5">
          <div><label class="${labelCls}">پیشرفت فعلی (صفحه/قسمت)</label><input name="progressCurrent" type="number" min="0" value="${esc(item && item.progressCurrent || '')}" placeholder="مثلاً ۴۵" class="${inputCls}" /></div>
          <div><label class="${labelCls}">کل صفحات یا قسمت‌ها</label><input name="progressTotal" type="number" min="0" value="${esc(item && item.progressTotal || '')}" placeholder="مثلاً ۲۸۰" class="${inputCls}" /></div>
        </div>
        <div><label class="${labelCls}">یادداشت کوتاه</label><textarea name="note" rows="2" placeholder="چرا مهم است یا چه زمانی بخوانم/بخرم..." class="w-full bg-subtle/70 border border-line rounded-2xl p-3 text-[13px] text-ink focus:outline-none focus:bg-surface">${esc(item && item.note || '')}</textarea></div>
        <div class="rounded-2xl bg-subtle/55 border border-line/80 p-3 space-y-2.5">
          <div class="flex items-center justify-between gap-2 flex-wrap">
            <div>
              <span class="text-[12px] font-semibold text-ink block">اسکرین‌شات و فایل‌های پیوست</span>
              <span class="text-[10px] text-muted">عکس‌ها خودکار فشرده می‌شوند · در ویندوز با Ctrl+V هم می‌توانید اسکرین‌شات بچسبانید</span>
            </div>
            <label class="h-8 px-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-[11px] font-medium inline-flex items-center gap-1.5 cursor-pointer shrink-0">
              <i data-lucide="paperclip" class="w-3.5 h-3.5"></i>
              <span>+ افزودن فایل/عکس</span>
              <input id="resAttachmentInput" type="file" multiple accept="image/*,.pdf,.doc,.docx,.txt,.md,.zip,.mp3,.m4a,.pptx,.xlsx" class="hidden" />
            </label>
          </div>
          <div id="resAttachmentsPreview" class="space-y-1.5">
            ${renderModalAttachmentsHtml()}
          </div>
        </div>
      `;
    } else if (ui.modalMode === 'mind') {
      const existingTags = Array.from(new Set([
        ...MIND_TAGS,
        ...(state.mindNotes || []).flatMap((n) => getNoteTags(n))
      ])).slice(0, 14);
      const curTagsStr = item ? getNoteTags(item).join('، ') : (ui.mindTagFilter && ui.mindTagFilter !== 'همه' ? ui.mindTagFilter : '');
      const curResId = (item && item.resourceId) || ui.pendingNoteResourceId || '';
      fields = `
        <div><label class="${labelCls}">عنوان یادداشت</label><input name="title" required value="${esc(item && item.title || '')}" placeholder="مثلاً خلاصه فصل دوم پوپر یا برنامه این ماه..." class="${inputCls}" /></div>
        <div class="space-y-2">
          <label class="${labelCls}">برچسب‌ها (با ویرگول یا # جدا کنید)</label>
          <input id="mindTagsInput" name="tags" value="${esc(curTagsStr)}" placeholder="مثلاً پژوهش، فلسفه-علم، سمینار" class="${inputCls}" />
          <div class="flex gap-1.5 flex-wrap">
            ${existingTags.map((t) => `<button type="button" data-add-tag-chip="${esc(t)}" class="px-2.5 py-1 rounded-full bg-subtle hover:bg-brand-50 hover:text-brand-700 text-[10px] font-semibold text-muted">+ #${esc(t)}</button>`).join('')}
          </div>
        </div>
        <div>
          <label class="${labelCls}">اتصال به کتاب، مقاله یا منبع (اختیاری)</label>
          <select name="resourceId" class="${inputCls}">
            <option value="">بدون اتصال به منبع</option>
            ${(state.resources || []).map((r) => `<option value="${r.id}"${curResId === r.id ? ' selected' : ''}>${esc(r.title)} (${esc(r.category)})</option>`).join('')}
          </select>
        </div>
        <div class="space-y-1.5">
          <div class="flex items-center justify-between gap-2 flex-wrap">
            <label class="${labelCls} !mb-0">متن یادداشت (پشتیبانی از Markdown و چک‌لیست)</label>
            <div class="flex items-center gap-1">
              <button type="button" data-md-fmt="bold" title="بولد" class="h-7 px-2 rounded-lg bg-subtle hover:bg-brand-50 hover:text-brand-700 text-[11px] font-bold text-ink">B</button>
              <button type="button" data-md-fmt="heading" title="تیتر" class="h-7 px-2 rounded-lg bg-subtle hover:bg-brand-50 hover:text-brand-700 text-[11px] font-bold text-ink">H</button>
              <button type="button" data-md-fmt="bullet" title="لیست بولت" class="h-7 px-2 rounded-lg bg-subtle hover:bg-brand-50 hover:text-brand-700 text-[11px] font-bold text-ink">•</button>
              <button type="button" data-md-fmt="check" title="چک‌لیست قابل تیک‌زدن" class="h-7 px-2 rounded-lg bg-subtle hover:bg-brand-50 hover:text-brand-700 text-[11px] font-bold text-ink">☑</button>
              <button type="button" data-md-fmt="quote" title="نقل‌قول" class="h-7 px-2 rounded-lg bg-subtle hover:bg-brand-50 hover:text-brand-700 text-[11px] font-bold text-ink">❝</button>
            </div>
          </div>
          <textarea id="mindContentTextarea" name="content" rows="6" required placeholder="یادداشت، نقل‌قول (>) یا چک‌لیست (- [ ] مورد اول) را اینجا بنویسید..." class="w-full bg-subtle/70 border border-line rounded-2xl p-3.5 text-[13px] text-ink leading-relaxed focus:outline-none focus:bg-surface">${esc(item && item.content || '')}</textarea>
        </div>
      `;
    } else if (ui.modalMode === 'goal') {
      fields = `
        <div><label class="${labelCls}">عنوان هدف</label><input name="title" required value="${esc(item && item.title || '')}" placeholder="مثلاً یادگیری یک مهارت جدید..." class="${inputCls}" /></div>
        <div class="grid grid-cols-2 gap-2.5">
          <div><label class="${labelCls}">افق زمانی</label><select name="horizon" class="${inputCls}">
            <option value="کوتاه‌مدت"${item && item.horizon === 'کوتاه‌مدت' ? ' selected' : ''}>کوتاه‌مدت</option>
            <option value="میان‌مدت"${!item || item.horizon === 'میان‌مدت' ? ' selected' : ''}>میان‌مدت</option>
            <option value="بلندمدت"${item && item.horizon === 'بلندمدت' ? ' selected' : ''}>بلندمدت</option>
          </select></div>
          <div><label class="${labelCls}">تاریخ هدف (شمسی)</label><input name="targetDate" value="${esc(item && item.targetDate || '')}" placeholder="مثلاً اسفند ۱۴۰۵" class="${inputCls}" /></div>
        </div>
        ${item ? '' : `<div><label class="${labelCls}">گام‌های اولیه (هر خط یک گام)</label><textarea name="milestonesText" rows="3" placeholder="گام اول&#10;گام دوم&#10;گام سوم" class="w-full bg-subtle/70 border border-line rounded-2xl p-3.5 text-[13px] text-ink focus:outline-none focus:bg-surface"></textarea></div>`}
      `;
    } else if (ui.modalMode === 'shopping') {
      fields = `
        <div><label class="${labelCls}">نام قلم خرید</label><input name="title" required value="${esc(item && item.title || '')}" placeholder="مثلاً نان، برنج، میوه..." class="${inputCls}" /></div>
        <div class="grid grid-cols-2 gap-2.5">
          <div><label class="${labelCls}">مقدار (اختیاری)</label><input name="qty" value="${esc(item && item.qty || '')}" placeholder="مثلاً ۲ کیلو" class="${inputCls}" /></div>
          <div><label class="${labelCls}">دسته‌بندی</label><select name="category" class="${inputCls}">
            ${SHOPPING_CATS.map((c) => `<option value="${c}"${item && item.category === c ? ' selected' : ''}>${c}</option>`).join('')}
          </select></div>
        </div>
      `;
    } else if (ui.modalMode === 'outing') {
      fields = `
        <div><label class="${labelCls}">عنوان برنامه بیرون یا دورهمی</label><input name="title" required value="${esc(item && item.title || '')}" placeholder="مثلاً سفر یک‌روزه، شام خانوادگی..." class="${inputCls}" /></div>
        <div><label class="${labelCls}">تاریخ شمسی</label>${jalaliDatePickerHtml('out', (item && item.dateKey) || getOffsetDateKey(1))}</div>
        <div class="grid grid-cols-2 gap-2.5">
          <div><label class="${labelCls}">ساعت</label><input name="time" dir="ltr" type="time" value="${esc(item && item.time || '17:30')}" class="${inputCls}" /></div>
          <div><label class="${labelCls}">همراهان</label><input name="companions" value="${esc(item && item.companions || '')}" placeholder="مثلاً با همسرم / خانواده" class="${inputCls}" /></div>
        </div>
        <div><label class="${labelCls}">مکان</label><input name="location" value="${esc(item && item.location || '')}" placeholder="مثلاً پارک یا رستوران..." class="${inputCls}" /></div>
        <label class="flex items-center gap-2 text-[12px] font-semibold text-ink cursor-pointer">
          <input name="reminder" type="checkbox" class="w-4 h-4 accent-brand-600"${!item || item.reminder ? ' checked' : ''} />
          <span>ارسال یادآور در ساعت برنامه</span>
        </label>
        ${renderExtraRemindersBox('outing', (item && item.dateKey) || getOffsetDateKey(1))}
      `;
    } else if (ui.modalMode === 'familyTask') {
      fields = `
        <div><label class="${labelCls}">عنوان کار یا هماهنگی خانوادگی</label><input name="title" required value="${esc(item && item.title || '')}" placeholder="مثلاً تعمیر شیر آب، خرید هدیه..." class="${inputCls}" /></div>
        <div><label class="${labelCls}">مسئول انجام</label><select name="assignee" class="${inputCls}">
          <option value="مشترک"${!item || item.assignee === 'مشترک' ? ' selected' : ''}>مشترک</option>
          <option value="خودم"${item && item.assignee === 'خودم' ? ' selected' : ''}>خودم</option>
          <option value="همسرم"${item && item.assignee === 'همسرم' ? ' selected' : ''}>همسرم</option>
        </select></div>
      `;
    } else if (ui.modalMode === 'project') {
      fields = `
        <div><label class="${labelCls}">عنوان پروژه</label><input name="title" required value="${esc(item && item.title || '')}" placeholder="مثلاً طراحی سایت، نگارش کتاب..." class="${inputCls}" /></div>
        <div class="grid grid-cols-2 gap-2.5">
          <div><label class="${labelCls}">وضعیت</label><select name="status" class="${inputCls}">
            ${PROJECT_STATUSES.map((s) => `<option value="${s.id}"${item && item.status === s.id ? ' selected' : ''}>${s.label}</option>`).join('')}
          </select></div>
          <div><label class="${labelCls}">موعد (اختیاری)</label><input name="deadline" value="${esc(item && item.deadline || '')}" placeholder="مثلاً بهمن ۱۴۰۵" class="${inputCls}" /></div>
        </div>
        <div><label class="${labelCls}">اتصال به هدف (اختیاری)</label><select name="goalId" class="${inputCls}">
          <option value="">بدون اتصال به هدف</option>
          ${state.goals.map((g) => `<option value="${g.id}"${item && item.goalId === g.id ? ' selected' : ''}>${esc(g.title)}</option>`).join('')}
        </select></div>
        <div><label class="${labelCls}">توضیح کوتاه</label><textarea name="note" rows="2" placeholder="هدف و خروجی این پروژه..." class="w-full bg-subtle/70 border border-line rounded-2xl p-3 text-[13px] text-ink focus:outline-none focus:bg-surface">${esc(item && item.note || '')}</textarea></div>
        ${item ? '' : `<div><label class="${labelCls}">زیرکارهای اولیه (هر خط یک مورد)</label><textarea name="tasksText" rows="3" placeholder="کار اول&#10;کار دوم" class="w-full bg-subtle/70 border border-line rounded-2xl p-3 text-[13px] text-ink focus:outline-none focus:bg-surface"></textarea></div>`}
      `;
    } else if (ui.modalMode === 'bill') {
      const curDay = (item && item.dayOfMonth) ? Number(item.dayOfMonth) : 1;
      fields = `
        <div><label class="${labelCls}">عنوان قبض، قسط یا اشتراک</label><input name="title" required value="${esc(item && item.title || '')}" placeholder="مثلاً اینترنت ماهانه، اجاره، اشتراک..." class="${inputCls}" /></div>
        <div class="grid grid-cols-2 gap-2.5">
          <div><label class="${labelCls}">مبلغ تقریبی (تومان)</label><input name="amount" value="${esc(item && item.amount || '')}" placeholder="مثلاً ۲۵۰,۰۰۰" class="${inputCls}" /></div>
          <div><label class="${labelCls}">دسته‌بندی</label><select name="category" class="${inputCls}">
            ${BILL_CATS.map((c) => `<option value="${c}"${item && item.category === c ? ' selected' : ''}>${c}</option>`).join('')}
          </select></div>
        </div>
        <div><label class="${labelCls}">روز سررسید در هر ماه شمسی</label><select name="dayOfMonth" class="${inputCls}">
          ${Array.from({ length: 31 }, (_, i) => i + 1).map((d) => `<option value="${d}"${curDay === d ? ' selected' : ''}>روز ${fmt(d)} هر ماه</option>`).join('')}
        </select></div>
        <label class="flex items-center gap-2 text-[12px] font-semibold text-ink cursor-pointer">
          <input name="reminder" type="checkbox" class="w-4 h-4 accent-brand-600"${!item || item.reminder ? ' checked' : ''} />
          <span>یادآوری در روز سررسید</span>
        </label>
      `;
    } else if (ui.modalMode === 'idea') {
      fields = `
        <div><label class="${labelCls}">عنوان ایده</label><input name="title" required value="${esc(item && item.title || '')}" placeholder="مثلاً ایده یک محصول یا مقاله..." class="${inputCls}" /></div>
        <div class="grid grid-cols-2 gap-2.5">
          <div><label class="${labelCls}">حوزه</label><input name="domain" value="${esc(item && item.domain || '')}" placeholder="مثلاً پژوهش، کسب‌وکار، خانواده" class="${inputCls}" /></div>
          <div><label class="${labelCls}">مرحله</label><select name="stage" class="${inputCls}">
            ${IDEA_STAGES.map((s) => `<option value="${s.id}"${item && item.stage === s.id ? ' selected' : ''}>${s.label}</option>`).join('')}
          </select></div>
        </div>
        <div><label class="${labelCls}">شرح ایده</label><textarea name="content" rows="4" placeholder="جزئیات ایده و چرا ارزشمند است..." class="w-full bg-subtle/70 border border-line rounded-2xl p-3.5 text-[13px] text-ink focus:outline-none focus:bg-surface">${esc(item && item.content || '')}</textarea></div>
      `;
    }

    form.innerHTML = fields + `
      <div class="flex items-center gap-2 pt-2">
        <button type="submit" class="flex-1 h-11 rounded-2xl bg-brand-600 hover:bg-brand-700 text-white text-[14px] font-bold">ذخیره</button>
        <button type="button" id="cancelModalInnerBtn" class="h-11 px-4 rounded-2xl bg-subtle text-ink text-[13px] font-bold">انصراف</button>
      </div>
    `;
  }

  // --- Main Render ---
  function render() {
    applyTheme();
    renderNav();
    renderSearch();
    const main = document.getElementById('mainContent');
    if (ui.tab === 'today') main.innerHTML = renderTodayTab();
    else if (ui.tab === 'work') main.innerHTML = renderWorkTab();
    else if (ui.tab === 'mind') main.innerHTML = renderMindTab();
    else if (ui.tab === 'family') main.innerHTML = renderFamilyTab();
    else main.innerHTML = renderSettingsTab();

    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      window.lucide.createIcons();
    }
  }

  // --- Global Delegated Listeners ---
  document.addEventListener('click', async (e) => {
    const navBtn = e.target.closest('[data-nav]');
    if (navBtn) {
      ui.tab = navBtn.getAttribute('data-nav');
      render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (e.target.closest('#openMenuDrawerBtn')) {
      openMenuDrawer(false);
      return;
    }
    if (e.target.closest('#closeMenuDrawerBtn') || e.target.id === 'menuDrawer') {
      closeMenuDrawer();
      return;
    }
    if (e.target.closest('#drawerOpenSettingsBtn')) {
      closeMenuDrawer();
      ui.tab = 'settings';
      render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const jumpBtn = e.target.closest('[data-jump]');
    if (jumpBtn) {
      const [tab, sub] = jumpBtn.getAttribute('data-jump').split(':');
      ui.tab = tab;
      if (tab === 'today' && sub) ui.todaySub = sub;
      if (tab === 'work' && sub) ui.workSub = sub;
      if (tab === 'mind' && sub) ui.mindSub = sub;
      if (tab === 'family' && sub) ui.familySub = sub;
      ui.searchQuery = '';
      const sinp = document.getElementById('globalSearchInput');
      if (sinp) sinp.value = '';
      closeMenuDrawer();
      render();
      return;
    }

    const todaySub = e.target.closest('[data-today-sub]');
    if (todaySub) { ui.todaySub = todaySub.getAttribute('data-today-sub'); render(); return; }

    const workSub = e.target.closest('[data-work-sub]');
    if (workSub) { ui.workSub = workSub.getAttribute('data-work-sub'); render(); return; }

    const mindSub = e.target.closest('[data-mind-sub]');
    if (mindSub) { ui.mindSub = mindSub.getAttribute('data-mind-sub'); render(); return; }

    const resCat = e.target.closest('[data-res-cat]');
    if (resCat) { ui.resCatFilter = resCat.getAttribute('data-res-cat'); render(); return; }

    const resStF = e.target.closest('[data-res-status-filter]');
    if (resStF) { ui.resStatusFilter = resStF.getAttribute('data-res-status-filter'); render(); return; }

    const resToNote = e.target.closest('[data-res-to-note]');
    if (resToNote) {
      const r = (state.resources || []).find((x) => x.id === resToNote.getAttribute('data-res-to-note'));
      if (r) {
        ui.pendingNoteResourceId = r.id;
        openModal('mind', null);
        const f = document.getElementById('itemModalForm');
        if (f) {
          const tInp = f.querySelector('[name="title"]');
          const tagSel = f.querySelector('[name="tag"]');
          if (tInp) tInp.value = `یادداشت: ${r.title}`;
          if (tagSel) tagSel.value = 'مطالعه و کتاب';
        }
      }
      return;
    }

    const mindTag = e.target.closest('[data-mind-tag]');
    if (mindTag) { ui.mindTagFilter = mindTag.getAttribute('data-mind-tag'); render(); return; }

    const mindToIdea = e.target.closest('[data-mind-to-idea]');
    if (mindToIdea) {
      const n = state.mindNotes.find((x) => x.id === mindToIdea.getAttribute('data-mind-to-idea'));
      if (n) {
        state.ideas.unshift({ id: uid('id'), title: n.title, domain: n.tag || 'ذهن و دانش', stage: 'spark', content: n.content || '' });
        persist(false);
        ui.tab = 'work';
        ui.workSub = 'ideas';
        render();
        showToast('یادداشت به بانک ایده‌ها اضافه شد');
      }
      return;
    }

    const calNav = e.target.closest('[data-cal-nav]');
    if (calNav) {
      const delta = Number(calNav.getAttribute('data-cal-nav'));
      ui.calMonth += delta;
      if (ui.calMonth < 1) { ui.calMonth = 12; ui.calYear--; }
      if (ui.calMonth > 12) { ui.calMonth = 1; ui.calYear++; }
      render();
      return;
    }

    const calDay = e.target.closest('[data-cal-day]');
    if (calDay) { ui.calSelectedKey = calDay.getAttribute('data-cal-day'); render(); return; }

    const pSub = e.target.closest('[data-personal-sub]');
    if (pSub) { ui.personalSub = pSub.getAttribute('data-personal-sub'); render(); return; }

    const fSub = e.target.closest('[data-family-sub]');
    if (fSub) { ui.familySub = fSub.getAttribute('data-family-sub'); render(); return; }

    const prSub = e.target.closest('[data-projects-sub]');
    if (prSub) { ui.projectsSub = prSub.getAttribute('data-projects-sub'); render(); return; }

    const cDay = e.target.closest('[data-class-day]');
    if (cDay) { ui.selectedClassDay = Number(cDay.getAttribute('data-class-day')); render(); return; }

    const tFilt = e.target.closest('[data-task-filter]');
    if (tFilt) { ui.taskFilter = tFilt.getAttribute('data-task-filter'); render(); return; }

    const sCat = e.target.closest('[data-shop-cat]');
    if (sCat) { ui.shoppingCatFilter = sCat.getAttribute('data-shop-cat'); render(); return; }

    const pFilt = e.target.closest('[data-proj-filter]');
    if (pFilt) { ui.projectStatusFilter = pFilt.getAttribute('data-proj-filter'); render(); return; }

    const openM = e.target.closest('[data-open-modal]');
    if (openM) { openModal(openM.getAttribute('data-open-modal'), null); return; }

    const mType = e.target.closest('[data-modal-type]');
    if (mType) {
      const targetType = mType.getAttribute('data-modal-type');
      const sp = ui.pendingSharePrefill;
      openModal(targetType, null, sp ? mapShareToPrefill(targetType, sp) : null);
      return;
    }

    if (e.target.closest('#cancelModalInnerBtn') || e.target.closest('#closeItemModalBtn')) {
      closeModal();
      return;
    }

    const sendTodayBtn = e.target.closest('[data-send-today]');
    if (sendTodayBtn) {
      sendItemToToday(
        sendTodayBtn.getAttribute('data-send-today'),
        sendTodayBtn.getAttribute('data-send-title'),
        sendTodayBtn.getAttribute('data-send-source')
      );
      return;
    }

    if (e.target.closest('#moveOpenToTodayBtn')) {
      const todayKey = getTodayMeta().dateKey;
      state.personalTasks.forEach((t) => { if (!t.done) t.dueDateKey = todayKey; });
      persist(false);
      render();
      showToast('همه کارهای باز به «امروز» منتقل شدند');
      return;
    }

    if (e.target.closest('#exportClassesIcsBtn')) { exportClassesIcs(); return; }

    const editBtn = e.target.closest('[data-edit-item]');
    if (editBtn) {
      const [kind, id] = editBtn.getAttribute('data-edit-item').split(':');
      const map = { task: state.personalTasks, routine: state.routines || [], class: state.classes, mind: state.mindNotes, idea: state.ideas, resource: state.resources || [], goal: state.goals, project: state.projects, shopping: state.shopping, outing: state.outings, familyTask: state.familyTasks, bill: state.bills || [] };
      const found = (map[kind] || []).find((x) => x.id === id);
      if (found) openModal(kind, found);
      return;
    }

    const presetRem = e.target.closest('[data-add-rem-preset]');
    if (presetRem) {
      const form = document.getElementById('itemModalForm');
      const preset = presetRem.getAttribute('data-add-rem-preset');
      const getVal = (name, fallback) => {
        const el = form && form.querySelector(`[name="${name}"]`);
        return el && el.value ? el.value : fallback;
      };
      const isWeekly = (ui.modalMode === 'class' || ui.modalMode === 'routine');
      const baseTime = ui.modalMode === 'class' ? getVal('startTime', '10:00') : getVal('time', '09:00');
      let baseDateKey = getTodayMeta().dateKey;
      if (ui.modalMode === 'task' || ui.modalMode === 'outing') {
        const pfx = ui.modalMode === 'outing' ? 'out' : 'due';
        const jy = Number(getVal(pfx + 'Year', getTodayMeta().j.jy));
        const jm = Number(getVal(pfx + 'Month', getTodayMeta().j.jm));
        const jd = Math.min(getJalaliMonthLength(jy, jm), Math.max(1, Number(getVal(pfx + 'Day', getTodayMeta().j.jd))));
        baseDateKey = jalaliToDateKey(jy, jm, jd);
      }
      const baseWd = Number(getVal('weekday', getTodayMeta().faWeekdayIndex));
      let newRem = null;
      if (preset === 'm30' || preset === 'm60') {
        const delta = preset === 'm30' ? -30 : -60;
        const shifted = shiftTimeMinutes(baseTime, delta);
        if (isWeekly) {
          newRem = { id: uid('xr'), kind: 'weekly', weekday: (baseWd + shifted.dayShift + 7) % 7, time: shifted.time };
        } else {
          newRem = { id: uid('xr'), kind: 'date', dateKey: shiftDateKeyByDays(baseDateKey, shifted.dayShift), time: shifted.time };
        }
      } else if (preset === 'prevEve') {
        if (isWeekly) {
          newRem = { id: uid('xr'), kind: 'weekly', weekday: (baseWd + 6) % 7, time: '20:00' };
        } else {
          newRem = { id: uid('xr'), kind: 'date', dateKey: shiftDateKeyByDays(baseDateKey, -1), time: '20:00' };
        }
      } else if (preset === 'prevDay') {
        newRem = { id: uid('xr'), kind: 'date', dateKey: shiftDateKeyByDays(baseDateKey, -1), time: baseTime || '09:00' };
      }
      if (newRem) {
        if (!ui.modalExtraReminders) ui.modalExtraReminders = [];
        const dup = ui.modalExtraReminders.some((x) => x.kind === newRem.kind && x.time === newRem.time && (x.kind === 'weekly' ? x.weekday === newRem.weekday : x.dateKey === newRem.dateKey));
        if (!dup) ui.modalExtraReminders.push(newRem);
        const box = document.getElementById('extraRemindersList');
        if (box) { box.innerHTML = renderExtraRemindersListHtml(); if (window.lucide) lucide.createIcons(); }
      }
      return;
    }

    if (e.target.closest('#addCustomExtraRemBtn')) {
      const form = document.getElementById('itemModalForm');
      const kindSel = document.getElementById('extraRemKindSel');
      const kind = (kindSel && kindSel.value === 'weekly') ? 'weekly' : 'date';
      const timeVal = (document.getElementById('extraRemTime')?.value || '09:00').trim();
      let newRem = null;
      if (kind === 'weekly') {
        const wd = Number(document.getElementById('extraRemWeekday')?.value || 0);
        newRem = { id: uid('xr'), kind: 'weekly', weekday: wd, time: timeVal };
      } else {
        const jy = Number(form?.querySelector('[name="exRemYear"]')?.value || getTodayMeta().j.jy);
        const jm = Number(form?.querySelector('[name="exRemMonth"]')?.value || getTodayMeta().j.jm);
        const jd = Math.min(getJalaliMonthLength(jy, jm), Math.max(1, Number(form?.querySelector('[name="exRemDay"]')?.value || 1)));
        newRem = { id: uid('xr'), kind: 'date', dateKey: jalaliToDateKey(jy, jm, jd), time: timeVal };
      }
      if (!ui.modalExtraReminders) ui.modalExtraReminders = [];
      const dup = ui.modalExtraReminders.some((x) => x.kind === newRem.kind && x.time === newRem.time && (x.kind === 'weekly' ? x.weekday === newRem.weekday : x.dateKey === newRem.dateKey));
      if (!dup) ui.modalExtraReminders.push(newRem);
      const box = document.getElementById('extraRemindersList');
      if (box) { box.innerHTML = renderExtraRemindersListHtml(); if (window.lucide) lucide.createIcons(); }
      showToast('یادآور اضافه شد');
      return;
    }

    const delAttach = e.target.closest('[data-del-modal-attach]');
    if (delAttach) {
      const idx = parseInt(delAttach.getAttribute('data-del-modal-attach'), 10);
      if (!isNaN(idx) && ui.modalAttachments) {
        ui.modalAttachments.splice(idx, 1);
        const box = document.getElementById('resAttachmentsPreview');
        if (box) { box.innerHTML = renderModalAttachmentsHtml(); if (window.lucide) lucide.createIcons(); }
      }
      return;
    }

    const viewAtt = e.target.closest('[data-view-attach]');
    if (viewAtt) {
      const [rid, aid] = viewAtt.getAttribute('data-view-attach').split(':');
      const r = (state.resources || []).find((x) => x.id === rid);
      const att = r && (r.attachments || []).find((a) => a.id === aid);
      if (att) openAttachmentLightbox(att);
      return;
    }

    const dlAtt = e.target.closest('[data-download-attach]');
    if (dlAtt) {
      const [rid, aid] = dlAtt.getAttribute('data-download-attach').split(':');
      const r = (state.resources || []).find((x) => x.id === rid);
      const att = r && (r.attachments || []).find((a) => a.id === aid);
      if (att && att.dataUrl) {
        const a = document.createElement('a');
        a.href = att.dataUrl;
        a.download = att.name || 'saman-file';
        a.click();
      }
      return;
    }

    if (e.target.closest('#closeLightboxBtn') || e.target.id === 'attachmentLightbox') {
      closeAttachmentLightbox();
      return;
    }

    const delExtraRem = e.target.closest('[data-del-extra-rem]');
    if (delExtraRem) {
      const idx = parseInt(delExtraRem.getAttribute('data-del-extra-rem'), 10);
      if (!isNaN(idx) && ui.modalExtraReminders) {
        ui.modalExtraReminders.splice(idx, 1);
        const box = document.getElementById('extraRemindersList');
        if (box) { box.innerHTML = renderExtraRemindersListHtml(); if (window.lucide) lucide.createIcons(); }
      }
      return;
    }

    const delBtn = e.target.closest('[data-delete-item]');
    if (delBtn) {
      const [col, id] = delBtn.getAttribute('data-delete-item').split(':');
      if (Array.isArray(state[col])) {
        state[col] = state[col].filter((x) => x.id !== id);
        if (!state.deletedIds) state.deletedIds = {};
        state.deletedIds[id] = Date.now();
        const isFam = col === 'shopping' || col === 'outings' || col === 'familyTasks';
        persist(isFam);
        render();
        showToast('حذف شد');
      }
      return;
    }

    if (e.target.closest('#toggleAllRoutinesBtn')) {
      ui.showAllRoutines = !ui.showAllRoutines;
      render();
      return;
    }

    const rtBtn = e.target.closest('[data-toggle-routine]');
    if (rtBtn) {
      const rid = rtBtn.getAttribute('data-toggle-routine');
      const todayKey = getTodayMeta().dateKey;
      if (!state.routineLogs) state.routineLogs = {};
      if (!state.routineLogs[todayKey]) state.routineLogs[todayKey] = {};
      state.routineLogs[todayKey][rid] = !state.routineLogs[todayKey][rid];
      persist(false);
      render();
      return;
    }

    const schedTodayBtn = e.target.closest('[data-schedule-today]');
    if (schedTodayBtn) {
      const t = state.personalTasks.find((x) => x.id === schedTodayBtn.getAttribute('data-schedule-today'));
      if (t) {
        t.dueDateKey = getTodayMeta().dateKey;
        persist(false);
        render();
        showToast('به لیست امروز اضافه شد');
      }
      return;
    }

    const ptBtn = e.target.closest('[data-toggle-ptask]');
    if (ptBtn) {
      const t = state.personalTasks.find((x) => x.id === ptBtn.getAttribute('data-toggle-ptask'));
      if (t) {
        t.done = !t.done;
        if (t.sourceRef) syncLinkedSourceCompletion(t.sourceRef, t.done);
        persist(false);
        render();
      }
      return;
    }

    const ftBtn = e.target.closest('[data-toggle-ftask]');
    if (ftBtn) {
      const t = state.familyTasks.find((x) => x.id === ftBtn.getAttribute('data-toggle-ftask'));
      if (t) { t.done = !t.done; t.updatedAt = Date.now(); persist(true); render(); }
      return;
    }

    const pinBtn = e.target.closest('[data-pin-mind]');
    if (pinBtn) {
      const n = state.mindNotes.find((x) => x.id === pinBtn.getAttribute('data-pin-mind'));
      if (n) { n.pinned = !n.pinned; persist(false); render(); }
      return;
    }

    const msBtn = e.target.closest('[data-toggle-milestone]');
    if (msBtn) {
      const [gid, mid] = msBtn.getAttribute('data-toggle-milestone').split(':');
      const g = state.goals.find((x) => x.id === gid);
      const m = g && (g.milestones || []).find((x) => x.id === mid);
      if (m) { m.done = !m.done; persist(false); render(); }
      return;
    }

    const shBtn = e.target.closest('[data-toggle-shop]');
    if (shBtn) {
      const s = state.shopping.find((x) => x.id === shBtn.getAttribute('data-toggle-shop'));
      if (s) { s.done = !s.done; s.updatedAt = Date.now(); persist(true); render(); }
      return;
    }

    if (e.target.closest('#clearDoneShoppingBtn')) {
      state.shopping = state.shopping.filter((s) => !s.done);
      persist(true);
      render();
      showToast('اقلام خریداری‌شده پاک شدند');
      return;
    }

    const outBtn = e.target.closest('[data-toggle-outing]');
    if (outBtn) {
      const o = state.outings.find((x) => x.id === outBtn.getAttribute('data-toggle-outing'));
      if (o) { o.done = !o.done; o.updatedAt = Date.now(); persist(true); render(); }
      return;
    }

    const ocBtn = e.target.closest('[data-toggle-outing-check]');
    if (ocBtn) {
      const [oid, cid] = ocBtn.getAttribute('data-toggle-outing-check').split(':');
      const o = state.outings.find((x) => x.id === oid);
      const c = o && (o.checklist || []).find((x) => x.id === cid);
      if (c) { c.done = !c.done; o.updatedAt = Date.now(); persist(true); render(); }
      return;
    }

    const pTaskBtn = e.target.closest('[data-toggle-proj-task]');
    if (pTaskBtn) {
      const [pid, tid] = pTaskBtn.getAttribute('data-toggle-proj-task').split(':');
      const p = state.projects.find((x) => x.id === pid);
      const t = p && (p.tasks || []).find((x) => x.id === tid);
      if (t) { t.done = !t.done; t.updatedAt = Date.now(); persist(false); render(); }
      return;
    }

    const promoBtn = e.target.closest('[data-promote-idea]');
    if (promoBtn) {
      const ideaId = promoBtn.getAttribute('data-promote-idea');
      const idea = state.ideas.find((x) => x.id === ideaId);
      if (idea) {
        state.projects.unshift({
          id: uid('pr'),
          title: idea.title,
          status: 'planning',
          deadline: '',
          note: idea.content || '',
          tasks: [{ id: uid('prt'), text: 'تعیین گام اول اجرا', done: false }]
        });
        state.ideas = state.ideas.filter((x) => x.id !== ideaId);
        ui.tab = 'work';
        ui.workSub = 'projects';
        persist(false);
        render();
        showToast('ایده با موفقیت به پروژه تبدیل شد');
      }
      return;
    }

    const themeBtn = e.target.closest('[data-set-theme]');
    if (themeBtn) {
      state.theme = themeBtn.getAttribute('data-set-theme');
      persist(false);
      render();
      showToast('تم ظاهری تغییر کرد');
      return;
    }

    const syncScopeBtn = e.target.closest('[data-sync-scope]');
    if (syncScopeBtn) {
      syncConfig.familyOnly = syncScopeBtn.getAttribute('data-sync-scope') === 'family';
      saveSyncConfig();
      render();
      showToast(syncConfig.familyOnly ? 'حالت همگام‌سازی فقط خانواده فعال شد' : 'حالت همگام‌سازی کامل شخصی انتخاب شد');
      return;
    }

    if (e.target.closest('#enableRemindersBtn')) {
      state.remindersEnabled = true;
      persist(false);
      if ('Notification' in window && Notification.permission === 'default') {
        try { await Notification.requestPermission(); } catch (err) {}
      }
      fireReminderNotification('تست یادآور سامان', 'یادآور کلاس‌ها و کارهای زمان‌دار فعال است.');
      return;
    }

    if (e.target.closest('#exportJsonBtn')) {
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `saman-backup-${getTodayMeta().dateKey}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast('فایل پشتیبان دانلود شد');
      return;
    }

    if (e.target.closest('#resetEmptyBtn')) {
      openConfirm(
        'پاک‌سازی و شروع از صفر',
        'همه موارد فعلی پاک می‌شوند تا برنامه را کاملاً خالی و با اطلاعات خودتان شروع کنید. مطمئن هستید؟',
        () => {
          state = {
            theme: state.theme || 'teal',
            remindersEnabled: true,
            updatedAt: Date.now(),
            familyUpdatedAt: Date.now(),
            classes: [], personalTasks: [], mindNotes: [], goals: [],
            shopping: [], outings: [], familyTasks: [], projects: [], ideas: [], resources: [], routines: [], routineLogs: {}, focusLogs: {}, dailyReflections: {}, bills: [], weeklyReviews: {}
          };
          persist(true);
          render();
          showToast('برنامه آماده شروع از صفر است');
        }
      );
      return;
    }

    if (e.target.closest('#connectGistBtn')) {
      const token = (document.getElementById('syncTokenInput').value || '').trim();
      const gistId = normalizeGistId(document.getElementById('syncGistInput').value || '');
      if (!token) { showToast('لطفاً توکن گیت‌هاب را وارد کنید'); return; }
      try {
        if (!gistId) {
          const newId = await createSyncGist(token);
          showToast(`فضای ابری ساخته شد (${newId.slice(0, 8)}...)`);
        } else {
          syncConfig.token = token;
          syncConfig.gistId = gistId;
          saveSyncConfig();
          const ok = await pullFromGist(false, true);
          if (!ok) return;
        }
        render();
      } catch (err) {}
      return;
    }

    if (e.target.closest('#pullGistBtn')) {
      await pullFromGist(false, true);
      return;
    }
  });

  document.addEventListener('change', (e) => {
    const stSel = e.target.closest('[data-proj-status]');
    if (stSel) {
      const p = state.projects.find((x) => x.id === stSel.getAttribute('data-proj-status'));
      if (p) { p.status = stSel.value; persist(false); render(); }
      return;
    }
    const resStSel = e.target.closest('[data-res-status]');
    if (resStSel) {
      const r = (state.resources || []).find((x) => x.id === resStSel.getAttribute('data-res-status'));
      if (r) { r.status = resStSel.value; persist(false); render(); }
      return;
    }
    if (e.target.id === 'importJsonInput' && e.target.files && e.target.files[0]) {
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result || '{}'));
          if (!parsed || typeof parsed !== 'object') throw new Error();
          state = Object.assign(buildDefaultData(), parsed);
          persist(true);
          render();
          showToast('فایل پشتیبان با موفقیت بازیابی شد');
        } catch (err) {
          showToast('فایل انتخاب‌شده معتبر نیست');
        }
      };
      reader.readAsText(e.target.files[0]);
    }
  });

  document.addEventListener('submit', (e) => {
    if (e.target.id === 'inlineShoppingForm') {
      e.preventDefault();
      const title = (document.getElementById('inlineShopTitle').value || '').trim();
      const qty = (document.getElementById('inlineShopQty').value || '').trim();
      const category = document.getElementById('inlineShopCat').value;
      if (!title) return;
      state.shopping.unshift({ id: uid('sh'), title, qty, category, done: false, updatedAt: Date.now() });
      persist(true);
      render();
      showToast('به لیست خرید اضافه شد');
      return;
    }

    const msForm = e.target.closest('[data-add-milestone-form]');
    if (msForm) {
      e.preventDefault();
      const gid = msForm.getAttribute('data-add-milestone-form');
      const inp = msForm.querySelector('input');
      const text = (inp && inp.value || '').trim();
      const g = state.goals.find((x) => x.id === gid);
      if (g && text) {
        if (!g.milestones) g.milestones = [];
        g.milestones.push({ id: uid('ms'), text, done: false });
        persist(false);
        render();
      }
      return;
    }

    const ocForm = e.target.closest('[data-add-outing-check-form]');
    if (ocForm) {
      e.preventDefault();
      const oid = ocForm.getAttribute('data-add-outing-check-form');
      const inp = ocForm.querySelector('input');
      const text = (inp && inp.value || '').trim();
      const o = state.outings.find((x) => x.id === oid);
      if (o && text) {
        if (!o.checklist) o.checklist = [];
        o.checklist.push({ id: uid('oc'), text, done: false });
        o.updatedAt = Date.now();
        persist(true);
        render();
      }
      return;
    }

    const prForm = e.target.closest('[data-add-proj-task-form]');
    if (prForm) {
      e.preventDefault();
      const pid = prForm.getAttribute('data-add-proj-task-form');
      const inp = prForm.querySelector('input');
      const text = (inp && inp.value || '').trim();
      const p = state.projects.find((x) => x.id === pid);
      if (p && text) {
        if (!p.tasks) p.tasks = [];
        p.tasks.push({ id: uid('prt'), text, done: false });
        persist(false);
        render();
      }
      return;
    }

    if (e.target.id === 'itemModalForm') {
      e.preventDefault();
      const fd = new FormData(e.target);
      const get = (k) => String(fd.get(k) || '').trim();
      let isFam = false;

      if (ui.modalMode === 'task') {
        const jy = Number(get('dueYear')) || getTodayMeta().j.jy;
        const jm = Number(get('dueMonth')) || getTodayMeta().j.jm;
        const jd = Math.min(getJalaliMonthLength(jy, jm), Math.max(1, Number(get('dueDay')) || 1));
        const patch = {
          title: get('title'),
          priority: get('priority') || 'medium',
          dueDateKey: jalaliToDateKey(jy, jm, jd),
          time: get('time'),
          reminder: fd.get('reminder') === 'on',
          extraReminders: (ui.modalExtraReminders || []).slice(),
          updatedAt: Date.now()
        };
        if (ui.editingId) {
          state.personalTasks = state.personalTasks.map((t) => (t.id === ui.editingId ? Object.assign({}, t, patch) : t));
        } else {
          state.personalTasks.unshift(Object.assign({ id: uid('pt'), done: false, createdAt: Date.now() }, patch));
        }
      } else if (ui.modalMode === 'routine') {
        if (!state.routines) state.routines = [];
        const obj = {
          id: ui.editingId || uid('rt'),
          title: get('title'),
          period: get('period') || 'صبح',
          repeat: get('repeat') || 'daily',
          weekday: Number(get('weekday') || 0),
          monthDay: Number(get('monthDay') || 1),
          time: get('time') || '',
          note: get('note'),
          reminder: fd.get('reminder') === 'on',
          extraReminders: (ui.modalExtraReminders || []).slice(),
          updatedAt: Date.now()
        };
        if (ui.editingId) state.routines = state.routines.map((r) => (r.id === ui.editingId ? obj : r));
        else state.routines.push(obj);
      } else if (ui.modalMode === 'class') {
        const obj = {
          id: ui.editingId || uid('cls'),
          title: get('title'),
          weekday: Number(get('weekday')),
          startTime: get('startTime') || '10:00',
          endTime: get('endTime') || '11:30',
          location: get('location'),
          note: get('note'),
          reminder: fd.get('reminder') === 'on',
          extraReminders: (ui.modalExtraReminders || []).slice(),
          updatedAt: Date.now()
        };
        if (ui.editingId) state.classes = state.classes.map((c) => (c.id === ui.editingId ? obj : c));
        else state.classes.push(obj);
        ui.selectedClassDay = obj.weekday;
      } else if (ui.modalMode === 'resource') {
        if (!state.resources) state.resources = [];
        const obj = {
          id: ui.editingId || uid('res'),
          title: get('title'),
          category: get('category') || 'کتاب',
          status: get('status') || 'queue',
          recommender: get('recommender'),
          link: get('link'),
          progressCurrent: Number(get('progressCurrent')) || 0,
          progressTotal: Number(get('progressTotal')) || 0,
          note: get('note'),
          attachments: (ui.modalAttachments || []).slice(),
          updatedAt: Date.now()
        };
        if (ui.editingId) state.resources = state.resources.map((r) => (r.id === ui.editingId ? obj : r));
        else state.resources.unshift(obj);
      } else if (ui.modalMode === 'mind') {
        const contentVal = get('content');
        const parsedTags = parseTagsInput(get('tags'), contentVal);
        const primaryTag = parsedTags[0] || 'یادداشت';
        const resId = get('resourceId') || ui.pendingNoteResourceId || '';
        const nowTs = Date.now();
        if (ui.editingId) {
          state.mindNotes = state.mindNotes.map((n) => (n.id === ui.editingId ? Object.assign({}, n, { title: get('title'), tag: primaryTag, tags: parsedTags, resourceId: resId, content: contentVal, updatedAt: nowTs }) : n));
        } else {
          state.mindNotes.unshift({ id: uid('mn'), title: get('title'), tag: primaryTag, tags: parsedTags, resourceId: resId, content: contentVal, pinned: false, createdAt: nowTs, updatedAt: nowTs });
        }
        ui.pendingNoteResourceId = '';
      } else if (ui.modalMode === 'goal') {
        if (ui.editingId) {
          state.goals = state.goals.map((g) => (g.id === ui.editingId ? Object.assign({}, g, { title: get('title'), horizon: get('horizon') || 'میان‌مدت', targetDate: get('targetDate') }) : g));
        } else {
          const lines = get('milestonesText').split('\n').map((s) => s.trim()).filter(Boolean);
          state.goals.unshift({ id: uid('gl'), title: get('title'), horizon: get('horizon') || 'میان‌مدت', targetDate: get('targetDate'), milestones: lines.map((text) => ({ id: uid('ms'), text, done: false })) });
        }
      } else if (ui.modalMode === 'shopping') {
        isFam = true;
        const patch = { title: get('title'), qty: get('qty'), category: get('category') || 'سوپرمارکت', updatedAt: Date.now() };
        if (ui.editingId) {
          state.shopping = state.shopping.map((s) => (s.id === ui.editingId ? Object.assign({}, s, patch) : s));
        } else {
          state.shopping.unshift(Object.assign({ id: uid('sh'), done: false }, patch));
        }
      } else if (ui.modalMode === 'outing') {
        isFam = true;
        const jy = Number(get('outYear')) || getTodayMeta().j.jy;
        const jm = Number(get('outMonth')) || getTodayMeta().j.jm;
        const jd = Math.min(getJalaliMonthLength(jy, jm), Math.max(1, Number(get('outDay')) || 1));
        const dKey = jalaliToDateKey(jy, jm, jd);
        const patch = { title: get('title'), dateKey: dKey, dateJalali: formatJalaliKey(dKey), time: get('time'), location: get('location'), companions: get('companions'), reminder: fd.get('reminder') === 'on', extraReminders: (ui.modalExtraReminders || []).slice(), updatedAt: Date.now() };
        if (ui.editingId) {
          state.outings = state.outings.map((o) => (o.id === ui.editingId ? Object.assign({}, o, patch) : o));
        } else {
          state.outings.unshift(Object.assign({ id: uid('out'), done: false, checklist: [] }, patch));
        }
      } else if (ui.modalMode === 'familyTask') {
        isFam = true;
        const patch = { title: get('title'), assignee: get('assignee') || 'مشترک', updatedAt: Date.now() };
        if (ui.editingId) {
          state.familyTasks = state.familyTasks.map((t) => (t.id === ui.editingId ? Object.assign({}, t, patch) : t));
        } else {
          state.familyTasks.unshift(Object.assign({ id: uid('ft'), done: false }, patch));
        }
      } else if (ui.modalMode === 'project') {
        const patch = { title: get('title'), status: get('status') || 'planning', goalId: get('goalId') || '', deadline: get('deadline'), note: get('note') };
        if (ui.editingId) {
          state.projects = state.projects.map((p) => (p.id === ui.editingId ? Object.assign({}, p, patch) : p));
        } else {
          const lines = get('tasksText').split('\n').map((s) => s.trim()).filter(Boolean);
          state.projects.unshift(Object.assign({ id: uid('pr'), tasks: lines.map((text) => ({ id: uid('prt'), text, done: false })) }, patch));
        }
      } else if (ui.modalMode === 'bill') {
        if (!state.bills) state.bills = [];
        const patch = {
          title: get('title'),
          amount: get('amount'),
          category: get('category') || 'قبض و اینترنت',
          dayOfMonth: Number(get('dayOfMonth')) || 1,
          reminder: fd.get('reminder') === 'on'
        };
        if (ui.editingId) state.bills = state.bills.map((b) => (b.id === ui.editingId ? Object.assign({}, b, patch) : b));
        else state.bills.unshift(Object.assign({ id: uid('bl'), paidMonths: {} }, patch));
      } else if (ui.modalMode === 'idea') {
        if (ui.editingId) {
          state.ideas = state.ideas.map((i) => (i.id === ui.editingId ? Object.assign({}, i, { title: get('title'), domain: get('domain'), stage: get('stage'), content: get('content') }) : i));
        } else {
          state.ideas.unshift({ id: uid('id'), title: get('title'), domain: get('domain'), stage: get('stage') || 'spark', content: get('content') });
        }
      }

      persist(isFam);
      closeModal();
      render();
      showToast('ذخیره شد');
    }
  });

  // Header & Modal controls
  document.getElementById('mobileQuickAddBtn')?.addEventListener('click', () => openModal('task', null));
  document.getElementById('globalSearchInput').addEventListener('input', (e) => {
    ui.searchQuery = e.target.value;
    renderSearch();
  });
  document.getElementById('clearSearchBtn').addEventListener('click', () => {
    ui.searchQuery = '';
    document.getElementById('globalSearchInput').value = '';
    renderSearch();
  });
  document.getElementById('itemModal').addEventListener('click', (e) => {
    if (e.target.id === 'itemModal') closeModal();
  });
  document.getElementById('confirmCancelBtn').addEventListener('click', closeConfirm);
  document.getElementById('confirmOkBtn').addEventListener('click', () => {
    const cb = ui.confirmCallback;
    closeConfirm();
    if (cb) cb();
  });

  // Register Service Worker in PWA mode (not inline preview)
  if (window.SAMAN_PWA_MODE && 'serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }

  render();
  syncNativeReminders();
  document.addEventListener('change', (e) => {
    if (e.target && e.target.id === 'resAttachmentInput') {
      processSelectedAttachments(e.target.files);
      e.target.value = '';
      return;
    }
    if (e.target && e.target.id === 'extraRemKindSel') {
      const isW = e.target.value === 'weekly';
      document.getElementById('extraRemDateWrap')?.classList.toggle('hidden', isW);
      document.getElementById('extraRemWeekWrap')?.classList.toggle('hidden', !isW);
      return;
    }
    if (e.target && e.target.id === 'routineRepeatSelect') {
      const val = e.target.value;
      const wWrap = document.getElementById('routineWeeklyWrap');
      const mWrap = document.getElementById('routineMonthlyWrap');
      if (wWrap) wWrap.classList.toggle('hidden', val !== 'weekly');
      if (mWrap) mWrap.classList.toggle('hidden', val !== 'monthly');
    }
  });

  // --- Focus Timer Engine ---
  let focusState = { title: '', totalSec: 25 * 60, remainSec: 25 * 60, running: false, timerId: null };
  function updateFocusUI() {
    const disp = document.getElementById('focusTimerDisplay');
    const ring = document.getElementById('focusRingProgress');
    const btn = document.getElementById('focusToggleBtn');
    if (disp) {
      const m = Math.floor(focusState.remainSec / 60);
      const s = focusState.remainSec % 60;
      disp.textContent = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    }
    if (ring) {
      const C = 439.8;
      const ratio = focusState.totalSec > 0 ? (focusState.totalSec - focusState.remainSec) / focusState.totalSec : 0;
      ring.setAttribute('stroke-dashoffset', (C * (1 - ratio)).toFixed(1));
    }
    if (btn) btn.textContent = focusState.running ? 'توقف موقت' : 'شروع تمرکز';
  }
  function logFocusSession(mins) {
    if (mins < 1) return;
    const dk = getTodayMeta().dateKey;
    if (!state.focusLogs) state.focusLogs = {};
    if (!state.focusLogs[dk]) state.focusLogs[dk] = { totalMinutes: 0, sessions: [] };
    state.focusLogs[dk].totalMinutes += mins;
    state.focusLogs[dk].sessions.push({ title: focusState.title || 'جلسه تمرکز', minutes: mins, at: Date.now() });
    persist(false);
    render();
  }
  function openFocusModal(title) {
    if (focusState.timerId) { clearInterval(focusState.timerId); focusState.timerId = null; }
    focusState = { title: title || 'جلسه تمرکز عمیق', totalSec: 25 * 60, remainSec: 25 * 60, running: false, timerId: null };
    const tEl = document.getElementById('focusTaskTitle');
    if (tEl) tEl.textContent = focusState.title;
    updateFocusUI();
    const m = document.getElementById('focusModal');
    if (m) { m.classList.remove('hidden'); m.classList.add('flex'); }
  }
  function closeFocusModal() {
    if (focusState.timerId) { clearInterval(focusState.timerId); focusState.timerId = null; }
    focusState.running = false;
    const m = document.getElementById('focusModal');
    if (m) { m.classList.add('hidden'); m.classList.remove('flex'); }
  }

  // --- Evening Shutdown Modal ---
  function openShutdownModal() {
    const meta = getTodayMeta();
    const openToday = state.personalTasks.filter((t) => !t.done && t.dueDateKey === meta.dateKey);
    const box = document.getElementById('shutdownUnfinishedBox');
    const txt = document.getElementById('shutdownUnfinishedText');
    if (box && txt) {
      if (openToday.length) {
        box.classList.remove('hidden');
        txt.textContent = `${fmt(openToday.length)} کار امروز هنوز باز است.`;
      } else {
        box.classList.add('hidden');
      }
    }
    const refl = document.getElementById('shutdownReflectionInput');
    if (refl) refl.value = (state.dailyReflections && state.dailyReflections[meta.dateKey]) || '';
    ['shutdownP1', 'shutdownP2', 'shutdownP3'].forEach((id) => { const el = document.getElementById(id); if (el) el.value = ''; });
    const m = document.getElementById('shutdownModal');
    if (m) { m.classList.remove('hidden'); m.classList.add('flex'); }
  }
  function closeShutdownModal() {
    const m = document.getElementById('shutdownModal');
    if (m) { m.classList.add('hidden'); m.classList.remove('flex'); }
  }

  document.addEventListener('click', (e) => {
    const focusBtn = e.target.closest('[data-start-focus]');
    if (focusBtn) { openFocusModal(focusBtn.getAttribute('data-start-focus')); return; }
    if (e.target.closest('#closeFocusModalBtn') || e.target.id === 'focusModal') { closeFocusModal(); return; }
    const presetBtn = e.target.closest('[data-focus-preset]');
    if (presetBtn) {
      const mins = Number(presetBtn.getAttribute('data-focus-preset')) || 25;
      if (focusState.timerId) { clearInterval(focusState.timerId); focusState.timerId = null; }
      focusState.running = false;
      focusState.totalSec = mins * 60;
      focusState.remainSec = mins * 60;
      document.querySelectorAll('[data-focus-preset]').forEach((b) => {
        b.className = b === presetBtn
          ? 'h-8 px-3 rounded-xl bg-brand-600 text-[12px] font-medium text-white'
          : 'h-8 px-3 rounded-xl bg-subtle text-[12px] font-medium text-ink hover:bg-brand-50 hover:text-brand-700';
      });
      updateFocusUI();
      return;
    }
    if (e.target.closest('#focusToggleBtn')) {
      if (focusState.running) {
        clearInterval(focusState.timerId);
        focusState.timerId = null;
        focusState.running = false;
      } else {
        focusState.running = true;
        focusState.timerId = setInterval(() => {
          focusState.remainSec--;
          updateFocusUI();
          if (focusState.remainSec <= 0) {
            clearInterval(focusState.timerId);
            focusState.timerId = null;
            focusState.running = false;
            const mins = Math.max(1, Math.round(focusState.totalSec / 60));
            logFocusSession(mins);
            fireReminderNotification('پایان جلسه تمرکز', `${fmt(mins)} دقیقه تمرکز روی «${focusState.title}» ثبت شد.`);
            closeFocusModal();
          }
        }, 1000);
      }
      updateFocusUI();
      return;
    }
    if (e.target.closest('#focusFinishBtn')) {
      const elapsed = Math.max(1, Math.round((focusState.totalSec - focusState.remainSec) / 60));
      logFocusSession(elapsed);
      closeFocusModal();
      showToast(`${fmt(elapsed)} دقیقه تمرکز ثبت شد`);
      return;
    }

    if (e.target.closest('#openShutdownBtn')) { openShutdownModal(); return; }
    if (e.target.closest('#closeShutdownModalBtn') || e.target.id === 'shutdownModal') { closeShutdownModal(); return; }
    if (e.target.closest('#shutdownMoveTomorrowBtn')) {
      const todayKey = getTodayMeta().dateKey;
      const tmrKey = getOffsetDateKey(1);
      let moved = 0;
      state.personalTasks.forEach((t) => { if (!t.done && t.dueDateKey === todayKey) { t.dueDateKey = tmrKey; moved++; } });
      persist(false);
      render();
      const box = document.getElementById('shutdownUnfinishedBox');
      if (box) box.classList.add('hidden');
      showToast(`${fmt(moved)} کار به فردا منتقل شد`);
      return;
    }

    const resIncBtn = e.target.closest('[data-res-inc]');
    if (resIncBtn) {
      const r = (state.resources || []).find((x) => x.id === resIncBtn.getAttribute('data-res-inc'));
      if (r && Number(r.progressTotal) > 0) {
        r.progressCurrent = Math.min(Number(r.progressTotal), (Number(r.progressCurrent) || 0) + 10);
        if (r.progressCurrent >= Number(r.progressTotal)) r.status = 'done';
        else if (r.status === 'queue') r.status = 'active';
        persist(false);
        render();
      }
      return;
    }

    const resTaskBtn = e.target.closest('[data-res-to-task]');
    if (resTaskBtn) {
      const r = (state.resources || []).find((x) => x.id === resTaskBtn.getAttribute('data-res-to-task'));
      if (r) {
        state.personalTasks.unshift({
          id: uid('pt'),
          title: `مطالعه / بررسی: ${r.title}`,
          priority: 'medium',
          dueDateKey: getTodayMeta().dateKey,
          time: '',
          reminder: false,
          sourceLabel: r.category,
          done: false,
          createdAt: Date.now()
        });
        persist(false);
        render();
        showToast('به‌عنوان کار امروز اضافه شد');
      }
      return;
    }

    const billBtn = e.target.closest('[data-toggle-bill]');
    if (billBtn) {
      const b = (state.bills || []).find((x) => x.id === billBtn.getAttribute('data-toggle-bill'));
      if (b) {
        const ym = getCurrentJalaliMonthKey();
        if (!b.paidMonths) b.paidMonths = {};
        b.paidMonths[ym] = !b.paidMonths[ym];
        persist(true);
        render();
      }
      return;
    }

    if (e.target.closest('#exportMonthlyMdBtn')) { exportMonthlyMarkdown(); return; }
    if (e.target.closest('#printReportBtn')) { window.print(); return; }
  });

  document.addEventListener('submit', (e) => {
    if (e.target && e.target.id === 'shutdownForm') {
      e.preventDefault();
      const meta = getTodayMeta();
      const refl = (document.getElementById('shutdownReflectionInput')?.value || '').trim();
      if (refl) {
        if (!state.dailyReflections) state.dailyReflections = {};
        state.dailyReflections[meta.dateKey] = refl;
      }
      const tmrKey = getOffsetDateKey(1);
      ['shutdownP1', 'shutdownP2', 'shutdownP3'].forEach((id) => {
        const val = (document.getElementById(id)?.value || '').trim();
        if (val) {
          state.personalTasks.unshift({ id: uid('pt'), title: val, priority: 'high', dueDateKey: tmrKey, time: '', reminder: false, done: false, createdAt: Date.now() });
        }
      });
      persist(false);
      render();
      closeShutdownModal();
      showToast('مرور شبانه ذخیره شد. شب آرامی داشته باشید');
    }
  });

  // --- Pro Notes Helpers (Multi-Tag, Rich Markdown + Interactive Checklists, Obsidian Export) ---
  function getNoteTags(n) {
    if (!n) return [];
    if (Array.isArray(n.tags) && n.tags.length) return n.tags.filter(Boolean);
    if (n.tag) return [n.tag];
    return ['یادداشت'];
  }

  function parseTagsInput(rawTags, contentText) {
    const out = [];
    const pushTag = (t) => {
      const clean = String(t || '').replace(/^#+/, '').trim();
      if (clean && !out.includes(clean)) out.push(clean);
    };
    String(rawTags || '').split(/[,،\n]+/).forEach((part) => {
      if (part.includes('#')) {
        part.split(/\s+/).forEach(pushTag);
      } else {
        pushTag(part);
      }
    });
    // Also pick up inline #hashtags written inside content
    const inlineMatches = String(contentText || '').match(/#([\u0600-\u06FF\w\-]+)/g);
    if (inlineMatches) inlineMatches.forEach(pushTag);
    return out.length ? out : ['یادداشت'];
  }

  function formatJalaliShortDate(ts) {
    try {
      const d = new Date(ts);
      const j = gregorianToJalali(d.getFullYear(), d.getMonth() + 1, d.getDate());
      return `${fmt(j.jd)} ${JALALI_MONTHS[j.jm - 1]} ${fmt(j.jy)}`;
    } catch (e) { return ''; }
  }

  function formatInlineMd(escapedText) {
    return escapedText
      .replace(/\*\*(.+?)\*\*/g, '<strong class="font-semibold text-ink">$1</strong>')
      .replace(/`([^`]+)`/g, '<code class="px-1.5 py-0.5 rounded bg-subtle text-ink text-[11px]" dir="ltr">$1</code>');
  }

  function parseChecklistLine(line) {
    const s = String(line || '');
    // Match RTL-friendly unicode checkboxes (☐ / ☑ / ✓) OR standard markdown (- [ ] / - [x] / [ ] / [])
    const uMatch = s.match(/^\s*([☐☑✓])\s*(.*)$/);
    if (uMatch) return { done: uMatch[1] !== '☐', text: uMatch[2] };
    const mMatch = s.match(/^\s*(?:[-*•]\s*)?\[\s*([xX✓]?)\s*\]\s*(.*)$/);
    if (mMatch) return { done: Boolean(mMatch[1]), text: mMatch[2] };
    return null;
  }

  function toggleChecklistLineText(line) {
    const s = String(line || '');
    if (/^\s*☐/.test(s)) return s.replace(/^(\s*)☐/, '$1☑');
    if (/^\s*[☑✓]/.test(s)) return s.replace(/^(\s*)[☑✓]/, '$1☐');
    if (/^\s*(?:[-*•]\s*)?\[\s*\]/.test(s)) return s.replace(/\[\s*\]/, '[x]');
    if (/^\s*(?:[-*•]\s*)?\[\s*[xX✓]\s*\]/.test(s)) return s.replace(/\[\s*[xX✓]\s*\]/, '[ ]');
    return s;
  }

  function renderNoteMarkdown(noteId, rawContent, previewOnly) {
    const lines = String(rawContent || '').replace(/\r\n/g, '\n').split('\n');
    return lines.map((line, idx) => {
      const trimmed = line.trim();
      if (!trimmed) return '<div class="h-1.5"></div>';
      const chk = parseChecklistLine(line);
      if (chk) {
        return `
          <div class="flex items-start justify-between gap-2 py-0.5 group">
            <button type="button" ${previewOnly ? `data-editor-preview-check="${idx}"` : `data-note-check="${noteId}:${idx}"`} class="flex-1 text-right flex items-start gap-2 hover:text-ink transition-colors min-w-0">
              <span class="w-4 h-4 mt-0.5 rounded-md border flex items-center justify-center shrink-0 text-[10px] font-bold transition-colors ${chk.done ? 'bg-brand-600 border-brand-600 text-white' : 'border-brand-600/55 bg-surface'}">${chk.done ? '✓' : ''}</span>
              <span class="break-words ${chk.done ? 'line-through opacity-65' : 'text-ink'}">${formatInlineMd(esc(chk.text || 'مورد بدون عنوان'))}</span>
            </button>
            ${(!previewOnly && !chk.done && chk.text) ? `<button type="button" data-note-item-to-task="${noteId}:${idx}" title="تبدیل این مورد به کار امروز" class="shrink-0 text-[10px] px-1.5 py-0.5 rounded-md bg-subtle hover:bg-brand-50 text-muted hover:text-brand-700 font-medium">+ کار</button>` : ''}
          </div>
        `;
      }
      if (/^---+$/.test(trimmed)) {
        return '<div class="border-t border-line/80 my-2"></div>';
      }
      const hMatch = line.match(/^\s*#{1,3}\s+(.*)$/);
      if (hMatch) {
        return `<div class="text-[14px] font-bold text-ink pt-1.5">${formatInlineMd(esc(hMatch[1]))}</div>`;
      }
      const qMatch = line.match(/^\s*>\s?(.*)$/);
      if (qMatch) {
        return `<div class="border-r-2 border-brand-600/60 bg-subtle/60 pr-2.5 pl-2 py-1.5 rounded-l-xl text-[12px] text-ink/90">${formatInlineMd(esc(qMatch[1]))}</div>`;
      }
      const bMatch = line.match(/^\s*[-*•]\s+(.*)$/);
      if (bMatch) {
        return `<div class="flex items-start gap-2"><span class="w-1.5 h-1.5 rounded-full bg-brand-600/75 mt-2 shrink-0"></span><span class="break-words">${formatInlineMd(esc(bMatch[1]))}</span></div>`;
      }
      return `<div class="break-words">${formatInlineMd(esc(line))}</div>`;
    }).join('');
  }

  function normalizeObsidianBody(rawContent) {
    return String(rawContent || '').replace(/\r\n/g, '\n').split('\n').map((line) => {
      if (/^\s*☐\s*/.test(line)) return line.replace(/^\s*☐\s*/, '- [ ] ');
      if (/^\s*[☑✓]\s*/.test(line)) return line.replace(/^\s*[☑✓]\s*/, '- [x] ');
      return line;
    }).join('\n');
  }

  function buildObsidianNoteMd(n) {
    const tags = getNoteTags(n);
    const resObj = n.resourceId ? (state.resources || []).find((r) => r.id === n.resourceId) : null;
    const createdStr = n.createdAt ? new Date(n.createdAt).toISOString().slice(0, 10) : getTodayMeta().dateKey;
    const updatedStr = n.updatedAt ? new Date(n.updatedAt).toISOString().slice(0, 10) : createdStr;
    const lines = [
      '---',
      `title: "${String(n.title || 'یادداشت').replace(/"/g, '\\"')}"`,
      `created: ${createdStr}`,
      `updated: ${updatedStr}`,
      `tags: [${tags.map((t) => `"${t}"`).join(', ')}]`
    ];
    if (resObj) lines.push(`source: "${String(resObj.title).replace(/"/g, '\\"')}"`);
    lines.push('---', '', `# ${n.title || 'یادداشت'}`, '', normalizeObsidianBody(n.content || ''), '');
    return lines.join('\n');
  }

  function downloadMdFile(filename, content) {
    const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
  }

  // --- Full-Screen Distraction-Free Pro Note Editor ---
  const noteEditorState = { editingId: null, preview: false, metaOpen: false };

  function updateNoteEditorStats() {
    const ta = document.getElementById('noteEdContent');
    const statsEl = document.getElementById('noteEdStats');
    if (!ta || !statsEl) return;
    const txt = ta.value.trim();
    const words = txt ? txt.split(/\s+/).length : 0;
    const checks = ta.value.split('\n').filter((l) => parseChecklistLine(l)).length;
    statsEl.textContent = checks > 0 ? `${fmt(words)} کلمه · ${fmt(checks)} چک‌لیست` : `${fmt(words)} کلمه`;
  }

  function renderNoteEditorPreview() {
    const pv = document.getElementById('noteEdPreviewPane');
    const ta = document.getElementById('noteEdContent');
    if (!pv || !ta) return;
    pv.innerHTML = ta.value.trim()
      ? renderNoteMarkdown(noteEditorState.editingId || 'preview', ta.value, true)
      : '<div class="text-muted text-[13px]">هنوز متنی ننوشته‌اید...</div>';
  }

  function openNoteEditor(editObj, prefillObj) {
    const modal = document.getElementById('noteEditorModal');
    if (!modal) return;
    const srcObj = editObj || prefillObj || null;
    noteEditorState.editingId = editObj ? editObj.id : null;
    noteEditorState.preview = false;
    noteEditorState.metaOpen = false;

    const titleEl = document.getElementById('noteEdTitle');
    const tagsEl = document.getElementById('noteEdTags');
    const resEl = document.getElementById('noteEdResource');
    const taEl = document.getElementById('noteEdContent');
    const chipsEl = document.getElementById('noteEdTagChips');
    const metaPanel = document.getElementById('noteEdMetaPanel');
    const metaSummary = document.getElementById('noteEdMetaSummary');
    const pvPane = document.getElementById('noteEdPreviewPane');
    const modeBtn = document.getElementById('noteEdTogglePreviewBtn');
    const toTaskBtn = document.getElementById('noteEdToTaskBtn');

    const curTags = srcObj ? getNoteTags(srcObj) : (ui.mindTagFilter && ui.mindTagFilter !== 'همه' ? [ui.mindTagFilter] : []);
    const curResId = (srcObj && srcObj.resourceId) || ui.pendingNoteResourceId || '';

    if (titleEl) titleEl.value = (srcObj && srcObj.title) || '';
    if (tagsEl) tagsEl.value = curTags.join('، ');
    if (taEl) {
      taEl.value = (srcObj && srcObj.content) || '';
      taEl.classList.remove('hidden');
    }
    if (pvPane) pvPane.classList.add('hidden');
    if (modeBtn) modeBtn.textContent = 'پیش‌نمایش';
    if (metaPanel) metaPanel.classList.add('hidden');

    if (resEl) {
      resEl.innerHTML = '<option value="">بدون اتصال به منبع</option>' +
        (state.resources || []).map((r) => `<option value="${r.id}"${curResId === r.id ? ' selected' : ''}>${esc(r.title)} (${esc(r.category)})</option>`).join('');
    }
    if (chipsEl) {
      const existingTags = Array.from(new Set([
        ...MIND_TAGS,
        ...(state.mindNotes || []).flatMap((n) => getNoteTags(n))
      ])).slice(0, 14);
      chipsEl.innerHTML = existingTags.map((t) =>
        `<button type="button" data-ed-add-tag="${esc(t)}" class="px-2.5 py-1 rounded-full bg-subtle hover:bg-brand-50 hover:text-brand-700 text-[11px] font-medium text-muted">+ #${esc(t)}</button>`
      ).join('');
    }
    if (metaSummary) {
      const tagPreview = curTags.length ? curTags.map((t) => '#' + t).join(' ') : 'افزودن #برچسب و منبع';
      metaSummary.textContent = tagPreview;
    }
    if (toTaskBtn) toTaskBtn.classList.remove('hidden');

    updateNoteEditorStats();
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    if (window.lucide) lucide.createIcons();
    setTimeout(() => {
      if (srcObj && srcObj.title && taEl) taEl.focus();
      else if (titleEl) titleEl.focus();
    }, 100);
  }

  function closeNoteEditor() {
    const modal = document.getElementById('noteEditorModal');
    if (!modal) return;
    modal.classList.add('hidden');
    modal.classList.remove('flex');
    noteEditorState.editingId = null;
    ui.pendingNoteResourceId = '';
  }

  function saveNoteFromEditor() {
    const title = (document.getElementById('noteEdTitle')?.value || '').trim();
    const content = (document.getElementById('noteEdContent')?.value || '').trim();
    const tagsRaw = (document.getElementById('noteEdTags')?.value || '').trim();
    const resId = (document.getElementById('noteEdResource')?.value || '').trim();
    if (!title && !content) {
      showToast('عنوان یا متن یادداشت را وارد کنید');
      return;
    }
    const finalTitle = title || (content.split('\n')[0].replace(/^[#>*\-☐☑\s]+/, '').slice(0, 48) || 'یادداشت جدید');
    const parsedTags = parseTagsInput(tagsRaw, content);
    const primaryTag = parsedTags[0] || 'یادداشت';
    const nowTs = Date.now();

    if (noteEditorState.editingId) {
      state.mindNotes = state.mindNotes.map((n) =>
        n.id === noteEditorState.editingId
          ? Object.assign({}, n, { title: finalTitle, tag: primaryTag, tags: parsedTags, resourceId: resId, content, updatedAt: nowTs })
          : n
      );
      showToast('یادداشت به‌روزرسانی شد');
    } else {
      state.mindNotes.unshift({
        id: uid('mn'),
        title: finalTitle,
        tag: primaryTag,
        tags: parsedTags,
        resourceId: resId,
        content,
        pinned: false,
        createdAt: nowTs,
        updatedAt: nowTs
      });
      showToast('یادداشت ذخیره شد');
    }
    persist(false);
    closeNoteEditor();
    render();
  }

  function insertMdFormatting(fmtType) {
    const ta = document.getElementById('noteEdContent') || document.getElementById('mindContentTextarea');
    if (!ta) return;
    if (noteEditorState.preview) {
      noteEditorState.preview = false;
      ta.classList.remove('hidden');
      const pv = document.getElementById('noteEdPreviewPane');
      if (pv) pv.classList.add('hidden');
      const mb = document.getElementById('noteEdTogglePreviewBtn');
      if (mb) mb.textContent = 'پیش‌نمایش';
    }
    const start = ta.selectionStart != null ? ta.selectionStart : ta.value.length;
    const end = ta.selectionEnd != null ? ta.selectionEnd : ta.value.length;
    const val = ta.value;
    const sel = val.slice(start, end);
    const needsNl = start > 0 && val[start - 1] !== '\n' ? '\n' : '';
    let insert = '';
    if (fmtType === 'bold') insert = `**${sel || 'متن مهم'}**`;
    else if (fmtType === 'heading') insert = `${needsNl}## ${sel || 'عنوان بخش'}`;
    else if (fmtType === 'bullet') insert = `${needsNl}- ${sel || ''}`;
    else if (fmtType === 'check') insert = `${needsNl}☐ ${sel || ''}`;
    else if (fmtType === 'quote') insert = `${needsNl}> ${sel || ''}`;
    else if (fmtType === 'code') insert = `\`${sel || 'عبارت'}\``;
    else if (fmtType === 'hr') insert = `${needsNl}---\n`;
    ta.value = val.slice(0, start) + insert + val.slice(end);
    ta.focus();
    const pos = start + insert.length;
    ta.setSelectionRange(pos, pos);
    updateNoteEditorStats();
  }

  // Pro Notes interactive event handlers
  document.addEventListener('input', (e) => {
    if (e.target && e.target.id === 'noteEdContent') { updateNoteEditorStats(); return; }
    if (e.target && e.target.id === 'noteEdTags') {
      const sum = document.getElementById('noteEdMetaSummary');
      const cur = e.target.value.trim() ? parseTagsInput(e.target.value, '') : [];
      if (sum) sum.textContent = cur.length ? cur.map((x) => '#' + x).join(' ') : 'افزودن #برچسب و منبع';
      return;
    }
    if (e.target && e.target.id === 'mindSearchInput') {
      const pos = e.target.selectionStart;
      ui.mindSearch = e.target.value;
      render();
      const el = document.getElementById('mindSearchInput');
      if (el) { el.focus(); try { el.setSelectionRange(pos, pos); } catch (err) {} }
    }
  });

  document.addEventListener('click', (e) => {
    const mv = e.target.closest('[data-mind-view]');
    if (mv) { ui.mindView = mv.getAttribute('data-mind-view'); render(); return; }

    if (e.target.closest('[data-mind-sort-toggle]')) {
      ui.mindSort = ui.mindSort === 'updated' ? 'title' : 'updated';
      render();
      return;
    }

    const openResNotes = e.target.closest('[data-open-res-notes]');
    if (openResNotes) {
      ui.tab = 'mind';
      ui.mindSub = 'notes';
      ui.mindResourceFilter = openResNotes.getAttribute('data-open-res-notes');
      ui.mindTagFilter = 'همه';
      render();
      return;
    }

    if (e.target.closest('[data-clear-res-filter]')) {
      ui.mindResourceFilter = '';
      render();
      return;
    }

    const tagChip = e.target.closest('[data-add-tag-chip]');
    if (tagChip) {
      const inp = document.getElementById('mindTagsInput');
      const t = tagChip.getAttribute('data-add-tag-chip');
      if (inp && t) {
        const cur = parseTagsInput(inp.value, '').filter((x) => inp.value.trim() ? true : false);
        if (!cur.includes(t)) cur.push(t);
        inp.value = cur.join('، ');
      }
      return;
    }

    const mdBtn = e.target.closest('[data-md-fmt]');
    if (mdBtn) { insertMdFormatting(mdBtn.getAttribute('data-md-fmt')); return; }

    const chkBtn = e.target.closest('[data-note-check]');
    if (chkBtn) {
      const [nid, idxStr] = chkBtn.getAttribute('data-note-check').split(':');
      const idx = parseInt(idxStr, 10);
      const note = (state.mindNotes || []).find((n) => n.id === nid);
      if (note && !isNaN(idx)) {
        const lines = String(note.content || '').replace(/\r\n/g, '\n').split('\n');
        if (lines[idx] !== undefined) {
          lines[idx] = toggleChecklistLineText(lines[idx]);
          note.content = lines.join('\n');
          note.updatedAt = Date.now();
          persist(false);
          render();
        }
      }
      return;
    }

    const pvChk = e.target.closest('[data-editor-preview-check]');
    if (pvChk) {
      const idx = parseInt(pvChk.getAttribute('data-editor-preview-check'), 10);
      const ta = document.getElementById('noteEdContent');
      if (ta && !isNaN(idx)) {
        const lines = ta.value.replace(/\r\n/g, '\n').split('\n');
        if (lines[idx] !== undefined) {
          lines[idx] = toggleChecklistLineText(lines[idx]);
          ta.value = lines.join('\n');
          renderNoteEditorPreview();
          updateNoteEditorStats();
        }
      }
      return;
    }

    const itemToTask = e.target.closest('[data-note-item-to-task]');
    if (itemToTask) {
      const [nid, idxStr] = itemToTask.getAttribute('data-note-item-to-task').split(':');
      const idx = parseInt(idxStr, 10);
      const note = (state.mindNotes || []).find((n) => n.id === nid);
      if (note && !isNaN(idx)) {
        const lines = String(note.content || '').replace(/\r\n/g, '\n').split('\n');
        const parsed = parseChecklistLine(lines[idx]);
        if (parsed && parsed.text) {
          openModal('task', null, {
            title: parsed.text.trim(),
            dueDateKey: getTodayMeta().dateKey,
            priority: 'medium',
            note: `از یادداشت: ${note.title}`
          });
        }
      }
      return;
    }

    const mindToTask = e.target.closest('[data-mind-to-task]');
    if (mindToTask) {
      const n = (state.mindNotes || []).find((x) => x.id === mindToTask.getAttribute('data-mind-to-task'));
      if (n) {
        openModal('task', null, {
          title: n.title,
          dueDateKey: getTodayMeta().dateKey,
          priority: 'medium',
          note: (n.content || '').slice(0, 240)
        });
      }
      return;
    }

    if (e.target.closest('#closeNoteEditorBtn')) { closeNoteEditor(); return; }
    if (e.target.closest('#saveNoteEditorBtn')) { saveNoteFromEditor(); return; }
    if (e.target.closest('#noteEdToggleMetaBtn')) {
      const mp = document.getElementById('noteEdMetaPanel');
      if (mp) mp.classList.toggle('hidden');
      return;
    }
    if (e.target.closest('#noteEdTogglePreviewBtn')) {
      noteEditorState.preview = !noteEditorState.preview;
      const ta = document.getElementById('noteEdContent');
      const pv = document.getElementById('noteEdPreviewPane');
      const btn = document.getElementById('noteEdTogglePreviewBtn');
      if (noteEditorState.preview) {
        renderNoteEditorPreview();
        if (ta) ta.classList.add('hidden');
        if (pv) pv.classList.remove('hidden');
        if (btn) btn.textContent = 'ویرایش';
      } else {
        if (pv) pv.classList.add('hidden');
        if (ta) { ta.classList.remove('hidden'); ta.focus(); }
        if (btn) btn.textContent = 'پیش‌نمایش';
      }
      return;
    }
    if (e.target.closest('#noteEdToTaskBtn')) {
      const t = (document.getElementById('noteEdTitle')?.value || '').trim();
      const c = (document.getElementById('noteEdContent')?.value || '').trim();
      if (!t && !c) { showToast('ابتدا عنوان یا متن یادداشت را بنویسید'); return; }
      saveNoteFromEditor();
      openModal('task', null, {
        title: t || c.split('\n')[0].slice(0, 60),
        dueDateKey: getTodayMeta().dateKey,
        priority: 'medium',
        note: c.slice(0, 240)
      });
      return;
    }
    const edTag = e.target.closest('[data-ed-add-tag]');
    if (edTag) {
      const inp = document.getElementById('noteEdTags');
      const sum = document.getElementById('noteEdMetaSummary');
      const t = edTag.getAttribute('data-ed-add-tag');
      if (inp && t) {
        const cur = inp.value.trim() ? parseTagsInput(inp.value, '') : [];
        if (!cur.includes(t)) cur.push(t);
        inp.value = cur.join('، ');
        if (sum) sum.textContent = cur.map((x) => '#' + x).join(' ');
      }
      return;
    }

    const expSingle = e.target.closest('[data-export-note-md]');
    if (expSingle) {
      const n = (state.mindNotes || []).find((x) => x.id === expSingle.getAttribute('data-export-note-md'));
      if (n) {
        const safeName = (n.title || 'saman-note').replace(/[\\/:*?"<>|]+/g, '-').slice(0, 48);
        downloadMdFile(`${safeName}.md`, buildObsidianNoteMd(n));
        showToast('فایل Markdown یادداشت برای Obsidian دانلود شد');
      }
      return;
    }

    if (e.target.closest('[data-export-notes-batch]')) {
      const notes = (state.mindNotes || []).filter((n) => {
        if (ui.mindTagFilter !== 'همه' && !getNoteTags(n).includes(ui.mindTagFilter)) return false;
        if (ui.mindResourceFilter && n.resourceId !== ui.mindResourceFilter) return false;
        return true;
      });
      if (!notes.length) { showToast('یادداشتی برای خروجی وجود ندارد'); return; }
      const label = ui.mindTagFilter !== 'همه' ? ui.mindTagFilter : 'همه-یادداشت‌ها';
      const header = `---\ntitle: "مجموعه یادداشت‌های سامان — ${label}"\nexported: ${getTodayMeta().dateKey}\ncount: ${notes.length}\n---\n\n# یادداشت‌های سامان (${label})\n\n`;
      const body = notes.map((n) => {
        const tLine = getNoteTags(n).map((t) => `#${t}`).join(' ');
        return `## ${n.title}\n${tLine}\n\n${n.content || ''}\n`;
      }).join('\n---\n\n');
      downloadMdFile(`saman-notes-${label}.md`, header + body);
      showToast(`خروجی Markdown شامل ${fmt(notes.length)} یادداشت دانلود شد`);
      return;
    }
  });

  // --- Persian Voice Command Parser + Native/Web Voice Capture + Android Share Target ---
  function toEnDigits(str) {
    return String(str || '')
      .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
      .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
  }

  function parsePersianVoiceCommand(rawText) {
    let text = String(rawText || '').trim().replace(/\s+/g, ' ');
    if (!text) return null;
    const norm = toEnDigits(text);

    // 1) Focus Timer command: "تمرکز ۲۵ دقیقه روی ..." or "تایمر ۱۵ دقیقه"
    if (/^(شروع\s+)?(تمرکز|تایمر|پومودورو)\b/.test(norm) || /\b(تایمر|پومودورو)\b/.test(norm)) {
      const mMin = norm.match(/(\d{1,3})\s*(دقیقه|دقیقه‌ای|مین)?/);
      let mins = mMin ? parseInt(mMin[1], 10) : 25;
      if (isNaN(mins) || mins < 1 || mins > 180) mins = 25;
      const topic = norm
        .replace(/^(شروع\s+)?(تمرکز|تایمر|پومودورو)\s*/g, '')
        .replace(/\d{1,3}\s*(دقیقه|دقیقه‌ای|مین)?/g, '')
        .replace(/^(روی|برای|جهت)\s+/, '')
        .trim();
      return { action: 'focus', mins, title: topic || 'جلسه تمرکز صوتی' };
    }

    // 2) Shopping command
    if (/^(خرید|بخر|به لیست خرید|لیست خرید|اضافه کن به لیست خرید)\b/.test(norm)) {
      const item = text
        .replace(/^(به\s+)?لیست\s+خرید\s*(اضافه\s*کن)?\s*/i, '')
        .replace(/^(اضافه\s*کن\s+به\s+لیست\s+خرید)\s*/i, '')
        .replace(/^(خرید|بخر)\s+/i, '')
        .trim();
      return { action: 'modal', type: 'shopping', prefill: { title: item || text, category: 'سوپرمارکت', qty: '' } };
    }

    // 3) Resource command (book, article, film, podcast, course)
    const resMap = [
      { re: /^(کتاب)\s+/, cat: 'کتاب' },
      { re: /^(مقاله|پژوهش)\s+/, cat: 'مقاله و پژوهش' },
      { re: /^(فیلم|سریال|مستند)\s+/, cat: 'فیلم و سریال' },
      { re: /^(پادکست)\s+/, cat: 'پادکست' },
      { re: /^(دوره|کلاس آنلاین)\s+/, cat: 'دوره آموزشی' },
      { re: /^(منبع|منبع جدید)\s+/, cat: 'کتاب' }
    ];
    for (let i = 0; i < resMap.length; i++) {
      if (resMap[i].re.test(norm)) {
        const title = text.replace(resMap[i].re, '').trim();
        return { action: 'modal', type: 'resource', prefill: { title: title || text, category: resMap[i].cat, status: 'queue' } };
      }
    }

    // 4) Idea command
    if (/^(ایده|ایده جدید)\s+/.test(norm)) {
      const title = text.replace(/^(ایده جدید|ایده)\s+/, '').trim();
      return { action: 'modal', type: 'idea', prefill: { title: title || text, domain: 'شخصی', stage: 'exploring' } };
    }

    // 5) Mind Note command
    if (/^(یادداشت|نکته|ذهن|تخلیه ذهن)\s+/.test(norm)) {
      const body = text.replace(/^(تخلیه ذهن|یادداشت|نکته|ذهن)\s+/, '').trim();
      const shortTitle = body.length > 42 ? body.slice(0, 42) + '…' : body;
      return { action: 'modal', type: 'mind', prefill: { title: shortTitle || 'یادداشت صوتی', tag: 'تخلیه ذهن', content: body || text } };
    }

    // 6) Bill / Financial due command
    if (/^(قبض|قسط|اشتراک|موعد مالی)\s+/.test(norm)) {
      let dayOfMonth = getTodayMeta().j.jd;
      const dm = norm.match(/روز\s+(\d{1,2})/);
      if (dm) {
        const dNum = parseInt(dm[1], 10);
        if (dNum >= 1 && dNum <= 31) dayOfMonth = dNum;
      }
      const title = text.replace(/^(موعد مالی)\s+/, '').replace(/روز\s+[۰-۹0-9]{1,2}/, '').trim();
      return { action: 'modal', type: 'bill', prefill: { title: title || text, dayOfMonth, category: 'قبض و اینترنت', reminder: true } };
    }

    // 7) Routine command
    if (/^(روتین|عادت)\s+/.test(norm)) {
      let repeat = 'daily';
      if (/ماهانه|هر ماه/.test(norm)) repeat = 'monthly';
      else if (/هفتگی|هر هفته/.test(norm)) repeat = 'weekly';
      else if (/روزهای زوج/.test(norm)) repeat = 'even';
      else if (/روزهای فرد/.test(norm)) repeat = 'odd';
      const title = text.replace(/^(روتین|عادت)\s+/, '').replace(/(هر روز|روزانه|هفتگی|هر هفته|ماهانه|هر ماه|روزهای زوج|روزهای فرد)/g, '').trim();
      return { action: 'modal', type: 'routine', prefill: { title: title || text, repeat, period: 'صبح', reminder: true } };
    }

    // 8) Default: Task / Timeline with Persian relative date & time extraction
    let dueDateKey = getTodayMeta().dateKey;
    let clean = norm;

    if (/\bپس\s*فردا\b/.test(clean)) {
      dueDateKey = getOffsetDateKey(2);
      clean = clean.replace(/\bپس\s*فردا\b/g, ' ');
    } else if (/\bفردا\b/.test(clean)) {
      dueDateKey = getOffsetDateKey(1);
      clean = clean.replace(/\bفردا\b/g, ' ');
    } else if (/\bامروز\b/.test(clean)) {
      dueDateKey = getTodayMeta().dateKey;
      clean = clean.replace(/\bامروز\b/g, ' ');
    } else {
      const wdNames = ['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه'];
      const wdAlts = ['شنبه', 'یکشنبه', 'دوشنبه', 'سه شنبه', 'چهارشنبه', 'پنج شنبه', 'جمعه'];
      for (let w = 0; w < 7; w++) {
        const reW = new RegExp('(?:روز\\s+)?(' + wdNames[w] + '|' + wdAlts[w] + ')');
        if (reW.test(clean)) {
          const curW = getTodayMeta().faWeekdayIndex;
          let diff = (w - curW + 7) % 7;
          if (diff === 0) diff = 7;
          dueDateKey = getOffsetDateKey(diff);
          clean = clean.replace(reW, ' ');
          break;
        }
      }
    }

    // Extract Persian time: "ساعت ۱۰", "ساعت ۱۴:۳۰", "ساعت ۹ و نیم", "ساعت ۸ شب"
    let timeStr = '';
    const timeRe = /(?:ساعت\s*)(\d{1,2})(?:[:.](\d{2})|\s*و\s*(نیم|ربع))?\s*(صبح|ظهر|بعدازظهر|بعد از ظهر|عصر|شب)?/;
    const tm = clean.match(timeRe);
    if (tm) {
      let hh = parseInt(tm[1], 10);
      let mm = 0;
      if (tm[2]) mm = parseInt(tm[2], 10);
      else if (tm[3] === 'نیم') mm = 30;
      else if (tm[3] === 'ربع') mm = 15;
      const period = tm[4] || '';
      if ((period === 'عصر' || period === 'شب' || period === 'بعدازظهر' || period === 'بعد از ظهر') && hh >= 1 && hh < 12) {
        hh += 12;
      } else if (period === 'ظهر' && hh >= 1 && hh <= 5) {
        hh += 12;
      }
      if (hh >= 0 && hh <= 23 && mm >= 0 && mm <= 59) {
        timeStr = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
      }
      clean = clean.replace(timeRe, ' ');
    }

    clean = clean.replace(/^(کار|یادآوری|یادآور|برنامه|ثبت کن|ثبت)\s+/, '').replace(/\s+/g, ' ').trim();
    return {
      action: 'modal',
      type: 'task',
      prefill: {
        title: clean || text,
        dueDateKey,
        time: timeStr,
        reminder: Boolean(timeStr),
        priority: 'medium'
      }
    };
  }

  function applyVoiceTranscript(transcript) {
    const parsed = parsePersianVoiceCommand(transcript);
    if (!parsed) {
      showToast('متنی دریافت نشد، دوباره تلاش کنید');
      return;
    }
    closeVoiceModal();
    if (parsed.action === 'focus') {
      openFocusModal(parsed.title);
      focusState.totalSec = parsed.mins * 60;
      focusState.remainSec = parsed.mins * 60;
      updateFocusUI();
      showToast(`تایمر تمرکز ${fmt(parsed.mins)} دقیقه‌ای آماده شد`);
      return;
    }
    openModal(parsed.type, null, parsed.prefill);
    showToast('فرمان صوتی تحلیل شد — برای ثبت نهایی ذخیره را بزنید');
  }

  let webRecognition = null;
  function openVoiceModal(autoListen) {
    const m = document.getElementById('voiceModal');
    if (!m) return;
    const statusEl = document.getElementById('voiceStatusText');
    const inp = document.getElementById('voiceManualInput');
    const listenBtn = document.getElementById('voiceStartListenBtn');
    if (inp) inp.value = '';
    if (statusEl) statusEl.textContent = 'روی میکروفون بزنید و فرمان فارسی خود را بگویید، یا زیر آن تایپ کنید';
    m.classList.remove('hidden');
    m.classList.add('flex');
    if (window.lucide) lucide.createIcons();
    if (autoListen) startWebSpeechListen();
    if (listenBtn) listenBtn.classList.remove('animate-pulse');
  }

  function closeVoiceModal() {
    if (webRecognition) {
      try { webRecognition.stop(); } catch (e) {}
      webRecognition = null;
    }
    const m = document.getElementById('voiceModal');
    if (!m) return;
    m.classList.add('hidden');
    m.classList.remove('flex');
  }

  function startWebSpeechListen() {
    const statusEl = document.getElementById('voiceStatusText');
    const inp = document.getElementById('voiceManualInput');
    const listenBtn = document.getElementById('voiceStartListenBtn');
    if (window.SamanAndroid && typeof window.SamanAndroid.startVoiceInput === 'function') {
      closeVoiceModal();
      try { window.SamanAndroid.startVoiceInput(); } catch (e) { openVoiceModal(false); }
      return;
    }
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      if (statusEl) statusEl.textContent = 'این مرورگر ضبط صوت مستقیم ندارد؛ فرمان را در کادر پایین بنویسید تا هوشمندانه دسته‌بندی شود.';
      if (inp) inp.focus();
      return;
    }
    try {
      if (webRecognition) webRecognition.stop();
      webRecognition = new SR();
      webRecognition.lang = 'fa-IR';
      webRecognition.interimResults = true;
      webRecognition.maxAlternatives = 1;
      if (statusEl) statusEl.textContent = 'در حال شنیدن... فرمان خود را به فارسی بگویید';
      if (listenBtn) listenBtn.classList.add('animate-pulse');
      let finalText = '';
      webRecognition.onresult = (ev) => {
        let interim = '';
        for (let i = ev.resultIndex; i < ev.results.length; i++) {
          const t = ev.results[i][0].transcript;
          if (ev.results[i].isFinal) finalText += t + ' ';
          else interim += t;
        }
        if (inp) inp.value = (finalText + interim).trim();
      };
      webRecognition.onerror = () => {
        if (listenBtn) listenBtn.classList.remove('animate-pulse');
        if (statusEl) statusEl.textContent = 'دسترسی به میکروفون برقرار نشد؛ می‌توانید فرمان را دستی بنویسید.';
      };
      webRecognition.onend = () => {
        if (listenBtn) listenBtn.classList.remove('animate-pulse');
        const txt = (inp && inp.value || finalText || '').trim();
        if (txt) applyVoiceTranscript(txt);
      };
      webRecognition.start();
    } catch (e) {
      if (statusEl) statusEl.textContent = 'امکان شروع میکروفون در این محیط نبود؛ فرمان را تایپ کنید.';
    }
  }

  function triggerVoiceCapture() {
    if (window.SamanAndroid && typeof window.SamanAndroid.startVoiceInput === 'function') {
      try {
        window.SamanAndroid.startVoiceInput();
        return;
      } catch (e) {}
    }
    openVoiceModal(true);
  }

  window.onSamanVoiceResult = function (text) {
    applyVoiceTranscript(text);
  };
  window.onSamanVoiceError = function (msg) {
    openVoiceModal(false);
    const statusEl = document.getElementById('voiceStatusText');
    if (statusEl && msg) statusEl.textContent = msg + ' — می‌توانید فرمان را در کادر پایین بنویسید.';
  };

  // --- Android Share Target & PWA Share Target Handler ---
  function detectResourceCategoryFromUrl(url, text) {
    const s = ((url || '') + ' ' + (text || '')).toLowerCase();
    if (/youtube\.com|youtu\.be|aparat\.com|vimeo\.com|imdb\.com|netflix\.com/.test(s)) return 'فیلم و سریال';
    if (/castbox|spotify\.com|podcasts\.apple|shenoto|podbean|پادکست/.test(s)) return 'پادکست';
    if (/fidibo|taaghche|goodreads|ketabrah|کتاب/.test(s)) return 'کتاب';
    if (/coursera|udemy|maktabkhooneh|faradars|دوره/.test(s)) return 'دوره آموزشی';
    if (/digikala|torob|basalam|خرید/.test(s)) return 'خرید شخصی';
    return 'مقاله و پژوهش';
  }

  function mapShareToPrefill(type, sp) {
    const cleanTitle = (sp.title || '').trim() || (sp.url ? 'لینک اشتراک‌گذاری‌شده' : 'مطلب اشتراک‌گذاری‌شده');
    const cleanNote = (sp.note || '').trim();
    const cleanUrl = (sp.url || '').trim();
    if (type === 'resource') {
      return {
        title: cleanTitle,
        category: detectResourceCategoryFromUrl(cleanUrl, cleanTitle + ' ' + cleanNote),
        status: 'queue',
        recommender: 'اشتراک‌گذاری مستقیم',
        link: cleanUrl,
        note: cleanNote
      };
    }
    if (type === 'mind') {
      return {
        title: cleanTitle,
        tag: 'یادداشت',
        content: [cleanNote, cleanUrl].filter(Boolean).join('\n')
      };
    }
    if (type === 'idea') {
      return {
        title: cleanTitle,
        domain: 'محتوا و پژوهش',
        stage: 'exploring',
        content: [cleanNote, cleanUrl].filter(Boolean).join('\n')
      };
    }
    if (type === 'task') {
      return {
        title: cleanTitle,
        dueDateKey: getTodayMeta().dateKey,
        priority: 'medium',
        note: [cleanNote, cleanUrl].filter(Boolean).join('\n')
      };
    }
    return { title: cleanTitle, note: [cleanNote, cleanUrl].filter(Boolean).join('\n') };
  }

  function handleIncomingSharePayload(payload) {
    if (!payload) return;
    let obj = payload;
    if (typeof payload === 'string') {
      try { obj = JSON.parse(payload); } catch (e) { obj = { text: payload }; }
    }
    const rawTitle = String(obj.title || '').trim();
    const rawText = String(obj.text || '').trim();
    let url = String(obj.url || '').trim();
    if (!url && rawText) {
      const um = rawText.match(/https?:\/\/[^\s]+/i);
      if (um) url = um[0];
    }
    const textWithoutUrl = rawText.replace(/https?:\/\/[^\s]+/gi, '').trim();
    const finalTitle = rawTitle || (textWithoutUrl ? textWithoutUrl.slice(0, 80) : (url ? url.replace(/^https?:\/\/(www\.)?/, '').slice(0, 60) : ''));
    if (!finalTitle && !url) return;
    ui.pendingSharePrefill = { title: finalTitle, url, note: textWithoutUrl !== finalTitle ? textWithoutUrl : '' };
    openModal('resource', null, mapShareToPrefill('resource', ui.pendingSharePrefill));
    showToast('محتوای اشتراک‌گذاری‌شده آماده ثبت است (نوع آن را می‌توانید بالا تغییر دهید)');
  }

  window.onSamanSharedContent = function (jsonStr) {
    handleIncomingSharePayload(jsonStr);
  };

  // Voice modal event listeners
  document.addEventListener('click', (e) => {
    if (e.target.closest('#voiceCaptureBtn')) { triggerVoiceCapture(); return; }
    if (e.target.closest('#closeVoiceModalBtn')) { closeVoiceModal(); return; }
    if (e.target.closest('#voiceStartListenBtn')) { startWebSpeechListen(); return; }
    const exBtn = e.target.closest('[data-voice-example]');
    if (exBtn) {
      const txt = exBtn.getAttribute('data-voice-example');
      const inp = document.getElementById('voiceManualInput');
      if (inp) inp.value = txt;
      applyVoiceTranscript(txt);
      return;
    }
  });
  document.addEventListener('submit', (e) => {
    if (e.target && e.target.id === 'inlineResourceForm') {
      e.preventDefault();
      const titleEl = document.getElementById('inlineResTitle');
      const recEl = document.getElementById('inlineResRec');
      const catEl = document.getElementById('inlineResCat');
      const title = (titleEl && titleEl.value || '').trim();
      if (!title) return;
      if (!state.resources) state.resources = [];
      state.resources.unshift({
        id: uid('res'),
        title,
        category: (catEl && catEl.value) || 'کتاب',
        status: 'queue',
        recommender: (recEl && recEl.value || '').trim(),
        link: '',
        progressCurrent: 0,
        progressTotal: 0,
        note: ''
      });
      persist(false);
      render();
      showToast('به فهرست منابع اضافه شد');
      return;
    }
    if (e.target && e.target.id === 'weeklyReviewForm') {
      e.preventDefault();
      const ta = document.getElementById('weeklyReviewInput');
      const weekKey = getOffsetDateKey(-getTodayMeta().faWeekdayIndex);
      if (!state.weeklyReviews) state.weeklyReviews = {};
      state.weeklyReviews[weekKey] = (ta && ta.value || '').trim();
      persist(false);
      showToast('جمع‌بندی هفته ذخیره شد');
      return;
    }
    if (e.target && e.target.id === 'voiceCommandForm') {
      e.preventDefault();
      const inp = document.getElementById('voiceManualInput');
      if (inp && inp.value.trim()) applyVoiceTranscript(inp.value.trim());
    }
  });

  // Check URL query params for PWA Share Target (?share_title=...&share_text=...&share_url=...)
  (function checkPwaShareParams() {
    try {
      const sp = new URLSearchParams(window.location.search);
      const st = sp.get('share_title') || '';
      const sx = sp.get('share_text') || '';
      const su = sp.get('share_url') || '';
      if (st || sx || su) {
        if (window.history && window.history.replaceState) {
          window.history.replaceState({}, document.title, window.location.pathname + window.location.hash);
        }
        setTimeout(() => handleIncomingSharePayload({ title: st, text: sx, url: su }), 220);
      }
    } catch (e) {}
  })();

  // --- Android Quick-Capture Launcher Shortcut Handler (#quick=voice|task|idea|shopping|resource) ---
  function handleQuickHash() {
    const m = (window.location.hash || '').match(/quick=(voice|task|idea|shopping|resource|routine)/);
    if (m && m[1]) {
      window.location.hash = '';
      if (m[1] === 'voice') {
        setTimeout(() => triggerVoiceCapture(), 220);
      } else {
        setTimeout(() => openModal(m[1], null), 180);
      }
    }
  }
  window.addEventListener('hashchange', handleQuickHash);
  handleQuickHash();

  setInterval(checkDueReminders, 30000);
  if (syncConfig.token && syncConfig.gistId) {
    pullFromGist(true, false).catch(() => {});
  }
  document.addEventListener('paste', (e) => {
    const modal = document.getElementById('itemModal');
    if (!modal || modal.classList.contains('hidden') || ui.modalMode !== 'resource') return;
    const items = e.clipboardData && e.clipboardData.items;
    if (!items) return;
    const files = [];
    for (let i = 0; i < items.length; i++) {
      if (items[i].kind === 'file') {
        const f = items[i].getAsFile();
        if (f) files.push(f);
      }
    }
    if (files.length) {
      e.preventDefault();
      processSelectedAttachments(files);
    }
  });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && syncConfig.token && syncConfig.gistId) {
      if (Date.now() - lastPullTs > 20000 && !syncInFlight) {
        lastPullTs = Date.now();
        pullFromGist(true, false).catch(() => {});
      }
    }
  });
})();
