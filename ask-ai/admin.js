(() => {

    'use strict';
    const root = document.querySelector('.c0dx-ask-ai-admin');
    if (!root) return;
    const get = id => document.getElementById('c0dx-ask-ai-' + id);
    const t = (en, ru) => root.lang === 'ru' ? ru : en;
    const config = JSON.parse(root.dataset.config);
    const {types, examples, endpoint, nonce} = config;
    const label = root.c0dxAskAiLabel;
    const own = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);
    const typeLabel = k => own(types, k) ? types[k] : k + t(' (unavailable)', ' (недоступно)');
    const corners = [t('Bottom right','Снизу справа'),t('Bottom left','Снизу слева'),t('Top right','Сверху справа'),t('Top left','Сверху слева')];
    const esc = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
    const checked = yes => yes ? ' checked' : '';
    const disabled = yes => yes ? ' disabled' : '';
    const clone = obj => JSON.parse(JSON.stringify(obj));
    let [widgets, providers, enabled, inserts] = config.settings;
    function normalize(data) {
        for(const w of data[0])if(w.design)w.design={...w.design};
        return {common:{...data[4]?.common},styles:(data[4]?.styles||[]).map(v=>({name:v.name,values:{...v.values}}))};
    }
    let appearance=normalize(config.settings);
    let current = widgets[0], busy = false;
    const purge = get('purge');
    purge.checked = config.settings[5] === true;
    purge.onchange = () => message();
    const snapshot = () => JSON.stringify([widgets, providers, enabled, inserts, appearance, purge.checked]);
    let saved = snapshot();
    const selected = () => providers.filter(p => p[1]).map(p => p[0]);

    function message(text, error = false) {
        const dirty = saved !== snapshot();
        get('save').disabled = get('undo').disabled = busy || !dirty;
        get('save').textContent = busy ? t('Saving…','Сохранение…') : t('Save settings','Сохранить настройки');
        get('message').textContent = text || (dirty ? t('Unsaved changes','Есть несохранённые изменения') : '');
        const state = error ? 'error' : busy ? 'neutral' : dirty ? 'warning' : text ? 'success' : 'neutral';
        get('message').dataset.state = state;
    }

    function dialog(title, body, action, callback) {
        get('title').textContent = title;
        get('body').textContent = body;
        get('confirm').hidden = !action;
        get('confirm').textContent = action || '';
        get('confirm').onclick = () => { get('dialog').close(); callback(); };
        get('close').textContent = action ? t('Cancel','Отмена') : t('Close','Закрыть');
        get('dialog').showModal();
    }
    get('close').onclick = () => get('dialog').close();
    const guide=get('guide');
    get('guide-close').onclick=()=>guide.close();
    get('help').onclick=()=>{
        const content=get('guide-content');
        if(!content.children.length) {
            const section=(title,...paragraphs)=>{
                const details=document.createElement('details');
                const heading=document.createElement('summary');
                heading.textContent=title;
                details.append(heading);
                for(const text of paragraphs) {
                    const p=document.createElement('p');
                    p.textContent=text;
                    details.append(p);
                }
                details.open=!content.children.length;
                content.append(details);
            };
            section(t('Quick start','Первый запуск'),
                t('1. Select the AI services and arrange them in display order. Open a widget with Edit or create one.',
                  '1. Выберите ИИ-сервисы и расставьте их в нужном порядке. Нажмите «Редактировать» у виджета или создайте новый.'),
                t('2. Enable the widget, choose automatic placement and select the content types. Add a question and choose a template.',
                  '2. Включите виджет, выберите автоматическое размещение и отметьте типы материалов. Добавьте вопрос и выберите шаблон.'),
                t('3. Check the preview. Enable site-wide display, save and open a published page. Only the live widget opens an external chat.',
                  '3. Проверьте предпросмотр. Включите показ виджетов на сайте, сохраните настройки и откройте опубликованную страницу. Переход в чат работает только на сайте.'));
            section(t('How the widget works','Как работает виджет'),
                t('Ask AI prepares a request and opens the external chat selected by the visitor. The plugin does not provide AI access, process the request with an AI model or receive the answer.',
                  'Ask AI формирует запрос и открывает выбранный посетителем внешний чат. Плагин не предоставляет доступ к нейросетям, не обрабатывает запрос с помощью ИИ и не получает ответ.'),
                t('The service sets its own sign-in requirements, usage limits and subscription terms. It may be unable to read the page and its answers may contain errors.',
                  'Каждый сервис сам определяет, нужен ли вход в аккаунт или платная подписка и какие действуют лимиты. ИИ может не прочитать страницу или ошибиться в ответе.'),
                t('In the appearance builder, edit the notice and its details for the whole site or a single widget. Visitors can hover over the information icon, tap it or focus it with Tab. Escape closes the details.',
                  'В конструкторе оформления можно изменить подпись и подробности для всего сайта или отдельного виджета. Чтобы увидеть подробности, наведите указатель на значок «i», коснитесь его или перейдите к нему клавишей Tab. Клавиша Esc закроет подсказку.'));
            section(t('Where the widget appears','Размещение и исключения'),
                t('One automatic widget can cover several types. Each type accepts one active automatic widget. Choose before or after content, or a floating corner. In the post editor, choose a widget for that page or turn it off.',
                  'Один автоматический виджет можно назначить нескольким типам материалов. На каждый тип доступен один активный автоматический виджет. Выберите положение до или после текста либо угол для плавающего блока. В редакторе отдельной страницы можно назначить виджет или отключить показ.'),
                t('For manual placement, save the widget, then copy its shortcode into a Shortcode block or its PHP snippet into the theme template. Renaming the widget keeps the group key.',
                  'Для ручного размещения сохраните виджет. Скопируйте его шорткод в блок «Шорткод» или PHP-код в шаблон темы. При переименовании виджета ключ group сохранится.'));
            section(t('Questions and templates','Готовые вопросы и шаблоны'),
                t('Visitors see the question label. The chat receives the prompt. For example, label a button “Key points” and click Article above the prompt field. Review the text and confirm replacement. You can edit it before saving.',
                  'Посетитель видит название вопроса, а в чат передаётся текст запроса. Например, назовите вопрос «Что здесь главное?» и нажмите «Статья» над полем запроса. Проверьте текст и подтвердите замену. До сохранения его можно отредактировать.'),
                t('Choose Article, Service or Product by content, regardless of WordPress type. Product also works without WooCommerce. To change one service only, enable its separate prompt. Uncheck it to use the main prompt again.',
                  'Выбирайте «Статья», «Услуга» или «Товар» по содержанию. Статья может быть страницей WordPress, а товар — частью каталога без WooCommerce. Для отдельного ИИ включите его шаблон. Снимите галочку, чтобы вернуться к общему тексту.'));
            section(t('Placeholders and reusable text','Переменные и фрагменты'),
                t('Include [url] for the current page address or [excerpt] for the manually written excerpt. If the excerpt is empty, the option that needs it is hidden. The plugin does not extract the article body.',
                  'Укажите [url] для адреса материала или [excerpt] для отрывка, заполненного вручную. Если отрывка нет, вариант с ним скроется. Полный текст статьи плагин не извлекает.'),
                t('To search by title, pair [title] with [domain] or [site_url]. Example: Find “[title]” on [domain]. Summarize only that article. If unavailable, say so.',
                  'Для поиска по заголовку используйте [title] вместе с [domain] или [site_url]. Пример — «Найди на сайте [domain] статью „[title]“. Кратко перескажи только её. Если полный текст недоступен, сообщи об этом».'),
                t('[title] is the page title. [site_name], [site_url] and [domain] insert the site name, home address and domain.',
                  '[title] — заголовок материала. [site_name] — название сайта, [site_url] — адрес главной страницы, [domain] — домен.'),
                t('Save a reusable instruction with the key rules, then use it like this: Summarize “[title]” at [url]. [rules] The key is fixed after saving. Editing its value updates all prompts that use it.',
                  'Сохраните общую инструкцию с ключом rules. Пример запроса — «Перескажи статью „[title]“ по ссылке [url]. [rules]». После сохранения ключ менять нельзя. Новое значение подставится во все запросы с этим ключом.'));
            section(t('Visitor questions and privacy','Свой вопрос и конфиденциальность'),
                t('Allow visitor questions alone or alongside preset questions. Use [question] exactly once. Example: Answer this question using [url] — [question]. Set a length limit and select a fallback question if the field is optional.',
                  'Разрешите посетителю задать свой вопрос отдельно или вместе с готовыми вариантами. Используйте [question] ровно один раз. Пример — «Ответь по материалу [url] на вопрос посетителя — [question]». Задайте лимит символов. Для необязательного поля выберите запасной вопрос.'),
                t('The visitor’s text and substituted values travel in the external chat URL and may remain in browser history. Keep private data out of questions and inserts.',
                  'Текст посетителя и значения вставок передаются в адресе внешнего чата и могут остаться в истории браузера. Не включайте в вопросы и вставки конфиденциальные данные.'));
            section(t('Design and preview','Оформление и предпросмотр'),
                t('Start with a gallery style in the designer. Shared settings apply unless a widget overrides them. Save a custom style to reuse it. Check the phone view, dark background and scrolling. Preview controls do not change the site theme.',
                  'В конструкторе выберите стиль из галереи. Общие настройки действуют, пока вы не задали свои для виджета. Собственное оформление можно сохранить как стиль. Проверьте вид на смартфоне, тёмном фоне и при прокрутке. Переключатели предпросмотра не меняют тему сайта.'),
                t('In Advanced appearance, click a swatch or enter HEX, RGB or RGBA. Background gradients support two or three colors and an angle.',
                  'В расширенных настройках нажмите на образец цвета или введите HEX, RGB или RGBA. Для градиента фона выберите два или три цвета и угол наклона.'));
            section(t('Troubleshooting','Если что-то не работает'),
                t('No widget? Check both display switches, the page override, content type and selected services. If changes are missing, clear the site cache. If the theme skips automatic placement, try the shortcode.',
                  'Виджета нет? Проверьте общий показ, активность виджета, исключения страницы, тип материала и выбранные сервисы. Если видна старая версия, очистите кеш сайта. Если тема пропускает автоматическую вставку, попробуйте шорткод.'),
                t('Empty chat? Check whether the full question arrived and try a shorter prompt. Grok may ask for confirmation and sign-in. Even with the correct URL, a service may miss tabs or fail to read a page. Check its sources and compare the answer with the page.',
                  'Чат пуст? Проверьте, дошёл ли вопрос целиком, и попробуйте сократить запрос. Grok может попросить подтвердить отправку и войти в аккаунт. Даже получив верный адрес, ИИ может пропустить вкладки или не прочитать страницу. Сверьте источники и ответ с оригиналом.'));
            section(t('Updates and removal','Обновление и удаление'),
                t('Check for updates in settings and install via WordPress. Deactivation keeps settings. To erase site data, enable the deletion option and save before uninstalling.',
                  'Проверьте наличие обновлений в настройках и установите обновление через WordPress. При деактивации настройки сохраняются. Чтобы удалить данные плагина с этого сайта, включите очистку и сохраните настройки до удаления плагина.'));
        }
        guide.showModal();
    };

    function arrows(index, length, name) {
        return [-1,1].map(step => {
            const hint = (step < 0 ? t('Move up','Переместить выше') : t('Move down','Переместить ниже')) + ' · ' + name;
            return `<button class="button button-small" data-step="${step}" title="${esc(hint)}" aria-label="${esc(hint)}"${disabled(index+step < 0 || index+step >= length)}>${step < 0 ? '↑' : '↓'}</button>`;
        }).join(' ');
    }
    function move(items, index, step) {
        items.splice(index + step, 0, items.splice(index, 1)[0]);
    }
    function services() {
        get('services').innerHTML = providers.map(([id,on], i) => `<tr data-i="${i}">
            <td><label><input type="checkbox"${checked(on)}> ${root.c0dxAskAiIcon(id)} <strong>${label(id)}</strong></label></td>
            <td>${id === 'grok' ? t('Grok asks for confirmation and may require sign-in.','Grok попросит подтвердить отправку. Может потребоваться вход в аккаунт.') :
                id === 'alice' ? t('Alice may ask you to paste the page text.','Откроется чат Алисы. Она может попросить вставить текст страницы.') : t('ChatGPT opens with the prepared question.','Откроется ChatGPT с подготовленным вопросом.')}</td>
            <td>${arrows(i,providers.length,label(id))}</td></tr>`).join('');
    }
    get('services').onclick = e => {
        const b = e.target.closest('button,input');
        if (!b) return;
        const i = +b.closest('tr').dataset.i;
        if (b.type === 'checkbox') providers[i][1] = b.checked;
        else {
            const step = +b.dataset.step;
            move(providers,i,step);
            services();
            get('services').children[i+step].querySelector(`[data-step="${-step}"]`).focus();
        }
        refresh();
    };
    get('enabled').onchange = e => { enabled = e.target.checked; refresh(); };

    function placement(w) {
        const [mode,,,floating,,corner] = w.settings;
        const where = mode ? w.types.map(typeLabel).join(', ') || t('Select content types','Выберите типы материалов') : t('Manual','Вручную');
        const position = !mode ? t('At insertion point','В месте вставки') : mode === 1 ? t('Before content','Перед текстом') : t('After content','После текста');
        return where + ' · ' + (floating ? corners[corner] : position);
    }

    function catalog() {
        get('catalog').innerHTML = widgets.length ? `<table class="widefat striped"><thead><tr>
            <th>${t('Widget','Виджет')}</th><th>${t('Questions','Вопросов')}</th><th>${t('Placement','Размещение')}</th><th>${t('Enabled','Включён')}</th></tr></thead>
            <tbody>${widgets.map((w,i) => `<tr data-i="${i}" class="${current===w ? 'c0dx-ask-ai-selected' : ''}">
            <td><button class="button-link" data-edit><strong>${esc(w.name)||t('Untitled','Без названия')}</strong></button>
            <div><button class="button-link" data-edit>${t('Edit','Редактировать')}</button> ·
            <button class="button-link" data-copy>${t('Duplicate','Дублировать')}</button> ·
            <button class="button-link button-link-delete" data-remove>${t('Delete','Удалить')}</button></div></td>
            <td>${w.questions.length}</td><td>${esc(placement(w))}</td>
            <td><input aria-label="${t('Enable','Включить')} ${esc(w.name)}" type="checkbox"${checked(w.active)}></td></tr>`).join('')}</tbody></table>` : t('No widgets yet.','Виджетов пока нет.');
    }

    function append(source, name) {
        const widget = clone(source);
        delete widget.alias;
        widget.key = 'w-' + Array.from(crypto.getRandomValues(new Uint32Array(4)), n => n.toString(16)).join('');
        widget.name = name;
        let n = 1;
        while (widgets.some(w => w.name === widget.name)) widget.name = name + ' ' + (++n);
        widget.settings[0] = 0;
        widget.types = widget.types.filter(k => own(types,k));
        widget.active = false;
        widgets.push(widget);
        return widget;
    }
    get('new').onclick = () => {
        const w = append(examples[0],t('New widget','Новый виджет'));
        w.active = true;
        w.types = [];
        w.questions = [[t('What matters most?','Что здесь главное?'),t('Summarize [url]','Выдели главные мысли страницы [url]')]];
        select(w,true);
    };
    get('examples').onclick = () => select(examples.map(w => append(w,w.name))[0],true);
    get('catalog').onclick = e => {
        const b = e.target.closest('button,input');
        if (!b) return;
        const index = +b.closest('tr').dataset.i, w = widgets[index];
        if (b.type === 'checkbox') {
            w.active = b.checked;
            select(current);
            get('catalog').querySelectorAll('input')[index].focus();
        } else if (b.hasAttribute('data-edit')) select(w,true);
        else if (b.hasAttribute('data-copy')) select(append(w,w.name+t(' — copy',' — копия')),true);
        else dialog(t('Delete widget','Удалить виджет') + ' «' + w.name + '»?',
            t('After saving, its shortcode and PHP snippet will stop displaying buttons.','После сохранения шорткод и PHP-вставка этого виджета перестанут выводить кнопки.'),
            t('Delete widget','Удалить виджет'), () => {
                widgets.splice(index,1);
                select(w === current ? widgets[0] : current);
            });
    };


    function choice(key, title, labels, value) {
        return `<fieldset><legend>${title}</legend><div class="c0dx-ask-ai-line">${labels.map((text,i) =>
            `<label><input type="radio" name="c0dx-ask-ai-${key}" data-option="${key}" value="${i}"${checked(i===value)}> ${text}</label>`
        ).join('')}</div></fieldset>`;
    }
    function placementFields(w) {
        if (!w.settings[0]) {
            if(!w.alias && /^w-[a-f0-9]{12,}$/.test(w.key))
                return '<p class="description">'+t('Save the widget to generate a shortcode and PHP snippet from its name.','Сохраните виджет, чтобы получить шорткод и PHP-код с коротким именем группы.')+'</p>';
            const group=w.alias||w.key;
            const codes = [`[c0dx_ask_ai group="${group}"]`,`<?php if ( function_exists( 'c0dx_ask_ai_render' ) ) { echo c0dx_ask_ai_render( '${group}' ); } ?>`];
            return '<p class="description">'+t('The group stays the same when you rename the widget.','Имя группы в коде не изменится, если переименовать виджет.')+'</p>'+codes.map((code,i) => `<div class="c0dx-ask-ai-line"><strong>${i ? t('PHP for theme template','PHP для шаблона') : t('Shortcode for editor','Шорткод для редактора')}</strong>
                <button class="button button-small" data-snippet>${t('Copy','Копировать')}</button></div><code tabindex="0">${esc(code)}</code>`).join('');
        }
        const keys = new Set([...Object.keys(types), ...w.types]);
        return `<fieldset><legend>${t('Content types','Типы материалов')}</legend><div class="c0dx-ask-ai-types">
            ${Array.from(keys,k => {
                const owner = widgets.find(a => a!==w && a.active && a.settings[0] && a.types.includes(k));
                const used = w.types.includes(k);
                const hint = owner ? t('Automatic widget for this type: ','Автоматически показывается виджет «') +
                    esc(owner.name) + t('. To change it, remove this type from that widget first.', '». Чтобы заменить его, сначала снимите этот тип в его настройках.') : '';
                return `<label><span><input type="checkbox" data-type="${esc(k)}"${checked(used)}${disabled(!used && owner && w.active)}>
                    ${esc(typeLabel(k))}</span>${hint ? '<span class="description">'+hint+'</span>' : ''}</label>`;
            }).join('')}</div><p class="description">${t('Choose one or more types. Only one active automatic widget per type.','Выберите один или несколько типов. На каждый тип доступен один включённый автоматический виджет.')}</p></fieldset>`;
    }

    function positionFields(s) {
        if (!s[3]) return !s[0] ? '' : choice('position', t('Relative to main content','Относительно основного текста'),
            [t('Before content','Перед текстом'),t('After content','После текста')],s[0]-1) +
            `<p class="description">${t('Placement depends on the theme. Use manual placement if the template skips the content filter.','Положение зависит от темы. Если шаблон не выводит основной текст стандартным способом, используйте ручную вставку.')}</p>`;
        return `<fieldset><legend>${t('Screen corner and offsets','Угол окна и отступы от краёв')}</legend>
            <div class="c0dx-ask-ai-line"><div class="c0dx-ask-ai-corners">${[3,2,1,0].map(i =>
                `<button class="button" data-corner="${i}" aria-label="${corners[i]}" title="${corners[i]}" aria-pressed="${s[5]===i}">${'↘↙↗↖'[i]}</button>`).join('')}</div>
            <strong id="c0dx-ask-ai-corner">${corners[s[5]]}</strong></div><div class="c0dx-ask-ai-line">
            ${[6,7].map(i => `<label>${i===6 ? t('Horizontal, px','По горизонтали, px') : t('Vertical, px','По вертикали, px')}
                <input type="number" min="0" max="96" data-offset="${i}" value="${esc(s[i])}"></label>`).join('')}</div>
            <p class="description">0–96 px</p></fieldset>`;
    }


    const system = {
        url:t('Page URL','Адрес страницы'), title:t('Page title','Заголовок страницы'),
        site_name:t('Site name','Название сайта'), site_url:t('Site URL','Адрес сайта'),
        domain:t('Domain','Домен'), excerpt:t('Manual excerpt','Отрывок вручную')
    };
    const reserved = key => own(system,key) || key === 'lang';
    const library = get('inserts');
    const custom = key => inserts.find(item => item.key === key);
    const expand = (value, depth = 0) => {
        let result = '';
        for (const piece of value.split(/(\[[a-z][a-z0-9_]*\])/)) {
            const key = piece.slice(1,-1);
            if (/^\[[a-z][a-z0-9_]*\]$/.test(piece) && !reserved(key)) {
                if (depth >= 2 || !custom(key)) throw Error(piece);
                result += expand(custom(key).value,depth+1);
            } else {
                if (/[\[\]]/.test(piece) && !/^\[[a-z][a-z0-9_]*\]$/.test(piece)) throw Error(piece);
                result += piece;
            }
            if (result.length > 65536) throw Error('length');
        }
        return result;
    };
    const hasSource = text => /\[(url|excerpt)\]/.test(text) ||
        (text.includes('[title]') && /\[(site_url|domain)\]/.test(text));
    const sourceHint = t('Include [url], [excerpt], or [title] with [domain] or [site_url].',
        'Добавьте [url], [excerpt] или сочетание [title] с [domain] либо [site_url].');
    function usage(key) {
        if (!key) return [];
        const token = `[${key}]`, links = [];
        const parents = inserts.filter(row => row.value.includes(token));
        for (const parent of parents) links.push(`[${parent.key}]`);
        for (const w of widgets) for (const [name,base,variants={}] of [...w.questions,...Object.values(w.input?.templates||{}).map(v=>[t('Visitor question','Свой вопрос'),v.text])]) {
            const queries = [base,...Object.values(variants).map(v=>v.text)];
            if (queries.some(q => q.includes(token) || parents.some(row => q.includes(`[${row.key}]`))))
                links.push(w.name+' → '+name);
        }
        return links;
    }
    function syncLibrary() {
        get('library-title').textContent = t('Inserts','Вставки') + ' · ' + t('Custom','Пользовательские') + ' (' + inserts.length + ')';
        library.querySelectorAll('[data-insert]').forEach((row,i) => {
            const item = inserts[i], used = usage(item.key);
            const keyField = row.querySelector('[data-prop="key"]');
            const help = get('key-help-'+i);
            help.textContent = keyField.readOnly
                ? t(`Use [${item.key}] in prompts. You can edit the name and text, but the saved key cannot be changed.`,`В запросах используйте [${item.key}]. После сохранения ключ изменить нельзя. Название и текст можно редактировать.`)
                : t('Enter company_name without brackets to use [company_name] in prompts. Start with a lowercase Latin letter. Use a–z, digits and underscores. You cannot change the key after saving.','Введите ключ без скобок, например company_name. В запросе он будет выглядеть как [company_name]. Первая буква — строчная латинская. Далее допустимы a–z, цифры и знак подчёркивания. После сохранения ключ изменить нельзя.');
            row.querySelector('summary').textContent = (item.name || t('New insert','Новая вставка')) + (item.key ? `  [${item.key}]` : '');
            row.querySelector('small').textContent = used.length ? t('Used in: ','Используется в → ')+used.join(', ') : t('Not used yet','Пока не используется');
            row.querySelector('[data-remove]').disabled = used.length > 0 && !inserts.some((a,j)=>j!==i && a.key===item.key) && !item.value.includes('['+item.key+']');
        });
        root.querySelectorAll('[data-picker]').forEach(node => {
            const idx = node.closest('[data-insert]')?.dataset.insert;
            node.innerHTML = `<option value="">${t('Insert…','Вставить…')}</option>` +
                Object.entries(system).map(([k,v])=>`<option value="[${k}]">${v} [${k}]</option>`).join('') +
                inserts.map(({key,name},i) => key && String(i)!==idx && !reserved(key) && /^[a-z][a-z0-9_]{0,63}$/.test(key)
                    ? `<option value="[${key}]">${esc(name)} [${key}]</option>` : '').join('');
        });
    }
    const picker = () => `<select data-picker aria-label="${t('Insert a field or shared text','Вставить переменную или общий текст')}"></select>`;
    function renderLibrary(index = -1) {
        library.innerHTML = `<p>${t('Use public text only. Visitors and the selected service can read inserted values.','Используйте только публичные данные. Текст вставки увидят посетитель и выбранный ИИ-сервис.')}</p>
            <div class="c0dx-ask-ai-tokens">${Object.entries(system).map(([k,v])=>`<span><code>[${k}]</code> ${v}</span>`).join('')}</div>
            <h3>${t('My inserts','Мои вставки')}</h3>
            <p>${t('Save a value or a shared instruction. One insert may include another if that second insert uses only built-in fields.','Сохраните значение или целую инструкцию. Во вставку можно включить другую, если вторая содержит только текст и системные переменные.')}</p>
            ${inserts.map((item,i)=>`<details data-insert="${i}"${i===index?' open':''}><summary></summary><div>
                <div class="c0dx-ask-ai-pair">
                <label>${t('Name','Название')}<input type="text" data-prop="name" value="${esc(item.name)}"></label>
                <div><label>${t('Insert key','Ключ вставки')}<input type="text" maxlength="64" data-prop="key" aria-describedby="c0dx-ask-ai-key-help-${i}" placeholder="company_name" value="${esc(item.key)}"${JSON.parse(saved)[3].some(x=>x.key===item.key)?' readonly':''}></label>
                <p class="description" id="c0dx-ask-ai-key-help-${i}"></p></div></div>
                <label>${t('Value or text','Значение или текст')}<textarea data-prop="value" rows="3">${esc(item.value)}</textarea></label>
                <div class="c0dx-ask-ai-line">${picker()}<button class="button-link" data-duplicate>${t('Duplicate','Дублировать')}</button>
                <button class="button-link button-link-delete" data-remove>${t('Delete','Удалить')}</button></div><small></small>
            </div></details>`).join('')}
            <button class="button" data-new>${t('Add insert','Добавить вставку')}</button>`;
        syncLibrary();
    }
    library.oninput = e => {
        const prop = e.target.dataset.prop;
        if (!prop) return;
        inserts[e.target.closest('details').dataset.insert][prop] = e.target.value;
        refresh();
    };
    library.onclick = e => {
        const b = e.target.closest('button');
        if (!b) return;
        const i = b.closest('[data-insert]')?.dataset.insert;
        if (b.hasAttribute('data-remove')) {
            if (b.disabled) return;
            dialog(t('Delete insert?','Удалить вставку?'),inserts[i].name,t('Delete','Удалить'),()=>{
                inserts.splice(+i,1);
                renderLibrary();
                message();
            });
            return;
        }
        const item = b.hasAttribute('data-duplicate') ? {...inserts[i],key:'',name:inserts[i].name+t(' — copy',' — копия')} : {key:'',name:'',value:''};
        inserts.push(item);
        renderLibrary(inserts.length-1);
        library.querySelector('details[open] input').focus();
        message();
    };
    root.addEventListener('change',e=>{
        const el = e.target;
        if (!el.matches('[data-picker]') || !el.value) return;
        const field = el.closest('[data-insert], [data-prompt]').querySelector('textarea');
        field.setRangeText(el.value,field.selectionStart,field.selectionEnd,'end');
        el.value = '';
        field.focus();
        field.dispatchEvent(new Event('input',{bubbles:true}));
    });
    function libraryError(i, prop, text) {
        get('library').open = true;
        return invalid(null,`[data-insert="${i}"] [data-prop="${prop}"]`,text);
    }
    function checkLibrary() {
        const keys = new Set();
        for (const [i,row] of inserts.entries()) {
            if (!row.name.trim()) return libraryError(i,'name',t('Name the insert','Укажите название вставки'));
            if (!/^[a-z][a-z0-9_]{0,63}$/.test(row.key) || reserved(row.key) || keys.has(row.key))
                return libraryError(i,'key',t('Choose a unique key using a–z, digits and _.','Укажите уникальный ключ из a–z, цифр и _.'));
            keys.add(row.key);
            if (!row.value.trim()) return libraryError(i,'value',t('Enter the insert text','Заполните текст вставки'));
            try { expand(row.value,1); }
            catch { return libraryError(i,'value',t('Check unknown keys, cycles and nesting.','Проверьте ключи, циклы и вложенность вставок.')); }
        }
        return true;
    }
    // Store the editable text, so future preset changes cannot overwrite saved prompts.
    const presets = [
        [t('Article','Статья'),
            t('Read the article “[title]” at [url].','Прочитай статью «[title]» по ссылке [url].'),
            t('Summarize it in plain language. Highlight key points, important facts and practical advice, if any. Preserve important dates, figures and limitations. Avoid repetition and generalities.',
              'Кратко изложи её содержание простыми словами. Выдели основные тезисы, важные факты и практические рекомендации, если они есть. Сохрани значимые даты, цифры и ограничения. Избегай повторений и общих фраз.')],
        [t('Service','Услуга'),
            t('Read the description of the service “[title]” at [url].','Изучи описание услуги «[title]» по ссылке [url].'),
            t('Explain in plain language what the service does, who it is for and what problem it solves. List what is included, prices, time frames and terms where published. Separate facts from advertising claims.',
              'Объясни простыми словами, в чём заключается услуга, кому она подходит и какую задачу решает. Перечисли, что входит в услугу, укажи стоимость, сроки и условия оказания, если они опубликованы. Отделяй конкретную информацию от рекламных утверждений.')],
        [t('Product','Товар'),
            t('Read the product page for “[title]” at [url], including accessible tabs, tables and specifications.',
              'Изучи карточку товара «[title]» по ссылке [url], включая доступные вкладки, таблицы и разделы характеристик.'),
            t('Briefly explain the intended use, key specifications, package contents and usage details. Include price and availability if published. Preserve exact values and units.',
              'Кратко расскажи о назначении товара, основных характеристиках, комплектации и особенностях использования. Укажи цену и наличие, если они опубликованы. Сохрани точные технические значения и единицы измерения.')]
    ];
    function presetText(i, visitor) {
        const [,source,task]=presets[i];
        return [source, visitor ? t('Answer this question: [question]','Ответь на вопрос: [question]') : task,
            t('Use only information from this page. Do not invent missing details. Mention any page or section you could not read.',
              'Используй только сведения с указанной страницы. Не додумывай отсутствующие данные. Если страница или отдельные разделы недоступны для чтения, сообщи об этом.')
        ].join('\n');
    }
    function presetButtons() {
        const title = t('Ready-made prompts','Готовые шаблоны');
        return `<div class="c0dx-ask-ai-presets" role="group" aria-label="${title}">
            <strong>${title}</strong>
            ${presets.map(([name],i)=>`<button type="button" class="button button-small" data-preset="${i}" aria-haspopup="dialog">${name}</button>`).join('')}
        </div>`;
    }
    function previewPreset(button) {
        const field=button.closest('[data-prompt]').querySelector('textarea');
        const i=Number(button.dataset.preset);
        const visitor=field.hasAttribute('data-template');
        const text=presetText(i,visitor);
        dialog(presets[i][0],text,
            t('Replace prompt','Заменить текст запроса'),()=>{
                field.value=text;
                field.dispatchEvent(new Event('input',{bubbles:true}));
                field.focus();
            });
    }
    function promptField(value, variant) {
        return `<div data-prompt="${variant}">${presetButtons()}
            <label>${variant ? t('Prompt for ','Шаблон запроса · ')+label(variant) : t('Prompt template','Шаблон запроса')}
            <textarea rows="${variant ? 2 : 3}" data-field="${variant||1}">${esc(value)}</textarea></label>
            <div class="c0dx-ask-ai-line">${picker()}
                ${['url','title','excerpt'].map(k=>`<button class="button button-small" data-token="[${k}]">[${k}]</button>`).join('')}
            </div></div>`;
    }

    function providerFields(variants) {
        return `<fieldset class="c0dx-ask-ai-variants">
            <legend>${t('Service-specific prompts','Отдельные запросы для ИИ')}</legend>
            <p class="description">${t('Unchecked services use the main prompt. Unchecking keeps the separate text for later.','Без галочки сервис использует основной шаблон. Если снять галочку, отдельный текст сохранится на будущее.')}</p>
            ${providers.map(([id])=>{
                const v = variants[id];
                return `<div class="c0dx-ask-ai-provider">
                    <label><input type="checkbox" data-service="${id}"${checked(v?.enabled)}> ${label(id)}</label>
                    <div data-variant="${id}"${v?.enabled?'':' hidden'}>${promptField(v?.text||'',id)}
                    <p class="description">${t('This text replaces the main prompt for this service only.','Для этого сервиса текст целиком заменит основной запрос.')}</p></div>
                    <button class="button-link button-link-delete" data-clear="${id}"${!v?.text||v.enabled?' hidden':''}>${t('Delete saved template','Удалить сохранённый шаблон')}</button>
                </div>`;
            }).join('')}
        </fieldset>`;
    }
    function questionFields(w, index) {
        const many = w.questions.length > 1;
        return `<div class="c0dx-ask-ai-line"><h3>${t('Questions','Вопросы')}</h3>
            <button class="button" id="c0dx-ask-ai-add">${t('Add question','Добавить вопрос')}</button></div>
            <p>${many ? t('Visitors choose a service first, then a question. With one service, questions appear immediately.','Посетитель выбирает сервис, затем вопрос. Если сервис один, вопросы видны сразу.') : t('The service button opens the chat directly.','При одном вопросе кнопка сервиса сразу открывает чат.')}</p>
            <div id="c0dx-ask-ai-items">${w.questions.map(([name,query,variants={}],i) =>
            `<details data-q="${i}"${index===i?' open':''}><summary>${i+1}. ${esc(name)}</summary><div>
                <label>${t('Question label','Название вопроса')}<input type="text" value="${esc(name)}"></label>
                ${promptField(query,0)}
                <p class="description">${sourceHint} ${t('Only a manually written excerpt is used. If a required value is missing, the question is hidden for that service.','Берётся только заполненное поле «Отрывок». Если нужных данных нет, вопрос для этого сервиса скроется.')}</p>
                ${providerFields(variants)}
                <small data-length></small>
                <div class="c0dx-ask-ai-line">${arrows(i,w.questions.length,t('question ','вопрос ')+(i+1))}
                    <button class="button-link" data-duplicate>${t('Duplicate','Дублировать')}</button>
                    <button class="button-link button-link-delete" data-delete${disabled(!many)}>${t('Delete','Удалить')}</button>
                </div></div></details>`).join('')}</div>
            <p class="c0dx-ask-ai-note">${t('Check how the selected AI services answer questions about your pages. They may miss information, make mistakes or suggest other sources, including competitors. Visitors can see the prompt. Use public data only.','Проверьте, как выбранные ИИ-сервисы отвечают на вопросы по вашим страницам. Они могут пропустить часть материала, ошибиться или предложить другие источники, в том числе сайты конкурентов. Посетитель увидит текст запроса. Используйте только публичные данные.')}</p>
            <a href="#c0dx-ask-ai-screen">${t('Go to preview','К предпросмотру')} ↓</a>`;
    }

    function defaultInput() {
        return {mode:'preset',limit:400,required:true,multi:false,placeholder:'',fallback:0,
            templates:{default:{enabled:true,text:t('[question]\nUse this page: [url]','[question]\nИспользуй информацию со страницы [url]')}}};
    }
    const modes=['preset','own','both'];
    function visitorTemplate(id,v){
        const title=id==='default'?t('Main template','Общий шаблон'):t('Prompt for ','Шаблон запроса · ')+label(id);
        return `<div data-prompt="visitor-${id}">${presetButtons()}<label>${title}
            <textarea rows="3" data-template="${id}">${esc(v?.text||'')}</textarea></label>
            <div class="c0dx-ask-ai-line">${picker()}
            ${['question','url','title','excerpt'].map(k=>`<button type="button" class="button button-small" data-token="[${k}]">[${k}]</button>`).join('')}</div></div>`;
    }
    function inputFields(w){
        const f=w.input||defaultInput();
        const option=(key,title)=>'<label><input type="checkbox" data-free="'+key+'"'+checked(f[key])+'> '+title+'</label>';
        return `<h3>${t('Question mode','Режим вопросов')}</h3>
        <select data-free="mode" aria-label="${t('Question mode','Режим вопросов')}">
        ${[t('Preset questions','Готовые вопросы'),t('Visitor question','Свой вопрос'),t('Both','Оба варианта')].map((s,i)=>'<option value="'+modes[i]+'" '+(f.mode===modes[i]?'selected':'')+'>'+s+'</option>').join('')}</select>
        <div ${f.mode==='preset'?'hidden':''}>
        <p>${t('Visitor text is included in the external URL and may remain in history. Do not request confidential data.','Текст вопроса попадёт в адрес внешнего сервиса и может остаться в истории. Не запрашивайте конфиденциальные данные.')}</p>
        <label>${t('Placeholder','Подсказка в поле')}<input type="text" data-free="placeholder" value="${esc(f.placeholder)}"></label>
        <label>${t('Character limit (1–2000)','Максимум символов (1–2000)')} <input type="number" min="1" max="2000" data-free="limit" value="${esc(f.limit)}"></label>
        <div class="c0dx-ask-ai-line">${option('multi',t('Multiline','Несколько строк'))}${option('required',t('Required','Обязательное поле'))}</div>
        <label ${f.required?'hidden':''}>${t('If empty, use','При пустом поле использовать')}
        <select data-free="fallback"><option value="-1">${t('Choose a question','Выберите вопрос')}</option>${w.questions.map(([name],i)=>'<option value="'+i+'" '+(f.fallback===i?'selected':'')+'>'+esc(name)+'</option>').join('')}</select></label>
        <p class="description">${t('The exact text the visitor types replaces [question]. For example, “How much does delivery cost?” becomes part of the prompt. Insert [question] once.','Вместо [question] в запрос попадёт текст посетителя, например «Сколько стоит доставка?». Вставьте [question] один раз.')} ${sourceHint}</p>
        ${visitorTemplate('default',f.templates.default)}
        <fieldset class="c0dx-ask-ai-variants"><legend>${t('Service-specific prompts','Отдельные запросы для ИИ')}</legend>
        <p class="description">${t('Unchecked services use the main prompt. Unchecking keeps the separate text for later.','Без галочки сервис использует общий шаблон. Если снять галочку, отдельный текст сохранится на будущее.')}</p>
        ${providers.map(([id])=>{
            const v=f.templates[id];
            return `<div class="c0dx-ask-ai-provider">
            <label><input type="checkbox" data-custom="${id}"${checked(v?.enabled)}> ${label(id)}</label>
            <div data-variant="${id}"${v?.enabled?'':' hidden'}>${visitorTemplate(id,v)}</div>
            <button type="button" class="button-link button-link-delete" data-remove-template="${id}"${!v?.text||v.enabled?' hidden':''}>${t('Delete saved template','Удалить сохранённый шаблон')}</button></div>`;
        }).join('')}</fieldset></div>`;
    }
    function previewInput(w){
        const f=w.input;
        if(!f || f.mode==='preset')return null;
        const parts={},backup={};
        for(const id of selected()){
            const v=f.templates[id];
            const text=(v?.enabled?v:f.templates.default).text;
            parts[id]=text.split('[question]');
            if(parts[id].length!==2)parts[id]=['',''];
            const q=w.questions[f.fallback];
            if(q)backup[id]=q[2]?.[id]?.enabled?q[2][id].text:q[1];
        }
        return {...f,parts,backup};
    }
    function inputError(w){
        const f=w.input;
        if(!f)return true;
        if(!Number.isInteger(f.limit)||f.limit<1||f.limit>2000)
            return invalid(w,'[data-free="limit"]',t('Set a limit of 1–2000.','Задайте лимит от 1 до 2000.'));
        if(!w.questions[f.fallback])return invalid(w,'[data-free="fallback"]',t('Choose a fallback.','Выберите запасной вопрос.'));
        for(const [id,v] of Object.entries(f.templates)){
            try{
                const parts=v.text.split('[question]');
                if(parts.length===2 && hasSource(parts.map(s=>expand(s)).join(' ')))continue;
            }catch{}
            return invalid(w,'[data-template="'+id+'"]',t('Use [question] once and check the inserts.','Используйте [question] один раз и проверьте вставки.')+' '+sourceHint);
        }
        return true;
    }
    const designer=get('designer'), general=get('general'), tabs=get('tabs');
    const words={
        style:t('Style','Стиль'),layout:t('Layout','Представление'),theme:t('Theme','Цветовая схема'),
        heading:t('Heading position','Положение заголовка'),align:t('Alignment','Выравнивание'),
        size:t('Button size','Размер кнопок'),radius:t('Corner radius','Скругление'),icon:t('Icon size','Размер значка'),
        gap:t('Spacing','Интервал'),margin:t('Vertical margin','Отступ по вертикали'),
        names:t('Service names','Названия сервисов'),colors:t('Brand logos','Цветные логотипы'),
        order:t('Questions in a row','Вопросы в строку'),hintText:t('Notice text','Текст подписи'),hintDetails:t('Details under the info icon','Подробности по значку «i»'),
        hint:t('Show external chat notice','Показывать подпись о внешнем чате'),
        launcher:t('Floating button','Плавающая кнопка'),inputStyle:t('Visitor input','Поле своего вопроса'),
        sticky:t('Show floating shortcut after scrolling past the widget','Плавающая кнопка после прокрутки виджета'),
        stack:t('Logos on menu button','Логотипы на кнопке меню'),end:t('Align menu to right edge','Меню по правому краю'),
        hideNames:t('Hide names on phones','Скрыть названия на смартфонах'),mobile:t('Mobile display','На смартфоне'),
        font:t('Font','Шрифт'),fontSize:t('Font size','Размер шрифта'),layer:t('Menu z-index','Слой меню'),
        shadow:t('Shadow','Тень'),menuShadow:t('Menu shadow','Тень меню'),menuRadius:t('Menu radius','Скругление меню'),
        duration:t('Transition, ms','Переход, мс'),bg:t('Background','Фон'),fg:t('Text','Текст'),border:t('Border','Рамка'),
        hover:t('Hover background','Фон при наведении'),hoverText:t('Hover text','Текст при наведении'),
        focus:t('Focus ring','Контур фокуса'),label:t('Heading and notice','Заголовок и пояснение'),
        inputBg:t('Field background','Фон поля'),inputText:t('Field text','Текст поля'),
        menuBg:t('Menu background','Фон меню'),menuText:t('Menu text','Текст меню'),menuBorder:t('Menu border','Рамка меню')
    };
    const options={
        launcher:[t('Text','С текстом'),t('Round icon','Круглый значок')],
        inputStyle:[t('Standard','Обычное'),t('Compact bar','Компактная строка')],
        style:['Soft','Outline','Solid','Ghost','Brand'],
        theme:[t('Light','Светлая'),t('Dark','Тёмная')],
        layout:[t('Inline','В строку'),t('Framed','В рамке'),t('Menu','Выпадающее меню')],
        heading:[t('Left','Слева'),t('Above','Сверху'),t('Right','Справа'),t('Below','Снизу'),t('Hidden','Скрыть')],
        align:[t('Left','Слева'),t('Center','По центру'),t('Right','Справа')],
        mobile:[t('Same as desktop','Как на компьютере'),t('Inline only','Только в тексте'),t('Hidden','Скрыть')],
        font:[t('Inherit','Как на сайте'),'Arial','Georgia',t('Monospace','Моноширинный')]
    };
    const defaults={launcher:'text',inputStyle:'standard',layout:'inline',style:'outline',theme:'light',heading:'left',align:'start',size:38,radius:50,icon:20,
        gap:8,margin:12,colors:true,stack:true,hint:true,mobile:'same',layer:100,fontSize:14,menuRadius:12,duration:150,menuShadow:1};
    const effective=w=>({...appearance.common,...w?.design});
    const designFor=w=>({...defaults,names:!!w?.settings[1],order:!!w?.settings[2],...effective(w)});
    let target=null, phone=false, dark=false, galleryItems=[], sampleWidget=null;
    const fieldHtml=(key,values,changes)=>{
        const rule=config.schema[key],v=values[key]??(rule==='color'?'#2271b1':0);
        const attr='data-look="'+key+'" aria-label="'+words[key]+'"';
        let control;
        if(rule===true)control='<input type="checkbox" '+attr+checked(v)+'>';
        else if(rule==='text'){
            const limit=key==='hintText'?300:1200;
            control='<textarea '+attr+' maxlength="'+limit+'" rows="'+(limit===300?3:5)+'" placeholder="'+
                esc(root.c0dxAskAiNotice[key])+'">'+esc(values[key]??root.c0dxAskAiNotice[key])+'</textarea>';
        }
        else if(rule==='color'){
            const id='c0dx-ask-ai-paint-'+key;
            return '<div class="c0dx-ask-ai-setting"><label for="'+id+'">'+words[key]+'</label>'+
                '<input type="hidden" id="'+id+'" '+attr+' value="'+esc(v)+'">'+
                '<button type="button" class="button-link" data-inherit="'+key+'" '+(!own(changes,key)?'hidden':'')+'>'+
                (target?t('Inherit','Как у всех'):t('Reset','Сбросить'))+'</button></div>';
        }
        else if(options[key])control='<select '+attr+'>'+options[key].map((s,i)=>'<option value="'+rule[i]+'" '+(v===rule[i]?'selected':'')+'>'+s+'</option>').join('')+'</select>';
        else if(key==='shadow'||key==='menuShadow')control='<select '+attr+'>'+[t('None','Нет'),t('Soft','Мягкая'),t('Strong','Выраженная')].map((s,i)=>'<option value="'+i+'" '+(v===i?'selected':'')+'>'+s+'</option>').join('')+'</select>';
        else control='<input type="number" '+attr+' min="'+rule[0]+'" max="'+rule[1]+'" value="'+esc(v)+'">';
        const reset=target?t('Inherit','Как у всех'):t('Reset','Сбросить');
        const notes={
            hint:t('The privacy warning for visitor questions stays visible.','Предупреждение о конфиденциальности для своего вопроса останется видимым.'),
            hintDetails:t('Hover or tap ⓘ in the preview. Empty fields use the default text.','Наведите указатель на ⓘ в предпросмотре или нажмите на значок. Пустое поле возвращает стандартный текст.'),
            launcher:t('Used in floating mode or after scrolling.','Для плавающего блока и кнопки после прокрутки.'),
            inputStyle:t('Applies when visitors can type a question.','Для режимов «Свой вопрос» и «Оба варианта».')
        };
        return '<div class="c0dx-ask-ai-setting"><label>'+words[key]+control+'</label><button type="button" class="button-link" data-inherit="'+key+'" '+(!own(changes,key)?'hidden':'')+'>'+reset+'</button>'+(notes[key]?'<span class="description">'+notes[key]+'</span>':'')+'</div>';
    };
    function openTab(editing,widget=null){
        target=widget;general.hidden=editing;designer.hidden=!editing;
        tabs.innerHTML=[t('Settings','Настройки'),t('Appearance builder','Конструктор оформления')].map((s,i)=>
            '<button class="nav-tab '+(!!i===editing?'nav-tab-active':'')+'" aria-pressed="'+(!!i===editing)+'">'+s+'</button>').join('');
        if(editing)drawDesign();
        else {disposeDesign();designer.replaceChildren();if(current)draw();refresh();}
    }
    tabs.onclick=e=>{if(e.target.matches('button'))openTab(e.target===tabs.lastElementChild)};
    const designButton=(key,title,on)=>'<button type="button" class="button" data-action="'+key+'"'+
        (on===undefined?'':' aria-pressed="'+on+'"')+'>'+title+'</button>';
    function disposeDesign(){
        designer.querySelectorAll('.c0dx-ask-ai').forEach(el=>el.c0dxDispose?.());
    }
    const paintLabels={
        colorHint:t('Enter HEX, RGB or RGBA.','Введите HEX, RGB или RGBA.'),
        invalidColor:t('Use #2271b1 or rgba(34,113,177,0.5).','Пример цвета — #2271b1 или rgba(34,113,177,0.5).'),
        pick:t('Choose color','Выбрать цвет'),solid:t('Solid','Один цвет'),gradient:t('Gradient','Градиент'),
        stop:t('Color','Цвет'),addStop:t('Add color','Добавить цвет'),dropStop:t('Remove middle color','Убрать средний цвет'),
        direction:t('Direction','Направление'),angle:t('Angle','Угол'),hue:t('Hue','Тон'),
        saturation:t('Saturation and brightness','Насыщенность и яркость'),opacity:t('Opacity','Непрозрачность')
    };
    function validPaint(){
        const bad=designer.querySelector('.c0dx-ask-ai-color-row input:invalid');
        if(!bad)return true;
        bad.closest('details').open=true;
        bad.reportValidity();
        return false;
    }
    function drawDesign(){
        disposeDesign();
        if(!widgets.includes(target))target=null;
        if(!widgets.includes(sampleWidget))sampleWidget=widgets[0];
        const values=designFor(target),changes=target?target.design||{}:appearance.common;
        const group=(title,keys,open=false)=>'<details '+(open?'open':'')+'><summary>'+title+'</summary>'+keys.map(k=>fieldHtml(k,values,changes)).join('')+
            (keys.includes('hint')?`<div data-notice-fields ${values.hint?'':'hidden'}>${fieldHtml('hintText',values,changes)}${fieldHtml('hintDetails',values,changes)}</div>`:'')+'</details>';
        const list=widgets.map((w,i)=>'<option value="'+i+'" '+(w===sampleWidget?'selected':'')+'>'+esc(w.name)+'</option>').join('');
        designer.innerHTML=`<div class="c0dx-ask-ai-line">${[null,...widgets].map((w,i)=>designButton('scope'+i,w?esc(w.name):t('Common appearance','Общее оформление'),w===target)).join('')}</div>
        <article class="c0dx-ask-ai-scope"><div class="c0dx-ask-ai-line">
        <h2>${target?esc(target.name):t('Common appearance','Общее оформление')}</h2>
        ${target?designButton('edit',t('Questions and placement','Вопросы и размещение')):''}
        ${designButton('reset',target?t('Use common appearance','Вернуть общее оформление'):t('Reset appearance','Вернуть исходный вид'))}
        <button type="button" class="button button-primary" data-action="gallery" aria-controls="c0dx-ask-ai-gallery">${t('Style gallery','Галерея стилей')} ↓</button></div>
        <p class="description">${target?t('Only modified fields override the common style. Reset any field to inherit it again.','Изменённые параметры действуют только для этого виджета. «Как у всех» вернёт общее значение поля.'):t('Applies to all widgets except fields customized individually.','Общее оформление действует на все виджеты, кроме параметров, заданных индивидуально.')}</p></article>
        <article class="c0dx-ask-ai-library"><div class="c0dx-ask-ai-line"><strong>${t('My styles','Мои стили')}</strong>
        <select data-styles aria-label="${t('My styles','Мои стили')}" ${appearance.styles.length?'':'disabled'}>${appearance.styles.map((s,i)=>'<option value="'+i+'">'+esc(s.name)+'</option>').join('')||'<option>'+t('No saved styles','Пока нет сохранённых стилей')+'</option>'}</select>
        ${appearance.styles.length?designButton('apply',t('Apply','Применить'))+designButton('delete',t('Delete','Удалить')):''}
        ${designButton('saveStyle',t('Save as style','Сохранить как стиль'))}</div></article>
        <dialog aria-labelledby="c0dx-ask-ai-save-title"><h2 id="c0dx-ask-ai-save-title">${t('Save appearance','Сохранить оформление')}</h2>
        <p>${t('Reuse this style on other widgets without changing questions or placement.','Стиль можно применить к другим виджетам. Вопросы и размещение сохранятся.')}</p>
        <label>${t('Style name','Название стиля')}<input data-style-name type="text" maxlength="60" required autocomplete="off"></label>
        <div class="c0dx-ask-ai-line">${designButton('cancelStyle',t('Cancel','Отмена'))}<button type="button" class="button button-primary" data-action="store">${t('Save','Сохранить')}</button></div></dialog>
        <div class="c0dx-ask-ai-studio"><div>
        ${group(t('Appearance','Оформление'),['layout','style','theme','launcher','inputStyle','size','radius','icon','colors','names','heading','align','order','hint'],true)}
        ${group(t('Spacing, menu and mobile','Отступы, меню и смартфоны'),['margin','gap','stack','end','hideNames','mobile','sticky'])}
        ${group(t('Advanced appearance','Расширенные настройки оформления'),['bg','fg','border','hover','hoverText','focus','label','inputBg','inputText','menuBg','menuText','menuBorder','layer','shadow','menuShadow','menuRadius','duration','font','fontSize'])}
        </div><aside><article><div class="c0dx-ask-ai-line"><strong>${t('Preview','Предпросмотр')}</strong>
        ${!target?'<select data-sample aria-label="'+t('Preview widget','Пример виджета')+'">'+list+'</select>':''}
        ${designButton('phone',t('Phone','Смартфон'),phone)}${designButton('dark',t('Dark page','Тёмная страница'),dark)}
        ${designButton('scroll',t('Scroll ↓','Прокрутить ↓'))}</div>
        <div id="c0dx-ask-ai-stage" tabindex="0"></div><p data-notice role="status"></p></article></aside></div>
        <article id="c0dx-ask-ai-gallery" tabindex="-1"></article>`;
        designer.querySelectorAll('input[type="hidden"][data-look]').forEach(source=>{
            window.c0dxAskAiPalette(source,source.dataset.look,paintLabels,()=>{
                source.dispatchEvent(new Event('input',{bubbles:true}));
            });
        });
        gallery();
        const nameInput=designer.querySelector('[data-style-name]');
        nameInput.oninput=()=>nameInput.setCustomValidity('');
        nameInput.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();designer.querySelector('[data-action="store"]').click();}};
        live();
    }
    function live(){
        const stage=get('stage'), w=target||sampleWidget, out=designer.querySelector('[data-notice]');
        stage.querySelector('.c0dx-ask-ai')?.c0dxDispose?.();
        stage.replaceChildren();
        stage.scrollTop=0;
        const scroll=designer.querySelector('[data-action="scroll"]');
        stage.onscroll=()=>{scroll.textContent=stage.scrollTop?t('Top ↑','Наверх ↑'):t('Scroll ↓','Прокрутить ↓');};
        stage.onscroll();
        stage.classList.toggle('c0dx-ask-ai-phone',phone);
        stage.style.background=dark?'#151d2b':'white';
        out.textContent=t('Preview only. No chat opens.','Предпросмотр без перехода в чат.');
        if(!w||!selected().length){out.textContent=t('Add a widget and select a service.','Добавьте виджет и выберите сервис.');return;}
        const block=document.createElement('div'), content=document.createElement('div');
        block.className='c0dx-ask-ai';content.className='c0dx-ask-ai-text';
        content.style.height='650px';
        stage.append(block,content);
        root.c0dxAskAiPreview(block,[selected(),w.settings,w.questions,root.lang,w.heading,target?effective(target):appearance.common,previewInput(w)],
            (id,i,text)=>{out.textContent=label(id)+' · '+(text??w.questions[i][0]);});
    }

    function gallery(){
        const box=get('gallery');
        box.replaceChildren();galleryItems=[];
        box.innerHTML='<div class="c0dx-ask-ai-line"><h2>'+t('Style gallery','Галерея стилей')+'</h2>'+designButton('back',t('Back to editor ↑','К редактору ↑'))+'</div>';
        const heading=document.createElement('p');
        heading.textContent=t('Choose an appearance. Questions and placement stay unchanged.','Выберите оформление. Вопросы и размещение не изменятся.');
        box.append(heading);
        const groups=options.style.map((name,i)=>[name,[50,10,0].map((radius,j)=>[
            [t('Round','Круг'),t('Rounded','Скругление'),t('Square','Квадрат')][j],
            {style:config.schema.style[i],radius,colors:i===4}])]);
        groups.push(
            [t('Dropdown','Выпадающее меню'),[[t('Logos','Логотипы'),{layout:'menu'}],[t('Label only','Подпись'),{layout:'menu',stack:false}],[t('Right','Справа'),{layout:'menu',end:true,align:'end',style:'solid'}]]],
            [t('Visitor question','Свой вопрос'),[[t('Soft','Мягкая заливка'),{style:'soft'}],[t('Outline','С рамкой'),{style:'outline',radius:8}],[t('Brand','Фирменный'),{style:'brand'}]]],
            [t('Both modes','Оба варианта'),[[t('Row','В строку'),{order:true}],[t('List','Списком'),{order:false}],[t('Card','Блок'),{layout:'card',radius:8}]]],
            [words.heading,config.schema.heading.map((heading,i)=>[options.heading[i],{heading}])],
            [words.names,['soft','outline','brand'].map(style=>[style,{names:true,style}])],
            [t('Floating shortcut','Плавающая кнопка'),[...['soft','solid','outline'].map(style=>[style,{style,launcher:'text'}]),
                [t('Round icon','Круглый значок'),{style:'solid',launcher:'circle'}]]]
        );
        groups.forEach(([name,items],group)=>{
            const title=document.createElement('h3');title.textContent=name;box.append(title);
            const grid=document.createElement('div');grid.className='c0dx-ask-ai-tiles';box.append(grid);
            for(const theme of ['light','dark'])for(const [caption,values] of items){
                const config={theme,style:'soft',layout:'inline',radius:50,heading:'hidden',names:false,colors:false,stack:true,end:false,align:'center',...values};
                const tile=document.createElement('button');
                tile.type='button';tile.dataset.tile=galleryItems.push(group<5?{theme,...values}:config)-1;
                tile.setAttribute('aria-label',name+' · '+caption+' · '+options.theme[theme==='dark'?1:0]);
                tile.className='c0dx-ask-ai c0dx-ask-ai-'+theme+' c0dx-ask-ai-'+config.style;
                if(config.colors||config.style==='brand')tile.classList.add('c0dx-ask-ai-color');
                tile.style.setProperty('--c0dx-ask-ai-radius',config.radius+'px');
                const icons=providers.map(([id])=>'<span class="c0dx-ask-ai-'+id+(config.names?'':' c0dx-ask-ai-icon')+'">'+root.c0dxAskAiIcon(id)+(config.names?esc(label(id)):'')+'</span>').join('');
                const titleText='<strong>'+t('Ask AI','Спросить ИИ')+'</strong>';
                let sample=icons;
                if(group===5)sample='<span>'+(config.stack?providers.map(([id])=>root.c0dxAskAiIcon(id)).join(''):'')+t('Choose AI ▾','Выбрать ИИ ▾')+'</span>';
                if(group===6)sample='<span>'+t('Your question…','Ваш вопрос…')+'</span>'+icons;
                if(group===7)sample='<span>'+t('Summary','Кратко')+'</span><span>'+t('Details','Подробнее')+'</span><span>'+t('Ask…','Спросить…')+'</span>';
                if(group===8 && config.heading!=='hidden')sample=['right','bottom'].includes(config.heading)?icons+titleText:titleText+icons;
                if(group===10)sample=config.launcher==='circle'?'<span class="c0dx-ask-ai-round">'+root.c0dxAskAiBubble+'</span>':'<span>'+t('Ask AI','Спросить ИИ')+'</span>';
                tile.innerHTML='<div class="c0dx-ask-ai-row">'+sample+'</div><small>'+esc(caption)+' · '+options.theme[theme==='dark'?1:0]+'</small>';
                if(['top','bottom'].includes(config.heading))tile.querySelector('strong').style.flexBasis='100%';
                if(config.order===false)tile.firstElementChild.style.flexDirection='column';
                if(config.layout==='card')tile.firstElementChild.classList.add('c0dx-ask-ai-card');
                grid.append(tile);
            }
        });

    }
    const patch=()=>target?(target.design??={}):appearance.common;
    designer.oninput=e=>{
        const el=e.target,k=el.dataset.look;
        if(!k)return;
        const rule=config.schema[k];
        if(el.type==='number'&&(!el.value||!el.validity.valid))return;
        patch()[k]=rule===true?el.checked:Array.isArray(rule)&&typeof rule[0]==='number'?Number(el.value):el.value;
        if(k==='hint')designer.querySelector('[data-notice-fields]').hidden=!el.checked;
        el.closest('div').querySelector('[data-inherit]').hidden=false;
        live();message();
    };
    designer.onchange=e=>{
        const el=e.target;
        if(el.hasAttribute('data-sample')){sampleWidget=widgets[+el.value];live();}
        if(el.type==='number'&&(!el.value||!el.validity.valid))drawDesign();
    };
    designer.onclick=e=>{
        const b=e.target.closest('button');
        if(!b)return;
        if(b.dataset.inherit){
            delete patch()[b.dataset.inherit];
            const index=[...designer.querySelectorAll('details')].indexOf(b.closest('details'));
            drawDesign();designer.querySelectorAll('details')[index].open=true;message();return;
        }
        if(b.hasAttribute('data-tile')){
            Object.assign(patch(),galleryItems[+b.dataset.tile]);
            drawDesign();message();
            designer.querySelector('[data-action="gallery"]').focus({preventScroll:true});
            tabs.scrollIntoView();return;
        }
        const action=b.dataset.action;
        if(!action)return;
        const i=designer.querySelector('[data-styles]').selectedIndex;
        if(action.startsWith('scope')){target=widgets[Number(action.slice(5))-1]||null;}
        if(action==='edit'){const w=target;openTab(false);select(w,true);return;}
        if(action==='gallery'||action==='back'){
            const dest=action==='gallery'?get('gallery'):designer.querySelector('[data-action="gallery"]');
            dest.focus({preventScroll:true});dest.scrollIntoView({block:'start'});return;
        }
        if(action==='scroll'){
            const stage=get('stage');
            stage.scrollTop=stage.scrollTop?0:stage.scrollHeight;
            b.textContent=stage.scrollTop?t('Top ↑','Наверх ↑'):t('Scroll ↓','Прокрутить ↓');return;
        }
        if(action==='saveStyle'){if(!validPaint())return;designer.querySelector('dialog').showModal();designer.querySelector('[data-style-name]').focus();return;}
        if(action==='cancelStyle'){designer.querySelector('dialog').close();return;}
        if(action==='dark'||action==='phone'){
            if(action==='dark')dark=!dark;else phone=!phone;
            b.setAttribute('aria-pressed',String(action==='dark'?dark:phone));live();return;
        }
        if(action==='reset'){if(target)delete target.design;else appearance.common={};}
        if(action==='apply'&&i>=0){
            const values=clone(appearance.styles[i].values);
            const old=target?target.design:appearance.common;
            for(const k of ['mobile','sticky','hintText','hintDetails'])if(old && own(old,k))values[k]=old[k];
            if(target)target.design=values;else appearance.common=values;
        }
        if(action==='delete'&&i>=0){
            return dialog(t('Delete this style?','Удалить стиль?'),appearance.styles[i].name,t('Delete','Удалить'),()=>{
                appearance.styles.splice(i,1);drawDesign();message();
            });
        }
        if(action==='store'){
            const input=designer.querySelector('[data-style-name]'),name=input.value.trim();
            if(!name||appearance.styles.length>=100||appearance.styles.some(v=>v.name===name)){
                input.setCustomValidity(t('Use a unique name. Maximum 100 styles.','Укажите уникальное название. Максимум 100 стилей.'));
                input.reportValidity();return;
            }
            const values=designFor(target);
            delete values.sticky;delete values.mobile;delete values.hintText;delete values.hintDetails;
            appearance.styles.push({name,values});
        }
        drawDesign();message();
        if(action==='store')designer.querySelector('[data-styles]').selectedIndex=appearance.styles.length-1;
    };

    const editor = get('editor');
    function draw(index = 0) {
        get('editing').hidden = !current;
        if (!current) return editor.replaceChildren();
        const w = current, s = w.settings;
        editor.innerHTML = `<div class="c0dx-ask-ai-line"><h2>${t('Widget settings','Настройки виджета')}</h2>
            <label><input type="checkbox" id="c0dx-ask-ai-active"${checked(w.active)}> ${t('Enabled','Включён')}</label></div>
            <div class="c0dx-ask-ai-pair">
                <label>${t('Name in admin','Название в админке')}<input type="text" id="c0dx-ask-ai-name" value="${esc(w.name)}"></label>
                <label>${t('Heading on site','Заголовок на сайте')}<input type="text" id="c0dx-ask-ai-heading" value="${esc(w.heading)}" placeholder="${t('Automatic','Автоматически')}"></label>
            </div><hr><h3>${t('Where to show the widget','Где показывать виджет')}</h3>
            ${choice('auto',t('Placement','Способ размещения'),[t('Manual','Вручную'),t('Automatic','Автоматически')],Number(!!s[0]))}
            ${placementFields(w)}
            ${choice(3,t('Position','Положение виджета'),[t('Inline','В тексте'),t('Floating widget','Плавающий блок')],s[3])}
            ${positionFields(s)}
            ${!s[3] && effective(w).sticky ? positionFields({...s,3:1}) : ''}
            <hr><h3>${t('Appearance','Внешний вид')}</h3>
            <button type="button" class="button" data-designer>${t('Open appearance builder','Открыть конструктор оформления')}</button>
            ${inputFields(w)}
            <hr>${questionFields(w,index)}`;
    }
    function select(w, focus = false) {
        current = w;
        draw();
        refresh();
        if (focus) {
            editor.scrollIntoView({block:'start'});
            get('name').focus({preventScroll:true});
        }
    }

    editor.oninput = e => {
        const b = e.target, d = b.closest('details'), w = current;
        if (b.matches('[data-picker]')) return;
        if(b.dataset.free||b.dataset.template||b.dataset.custom){
            const f=w.input??=defaultInput(),k=b.dataset.free;
            if(k){
                f[k]=b.type==='checkbox'?b.checked:['limit','fallback'].includes(k)?Number(b.value):b.value;
                if(k==='required'&&f.required)f.fallback=0;
                if(k==='mode'||k==='required'){draw();editor.querySelector('[data-free="'+k+'"]').focus();}
            }else if(b.dataset.custom){
                const id=b.dataset.custom;
                f.templates[id]??={text:f.templates.default.text};
                f.templates[id].enabled=b.checked;
                const line=b.closest('.c0dx-ask-ai-provider');
                line.querySelector('[data-variant]').hidden=!b.checked;
                line.querySelector('textarea').value=f.templates[id].text;
                line.querySelector('[data-remove-template]').hidden=b.checked||!f.templates[id].text;
                if(!b.checked&&!f.templates[id].text.trim())delete f.templates[id];
            }else f.templates[b.dataset.template].text=b.value;
            refresh();return;
        }
        if (d) {
            const i = +d.dataset.q;
            const q = w.questions[i];
            const provider = b.closest('.c0dx-ask-ai-provider');
            if (provider) {
                const panel = provider.querySelector('[data-variant]');
                const id = panel.dataset.variant;
                const field = panel.querySelector('textarea');
                const on = provider.querySelector('[data-service]').checked;
                if (b.dataset.service) panel.hidden = !on;
                provider.querySelector('[data-clear]').hidden = on || !field.value;
                if (on || field.value) {
                    q[2] ??= {};
                    q[2][id] = {enabled:on,text:field.value};
                } else if (q[2]) {
                    delete q[2][id];
                    if (!Object.keys(q[2]).length) q.pop();
                }
                if (on && b.dataset.service) field.focus();
            } else q[Number(b.dataset.field||0)] = b.value;
            d.querySelector('summary').textContent = (i+1) + '. ' + w.questions[i][0];
        } else if (b === get('active')) {
            w.active = b.checked;
            draw();
            get('active').focus();
        } else if (b === get('name')) w.name = b.value;
        else if (b === get('heading')) w.heading = b.value;
        else if (b.dataset.offset) w.settings[b.dataset.offset] = b.value === '' ? '' : Number(b.value);
        else if (b.dataset.type) {
            const k = b.dataset.type;
            w.types = b.checked ? [...w.types,k] : w.types.filter(key => key!==k);
            w.settings[4] = Math.max(0,['post','page','product'].indexOf(w.types[0]));
        } else if (b.dataset.option) {
            const key = b.dataset.option;
            if (key === 'auto') w.settings[0] = +b.value;
            else if (key === 'position') w.settings[0] = +b.value+1;
            else w.settings[+key] = +b.value;
            if (key === 'auto' || key === '3') {
                draw();
                editor.querySelector(`[name="${b.name}"]:checked`).focus({preventScroll:true});
            }
        }
        refresh();
    };
    editor.onclick = async e => {
        const b = e.target.closest('button');
        if (!b) return;
        if (b.hasAttribute('data-preset')) return previewPreset(b);
        if(b.hasAttribute('data-designer')){openTab(true,current);tabs.scrollIntoView();return;}
        if (b.dataset.removeTemplate) {
            delete current.input.templates[b.dataset.removeTemplate];
            b.closest('.c0dx-ask-ai-provider').querySelector('textarea').value='';
            b.hidden=true;refresh();return;
        }
        if (b.dataset.token) {
            const field = b.closest('[data-prompt]').querySelector('textarea');
            field.setRangeText(b.dataset.token,field.selectionStart,field.selectionEnd,'end');
            field.focus();
            field.dispatchEvent(new Event('input',{bubbles:true}));
            return;
        }
        if (b.dataset.clear) {
            const field = b.closest('.c0dx-ask-ai-provider').querySelector('textarea');
            field.closest('[data-variant]').hidden = true;
            field.value = '';
            field.dispatchEvent(new Event('input',{bubbles:true}));
            return;
        }
        if (b.hasAttribute('data-snippet')) {
            const code = b.parentElement.nextElementSibling;
            try {
                await navigator.clipboard.writeText(code.textContent);
                b.textContent = t('Copied','Скопировано');
            } catch {
                getSelection().selectAllChildren(code);
                b.textContent = t('Copy selected text manually','Скопируйте выделенное вручную');
            }
            return;
        }
        if (b.dataset.corner) {
            current.settings[5] = +b.dataset.corner;
            get('corner').textContent = corners[current.settings[5]];
            editor.querySelectorAll('[data-corner]').forEach(node => node.setAttribute('aria-pressed',node===b));
            refresh();
            return;
        }
        const questions = current.questions;
        const fallback=current.input && questions[current.input.fallback];
        let i;
        if (b === get('add')) i = questions.push(['','[url]'])-1;
        else {
            const d = b.closest('details');
            i = +d.dataset.q;
            if (b.dataset.step) {
                move(questions,i,+b.dataset.step);
                i += +b.dataset.step;
            } else if (b.hasAttribute('data-duplicate')) questions.splice(i+1,0,clone(questions[i++]));
            else if (b.hasAttribute('data-delete') && questions.length>1) {
                questions.splice(i,1);
                i = Math.min(i,questions.length-1);
            }
        }
        if(current.input)current.input.fallback=current.input.required?0:questions.indexOf(fallback);
        draw(i);
        refresh();
        get('items').children[i].querySelector('input').focus();
    };


    function preview() {
        const w = current, screen = get('screen'), names = selected();
        get('result').textContent = '';
        get('placement').textContent = (!enabled || !w.active ? t('Hidden on site · ','Скрыт на сайте · ') : '') + placement(w);
        screen.querySelector('.c0dx-ask-ai')?.c0dxDispose?.();
        screen.replaceChildren();
        if (!names.length) {
            screen.textContent = t('Select an AI service','Выберите ИИ-сервис');
            return;
        }
        const sample = document.createElement('div'), content = document.createElement('div');
        sample.className = 'c0dx-ask-ai';
        content.className = 'c0dx-ask-ai-text';
        if (w.settings[0]===2) screen.append(content,sample);
        else screen.append(sample,content);
        root.c0dxAskAiPreview(sample,[names,w.settings,w.questions,root.lang,w.heading,effective(w),previewInput(w)],(id,i,text) => {
            get('result').textContent = t('Would open ','Откроется ') + label(id) + ' · ' + (text??w.questions[i][0]);
        });
    }
    for (const id of ['desktop','mobile']) get(id).onclick = () => {
        get('screen').classList.toggle('c0dx-ask-ai-phone',id==='mobile');
        for (const key of ['desktop','mobile']) get(key).setAttribute('aria-pressed',id===key);
    };
    function refresh() {
        syncLibrary();
        if (current) for (const [i,q] of current.questions.entries()) {
            const hint = get('items').children[i].querySelector('[data-length]');
            const lengths = [];
            for (const id of selected()) {
                try {
                    const sample = expand(q[2]?.[id]?.enabled ? q[2][id].text : q[1]);
                    const length = root.c0dxAskAiDestination(id,sample).length;
                    if (length > 2000) lengths.push(label(id)+' — '+length);
                } catch { /* Validation focuses the invalid field on save. */ }
            }
            hint.textContent = lengths.length ? t(
                'Estimated URL length with placeholders (characters): ',
                'Длина ссылки с учётом кодирования до замены вставок (символов): '
            ) + lengths.join(', ') + t('. You can save. Test the link on the site.', '. Сохранить можно. Проверьте переход на сайте.') : '';
        }
        get('enabled').checked = enabled;
        get('state').textContent = enabled ? t('Display enabled','Показ включён') : t('Display disabled','Показ отключён');
        get('state').classList.toggle('c0dx-ask-ai-on',enabled);
        get('counts').textContent = t('Selected services · ','Выбрано сервисов · ') + selected().length +
            t('   /   Enabled widgets · ','   /   Включено виджетов · ') + widgets.filter(w => w.active).length + ' / ' + widgets.length;
        catalog();
        if (current) preview();
        message();
    }
    function invalid(w, selector, text) {
        if(!designer.hidden)openTab(false);
        if (w) select(w);
        const field = root.querySelector(selector);
        field.hidden=false;
        if(field.closest('[hidden]'))field.closest('[hidden]').hidden=false;
        const d = field.closest('details');
        if (d) d.open = true;
        const panel = field.closest('[data-variant]');
        if (panel) panel.hidden = false;
        field.scrollIntoView({block:'center'});
        field.focus();
        message(text,true);
        return false;
    }
    function validate() {
        if (!checkLibrary()) return false;
        if (enabled && !selected().length) return invalid(null,'#c0dx-ask-ai-services input',t('Select a service','Выберите ИИ-сервис'));
        for (const w of widgets) {
            if(!inputError(w))return false;
            const name = w.name.trim().toLowerCase();
            if (!name || widgets.some(a => a!==w && a.name.trim().toLowerCase()===name))
                return invalid(w,'#c0dx-ask-ai-name',t('Enter a unique widget name','Задайте уникальное название виджета'));
            if (w.settings[0] && !w.types.length)
                return invalid(w,'[data-option="auto"]:checked',t('Select a content type','Выберите тип материала'));
            if (w.settings[0] && w.active && widgets.some(a => a!==w && a.active && a.settings[0] && a.types.some(k => w.types.includes(k))))
                return invalid(w,'[data-type]:checked',t('Resolve overlapping automatic placements','Уберите пересечение с другим виджетом'));
            for (const i of [6,7]) {
                const v = w.settings[i];
                if (!Number.isInteger(v) || v<0 || v>96) {
                    if (!w.settings[3] && !effective(w).sticky) w.settings[i] = 16;
                    else return invalid(w,`[data-offset="${i}"]`,t('Enter an integer from 0 to 96','Укажите целое число от 0 до 96'));
                }
            }
            for (const [j,[name,query,variants={}]] of w.questions.entries()) {
                const field = `[data-q="${j}"] `;
                if (!name.trim()) return invalid(w,field+'input',t('Enter a question label','Введите название вопроса'));
                const fields = [['1',query],...Object.entries(variants).map(([id,v])=>[id,v.text])];
                for (const [id,value] of fields) {
                    const target = field + '[data-field="'+id+'"]';
                    try {
                        if (!hasSource(expand(value)))
                            return invalid(w,target,sourceHint);
                    } catch { return invalid(w,target,t('Check the insert keys','Проверьте ключи вставок')); }
                }
            }
        }
        return true;
    }

    function restore(data) {
        const key = current?.key;
        const scope=target?.key;
        [widgets, providers, enabled, inserts] = data;
        appearance=normalize(data);
        purge.checked = data[5] === true;
        saved = snapshot();
        renderLibrary();
        services();
        select(widgets.find(w => w.key===key) || widgets[0]);
        if(!designer.hidden)openTab(true,widgets.find(w=>w.key===scope)||null);
    }
    get('undo').onclick = () => dialog(t('Discard all changes?','Отменить все изменения?'),
        t('Restore the last saved settings for all widgets and services.','Вернутся последние сохранённые настройки всех виджетов и сервисов.'),
        t('Discard changes','Отменить изменения'), () => restore(JSON.parse(saved)));
    window.addEventListener('beforeunload',event => {
        if (saved !== snapshot()) {
            event.preventDefault();
            event.returnValue = '';
        }
    });
    get('save').onclick = async () => {
        if (busy || !validPaint() || !validate()) return;
        busy = get('work').inert = true;
        message(t('Saving…','Сохранение…'));
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(),30000);
        let error = t('Could not confirm the save. Your edits are still here. Try again.','Сохранение не подтверждено. Правки остались в форме. Повторите попытку.');
        try {
            const response = await fetch(endpoint,{
                method:'POST', credentials:'same-origin', signal:controller.signal,
                body:new URLSearchParams({action:'c0dx_ask_ai_save',nonce,widgets:snapshot()})
            });
            const result = await response.json();
            if (response.ok && result.success && Array.isArray(result.data)) {
                restore(result.data);
                error = '';
            } else if (typeof result.data === 'string') error = result.data;
        } catch {
            // Retain the draft on timeouts, expired sessions and invalid responses.
        } finally {
            clearTimeout(timer);
            busy = get('work').inert = false;
            message(error || t('Settings saved. If the changes are not visible, try clearing the site cache.','Настройки сохранены. Если изменения не видны, попробуйте очистить кеш сайта.'),!!error);
        }
    };
    renderLibrary();
    services();
    select(current);
    openTab(false);
})();
