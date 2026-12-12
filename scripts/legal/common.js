'use strict';
/* Shared constants for the legal pages. ONE place for the date and the contact e-mail.
   Edit here, then run:  node scripts/build-legal.js   (regenerates terms.html, privacy.html, copyright.html, legal-i18n.js) */
module.exports = {
  UPDATED: { year: 2026, month: 12 },                       // "Last updated" — identical in every language
  MONTHS: {
    az: ['Yanvar', 'Fevral', 'Mart', 'Aprel', 'May', 'İyun', 'İyul', 'Avqust', 'Sentyabr', 'Oktyabr', 'Noyabr', 'Dekabr'],
    en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
    ru: ['январь', 'февраль', 'март', 'апрель', 'май', 'июнь', 'июль', 'август', 'сентябрь', 'октябрь', 'ноябрь', 'декабрь']
  },
  UPDATED_LABEL: { az: 'Son yenilənmə', en: 'Last updated', ru: 'Последнее обновление' },
  // Same address as ADMIN_EMAIL in index.html (verified by scripts/test-legal.js).
  EMAIL: 'alahsukur120@gmail.com',
  NAV: {
    az: { language: 'Dil', terms: 'İstifadə Şərtləri', privacy: 'Məxfilik Siyasəti', copyright: 'Müəllif Hüquqları' },
    en: { language: 'Language', terms: 'Terms of Use', privacy: 'Privacy Policy', copyright: 'Copyright' },
    ru: { language: 'Язык', terms: 'Условия использования', privacy: 'Политика конфиденциальности', copyright: 'Авторские права' }
  }
};
