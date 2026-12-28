const assert = require('node:assert/strict');
const {destination} = require('../ask-ai/widget.js');
const text = 'Тест 2+2 & 10%\nhttps://example.org/?p=1';
const gpt = new URL(destination('chatgpt', text));
const alice = new URL(destination('alice', text));
assert.equal(gpt.hostname, 'chatgpt.com');
assert.equal(gpt.searchParams.get('q'), text);
assert.equal(alice.hostname, 'alice.yandex.ru');
assert.deepEqual(JSON.parse(alice.searchParams.get('alice_deeplink')), {text});

const {mount} = require('../ask-ai/widget.js');
class Element {
    constructor() {
        this.children = [];
        this.style = {};
        this.classList = {add() {}};
    }
    append(node) { this.children.push(node); }
    replaceChildren() { this.children = []; }
    setAttribute(key, value) { this[key] = value; }
    focus() { this.focused = true; }
    setCustomValidity(message) { this.validationMessage = message; }
    get firstElementChild() { return this.children[0]; }
}
global.document = {
    createElement: () => new Element(),
    createTextNode: value => value,
    addEventListener() {}
};
const names = ['chatgpt', 'alice'];
const questions = [['Summary', 'A'], ['Details', 'B']];
const root = new Element();
const log = [];
const simulate = (...args) => log.push(args);
const options = [0,1,0,0,0,0,16,16];
mount(root, [names, options, questions], simulate);
const [row, menu] = root.children;
assert.ok(menu.hidden);
assert.equal(row.children[2].title, 'Alice AI');
assert.equal(row.children[2]['aria-label'], 'Alice AI — choose a question');
row.children[1].onclick({detail: 1});
assert.ok(!menu.hidden);
row.children[2].onclick({detail: 0});
assert.equal(log.length, 0);
menu.children[1].children[1].onclick();
assert.deepEqual(log.pop(), ['alice', 1]);
root.onkeydown({key:'Escape'});
assert.ok(menu.hidden && row.children[2].focused);
mount(root, [names, options, questions.slice(0,1)], simulate);
root.children[0].children[1].onclick();
assert.deepEqual(log.pop(), ['chatgpt', 0]);
mount(root, [names.slice(0,1), options, questions], simulate);
root.children[1].children[1].children[1].onclick();
assert.deepEqual(log.pop(), ['chatgpt', 1]);

const ruRoot = new Element();
mount(ruRoot, [names, options, questions, 'ru'], simulate);
assert.equal(ruRoot.children[0].children[0].textContent, 'Спросить у ИИ');
const ruAlice = ruRoot.children[0].children[2];
assert.equal(ruAlice.title, 'Алиса AI');
ruAlice.onclick({detail: 1});
ruRoot.children[1].children[1].children[0].onclick();
assert.deepEqual(log.pop(), ['alice', 0]);

const targets = [];
global.window = {open:url => targets.push(url)};
mount(root, [names, options, [['One',{chatgpt:'URL',alice:'Manual excerpt'}]]]);
root.children[0].children[2].onclick();
assert.equal(JSON.parse(new URL(targets.pop()).searchParams.get('alice_deeplink')).text,'Manual excerpt');
mount(root,[names,options,[['One',{chatgpt:'URL'}],['Two',{alice:'Excerpt',chatgpt:'URL'}]]],simulate);
root.children[0].children[2].onclick({detail:1});
assert.equal(root.children[1].children[1].children.length,1);

const {compose} = require('../ask-ai/widget.js');
const literal = '<b>Test & "example"</b> [url] [question] $& + # ?q=two\nПример';
const composed = compose(['Before ', ' after'], literal, 400);
assert.equal(composed,'Before '+literal+' after');
assert.equal(compose(['',''],'   ',100),null);
assert.equal(compose(['',''],'abcd',3),null);
assert.equal(compose(['',''],'a\0b',10),null);
for(const id of [...names,'grok']){
    const target=new URL(destination(id,composed));
    assert.equal(target.origin,id==='alice'?'https://alice.yandex.ru':id==='grok'?'https://grok.com':'https://chatgpt.com');
    assert.equal([...target.searchParams].length,1);
    assert.equal(target.hash,'');
    assert.equal(id==='alice'?JSON.parse(target.searchParams.get('alice_deeplink')).text:target.searchParams.get('q'),composed);
}

const customInput={mode:'both',parts:{chatgpt:['',' URL']},required:true,limit:200};
for(const hint of [false,true]){
    const panel=new Element();
    mount(panel,[names,options,questions,'en','',{hint},customInput],simulate);
    assert.equal(panel.children.some(el=>el.className==='c0dx-ask-ai-hint'),hint);
    assert.ok(panel.children.some(el=>el.textContent.includes('confidential')));
}
for(const corner of [0,1,2,3]){
    const shell=new Element();
    mount(shell,[names,[0,0,0,1,0,corner,16,16],questions,'en','',{launcher:'circle'}],simulate);
    const [launch,body]=shell.children;
    assert.equal(launch['aria-expanded'],'false');
    assert.equal(launch['aria-label'],'Ask AI');
    body.querySelector=()=>null;
    launch.onclick();
    assert.equal(body.hidden,false);
    assert.equal(launch['aria-label'],'Close');
    launch.onclick();
    assert.equal(body.hidden,true);
}

// All providers must receive only the composed text, with no access to the opener.
for (const id of [...names,'grok']) {
    const panel = new Element();
    const calls = [];
    global.window = {open: (...args) => calls.push(args)};
    mount(panel, [[id],options,[],'en','',{},{
        mode:'own',multi:true,parts:{[id]:['Before ',' after']},required:true,limit:2000
    }]);
    const row = panel.children[0];
    const input = row.children.find(el=>el.className==='c0dx-ask-ai-input').firstElementChild;
    const service = row.children.find(el=>el.onclick);
    input.value = literal;
    input.oninput();
    assert.equal(calls.length,0);
    service.onclick({detail:1});
    assert.deepEqual(calls,[[destination(id,composed),'_blank','noopener,noreferrer']]);
    input.value = 'я'.repeat(1500);
    service.onclick({detail:1});
    assert.equal(calls.length,1);
    const preset = new Element();
    const longText = 'я'.repeat(1500);
    mount(preset,[[id],options,[['Summary',longText]]]);
    preset.children[0].children.find(el=>el.onclick).onclick({detail:1});
    assert.deepEqual(calls[1],[destination(id,longText),'_blank','noopener,noreferrer']);
}
