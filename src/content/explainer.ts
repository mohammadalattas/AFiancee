export interface InstructionItem {
  number: string;
  title: string;
  body: string;
}

export interface StepItem {
  step: number;
  title: string;
  body: string;
}

export interface VerseEvidence {
  heading: string;
  verses: { text: string; reference: string }[];
  interpretation: string;
}

export const PLATFORM_INSTRUCTIONS = {
  en: [
    {
      number: '01',
      title: 'Registration & Permanent Identity Locks',
      body: 'Create your profile with accurate details. Every new member receives an atomic sequential Marital Status ID (AF-1001, AF-1002, ...). Once registered, Full Name, City, and Registered Email are permanently locked to preserve accountability and prevent impersonation.',
    },
    {
      number: '02',
      title: 'Intentions & Commitment Capacity Rules',
      body: 'Choose either Seeking Marriage or Seeking Right Owned to be Married. Men may maintain up to 4 active commitments and stay discoverable while under 4. Women may hold 1 active commitment and are automatically hidden from public search while committed.',
    },
    {
      number: '03',
      title: 'Private Proposals & Transactional Acceptance',
      body: 'Proposals are private between sender and recipient. When a recipient accepts a Pending proposal, a Commitment record is atomically created and partner capacities update in a single transaction. Duplicate active commitments between the same two members are prevented.',
    },
    {
      number: '04',
      title: 'Ending a Commitment Respectfully',
      body: 'Either partner may end an active commitment by marking it Not Committed Anymore. Both partners have their ended-commitment count updated and return to search visibility when below their maximum commitment capacity.',
    },
    {
      number: '05',
      title: 'Sponsored Cards ($20 / 1 Ad for 30 Days) & Community Reporting',
      body: 'Members may publish unlimited simultaneous 30-day sponsored cards using PayPal ($20 USD per ad) with optional photo, YouTube, YouTube Shorts, or direct video links. Expired cards are hidden automatically after 30 days. Any member may report an ad for nudity, sexual content, or profanity/bad language to remove it immediately.',
    },
    {
      number: '06',
      title: 'Account Recovery & Permanent Deletion',
      body: 'Set a personal security question and answer during registration to recover access if needed, and update your password once signed in. Deleting an account anonymizes personal profile fields, hides the profile, deactivates all ads, preserves historical commitment logs, and permanently blocks the registered email from future sign-ups.',
    },
  ] as InstructionItem[],
  ar: [
    {
      number: '01',
      title: 'التسجيل وقفل حقول الهوية الدائمة',
      body: 'أنشئ ملفك بمعلومات دقيقة. يحصل كل عضو جديد على رقم حالة تسلسلي فريد (AF-1001، AF-1002...). بعد التسجيل، يتم قفل الاسم الكامل والمدينة والبريد الإلكتروني المسجل نهائياً لضمان المصداقية ومنع انتحال الهوية.',
    },
    {
      number: '02',
      title: 'النية وضوابط سعة الارتباط',
      body: 'اختر نية البحث عن زواج أو ملك يمين يؤدي إلى الزواج. يُسمح للرجل بحد أقصى 4 ارتباطات نشطة ويبقى ظاهراً في البحث ما دام دون 4. وتُسمح للمرأة بارتباط نشط واحد وتختفي تلقائياً من البحث أثناء سريانه.',
    },
    {
      number: '03',
      title: 'الطلبات الخاصة والقبول المتزامن',
      body: 'تبقى الطلبات سرية ومحصورة بين المرسل والمستقبل فقط. عند قبول طلب معلق، يُنشأ سجل ارتباط رسمي وتُحدّث أعداد الارتباطات في معاملة واحدة محمية، مع منع تكرار الارتباط النشط بين نفس الشخصين.',
    },
    {
      number: '04',
      title: 'إنهاء الارتباط بالمعروف',
      body: 'يحق لأي من الطرفين إنهاء الارتباط النشط باختيار (لم يعد مرتبطاً). يزداد عداد الارتباطات المنتهية لدى الطرفين معاً ويعود الظهور في البحث تلقائياً متى كان العدد النشط أقل من الحد الأقصى.',
    },
    {
      number: '05',
      title: 'البطاقات الممولة ($20 / إعلان لمدة 30 يوماً) والرقابة المجتمعية',
      body: 'يمكن للأعضاء نشر بطاقات ممولة غير محدودة بالتزامن لمدة 30 يوماً عبر PayPal (20 دولاراً أمريكياً لكل إعلان) مع روابط صور أو فيديو أو YouTube أو Shorts. تختفي البطاقات المنتهية تلقائياً، كما يمكن لأي عضو الإبلاغ عن العري أو المحتوى الجنسي أو الألفاظ البذيئة لإزالة الإعلان فوراً.',
    },
    {
      number: '06',
      title: 'استعادة الحساب وسياسة الحذف الدائم',
      body: 'حدّد سؤالاً وجواباً أمنياً عند التسجيل لاستعادة الوصول عند الحاجة، وغيّر كلمة المرور بعد تسجيل الدخول. عند حذف الحساب، يتم إخفاء البيانات الشخصية وتعطيل الإعلانات وحفظ السجلات التاريخية وحظر البريد المسجل نهائياً من إعادة التسجيل.',
    },
  ] as InstructionItem[],
};

export const EXPLAINER_EN = {
  bismillah: 'In the Name of Allah, the Most Merciful, the Most Compassionate',
  title: 'Explanation of "What Your Rights Own" (Mā Malakat Aymānukum)',
  importantNoteTitle: 'Important Note',
  importantNoteBody:
    'This document presents the interpretation proposed by the author of the text. It explicitly distinguishes between:',
  importantNotePoints: [
    'The Qur’anic verses themselves.',
    'The author’s understanding and interpretation of those verses.',
  ],
  importantNoteFooter: 'The explanations below reflect the interpretation presented in the original text.',
  stepsTitle: 'Summary: How a "What Your Rights Own" Proposal Works',
  steps: [
    { step: 1, title: 'Intention', body: 'A man seeks a lawful relationship leading toward marriage and not fornication or a secret relationship.' },
    { step: 2, title: 'Family Permission', body: "He approaches the woman's family and requests their permission." },
    { step: 3, title: 'Consent', body: 'The woman willingly accepts, and the family grants permission.' },
    { step: 4, title: 'Agreement', body: 'The parties agree upon rights, responsibilities, expectations, and compensation.' },
    { step: 5, title: 'Lawful Public Relationship', body: 'The relationship is known and lawful, not hidden or secret.' },
    { step: 6, title: 'Chastity', body: 'The relationship remains based on chastity and mutual respect.' },
    { step: 7, title: 'Evaluation', body: 'The parties determine whether they find goodness and suitability in each other.' },
    { step: 8, title: 'Full Marriage', body: 'When capability becomes available and both parties agree, they proceed to complete marriage.' },
    { step: 9, title: 'Separation if Necessary', body: 'If either side concludes they are not suitable for marriage, they may part ways respectfully.' },
  ] as StepItem[],
  rejectsSlaveryTitle: 'Why the Author Rejects the Interpretation of Slavery',
  rejectsSlaveryIntro:
    'The author argues that some people interpret "What Your Rights Own" as enslaved women and considers this a serious mistake. The author cites the following verses:',
  evidences: [
    {
      heading: 'Evidence 1: Removal of Burdens and Chains',
      verses: [
        {
          text: '“Those who follow the Messenger, the unlettered Prophet, whom they find written in the Torah and the Gospel that is with them. He commands them to what is right and forbids them from what is wrong and makes lawful for them the good things and forbids for them the evil and removes from them their burden and the chains that were upon them...”',
          reference: 'Qur’an 7:157',
        },
      ],
      interpretation:
        'The author argues that “removes from them their burden and the chains that were upon them” means that people were freed from forms of bondage and oppression.',
    },
    {
      heading: 'Evidence 2: Justice and Human Ownership',
      verses: [
        {
          text: '“Allah presents an example of a slave who is owned and unable to do anything, and one whom We have provided from Us with good provision, so he spends from it secretly and publicly. Are they equal?”',
          reference: 'Qur’an 16:75',
        },
        {
          text: '“And Allah presents an example of two men, one of them mute and unable to do anything and a burden upon his master. Is he equal to one who commands justice and is upon a straight path?”',
          reference: 'Qur’an 16:76',
        },
      ],
      interpretation:
        'The author argues that these verses show that a condition of enslavement is not equivalent to commanding justice, while Allah commands justice.',
    },
    {
      heading: 'The Main Verse',
      verses: [
        {
          text: '“And if you fear that you will not deal justly with the orphans, then marry what pleases you of women, two, three, or four. But if you fear that you cannot be just, then one, or what your rights own. That is more suitable that you may not commit injustice.”',
          reference: 'Qur’an 4:3',
        },
      ],
      interpretation:
        'The author interprets “what your rights own” as a lawful promise, agreement, or commitment toward marriage for those who are not yet fully capable of bearing the financial responsibilities of marriage. The author maintains that this requires family permission and that complete marriage becomes necessary once capability exists.',
    },
  ] as VerseEvidence[],
  attributesTitle: 'What Is "What Your Rights Own"?',
  attributes: [
    {
      heading: '1. Protection of Chastity',
      verses: [
        {
          text: '“And those who guard their private parts except from their spouses or what their rights own, for indeed they are not blameworthy. But whoever seeks beyond that, then those are the transgressors.”',
          reference: 'Qur’an 23:5–7',
        },
      ],
      interpretation:
        'The author argues that intimacy is only permitted with spouses or what your rights own. Anything else is considered transgression.',
    },
    {
      heading: '2. Chastity Until Marriage',
      verses: [
        {
          text: '“Let those who cannot find marriage remain chaste until Allah enriches them from His bounty.”',
          reference: 'Qur’an 24:33',
        },
      ],
      interpretation:
        'The author understands marriage (nikāḥ) as encompassing both spouses and what your rights own.',
    },
    {
      heading: '3. Marriage of the Poor and Dependent',
      verses: [
        {
          text: '“Marry the unmarried among you and the righteous among your male servants and female servants. If they are poor, Allah will enrich them from His bounty.”',
          reference: 'Qur’an 24:32',
        },
      ],
      interpretation:
        'The author argues that dependency and servitude may result from poverty and that marriage can become a means of improving circumstances and removing such dependency.',
    },
    {
      heading: '4. Distinction from Full Marriage',
      verses: [
        {
          text: '“It is not lawful for you to exchange them for other wives even if their beauty pleases you, except what your right owns.”',
          reference: 'Qur’an 33:52',
        },
      ],
      interpretation:
        'The author argues that wives are protected through a full marriage contract, whereas what your rights own is a different form of relationship and therefore may be ended before full marriage.',
    },
    {
      heading: '5. Permission, Compensation, and Agreement',
      verses: [
        {
          text: '“And lawful to you are those beyond these provided that you seek them with your wealth, desiring chastity and not unlawful sexual relations. So whatever benefit you receive from them, give them their compensation as an obligation. And there is no blame upon you regarding what you mutually agree upon after the obligation.”',
          reference: 'Qur’an 4:24',
        },
        {
          text: '“Whoever among you cannot afford to marry believing women, then from what your rights own among your believing young women. Marry them with the permission of their families and give them their compensation in a fair manner.”',
          reference: 'Qur’an 4:25',
        },
      ],
      interpretation:
        'The author identifies five principles: family permission, compensation, chastity, mutual agreement, and no secret relationships. Those unable to undertake the full obligations of marriage may enter this arrangement until circumstances improve, and “for whoever fears hardship” refers to those who fear difficulties associated with their current circumstances and responsibilities.',
    },
    {
      heading: '6. The Written Contract',
      verses: [
        {
          text: '“And those who seek a contract from among what your rights own, then make a contract with them if you know good in them and give them from the wealth of Allah which He has given you.”',
          reference: 'Qur’an 24:33',
        },
      ],
      interpretation:
        'The author argues that this describes the transition from what your rights own to a complete written marriage contract with full responsibilities after determining that there is goodness and suitability between the parties.',
    },
  ] as VerseEvidence[],
  linguisticTitle: 'Linguistic Argument Presented',
  linguisticBody:
    'The author argues that “What your rights own” refers to a right, promise, agreement, or covenant, rather than ownership of the person themselves. If human ownership were intended, the Qur’an could have used terms such as “your slaves,” “your female servants,” or “your bondwomen.” Instead, “What your rights own” is understood by the author as ownership of a right or promise rather than ownership of a human being.',
  exampleProposalTitle: 'Example Proposal',
  exampleProposalText: `In the Name of Allah, the Most Merciful, the Most Compassionate

Peace, mercy, and blessings of Allah be upon you.

I respectfully request a lawful relationship with your daughter through mutual consent, the agreement of both parties, and family permission, according to my understanding of What Your Rights Own.

I understand it as a promise toward marriage and a lawful commitment for one who has not yet attained full financial capability for marriage and its responsibilities until Allah grants complete capability and the full marriage contract is completed.

I acknowledge that complete marriage is the original and required form once capability exists, and that this relationship is neither fornication nor a secret relationship, but rather an openly acknowledged commitment based upon chastity, preservation of rights, and mutual respect.

I commit to respecting your daughter, not wronging her, and fulfilling all lawful conditions agreed upon between us with her full consent and your permission.

If you see goodness in me and accept this request, I hope we may discuss an arrangement that preserves rights and serves the interests of both parties until Allah facilitates the completion of marriage.

Allah is Witness over what we say.
Peace, mercy, and blessings of Allah be upon you.`,
  conclusionTitle: 'Brief Conclusion (One-Sentence Summary)',
  conclusionBody:
    'What Your Rights Own is an agreed relationship between a man and a woman based on mutual consent, family permission, compensation, chastity, and the intention of marriage—leading to full marriage if both parties find goodness in one another, or respectful separation if they do not.',
};

export const EXPLAINER_AR = {
  bismillah: 'بسم الله الرحمن الرحيم',
  title: 'شرح ملك اليمين',
  importantNoteTitle: 'ملاحظة مهمة',
  importantNoteBody:
    'يعرض هذا المستند التفسير المطروح من قِبل صاحب النص، مع التمييز الواضح بين الآيات القرآنية الكريمة وبين فهم الكاتب وتفسيره لتلك الآيات.',
  stepsTitle: 'ملخص الفكرة وخطوات طلب ملك اليمين',
  steps: [
    { step: 1, title: 'الخطوة الأولى', body: 'أن يقصد الرجل ارتباطًا مشروعًا يؤدي إلى الزواج وليس سفاحًا أو علاقة سرية.' },
    { step: 2, title: 'الخطوة الثانية', body: 'أن يتقدم إلى أهل المرأة ويطلب الإذن بالارتباط.' },
    { step: 3, title: 'الخطوة الثالثة', body: 'أن توافق المرأة برضاها ويوافق أهلها.' },
    { step: 4, title: 'الخطوة الرابعة', body: 'أن يتم الاتفاق على الحقوق والمسؤوليات والشروط والأجر.' },
    { step: 5, title: 'الخطوة الخامسة', body: 'أن يكون الارتباط معلنًا ومشروعًا لا خفيًا.' },
    { step: 6, title: 'الخطوة السادسة', body: 'أن يقوم الارتباط على العفة وحفظ الحقوق.' },
    { step: 7, title: 'الخطوة السابعة', body: 'أن ينظر الطرفان هل يجدان الخير والتوافق في بعضهما.' },
    { step: 8, title: 'الخطوة الثامنة', body: 'إذا تحققت الاستطاعة وتم الاتفاق ينتقلان إلى الزواج الكامل.' },
    { step: 9, title: 'الخطوة التاسعة', body: 'إذا لم يجدا الخير فيجوز الانفصال بالمعروف.' },
  ] as StepItem[],
  rejectsSlaveryTitle: 'لماذا يرفض التفسير المطروح معنى الاستعباد؟',
  rejectsSlaveryIntro:
    'يقول أصحاب هذا التفسير إن بعض الناس يفسرون ملك اليمين على أنه استعباد للنساء، ويرون أن هذا الفهم خطأ.',
  evidences: [
    {
      heading: 'الدليل الأول',
      verses: [
        {
          text: '(الَّذِينَ يَتَّبِعُونَ الرَّسُولَ النَّبِيَّ الْأُمِّيَّ ... وَيَضَعُ عَنْهُمْ إِصْرَهُمْ وَالْأَغْلَالَ الَّتِي كَانَتْ عَلَيْهِمْ ...)',
          reference: 'الأعراف 157',
        },
      ],
      interpretation: 'يرى أصحاب هذا الرأي أن رفع الأغلال يتضمن إزالة صور الاستعباد والتسلط على البشر.',
    },
    {
      heading: 'الدليل الثاني',
      verses: [
        {
          text: '(ضَرَبَ اللَّهُ مَثَلًا عَبْدًا مَّمْلُوكًا لَا يَقْدِرُ عَلَىٰ شَيْءٍ...)',
          reference: 'النحل 75',
        },
        {
          text: '(هَلْ يَسْتَوِي هُوَ وَمَنْ يَأْمُرُ بِالْعَدْلِ وَهُوَ عَلَىٰ صِرَاطٍ مُسْتَقِيمٍ)',
          reference: 'النحل 76',
        },
      ],
      interpretation: 'يرى أصحاب هذا الرأي أن الآية تربط العدل بحالة مغايرة للاستعباد، وأن الله يأمر بالعدل.',
    },
    {
      heading: 'الآية الرئيسية',
      verses: [
        {
          text: '(فَإِنْ خِفْتُمْ أَلَّا تَعْدِلُوا فَوَاحِدَةً أَوْ مَا مَلَكَتْ أَيْمَانُكُمْ)',
          reference: 'النساء 3',
        },
      ],
      interpretation:
        'يرى أصحاب هذا التفسير أن ملك اليمين هو وعد أو عهد أو اتفاق مشروع إلى حين القدرة على الزواج الكامل مع موافقة الأهل، ويرون أن الزواج الكامل يصبح الأصل الواجب عند تحقق الاستطاعة.',
    },
  ] as VerseEvidence[],
  attributesTitle: 'صفات ملك اليمين وفق التفسير المطروح',
  attributes: [
    {
      heading: '1- حفظ الفرج',
      verses: [{ text: '(إِلَّا عَلَىٰ أَزْوَاجِهِمْ أَوْ مَا مَلَكَتْ أَيْمَانُهُمْ)', reference: 'المؤمنون 6' }],
      interpretation: 'لا يكون الجماع إلا مع الأزواج أو ملك اليمين.',
    },
    {
      heading: '2- الاستعفاف',
      verses: [{ text: '(وَلْيَسْتَعْفِفِ الَّذِينَ لَا يَجِدُونَ نِكَاحًا)', reference: 'النور 33' }],
      interpretation: 'النكاح يشمل الأزواج وملك اليمين.',
    },
    {
      heading: '3- الزواج من الفقراء',
      verses: [{ text: '(وَأَنْكِحُوا الْأَيَامَىٰ مِنْكُمْ...)', reference: 'النور 32' }],
      interpretation: 'الزواج وسيلة للخروج من الفقر والتبعية.',
    },
    {
      heading: '4- التمييز عن الزواج الكامل',
      verses: [
        { text: '(وَلَا أَنْ تَبَدَّلَ بِهِنَّ مِنْ أَزْوَاجٍ ... إِلَّا مَا مَلَكَتْ يَمِينُكَ)', reference: 'الأحزاب 52' },
      ],
      interpretation: 'يرى أصحاب هذا الرأي أن الفرق بين الأزواج وملك اليمين يدل على اختلاف طبيعة العلاقة.',
    },
    {
      heading: '5- إذن الأهل والأجر',
      verses: [
        {
          text: '(فَانْكِحُوهُنَّ بِإِذْنِ أَهْلِهِنَّ وَآتُوهُنَّ أُجُورَهُنَّ بِالْمَعْرُوفِ)',
          reference: 'النساء 25',
        },
      ],
      interpretation: 'إذن الأهل والأجر والتراضي من أركان العلاقة.',
    },
    {
      heading: '6- المكاتبة',
      verses: [
        {
          text: '(وَالَّذِينَ يَبْتَغُونَ الْكِتَابَ مِمَّا مَلَكَتْ أَيْمَانُكُمْ فَكَاتِبُوهُمْ)',
          reference: 'النور 33',
        },
      ],
      interpretation: 'انتقال إلى عقد مكتوب كامل إذا وجد الخير والتراضي.',
    },
  ] as VerseEvidence[],
  conclusionTitle: 'التعريف المختصر',
  conclusionBody:
    'ملك اليمين هو اتفاق ووعد مشروع بين رجل وامرأة يتم بالتراضي، وإذن الأهل، والأجر المتفق عليه، إلى أن يتم الزواج الكامل إذا وجد الطرفان الخير في بعضهما، أو يفترقا إن لم يجدا ذلك. والله أعلم.',
};
