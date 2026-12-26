/* Útlit Sölden-appsins: valið, hausinn (himinn, snjór, flugeldar, kláfur) og ræsiskjárinn. Litir og letur eru í CSS undir html[data-look]. */
(function(){
"use strict";
var R=document.documentElement,LS="so-look",
 U=[["morgun","#4E82B6"],["plakat","#15304A"],["bikar","#0B2C7A"],["apres","#08031A"],["aramot","#050403"],["nott","#081426"]],
 T={is:{b:"Útlit",h:"Veldu útlit",loka:"Loka",n:{morgun:["Morgunroði","Bjart og læsilegt í sól"],plakat:["Plakat ’72","Eins og gamalt skíðaplakat"],bikar:["Heimsbikar","Rauð og blá hlið, tímataka"],apres:["Après","Neonljós eftir lokun"],aramot:["Áramót","Svart, gull og flugeldar"],nott:["Alpanótt","Tunglskin og dökkur himinn"]}},
  en:{b:"Look",h:"Choose a look",loka:"Close",n:{morgun:["Alpenglow","Bright and easy to read in the sun"],plakat:["Poster ’72","Like a vintage ski poster"],bikar:["World Cup","Red and blue gates, race timing"],apres:["Après","Neon lights after last lift"],aramot:["New Year’s Eve","Black, gold and fireworks"],nott:["Alpine Night","Moonlight and a dark sky"]}},
  fr:{b:"Thème",h:"Choisir un thème",loka:"Fermer",n:{morgun:["Aurore","Clair et lisible au soleil"],plakat:["Affiche 72","Comme une vieille affiche de ski"],bikar:["Coupe du monde","Portes rouges et bleues, chrono"],apres:["Après","Néons après la fermeture"],aramot:["Réveillon","Noir, or et feux d’artifice"],nott:["Nuit alpine","Clair de lune et ciel sombre"]}},
  de:{b:"Design",h:"Design wählen",loka:"Schließen",n:{morgun:["Alpenglühen","Hell und gut lesbar in der Sonne"],plakat:["Plakat ’72","Wie ein altes Skiplakat"],bikar:["Weltcup","Rote und blaue Tore, Zeitnahme"],apres:["Après","Neonlicht nach der letzten Bahn"],aramot:["Silvester","Schwarz, Gold und Feuerwerk"],nott:["Alpennacht","Mondlicht und dunkler Himmel"]}}},
 t=function(){return T[window.MAL]||T.is},K=U.map(function(u){return u[0]}),
 litid=function(){var k=R.getAttribute("data-look");return K.indexOf(k)<0?K[0]:k},
 kyrr=function(){return matchMedia("(prefers-reduced-motion:reduce)").matches},$=function(q){return document.querySelector(q)},$$=function(q){return[].slice.call(document.querySelectorAll(q))};

/* --- skipta um útlit: nýja útlitið opnast í hring frá fingrinum --- */
function merkja(k){$$("[data-utl]").forEach(function(b){b.setAttribute("aria-pressed",String(b.dataset.utl===k))});var n=$("#utlNafn");if(n)n.textContent=t().n[k][0]}
function setja(k){R.setAttribute("data-look",k);var u=U[K.indexOf(k)],m=$('meta[name="theme-color"]');if(m)m.content=u[1];try{localStorage.setItem(LS,k)}catch(e){}merkja(k);dispatchEvent(new Event("utlit"))}
var naest=0;
function velja(k,x,y){if(k===litid())return;var nr=++naest,bida=Promise.race([hlada(k),new Promise(function(r){setTimeout(r,1400)})]);
 merkja(k);bida.then(function(){if(nr!==naest)return;
  if(!document.startViewTransition||kyrr()){setja(k);ferd();return}
  R.classList.add("utl-vt");var v=document.startViewTransition(function(){setja(k)});
  v.ready.then(function(){var r=Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y));
   R.animate({clipPath:["circle(0px at "+x+"px "+y+"px)","circle("+r+"px at "+x+"px "+y+"px)"]},{duration:680,easing:"cubic-bezier(.45,0,.15,1)",pseudoElement:"::view-transition-new(root)"})}).catch(function(){});
  v.finished.finally(function(){R.classList.remove("utl-vt")});ferd()})}
function ferd(){var o=$("#heroO");if(!o||kyrr())return;o.classList.remove("ferd");void o.offsetWidth;o.classList.add("ferd")}
var LETUR={morgun:["800 20px Bricolage"],plakat:["400 20px Shrikhand",'700 20px "Sofia Cond"'],bikar:['800 20px "Kanit X"','800 20px "Saira Cond"','600 20px "Saira Cond"'],apres:['400 20px "Tilt Neon"'],aramot:["400 20px Limelight","700 20px Antonio","500 20px Antonio"],nott:['800 20px "Barlow Condensed"']},til={};
function mynd(s){return new Promise(function(r){var i=new Image();i.onload=i.onerror=r;i.src=s;if(i.decode)i.decode().then(r,r)})}
function hlada(k){if(!til[k]){var f=(LETUR[k]||[]).map(function(q){return document.fonts?document.fonts.load(q,"Sölden 26"):0});til[k]=Promise.all(f.concat([mynd("fjall-"+k+"-1.webp"),k==="morgun"?mynd("fjall-dogun-1.webp"):0]))["catch"](function(){})}return til[k]}

/* --- valið sjálft: blað neðst á skjánum, síðan sést á bak við --- */
function spjald(k){var n=t().n[k];return'<button type="button" class="utl-k" data-utl="'+k+'" data-look="'+k+'" aria-pressed="'+(k===litid())+'"><span class="utl-m" aria-hidden="true"><i class="utl-h"></i><i class="utl-f"></i><b>S<u>O<svg viewBox="0 0 100 112"><use href="#klafur"/></svg><svg viewBox="0 0 100 112"><use href="#klafur"/></svg></u><s>LDEN</s></b></span><strong>'+n[0]+"</strong><small>"+n[1]+"</small></button>"}
var blad=null;
function opna(){if(blad){loka();return}K.forEach(hlada);blad=document.createElement("div");blad.className="utl";blad.setAttribute("role","dialog");blad.setAttribute("aria-modal","false");blad.setAttribute("aria-label",t().h);
 blad.innerHTML='<div class="utl-s"><span class="utl-g" aria-hidden="true"></span><div class="utl-t"><b>'+t().h+'</b><button type="button" class="utl-x" aria-label="'+t().loka+'">✕</button></div><div class="utl-l">'+K.map(spjald).join("")+"</div></div>";
 document.body.appendChild(blad);var l=blad.querySelector(".utl-l"),v=blad.querySelector('[aria-pressed="true"]');if(v)l.scrollLeft=v.offsetLeft-(l.clientWidth-v.offsetWidth)/2;
 blad.querySelector(".utl-x").addEventListener("click",loka);draga(blad.querySelector(".utl-s"));
 l.addEventListener("click",function(e){var b=e.target.closest("[data-utl]");if(!b)return;velja(b.dataset.utl,e.clientX||innerWidth/2,e.clientY||innerHeight);b.scrollIntoView({behavior:"smooth",inline:"center",block:"nearest"})});
 setTimeout(function(){document.addEventListener("pointerdown",utan,true)},0);if(v)v.focus({preventScroll:true})}
function utan(e){if(blad&&!blad.contains(e.target)&&!(e.target.closest&&e.target.closest("#utlBtn,#heroO")))loka()}
function loka(){if(!blad)return;var b=blad;blad=null;document.removeEventListener("pointerdown",utan,true);b.classList.add("ut");setTimeout(function(){b.remove()},kyrr()?0:240);var u=$("#utlBtn");if(u)u.focus({preventScroll:true})}
function draga(s){var y0=null,d=0;s.addEventListener("pointerdown",function(e){if(e.target.closest("button"))return;y0=e.clientY;d=0;s.style.transition="none";try{s.setPointerCapture(e.pointerId)}catch(_){}});s.addEventListener("pointermove",function(e){if(y0===null)return;d=Math.max(0,e.clientY-y0);s.style.transform="translateY("+d+"px)"});
 var upp=function(){if(y0===null)return;y0=null;s.style.transition="";s.style.transform="";if(d>60)loka()};s.addEventListener("pointerup",upp);s.addEventListener("pointercancel",upp)}
addEventListener("keydown",function(e){if(e.key==="Escape"&&blad)loka()});

/* --- himinninn og það sem hreyfist í hausnum --- */
function hreyfing(){var hero=$("#hero"),bak=$("#sky"),fram=$("#fx");if(!hero||!bak||!fram||!bak.getContext)return;
 var B=bak.getContext("2d"),F=fram.getContext("2d"),W=0,H=0,D=1,k="",sest=true,sidast=0,ogn=[],stj=[],skot=[],nst=0,fug=null,TAU=6.2832,r=Math.random;
 function sn(){var v=typeof snowLevel==="number"?snowLevel:.4;return Math.max(.25,Math.min(1.4,v))}
 function staerd(){var q=hero.getBoundingClientRect();W=q.width;H=q.height;D=Math.min(2,devicePixelRatio||1);[bak,fram].forEach(function(c){c.width=Math.round(W*D);c.height=Math.round(H*D)});B.setTransform(D,0,0,D,0,0);F.setTransform(D,0,0,D,0,0);byrja()}
 function byrja(){k=litid();ogn=[];stj=[];skot=[];nst=0;fug=null;B.clearRect(0,0,W,H);F.clearRect(0,0,W,H);var i,fl=W*H/9000;
  if(k==="nott"||k==="apres"||k==="aramot")for(i=0;i<Math.min(110,fl*2.2);i++)stj.push({x:r()*W,y:Math.pow(r(),1.3)*H*.5,s:.4+r()*1.1,p:r()*TAU,h:.6+r()*1.6});
  var n=k==="nott"?fl*1.5*sn():k==="apres"?fl*1.1*sn():k==="plakat"?18:k==="bikar"?fl*.9*sn():k==="morgun"&&sn()>.75?fl*.8*sn():0;
  for(i=0;i<Math.min(130,n);i++)ogn.push(korn(true));if(kyrr())teikna(0,0)}
 function korn(f){var z=.15+r()*.85;return{x:r()*W,y:f?r()*H:-12,z:z,p:r()*TAU,g:r()}}
 var LIT={aramot:["#FFE9AE","#F2B84E","#FFF7E0","#E9C46A","#FFD27A"]};
 function flugeldur(){var x=W*(.12+.76*r()),y=H*(.07+.21*r());skot.push({x:x,y:H*.5,m:y,v:-(H*.42+r()*H*.1),a:0,s:0,l:LIT.aramot[r()*5|0],g:r()<.3?1:0})}
 function springa(q){var n=q.g?34:46+(r()*18|0),h=q.g?0:r()*TAU,e=52+r()*46;q.a=1;q.e=[];for(var i=0;i<n;i++){var a=h+i/n*TAU+(q.g?0:(r()-.5)*.12),v=e*(q.g?1:.55+r()*.5);q.e.push([q.x,q.y,Math.cos(a)*v,Math.sin(a)*v])}if(!q.g)for(i=0;i<16;i++){a=r()*TAU;v=e*.45*r();q.e.push([q.x,q.y,Math.cos(a)*v,Math.sin(a)*v])}}
 function teikna(tt,dt){var i,q;
  B.clearRect(0,0,W,H);F.clearRect(0,0,W,H);
  if(stj.length){B.fillStyle=k==="aramot"?"#F6DDA0":"#fff";for(i=0;i<stj.length;i++){q=stj[i];B.globalAlpha=(k==="aramot"?.55:.85)*(.45+.55*Math.sin(tt*q.h+q.p));B.beginPath();B.arc(q.x,q.y,q.s,0,TAU);B.fill()}B.globalAlpha=1}
  if(k==="aramot"&&dt){nst-=dt;if(nst<=0&&skot.length<5){flugeldur();if(r()<.35)flugeldur();nst=.9+r()*1.7}
   B.globalCompositeOperation="lighter";skot=skot.filter(function(s){
    if(!s.a){s.y+=s.v*dt;s.v*=1-.9*dt;var g=B.createLinearGradient(0,s.y,0,s.y+34);g.addColorStop(0,"rgba(255,231,170,.9)");g.addColorStop(1,"rgba(255,190,90,0)");B.fillStyle=g;B.fillRect(s.x-1,s.y,2,34);if(s.y<=s.m||s.v>-40)springa(s);return true}
    s.s+=dt;var lf=1-s.s/2.1;if(lf<=0)return false;B.strokeStyle=B.fillStyle=s.l;B.lineCap="round";
    if(s.s<.16){B.globalAlpha=(1-s.s/.16)*.5;var gl=B.createRadialGradient(s.x,s.y,0,s.x,s.y,90);gl.addColorStop(0,s.l);gl.addColorStop(1,"rgba(0,0,0,0)");B.fillStyle=gl;B.fillRect(s.x-90,s.y-90,180,180);B.fillStyle=s.l}
    for(var j=0;j<s.e.length;j++){var e=s.e[j],ox=e[0],oy=e[1];e[2]*=1-1.25*dt;e[3]=e[3]*(1-1.25*dt)+24*dt;e[0]+=e[2]*dt;e[1]+=e[3]*dt;B.globalAlpha=lf*(lf<.45&&(j*7+(tt*22|0))%3===0?.25:.95);B.lineWidth=.6+1.5*lf;B.beginPath();B.moveTo(e[0]-e[2]*.09,e[1]-e[3]*.09);B.lineTo(e[0],e[1]);B.stroke()}
    return true});B.globalAlpha=1;B.globalCompositeOperation="source-over"}
  if(k==="morgun"&&dt){if(!fug){fug={t:-2.2,y:H*(.12+.1*r()),d:r()<.5?1:-1,n:[0,1,2].map(function(j){return[j*17+r()*8,(j%2?-1:1)*(5+r()*7),r()*TAU,7+r()*2]})}}
   fug.t+=dt;var u=fug.t/15;if(u>1){fug=null}else if(u>0){F.strokeStyle="#1B2C42";F.lineWidth=1.5;F.lineCap="round";F.lineJoin="round";fug.n.forEach(function(b){var x=(fug.d>0?-40+u*(W+100):W+40-u*(W+100))-b[0]*fug.d,y=fug.y+b[1]+Math.sin(tt*.7+b[2])*7+Math.sin(u*3.1)*-24,f=Math.sin(tt*b[3]+b[2])*(Math.sin(tt*.45+b[2])>-.2?1:.12),s=5.2;F.globalAlpha=.8;F.beginPath();F.moveTo(x-s,y-f*3.4);F.quadraticCurveTo(x-s*.45,y-f*1.2-1,x,y);F.quadraticCurveTo(x+s*.45,y-f*1.2-1,x+s,y-f*3.4);F.stroke()});F.globalAlpha=1}}
  if(ogn.length){var v=k==="bikar";for(i=0;i<ogn.length;i++){q=ogn[i];if(dt){q.y+=(v?70+q.z*150:k==="plakat"?14+q.z*22:16+q.z*52)*dt;q.x+=(v?-(60+q.z*130):Math.sin(tt*.8+q.p)*9*q.z+4)*dt;if(q.y>H+10||q.x<-14){ogn[i]=korn(false);if(v&&r()<.5){ogn[i].x=W+10;ogn[i].y=r()*H*.8}continue}if(q.x>W+12)q.x=-8}
    var d=Math.max(0,Math.min(1,(H*.93-q.y)/(H*.22)));if(d<=0)continue;
    if(k==="apres"){F.fillStyle=q.g<.4?"#FF8CC6":q.g<.75?"#8DF0F8":"#fff";F.globalAlpha=(.3+q.z*.6)*d;F.beginPath();F.arc(q.x,q.y,.6+q.z*1.7,0,TAU);F.fill()}
    else if(v){F.strokeStyle="#fff";F.globalAlpha=(.35+q.z*.55)*d;F.lineWidth=.8+q.z*1.4;F.beginPath();F.moveTo(q.x,q.y);F.lineTo(q.x+5+q.z*8,q.y-5-q.z*9);F.stroke()}
    else{F.fillStyle="#fff";F.globalAlpha=(k==="plakat"?.95:.35+q.z*.6)*d;F.beginPath();F.arc(q.x,q.y,k==="plakat"?1.8+q.z*3.4:.6+q.z*2,0,TAU);F.fill()}}F.globalAlpha=1}}
 function lykkja(n){requestAnimationFrame(lykkja);if(!sest||document.hidden||n-sidast<30)return;var dt=Math.min(.06,(n-sidast)/1000);sidast=n;teikna(n/1000,dt)}
 staerd();addEventListener("resize",function(){var q=hero.getBoundingClientRect();if(Math.abs(q.width-W)>1||Math.abs(q.height-H)>24)staerd()});addEventListener("utlit",byrja);
 if("ResizeObserver" in window)new ResizeObserver(function(){var h=hero.offsetHeight;if(Math.abs(h-H)>24)staerd()}).observe(hero);
 if("IntersectionObserver" in window)new IntersectionObserver(function(e){sest=e[e.length-1].isIntersecting}).observe(hero);
 if(!kyrr())requestAnimationFrame(lykkja)}

/* --- ræsiskjárinn: merkið sett saman úr lögum (merki-1.js, aðeins sótt þegar appið er opnað af heimaskjá) --- */
function splHtml(){var m=window.SPL_M;if(!m)return"";var st=function(p,e){return' style="left:'+p[0]+"%;top:"+p[1]+"%;width:"+p[2]+"%;height:"+p[3]+"%"+(e||"")+'"'},im=function(q,c){return'<img class="spl-'+(c||q)+'" alt="" decoding="sync" src="'+m[q].s+'"'+st(m[q].p)+">"},y=m.t.y,g=function(i,a,b){return'<linearGradient id="spl'+i+'" gradientUnits="userSpaceOnUse" x1="0" y1="'+y[0]+'" x2="0" y2="'+y[1]+'"><stop offset="0" stop-color="'+a+'"/><stop offset="1" stop-color="'+b+'"/></linearGradient>'};
 return'<div class="spl-s">'+im("u")+im("b")+im("a")+im("s","p")+im("h")+'<i class="spl-g"'+st(m.g.p,";--gm:url("+m.g.s+")")+'></i><svg class="spl-t" viewBox="0 0 1000 1000" aria-hidden="true"><defs>'+g("w","#FFFFFF","#D9E4FF")+g("o","#FF8A4E","#FF5424")+'</defs><path d="'+m.t.p[0]+'" fill="url(#splw)"/><path d="'+m.t.p[1]+'" fill="url(#splo)"/></svg></div>'}
window.SPL_HTML=splHtml();window.SPL_M=null;

/* kallað úr appinu þegar síðan er tilbúin (líka eftir þýðingu) */
window.utlInit=function(){var b=$("#utlBtn");if(b){b.querySelector("span").textContent=t().b;b.setAttribute("aria-label",t().h);b.addEventListener("click",opna)}
 var o=$("#heroO");if(o)o.addEventListener("click",function(){ferd();if(!blad)opna()});
 var row=$("#utlRow");if(row){row.setAttribute("role","group");row.setAttribute("aria-label",t().b);row.innerHTML='<span class="utl-rn"><b>'+t().b+'</b><small id="utlNafn"></small></span>'+K.map(function(k){return'<button type="button" class="utl-d" data-utl="'+k+'" data-look="'+k+'" aria-label="'+t().n[k][0]+'"><i></i></button>'}).join("");row.addEventListener("click",function(e){var q=e.target.closest("[data-utl]");if(q)velja(q.dataset.utl,e.clientX||innerWidth/2,e.clientY||innerHeight/2)});
  var m=$('.bnav [data-go="more"]');if(m)m.addEventListener("click",function(){K.forEach(hlada)})}
 merkja(litid());hreyfing()};
/* litir í skiptingunum milli síðna: [grunnur, borði, texti] */
var WC={morgun:[["#FBDDCF","#D63C21","#fff"],["#E9F0F7","#4E82B6","#fff"],["#D63C21","#1B2C42","#FFE6DB"],["#4E82B6","#FBDDCF","#1B2C42"]],plakat:[["#E8F2EC","#F6C445","#15304A"],["#F6C445","#1E6F7A","#EAF3EE"],["#15304A","#D9402B","#fff"],["#1E6F7A","#EE7F2D","#15304A"]],bikar:[["#0B1F4E","#D90E2A","#fff"],["#D90E2A","#0B2C7A","#fff"],["#fff","#1450B8","#fff"]],apres:[["#35E0EA","#FF3D9A","#23031A"],["#FF3D9A","#2A1757","#9BF3F9"],["#1A0F39","#35E0EA","#08202B"]],aramot:[["#0B0906","#E9C46A","#1A1204"],["#E9C46A","#1C150A","#F6DDA0"]]},ROD=["idag","dagskra","heim","vedur","hopur","veitingar","lyftur","marielle","svaedid","laera","pakk"];
window.utlWC=function(q){var w=WC[litid()];return w?w[Math.max(0,ROD.indexOf(q))%w.length]:null};
window.utlVelja=velja;window.utlOpna=opna;
})();
