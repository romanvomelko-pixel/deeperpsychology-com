/* Окно согласия на статистику. Сам ничего не считает, не хранит и не шлёт: спрашивает pulso.js событием pulso:sprosi, ответ отдаёт в pulsoSoglasie(true|false).
   На странице помощи само не открывается и прячется, пока на экране телефоны помощи. */
(function(){
var T={
es:['Estadística','¿Podemos contar tu visita?','Nos ayuda saber qué se lee aquí y cuánto tiempo. Si dices que sí, medimos los segundos de lectura, hasta dónde bajas y de qué sitio vienes. Tu respuesta se guarda en una cookie. Puedes cambiarla al pie de cualquier página.','Más en Privacidad','Sí','No'],
de:['Statistik','Dürfen wir deinen Besuch mitzählen?','Wir möchten wissen, was hier gelesen wird und wie lange. Bei Ja messen wir die Lesezeit, wie weit du scrollst und von welcher Website du kommst. Deine Antwort steht in einem Cookie. Ändern kannst du sie unten auf jeder Seite.','Mehr im Datenschutz','Ja','Nein'],
en:['Statistics','May we count your visit?','It helps us to know what gets read here and for how long. If you say yes, we measure reading time, how far you scroll, and which site you came from. Your answer is kept in a cookie. You can change it at the bottom of any page.','More under Privacy','Yes','No']
}[document.documentElement.lang],D=document,caja,forzada=false,antes=null;
if(!T)return;
var enlace=D.getElementById('ajustes-estadistica'),priv=enlace&&enlace.dataset.privacidad||'/',ayuda=enlace&&enlace.dataset.ayuda,vista=false;
function cerrar(si){caja.hidden=true;if(window.pulsoSoglasie)window.pulsoSoglasie(si);if(forzada&&antes)antes.focus();forzada=false}
function crear(){
caja=D.createElement('section');caja.className='aviso-e';caja.hidden=true;caja.setAttribute('aria-label',T[0]);
var t=D.createElement('p');t.className='t';t.textContent=T[1];t.tabIndex=-1;
var p=D.createElement('p');p.textContent=T[2]+' ';var a=D.createElement('a');a.href=priv;a.textContent=T[3];p.appendChild(a);
var b=D.createElement('div');[[T[4],true],[T[5],false]].forEach(function(x){var k=D.createElement('button');k.type='button';k.textContent=x[0];k.addEventListener('click',function(){cerrar(x[1])});b.appendChild(k)});
caja.append(t,p,b);D.body.appendChild(caja)}
function pinta(){if(caja&&pide)caja.hidden=vista&&!forzada}
var pide=false;
D.addEventListener('pulso:sprosi',function(){if(!forzada&&location.pathname===ayuda)return;if(!caja)crear();pide=true;pinta();if(forzada)caja.querySelector('.t').focus()});
D.addEventListener('click',function(e){if(caja&&e.target.closest&&e.target.closest('.aviso-e button'))pide=false});
if(enlace){enlace.addEventListener('click',function(){antes=enlace;forzada=true;if(window.pulsoOkno)window.pulsoOkno()})}
var s=D.getElementById('ayuda')||D.getElementById('hilfe')||D.getElementById('help');
if(s&&'IntersectionObserver'in window)new IntersectionObserver(function(x){vista=x[x.length-1].isIntersecting;pinta()}).observe(s);
})();
