(() => {
    'use strict';
    // Provider IDs stay the same when the site language changes.
    function serviceLabel(id, language) {
        if (id === 'grok') return 'Grok';
        return id === 'alice' ? (language === 'ru' ? 'Алиса AI' : 'Alice AI') : 'ChatGPT';
    }

    function destination(name, text) {
        const alice = name === 'alice';
        const url = new URL(name === 'grok' ? 'https://grok.com/' : alice ? 'https://alice.yandex.ru/' : 'https://chatgpt.com/');
        url.searchParams.set(alice ? 'alice_deeplink' : 'q', alice ? JSON.stringify({text}) : text);
        return url.href;
    }

    // Inline only the enabled provider artwork. See THIRD-PARTY.txt.
    function icon(name) {
        if (name === 'grok') return '<svg aria-hidden="true" fill="currentColor" fill-rule="evenodd" height="1em" style="flex:none;line-height:1" viewBox="0 0 24 24" width="1em" xmlns="http://www.w3.org/2000/svg"><path d="M9.27 15.29l7.978-5.897c.391-.29.95-.177 1.137.272.98 2.369.542 5.215-1.41 7.169-1.951 1.954-4.667 2.382-7.149 1.406l-2.711 1.257c3.889 2.661 8.611 2.003 11.562-.953 2.341-2.344 3.066-5.539 2.388-8.42l.006.007c-.983-4.232.242-5.924 2.75-9.383.06-.082.12-.164.179-.248l-3.301 3.305v-.01L9.267 15.292M7.623 16.723c-2.792-2.67-2.31-6.801.071-9.184 1.761-1.763 4.647-2.483 7.166-1.425l2.705-1.25a7.808 7.808 0 00-1.829-1A8.975 8.975 0 005.984 5.83c-2.533 2.536-3.33 6.436-1.962 9.764 1.022 2.487-.653 4.246-2.34 6.022-.599.63-1.199 1.259-1.682 1.925l7.62-6.815"></path></svg>';
        return name === 'alice'
            ? '<svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="11.5" fill="#773bee"/><path fill="white" d="M12 5C9 5 4 14 5.8 16.4S18 19 18.5 15.6C19 13 14.8 5 12 5Z"/></svg>'
            : '<svg aria-hidden="true" fill="#172338" fill-rule="evenodd" height="1em" style="flex:none;line-height:1" viewBox="0 0 24 24" width="1em" xmlns="http://www.w3.org/2000/svg"><path d="M9.205 8.658v-2.26c0-.19.072-.333.238-.428l4.543-2.616c.619-.357 1.356-.523 2.117-.523 2.854 0 4.662 2.212 4.662 4.566 0 .167 0 .357-.024.547l-4.71-2.759a.797.797 0 00-.856 0l-5.97 3.473zm10.609 8.8V12.06c0-.333-.143-.57-.429-.737l-5.97-3.473 1.95-1.118a.433.433 0 01.476 0l4.543 2.617c1.309.76 2.189 2.378 2.189 3.948 0 1.808-1.07 3.473-2.76 4.163zM7.802 12.703l-1.95-1.142c-.167-.095-.239-.238-.239-.428V5.899c0-2.545 1.95-4.472 4.591-4.472 1 0 1.927.333 2.712.928L8.23 5.067c-.285.166-.428.404-.428.737v6.898zM12 15.128l-2.795-1.57v-3.33L12 8.658l2.795 1.57v3.33L12 15.128zm1.796 7.23c-1 0-1.927-.332-2.712-.927l4.686-2.712c.285-.166.428-.404.428-.737v-6.898l1.974 1.142c.167.095.238.238.238.428v5.233c0 2.545-1.974 4.472-4.614 4.472zm-5.637-5.303l-4.544-2.617c-1.308-.761-2.188-2.378-2.188-3.948A4.482 4.482 0 014.21 6.327v5.423c0 .333.143.571.428.738l5.947 3.449-1.95 1.118a.432.432 0 01-.476 0zm-.262 3.9c-2.688 0-4.662-2.021-4.662-4.519 0-.19.024-.38.047-.57l4.686 2.71c.286.167.571.167.856 0l5.97-3.448v2.26c0 .19-.07.333-.237.428l-4.543 2.616c-.619.357-1.356.523-2.117.523zm5.899 2.83a5.947 5.947 0 005.827-4.756C22.287 18.339 24 15.84 24 13.296c0-1.665-.713-3.282-1.998-4.448.119-.5.19-.999.19-1.498 0-3.401-2.759-5.947-5.946-5.947-.642 0-1.26.095-1.88.31A5.962 5.962 0 0010.205 0a5.947 5.947 0 00-5.827 4.757C1.713 5.447 0 7.945 0 10.49c0 1.666.713 3.283 1.998 4.448-.119.5-.19 1-.19 1.499 0 3.401 2.759 5.946 5.946 5.946.642 0 1.26-.095 1.88-.309a5.96 5.96 0 004.162 1.713z"></path></svg>';
    }

    const prefix = 'c0dx-ask-ai-';
    const own = (o,k) => Object.prototype.hasOwnProperty.call(o,k);

    // Page fields have already been expanded on the server. Never parse the input again.
    function compose(parts, value, limit) {
        const question = value.trim();
        if (!question || value.length > limit || /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(value)) return null;
        return parts[0] + question + parts[1];
    }

    const bubble = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path fill="none" d="M21 11.5c0 4.7-4 8.5-9 8.5a10 10 0 0 1-4-.8L3 21l1.5-4.9A8 8 0 0 1 3 11.5C3 6.8 7 3 12 3s9 3.8 9 8.5Z"/><path d="M8 11.5h.1m3.9 0h.1m3.9 0h.1" stroke-width="2.6"/></svg>';

    function noticeDefaults(language) {
        return language==='ru' ? {
            hintText:'Сайт только передаёт запрос выбранному ИИ-сервису. Для получения ответа может потребоваться авторизация.',
            hintDetails:'Ответ формирует выбранный сервис. Сайт не предоставляет доступ к ИИ и не получает ответ. Сервис сам устанавливает лимиты и решает, нужен ли аккаунт или подписка.'
        } : {
            hintText:'This site only passes your request to the selected AI service. You may need to sign in to get an answer.',
            hintDetails:'The selected service generates the answer. This site does not provide access to AI or receive the answer. The service sets its own limits and may require an account or subscription.'
        };
    }

    let noticeId=0;
    function addNotice(add,body,design,language) {
        const defaults=noticeDefaults(language);
        const line=add(body,'small',(design.hintText||'').trim()||defaults.hintText,'hint');
        line.append(document.createTextNode('\u2060'));
        const button=add(line,'button','i','info');
        const box=add(line,'span',(design.hintDetails||'').trim()||defaults.hintDetails,'details');
        box.id=prefix+'details-'+(++noticeId);
        box.hidden=true;
        box.setAttribute('role','tooltip');
        button.setAttribute('aria-label',language==='ru'?'Как работает виджет':'How the widget works');
        button.setAttribute('aria-describedby',box.id);
        button.setAttribute('aria-expanded','false');
        // Use the top layer to avoid clipping in the scrolling floating panel.
        const topLayer=typeof box.showPopover==='function';
        if(topLayer)box.popover='manual';
        let timer,pinned=false;
        function position(){
            if(box.hidden || !topLayer)return;
            const r=button.getBoundingClientRect(), w=document.documentElement.clientWidth;
            const above=r.top, below=window.innerHeight-r.bottom;
            if(above<0 || below<0 || r.right<0 || r.left>w)return hide();
            box.style.maxHeight=Math.max(0,Math.max(above,below)-12)+'px';
            box.style.left=Math.max(8,Math.min(w-box.offsetWidth-8,r.left+(r.width-box.offsetWidth)/2))+'px';
            box.style.top=(below>=above?r.bottom+3:r.top-box.offsetHeight-3)+'px';
        }
        function outside(e){if(!line.contains(e.target))hide();}
        function escape(e){
            if(e.key==='Escape'){e.stopPropagation();hide();}
        }
        function show(){
            clearTimeout(timer);
            if(!box.hidden)return;
            box.hidden=false;
            if(topLayer)box.showPopover();
            button.setAttribute('aria-expanded','true');
            document.addEventListener('keydown',escape,true);
            document.addEventListener('pointerdown',outside,true);
            window.addEventListener('resize',position);
            window.addEventListener('scroll',position,true);
            position();
        }
        function hide(){
            clearTimeout(timer);
            pinned=false;
            if(box.hidden)return;
            if(topLayer && box.isConnected)box.hidePopover();
            box.hidden=true;
            button.setAttribute('aria-expanded','false');
            document.removeEventListener('keydown',escape,true);
            document.removeEventListener('pointerdown',outside,true);
            window.removeEventListener('resize',position);
            window.removeEventListener('scroll',position,true);
        }
        button.onfocus=show;
        button.onblur=e=>{if(e.relatedTarget!==box)hide();};
        box.onblur=e=>{if(e.relatedTarget!==button)hide();};
        button.onclick=()=>{
            if(pinned)hide();
            else {show();pinned=true;}
        };
        for(const node of [button,box]){
            node.onpointerenter=e=>{if(e.pointerType!=='touch')show();};
            node.onpointerleave=()=>{
                if(!pinned && document.activeElement!==button)timer=setTimeout(hide,200);
            };
        }
        return hide;
    }

    function mount(root, [names, settings, questions, language = 'en', heading = '', design = {}, free = null], simulate) {
        const ru = language === 'ru', t = (en,local) => ru ? local : en;
        const labelFor = id => serviceLabel(id, language);
        const [, named, horizontal, floating, , corner, x, y] = settings;
        const custom = free && free.mode !== 'preset', only = custom && free.mode === 'own';
        const multiple = !only && (questions.length > 1 || custom);
        const single = names.length === 1 && multiple;
        let active = null, field, draft = '', trigger, popup;
        function add(parent, tag, text = '', cls = '') {
            const node = document.createElement(tag);
            if (tag === 'button') node.type = 'button';
            node.textContent = text;
            if (cls) node.className = prefix + cls;
            parent.append(node);
            return node;
        }
        root.replaceChildren();
        root.lang = ru ? 'ru' : 'en';
        const put = (k,v) => root.style.setProperty('--'+prefix+k, v);
        const style = design.style || 'outline';
        root.classList.add(prefix+style, prefix+(design.theme || 'light'));
        if(design.inputStyle==='bar')root.classList.add(prefix+'bar');
        const size = design.size || 38;
        if (root.style.setProperty) {
            const vars = {size:size+'px',radius:(design.radius ?? 50)+'px',icon:(design.icon || Math.round(size*.54))+'px',
                gap:(design.gap ?? 8)+'px',margin:(design.margin ?? 12)+'px',align:design.align||'start'};
            const units = {fontSize:'px',duration:'ms',menuRadius:'px'};
            for (const [k,v] of Object.entries(design)) {
                if (['bg','fg','border','hover','hoverText','focus','label','inputBg','inputText','menuBg','menuText','menuBorder','layer','font'].includes(k) || own(units,k))
                    vars[k]=v+(units[k]||'');
                if (['shadow','menuShadow'].includes(k)) vars[k]=['none','0 3px 12px #11224020','0 8px 26px #11224045'][v];
            }
            // SVG fill requires a single color even when the button uses a gradient.
            if (vars.hover) vars.hoverIcon=vars.hover.match(/#[a-f0-9]{6,8}/i)?.[0] || '#284cd8';
            for (const [k,v] of Object.entries(vars)) put(k,v);
        }
        if (design.colors!==false || style==='brand') root.classList.add(prefix+'color');
        if (design.hideNames) root.classList.add(prefix+'compact');
        const mobile = () => simulate ? root.parentElement?.clientWidth<=480 : window.matchMedia?.('(max-width: 600px)').matches;
        const phone = design.mobile || 'same';
        const inline = !(floating && !(phone==='inline' && mobile()));
        const hybrid = design.sticky && !floating && !(phone==='inline' && mobile());
        if (phone==='off' && mobile()) { root.hidden=true;return; }
        if(inline)root.classList.add(prefix+(design.layout || 'inline'));
        let body=root, launcher, toggle;
        if (!inline || hybrid) {
            const anchor=hybrid ? add(root,'div','','anchor') : null;
            const shell=hybrid ? add(root,'div','','shell') : root;
            shell.classList.add(prefix+'floating',prefix+(corner%2?'west':'east'),prefix+(corner<2?'south':'north'));
            shell.style[corner % 2 ? 'left' : 'right'] = x+'px';
            shell.style[corner < 2 ? 'bottom' : 'top'] = y+'px';
            shell.style.maxWidth='calc(100% - '+(x+8)+'px)';
            shell.style.maxHeight='calc(100% - '+(y+8)+'px)';
            launcher=add(shell,'button',t('Ask AI','Спросить ИИ'),'launch');
            body=add(hybrid ? anchor : shell,'div','','body');
            const round=design.launcher==='circle';
            if(round){
                launcher.classList.add(prefix+'round');
                shell.classList.add(prefix+'mini');
            }
            toggle = open => {
                shell.style.width=open?'348px':'fit-content';
                const title=open?t('Close','Закрыть'):t('Ask AI','Спросить ИИ');
                if(round){
                    if(open)launcher.textContent='×';
                    else launcher.innerHTML=bubble;
                    launcher.title=title;
                    launcher.setAttribute('aria-label',title);
                }else launcher.textContent=title;
                launcher.setAttribute('aria-expanded',String(open));
                body.hidden=!open;
                if(open) body.querySelector('button,input,textarea')?.focus({preventScroll:true});
                else close();
            };
            launcher.onclick=()=>toggle(body.hidden);
            if(hybrid){
                shell.hidden=true;
                const view=simulate ? root.parentElement : null;
                function update(){
                    const bounds=anchor.getBoundingClientRect();
                    const passed=bounds.bottom < (view ? view.getBoundingClientRect().top : 0);
                    if(view && passed)shell.style.transform='translateY('+view.scrollTop+'px)';
                    if(passed===!shell.hidden)return;
                    shell.hidden=!passed;
                    if(passed){
                        anchor.style.height=bounds.height+'px';
                        shell.append(body);
                        toggle(false);
                    }else{
                        anchor.append(body);anchor.style.height='';body.hidden=false;
                    }
                }
                if(typeof IntersectionObserver!=='undefined'){
                    const observer=new IntersectionObserver(update,{root:view});
                    observer.observe(anchor);
                    view?.addEventListener('scroll',update,{passive:true});
                    root.c0dxDispose=()=>{
                        observer.disconnect();
                        view?.removeEventListener('scroll',update);
                    };
                }
            }else {
                toggle(false);
                if(simulate && root.parentElement){
                    const view=root.parentElement;
                    const pin=()=>{shell.style.transform='translateY('+view.scrollTop+'px)';};
                    view.addEventListener('scroll',pin,{passive:true});pin();
                    root.c0dxDispose=()=>view.removeEventListener('scroll',pin);
                }
            }
        }
        const row=add(body,'div','','row');
        const title=heading || (multiple || only ? t('Ask AI','Спросить у ИИ') : questions[0][0]);
        if(design.heading!=='hidden' && (heading || !single)) {
            const h=add(row,'strong',title);
            h.className=prefix+(design.heading||'left');
        }
        const menu=add(body,'div');
        menu.hidden=true;
        const status=add(body,'small','','status');
        status.setAttribute('role','status');
        function close(restore=false) {
            hidePopup();
            if (!active) return;
            const old=active;
            active=null;
            old.setAttribute('aria-expanded','false');
            menu.hidden=true;
            menu.replaceChildren();
            if(restore)old.focus();
        }
        function send(name,index) {
            if(simulate)return simulate(name,index);
            const payload=questions[index][1];
            const text=typeof payload==='string'?payload:payload[name];
            if(!text)return;
            window.open(destination(name,text),'_blank','noopener,noreferrer');
            close();
        }
        function ask(name){
            const value=field.value;
            if(!value.trim() && !free.required && free.backup?.[name]) {
                return launch(name, free.backup[name]);
            }
            const text=compose(free.parts[name],value,free.limit);
            if(text===null){
                field.setCustomValidity(!value.trim()?t('Enter a question.','Введите вопрос.'):t('Shorten the question or remove control characters.','Сократите вопрос или уберите управляющие символы.'));
                field.reportValidity();field.focus();return;
            }
            launch(name,text);
        }
        function launch(name,text){
            const url=destination(name,text);
            if(url.length>8000){
                status.textContent=t('Link too long. Shorten the question.','Ссылка слишком длинная. Сократите вопрос.');
                return;
            }
            if(simulate)return simulate(name,-1,text);
            window.open(url,'_blank','noopener,noreferrer');
        }
        function input(parent,name){
            const line=add(parent,'div','','input');
            field=add(line,free.multi?'textarea':'input');
            if(!free.multi)field.type='text';
            field.autocomplete='off';
            field.maxLength=free.limit;
            field.placeholder=free.placeholder||t('Ask about this page','Ваш вопрос о странице');
            field.setAttribute('aria-label',field.placeholder);
            field.value=draft;
            field.oninput=()=>{draft=field.value;field.setCustomValidity('');status.textContent='';};
            field.onkeydown=e=>{
                if(e.key!=='Enter'||e.isComposing||free.multi)return;
                e.preventDefault();
                if(name || names.length===1)ask(name||names[0]);
                else {row.querySelector('button').focus();status.textContent=t('Choose an AI service.','Выберите ИИ-сервис.');}
            };
            if(name){
                const title=t('Ask','Спросить')+' · '+labelFor(name);
                const submit=add(line,'button',design.inputStyle==='bar'?'':title,'submit');
                if(design.inputStyle==='bar'){
                    submit.innerHTML='<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24"><path d="M21 3 3 10.5l7.5 3L13.5 21 21 3Zm0 0L10.5 13.5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>';
                }
                submit.title=title;submit.setAttribute('aria-label',title);
                submit.onclick=()=>ask(name);
            }
        }
        if(only)input(row);
        function show(name,button,keyboard){
            const same=active===button && !!button && button!==trigger;
            close();
            if(same)return;
            if(button){
                active=button;
                if(button!==trigger)button.setAttribute('aria-expanded','true');
            }
            menu.hidden=false;
            add(menu,'small',t('Selected service · ','Выбранный сервис · ')+labelFor(name));
            const list=add(menu,'div','',(design.order??horizontal)?'row':'list');
            questions.forEach(([label,payload],j)=>{
                if(typeof payload!=='string'&&!payload[name])return;
                add(list,'button',label).onclick=()=>send(name,j);
            });
            if(custom && free.parts[name])input(menu,name);
            if(keyboard)(list.firstElementChild||field)?.focus();
        }
        function hidePopup(restore=false){
            if(!popup)return;
            popup.hidden=true;trigger.setAttribute('aria-expanded','false');
            if(restore)trigger.focus();
        }
        function choose(name,b,e){
            hidePopup(true);
            if(only)ask(name);
            else if(multiple)show(name,b,e.detail===0);
            else send(name,0);
        }
        function mark(b,name,withName){
            b.innerHTML=icon(name); // Static SVG literals only.
            b.classList.add(prefix+name);
            if(withName){
                const text=add(b,'span',labelFor(name),'name');
                text.lang=root.lang;
            }else b.classList.add(prefix+'icon');
            b.title=labelFor(name);
            b.setAttribute('aria-label',b.title+' — '+(multiple?t('choose a question','выбрать вопрос'):t('send the prompt','отправить запрос')));
        }
        if(design.layout==='menu' && names.length>1){
            trigger=add(row,'button','','trigger');
            if(design.stack!==false)trigger.innerHTML=names.map(icon).join('');
            trigger.append(document.createTextNode(t('Choose AI ▾','Выбрать ИИ ▾')));
            trigger.setAttribute('aria-haspopup','menu');
            popup=add(row,'div','','popup');
            popup.setAttribute('role','menu');hidePopup();
            const items=names.map(name=>{
                const b=add(popup,'button');
                mark(b,name,true);b.tabIndex=-1;b.setAttribute('role','menuitem');
                b.onclick=e=>choose(name,trigger,e);return b;
            });
            function open(last){
                popup.hidden=false;trigger.setAttribute('aria-expanded','true');
                const r=row.getBoundingClientRect(),a=trigger.getBoundingClientRect();
                const bounds=simulate?root.parentElement.getBoundingClientRect():{top:0,bottom:innerHeight};
                const above=a.top-bounds.top,below=bounds.bottom-a.bottom;
                const up=below<popup.offsetHeight+6 && above>below;
                popup.style.left=Math.max(0,Math.min(r.width-popup.offsetWidth,(design.end?a.right-popup.offsetWidth:a.left)-r.left))+'px';
                popup.style.top=(up?a.top-r.top-popup.offsetHeight-4:a.bottom-r.top+4)+'px';
                items[last?items.length-1:0].focus({preventScroll:true});
            }
            trigger.onclick=()=>popup.hidden?open(false):hidePopup();
            trigger.onkeydown=e=>{
                if(['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();open(e.key==='ArrowUp');}
            };
            popup.onkeydown=e=>{
                if(e.key==='Escape'){e.stopPropagation();hidePopup(true);return;}
                if(e.key==='Tab'){hidePopup(true);return;}
                const i=items.indexOf(e.target),n=items.length;
                let next=({ArrowDown:(i+1)%n,ArrowUp:(i+n-1)%n,Home:0,End:n-1})[e.key];
                if(e.key.length===1 && e.key!==' ')next=items.findIndex(b=>b.title.toLowerCase().startsWith(e.key.toLowerCase()));
                if(Number.isInteger(next)&&next>=0){e.preventDefault();items[next].focus();}
            };
        }else for(const name of names){
            const b=add(row,single?'span':'button');
            mark(b,name,single||(design.names??named));
            if(single)show(name);
            else{
                if(multiple)b.setAttribute('aria-expanded','false');
                b.onclick=e=>choose(name,b,e);
            }
        }
        if(custom)add(body,'small',t('Do not enter personal or confidential data. Your question goes to the selected AI service and may remain in browser history.','Не указывайте персональные и конфиденциальные данные. Вопрос получит выбранный ИИ-сервис. Текст может остаться в истории браузера.'));
        if(design.hint!==false){
            const hideNotice=addNotice(add,body,design,language);
            const dispose=root.c0dxDispose;
            root.c0dxDispose=()=>{hideNotice();dispose?.();};
        }
        root.onkeydown=e=>{if(e.key==='Escape'){
            if(active)close(true);
            else if(launcher && !launcher.parentElement.hidden){toggle(false);launcher.focus();}
        }};
        root.onfocusout=e=>{if(e.relatedTarget && !root.contains(e.relatedTarget))close();};
        if(!simulate)document.addEventListener('click',e=>{if(!root.contains(e.target))close();});
    }
    if (typeof module !== 'undefined' && module.exports) module.exports = {destination, mount, compose};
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
        admin.c0dxAskAiNotice = noticeDefaults(admin.lang);
        admin.c0dxAskAiPreview = mount;
        admin.c0dxAskAiIcon = icon;
        admin.c0dxAskAiBubble = bubble;
        admin.c0dxAskAiDestination = destination;
        admin.c0dxAskAiLabel = id => serviceLabel(id, admin.lang);
    }
})();
