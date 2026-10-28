import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import fr from '../locales/fr';
import ar from '../locales/ar';

const saved = localStorage.getItem('pompa_lang') || 'fr';
i18n.use(initReactI18next).init({
  resources: { fr: { translation: fr }, ar: { translation: ar } },
  lng: saved,
  fallbackLng: 'fr',
  interpolation: { escapeValue: false },
});

export const applyDir = (lng: string) => {
  document.documentElement.lang = lng;
  document.documentElement.dir = lng === 'ar' ? 'rtl' : 'ltr';
};
applyDir(saved);

export const setLang = (lng: string) => {
  localStorage.setItem('pompa_lang', lng);
  i18n.changeLanguage(lng);
  applyDir(lng);
};
export default i18n;
