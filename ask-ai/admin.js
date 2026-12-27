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
    let [widgets, providers, enabled] = config.settings;
    let current = widgets[0], busy = false;
    const snapshot = () => JSON.stringify([widgets, providers, enabled]);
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
    get('help').onclick = () => dialog(t('Using Ask AI','Как настроить Ask AI'), t(
        'Select services and edit a widget. Try one summary question for articles or several questions about a service. Check the preview, enable display and save. For manual placement, insert the shortcode or PHP snippet.\n\nIf the chat is empty, check the link and template. If the full question and URL arrived, the service may still be unable to read the page or its tabs. Changing the prompt cannot guarantee access.',
        'Выберите сервисы и откройте виджет. Для статьи подойдёт один вопрос о главном, для услуги — несколько вопросов об условиях заказа. Проверьте предпросмотр, включите показ и сохраните настройки. При ручном размещении вставьте шорткод в материал или PHP-код в шаблон.\n\nЕсли чат пуст, проверьте ссылку и шаблон. Даже получив вопрос и адрес целиком, сервис может не открыть страницу или пропустить часть материала во вкладках. Изменение вопроса не гарантирует доступ к странице.'
    ));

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
            <td>${id === 'alice' ? t('Alice may ask you to paste the page text.','Откроется чат Алисы. Она может попросить вставить текст страницы.') : t('ChatGPT opens with the prepared question.','Откроется ChatGPT с подготовленным вопросом.')}</td>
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
            const codes = [`[c0dx_ask_ai group="${w.key}"]`,`<?php if ( function_exists( 'c0dx_ask_ai_render' ) ) { echo c0dx_ask_ai_render( '${w.key}' ); } ?>`];
            return codes.map((code,i) => `<div class="c0dx-ask-ai-line"><strong>${i ? t('PHP for theme template','PHP для шаблона') : t('Shortcode for editor','Шорткод для редактора')}</strong>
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

    function questionFields(w, index) {
        const many = w.questions.length > 1;
        return `<div class="c0dx-ask-ai-line"><h3>${t('Questions','Вопросы')}</h3>
            <button class="button" id="c0dx-ask-ai-add">${t('Add question','Добавить вопрос')}</button></div>
            <p>${many ? t('Visitors choose a service first, then a question. With one service, questions appear immediately.','Посетитель выбирает сервис, затем вопрос. Если сервис один, вопросы видны сразу.') : t('The service button opens the chat directly.','При одном вопросе кнопка сервиса сразу открывает чат.')}</p>
            <div id="c0dx-ask-ai-items">${w.questions.map(([name,query],i) =>
            `<details data-q="${i}"${index===i?' open':''}><summary>${i+1}. ${esc(name)}</summary><div>
                <label>${t('Question label','Название вопроса')}<input type="text" value="${esc(name)}"></label>
                <label>${t('Prompt template','Шаблон запроса')}<textarea rows="3">${esc(query)}</textarea></label>
                <div>${['url','title','site_name','lang'].map(k => `<button class="button button-small" data-token="[${k}]">[${k}]</button>`).join('')}</div>
                <p class="description">${t('Page URL is required. Other placeholders insert the page title, site name and language.','Адрес страницы обязателен. Остальные вставки добавляют заголовок, название сайта и язык.')}</p>
                <div class="c0dx-ask-ai-line">${arrows(i,w.questions.length,t('question ','вопрос ')+(i+1))}
                    <button class="button-link" data-duplicate>${t('Duplicate','Дублировать')}</button>
                    <button class="button-link button-link-delete" data-delete${disabled(!many)}>${t('Delete','Удалить')}</button>
                </div></div></details>`).join('')}</div>
            <p class="c0dx-ask-ai-note">${t('Check how the selected AI services answer questions about your pages. They may miss information, make mistakes or suggest other sources, including competitors. Visitors can see the prompt. Use public data only.','Проверьте, как выбранные ИИ-сервисы отвечают на вопросы по вашим страницам. Они могут пропустить часть материала, ошибиться или предложить другие источники, в том числе сайты конкурентов. Посетитель увидит текст запроса. Используйте только публичные данные.')}</p>
            <a href="#c0dx-ask-ai-screen">${t('Go to preview','К предпросмотру')} ↓</a>`;
    }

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
            <hr><h3>${t('Appearance','Внешний вид')}</h3>
            ${choice(1,t('Service buttons','Кнопки ИИ-сервисов'),[t('Icon only','Только значок'),t('Icon and name','Значок и название')],s[1])}
            ${w.questions.length>1 ? choice(2,t('Question layout','Расположение вопросов'),[t('List','Списком'),t('Row','В строку')],s[2]) : ''}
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
        if (d) {
            const i = +d.dataset.q;
            w.questions[i][b.tagName==='TEXTAREA' ? 1 : 0] = b.value;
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
        let i;
        if (b === get('add')) i = questions.push(['','[url]'])-1;
        else {
            const d = b.closest('details');
            i = +d.dataset.q;
            if (b.dataset.token) {
                const field = d.querySelector('textarea');
                field.setRangeText(b.dataset.token,field.selectionStart,field.selectionEnd,'end');
                field.focus();
                field.dispatchEvent(new Event('input',{bubbles:true}));
                return;
            }
            if (b.dataset.step) {
                move(questions,i,+b.dataset.step);
                i += +b.dataset.step;
            } else if (b.hasAttribute('data-duplicate')) questions.splice(i+1,0,questions[i++].slice());
            else if (b.hasAttribute('data-delete') && questions.length>1) {
                questions.splice(i,1);
                i = Math.min(i,questions.length-1);
            }
        }
        draw(i);
        refresh();
        get('items').children[i].querySelector('input').focus();
    };


    function preview() {
        const w = current, screen = get('screen'), names = selected();
        get('result').textContent = '';
        get('placement').textContent = (!enabled || !w.active ? t('Hidden on site · ','Скрыт на сайте · ') : '') + placement(w);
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
        root.c0dxAskAiPreview(sample,[names,w.settings,w.questions,root.lang,w.heading],(id,i) => {
            get('result').textContent = t('Would open ','Откроется ') + label(id) + ' · ' + w.questions[i][0];
        });
    }
    for (const id of ['desktop','mobile']) get(id).onclick = () => {
        get('screen').classList.toggle('c0dx-ask-ai-phone',id==='mobile');
        for (const key of ['desktop','mobile']) get(key).setAttribute('aria-pressed',id===key);
    };
    function refresh() {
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
        if (w) select(w);
        const field = root.querySelector(selector);
        const d = field.closest('details');
        if (d) d.open = true;
        field.scrollIntoView({block:'center'});
        field.focus();
        message(text,true);
        return false;
    }
    function validate() {
        if (enabled && !selected().length) return invalid(null,'#c0dx-ask-ai-services input',t('Select a service','Выберите ИИ-сервис'));
        for (const w of widgets) {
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
                    if (!w.settings[3]) w.settings[i] = 16;
                    else return invalid(w,`[data-offset="${i}"]`,t('Enter an integer from 0 to 96','Укажите целое число от 0 до 96'));
                }
            }
            for (const [j,[name,query]] of w.questions.entries()) {
                const field = `[data-q="${j}"] `;
                if (!name.trim()) return invalid(w,field+'input',t('Enter a question label','Введите название вопроса'));
                if (!query.includes('[url]')) return invalid(w,field+'textarea',t('Insert [url] in the template','Вставьте [url] в шаблон'));
                if (/[\[\]]/.test(query.replace(/\[(url|title|site_name|lang)\]/g,'')))
                    return invalid(w,field+'textarea',t('Check the placeholders','Проверьте переменные в квадратных скобках'));
            }
        }
        return true;
    }

    function restore(data) {
        const key = current?.key;
        [widgets, providers, enabled] = data;
        saved = snapshot();
        services();
        select(widgets.find(w => w.key===key) || widgets[0]);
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
        if (busy || !validate()) return;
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
            message(error || t('Settings saved.','Настройки сохранены.'),!!error);
        }
    };
    services();
    select(current);
})();
