'use strict';
module.exports = {
  title: { az: 'Müəllif Hüquqları', en: 'Copyright', ru: 'Авторские права' },
  blocks: [
    ['box', 'intro', {
      az: 'Music Universe musiqi fayllarını öz serverlərində saxlamır və yaymır. Musiqi YouTube-un yerləşdirilmiş pleyeri ilə göstərilir, hüquqlar isə müvafiq sahiblərə məxsusdur.',
      en: 'Music Universe does not store or distribute music files on its own servers. Music is played through YouTube’s embedded player, and the rights belong to the respective owners.',
      ru: 'Music Universe не хранит и не распространяет музыкальные файлы на своих серверах. Музыка воспроизводится через встроенный плеер YouTube, а права принадлежат соответствующим владельцам.'
    }],
    ['h2', 'h0', { az: '1. Məzmun necə göstərilir', en: '1. How content is shown', ru: '1. Как показывается контент' }],
    ['li', 'li01', { az: 'Mahnılar YouTube IFrame pleyeri ilə oxudulur; axtarış nəticələri, adlar və şəkillər YouTube-dan gəlir. Sözlər LRCLIB xidmətindən alınır və hüquq sahiblərinə məxsus ola bilər.', en: 'Songs are played with the YouTube IFrame player; search results, titles and thumbnails come from YouTube. Lyrics come from the LRCLIB service and may belong to rights holders.', ru: 'Песни воспроизводятся через IFrame-плеер YouTube; результаты поиска, названия и обложки поступают с YouTube. Тексты песен берутся из сервиса LRCLIB и могут принадлежать правообладателям.' }],
    ['li', 'li02', { az: 'Playlistlər, bəyənmələr, ortaq playlistlər və söhbətdə göndərilən mahnı kartları yalnız mahnının ID-sini, adını və ifaçını saxlayır — audio faylı yox.', en: 'Playlists, likes, shared playlists and song cards sent in chat store only the song’s ID, title and artist — not the audio file.', ru: 'Плейлисты, лайки, общие плейлисты и карточки песен в чате хранят только ID, название и исполнителя песни — а не аудиофайл.' }],
    ['li', 'li03', { az: 'Wrapped videosu və şəkilləri cihazınızda yaradılır; videodakı melodiya Web Audio ilə sintez olunur və mahnıların səs yazısını ehtiva etmir. Lakin şəkillərdə YouTube-dan yüklənən üz qabığı şəkilləri və mahnı adları ola bilər; onlar hüquq sahiblərinə məxsusdur və yalnız şəxsi paylaşım üçündür.', en: 'Wrapped videos and images are created on your device; the melody in the video is synthesised with Web Audio and contains no recording of any song. The images may, however, include cover thumbnails loaded from YouTube and song titles; these belong to their rights holders and are meant for personal sharing only.', ru: 'Видео и изображения Wrapped создаются на вашем устройстве; мелодия в видео синтезируется через Web Audio и не содержит записей песен. Однако на изображениях могут быть обложки, загруженные с YouTube, и названия песен; они принадлежат правообладателям и предназначены только для личного обмена.' }],
    ['h2', 'h00', { az: '2. Endirmə funksiyası və məsuliyyət həddi', en: '2. The download feature and its limits', ru: '2. Функция загрузки и пределы ответственности' }],
    ['p', 'p00', {
      az: '“Endir” funksiyası seçilmiş mahnının audio nüsxəsini yalnız istifadəçinin öz cihazında (brauzer yaddaşında) saxlayır. Audio linki üçüncü tərəf çevirmə xidməti (RapidAPI üzərindəki “youtube-mp36”) vasitəsilə hazırlanır; Music Universe serverləri faylı saxlamır, ötürmür və yaymır. Funksiya yalnız şəxsi və qeyri-kommersiya istifadəsi üçündür.',
      en: 'The “Download” feature stores an audio copy of the selected song only on the user’s own device (in browser storage). The audio link is prepared through a third-party conversion service (“youtube-mp36” on RapidAPI); Music Universe servers do not store, relay or distribute the file. The feature is for personal, non-commercial use only.',
      ru: 'Функция «Скачать» сохраняет аудиокопию выбранной песни только на устройстве самого пользователя (в хранилище браузера). Ссылка на аудио готовится через сторонний сервис конвертации («youtube-mp36» на RapidAPI); серверы Music Universe файл не хранят, не передают и не распространяют. Функция предназначена только для личного некоммерческого использования.'
    }],
    ['p', 'p01', {
      az: 'Hansı məzmunu endirdiyinizə və bunun hüquqi və YouTube qaydalarına uyğunluğuna görə istifadəçi məsuliyyət daşıyır. Endirilmiş nüsxələri paylaşmaq, satmaq, ictimaiyyətə təqdim etmək və ya kommersiya məqsədilə istifadə etmək qadağandır. Hüquq sahibinin əsaslandırılmış müraciəti halında konkret mahnı üçün endirməni və ya bütün funksiyanı məhdudlaşdıra bilərik.',
      en: 'The user is responsible for what they download and for whether it complies with the law and YouTube’s rules. Sharing, selling, publicly performing or commercially using downloaded copies is prohibited. If a rights holder makes a substantiated request, we may restrict downloading for a specific song or disable the whole feature.',
      ru: 'Пользователь отвечает за то, что он скачивает, и за соответствие этого закону и правилам YouTube. Передавать, продавать, публично исполнять или использовать скачанные копии в коммерческих целях запрещено. При обоснованном обращении правообладателя мы можем ограничить загрузку для конкретной песни или отключить функцию целиком.'
    }],
    ['h2', 'h1', { az: '3. Hüquq sahibləri üçün: şikayət və çıxarma proseduru', en: '3. For rights holders: complaint and removal procedure', ru: '3. Для правообладателей: жалоба и порядок удаления' }],
    ['p', 'p1', {
      az: 'Əsər və ya ifanızın hüquqlarınızı pozaraq göstərildiyini düşünürsünüzsə, {MAIL} ünvanına yazın. Müraciətdə bunlar olmalıdır (DMCA tipli bildiriş):',
      en: 'If you believe your work or performance is shown in breach of your rights, write to {MAIL}. Your notice should include (a DMCA-style notice):',
      ru: 'Если вы считаете, что ваше произведение или исполнение показано с нарушением ваших прав, напишите на {MAIL}. В обращении укажите (уведомление по типу DMCA):'
    }],
    ['li', 'li11', { az: 'Adınız və əlaqə məlumatınız', en: 'Your name and contact information', ru: 'Ваше имя и контактные данные' }],
    ['li', 'li12', { az: 'Hüquqlarınızın pozulduğunu düşündüyünüz əsərin təsviri', en: 'A description of the work you believe infringes your rights', ru: 'Описание произведения, права на которое, по вашему мнению, нарушены' }],
    ['li', 'li13', { az: 'Music Universe-dəki mahnının adı və ya YouTube video linki (və ya paylaşma linki /s/…, ortaq playlist və ya otaq linki)', en: 'The song title in Music Universe or the YouTube video link (or the share link /s/…, shared-playlist or room link)', ru: 'Название песни в Music Universe или ссылка на видео YouTube (либо ссылка /s/…, ссылка на общий плейлист или комнату)' }],
    ['li', 'li14', { az: 'Hüquq sahibi olduğunuzu və ya onun adından çıxış etməyə səlahiyyətli olduğunuzu təsdiq edən bəyanat', en: 'A statement confirming that you own the rights or are authorized to act on the owner’s behalf', ru: 'Заявление, подтверждающее, что вы являетесь правообладателем или уполномочены действовать от его имени' }],
    ['li', 'li15', { az: 'Məlumatın düzgün olduğuna dair bəyanat və imza (yazılı ad kifayətdir)', en: 'A statement that the information is accurate, and a signature (a typed name is enough)', ru: 'Заявление о достоверности сведений и подпись (достаточно напечатанного имени)' }],
    ['h2', 'h2', { az: '4. Biz nə edirik', en: '4. What we do', ru: '4. Что делаем мы' }],
    ['li', 'li21', { az: 'Müraciəti mümkün qədər tez nəzərdən keçiririk', en: 'We review requests as soon as possible', ru: 'Мы рассматриваем обращения в кратчайшие сроки' }],
    ['li', 'li22', { az: 'Əsaslandırılmış müraciət olduqda mahnını tətbiqin siyahılarından çıxarırıq, endirmə funksiyasını həmin mahnı üçün bağlaya və aidiyyəti hesabların məlumatını (məsələn ortaq playlistdəki qeydi) silə bilərik', en: 'If a request is substantiated, we remove the song from the app’s lists, may block downloads for that song, and may remove related records (for example an entry in a shared playlist)', ru: 'При обоснованном обращении мы убираем песню из списков приложения, можем закрыть для неё загрузку и удалить связанные записи (например, запись в общем плейлисте)' }],
    ['li', 'li23', { az: 'Hüquqları dəfələrlə pozan hesabların imkanlarını məhdudlaşdırırıq', en: 'We restrict accounts that repeatedly infringe rights', ru: 'Мы ограничиваем возможности аккаунтов, повторно нарушающих права' }],
    ['li', 'li24', { az: 'Müraciətin yanlış olduğunu düşünən istifadəçi qarşı bildiriş göndərə bilər; cavab verməyə və qərara yenidən baxmağa çalışırıq', en: 'A user who believes a notice was mistaken may send a counter-notice; we try to respond and reconsider', ru: 'Пользователь, считающий обращение ошибочным, может направить встречное уведомление; мы стараемся ответить и пересмотреть решение' }],
    ['h2', 'h3', { az: '5. YouTube-da şikayət', en: '5. Reporting content on YouTube', ru: '5. Жалоба на контент на YouTube' }],
    ['p', 'p3', {
      az: 'Videonun özünün YouTube-dan silinməsini istəyirsinizsə, YouTube-un öz proseduruna müraciət edin: <a href="https://support.google.com/youtube/answer/2807622" target="_blank" rel="noopener noreferrer">YouTube müəllif hüququ şikayəti</a>. YouTube-dan silinən video bizdə də oynamır.',
      en: 'If you want the video itself removed from YouTube, use YouTube’s own process: <a href="https://support.google.com/youtube/answer/2807622" target="_blank" rel="noopener noreferrer">YouTube copyright complaint</a>. A video removed from YouTube will not play here either.',
      ru: 'Если вы хотите удалить само видео с YouTube, используйте процедуру YouTube: <a href="https://support.google.com/youtube/answer/2807622" target="_blank" rel="noopener noreferrer">жалоба на нарушение авторских прав</a>. Видео, удалённое с YouTube, не будет воспроизводиться и у нас.'
    }],
    ['h2', 'h4', { az: '6. İstifadəçilər üçün', en: '6. For users', ru: '6. Для пользователей' }],
    ['p', 'p4', {
      az: 'Müəllif hüquqları ilə qorunan məzmunu yalnız şəxsi və qeyri-kommersiya məqsədilə dinləyin. Ətraflı: {TERMS}. Şəxsi məlumatlar üçün: {PRIVACY}.',
      en: 'Listen to copyrighted content only for personal, non-commercial purposes. More details: {TERMS}. For personal data: {PRIVACY}.',
      ru: 'Слушайте защищённый авторским правом контент только в личных некоммерческих целях. Подробнее: «{TERMS}». О персональных данных: «{PRIVACY}».'
    }],
    ['h2', 'h5', { az: '7. Əlaqə', en: '7. Contact', ru: '7. Контакты' }],
    ['p', 'contact', {
      az: 'Müraciətlər üçün: {MAIL}. Operator: {OPERATOR}. Ünvan: {ADDRESS}.',
      en: 'For notices: {MAIL}. Operator: {OPERATOR}. Address: {ADDRESS}.',
      ru: 'Для обращений: {MAIL}. Оператор: {OPERATOR}. Адрес: {ADDRESS}.'
    }]
  ]
};
