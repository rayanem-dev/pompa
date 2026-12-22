// Textes commerciaux de Pompa en français, anglais et arabe : source unique du manuel, de la présentation, des e-mails et des flyers (kit/2 à 5).
'use strict';
// Contact : jamais de téléphone ni d'adresse personnelle ; la signature est « JawlaDev ».
const SIGNATURE = { nom: 'JawlaDev', court: 'JawlaDev', email: 'pompa@jawladev.com', site: 'https://jawladev.com/', formulaire: 'https://jawladev.com/#contact/pompa' };
const URL = process.env.POMPA_URL || 'https://jawladev.com/#pompa';
const T = {
  fr: {
    dir: 'ltr', nom: 'Pompa', langue: 'Français',
    slogan: 'Chaque litre compté. Chaque dinar retrouvé.', sous: 'La gestion de votre station-service, simple, belle et dans votre poche.',
    cta: 'Essai gratuit : nous préparons votre station en 24 h', essai: 'Demandez votre essai gratuit',
    problemes: ['Des écarts de caisse que personne n’explique', 'Du carburant qui disparaît entre la livraison et la pompe', 'Des livraisons jamais vérifiées : facturé ou vraiment reçu ?', 'Un stock d’huiles et de filtres compté « à l’œil »', 'Aucune visibilité quand le gérant n’est pas là'],
    points: [['⏱️', 'Postes des pompistes', 'Index de départ et de fin de chaque pistolet, argent remis (espèces, carte, bons) : l’écart de caisse se calcule tout seul.'], ['🛢️', 'Cuves sous contrôle', 'Stock théorique, jaugeage réel, alerte dès qu’un écart ou un niveau bas apparaît.'], ['🚚', 'Livraisons vérifiées', 'Bon de livraison, volume facturé comparé au volume reçu, dettes fournisseurs.'],
      ['📦', 'Petit stock', 'Huiles, filtres, consommables : ventes au comptoir rattachées au poste, alertes de stock bas.'], ['📈', 'Chiffres clairs', 'Litres, recettes, pertes, marge estimée, par pompiste et par carburant ; export Excel.'], ['📱', 'Sur téléphone', 'Installable comme une application, en français, en arabe et en anglais.']],
    roles: [['Le pompiste', 'Ouvre son poste, relève les index, vend au comptoir, clôture : tout est guidé, en 2 minutes.'], ['Le responsable', 'Suit les postes, fait les jaugeages, enregistre les livraisons, gère le stock.'], ['Le gérant', 'Voit tout, règle les prix, crée l’équipe, lit les rapports, où qu’il soit.']],
    versions: [['Dans le navigateur', 'Rien à installer : ouvrez pompa.jawladev.com depuis un ordinateur, une tablette ou un téléphone.'], ['Comme une application', 'Ajoutez Pompa à l’écran d’accueil du téléphone : elle s’utilise comme une application.']],
    demoTxt: 'Essayez gratuitement : inscrivez-vous sur jawladev.com et recevez votre accès d’essai.',
    pourquoi: ['Pensé avec des gérants de stations', 'Aucune formation longue : l’aide est dans l’application', 'Vos données restent à vous', 'Mises à jour automatiques'],
    contact: 'Contact', manuel: 'Manuel d’utilisation', sommaire: 'Sommaire', version: 'Version', intro: 'Qu’est-ce que Pompa ?', pourPompiste: 'Pour le pompiste', pourStaff: 'Pour le responsable et le gérant', pourGerant: 'Pour le gérant', faq: 'Questions fréquentes',
    introTexte: 'Pompa est une application de gestion pour stations-service. Elle fonctionne dans le navigateur et s’installe sur le téléphone comme une application. Chaque personne a son compte : le pompiste voit son poste, le responsable suit l’activité, le gérant voit tout.',
    capLegende: 'Capture d’écran', page: 'Page',
    email: { objet1: 'Votre station-service : chaque litre compté, chaque dinar retrouvé', objet2: 'Pompa pour la direction : maîtriser pertes, écarts et livraisons', objet3: 'Je reviens vers vous : un essai gratuit de Pompa ?', salut: 'Bonjour', cordialement: 'Cordialement', ps: 'P.-S.',
      court: 'Bonjour, ici JawlaDev. Pompa aide les gérants de stations à contrôler les écarts de caisse, les cuves et les livraisons, depuis le téléphone. Essai gratuit, on prépare votre station en 24 h. Intéressé(e) ? ' },
  },
  en: {
    dir: 'ltr', nom: 'Pompa', langue: 'English',
    slogan: 'Every litre counted. Every dinar accounted for.', sous: 'Managing your service station — simple, beautiful and in your pocket.',
    cta: 'Free trial: we set up your station within 24 h', essai: 'Ask for your free trial',
    problemes: ['Cash gaps that nobody can explain', 'Fuel that vanishes between the delivery and the pump', 'Deliveries never checked: invoiced or really received?', 'Oil and filter stock counted “by eye”', 'No visibility when the manager is away'],
    points: [['⏱️', 'Attendant shifts', 'Start and end index of every nozzle, money handed in (cash, card, coupons): the cash gap is calculated automatically.'], ['🛢️', 'Tanks under control', 'Theoretical stock, real gauging, an alert as soon as a gap or a low level appears.'], ['🚚', 'Checked deliveries', 'Delivery note, invoiced volume compared with received volume, supplier debts.'],
      ['📦', 'Small stock', 'Oils, filters, consumables: counter sales tied to the shift, low stock alerts.'], ['📈', 'Clear figures', 'Litres, takings, losses, estimated margin, by attendant and by fuel; Excel export.'], ['📱', 'On your phone', 'Installable like an app, in French, Arabic and English.']],
    roles: [['The attendant', 'Opens the shift, reads the indexes, sells at the counter, closes: everything is guided, in 2 minutes.'], ['The supervisor', 'Follows the shifts, takes the gaugings, records the deliveries, manages the stock.'], ['The manager', 'Sees everything, sets the prices, creates the team, reads the reports, wherever they are.']],
    versions: [['In the browser', 'Nothing to install: open pompa.jawladev.com from a computer, a tablet or a phone.'], ['Like an app', 'Add Pompa to the phone’s home screen: it works like an app.']],
    demoTxt: 'Try it free: sign up on jawladev.com and receive your trial access.',
    pourquoi: ['Designed with station managers', 'No long training: the help is inside the app', 'Your data stays yours', 'Automatic updates'],
    contact: 'Contact', manuel: 'User manual', sommaire: 'Contents', version: 'Version', intro: 'What is Pompa?', pourPompiste: 'For the attendant', pourStaff: 'For the supervisor and the manager', pourGerant: 'For the manager', faq: 'Frequently asked questions',
    introTexte: 'Pompa is a management application for service stations. It runs in the browser and installs on the phone like an app. Everyone has their own account: the attendant sees their shift, the supervisor follows the activity, the manager sees everything.',
    capLegende: 'Screenshot', page: 'Page',
    email: { objet1: 'Your service station: every litre counted, every dinar accounted for', objet2: 'Pompa for management: control losses, gaps and deliveries', objet3: 'Following up: a free Pompa trial?', salut: 'Hello', cordialement: 'Kind regards', ps: 'P.S.',
      court: 'Hello, this is JawlaDev. Pompa helps station managers control cash gaps, tanks and deliveries from their phone. Free trial, we set up your station within 24 h. Interested? ' },
  },
  ar: {
    dir: 'rtl', nom: 'بومبا', langue: 'العربية',
    slogan: 'كل لتر محسوب، وكل دينار معلوم.', sous: 'تسيير محطة الوقود الخاصة بك، ببساطة وجمال وفي جيبك.',
    cta: 'تجربة مجانية : نجهّز محطتك في 24 ساعة', essai: 'اطلب تجربتك المجانية',
    problemes: ['فوارق في الصندوق لا يفسّرها أحد', 'وقود يختفي بين التوريد والمضخة', 'توريدات لا يُتحقق منها أبدًا : مفوتر أم مستلم فعلًا ؟', 'مخزون الزيوت والمرشحات يُعدّ « بالعين »', 'لا رؤية واضحة حين يغيب المسيّر'],
    points: [['⏱️', 'مناوبات عمال المضخات', 'قراءة بداية ونهاية كل مسدس، والمبلغ المسلَّم (نقدًا، بطاقة، قسائم) : فارق الصندوق يُحسب تلقائيًا.'], ['🛢️', 'خزانات تحت المراقبة', 'المخزون النظري والقياس الفعلي وتنبيه فور ظهور فارق أو مستوى منخفض.'], ['🚚', 'توريدات موثّقة', 'وصل التسليم ومقارنة الحجم المفوتر بالحجم المستلم وديون الموردين.'],
      ['📦', 'مخزون صغير', 'زيوت ومرشحات ومستهلكات : مبيعات المحل مرتبطة بالمناوبة وتنبيهات المخزون المنخفض.'], ['📈', 'أرقام واضحة', 'اللترات والإيرادات والخسائر والهامش المقدّر، حسب عامل المضخة وحسب الوقود ؛ تصدير إلى Excel.'], ['📱', 'على هاتفك', 'قابل للتثبيت كتطبيق، بالفرنسية والعربية والإنجليزية.']],
    roles: [['عامل المضخة', 'يفتح مناوبته ويقرأ العدّادات ويبيع في المحل ويغلق : كل شيء موجَّه، في دقيقتين.'], ['المسؤول', 'يتابع المناوبات ويجري القياسات ويسجّل التوريدات ويسيّر المخزون.'], ['المسيّر', 'يرى كل شيء ويحدّد الأسعار وينشئ الفريق ويقرأ التقارير، أينما كان.']],
    versions: [['داخل المتصفح', 'لا شيء يُثبَّت : افتح pompa.jawladev.com من حاسوب أو لوحة أو هاتف.'], ['مثل تطبيق', 'أضف بومبا إلى الشاشة الرئيسية للهاتف : يعمل مثل تطبيق.']],
    demoTxt: 'جرّبه مجانًا : سجّل في jawladev.com وستصلك بيانات الدخول التجريبية.',
    pourquoi: ['صُمّم بمشاركة مسيّري المحطات', 'لا حاجة إلى تكوين طويل : المساعدة داخل التطبيق', 'بياناتك ملك لك', 'تحديثات تلقائية'],
    contact: 'للتواصل', manuel: 'دليل الاستعمال', sommaire: 'الفهرس', version: 'الإصدار', intro: 'ما هو بومبا ؟', pourPompiste: 'لعامل المضخة', pourStaff: 'للمسؤول والمسيّر', pourGerant: 'للمسيّر', faq: 'الأسئلة الشائعة',
    introTexte: 'بومبا تطبيق لتسيير محطات الوقود. يعمل في المتصفح ويُثبَّت على الهاتف كتطبيق. لكل شخص حسابه : عامل المضخة يرى مناوبته، والمسؤول يتابع النشاط، والمسيّر يرى كل شيء.',
    capLegende: 'لقطة شاشة', page: 'صفحة',
    email: { objet1: 'محطتكم للوقود : كل لتر محسوب، وكل دينار معلوم', objet2: 'بومبا للإدارة : السيطرة على الخسائر والفوارق والتوريدات', objet3: 'متابعة : تجربة مجانية لبومبا ؟', salut: 'السلام عليكم', cordialement: 'مع أطيب التحيات', ps: 'ملاحظة :',
      court: 'السلام عليكم، معكم JawlaDev. بومبا يساعد مسيّري المحطات على مراقبة فوارق الصندوق والخزانات والتوريدات من الهاتف. تجربة مجانية ونجهّز محطتكم في 24 ساعة. هل يهمكم الأمر ؟ ' },
  },
};
module.exports = { T, SIGNATURE, URL };
