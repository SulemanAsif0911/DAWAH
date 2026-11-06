#!/usr/bin/env python3
"""Builds data/hisn.json, data/nawawi.json, data/names99.json (offline content for Sakeenah).
Sources: github.com/rn0x/Adhkar-json (Hisn al-Muslim, Arabic), github.com/A7med3bdulBaset/hadith-json (Nawawi 40, Arabic+English).
99 Names + English chapter titles are authored in this file."""
import json, re, sys, os
SRC = sys.argv[1] if len(sys.argv)>1 else '/home/claude/data_src'
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data')
os.makedirs(OUT, exist_ok=True)

HISN_EN = """Morning & evening remembrances|Before sleeping|Upon waking up|Entering the restroom|Leaving the restroom|Before wudu (ablution)|After wudu|Leaving the home|Entering the home|Going to the mosque|Entering the mosque|Leaving the mosque|Remembrances of the adhan|Wearing clothes|Wearing new clothes|For one wearing new clothes|Taking off clothes|Opening supplication of prayer|In ruku (bowing)|Rising from ruku|In sujood (prostration)|Between the two prostrations|Prostration of recitation|Tashahhud|Salawat on the Prophet after tashahhud|Before the salam, after the final tashahhud|Remembrances after the salam of prayer|Istikhara prayer|When turning over at night|Fear in sleep or feeling lonely|After seeing a dream|Qunut of Witr|After the salam of Witr|Anxiety and sorrow|Distress|Meeting an enemy or ruler|Fearing a ruler's oppression|Against an enemy|Fearing a people|Doubts about faith (waswas)|Repaying a debt|Waswas in prayer and recitation|When a matter becomes difficult|After committing a sin|Repelling the devil and his whispers|When something displeasing happens|Congratulating on a newborn & the reply|Seeking refuge for children|Visiting the sick|Virtue of visiting the sick|For the sick who despairs of life|Prompting the dying (talqin)|When struck by a calamity|Closing the eyes of the deceased|For the deceased in the funeral prayer|For a deceased child in the funeral prayer|Condolence|Placing the deceased in the grave|After burying the deceased|Visiting graves|Wind|Thunder|Praying for rain|When it rains|After rainfall|Praying for clear skies|Sighting the new moon|When breaking the fast|Before eating|After eating|Guest's supplication for the host|Hinting a request for food or drink|Breaking fast at someone's home|Fasting person when food is served|Fasting person when insulted|Seeing the first fruits|Sneezing|When a non-Muslim sneezes and praises Allah|For the newly married|For the married & when buying an animal|Before intimacy with spouse|Anger|Seeing someone afflicted|In a gathering|Expiation of a gathering|Reply to "May Allah forgive you"|Reply to someone who did you a favour|What protects from the Dajjal|Reply to "I love you for Allah's sake"|Reply to one who offers you his wealth|For one who lent you, at repayment|Fear of shirk|Reply to "May Allah bless you"|Dislike of bad omens|Riding (vehicle or mount)|Travel supplication|Entering a town or village|Entering the market|When the mount stumbles|Traveller for the resident|Resident for the traveller|Takbir and tasbih on journeys|Traveller at dawn|Stopping at a place on a journey|Returning from travel|Pleasing or displeasing news|Virtue of salawat on the Prophet ﷺ|Spreading the salam|Replying to a non-Muslim's greeting|Hearing a rooster's crow or a donkey's bray|Dogs barking at night|For someone you insulted|When praising a Muslim|When praised|Talbiyah in Hajj and Umrah|Takbir at the Black Stone|Between the Yemeni Corner and the Black Stone|Standing on Safa and Marwa|Day of Arafah|At al-Mash'ar al-Haram|Takbir when stoning the Jamarat|Amazement and pleasing matters|When something pleasing happens|Feeling pain in the body|Fearing the evil eye|When afraid|When slaughtering a sacrifice|Repelling the schemes of rebellious devils|Seeking forgiveness and repentance|Virtue of tasbih, tahmid, tahlil and takbir|How the Prophet ﷺ glorified Allah|Comprehensive good and manners""".split('|')
raw = json.load(open(f'{SRC}/rn0x_Adhkar-json/Adhkar-json-main/adhkar.json', encoding='utf-8'))
assert len(raw)==132 and len(HISN_EN)==132, (len(raw), len(HISN_EN))
norm = lambda s: re.sub(r'\s+',' ', s.replace('\u200f','').replace('ﺗﻬ','تهـ')).strip()
hisn = [{'id':c['id'], 'ar':norm(c['category']), 'en':HISN_EN[i], 'items':[{'ar':norm(it['text']), 'n':it.get('count',1)} for it in c['array']]} for i,c in enumerate(raw)]
json.dump(hisn, open(f'{OUT}/hisn.json','w',encoding='utf-8'), ensure_ascii=False, separators=(',',':'))

n = json.load(open(f'{SRC}/A7med3bdulBaset_hadith-json/hadith-json-main/db/by_book/forties/nawawi40.json', encoding='utf-8'))
nw = []
for h in n['hadiths']:
    en = h.get('english') or {}
    nw.append({'n':h['idInBook'], 'ar':norm(h['arabic']), 'narr':norm(en.get('narrator','')), 'en':en.get('text','').strip()})
json.dump(nw, open(f'{OUT}/nawawi.json','w',encoding='utf-8'), ensure_ascii=False, separators=(',',':'))

NAMES = """الرَّحْمَنُ|Ar-Rahman|The Most Gracious|نہایت مہربان
الرَّحِيمُ|Ar-Raheem|The Most Merciful|بہت رحم کرنے والا
الْمَلِكُ|Al-Malik|The King|بادشاہ
الْقُدُّوسُ|Al-Quddus|The Most Holy|نہایت پاک
السَّلاَمُ|As-Salam|The Source of Peace|سلامتی دینے والا
الْمُؤْمِنُ|Al-Mu'min|The Granter of Security|امن دینے والا
الْمُهَيْمِنُ|Al-Muhaymin|The Guardian|نگہبان
الْعَزِيزُ|Al-Aziz|The Almighty|زبردست
الْجَبَّارُ|Al-Jabbar|The Compeller|سب پر غالب
الْمُتَكَبِّرُ|Al-Mutakabbir|The Supreme|بڑائی والا
الْخَالِقُ|Al-Khaliq|The Creator|پیدا کرنے والا
الْبَارِئُ|Al-Bari'|The Originator|وجود بخشنے والا
الْمُصَوِّرُ|Al-Musawwir|The Fashioner|صورت بنانے والا
الْغَفَّارُ|Al-Ghaffar|The Ever-Forgiving|بہت بخشنے والا
الْقَهَّارُ|Al-Qahhar|The Subduer|سب کو دبا لینے والا
الْوَهَّابُ|Al-Wahhab|The Bestower|بہت عطا کرنے والا
الرَّزَّاقُ|Ar-Razzaq|The Provider|رزق دینے والا
الْفَتَّاحُ|Al-Fattah|The Opener|کھولنے اور فیصلہ کرنے والا
الْعَلِيمُ|Al-Alim|The All-Knowing|سب کچھ جاننے والا
الْقَابِضُ|Al-Qabid|The Withholder|تنگی دینے والا
الْبَاسِطُ|Al-Basit|The Expander|کشادگی دینے والا
الْخَافِضُ|Al-Khafid|The Abaser|پست کرنے والا
الرَّافِعُ|Ar-Rafi'|The Exalter|بلند کرنے والا
الْمُعِزُّ|Al-Mu'izz|The Giver of Honor|عزت دینے والا
الْمُذِلُّ|Al-Mudhill|The Giver of Dishonor|ذلت دینے والا
السَّمِيعُ|As-Sami'|The All-Hearing|سب کچھ سننے والا
الْبَصِيرُ|Al-Basir|The All-Seeing|سب کچھ دیکھنے والا
الْحَكَمُ|Al-Hakam|The Judge|فیصلہ کرنے والا
الْعَدْلُ|Al-Adl|The Utterly Just|سراپا عدل
اللَّطِيفُ|Al-Latif|The Subtle, Most Gentle|نہایت باریک بین، مہربان
الْخَبِيرُ|Al-Khabir|The All-Aware|پوری خبر رکھنے والا
الْحَلِيمُ|Al-Halim|The Forbearing|بردبار
الْعَظِيمُ|Al-Azim|The Magnificent|بہت عظمت والا
الْغَفُورُ|Al-Ghafur|The Forgiving|بخشنے والا
الشَّكُورُ|Ash-Shakur|The Appreciative|قدر دان
الْعَلِيُّ|Al-Ali|The Most High|بہت بلند
الْكَبِيرُ|Al-Kabir|The Most Great|سب سے بڑا
الْحَفِيظُ|Al-Hafiz|The Preserver|حفاظت کرنے والا
الْمُقِيتُ|Al-Muqit|The Sustainer|روزی پہنچانے والا
الْحَسِيبُ|Al-Hasib|The Reckoner|حساب لینے والا
الْجَلِيلُ|Al-Jalil|The Majestic|بزرگی والا
الْكَرِيمُ|Al-Karim|The Most Generous|کرم کرنے والا
الرَّقِيبُ|Ar-Raqib|The Watchful|نگران
الْمُجِيبُ|Al-Mujib|The Responsive|دعا قبول کرنے والا
الْوَاسِعُ|Al-Wasi'|The All-Encompassing|وسعت والا
الْحَكِيمُ|Al-Hakim|The All-Wise|حکمت والا
الْوَدُودُ|Al-Wadud|The Loving|محبت کرنے والا
الْمَجِيدُ|Al-Majid|The Glorious|بزرگی و شان والا
الْبَاعِثُ|Al-Ba'ith|The Resurrector|دوبارہ زندہ کرنے والا
الشَّهِيدُ|Ash-Shahid|The Witness|ہر چیز کا گواہ
الْحَقُّ|Al-Haqq|The Absolute Truth|سچا اور برحق
الْوَكِيلُ|Al-Wakil|The Trustee|کارساز
الْقَوِيُّ|Al-Qawi|The All-Strong|بہت طاقتور
الْمَتِينُ|Al-Matin|The Firm|مضبوط
الْوَلِيُّ|Al-Wali|The Protecting Friend|دوست اور مددگار
الْحَمِيدُ|Al-Hamid|The Praiseworthy|قابلِ تعریف
الْمُحْصِي|Al-Muhsi|The Accounter|ہر چیز کا شمار رکھنے والا
الْمُبْدِئُ|Al-Mubdi'|The Originator|پہلی بار پیدا کرنے والا
الْمُعِيدُ|Al-Mu'id|The Restorer|دوبارہ لوٹانے والا
الْمُحْيِي|Al-Muhyi|The Giver of Life|زندگی دینے والا
الْمُمِيتُ|Al-Mumit|The Bringer of Death|موت دینے والا
الْحَيُّ|Al-Hayy|The Ever-Living|ہمیشہ زندہ
الْقَيُّومُ|Al-Qayyum|The Self-Subsisting|سب کو قائم رکھنے والا
الْوَاجِدُ|Al-Wajid|The Finder|سب کچھ پانے والا
الْمَاجِدُ|Al-Majid|The Noble|بزرگ
الْوَاحِدُ|Al-Wahid|The One|ایک
الأَحَدُ|Al-Ahad|The Unique|یکتا
الصَّمَدُ|As-Samad|The Eternal Refuge|بے نیاز
الْقَادِرُ|Al-Qadir|The All-Capable|قدرت والا
الْمُقْتَدِرُ|Al-Muqtadir|The All-Powerful|پوری قدرت رکھنے والا
الْمُقَدِّمُ|Al-Muqaddim|The Expediter|آگے کرنے والا
الْمُؤَخِّرُ|Al-Mu'akhkhir|The Delayer|پیچھے کرنے والا
الأَوَّلُ|Al-Awwal|The First|سب سے پہلے
الآخِرُ|Al-Akhir|The Last|سب کے بعد
الظَّاهِرُ|Az-Zahir|The Manifest|ظاہر
الْبَاطِنُ|Al-Batin|The Hidden|پوشیدہ
الْوَالِي|Al-Wali|The Governor|مالک و کارساز
الْمُتَعَالِي|Al-Muta'ali|The Self-Exalted|بہت بلند و برتر
الْبَرُّ|Al-Barr|The Source of Goodness|احسان کرنے والا
التَّوَّابُ|At-Tawwab|The Acceptor of Repentance|توبہ قبول کرنے والا
الْمُنْتَقِمُ|Al-Muntaqim|The Avenger|انتقام لینے والا
الْعَفُوُّ|Al-Afuww|The Pardoner|معاف کرنے والا
الرَّؤُوفُ|Ar-Ra'uf|The Compassionate|نہایت شفیق
مَالِكُ الْمُلْكِ|Malik-ul-Mulk|Owner of All Sovereignty|بادشاہی کا مالک
ذُو الْجَلاَلِ وَالإِكْرَامِ|Dhul-Jalali wal-Ikram|Lord of Majesty and Generosity|جلال اور اکرام والا
الْمُقْسِطُ|Al-Muqsit|The Equitable|انصاف کرنے والا
الْجَامِعُ|Al-Jami'|The Gatherer|سب کو جمع کرنے والا
الْغَنِيُّ|Al-Ghani|The Self-Sufficient|بے نیاز
الْمُغْنِي|Al-Mughni|The Enricher|غنی کرنے والا
الْمَانِعُ|Al-Mani'|The Preventer|روکنے والا
الضَّارُّ|Ad-Darr|The Distresser|نقصان پہنچانے پر قادر
النَّافِعُ|An-Nafi'|The Benefactor|نفع پہنچانے والا
النُّورُ|An-Nur|The Light|نور
الْهَادِي|Al-Hadi|The Guide|ہدایت دینے والا
الْبَدِيعُ|Al-Badi'|The Incomparable Originator|بے مثال پیدا کرنے والا
الْبَاقِي|Al-Baqi|The Ever-Enduring|ہمیشہ باقی رہنے والا
الْوَارِثُ|Al-Warith|The Inheritor|سب کا وارث
الرَّشِيدُ|Ar-Rashid|The Guide to the Right Path|راہ دکھانے والا
الصَّبُورُ|As-Sabur|The Patient|نہایت صبر کرنے والا"""
names = [dict(zip(['ar','tr','en','ur'], l.split('|'))) for l in NAMES.strip().split('\n')]
assert len(names)==99, len(names)
for i,n_ in enumerate(names): n_['n']=i+1
json.dump(names, open(f'{OUT}/names99.json','w',encoding='utf-8'), ensure_ascii=False, separators=(',',':'))
print('hisn', len(hisn), 'chapters,', sum(len(c['items']) for c in hisn), 'items | nawawi', len(nw), '| names', len(names))
