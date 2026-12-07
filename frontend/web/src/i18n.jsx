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
