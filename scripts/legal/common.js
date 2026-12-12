'use strict';
/* Shared constants for the legal pages. ONE place for the date, the contact e-mail and the TODO placeholders.
   Edit here, then run:  node scripts/build-legal.js   (regenerates terms.html, privacy.html, copyright.html, legal-i18n.js) */
module.exports = {
  UPDATED: { year: 2026, month: 12 },                       // "Last updated" — identical in every language
  MONTHS: {
    az: ['Yanvar', 'Fevral', 'Mart', 'Aprel', 'May', 'İyun', 'İyul', 'Avqust', 'Sentyabr', 'Oktyabr', 'Noyabr', 'Dekabr'],
    en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
    ru: ['январь', 'февраль', 'март', 'апрель', 'май', 'июнь', 'июль', 'август', 'сентябрь', 'октябрь', 'ноябрь', 'декабрь']
  },
  UPDATED_LABEL: { az: 'Son yenilənmə', en: 'Last updated', ru: 'Последнее обновление' },
  // Same address as ADMIN_EMAIL in index.html (verified by scripts/check-legal.js). Owner must confirm it is the intended public contact.
  EMAIL: 'alahsukur120@gmail.com',
  // Facts we do not know. They are printed visibly in all three languages and counted by scripts/check-legal.js.
  TODO: {
    OPERATOR: { az: 'operatorun adı / hüquqi şəxs', en: 'operator name / legal entity', ru: 'наименование оператора / юридическое лицо' },
    ADDRESS: { az: 'poçt ünvanı', en: 'postal address', ru: 'почтовый адрес' },
    REGION: { az: 'Firebase verilənlər bazasının və Vercel funksiyalarının region(lar)ını təsdiqləyin', en: 'confirm the region(s) of the Firebase database and Vercel functions', ru: 'подтвердите регион(ы) базы данных Firebase и функций Vercel' },
    LOGS: { az: 'Vercel sorğu qeydlərinin saxlanma müddəti', en: 'Vercel request-log retention period', ru: 'срок хранения журналов запросов Vercel' },
    MILLINET: { az: 'millinet.az skriptinin hansı məlumatı topladığını və reklam göstərib-göstərmədiyini təsdiqləyin', en: 'confirm what the millinet.az script collects and whether it shows ads', ru: 'подтвердите, какие данные собирает скрипт millinet.az и показывает ли он рекламу' }
  },
  NAV: {
    az: { language: 'Dil', terms: 'İstifadə Şərtləri', privacy: 'Məxfilik Siyasəti', copyright: 'Müəllif Hüquqları' },
    en: { language: 'Language', terms: 'Terms of Use', privacy: 'Privacy Policy', copyright: 'Copyright' },
    ru: { language: 'Язык', terms: 'Условия использования', privacy: 'Политика конфиденциальности', copyright: 'Авторские права' }
  }
};
