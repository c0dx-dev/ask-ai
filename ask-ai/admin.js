(()=>{
const root=document.querySelector('.c0dx-ask-ai-admin');
const form=document.getElementById('c0dx-ask-ai-save');
const $=s=>root.querySelector(s),get=id=>$('#c0dx-ask-ai-'+id),srv=get('services'),items=get('items'),choice=get('choice'),controls=[...root.querySelectorAll('article section select,article section input[type=number]')],status=$('output');
const make=(name,key,type,questions)=>({name,key,settings:[0,0,0,0,type,0,16,16],questions});
let [groups,providers]=JSON.parse(form.elements.widgets.value);
let index=Math.min(Number(form.elements.widget.value),groups.length-1);
const capture=()=>JSON.stringify([groups,providers]);let saved=capture();
function el(parent,tag,value){let b=document.createElement(tag);if(tag==='button')b.className='button';if(value)b.textContent=value;parent.append(b);return b}
function order(){
 srv.replaceChildren();
 providers.forEach((p,i)=>{
 const row=el(srv,'section'),label=el(row,'label'),cb=el(label,'input');cb.type='checkbox';cb.checked=p[1];el(label,'span',p[0]);cb.onchange=()=>{p[1]=cb.checked;update()};
 for(const step of [-1,1]){const b=el(row,'button',step<0?'↑ Выше':'↓ Ниже');b.disabled=!providers[i+step];b.setAttribute('aria-label',p[0]+' '+b.textContent);b.onclick=()=>{providers.splice(i+step,0,providers.splice(i,1)[0]);order();update();srv.children[i+step].querySelector('input').focus()}}
 })
}
function preview(g){
 const [pos,named,line,float,type,corner,x,y]=g.settings,screen=get('screen'),names=providers.filter(p=>p[1]).map(p=>p[0]),qs=g.questions;
 screen.replaceChildren();get('result').textContent='';
 if(pos===3||!names.length){screen.textContent=pos===3?'Виджет отключён':'Включите хотя бы один сервис';return}
 el(screen,'h2',['Заголовок статьи','Описание услуги','Карточка товара'][type]);
 const body=el(screen,'div');body.className='c0dx-ask-ai-text';
 const widget=el(screen,'div');widget.id='c0dx-ask-ai-widget';
 if(!float && pos!==2)screen.insertBefore(widget,body);

 widget.className='c0dx-ask-ai';
 root.c0dxAskAiPreview(widget,[names,g.settings,qs],(name,j)=>{
    get('result').textContent='Вопрос '+(j+1)+' → '+name+'. Отправка отключена.';
 });
}
function update(){
 const g=groups[index],s=g.settings,pos=s[0],auto=pos===1||pos===2;
 controls[2].disabled=g.questions.length===1;
 controls[4].parentElement.hidden=!auto;
 controls[0].options[1].textContent=s[3]?'Автоматически':'Перед содержимым';controls[0].options[2].hidden=!!s[3];controls[0].options[2].disabled=!!s[3];
 get('offset').hidden=!s[3];get('snippets').hidden=pos!==0;
 const [short,php]=get('snippets').querySelectorAll('code');
 short.textContent='[c0dx_ask_ai group="'+g.key+'"]';
 php.textContent="<?php if ( function_exists( 'c0dx_ask_ai_render' ) ) { echo c0dx_ask_ai_render( '"+g.key+"' ); } ?>";
 get('help').textContent=pos===3?'Виджет скрыт.':pos===0?(s[3]?'Вставка определяет, на какой странице появится плавающий блок.':'Используйте один способ вставки. В примере виджет показан над текстом.'):(s[3]?'Положение задано относительно окна. Проверьте, не перекрывает ли блок элементы сайта.':'Границы содержимого задаёт тема. Проверьте результат на сайте. Если блок не на месте или отсутствует, используйте ручную вставку.');
 status.textContent=capture()===saved?'':'Есть несохранённые изменения';
 preview(g)
}
function draw(open=0){
 const g=groups[index],list=g.questions;
 choice.replaceChildren();groups.forEach(v=>el(choice,'option',v.name||'Без названия'));choice.selectedIndex=index;get('name').value=g.name;
 controls.forEach((c,i)=>{if(i>5)c.value=g.settings[i];else c.selectedIndex=g.settings[i]});items.replaceChildren();
 list.forEach((pair,j)=>{
 const d=document.createElement('details');d.open=j===open;
 d.innerHTML='<summary></summary><div><label>Подпись для посетителя<input type="text"></label><label>Шаблон запроса<textarea></textarea></label><small>Вставить переменную</small><br></div>';
 const [s,body]=d.children,t=body.querySelector('input'),a=body.querySelector('textarea');
 const heading=()=>s.textContent=(j+1)+'. '+(pair[0]||'Новый вопрос');heading();
 t.value=pair[0];a.value=pair[1];t.oninput=()=>{pair[0]=t.value;heading();update()};a.oninput=()=>{pair[1]=a.value;update()};
 function button(title,fn,disabled=false){const b=document.createElement('button');b.className='button button-small';b.textContent=title;b.onclick=fn;b.disabled=disabled;body.append(b)}
 for(const token of ['url','title','site_name','lang'])button('['+token+']',()=>{a.setRangeText('['+token+']',a.selectionStart,a.selectionEnd,'end');a.focus();a.oninput()});
 body.append(document.createElement('hr'));
 button('↑ Выше',()=>{list.splice(j-1,0,list.splice(j,1)[0]);draw(j-1)},j===0);
 button('↓ Ниже',()=>{list.splice(j+1,0,list.splice(j,1)[0]);draw(j+1)},j===list.length-1);
 button('Удалить',()=>{list.splice(j,1);draw(Math.max(0,j-1))},list.length===1);
 items.append(d)
 });update()
}

choice.onchange=()=>{index=choice.selectedIndex;draw()};
get('name').oninput=e=>{groups[index].name=e.target.value;choice.options[index].textContent=e.target.value||'Без названия';update()};
get('new').onclick=()=>{index=groups.length;groups.push(make('Новый виджет '+(index+1),'widget-'+(index+1),1,[['Кратко о странице','Кратко перескажи страницу [url]']]));draw();get('name').select()};
controls.forEach((c,i)=>{c.onchange=()=>{let s=groups[index].settings;
 if(i>5){s[i]=Math.max(0,Math.min(96,Math.round(Number(c.value)||0)));c.value=s[i]}
 else s[i]=c.selectedIndex;
 if(s[3]&&s[0]===2)controls[0].selectedIndex=s[0]=1;
 update()}});
get('add').onclick=()=>{const n=groups[index].questions.push(['','']);draw(n-1);items.lastElementChild.querySelector('input').focus()};
function validate([label,query]){
 if(!label.trim()||!query.trim())return 'Заполните подпись и шаблон';
 if(/[\[\]]/.test(query.replace(/\[(url|title|site_name|lang)\]/g,'')))return 'Проверьте переменные в квадратных скобках';
 if(!query.includes('[url]'))return 'Добавьте ссылку [url] в шаблон';
 return ''
}

function issue(i){
 const g=groups[i],s=g.settings;
 if(!g.name.trim()||groups.some((v,j)=>j!==i&&v.name.trim().toLowerCase()===g.name.trim().toLowerCase()))return 'Задайте уникальное название виджета';
 if([1,2].includes(s[0])&&groups.some((v,j)=>j!==i&&[1,2].includes(v.settings[0])&&v.settings[4]===s[4]))return 'Для этого типа материала уже задан автовывод. Оставьте один автоматический виджет.';
 return ''
}
$('footer button').onclick=()=>{
 for(const [i,g] of groups.entries()){
 const err=issue(i);if(err){index=i;draw();status.textContent=err;(err.startsWith('Задайте')?get('name'):controls[4]).focus();return}
 for(const [j,pair] of g.questions.entries()){
 const error=validate(pair);if(error){index=i;draw(j);status.textContent=error;items.children[j].querySelector(pair[0].trim()?'textarea':'input').focus();return}}}
 form.elements.widgets.value=capture();form.elements.widget.value=index;form.submit()
};
$('footer button:last-child').onclick=()=>{[groups,providers]=JSON.parse(saved);index=Math.min(index,groups.length-1);order();draw()};
order();draw()
})();
