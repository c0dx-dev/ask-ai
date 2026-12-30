# Changelog

[Releases](https://github.com/c0dx-dev/ask-ai/releases)

## 0.3.1

### English

- Choose colors directly in the appearance builder or enter HEX, RGB or RGBA. All 12 color settings support opacity.
- Set two or three colors and an angle for button, hover, question field and menu backgrounds. Preview changes and save them in reusable styles.
- Reduced the size of the information icon next to the external chat notice.

### Русский

- В конструкторе оформления появилась встроенная палитра с вводом HEX, RGB и RGBA. Для всех 12 цветов можно настроить прозрачность.
- Для фона кнопок, в том числе при наведении, поля вопроса и меню доступны градиенты из двух или трёх цветов с выбором угла. Изменения видны в предпросмотре и сохраняются в пользовательских стилях.
- Уменьшен значок подробностей рядом с пояснением о переходе в чат.

## 0.3.0

### English

- Added Grok alongside ChatGPT and Alice AI. When upgrading from 0.2.0 with saved settings, enable Grok manually. It may ask visitors to confirm the message and sign in.
- Added editable Article, Service and Product templates. Preview each one before replacing a prompt. Saved questions stay unchanged on update.
- Prompts can now use `[title]` with `[domain]` or `[site_url]` instead of a direct page link or excerpt. The plugin inserts the values so the visitor can ask the AI service to locate the page.
- Added an editable notice about external services and sign-in, with details available on hover, tap or keyboard focus. Set the text site-wide or per widget.
- Expanded the built-in guide in English and Russian. Long link warnings now identify the affected services and estimated URL lengths without blocking saves.

### Русский

- К ChatGPT и Алисе AI добавлен Grok. При обновлении с 0.2.0 на сайте с сохранёнными настройками его нужно включить вручную. Grok может попросить подтвердить отправку и войти в аккаунт.
- Добавлены редактируемые шаблоны «Статья», «Услуга» и «Товар». Перед заменой запроса можно посмотреть текст. При обновлении сохранённые вопросы остаются без изменений.
- Вместо прямой ссылки или отрывка можно указать `[title]` вместе с `[domain]` или `[site_url]`. Плагин подставит эти данные в запрос, чтобы посетитель мог попросить ИИ найти материал.
- В конструкторе можно изменить подпись о переходе во внешний сервис и возможной авторизации для всего сайта или отдельного виджета. Подробности открываются при наведении, касании или переходе к значку с клавиатуры.
- Расширена встроенная справка на русском и английском языках. Предупреждение о длинной ссылке теперь показывает сервис и расчётную длину адреса. Оно не мешает сохранить настройки.

## 0.2.0

### English

- Let visitors choose a preset question, type their own or do both. Use `[question]` to place their text in a service-specific prompt.
- Choose light or dark styles in the appearance builder, save custom styles and preview inline or floating widgets. Compact inputs include a send icon.
- Existing shortcode keys keep working. New snippets use readable aliases.
- Settings now include a cache reminder after saving and optional data removal on uninstall. Deactivation preserves settings.

- Reuse shared text and site fields in questions. Choose separate templates for each service. Saved Alice AI templates are preserved. Missing values hide only affected questions for the relevant service.
- Override widget display on individual posts and pages. Find the Edit action directly in the widget list and see which widget uses each content type.
- Manage Ask AI from the main menu or the Settings link on the Plugins screen. Save without reloading the editor.
- Preview desktop and phone layouts, duplicate or delete widgets, and select multiple public content types per automatic widget.
- New installations start with display off. Existing saved configurations retain their visibility and questions.

### Русский

- Посетитель может выбрать готовый вопрос или написать свой. Оба режима можно включить одновременно. В шаблоне запроса место для текста посетителя задаёт `[question]`.
- В конструкторе оформления доступны светлые и тёмные стили, сохранение своего оформления и предпросмотр обычных и плавающих виджетов. В компактном поле появилась кнопка со значком отправки.
- В новых шорткодах используются короткие имена виджетов. Старые шорткоды продолжают работать.
- После сохранения появляется подсказка о кеше. При удалении плагина можно очистить его данные. Деактивация сохраняет настройки.

- Добавлены общие вставки и отдельные шаблоны для каждого ИИ-сервиса. Сохранённые шаблоны Алисы AI продолжают работать. Можно передать вручную заполненный отрывок вместо ссылки. При нехватке данных скрывается только соответствующий вопрос для конкретного сервиса.
- Показ виджета можно настроить для отдельного материала. В списке виджетов появилась ссылка «Редактировать», а у типов материалов указано, какой виджет выводится автоматически.
- Настройки Ask AI доступны из основного меню и списка плагинов. Сохранение работает без перезагрузки редактора.
- Добавлены предпросмотр для компьютера и телефона, дублирование и удаление виджетов, автовывод на нескольких публичных типах материалов.
- На новой установке показ отключён. Ранее сохранённые настройки показа и вопросы сохраняются.

## 0.1.0

### English

- Open ChatGPT or Alice AI with a predefined question and a link to the current public page.
- Create widgets, edit question templates, reorder services and questions, and try the widget in a local preview.
- Place widgets with a shortcode or PHP, insert them before or after content, or pin them to a corner of the screen. Automatic placement is off by default.
- The widget and settings use Russian for Russian, Belarusian and Kazakh sites and English otherwise. Changing the site language preserves saved questions.
- Check GitHub Releases for updates from WordPress.

### Русский

- Переход в ChatGPT или Алису AI с готовым вопросом и ссылкой на текущую публичную страницу.
- Создание виджетов, редактирование шаблонов, настройка порядка сервисов и вопросов, локальный предпросмотр.
- Вставка шорткодом или через PHP, вывод до или после содержимого, закрепление в углу экрана. Автоматическое размещение по умолчанию отключено.
- Русский интерфейс для сайтов на русском, белорусском и казахском языках, английский для остальных. При смене языка сайта сохранённые вопросы остаются без изменений.
- Проверка обновлений из GitHub Releases в WordPress.
