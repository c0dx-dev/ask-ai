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

    // Inline only the enabled provider artwork. See THIRD-PARTY.txt.
    function icon(name) {
        return name === 'alice'
            ? '<svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="11.5" fill="#773bee"/><path fill="white" d="M12 5C9 5 4 14 5.8 16.4S18 19 18.5 15.6C19 13 14.8 5 12 5Z"/></svg>'
            : '<svg aria-hidden="true" fill="#172338" fill-rule="evenodd" height="1em" style="flex:none;line-height:1" viewBox="0 0 24 24" width="1em" xmlns="http://www.w3.org/2000/svg"><path d="M9.205 8.658v-2.26c0-.19.072-.333.238-.428l4.543-2.616c.619-.357 1.356-.523 2.117-.523 2.854 0 4.662 2.212 4.662 4.566 0 .167 0 .357-.024.547l-4.71-2.759a.797.797 0 00-.856 0l-5.97 3.473zm10.609 8.8V12.06c0-.333-.143-.57-.429-.737l-5.97-3.473 1.95-1.118a.433.433 0 01.476 0l4.543 2.617c1.309.76 2.189 2.378 2.189 3.948 0 1.808-1.07 3.473-2.76 4.163zM7.802 12.703l-1.95-1.142c-.167-.095-.239-.238-.239-.428V5.899c0-2.545 1.95-4.472 4.591-4.472 1 0 1.927.333 2.712.928L8.23 5.067c-.285.166-.428.404-.428.737v6.898zM12 15.128l-2.795-1.57v-3.33L12 8.658l2.795 1.57v3.33L12 15.128zm1.796 7.23c-1 0-1.927-.332-2.712-.927l4.686-2.712c.285-.166.428-.404.428-.737v-6.898l1.974 1.142c.167.095.238.238.238.428v5.233c0 2.545-1.974 4.472-4.614 4.472zm-5.637-5.303l-4.544-2.617c-1.308-.761-2.188-2.378-2.188-3.948A4.482 4.482 0 014.21 6.327v5.423c0 .333.143.571.428.738l5.947 3.449-1.95 1.118a.432.432 0 01-.476 0zm-.262 3.9c-2.688 0-4.662-2.021-4.662-4.519 0-.19.024-.38.047-.57l4.686 2.71c.286.167.571.167.856 0l5.97-3.448v2.26c0 .19-.07.333-.237.428l-4.543 2.616c-.619.357-1.356.523-2.117.523zm5.899 2.83a5.947 5.947 0 005.827-4.756C22.287 18.339 24 15.84 24 13.296c0-1.665-.713-3.282-1.998-4.448.119-.5.19-.999.19-1.498 0-3.401-2.759-5.947-5.946-5.947-.642 0-1.26.095-1.88.31A5.962 5.962 0 0010.205 0a5.947 5.947 0 00-5.827 4.757C1.713 5.447 0 7.945 0 10.49c0 1.666.713 3.283 1.998 4.448-.119.5-.19 1-.19 1.499 0 3.401 2.759 5.946 5.946 5.946.642 0 1.26-.095 1.88-.309a5.96 5.96 0 004.162 1.713z"></path></svg>';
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
            const payload = questions[index][1];
            const text = typeof payload === 'string' ? payload : payload[name];
            if (!text) return;
            window.open(destination(name, text), '_blank', 'noopener,noreferrer');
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
            add(menu, 'small', (ru ? 'Отправить запрос в ' : 'Send the prompt to ') + labelFor(name));
            const list = add(menu, 'div');
            list.className = horizontal ? 'c0dx-ask-ai-row' : 'c0dx-ask-ai-list';
            questions.forEach(([label, payload], j) => {
                if (typeof payload !== 'string' && !payload[name]) return;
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
                : (ru ? 'отправить запрос' : 'send the prompt');
            b.setAttribute('aria-label', b.title + ' — ' + action);
            if (multiple) {
                b.setAttribute('aria-expanded', 'false');
                b.append(document.createTextNode('⌄'));
                b.onclick = event => show(name, b, event.detail === 0);
            } else {
                b.onclick = () => send(name, 0);
            }
        }
        if (!multiple) add(root, 'small', ru ? 'Запрос с данными страницы откроется в выбранном чате ↗' : 'The selected chat will receive the prompt with page details ↗');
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
        admin.c0dxAskAiDestination = destination;
        admin.c0dxAskAiLabel = id => serviceLabel(id, admin.lang);
    }
})();
