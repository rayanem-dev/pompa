import type { Dict } from './fr';

const ar: Dict = {
  common: {
    save: 'حفظ', add: 'إضافة', edit: 'تعديل', details: 'التفاصيل', note: 'ملاحظة', date: 'التاريخ', search: 'بحث…',
    saved: 'تم الحفظ ✓', confirmDelete: 'حذف هذا العنصر؟', active: 'نشط', inactive: 'غير نشط',
  },
  roles: { superadmin: 'المشرف العام', manager: 'المسير', attendant: 'عامل المضخة' },
  auth: {
    tagline: 'تسيير محطة الوقود', email: 'البريد الإلكتروني', password: 'كلمة المرور', login: 'دخول', logout: 'خروج',
    demoNote: 'وضع تجريبي محلي (لا يوجد خادم). اختر ملفًا لتجربة التطبيق.',
  },
  blocked: {
    suspended: 'الحساب موقوف', expired: 'انتهى الاشتراك',
    help: 'تواصل مع المزود لإعادة تفعيل الوصول. بياناتك محفوظة.',
  },
  sync: { demo: 'وضع تجريبي', offline: 'غير متصل', syncing: 'جارٍ المزامنة…', error: 'خطأ في المزامنة', ok: 'تمت المزامنة', pending: '{{n}} في الانتظار' },
  nav: { dashboard: 'الرئيسية', shifts: 'المناوبات', tanks: 'الخزانات', deliveries: 'التوريدات', stock: 'المخزون', reports: 'التقارير', team: 'الفريق', settings: 'الإعدادات', stations: 'المحطات' },
  dash: {
    today: 'نشاط اليوم', litres: 'اللترات المباعة', revenue: 'الإيرادات', gap: 'فارق الصندوق', openShifts: 'مناوبات مفتوحة',
    week: 'مبيعات آخر 7 أيام (لتر)', tanks: 'مستوى الخزانات', recent: 'آخر المناوبات المغلقة',
    lowTank: '{{name}} : المستوى منخفض، فكر في الطلب.', lowStock: '{{n}} منتج(ات) تحت حد المخزون.',
  },
  shifts: {
    sub: 'فتح المناوبة، قراءة العدادات والإغلاق مع مراقبة الصندوق', open: 'فتح مناوبة', close: 'إغلاق', none: 'لا توجد مناوبات حاليًا.',
    noNozzles: 'لا توجد مسدسات. على المسير أولًا إنشاء المضخات والمسدسات في الإعدادات.',
    myOpen: 'لديك مناوبة مفتوحة. أغلقها في نهاية الخدمة.', statusOpen: 'مفتوحة', statusClosed: 'مغلقة',
    balanced: 'الصندوق مطابق', gap: 'الفارق', expected: 'الإيراد المتوقع', received: 'الإيراد المسلَّم', cash: 'نقدًا', card: 'بطاقة', coupons: 'قسائم',
    attendant: 'العامل', startIndexes: 'عدادات البداية', endIndexes: 'عدادات النهاية', from: 'البداية',
    alreadyOpen: 'هذا العامل لديه مناوبة مفتوحة بالفعل.', opened: 'تم فتح المناوبة ✓', closed: 'تم إغلاق المناوبة ✓',
  },
  tanks: {
    sub: 'المخزون النظري والقياس الفعلي', none: 'لا توجد خزانات. أضفها من الإعدادات.', tank: 'الخزان', low: 'مستوى منخفض',
    theoretical: 'النظري', lastDip: 'آخر قياس', dip: 'إجراء قياس', history: 'سجل القياسات', measured: 'الحجم المقاس',
    overCapacity: 'الحجم يتجاوز سعة الخزان.',
  },
  deliv: {
    sub: 'الحجم المفوتر والحجم المستلم فعليًا', add: 'توريد جديد', none: 'لا توجد توريدات.', supplier: 'المورد',
    invoiced: 'المفوتر (لتر)', received: 'المستلم (لتر)', unitCost: 'سعر الشراء / لتر', gapWarn: 'فارق {{v}} بين المفوتر والمستلم.',
  },
  stock: {
    value: 'قيمة المخزون', add: 'منتج جديد', none: 'لا توجد منتجات.', all: 'كل الفئات', product: 'المنتج', category: 'الفئة', unit: 'الوحدة',
    qty: 'الكمية', minQty: 'الحد الأدنى', buyPrice: 'سعر الشراء', sellPrice: 'سعر البيع', low: 'إعادة التموين', move: 'حركة',
    in: 'دخول', sale: 'بيع', internal: 'خروج داخلي', insufficient: 'المخزون غير كافٍ.', current: 'المخزون الحالي',
    cat: { huile: 'الزيوت', filtre: 'المرشحات', consommable: 'مستهلكات', autre: 'أخرى' },
  },
  reports: {
    from: 'من', to: 'إلى', week: '7 أيام', month: '30 يومًا', byAttendant: 'حسب العامل', byFuel: 'حسب الوقود', counter: 'مبيعات المحل',
    attendant: 'العامل', shifts: 'المناوبات', fuel: 'الوقود', amount: 'المبلغ', delivered: 'الوقود المستلم', profit: 'الهامش',
  },
  team: { sub: 'حسابات العمال', add: 'عامل جديد', name: 'الاسم', role: 'الدور', status: 'الحالة', deactivate: 'تعطيل', activate: 'تفعيل' },
  settings: {
    logo: 'شعار التطبيق',
    general: 'عام', station: 'المحطة', currency: 'العملة', expires: 'الاشتراك حتى', language: 'اللغة', fuels: 'الوقود والأسعار',
    tanks: 'الخزانات', pumps: 'المضخات والمسدسات', addNozzle: 'إضافة مسدس', index: 'العداد', price: 'السعر / لتر', color: 'اللون',
    capacity: 'السعة', initial: 'الحجم الأولي', minLevel: 'الحد الأدنى',
    dlg: { fuel: 'وقود', tank: 'خزان', pump: 'مضخة', nozzle: 'مسدس' },
  },
  admin: {
    sub: 'تسيير المحطات الزبونة', add: 'محطة جديدة', total: 'المحطات', active: 'نشطة', blocked: 'محظورة', none: 'لا توجد محطات.',
    suspended: 'موقوفة', expired: 'منتهية', days: 'يوم', year: 'سنة', suspend: 'إيقاف', reactivate: 'إعادة التفعيل',
    confirmSuspend: 'إيقاف هذه المحطة؟ سيتم حظر مستخدميها.', city: 'المدينة', phone: 'الهاتف', owner: 'المالك', manager: 'حساب المسير',
  },
};
export default ar;
