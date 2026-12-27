<?php
defined( 'ABSPATH' ) || exit;

// The site language also applies to administrators with a different profile language.
function c0dx_ask_ai_language(): string {
    $locale = get_option( 'WPLANG', false );
    if ( false === $locale && is_multisite() ) {
        $locale = get_site_option( 'WPLANG', false );
    }
    if ( false === $locale && defined( 'WPLANG' ) ) {
        $locale = WPLANG;
    }
    return preg_match( '/^(ru|bel|be|kk)(?:[-_]|$)/i', (string) $locale ) ? 'ru' : 'en';
}

// Restrict the language override to the plugin's own text domain.
add_filter( 'gettext_ask-ai', static function ( $translation, $source ) {
    if ( 'ru' !== c0dx_ask_ai_language() ) {
        return $source;
    }
    static $strings = [
        'Settings' => 'Настройки',
        'Last checked' => 'Последняя проверка',
        'Close' => 'Закрыть',
        'Save settings' => 'Сохранить настройки',
        'Check placement in your theme, especially near menus and contact buttons.' => 'Проверьте виджет в своей теме, особенно рядом с меню и кнопками связи.',
        'Preview only. No chat opens and no data is sent.' => 'Изменения видны сразу. Чаты не открываются, данные не отправляются.',
        'Phone' => 'Телефон',
        'Desktop' => 'Компьютер',
        'A widget combines questions, appearance and placement. Select its name to edit it.' => 'Виджет объединяет вопросы, оформление и правила показа. Выберите название, чтобы открыть редактор.',
        'Add both examples' => 'Добавить оба примера',
        'Widgets' => 'Виджеты',
        'Button order' => 'Порядок кнопок',
        'What happens on click' => 'Как откроется запрос',
        'Show button' => 'Показывать кнопку',
        'Select services for all widgets. Row order controls the button order from left to right. Use the arrows and check the preview.' => 'Отметьте сервисы для всех виджетов. Порядок строк задаёт порядок кнопок слева направо. Измените его стрелками и проверьте результат в предпросмотре.',
        'AI services' => 'ИИ-сервисы',
        'Changelog' => 'История изменений',
        'Updates' => 'Обновления',
        'Turning this off hides all widgets, including manual placements. Preview remains available.' => 'Если показ отключён, скрыты все виджеты, включая ручные вставки. Предпросмотр остаётся доступен.',
        'Show widgets on the site' => 'Включить показ виджетов на сайте',
        'Plugin status' => 'Состояние плагина',
        'Description and examples' => 'Описание и примеры',
        'Visitors can open a preset question about the current page in an AI service of their choice.' => 'Посетители выбирают готовый вопрос о странице и открывают его в выбранном ИИ-сервисе.',
        'Insufficient permissions.' => 'Недостаточно прав.',
        'Check the widget settings. Changes were not saved.' => 'Проверьте настройки виджетов. Изменения не сохранены.',
        'Settings saved.' => 'Настройки сохранены.',
        'Could not save settings.' => 'Не удалось сохранить настройки.',
        'Site-wide services' => 'Сервисы для всего сайта',
        'Widget' => 'Виджет',
        'Add widget' => 'Добавить виджет',
        'Widget name in settings' => 'Название в админке',
        'Each widget has its own questions, layout and placement rules.' => 'Виджет объединяет вопросы, оформление и правила показа.',
        'Placement' => 'Размещение',
        'Manual' => 'Вручную',
        'Before content' => 'Перед содержимым',
        'After content' => 'После содержимого',
        'Disabled' => 'Отключено',
        'Service buttons' => 'Вид кнопок',
        'Icon' => 'Значок',
        'Icon and name' => 'Значок и название',
        'Questions' => 'Вопросы',
        'List' => 'Списком',
        'Row' => 'В строку',
        'Display' => 'Отображение',
        'Inline' => 'В потоке страницы',
        'Floating widget' => 'Плавающий блок',
        'Show on' => 'Показывать на',
        'Posts' => 'Записях',
        'Pages' => 'Страницах',
        'Products' => 'Товарах',
        'Products unavailable' => 'Товары недоступны',
        'Screen corner' => 'Угол экрана',
        'Bottom right' => 'Справа внизу',
        'Bottom left' => 'Слева внизу',
        'Top right' => 'Справа вверху',
        'Top left' => 'Слева вверху',
        'Horizontal offset, px' => 'По горизонтали, px',
        'Vertical offset, px' => 'По вертикали, px',
        'Shortcode' => 'Шорткод',
        'PHP for the theme template' => 'PHP для шаблона темы',
        'Preset questions' => 'Готовые вопросы',
        '＋ Add question' => '＋ Добавить вопрос',
        'Use only public data. AI services can make mistakes. Check their answers before publishing.' => 'Используйте только публичные данные. Внешний сервис может ошибаться. Проверяйте ответы перед публикацией.',
        'Save changes' => 'Сохранить изменения',
        'Discard changes' => 'Отменить изменения',
        'Widget preview' => 'Предпросмотр виджета',
        'Sample page. Clicking a button will not open a chat.' => 'Условная страница. Нажатия не открывают чат.',
        'How to check placement' => 'Как проверить размещение',
        'Check the published page on a narrow screen. If the widget covers menus, contact buttons or the cookie banner, move it or use manual placement.' => 'Сравните с опубликованной страницей. Проверьте узкий экран, меню, кнопки связи и баннер cookies. При конфликте выберите другое положение или ручную вставку.',
        'Articles' => 'Статьи',
        'Article summary' => 'Кратко о статье',
        'Summarize the article “[title]” at [url]' => 'Кратко перескажи статью «[title]» по ссылке [url]',
        'Service' => 'Услуга',
        'What is included?' => 'Что входит в услугу?',
        'What does the service include according to [url]?' => 'Что входит в услугу по описанию на странице [url]?',
        'What should I ask before ordering?' => 'Что уточнить до заказа?',
        'What should I ask the provider before ordering the service described at [url]?' => 'Что стоит уточнить у исполнителя до заказа услуги [url]?',
        'Update available: %s.' => 'Доступно обновление до версии %s.',
        'GitHub reports a newer release, but WordPress has not offered the update. Check access to WordPress.org and refresh the update check.' => 'На GitHub есть новая версия, но WordPress пока не предлагает обновление. Проверьте доступ к WordPress.org и повторите проверку.',
        'No newer version is available on this channel.' => 'На этом канале нет более новой версии.',
        'Version %s requires a newer WordPress or PHP version.' => 'Для версии %s требуется более новая версия WordPress или PHP.',
        'No releases have been published on this channel.' => 'На этом канале пока нет выпусков.',
        'No stable release found (GitHub HTTP 404).' => 'Стабильный выпуск не найден (GitHub HTTP 404).',
        'No eligible release with a valid installation package was found.' => 'Подходящий выпуск с установочным пакетом не найден.',
        'Could not check for updates (GitHub HTTP %d).' => 'Не удалось проверить обновления (GitHub HTTP %d).',
        'Could not check for updates. Check connectivity to GitHub and try again.' => 'Не удалось проверить обновления. Проверьте доступ к GitHub и повторите попытку.',
        'No recent update check. Check for updates to refresh the status.' => 'Нет свежих данных. Запустите проверку обновлений.',
        'Return to Ask AI settings' => 'Вернуться к настройкам Ask AI',
        'Testing' => 'Тестовый',
        'Stable' => 'Стабильный',
        'Ask AI update metadata is missing or invalid. Check for updates again.' => 'Данные обновления Ask AI отсутствуют или некорректны. Повторите проверку обновлений.',
        'Ask AI update is no longer newer than the installed version. Check for updates again.' => 'Предложенная версия Ask AI уже установлена или устарела. Повторите проверку обновлений.',
        'Ask AI cannot verify an overridden update download.' => 'Ask AI не может проверить загрузку обновления из другого источника.',
        'Ask AI update checksum does not match.' => 'Контрольная сумма обновления Ask AI не совпадает.',
        'The Ask AI update package has an unexpected structure or version.' => 'Структура или версия пакета обновления Ask AI не соответствует ожидаемой.',
        'Check for updates' => 'Проверить обновления',
        'You are not allowed to update plugins.' => 'У вас нет прав на обновление плагинов.',
        'Update' => 'Обновить',
        'Lets visitors send preset questions about the current page to an AI service of their choice.' => 'Позволяет посетителям сайта отправлять готовые вопросы о текущей странице в выбранный ИИ-сервис.',
    ];
    return $strings[ $source ] ?? $source;
}, 10, 2 );
