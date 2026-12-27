(() => {
    'use strict';
    // Provider IDs stay the same when the site language changes.
    function serviceLabel(id, language) {
        return id === 'alice' ? (language === 'ru' ? 'Алиса AI' : 'Alice AI') : 'ChatGPT';
    }

    function destination(name, text) {
        const alice = name === 'alice';
        const url = new URL(alice ? 'https://alice.yandex.ru/' : 'https://chatgpt.com/');
        url.searchParams.set(alice ? 'alice_deeplink' : 'q', alice ? JSON.stringify({text}) : text);
        return url.href;
    }

    function icon(name) {
        const i = name === 'alice';
        const mark=i?'<circle cx="12" cy="12" r="11.5" fill="#773bee"/><path fill="white" d="M12 5C9 5 4 14 5.8 16.4S18 19 18.5 15.6C19 13 14.8 5 12 5Z"/>':Array.from({length:6},(_,k)=>'<path fill="none" stroke="#172338" stroke-width="1.6" stroke-linejoin="round" transform="rotate('+60*k+' 12 12)" d="M8.4 14V6.4a5 5 0 0 1 9.4-2.1L12 7.7"/>').join('');
        return '<svg viewBox="0 0 24 24" aria-hidden="true">' + mark + '</svg>';
    }

    function mount(root, [names, settings, questions, language = 'en', heading = ''], simulate) {
        const ru = language === 'ru';
        const labelFor = id => serviceLabel(id, language);
        root.lang = ru ? 'ru' : 'en';
        const [, named, horizontal, floating, , corner, x, y] = settings;
        const multiple = questions.length > 1;
        const single = names.length === 1 && multiple;
        let active = null;
        function add(parent, tag, label = '') {
            const node = document.createElement(tag);
            if (tag === 'button') node.type = 'button';
            node.textContent = label;
            parent.append(node);
            return node;
        }
        root.replaceChildren();
        if (floating) {
            root.classList.add('c0dx-ask-ai-floating');
            root.style[corner % 2 ? 'left' : 'right'] = x + 'px';
            root.style[corner < 2 ? 'bottom' : 'top'] = y + 'px';
            root.style.maxWidth = 'calc(100% - ' + (x + 8) + 'px)';
            root.style.maxHeight = 'calc(100% - ' + (y + 8) + 'px)';
        }
        function send(name, index) {
            if (simulate) return simulate(name, index);
            window.open(destination(name, questions[index][1]), '_blank', 'noopener,noreferrer');
            close();
        }
        const row = add(root, 'div');
        row.className = 'c0dx-ask-ai-row';
        if (heading || !single) add(row, 'strong', heading || (multiple ? (ru ? 'Спросить у ИИ' : 'Ask AI') : questions[0][0]));
        const menu = add(root, 'div');
        menu.hidden = true;
        function close(restore = false) {
            if (!active) return;
            const old = active;
            active = null;
            old.setAttribute('aria-expanded', 'false');
            menu.hidden = true;
            menu.replaceChildren();
            if (restore) old.focus();
        }
        function show(name, button, keyboard) {
            const same = active === button;
            close();
            if (same) return;
            if (button) {
                active = button;
                button.setAttribute('aria-expanded', 'true');
            }
            menu.hidden = false;
            add(menu, 'small', (ru ? 'Отправить вопрос и ссылку в ' : 'Send the question and link to ') + labelFor(name));
            const list = add(menu, 'div');
            list.className = horizontal ? 'c0dx-ask-ai-row' : 'c0dx-ask-ai-list';
            questions.forEach(([label], j) => {
                const b = add(list, 'button', (label || (ru ? 'Новый вопрос' : 'New question')) + ' ↗');
                b.onclick = () => send(name, j);
            });
            if (keyboard) list.firstElementChild.focus();
        }
        for (const name of names) {
            const b = add(row, single ? 'span' : 'button');
            b.innerHTML = icon(name);
            if (named || single) b.append(document.createTextNode(labelFor(name)));
            b.title = labelFor(name);
            if (single) {
                show(name);
                continue;
            }
            const action = multiple
                ? (ru ? 'выбрать вопрос' : 'choose a question')
                : (ru ? 'отправить вопрос и ссылку' : 'send the question and link');
            b.setAttribute('aria-label', b.title + ' — ' + action);
            if (multiple) {
                b.setAttribute('aria-expanded', 'false');
                b.append(document.createTextNode('⌄'));
                b.onclick = event => show(name, b, event.detail === 0);
            } else {
                b.onclick = () => send(name, 0);
            }
        }
        if (!multiple) add(root, 'small', ru ? 'Вопрос и ссылка уйдут в выбранный чат ↗' : 'The question and link will be sent to the selected chat ↗');
        root.onkeydown = event => { if (event.key === 'Escape') close(true); };
        root.onfocusout = event => {
            if (event.relatedTarget && !root.contains(event.relatedTarget)) close();
        };
        if (!simulate) document.addEventListener('click', event => {
            if (!root.contains(event.target)) close();
        });
    }

    if (typeof module !== 'undefined' && module.exports) module.exports = {destination, mount};
    if (typeof document === 'undefined') return;
    const seen = new Set();
    document.querySelectorAll('[data-c0dx-ask-ai]').forEach(root => {
        const key = root.getAttribute('data-c0dx-ask-ai-key');
        if (seen.has(key)) return root.remove();
        seen.add(key);
        mount(root, JSON.parse(root.getAttribute('data-c0dx-ask-ai')));
    });
    const admin = document.querySelector('.c0dx-ask-ai-admin');
    if (admin) {
        admin.c0dxAskAiPreview = mount;
        admin.c0dxAskAiIcon = icon;
        admin.c0dxAskAiLabel = id => serviceLabel(id, admin.lang);
    }
})();
