import { createContext, useContext, useEffect, useState } from 'react';

const STRINGS = {
  en: {
    'nav.home': 'Home',
    'nav.doctors': 'Our doctors',
    'nav.signIn': 'Sign in',
    'nav.toggle': 'Toggle navigation',
    'lang.switch': 'العربية',
    'lang.switchTitle': 'Switch to Arabic',
    'home.eyebrow': 'Private clinic · Doctor appointments',
    'home.title': 'Care that feels personal, booked in a few taps',
    'home.lead': 'Meet our specialists, choose a time that suits you, and manage every visit from your phone.',
    'home.viewDoctors': 'Meet our doctors',
    'home.patientSignIn': 'Patient sign in',
    'home.specialties': 'Specialties',
    'home.specialtiesEmpty': 'Specialties will appear here soon.',
    'doctors.title': 'Our doctors',
    'doctors.lead': 'Choose a specialist to book a visit.',
    'doctors.loading': 'Loading doctors…',
    'doctors.empty': 'No doctors are listed yet.',
    'doctors.error': 'We could not load the doctors right now. Please try again shortly.',
    'doctors.book': 'Book a visit',
    'footer.clinic': 'MedSync Clinic',
    'footer.rights': 'All rights reserved.',
    'booking.title': 'Book a visit',
    'booking.lead': 'Share a few details and choose a time. The clinic will confirm your visit.',
    'booking.loading': 'Loading…',
    'booking.notFound': 'This booking page does not exist.',
    'booking.firstName': 'First name',
    'booking.lastName': 'Last name',
    'booking.email': 'Email',
    'booking.phone': 'Phone number',
    'booking.dob': 'Date of birth',
    'booking.when': 'Preferred date and time',
    'booking.reason': 'Reason for visit (optional)',
    'booking.submit': 'Request appointment',
    'booking.submitting': 'Sending…',
    'booking.error': 'We could not send your request. Please check the form and try again.',
    'booking.thanks': 'Your request was received',
    'booking.received': 'Your request for',
    'booking.at': 'at',
    'booking.status': 'Status',
    'booking.reference': 'Reference',
    'booking.another': 'Book another visit',
    'login.title': 'Sign in',
    'login.lead': 'Patients and doctors sign in here to manage their appointments.',
    'login.patient': 'Patient',
    'login.doctor': 'Doctor',
    'login.email': 'Email',
    'login.password': 'Password',
    'login.submit': 'Sign in',
    'login.submitting': 'Signing in…',
    'login.error': 'Incorrect email or password.',
  },
  ar: {
    'nav.home': 'الرئيسية',
    'nav.doctors': 'أطباؤنا',
    'nav.signIn': 'تسجيل الدخول',
    'nav.toggle': 'تبديل القائمة',
    'lang.switch': 'English',
    'lang.switchTitle': 'التبديل إلى الإنجليزية',
    'home.eyebrow': 'عيادة خاصة · حجز المواعيد الطبية',
    'home.title': 'رعاية شخصية، وحجز في لمسات قليلة',
    'home.lead': 'تعرّف على أخصائيينا، اختر الوقت المناسب لك، وأدر كل زيارة من هاتفك.',
    'home.viewDoctors': 'تعرّف على أطبائنا',
    'home.patientSignIn': 'دخول المريض',
    'home.specialties': 'التخصصات',
    'home.specialtiesEmpty': 'ستظهر التخصصات هنا قريبًا.',
    'doctors.title': 'أطباؤنا',
    'doctors.lead': 'اختر أخصائيًا لحجز زيارة.',
    'doctors.loading': 'جارٍ تحميل الأطباء…',
    'doctors.empty': 'لا يوجد أطباء مدرجون حتى الآن.',
    'doctors.error': 'تعذّر تحميل الأطباء الآن. يرجى المحاولة لاحقًا.',
    'doctors.book': 'احجز زيارة',
    'footer.clinic': 'عيادة MedSync',
    'footer.rights': 'جميع الحقوق محفوظة.',
    'booking.title': 'احجز زيارة',
    'booking.lead': 'شاركنا بعض التفاصيل واختر الوقت المناسب. ستؤكد العيادة زيارتك.',
    'booking.loading': 'جارٍ التحميل…',
    'booking.notFound': 'صفحة الحجز هذه غير موجودة.',
    'booking.firstName': 'الاسم الأول',
    'booking.lastName': 'اسم العائلة',
    'booking.email': 'البريد الإلكتروني',
    'booking.phone': 'رقم الهاتف',
    'booking.dob': 'تاريخ الميلاد',
    'booking.when': 'التاريخ والوقت المفضل',
    'booking.reason': 'سبب الزيارة (اختياري)',
    'booking.submit': 'طلب موعد',
    'booking.submitting': 'جارٍ الإرسال…',
    'booking.error': 'تعذّر إرسال طلبك. يرجى مراجعة النموذج والمحاولة مرة أخرى.',
    'booking.thanks': 'تم استلام طلبك',
    'booking.received': 'طلبك لزيارة',
    'booking.at': 'في',
    'booking.status': 'الحالة',
    'booking.reference': 'المرجع',
    'booking.another': 'احجز زيارة أخرى',
    'login.title': 'تسجيل الدخول',
    'login.lead': 'يسجل المرضى والأطباء الدخول هنا لإدارة مواعيدهم.',
    'login.patient': 'مريض',
    'login.doctor': 'طبيب',
    'login.email': 'البريد الإلكتروني',
    'login.password': 'كلمة المرور',
    'login.submit': 'تسجيل الدخول',
    'login.submitting': 'جارٍ تسجيل الدخول…',
    'login.error': 'البريد الإلكتروني أو كلمة المرور غير صحيحة.',
  },
};

const LanguageContext = createContext(null);
const STORAGE_KEY = 'medsync-lang';

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(() => (localStorage.getItem(STORAGE_KEY) === 'ar' ? 'ar' : 'en'));

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    localStorage.setItem(STORAGE_KEY, lang);
  }, [lang]);

  const t = (key) => STRINGS[lang][key] ?? STRINGS.en[key] ?? key;
  const toggleLang = () => setLang((current) => (current === 'ar' ? 'en' : 'ar'));

  return (
    <LanguageContext.Provider value={{ lang, t, toggleLang }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
