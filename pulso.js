/* Счётчик чтения: секунды, прокрутка, источник. Нажатия «Купить» и PDF считает сервер, здесь их нет.
   До ответа «Да» ничего не меряет и не шлёт: читает только свою cookie с ответом.
   Окно (okno.js) ждёт событие «pulso:sprosi» на document; кнопки зовут pulsoSoglasie(true|false), ссылка внизу зовёт pulsoOkno().
   Cookie pulso: si.N или no.N, N это номер текста согласия; если текст меняется по сути, увеличить VER, и всех спросят снова.
   Свои устройства: один раз открыть /?owner=roman, снять пометку: /?owner=off. Помеченные не считаются и окна не видят. */
(function(){
var VER='1',DIAS=180,D=document,activo=false,reloj=0,id,seg,max,act,ult,ref;
function lee(n){var m=D.cookie.match(new RegExp('(?:^|; )'+n+'=([^;]*)'));return m?m[1]:''}
function pon(n,v,dias){D.cookie=n+'='+v+'; Max-Age='+dias*86400+'; Path=/; SameSite=Lax'+(location.protocol==='https:'?'; Secure':'')}
function respuesta(){var r=lee('pulso').split('.');return r[1]===VER?r[0]:''}
function pregunta(){D.dispatchEvent(new CustomEvent('pulso:sprosi',{detail:{respuesta:respuesta()}}))}
function pct(){var h=D.documentElement.scrollHeight-D.documentElement.clientHeight;return h<=0?100:Math.min(100,Math.max(0,Math.round(scrollY/h*100)))}
function vivo(){act=Date.now();max=Math.max(max,pct())}
function envia(ya){
if(!activo||!ya&&(seg<5&&max<7||seg===ult))return;ult=seg;
var c=JSON.stringify({tab_rid:id,page:location.pathname,engaged_sec:seg,scroll_pct:max,ref_host:ref});
try{if(navigator.sendBeacon&&navigator.sendBeacon('/api/pulse',new Blob([c],{type:'application/json'})))return}catch(e){}
try{fetch('/api/pulse',{method:'POST',headers:{'Content-Type':'application/json'},body:c,keepalive:true}).catch(function(){})}catch(e){}}
function oculta(){if(D.visibilityState==='hidden'&&(seg>=5||max>=7))envia(true)}
function segundo(){if(D.visibilityState!=='visible'||Date.now()-act>45000)return;seg++;max=Math.max(max,pct());if(seg===6||seg===20||seg>=45&&seg%45===0)envia(false)}
var EV=['scroll','pointerdown','keydown'];
function empieza(){
if(activo||navigator.webdriver||lee('pulso_yo'))return;
activo=true;seg=0;max=0;act=Date.now();ult=-1;ref='';
id=crypto.randomUUID?crypto.randomUUID():Math.random().toString(36).slice(2)+'-'+Date.now().toString(36);
try{if(D.referrer)ref=new URL(D.referrer).hostname}catch(e){}
EV.forEach(function(x){addEventListener(x,vivo,{passive:true})});
D.addEventListener('visibilitychange',oculta);reloj=setInterval(segundo,1000)}
function para(){
if(!activo)return;activo=false;clearInterval(reloj);
EV.forEach(function(x){removeEventListener(x,vivo,{passive:true})});
D.removeEventListener('visibilitychange',oculta)}
window.pulsoSoglasie=function(si){pon('pulso',(si===true?'si.':'no.')+VER,DIAS);
/* сервер ставит ту же cookie сам: поставленную скриптом Safari забывает через 7 дней */
try{fetch('/api/permiso',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({v:si===true?'si':'no'}),keepalive:true}).catch(function(){})}catch(e){}
if(si===true)empieza();else para()};
window.pulsoOkno=pregunta;
var o=/[?&]owner=(roman|off)(?:&|$)/.exec(location.search);
if(o)pon('pulso_yo',o[1]==='roman'?'1':'',o[1]==='roman'?180:0);
if(lee('pulso_yo'))return;
var r=respuesta();if(r==='si')empieza();else if(!r)pregunta();
})();
