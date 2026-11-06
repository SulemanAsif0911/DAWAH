/* ===========================================================================
 * i18n-ur.js — Dawah: Urdu interface (اردو) with right-to-left layout.
 * Translates the on-screen labels by exact match + a few patterns; anything not listed stays
 * English. Qur'an / Arabic text and numbers are never touched. English can be restored instantly.
 * ======================================================================== */
(function () {
  'use strict';
  const D = {
    // navigation / titles
    'Home': 'ہوم', 'Qur\'an': 'قرآن', 'Qur’an': 'قرآن', 'Azkar': 'اذکار', 'Tasbih': 'تسبیح', 'More': 'مزید', 'Settings': 'ترتیبات', 'Calendar': 'کیلنڈر', 'Qibla': 'قبلہ', 'Progress': 'پیش رفت', 'Dashboard': 'ڈیش بورڈ', 'Dawah': 'دعوة',
    'Continue': 'جاری رکھیں', 'Ayah Finder': 'آیت تلاش', 'Main': 'مرکزی', 'Surahs': 'سورتیں', 'Ask for an Ayah': 'آیت دریافت کریں', 'Send': 'بھیجیں',
    'Bookmarks': 'بُک مارکس', 'Khatm': 'ختمِ قرآن', 'Khatm planner': 'ختمِ قرآن منصوبہ', 'Hisn Duas': 'حصن دعائیں', 'Hisn al-Muslim': 'حصن المسلم', '40 Hadith': '۴۰ احادیث', '40 Hadith Nawawi': 'چالیس احادیثِ نووی', '99 Names': '۹۹ اسمائے حسنیٰ',
    'Zakat': 'زکوٰۃ', 'Events': 'اسلامی ایام', 'Islamic events': 'اسلامی ایام', 'Mushaf pages': 'مصحف صفحات', 'Mushaf': 'مصحف', 'Recite & check': 'تلاوت اور جانچ', 'Hifz tracker': 'حفظ ٹریکر', 'Ramadan': 'رمضان', 'New to Islam': 'اسلام سیکھیں', 'Invite friends': 'دوستوں کو دعوت', 'Backup': 'بیک اپ', 'Zakat calculator': 'زکوٰۃ کیلکولیٹر',
    // prayers & home
    'Fajr': 'فجر', 'Sunrise': 'طلوعِ آفتاب', 'Dhuhr': 'ظہر', 'Asr': 'عصر', 'Maghrib': 'مغرب', 'Isha': 'عشاء', 'Next': 'اگلی', 'NEXT': 'اگلی', 'Assalamu Alaikum': 'السلام علیکم', 'Next Prayer': 'اگلی نماز', 'NEXT PRAYER': 'اگلی نماز', 'remaining': 'باقی', 'REMAINING': 'باقی',
    'Today\'s Prayer Times': 'آج کے اوقاتِ نماز', 'Today\'s Salah': 'آج کی نمازیں', 'Ayah of the day': 'آج کی آیت', 'Read': 'پڑھیں', '▶ Play': '▶ سنیں', 'Hifz revision due': 'حفظ کی دہرائی کا وقت',
    'Assalamu Alaikum · Good morning': 'السلام علیکم · صبح بخیر', 'Assalamu Alaikum · Good afternoon': 'السلام علیکم · دوپہر بخیر', 'Assalamu Alaikum · Good evening': 'السلام علیکم · شام بخیر',
    'Morning': 'صبح', 'Evening': 'شام', 'After Prayer': 'نماز کے بعد', 'Tap a card each time you recite it': 'ہر بار پڑھنے پر کارڈ کو دبائیں', 'Reset': 'ری سیٹ', 'Stop': 'روکیں',
    // qur'an
    'Search a surah...': 'سورت تلاش کریں…', 'The Noble Qur\'an — 114 Surahs': 'قرآنِ کریم — ۱۱۴ سورتیں', 'Reciter': 'قاری', 'Repeat': 'تکرار', 'Speed': 'رفتار', 'Sleep timer': 'سلیپ ٹائمر', 'Previous ayah': 'پچھلی آیت', 'Next ayah': 'اگلی آیت', 'Play or pause': 'چلائیں / روکیں',
    '▶ Play Full Surah': '▶ پوری سورت سنیں', '▶ Play from here': '▶ یہاں سے سنیں', '▶ This ayah': '▶ یہ آیت', '📖 Tafsir': '📖 تفسیر', '☆ Save': '☆ محفوظ', '★ Saved': '★ محفوظ شدہ', '✎ Note': '✎ نوٹ', '🧠 Hifz': '🧠 حفظ', '⤴ Share': '⤴ شیئر',
    '📄 Open in page-wise view': '📄 صفحہ وار منظر میں کھولیں', '🎙 Recite this surah & check': '🎙 یہ سورت پڑھیں اور جانچیں', '📄 Page view': '📄 صفحہ وار', '🎙 Recite & check': '🎙 تلاوت اور جانچ', '🧠 Hifz': '🧠 حفظ',
    '⬇ Save this surah’s audio for offline listening': '⬇ اس سورت کی آڈیو آف لائن سننے کے لیے محفوظ کریں', '✅ Audio saved on this device': '✅ آڈیو اس فون میں محفوظ ہے',
    // settings
    'Location': 'مقام', 'Use my GPS location': 'میرا جی پی ایس مقام استعمال کریں', 'Calculation Method': 'حساب کا طریقہ', 'Asr Calculation (Madhab)': 'عصر کا حساب (مسلک)', 'Hanafi': 'حنفی', 'Standard (Shafi\'i, Maliki, Hanbali)': 'معیاری (شافعی، مالکی، حنبلی)',
    'Time Format': 'وقت کا انداز', '12-hour': '۱۲ گھنٹے', '24-hour': '۲۴ گھنٹے', 'Hijri Date Correction': 'ہجری تاریخ کی درستی', 'Adjust if local moon sighting differs from the calculated date.': 'اگر مقامی رویتِ ہلال حسابی تاریخ سے مختلف ہو تو درست کریں۔',
    '− 1 day': '− ۱ دن', '+ 1 day': '+ ۱ دن', '0 days': '۰ دن', 'Pre-Prayer Reminder': 'نماز سے پہلے یاد دہانی', 'Notify me before each prayer': 'ہر نماز سے پہلے مجھے اطلاع دیں', '5 minutes before': '۵ منٹ پہلے', '10 minutes before': '۱۰ منٹ پہلے', '15 minutes before': '۱۵ منٹ پہلے', '20 minutes before': '۲۰ منٹ پہلے', '30 minutes before': '۳۰ منٹ پہلے',
    'Athan Alerts': 'اذان کی اطلاعات', 'Play sound & notify at prayer time': 'نماز کے وقت آواز اور اطلاع', 'Morning & evening azkar reminders': 'صبح و شام اذکار کی یاد دہانی', 'Enable Browser Notifications': 'براؤزر اطلاعات فعال کریں', '🔔 Send test notification': '🔔 آزمائشی اطلاع بھیجیں', 'Reset All My Data': 'میرا تمام ڈیٹا مٹائیں',
    'Qur\'an Audio': 'قرآن آڈیو', 'Translation audio (played after each ayah)': 'ترجمے کی آڈیو (ہر آیت کے بعد)', 'Off — Arabic recitation only': 'بند — صرف عربی تلاوت', 'Translation audio: off': 'ترجمے کی آڈیو: بند', '+ Urdu audio': '+ اردو آڈیو', '+ English audio': '+ انگریزی آڈیو', '+ Urdu & English audio': '+ اردو اور انگریزی آڈیو',
    'Urdu translation': 'اردو ترجمہ', 'English translation': 'انگریزی ترجمہ', 'Urdu, then English': 'پہلے اردو، پھر انگریزی', 'English': 'انگریزی', 'Urdu': 'اردو', 'English + Urdu': 'انگریزی + اردو', 'Offline Qur\'an Data': 'آف لائن قرآنی ڈیٹا', 'Text, translations & tafsir': 'متن، تراجم اور تفسیر', 'Ayah Finder index': 'آیت تلاش کی فہرست',
    'Reading': 'مطالعہ', 'Arabic style': 'عربی انداز', 'Arabic size': 'عربی سائز', 'Translation size': 'ترجمے کا سائز', 'Adhan & prayer silence': 'اذان اور نماز کے وقت خاموشی', 'Play adhan sound at prayer time': 'نماز کے وقت اذان کی آواز', 'Adhan for Dhuhr, Asr, Maghrib, Isha': 'ظہر، عصر، مغرب، عشاء کی اذان', 'Adhan for Fajr (optional)': 'فجر کی اذان (اختیاری)', '⬇ Use': '⬇ استعمال',
    'Full-screen prayer alert (swipe up to stop)': 'مکمل اسکرین نماز الرٹ (روکنے کے لیے اوپر سوائپ)', '👁 Preview prayer alert': '👁 الرٹ کا نمونہ', 'Allow full-screen alerts': 'مکمل اسکرین الرٹ کی اجازت', '⏹ Stop adhan': '⏹ اذان روکیں', '▶ Play saved adhan': '▶ محفوظ اذان سنیں', 'Switch phone to vibrate during prayer': 'نماز کے دوران فون وائبریٹ پر', 'Vibrate for (after adhan + 2 min)': 'وائبریٹ کا دورانیہ (اذان کے ۲ منٹ بعد)',
    'Daily ayah notification': 'روزانہ آیت کی اطلاع', 'Send an ayah every morning': 'ہر صبح ایک آیت بھیجیں', 'Time': 'وقت', 'Language & privacy': 'زبان اور رازداری', 'App language': 'ایپ کی زبان', 'Prayer times — adjust & iqama': 'اوقاتِ نماز — تبدیلی اور اقامت', 'Show iqama time & remind me': 'اقامت کا وقت دکھائیں اور یاد دلائیں', 'Adhan length': 'اذان کا دورانیہ', 'Play the full adhan': 'پوری اذان چلائیں',
    'Backup & share': 'بیک اپ اور شیئر', 'Back up': 'بیک اپ', 'Restore': 'بحال کریں', 'Create invite card': 'دعوتی کارڈ بنائیں', 'Set a PIN': 'پن لگائیں', 'Change PIN': 'پن تبدیل کریں', 'Remove PIN': 'پن ہٹائیں', '🔒 App lock is on': '🔒 ایپ لاک فعال ہے', 'App lock is off': 'ایپ لاک بند ہے', 'Enter your PIN': 'اپنا پن درج کریں', 'Forgot PIN?': 'پن بھول گئے؟', 'Wrong PIN': 'غلط پن',
    'Suhoor, iftar & Taraweeh reminders': 'سحری، افطار اور تراویح کی یاد دہانی', 'Ramadan reminders': 'رمضان کی یاد دہانی', '📲 Install App to Home Screen': '📲 ایپ کو ہوم اسکرین پر لگائیں',
    // progress / calendar / qibla / tasbih
    'Salah Tracker': 'نماز ٹریکر', 'Fasting': 'روزے', 'Log Today\'s Fast': 'آج کا روزہ درج کریں', 'Current streak': 'موجودہ تسلسل', 'Best streak': 'بہترین تسلسل', 'This Week': 'یہ ہفتہ', 'This month': 'یہ مہینہ', 'days logged': 'دن درج',
    'Prayer Consistency — Last 7 Days': 'نماز کی پابندی — پچھلے ۷ دن', 'Fasting Days — This Month': 'روزے — اس مہینے', 'Fasting Log — Last 30 Days': 'روزوں کا ریکارڈ — پچھلے ۳۰ دن', 'Upcoming Islamic Holidays': 'آنے والے اسلامی ایام', 'Suggested voluntary fasts: Mondays & Thursdays, and the White Days (13th–15th of the Hijri month).': 'نفلی روزے: پیر اور جمعرات، اور ایامِ بیض (ہجری ماہ کی ۱۳ تا ۱۵ تاریخ)۔',
    'Last 7 days': 'پچھلے ۷ دن', 'By prayer · last 30 days': 'نماز کے لحاظ سے · پچھلے ۳۰ دن', 'Qada (made-up prayers)': 'قضا نمازیں', '+ I made up a prayer': '+ میں نے ایک قضا پڑھی', 'Undo': 'واپس',
    'Qibla bearing': 'قبلے کی سمت', 'Enable Compass': 'قطب نما فعال کریں', 'Tap "Enable Compass" to align your device.': 'اپنا آلہ ہم سمت کرنے کے لیے «قطب نما فعال کریں» دبائیں۔', 'to Makkah': 'مکہ مکرمہ تک', 'magnetic': 'مقناطیسی', 'true': 'حقیقی',
    'Tasbih & Dhikr': 'تسبیح و ذکر', 'Lifetime tasbih count': 'کل تسبیحات', 'Target: 33': 'ہدف: ۳۳', 'of 33': 'از ۳۳', 'total counts': 'کل شمار',
    // khatm / zakat / events / misc screens
    'Complete the Qur\'an': 'قرآن مکمل کریں', 'Start plan': 'منصوبہ شروع کریں', 'Today\'s target': 'آج کا ہدف', '📖 Read now': '📖 ابھی پڑھیں', '✔ Mark today done': '✔ آج کا ہدف مکمل', '+ Add ayahs I read': '+ پڑھی ہوئی آیات شامل کریں', 'Daily reminder time': 'روزانہ یاد دہانی کا وقت', 'Or custom days': 'یا اپنے دن مقرر کریں',
    'Currency label': 'کرنسی', 'Gold price per gram': 'سونے کی قیمت فی گرام', 'Silver price per gram': 'چاندی کی قیمت فی گرام', 'Cash, bank & savings': 'نقد، بینک اور بچت', 'Gold you own (grams)': 'آپ کے پاس سونا (گرام)', 'Silver you own (grams)': 'آپ کے پاس چاندی (گرام)', 'Business stock / trade goods': 'کاروباری مال', 'Investments & shares': 'سرمایہ کاری اور شیئرز', 'Money owed to you (sure to be repaid)': 'آپ کو واجب الادا رقم', 'Debts you must pay now': 'فوری ادا کرنے والے قرض', 'Nisab based on': 'نصاب کی بنیاد', 'Total assets': 'کل اثاثے', 'Net wealth': 'خالص دولت', 'Below nisab — no zakat due': 'نصاب سے کم — زکوٰۃ واجب نہیں',
    'Remind me the evening before': 'ایک شام پہلے یاد دلائیں', 'Today': 'آج', 'Tomorrow': 'کل', 'Islamic New Year': 'اسلامی نیا سال', 'Day of Ashura (fast 9th & 10th)': 'یومِ عاشورہ (۹ اور ۱۰ کا روزہ)', 'Eid al-Fitr': 'عیدالفطر', 'Eid al-Adha': 'عیدالاضحیٰ', 'Day of Arafah (fasting recommended)': 'یومِ عرفہ (روزہ مستحب)', 'First day of Ramadan': 'رمضان کا پہلا دن', 'White Days begin (13–15) — recommended fasting': 'ایامِ بیض کا آغاز (۱۳–۱۵) — روزہ مستحب',
    'All': 'سب', 'With notes': 'نوٹس والے', 'Learn the basics': 'اسلام سیکھیں', 'Common questions': 'عام سوالات', '⤴ Share as card': '⤴ کارڈ کے طور پر شیئر', 'I am fasting today': 'میں آج روزے سے ہوں', 'Duas': 'دعائیں', '🌙 Last ten nights': '🌙 آخری عشرہ',
    // recite / hifz / mushaf
    'Surah': 'سورت', 'Mode': 'موڈ', 'From ayah': 'آیت سے', 'To ayah': 'آیت تک', 'Sensitivity': 'حساسیت', 'Strict': 'سخت', 'Normal': 'عام', 'Lenient': 'نرم', 'Follow (text visible)': 'پیروی (متن نظر آئے)', 'Memorize (text hidden)': 'حفظ (متن چھپا ہوا)', 'Ready': 'تیار', 'Listening…': 'سن رہا ہے…', 'Start': 'شروع', '🔊 Listen': '🔊 سنیں', '✔ Finish': '✔ ختم', '↺ Restart': '↺ دوبارہ', '💡 Reveal next': '💡 اگلا لفظ دکھائیں', 'Check typed text': 'لکھا ہوا متن جانچیں', 'Recent sessions': 'حالیہ مشقیں', 'Offline voice': 'آف لائن آواز', 'Prefer offline': 'آف لائن کو ترجیح',
    '🔁 Revision due': '🔁 دہرائی کا وقت', '➕ Add what you have memorized': '➕ جو حفظ کیا ہے وہ شامل کریں', 'Mark memorized': 'حفظ شدہ لکھیں', 'Remove': 'ہٹائیں', 'Whole surah': 'پوری سورت', 'Surah map': 'سورتوں کا نقشہ', 'Revise': 'دہرائیں', 'From': 'سے', 'To': 'تک',
    '‹ Previous': '‹ پچھلا', 'Next ›': 'اگلا ›', '📖 Ayah-wise view': '📖 آیت وار منظر', '▶ Play page': '▶ صفحہ سنیں', '🌐 Translation off': '🌐 ترجمہ بند', '🌐 Translation on': '🌐 ترجمہ جاری', 'Juz': 'پارہ',
    // common
    'Cancel': 'منسوخ', 'Close': 'بند کریں', 'Save': 'محفوظ کریں', 'Delete': 'حذف', 'Open': 'کھولیں', 'Back': 'واپس', '‹ Back': '‹ واپس', 'Share': 'شیئر', 'Again': 'دوبارہ', 'Quit': 'چھوڑیں', 'Keep': 'رہنے دیں', 'Use': 'استعمال', 'Toggle theme': 'تھیم بدلیں', 'Checking…': 'جانچ ہو رہی ہے…',
  };
  const PAT = [
    [/^(\d+) of (\d+) completed$/, (m) => `${m[1]} از ${m[2]} مکمل`], [/^Round (\d+) · (\d+) total$/, (m) => `چکر ${m[1]} · کل ${m[2]}`], [/^Round (\d+)$/, (m) => `چکر ${m[1]}`],
    [/^Page (\d+)$/, (m) => `صفحہ ${m[1]}`], [/^Day (\d+) of (\d+)$/, (m) => `دن ${m[1]} از ${m[2]}`], [/^in (\d+) d$/, (m) => `${m[1]} دن میں`], [/^Juz (\d+)$/, (m) => `پارہ ${m[1]}`],
    [/^(\d+) \/ (\d+) ayahs saved/, (m) => `${m[1]} / ${m[2]} آیات محفوظ`], [/^(\d+) days? left$/, (m) => `${m[1]} دن باقی`], [/^(\d+)% accuracy$/, (m) => `${m[1]}٪ درستی`], [/^Zakat due: (.+)$/, (m) => `واجب زکوٰۃ: ${m[1]}`], [/^(\d+) minutes$/, (m) => `${m[1]} منٹ`],
  ];
  const HIJ = { 'Muharram': 'محرم', 'Safar': 'صفر', 'Rabi al-Awwal': 'ربیع الاول', 'Rabi al-Thani': 'ربیع الثانی', 'Rabi al-Akhir': 'ربیع الثانی', 'Jumada al-Awwal': 'جمادی الاول', 'Jumada al-Thani': 'جمادی الثانی', 'Jumada al-Akhirah': 'جمادی الثانی', 'Rajab': 'رجب', 'Sha\'ban': 'شعبان', 'Shaaban': 'شعبان', 'Ramadan': 'رمضان', 'Shawwal': 'شوال', 'Dhu al-Qi\'dah': 'ذوالقعدہ', 'Dhu al-Qadah': 'ذوالقعدہ', 'Dhu al-Hijjah': 'ذوالحجہ', 'Dhul Hijjah': 'ذوالحجہ', 'Dhul Qa\'dah': 'ذوالقعدہ' };
  const GREG = { Jan: 'جنوری', Feb: 'فروری', Mar: 'مارچ', Apr: 'اپریل', May: 'مئی', Jun: 'جون', Jul: 'جولائی', Aug: 'اگست', Sep: 'ستمبر', Oct: 'اکتوبر', Nov: 'نومبر', Dec: 'دسمبر', Mon: 'پیر', Tue: 'منگل', Wed: 'بدھ', Thu: 'جمعرات', Fri: 'جمعہ', Sat: 'ہفتہ', Sun: 'اتوار', January: 'جنوری', February: 'فروری', March: 'مارچ', April: 'اپریل', June: 'جون', July: 'جولائی', August: 'اگست', September: 'ستمبر', October: 'اکتوبر', November: 'نومبر', December: 'دسمبر', Monday: 'پیر', Tuesday: 'منگل', Wednesday: 'بدھ', Thursday: 'جمعرات', Friday: 'جمعہ', Saturday: 'ہفتہ', Sunday: 'اتوار' };
  const SUBS = [];
  Object.keys(HIJ).sort((a, b) => b.length - a.length).forEach((k) => SUBS.push([new RegExp('\\b' + k.replace(/'/g, "['’]") + '\\b', 'g'), HIJ[k]]));
  Object.keys(GREG).sort((a, b) => b.length - a.length).forEach((k) => SUBS.push([new RegExp('\\b' + k + '\\b', 'g'), GREG[k]]));
  SUBS.push([/ AH\b/g, ' ہجری'], [/\bAM\b/g, 'ص'], [/\bPM\b/g, 'م'], [/\bIqama\b/g, 'اقامت'], [/\bSurah\b/g, 'سورۃ'], [/\bAyah\b/g, 'آیت'], [/\bAlaikum\b/g, 'علیکم']);

  const orig = new WeakMap(), mine = new WeakMap(); let on = false, obs = null;
  const SKIP = '[data-noi18n],.azkar-ar,.ar-sm,.mp-text,.rc-text,.ayah-card .ar,.nm-ar,.tb-arabic,textarea,script,style,.ar-name,.mp-sh b,.rw';
  function tr(s) {
    const t = s.trim(); if (!t || /^[\d\s.:,\-–—/%+×·()]+$/.test(t)) return s;
    let r = D[t]; if (r === undefined) { for (const [re, fn] of PAT) { const m = re.exec(t); if (m) { r = fn(m); break; } } }
    if (r === undefined) { r = t; for (const [re, rep] of SUBS) r = r.replace(re, rep); if (r === t) return s; }
    return s.replace(t, r);
  }
  function node(n) {
    if (!on || n.nodeType !== 3) return; const p = n.parentNode; if (!p || (p.closest && p.closest(SKIP))) return;
    if (mine.get(n) === n.nodeValue) return;           // already ours
    const v = n.nodeValue, r = tr(v); if (r === v) return; orig.set(n, v); mine.set(n, r); n.nodeValue = r;
  }
  function attrs(el) { if (!on || el.nodeType !== 1) return; ['placeholder', 'title', 'aria-label'].forEach((a) => { const v = el.getAttribute && el.getAttribute(a); if (v && !el['__o_' + a]) { const r = tr(v); if (r !== v) { el['__o_' + a] = v; el.setAttribute(a, r); } } }); }
  function walk(root) {
    if (!on || !root) return; if (root.nodeType === 3) { node(root); return; }
    const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n; while ((n = tw.nextNode())) node(n);
    if (root.querySelectorAll) { attrs(root); root.querySelectorAll('[placeholder],[title],[aria-label]').forEach(attrs); }
  }
  function revert() {
    const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n; while ((n = tw.nextNode())) { if (orig.has(n) && mine.get(n) === n.nodeValue) n.nodeValue = orig.get(n); }
    document.querySelectorAll('[placeholder],[title],[aria-label]').forEach((el) => ['placeholder', 'title', 'aria-label'].forEach((a) => { if (el['__o_' + a]) { el.setAttribute(a, el['__o_' + a]); delete el['__o_' + a]; } }));
  }
  function set(lang) {
    const ur = lang === 'ur'; try { localStorage.setItem('skUi', ur ? 'ur' : 'en'); } catch (e) {}
    const h = document.documentElement; h.classList.toggle('ur-ui', ur); h.setAttribute('dir', ur ? 'rtl' : 'ltr'); h.setAttribute('lang', ur ? 'ur' : 'en');
    if (ur) { on = true; walk(document.body); if (!obs) { obs = new MutationObserver((ms) => { ms.forEach((m) => { if (m.type === 'characterData') node(m.target); else m.addedNodes.forEach((a) => walk(a)); }); }); obs.observe(document.body, { childList: true, subtree: true, characterData: true }); } }
    else { on = false; revert(); if (obs) { obs.disconnect(); obs = null; } }
  }
  const style = document.createElement('style');
  style.textContent = `.ur-ui body{ font-family:'Noto Naskh Arabic','Onest',sans-serif; } .ur-ui .ab-title{ font-family:'Noto Naskh Arabic','Onest',sans-serif; font-size:24px; }
  .ur-ui .time,.ur-ui .cd,.ur-ui .count,.ur-ui .of,.ur-ui [dir="ltr"],.ur-ui input[type=number],.ur-ui input[type=time],.ur-ui input[type=url]{ direction:ltr; unicode-bidi:plaintext; }
  .ur-ui .bottomnav .navitem span,.ur-ui .tile,.ur-ui .btn,.ur-ui .subtab,.ur-ui .chip{ font-family:'Noto Naskh Arabic','Onest',sans-serif; line-height:1.5; }
  .ur-ui .azkar-ar,.ur-ui .ar-sm,.ur-ui .mp-text,.ur-ui .rc-text{ direction:rtl; } .ur-ui .sk-p,.ur-ui .ln-b,.ur-ui .finder-meta{ line-height:1.9; } .ur-ui select{ background-position:left 12px center; padding-left:34px; padding-right:12px; }`;
  document.head.appendChild(style);
  window.SKI18N = { set, refresh() { if (on) walk(document.body); }, tr };
  const start = () => {
    try { if (localStorage.getItem('skUi') === 'ur') set('ur'); } catch (e) {}
    let tries = 0; const t = setInterval(() => { tries++; if (window.STATE && STATE.settings && STATE.settings.ui) { if (STATE.settings.ui === 'ur' && !on) set('ur'); if (STATE.settings.ui === 'en' && on) set('en'); clearInterval(t); } else if (tries > 40) clearInterval(t); }, 250);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
