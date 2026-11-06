/* ===========================================================================
 * search-core.js — Sakeenah Ayah Finder: shared text engine
 * ---------------------------------------------------------------------------
 * Used by BOTH the offline index builder (tools/build-data.mjs, Node) and the
 * in-browser search worker (search-worker.js). Sharing one file guarantees the
 * words that were indexed at build time are tokenised *identically* at query
 * time — the single most common cause of "search can't find it" bugs.
 *
 * Handles three scripts in one pipeline:
 *   • Latin (English translation / English tafsir / romanised Islamic terms)
 *   • Arabic (Uthmani text — diacritics, Qur'anic marks, alef/ya/ta-marbuta)
 *   • Urdu   (shares the Arabic-script normaliser so Urdu and Arabic words
 *            that are spelled the same match each other)
 * plus a multilingual concept lexicon so one word finds every aspect of an idea
 * (e.g. "jihad" → strive, struggle, fight, جہاد, جاهدوا, قتال …).
 * ======================================================================== */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.SakeenahCore = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* ------------------------------ script detection ------------------------------ */
  const RE_ARABIC_SCRIPT = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
  const RE_WORD = /[\p{L}\p{M}\p{N}'’ʼ]+/gu;
  const isArabicScript = (w) => RE_ARABIC_SCRIPT.test(w);

  /* ------------------------------ Arabic-script normaliser ------------------------------ */
  const RE_AR_STRIP = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640\u08D3-\u08FF\u200C\u200D\u200E\u200F\uFEFF\u0621\u06E5\u06E6]/g;
  function normArabicScript(w) {
    w = w.replace(/\uFDF2/g, 'الله').replace(/\uFDFA/g, '');
    w = w.replace(RE_AR_STRIP, '');
    w = w
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/[ىیيېۍێۓے]/g, 'ي')
      .replace(/[کك]/g, 'ك')
      .replace(/[ةہھهۃەۂ]/g, 'ه')
      .replace(/ؤ/g, 'و')
      .replace(/ئ/g, 'ي')
      .replace(/ں/g, 'ن')
      .replace(/[۰-۹٠-٩]/g, '');
    return w;
  }
  const AR_SUFFIXES = ['ات', 'ون', 'ين', 'وا', 'ها', 'هم', 'هن', 'كم', 'نا', 'ه'];
  function stemArabicScript(w) {
    w = normArabicScript(w);
    if (w.length < 2) return w;
    if (w === 'الله' || w === 'لله') return 'الله';
    // 1) definite article & common clitic combinations
    const m = /^(?:وال|فال|بال|كال|لل|ال)(.+)$/.exec(w);
    if (m && m[1].length >= 3) w = m[1];
    else if (w.length >= 5 && w[0] === 'و') w = w.slice(1);   // وجهدوا → جهدوا
    if (w === 'الله') return w;
    // 2) inflectional suffix (plural / pronoun / verb endings)
    if (w.length > 4) {
      for (const s of AR_SUFFIXES) {
        if (w.endsWith(s) && w.length - s.length >= 3) { w = w.slice(0, -s.length); break; }
      }
    }
    // 3) Uthmani script drops many alefs (جَٰهِدُوا vs جاهدوا): drop non-initial alef so both agree
    if (w.length >= 4) w = w[0] + w.slice(1).replace(/ا/g, '');
    return w;
  }

  /* ------------------------------ English stemmer ------------------------------ */
  // Deliberately light and *consistent* (not linguistically perfect): it only has
  // to map patience/patient, strive/striving/strives, forgive/forgiveness/forgiving
  // etc. to the same token at index time and query time.
  function stemEnglish(w) {
    w = w.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/['’ʼ]/g, '');
    w = w.replace(/[^a-z0-9]/g, '');
    if (w.length <= 3) return w;
    // plurals
    if (/ies$/.test(w) && w.length > 4) w = w.slice(0, -3) + 'y';
    else if (/sses$/.test(w)) w = w.slice(0, -2);
    else if (/(?:ss|us|is)$/.test(w)) { /* keep */ }
    else if (/s$/.test(w)) w = w.slice(0, -1);
    // derivational → inflectional → adjectival, each stage at most once, in sequence
    const stages = [
      /(?:fulness|ness|ment|ship|hood)$/,
      /(?:ation|ition|ing|ed)$/,
      /(?:ly)$/,
      /(?:ful|less|ous)$/,
      /(?:er|or)$/,
    ];
    for (const re of stages) {
      if (re.test(w) && w.replace(re, '').length >= 4) w = w.replace(re, '');
    }
    w = w.replace(/ence$/, 'ent').replace(/ance$/, 'ant');
    if (w.length > 6 && /en$/.test(w)) w = w.slice(0, -2);          // forgiven → forgiv
    w = w.replace(/(.)\1$/, (mm, c) => (/[lsz]/.test(c) ? mm : c)); // running → run
    w = w.replace(/e$/, '').replace(/y$/, 'i');
    return w;
  }

  /* ------------------------------ stop words ------------------------------ */
  const STOP_EN = new Set(('a about above after again against all also am an and any are as at be because been before being below between both but by can could did do does doing down during each few for from further had has have having he her here hers herself him himself his how i if in into is it its itself just me more most my myself no nor not of off on once only or other our ours out over own same she should so some such than that the their theirs them themselves then there these they this those through to too under until up very was we were what when where which while who whom why will with would you your yours yourself said say says also thus shall may might must upon unto verily indeed ie eg etc one two')
    .split(/\s+/).filter(Boolean));
  const STOP_AR_RAW = ('من في على الى إلى عن ما لا ان إن أن انه إنه انها إنها الذي التي الذين هذا هذه ذلك تلك هو هي هم هن انت انا نحن او أو ثم قد كان كانوا يكون لم لن ليس كل بل اذا إذا اذ إذ حتى مع بعد قبل عند هل ما ماذا كيف اي أي فيه فيها منه منها به بها له لها لهم عليه عليها عليهم الا إلا و كي'
    + ' کی کے کا کو سے میں اور یہ وہ ہے ہیں تھا تھے تھی نے پر کہ جو بھی ہو اس ان کر کرنے ہی تو لیے لئے کیا جس جن گیا گئے گئی کیے ایک تھیں ہوا ہوئے ہوئی ہوں ہوتا ہوتے والا والے والی ساتھ بعد پھر اگر مگر لیکن جب تب جہاں وہاں یہاں کوئی سب کچھ کسی کر کے کرکے رہا رہے رہی ہوگا ہوگی نہ نہیں اپنے اپنی اپنا ان کے ان کی ان کا اسی انہیں انھیں اسے ہم تم آپ میرے میری میرا ہمارے ہماری تمہارے تمہاری').split(/\s+/).filter(Boolean);
  const STOP_AR = new Set(STOP_AR_RAW.map((w) => stemArabicScript(w)));

  /* ------------------------------ tokenizer ------------------------------ */
  // Returns [{ t: indexedToken, raw, start, end, script:'en'|'ar' }]. Stop words dropped.
  function tokenize(text, opts) {
    const keepStop = opts && opts.keepStop;
    const out = [];
    if (!text) return out;
    const s = String(text);
    RE_WORD.lastIndex = 0;
    let m;
    while ((m = RE_WORD.exec(s))) {
      const raw = m[0];
      if (/^\p{N}+$/u.test(raw)) continue;
      if (isArabicScript(raw)) {
        const t = stemArabicScript(raw);
        if (t.length < 2) continue;
        if (!keepStop && STOP_AR.has(t)) continue;
        out.push({ t, raw, start: m.index, end: m.index + raw.length, script: 'ar' });
      } else {
        const low = raw.toLowerCase().replace(/['’ʼ]s$/, '');
        const t = stemEnglish(low);
        if (t.length < 2) continue;
        if (!keepStop && (STOP_EN.has(low.replace(/['’ʼ]/g, '')) || STOP_EN.has(t))) continue;
        out.push({ t, raw, start: m.index, end: m.index + raw.length, script: 'en' });
      }
    }
    return out;
  }
  const tokenStrings = (text) => tokenize(text).map((x) => x.t);

  /* ------------------------------ concept lexicon ------------------------------ */
  // Each line = one concept. First item is the display label. Items are English,
  // romanised Arabic/Urdu, Arabic and Urdu words/phrases, all treated as synonyms.
  const LEXICON_RAW = `
patience|patient|perseverance|persevere|steadfast|steadfastness|endure|endurance|forbearance|sabr|sabar|صبر|صابر|صابرين|صبروا|اصبر|استقامت|ثابت قدم|برداشت
jihad|strive|striving|struggle|fight in the way|exert|exertion|mujahid|mujahideen|mujahidin|jahada|جهاد|جاهد|جاهدوا|يجاهد|مجاهد|مجاهدين|جہاد|جدوجہد|کوشش|مجاہد|قتال|قاتلوا
war and fighting|war|battle|fight|fighting|combat|combatants|enemy|enemies|qital|harb|حرب|قتال|قاتلوا|عدو|اعداء|جنگ|لڑائی|لڑو|لڑنا|دشمن|دشمنوں
gratitude|grateful|thank|thankful|thanks|thankfulness|shukr|shukar|shukran|shukria|شكر|شاكر|اشكروا|شکر|شکرگزار|احسان مند
mercy|merciful|compassion|compassionate|rahma|rahmah|rahmat|rehmat|rehmah|rahman|raheem|rahim|رحمة|رحيم|رحمن|رحمت|مہربان|رحم|ترس
parents|parent|mother|father|mothers|fathers|walidayn|walidain|birr al walidayn|والدين|والدان|والدة|ماں|باپ|والدین|ماں باپ|بر الوالدين
forgiveness|forgive|forgiving|forgiven|pardon|absolve|maghfira|maghfirah|maghfirat|magfirat|ghafoor|ghaffar|istighfar|astaghfirullah|عفو|غفر|مغفرة|غفور|استغفر|استغفار|معاف|معافی|بخش|بخشش|مغفرت|عفا|درگزر
repentance|repent|tawba|tawbah|taubah|tauba|toba|turn in repentance|تاب|توبة|توبہ|التواب|تائب
justice|just|fair|fairness|equity|equitable|adl|qist|عدل|قسط|انصاف|عادل|اقسطوا|عدل و انصاف
oppression|oppress|oppressor|oppressors|wrongdoer|wrongdoers|injustice|tyranny|tyrant|zulm|zalim|zalimeen|ظلم|ظالم|ظالمين|ظلموا|طغى|ظالمون|ناانصافی|جابر|ستم
fasting|fast|sawm|siyam|roza|roze|rozay|ramadan|ramadhan|ramazan|صوم|صيام|صام|رمضان|روزہ|روزے|روزه|صیام
prayer|pray|salah|salat|salaat|namaz|namaaz|prostrate|prostration|sujood|sajda|sajdah|ruku|bowing|صلاة|الصلاة|اقيموا الصلاة|سجد|سجود|ركوع|نماز|سجدہ|رکوع|اقامت
charity|zakat|zakah|zakaat|sadaqah|sadaqa|sadqa|khairat|alms|almsgiving|spend|spending|infaq|infaaq|poor|needy|زكاة|صدقة|انفاق|انفقوا|ينفقون|فقير|مسكين|زکوٰۃ|زکوة|صدقہ|خیرات|مسکین|فقیر|غریب|خرچ
pilgrimage|hajj|umrah|pilgrim|kaaba|kabah|ka'bah|makkah|mecca|tawaf|safa|marwa|حج|عمرة|كعبة|مكة|عمرہ|کعبہ|بیت اللہ|بيت الله|طواف
faith|belief|believe|believers|believer|iman|imaan|eman|mumin|momin|mominoon|ايمان|امنوا|مؤمن|مؤمنين|المؤمنون|ایمان|مومن|مومنین|یقین
disbelief|disbelieve|disbelievers|unbelievers|unbeliever|kafir|kuffar|kufr|كفر|كافر|كفروا|الكافرين|کافر|کفر|کافرین|منکر|انکار
hypocrisy|hypocrite|hypocrites|nifaq|munafiq|munafiqeen|munafiqun|نفاق|منافق|المنافقين|منافقين|منافقین
shirk|polytheism|polytheist|polytheists|associate partners|partners with allah|idolatry|idol|idols|مشرك|شرك|مشركين|اشركوا|شريك|شرک|مشرک|مشرکین|بت|بتوں|شریک
oneness of allah|oneness|tawhid|tawheed|monotheism|unity of god|one god|توحيد|احد|وحدانيت|توحید|واحد|اکیلا|ایک اللہ
paradise|heaven|jannah|jannat|janat|garden|gardens|eden|firdaws|الجنة|جنة|جنات|فردوس|عدن|جنت|باغات|جنتیں|بہشت
hell|hellfire|fire|jahannam|jahanam|jahim|saqar|dozakh|punishment|torment|chastisement|azab|adhab|عذاب|جهنم|نار|النار|جحيم|سعير|سقر|جہنم|آگ|دوزخ|سزا
day of judgment|judgment|judgement|resurrection|qayamat|qiyamat|last day|hereafter|afterlife|qiyamah|qiyama|akhirah|akhira|reckoning|day of reckoning|يوم القيامة|قيامة|يوم الدين|الاخرة|الساعة|حساب|قیامت|آخرت|روز جزا|یوم الدین
death|die|dying|dead|mortal|soul|souls|mawt|الموت|موت|يموت|نفس|توفى|يتوفى|مرنا|وفات|مرنے|جان|روح
prophets|prophet|messenger|messengers|rasul|nabi|anbiya|رسول|نبي|نبيين|انبياء|مرسلين|رسل|نبی|انبیاء|پیغمبر
moses|musa|pharaoh|firaun|firawn|موسى|فرعون|موسی|موسیٰ
jesus|isa|messiah|christ|maryam|mary|عيسى|المسيح|مريم|عیسیٰ|عیسی|مسیح|مریم
abraham|ibrahim|khalil|ابراهيم|ابراہیم|خليل
satan|shaytan|shaitan|devil|iblis|evil one|whisper|whispering|waswas|شيطان|الشيطان|ابليس|وسوسة|الخناس|شیطان|ابلیس|وسوسہ|خناس
angels|angel|malak|malaika|jibril|gabriel|ملك|ملائكة|جبريل|فرشتے|فرشتہ|فرشتوں|جبرائیل
the quran|quran|qur'an|koran|scripture|book|revelation|revealed|wahy|kitab|قران|كتاب|الكتاب|وحي|انزل|تنزيل|کتاب|وحی|نازل
guidance|guide|guided|hidayah|hidaya|hidayat|straight path|right path|sirat|sirat al mustaqim|هدى|هداية|صراط|مستقيم|الصراط المستقيم|هدایت|ہدایت|سیدھا راستہ|صراط مستقیم|رہنمائی|راہنمائی
going astray|astray|misguided|misguidance|go astray|dalal|dalalah|ضلال|ضل|ضالين|گمراہ|گمراہی|بھٹک
knowledge|know|knowledgeable|learned|scholars|ilm|alim|ulama|wisdom|hikmah|hikma|علم|العلم|علماء|يعلم|حكمة|عالم|علما|حکمت|دانائی
reflection|reflect|ponder|think|reason|intellect|understanding|contemplate|tafakkur|tadabbur|يتفكرون|تفكر|تدبر|يعقلون|عقل|افلا تعقلون|غور|غور و فکر|سوچ|سمجھ
trust in allah|trust|tawakkul|rely|reliance|depend|توكل|يتوكل|توكلوا|وكيل|حسبنا|توکل|بھروسہ|بھروسا|اعتماد
taqwa|piety|pious|god-fearing|god fearing|fear of allah|righteous|righteousness|muttaqin|muttaqeen|khashyah|khawf|تقوى|متقين|المتقين|اتقوا|يتقون|خشية|خوف|تقویٰ|تقوی|پرہیزگار|متقی|متقین|ڈر
righteous deeds|good deeds|good work|good works|deeds|amal salih|amal|salih|saliha|salihat|عمل صالح|الصالحات|صالح|صالحات|نیک عمل|نیک|اعمال|عمل
sin|sins|sinful|sinner|transgress|transgression|iniquity|wrongdoing|disobedience|ithm|dhanb|dhunub|اثم|ذنب|ذنوب|معصية|فسق|فاسق|گناہ|گناہوں|نافرمانی
supplication|dua|du'a|invoke|invocation|call upon|ask allah|دعاء|ادعوني|يدعو|دعوة|دعا|پکارنا|مانگنا
remembrance of allah|remembrance|remember|dhikr|zikr|mention|glorify|tasbih|tasbeeh|praise|hamd|ذكر|اذكروا|تسبيح|سبح|حمد|ذکر|یاد|تسبیح
love|beloved|loves|affection|mawadda|hubb|محبة|حب|يحب|يحبهم|ود|مودة|محبت|پیار|دوستی
kindness|kind|kindly|benevolence|excellence|goodness|treatment|dutiful|respect|honor|honour|ihsan|muhsin|muhsineen|do good|doers of good|حسن سلوك|سلوک|احسان|محسنين|المحسنين|احسنوا|نیکی|بھلائی|محسنین|اچھا سلوک
truthfulness|truth|truthful|honest|honesty|sidq|siddiq|sadiq|صدق|صادقين|الصادقين|صديق|سچ|سچائی|سچا|صادق|راست
lying|lie|lies|liar|liars|falsehood|deceit|kadhib|kidhb|كذب|كاذب|كذبوا|الكاذبين|جھوٹ|جھوٹا|جھوٹے|کذب|باطل
backbiting|backbite|gossip|slander|ghiba|ghibah|tajassus|spy|spying|suspicion|mock|ridicule|insult|غيبة|يغتب|تجسسوا|همزة|لمزة|غیبت|چغلی|تجسس|بدگمانی|مذاق|عیب
arrogance|arrogant|pride|proud|boast|boasting|kibr|takabbur|mustakbir|كبر|استكبر|متكبر|مستكبرين|تکبر|غرور|گھمنڈ|فخر|متکبر
humility|humble|humbly|khushu|khushoo|submissive|lowliness|خشوع|خاشعين|تواضع|اخبتوا|عاجزی|انکساری|فروتنی
anger|angry|wrath|rage|restrain anger|ghadab|غضب|الغيظ|كظم|غصہ|غصے|ناراض
envy|jealous|jealousy|hasad|حسد|حاسد|رشک|جلن
wealth|riches|money|rich|property|assets|mal|amwal|usury|riba|interest|مال|اموال|ربا|الربا|غنى|دولت|سود|سود خور
provision|sustenance|livelihood|provide|rizq|rizk|رزق|يرزق|رازق|روزی
orphans|orphan|yatim|yatama|يتيم|يتامى|اليتامى|یتیم|یتیموں|یتامیٰ
neighbors|neighbor|neighbour|neighbours|jar|الجار|جار|پڑوسی|ہمسایہ|ہمسائے
marriage|marry|wife|wives|husband|spouse|spouses|nikah|zawj|azwaj|نكاح|زوج|ازواج|زواج|تنكحوا|نکاح|بیوی|شوہر|شادی|زوجہ
divorce|divorced|talaq|iddah|idda|طلاق|المطلقات|عدة|عدت|خلع
inheritance|inherit|heirs|heir|bequest|mirath|ميراث|يورث|وصية|ورثة|وراثت|میراث|وصیت|ورثہ|وارث
peace|salam|reconciliation|reconcile|truce|treaty|ceasefire|سلم|السلام|صلح|اصلح|امان|امن|سلامتی|معاہدہ
covenant|promise|pledge|oath|vow|fulfil|fulfill|agreement|amanah|عهد|وعد|ميثاق|اوفوا|امانة|عہد|وعدہ|قسم|امانت|وفا
creation|create|created|creator|heavens and earth|sky|skies|earth|sun|moon|stars|night and day|mountains|خلق|السماوات والارض|شمس|قمر|ليل|نهار|جبال|آسمان|زمین|سورج|چاند|رات|دن|پہاڑ
water and rain|rain|water|sea|ocean|river|rivers|ماء|مطر|بحر|انهار|پانی|بارش|سمندر|دریا
animals|bee|bees|ant|ants|camel|cattle|livestock|cow|spider|elephant|birds|bird|insects|نحل|نمل|ناقة|انعام|بقرة|عنكبوت|فيل|طير|شہد کی مکھی|چیونٹی|اونٹ|مویشی|گائے|مکڑی|ہاتھی|پرندے
lawful and forbidden|lawful|halal|haram|forbidden|prohibited|permitted|unlawful|pork|swine|carrion|wine|intoxicants|intoxicant|gambling|maysir|khamr|حلال|حرام|الخمر|الميسر|خنزير|ميتة|انصاب|شراب|جوا|سور|مردار|نشہ
modesty|modest|chastity|chaste|hijab|veil|adultery|fornication|zina|lower their gaze|gaze|private parts|حجاب|جلباب|خمر|زنا|غض|يغضوا|فروج|حیا|پردہ|نگاہیں|عفت|شرمگاہ
trials|trial|test|tested|tribulation|affliction|calamity|hardship|adversity|distress|difficulty|fitnah|fitna|ibtila|bala|بلاء|ابتلاء|فتنة|مصيبة|ضراء|بأساء|عسر|يسر|آزمائش|مصیبت|مشکل|تکلیف|آزماتا|فتنہ|سختی|آسانی|بلا|دکھ|غم
hope and despair|hope|despair|despondent|despond|rajaa|qunut|yaas|رجاء|يائس|تقنطوا|قنوط|امل|امید|ناامید|مایوس|مایوسی
sincerity|sincere|ikhlas|purely|devotion|exclusively|اخلاص|مخلصين|مخلصا|خلوص|مخلص|نیت
showing off|riya|ostentation|show off|يراءون|رياء|ریا|دکھاوا|ریاکار
worldly life|this world|dunya|transient|vanity|pleasures|الدنيا|الحياة الدنيا|متاع|غرور|دنیا|دنیاوی|زندگانی|فانی
brotherhood and unity|brothers|brotherhood|unity|united|divide|division|sects|disunity|ukhuwwa|اخوة|اخوان|اعتصموا|حبل الله|تفرقوا|فرقة|شيعا|بھائی|بھائی چارہ|اتحاد|فرقے|تفرقہ|اخوت
consultation|consult|shura|shurah|شورى|شاورهم|مشورہ|شوریٰ
light and darkness|light|noor|nur|darkness|darknesses|نور|ظلمات|ظلمة|روشنی|اندھیرے|اندھیرا
freeing slaves|slaves|slave|free a slave|neck|riqab|رقبة|رقاب|غلام|گردن|آزاد|غلامی
migration|migrate|migration|emigrate|hijrah|hijra|hijrat|هاجر|هجرة|مهاجرين|ہجرت|مہاجر
children|child|son|sons|daughters|daughter|offspring|progeny|ولد|اولاد|ابناء|بنين|بنات|ذرية|بچے|بیٹا|بیٹی|نسل
friends and allies|friend|friends|ally|allies|awliya|wali|protector|guardian|ولي|اولياء|مولى|دوست|ولی|حمایتی|سرپرست
magic and sorcery|magic|sorcery|sorcerer|witchcraft|sihr|evil eye|سحر|ساحر|جادو|جادوگر
jinn|jinns|jinni|الجن|جن|جنات
corruption|bribe|bribery|corrupt|mischief|fasad|فساد|مفسدين|رشوة|بگاڑ|رشوت
honest measure|measure|weight|scales|cheat|cheating|fraud|tatfif|ميزان|تطفيف|مطففين|كيل|وزن|ناپ تول|ترازو|کم تولنا|دھوکا
food and eating|food|eat|eating|drink|drinking|bread|fruit|fruits|honey|milk|dates|olive|olives|fig|figs|pomegranate|grapes|طعام|اكل|شرب|فاكهة|عسل|لبن|تمر|زيتون|تين|رمان|عنب|کھانا|کھانے|پینا|پھل|شہد|دودھ|کھجور|زیتون|انجیر|انار|انگور
sleep and rest|sleep|slumber|rest|dream|dreams|dreamt|نوم|نعاس|رقود|رؤيا|احلام|نیند|خواب|آرام
women|woman|female|girls|nisa|nisaa|نساء|امراة|انثى|عورت|عورتیں|خواتین|عورتوں
men|man|male|rijal|رجال|مرد|مردوں|آدمی
time and age|time|age|era|ages|asr|dahr|year|years|month|months|عصر|دهر|سنين|شهر|اشهر|وقت|زمانہ|سال|مہینہ|مہینے
anger of allah|wrath of allah|curse|cursed|curse of allah|la'nah|laanat|لعنة|ملعون|لعنت
`;

  // Named verses / popular titles → exact references.
  const NAMED_VERSES = [
    { names: ['ayat al kursi', 'ayatul kursi', 'ayat ul kursi', 'ayah al kursi', 'throne verse', 'verse of the throne', 'آية الكرسي', 'آیت الکرسی', 'آیۃ الکرسی'], refs: [[2, 255]], label: 'Ayat al-Kursi (Throne Verse)' },
    { names: ['light verse', 'ayat an nur', 'ayat al nur', 'ayat un noor', 'آیت النور', 'آية النور'], refs: [[24, 35]], label: 'Ayat an-Nur (Light Verse)' },
    { names: ['last two verses of baqarah', 'last verses of baqarah', 'amana rasul', 'amanar rasul', 'امن الرسول'], refs: [[2, 285], [2, 286]], label: 'Last two verses of Al-Baqarah' },
    { names: ['ayat al dayn', 'verse of debt', 'longest verse', 'debt verse', 'آیت الدین'], refs: [[2, 282]], label: 'Ayat ad-Dayn (longest verse)' },
    { names: ['ayat al mubahala', 'mubahala'], refs: [[3, 61]], label: 'Verse of Mubahala' },
    { names: ['ayat al hijab', 'verse of hijab'], refs: [[33, 59], [24, 31]], label: 'Verses of hijab' },
    { names: ['ayat as sayf', 'sword verse'], refs: [[9, 5]], label: 'Verse 9:5' },
  ];

  /* ------------------------------ lexicon index ------------------------------ */
  let _lex = null;
  function buildLexicon() {
    if (_lex) return _lex;
    const concepts = [];          // [{label, terms:[display], keys:[normalised keys]}]
    const byKey = new Map();      // normalised key -> [conceptIdx]
    const keyOf = (phrase) => tokenize(phrase, { keepStop: true }).map((x) => x.t).join(' ');
    LEXICON_RAW.split('\n').map((l) => l.trim()).filter(Boolean).forEach((line) => {
      const items = line.split('|').map((x) => x.trim()).filter(Boolean);
      const idx = concepts.length;
      const keys = new Set();
      items.forEach((it) => {
        const k = keyOf(it);
        if (!k) return;
        keys.add(k);
        if (!byKey.has(k)) byKey.set(k, []);
        if (!byKey.get(k).includes(idx)) byKey.get(k).push(idx);
      });
      concepts.push({ label: items[0], items, keys: [...keys] });
    });
    _lex = { concepts, byKey, keyOf };
    return _lex;
  }

  /* ------------------------------ query analysis ------------------------------ */
  // Returns:
  //  base:    [{ t, raw, script }]  — what the user literally typed (stop-words dropped)
  //  related: Map(token -> {w, concepts:Set(label)}) — expansions from the lexicon
  //  concepts:[label,...] — concepts recognised in the query
  // Words that describe the *request* rather than the topic ("verses about patience", "ayat related to…").
  const NOISE_RAW = ['quran', "qur'an", 'verse', 'verses', 'ayah', 'ayahs', 'ayat', 'surah', 'say', 'says', 'said', 'tell', 'show', 'find', 'give', 'want', 'need', 'looking', 'look', 'search', 'related', 'regarding', 'concerning', 'mention', 'mentioned', 'talk', 'talks', 'speak', 'speaks', 'please', 'any', 'ayah', 'آیت', 'آیات', 'آیتیں', 'سورة', 'سورہ', 'متعلق', 'بارے', 'بتائیں', 'دکھائیں', 'تلاش', 'ڈھونڈیں', 'قرآن', 'قران'];
  let _noise = null;
  const noiseSet = () => (_noise = _noise || new Set(NOISE_RAW.map((w) => (isArabicScript(w) ? stemArabicScript(w) : stemEnglish(w)))));
  function analyzeQuery(query) {
    const lex = buildLexicon();
    const all = tokenize(query, { keepStop: true });
    let base = tokenize(query);
    const trimmed = base.filter((b) => !noiseSet().has(b.t));
    if (trimmed.length) base = trimmed;      // never strip a query down to nothing ("quran" alone still searches)
    const baseSet = new Set(base.map((b) => b.t));
    const related = new Map();
    const concepts = [];
    const matchedConcept = new Map();   // conceptIdx -> Set(base tokens that triggered it)

    // try 1..4-word windows against the lexicon (longest first)
    const toks = all.map((x) => x.t);
    const used = new Array(toks.length).fill(false);
    for (let n = 4; n >= 1; n--) {
      for (let i = 0; i + n <= toks.length; i++) {
        const key = toks.slice(i, i + n).join(' ');
        const hit = lex.byKey.get(key);
        if (!hit) continue;
        // single stop-word windows are ignored (e.g. "in", "the")
        if (n === 1 && !baseSet.has(toks[i])) continue;
        const slotToks = toks.slice(i, i + n).filter((x) => baseSet.has(x));
        if (!slotToks.length) continue;
        hit.forEach((ci) => {
          if (!matchedConcept.has(ci)) matchedConcept.set(ci, new Set());
          slotToks.forEach((x) => matchedConcept.get(ci).add(x));
        });
        for (let j = i; j < i + n; j++) used[j] = true;
      }
    }
    matchedConcept.forEach((slotSet, ci) => {
      const c = lex.concepts[ci];
      concepts.push(c.label);
      c.items.forEach((item) => {
        const itToks = tokenize(item, { keepStop: false });
        // multi-word items are for RECOGNISING a phrase typed by the user only; expanding their
        // individual (often generic) words — "way", "day", "one" — would add noise.
        if (itToks.length > 1) return;
        itToks.forEach((x) => {
          if (baseSet.has(x.t)) return;
          const cur = related.get(x.t) || { w: 0.45, concepts: new Set(), slots: new Set(), script: x.script, sample: x.raw };
          cur.concepts.add(c.label);
          slotSet.forEach((sl) => cur.slots.add(sl));
          related.set(x.t, cur);
        });
      });
    });
    return { base, related, concepts, namedVerse: matchNamedVerse(query) };
  }

  function matchNamedVerse(query) {
    const q = query.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
    for (const nv of NAMED_VERSES) {
      for (const name of nv.names) {
        const nn = name.toLowerCase();
        if (q === nn || q.includes(nn)) return nv;
      }
    }
    return null;
  }

  // "2:255", "2:255-257", "2.255", "2 : 255", "surah 2 ayah 255", "2/255"
  function parseReference(query) {
    const q = query.trim().replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
    let m = /^\s*(?:surah\s*)?(\d{1,3})\s*[:.\/]\s*(\d{1,3})(?:\s*[-–to]+\s*(\d{1,3}))?\s*$/i.exec(q);
    if (!m) m = /^\s*surah\s*(\d{1,3})\s*(?:ayah|verse|ayat)\s*(\d{1,3})(?:\s*[-–to]+\s*(\d{1,3}))?\s*$/i.exec(q);
    if (!m) return null;
    const s = +m[1], a = +m[2], b = m[3] ? +m[3] : a;
    if (s < 1 || s > 114 || a < 1) return null;
    return { surah: s, from: Math.min(a, b), to: Math.max(a, b) };
  }

  /* ------------------------------ highlighting ------------------------------ */
  const escapeHtml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  // matchSet: Map(token -> 'q' | 'r')   q = typed by user, r = related concept term
  function highlightHtml(text, matchSet) {
    const toks = tokenize(text);
    let out = '', last = 0;
    for (const tk of toks) {
      const kind = matchSet.get(tk.t);
      if (!kind) continue;
      out += escapeHtml(text.slice(last, tk.start));
      out += `<mark class="${kind === 'q' ? 'hit' : 'rel'}">${escapeHtml(text.slice(tk.start, tk.end))}</mark>`;
      last = tk.end;
    }
    out += escapeHtml(text.slice(last));
    return out;
  }

  // Pick the best ~maxLen-char window of `text` (densest in query hits), return highlighted HTML.
  function bestSnippet(text, matchSet, maxLen) {
    maxLen = maxLen || 260;
    const toks = tokenize(text);
    const hits = toks.filter((t) => matchSet.has(t.t));
    if (!hits.length) return { html: escapeHtml(text.slice(0, maxLen)) + (text.length > maxLen ? '…' : ''), hits: 0, distinct: 0 };
    let best = 0, bestScore = -1;
    for (let i = 0; i < hits.length; i++) {
      const winStart = hits[i].start;
      const winEnd = winStart + maxLen;
      const inWin = hits.filter((h) => h.start >= winStart && h.end <= winEnd);
      const score = new Set(inWin.map((h) => h.t)).size * 100 + inWin.length;
      if (score > bestScore) { bestScore = score; best = i; }
    }
    let start = Math.max(0, hits[best].start - Math.floor(maxLen * 0.3));
    // snap to a word/sentence boundary
    const sp = text.lastIndexOf(' ', start);
    if (start > 0 && sp >= 0 && start - sp < 30) start = sp + 1;
    let end = Math.min(text.length, start + maxLen);
    const ep = text.indexOf(' ', end);
    if (end < text.length && ep >= 0 && ep - end < 30) end = ep;
    const slice = text.slice(start, end);
    const inSlice = toks.filter((t) => t.start >= start && t.end <= end && matchSet.has(t.t));
    let html = '', last = 0;
    for (const tk of inSlice) {
      html += escapeHtml(slice.slice(last, tk.start - start));
      html += `<mark class="${matchSet.get(tk.t) === 'q' ? 'hit' : 'rel'}">${escapeHtml(slice.slice(tk.start - start, tk.end - start))}</mark>`;
      last = tk.end - start;
    }
    html += escapeHtml(slice.slice(last));
    return {
      html: (start > 0 ? '… ' : '') + html.trim() + (end < text.length ? ' …' : ''),
      hits: inSlice.length,
      distinct: new Set(inSlice.map((t) => t.t)).size,
    };
  }

  /* ------------------------------ edit-distance (typo tolerance) ------------------------------ */
  // Optimal-string-alignment distance (insert / delete / substitute / adjacent swap); returns max+1 if > max.
  function editDistance(a, b, max) {
    const la = a.length, lb = b.length;
    if (Math.abs(la - lb) > max) return max + 1;
    let prev2 = null, prev = Array.from({ length: lb + 1 }, (_, j) => j);
    for (let i = 1; i <= la; i++) {
      const cur = [i]; let rowMin = i;
      for (let j = 1; j <= lb; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, prev2[j - 2] + 1);
        cur[j] = v; if (v < rowMin) rowMin = v;
      }
      if (rowMin > max) return max + 1;
      prev2 = prev; prev = cur;
    }
    return prev[lb];
  }
  const withinEdit1 = (a, b) => editDistance(a, b, 1) <= 1;

  return {
    tokenize, tokenStrings, analyzeQuery, parseReference, matchNamedVerse,
    highlightHtml, bestSnippet, escapeHtml, withinEdit1, editDistance,
    stemEnglish, stemArabicScript, normArabicScript, isArabicScript,
    buildLexicon, NAMED_VERSES,
  };
});
