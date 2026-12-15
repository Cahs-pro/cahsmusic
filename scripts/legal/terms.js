'use strict';
/* Block types: box | h2 | p | li (consecutive li become one <ul>).  Entry: [type, key, {az,en,ru}] */
module.exports = {
  title: { az: 'İstifadə Şərtləri', en: 'Terms of Use', ru: 'Условия использования' },
  blocks: [
    ['box', 'intro', {
      az: 'Music Universe-dən istifadə edərək bu şərtləri qəbul etmiş olursunuz. Zəhmət olmasa diqqətlə oxuyun. Şəxsi məlumatların necə emal olunduğu {PRIVACY} səhifəsində, müəllif hüquqları qaydaları isə {COPYRIGHT} səhifəsində izah olunur.',
      en: 'By using Music Universe you accept these terms. Please read them carefully. How personal data is processed is explained in the {PRIVACY}, and the copyright rules are in the {COPYRIGHT}.',
      ru: 'Используя Music Universe, вы принимаете эти условия. Пожалуйста, прочитайте их внимательно. Порядок обработки персональных данных описан в разделе «{PRIVACY}», правила об авторских правах — в разделе «{COPYRIGHT}».'
    }],
    ['h2', 'h1', { az: '1. Xidmətin təsviri', en: '1. The service', ru: '1. Описание сервиса' }],
    ['p', 'p1', {
      az: 'Music Universe musiqi dinləmək, playlist yaratmaq, sevimli mahnıları saxlamaq və dostlarla paylaşmaq üçün nəzərdə tutulmuş pulsuz veb tətbiqidir (PWA). Musiqi YouTube-un yerləşdirilmiş (embed) pleyeri vasitəsilə göstərilir. Music Universe musiqi fayllarını öz serverlərində saxlamır və yaymır.',
      en: 'Music Universe is a free web application (PWA) for listening to music, creating playlists, saving favourite songs and sharing them with friends. Music is played through YouTube’s embedded player. Music Universe does not store or distribute music files on its own servers.',
      ru: 'Music Universe — бесплатное веб-приложение (PWA) для прослушивания музыки, создания плейлистов, сохранения любимых песен и обмена ими с друзьями. Музыка воспроизводится через встроенный плеер YouTube. Music Universe не хранит и не распространяет музыкальные файлы на своих серверах.'
    }],
    ['h2', 'h2', { az: '2. Hesab və yaş həddi', en: '2. Account and minimum age', ru: '2. Аккаунт и возраст' }],
    ['p', 'p2', {
      az: 'Tətbiqin əsas hissəsi hesabsız da işləyir. Dostlar, söhbət, otaqlar, ortaq playlistlər və statistika kimi sosial funksiyalar üçün Google hesabı ilə (Firebase Authentication vasitəsilə) daxil olmaq lazımdır. Hesabınızın təhlükəsizliyini qorumaq sizin məsuliyyətinizdir. Xidmət 13 yaşdan kiçik uşaqlar üçün nəzərdə tutulmayıb.',
      en: 'The core of the app works without an account. Social features such as friends, chat, rooms, shared playlists and statistics require signing in with a Google account (through Firebase Authentication). You are responsible for keeping your account secure. The service is not intended for children under 13.',
      ru: 'Основные функции приложения работают без аккаунта. Для социальных функций — друзья, чат, комнаты, общие плейлисты и статистика — нужно войти через аккаунт Google (Firebase Authentication). Вы отвечаете за безопасность своего аккаунта. Сервис не предназначен для детей младше 13 лет.'
    }],
    ['h2', 'h3', { az: '3. Məzmun və üçüncü tərəf qaydaları', en: '3. Content and third-party terms', ru: '3. Контент и условия третьих сторон' }],
    ['p', 'p3', {
      az: 'Bütün musiqi və video məzmunu müvafiq müəllif və hüquq sahiblərinə məxsusdur. Music Universe-dən istifadə etməklə <a href="https://www.youtube.com/t/terms" target="_blank" rel="noopener noreferrer">YouTube Xidmət Şərtlərini</a> qəbul etmiş olursunuz; YouTube-dan gələn məlumatlara <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">Google Məxfilik Siyasəti</a> də şamil olunur.',
      en: 'All music and video content belongs to the respective authors and rights holders. By using Music Universe you also agree to the <a href="https://www.youtube.com/t/terms" target="_blank" rel="noopener noreferrer">YouTube Terms of Service</a>; data coming from YouTube is also covered by the <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">Google Privacy Policy</a>.',
      ru: 'Весь музыкальный и видеоконтент принадлежит соответствующим авторам и правообладателям. Используя Music Universe, вы также принимаете <a href="https://www.youtube.com/t/terms" target="_blank" rel="noopener noreferrer">Условия использования YouTube</a>; на данные, полученные от YouTube, распространяется и <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">Политика конфиденциальности Google</a>.'
    }],
    ['p', 'p3b', {
      az: 'Siz məzmunu yalnız şəxsi və qeyri-kommersiya məqsədilə dinləməyi və müəllif hüquqları haqqında qanunvericiliyi pozmamağı öhdəsinə götürürsünüz. Hüquqlarınızın pozulduğunu düşünürsünüzsə, {COPYRIGHT} səhifəsindəki proseduru izləyin.',
      en: 'You agree to listen to content only for personal, non-commercial purposes and not to violate copyright law. If you believe your rights are infringed, follow the procedure on the {COPYRIGHT} page.',
      ru: 'Вы обязуетесь слушать контент только в личных некоммерческих целях и не нарушать законодательство об авторском праве. Если вы считаете, что ваши права нарушены, следуйте процедуре на странице «{COPYRIGHT}».'
    }],
    ['h2', 'h4', { az: '4. Qəbul edilən istifadə', en: '4. Acceptable use', ru: '4. Допустимое использование' }],
    ['p', 'p4', {
      az: 'Tətbiqdən istifadə edərkən aşağıdakılar qadağandır:',
      en: 'When using the app, the following is prohibited:',
      ru: 'При использовании приложения запрещено:'
    }],
    ['li', 'li41', { az: 'Təhqir, hədə, təzyiq, spam və başqalarını narahat etmək', en: 'Insults, threats, harassment, spam or otherwise bothering other people', ru: 'Оскорбления, угрозы, преследование, спам и иное беспокойство других людей' }],
    ['li', 'li42', { az: 'Qanunsuz və ya zərərli məzmun paylaşmaq', en: 'Sharing illegal or harmful content', ru: 'Распространение незаконного или вредоносного контента' }],
    ['li', 'li43', { az: 'Başqasının adından çıxış etmək', en: 'Impersonating another person', ru: 'Выдавать себя за другого человека' }],
    ['li', 'li44', { az: 'Xidməti avtomatik sorğularla yükləmək, serverlərimizi və ya API-lərimizi sui-istifadə etmək, təhlükəsizlik mexanizmlərini və ya Firebase qaydalarını keçməyə çalışmaq', en: 'Overloading the service with automated requests, abusing our servers or APIs, or trying to bypass security mechanisms or the Firebase rules', ru: 'Перегружать сервис автоматическими запросами, злоупотреблять нашими серверами или API, пытаться обойти механизмы безопасности или правила Firebase' }],
    ['li', 'li45', { az: 'Tətbiqdən YouTube-un və ya digər üçüncü tərəfin qaydalarını pozmaq üçün istifadə etmək', en: 'Using the app to breach the rules of YouTube or any other third party', ru: 'Использовать приложение для нарушения правил YouTube или других третьих сторон' }],
    ['h2', 'h5', { az: '5. Sosial funksiyalar və istifadəçi məzmunu', en: '5. Social features and user content', ru: '5. Социальные функции и пользовательский контент' }],
    ['p', 'p5', {
      az: 'Dostlar, şəxsi mesajlar (söhbətdə mahnı və “məqam” göndərmə daxil), birgə dinləmə otaqları, ortaq playlistlər, Blend və YouTube pleylist importu istifadəçilər arasında məlumat bölüşməyi nəzərdə tutur. Adınız, şəkliniz, e-poçtunuz və məxfilik ayarlarınızın icazə verdiyi digər məlumatlar başqa daxil olmuş istifadəçilərə görünə bilər; dəqiq siyahı üçün {PRIVACY} səhifəsinə baxın. Göndərdiyiniz məzmuna görə siz məsuliyyət daşıyırsınız. Söhbətdə cavab vermək, öz mesajınızı silmək, “yazır…” / “görüldü” statusu, otaq reaksiyaları və push bildirişləri tətbiqin ayarlarından idarə olunur; push bildirişləri könüllüdür və istənilən vaxt söndürülə bilər.',
      en: 'Friends, direct messages (including sending songs and “moments” in chat), listening rooms, shared playlists, Blend and YouTube playlist import are designed to share information between users. Your name, photo, e-mail and other data allowed by your privacy settings can be visible to other signed-in users; see the {PRIVACY} for the exact list. You are responsible for the content you send. Replying in chat, deleting your own messages, the “typing…” / “seen” status, room reactions and push notifications are controlled from the app’s settings; push notifications are optional and can be turned off at any time.',
      ru: 'Друзья, личные сообщения (включая отправку песен и «моментов» в чате), комнаты совместного прослушивания, общие плейлисты, Blend и импорт плейлистов YouTube предполагают обмен информацией между пользователями. Ваше имя, фото, e-mail и другие данные, разрешённые вашими настройками приватности, могут быть видны другим вошедшим пользователям; точный перечень — в разделе «{PRIVACY}». Вы отвечаете за контент, который отправляете. Ответы в чате, удаление своих сообщений, статус «печатает…» / «просмотрено», реакции в комнатах и push-уведомления управляются в настройках приложения; push-уведомления необязательны и отключаются в любой момент.'
    }],
    ['p', 'p5b', {
      az: 'Qaydaları pozan məzmunu silmək, hesabın imkanlarını məhdudlaşdırmaq və ya hesabı bağlamaq hüququmuzu saxlayırıq.',
      en: 'We may remove content that breaks these rules, restrict account features or close accounts.',
      ru: 'Мы можем удалять контент, нарушающий эти правила, ограничивать возможности аккаунта или закрывать аккаунты.'
    }],
    ['h2', 'h6', { az: '6. Pulsuz istifadə və VIP status', en: '6. Free use and VIP status', ru: '6. Бесплатное использование и VIP-статус' }],
    ['p', 'p6', {
      az: 'Xidmət pulsuz təqdim olunur və tətbiqin içində ödəniş qəbul edilmir. Tətbiq reklam göstərmir.',
      en: 'The service is provided free of charge and no payments are processed inside the app. The app does not show advertising.',
      ru: 'Сервис предоставляется бесплатно, платежи внутри приложения не принимаются. Приложение не показывает рекламу.'
    }],
    ['li', 'li61', { az: 'Pulsuz planda: cihazda saxlanan maksimum 20 oflayn mahnı və maksimum 3 playlist', en: 'Free plan: up to 20 offline songs stored on the device and up to 3 playlists', ru: 'Бесплатный план: до 20 офлайн-песен на устройстве и до 3 плейлистов' }],
    ['li', 'li62', { az: 'VIP status (tətbiqdəki təsvirə görə): limitsiz playlist və oflayn mahnı, crossfade, ekvalayzer (EQ) və VIP nişanı', en: 'VIP status (as described in the app): unlimited playlists and offline songs, crossfade, equalizer (EQ) and a VIP badge', ru: 'VIP-статус (по описанию в приложении): неограниченное число плейлистов и офлайн-песен, кроссфейд, эквалайзер (EQ) и VIP-значок' }],
    ['li', 'li63', { az: 'VIP statusu tətbiqdə avtomatik alınmır: administratorla əlaqə ({MAIL}) vasitəsilə əl ilə verilir, dəyişdirilə və ya geri alına bilər. Hər hansı razılaşma tətbiqdən kənarda aparılır.', en: 'VIP status cannot be bought automatically in the app: it is granted manually by the administrator after contact ({MAIL}), and may be changed or withdrawn. Any arrangement takes place outside the app.', ru: 'VIP-статус нельзя оформить в приложении автоматически: администратор выдаёт его вручную после обращения ({MAIL}); статус может быть изменён или отозван. Любые договорённости происходят вне приложения.' }],
    ['h2', 'h7', { az: '7. Endirmə və oflayn nüsxələr', en: '7. Downloads and offline copies', ru: '7. Загрузки и офлайн-копии' }],
    ['p', 'p7', {
      az: '“Endir” funksiyası seçdiyiniz mahnının audio nüsxəsini yalnız sizin cihazınızın brauzer yaddaşında (IndexedDB) saxlayır ki, internetsiz dinləyə biləsiniz. Audio linki üçüncü tərəf çevirmə xidməti (RapidAPI üzərindəki “youtube-mp36”) vasitəsilə hazırlanır; faylı Music Universe serverləri saxlamır və yaymır. Bu nüsxələr yalnız sizin şəxsi və qeyri-kommersiya istifadəniz üçündür; onları paylaşmaq, satmaq və ya yaymaq qadağandır.',
      en: 'The “Download” feature stores an audio copy of the song you choose only in your own device’s browser storage (IndexedDB) so you can listen offline. The audio link is prepared through a third-party conversion service (“youtube-mp36” on RapidAPI); Music Universe servers do not store or distribute the file. These copies are for your personal, non-commercial use only; sharing, selling or distributing them is prohibited.',
      ru: 'Функция «Скачать» сохраняет аудиокопию выбранной песни только в хранилище браузера на вашем устройстве (IndexedDB), чтобы вы могли слушать без интернета. Ссылка на аудио готовится через сторонний сервис конвертации («youtube-mp36» на RapidAPI); серверы Music Universe файл не хранят и не распространяют. Эти копии предназначены только для вашего личного некоммерческого использования; передавать, продавать или распространять их запрещено.'
    }],
    ['p', 'p7b', {
      az: 'Yükləmənin hüquqi və YouTube qaydalarına uyğun olub-olmaması istifadəçinin öz məsuliyyətidir; yalnız yükləmə hüququnuz olan məzmunu endirin. Hüquq sahibinin müraciəti və ya üçüncü tərəfin qaydaları səbəbindən bu funksiyanı istənilən vaxt məhdudlaşdıra və ya söndürə bilərik.',
      en: 'It is your own responsibility to make sure a download is lawful and consistent with YouTube’s rules; download only content you have the right to download. We may restrict or disable this feature at any time, for example because of a rights-holder request or third-party rules.',
      ru: 'Вы сами отвечаете за то, чтобы загрузка была законной и соответствовала правилам YouTube; скачивайте только тот контент, на загрузку которого у вас есть право. Мы можем в любой момент ограничить или отключить эту функцию, например из-за обращения правообладателя или правил третьих сторон.'
    }],
    ['h2', 'h8', { az: '8. Üçüncü tərəf xidmətləri', en: '8. Third-party services', ru: '8. Сторонние сервисы' }],
    ['p', 'p8', {
      az: 'Music Universe YouTube (IFrame pleyer və Data API), Google / Firebase (Authentication və Realtime Database), Vercel (hosting və serverless funksiyalar), LRCLIB (mahnı sözləri), RapidAPI üzərindəki audio çevirmə xidməti, və Google Fonts kimi üçüncü tərəf xidmətlərə əsaslanır. Onların mövcudluğuna və qaydalarına nəzarət etmirik; bu xidmətlərdəki dəyişikliklər tətbiqin işləməsinə təsir edə bilər.',
      en: 'Music Universe relies on third-party services such as YouTube (IFrame player and Data API), Google / Firebase (Authentication and Realtime Database), Vercel (hosting and serverless functions), LRCLIB (lyrics), an audio-conversion service on RapidAPI, and Google Fonts. We do not control their availability or rules; changes to these services may affect how the app works.',
      ru: 'Music Universe опирается на сторонние сервисы: YouTube (IFrame-плеер и Data API), Google / Firebase (Authentication и Realtime Database), Vercel (хостинг и serverless-функции), LRCLIB (тексты песен), сервис конвертации аудио на RapidAPI, и Google Fonts. Мы не контролируем их доступность и правила; изменения в этих сервисах могут повлиять на работу приложения.'
    }],
    ['h2', 'h9', { az: '9. Əqli mülkiyyət', en: '9. Intellectual property', ru: '9. Интеллектуальная собственность' }],
    ['p', 'p9', {
      az: 'Tətbiqin proqram kodu, dizaynı və “Music Universe” adı müəllifə məxsusdur. Musiqi və video məzmunu isə yuxarıda göstərildiyi kimi hüquq sahiblərinə məxsusdur.',
      en: 'The app’s source code, design and the “Music Universe” name belong to its author. Music and video content belongs to the rights holders as described above.',
      ru: 'Программный код, дизайн приложения и название «Music Universe» принадлежат автору. Музыкальный и видеоконтент принадлежит правообладателям, как указано выше.'
    }],
    ['h2', 'h10', { az: '10. Xidmətin dəyişdirilməsi və hesabın silinməsi', en: '10. Changes to the service and account deletion', ru: '10. Изменение сервиса и удаление аккаунта' }],
    ['p', 'p10', {
      az: 'Music Universe xidməti istənilən vaxt dəyişdirmək, məhdudlaşdırmaq və ya dayandırmaq hüququnu özündə saxlayır. İstədiyiniz vaxt tətbiqdəki “Məlumatlarım” bölməsindən məlumatlarınızı ixrac edə və hesabınızı silə bilərsiniz (ətraflı: {PRIVACY}).',
      en: 'Music Universe may change, restrict or discontinue the service at any time. At any moment you can export your data and delete your account from the “My Data” section of the app (details: {PRIVACY}).',
      ru: 'Music Universe вправе в любой момент изменить, ограничить или прекратить работу сервиса. В любое время вы можете экспортировать свои данные и удалить аккаунт в разделе «Мои данные» приложения (подробнее: «{PRIVACY}»).'
    }],
    ['h2', 'h11', { az: '11. Məsuliyyətin məhdudlaşdırılması', en: '11. Limitation of liability', ru: '11. Ограничение ответственности' }],
    ['p', 'p11', {
      az: 'Xidmət “olduğu kimi” təqdim edilir. Fasiləsiz və xətasız işləməyə, hər mahnının əlçatan olacağına zəmanət verilmir. Qanunla istisna edilə bilməyən məsuliyyət saxlanılmaqla, istifadədən yaranan dolayı zərərlərə görə məsuliyyət daşınmır.',
      en: 'The service is provided “as is”. We do not guarantee uninterrupted or error-free operation or that every song will be available. Except for liability that cannot be excluded by law, we are not liable for indirect damages arising from use.',
      ru: 'Сервис предоставляется «как есть». Мы не гарантируем бесперебойную и безошибочную работу, а также доступность каждой песни. За исключением ответственности, которую нельзя исключить по закону, мы не отвечаем за косвенные убытки, возникшие в результате использования.'
    }],
    ['h2', 'h12', { az: '12. Tətbiq edilən qanun', en: '12. Governing law', ru: '12. Применимое право' }],
    ['p', 'p12', {
      az: 'Bu şərtlər Azərbaycan Respublikasının qanunvericiliyinə uyğun olaraq tənzimlənir.',
      en: 'These terms are governed by the laws of the Republic of Azerbaijan.',
      ru: 'Настоящие условия регулируются законодательством Азербайджанской Республики.'
    }],
    ['h2', 'h13', { az: '13. Şərtlərin dəyişdirilməsi', en: '13. Changes to these terms', ru: '13. Изменение условий' }],
    ['p', 'p13', {
      az: 'Bu şərtləri yeniləyə bilərik. Yenilənmə tarixi səhifənin yuxarısında göstərilir; əhəmiyyətli dəyişikliklər barədə tətbiqdə bildiriş verməyə çalışacağıq. Dəyişiklikdən sonra tətbiqdən istifadəni davam etdirmək yeni şərtləri qəbul etmək deməkdir.',
      en: 'We may update these terms. The update date is shown at the top of the page; we will try to announce significant changes inside the app. Continuing to use the app after a change means you accept the new terms.',
      ru: 'Мы можем обновлять эти условия. Дата обновления указана вверху страницы; о существенных изменениях мы постараемся сообщить в приложении. Продолжая пользоваться приложением после изменений, вы принимаете новые условия.'
    }],
    ['h2', 'h14', { az: '14. Əlaqə', en: '14. Contact', ru: '14. Контакты' }],
    ['p', 'contact', {
      az: 'Suallarınız üçün: {MAIL}.',
      en: 'For questions: {MAIL}.',
      ru: 'По вопросам: {MAIL}.'
    }]
  ]
};
