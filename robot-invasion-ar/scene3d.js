/* غزو الروبوتات — مشهد Three.js 3D بأصول CC0 مرخصة (Poly Haven PBR/HDRI + Kenney glTF عبر ../shared3d) يعكس حالة اللعب */
(function(){
'use strict';
if(!window.THREE)return;
var KEY='robotInvasion3D';
var on=localStorage.getItem(KEY)!=='0';
var cv2=document.getElementById('game');
var btn=document.createElement('button');
btn.id='btn3d';btn.textContent='🧊 3D';
btn.style.cssText='position:fixed;z-index:99990;top:calc(64px + env(safe-area-inset-top));inset-inline-start:10px;min-width:56px;min-height:44px;border-radius:14px;border:2px solid rgba(255,255,255,.5);background:rgba(10,16,40,.82);color:#fff;font-weight:900;font-size:15px;padding:6px 10px;box-shadow:0 6px 18px rgba(0,0,0,.45)';
document.body.appendChild(btn);
var renderer,scene,camera,hero,robotPool=[],bulletPool=[],cityGroup=null,cityKey='',t0=performance.now(),frames=0;
var SC=0.05; // world 2400 -> 120
function X(x){return (x-1200)*SC} function Z(y){return (y-1200)*SC}
function mat(c,r,m){return new THREE.MeshStandardMaterial({color:c,roughness:r==null?.75:r,metalness:m==null?.15:m})}
var M={};
function pbrMats(){if(M.ground||!window.Shared3D)return;
 M.ground=Shared3D.mat('pavement',0xb4c4e4,40,40);
 M.road=Shared3D.mat('asphalt',0xc2d2f2,30,1);
 M.brick=Shared3D.mat('brick',0xb9c4de,2,2);
 M.plaster=Shared3D.mat('plaster',0xaebadb,2,2);
 M.roof=Shared3D.mat('metal',0xc4d2ee,2,2,{metalness:.4,env:1.2});
 M.metal=Shared3D.mat('metal',0xc7d2e8,1,1,{metalness:.7,env:1});
 M.wood=Shared3D.mat('wood',0xffffff,1,1);}
function decor(name,x,z,scale,ry,parent){if(!window.Shared3D)return;
 Shared3D.model(name,function(g){g.position.set(x,0,z);g.scale.set(scale,scale,scale);g.rotation.y=ry||0;(parent||cityGroup||scene).add(g)});}
function box(w,h,d,c,x,y,z,parent){var o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),typeof c==='object'?c:mat(c));o.position.set(x||0,y||0,z||0);o.castShadow=true;o.receiveShadow=true;(parent||scene).add(o);return o}
function cyl(rt,rb,h,c,x,y,z,parent,seg){var o=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,seg||12),typeof c==='object'?c:mat(c,.6,.3));o.position.set(x||0,y||0,z||0);o.castShadow=true;(parent||scene).add(o);return o}
function makeFigure(bodyC,accentC,robot){
 var g=new THREE.Group();
 var legs=new THREE.Group(),arms=new THREE.Group();
 [-0.16,0.16].forEach(function(dx){var l=box(.24,.62,.28,robot?0x2a3140:0x24304d,dx,.31,0,legs);l.geometry.translate(0,-.2,0);l.position.y=.62});
 g.add(legs);
 pbrMats();var torso=box(.62,.72,.4,M.metal?M.metal.clone():bodyC,0,1.0,0,g);if(M.metal)torso.material.color.set(bodyC); // torso PBR metal
 box(.5,.18,.44,accentC,0,1.28,0,g);                    // chest light band
 [-0.42,0.42].forEach(function(dx){var a=box(.2,.66,.24,bodyC,dx,1.02,0,arms);a.geometry.translate(0,-.24,0);a.position.y=1.3});
 g.add(arms);
 var head=box(.44,.44,.44,robot?0x39435a:0xe8b48c,0,1.62,0,g);
 box(.46,.12,.46,accentC,0,1.72,0,g);                   // visor / cap
 var eye=new THREE.Mesh(new THREE.BoxGeometry(.3,.07,.03),new THREE.MeshBasicMaterial({color:robot?0xff3344:0x123}));
 eye.position.set(0,1.62,.24);g.add(eye);
 if(robot){cyl(.03,.03,.5,0x99a7bd,0,2.05,0,g);var tip=new THREE.Mesh(new THREE.SphereGeometry(.09,10,10),new THREE.MeshBasicMaterial({color:0xff4455}));tip.position.y=2.32;g.add(tip);
   box(.8,.16,.5,0x222a3a,0,.72,0,g);}
 else{var gun=box(.12,.14,.72,0x1b1f28,.42,1.05,.34,g);box(.1,.1,.2,0xffd166,.42,1.05,.74,g);
   box(.5,.5,.16,0x0f7a5c,0,1.05,-.3,g);}               // backpack
 g.userData={legs:legs,arms:arms,head:head};
 return g;
}
function buildCity(){
 if(cityGroup){scene.remove(cityGroup)}
 cityGroup=new THREE.Group();scene.add(cityGroup);
 pbrMats();var ground=new THREE.Mesh(new THREE.PlaneGeometry(150,150),M.ground||mat(0x3a4c78,.95,0));
 ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;cityGroup.add(ground);
 // roads grid
 for(var i=-5;i<=5;i++){var r1=box(150,.02,1.6,M.road||0x1c2745,0,.01,i*12,cityGroup);r1.castShadow=false;
   var r2=box(1.6,.02,150,M.road||0x1c2745,i*12,.01,0,cityGroup);r2.castShadow=false;
   for(var j=-5;j<=5;j++){box(.18,.03,1.1,0xffd166,i*12,.03,j*12+3,cityGroup).castShadow=false}}
 var bs=(typeof buildings!=='undefined'&&buildings)||[];
 var winMat=new THREE.MeshBasicMaterial({color:0xffd98a});
 bs.slice(0,130).forEach(function(b,bi){
   var h=Math.min(3.4,Math.max(1.0,(b.ht||40)*SC*.9)),w=Math.max(.7,b.w*SC*.58),d=Math.max(.7,b.h*SC*.58);
   var col=new THREE.Color(b.c||'#3a4a6b');col.multiplyScalar(2.1);
   var wallMat=(M.brick&&bs.indexOf(b)%2===0)?M.brick.clone():(M.plaster?M.plaster.clone():null);
   if(wallMat)wallMat.color.copy(col).lerp(new THREE.Color(0xffffff),.45);
   var m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),wallMat||mat(col.getHex(),.85,.05));
   m.position.set(X(b.x+b.w/2),h/2,Z(b.y+b.h/2));m.castShadow=true;m.receiveShadow=true;cityGroup.add(m);
   box(w*1.04,.14,d*1.04,M.roof||0x2a3a63,m.position.x,h+.07,m.position.z,cityGroup);
   if(bi%3===0&&window.Shared3D){(function(mx,mz,mw,mh,md,idx){
     var names=['building-a','building-b','building-c','skyscraper-a'];
     Shared3D.model(names[idx%4],function(g){g.position.set(mx,0,mz);
       g.scale.set(Math.max(1.6,mw*1.9),Math.max(2.2,mh*1.9),Math.max(1.6,md*1.9));
       g.rotation.y=(idx%4)*Math.PI/2;cityGroup.add(g)});})(m.position.x,m.position.z,w,h,d,bi);}
   // lit windows facing street (cheap emissive strips)
   for(var k=0;k<2;k++){var win=new THREE.Mesh(new THREE.BoxGeometry(w*.7,.12,.03),winMat);
     win.position.set(m.position.x,h*(.3+.22*k),m.position.z+d/2+.02);cityGroup.add(win)}
 });
 var ts=(typeof trees!=='undefined'&&trees)||[];
 ts.slice(0,40).forEach(function(tr,ti){
   decor(ti%3===0?'pine':(ti%3===1?'tree':'palm'),X(tr.x),Z(tr.y),1.5+(ti%4)*.22,ti*1.7,cityGroup);
 });
 // central mind tower
 var tw=new THREE.Group();tw.position.set(0,0,0);cityGroup.add(tw);
 cyl(1.6,2.4,13,M.metal||0x27324d,0,6.5,0,tw,8);
 var core=new THREE.Mesh(new THREE.SphereGeometry(1.5,18,14),new THREE.MeshBasicMaterial({color:0xff3355}));
 core.position.y=14.2;tw.add(core);cityGroup.userData.core=core;
 var ring=new THREE.Mesh(new THREE.TorusGeometry(2.6,.12,8,32),new THREE.MeshBasicMaterial({color:0x38e1ff}));
 ring.position.y=14.2;ring.rotation.x=Math.PI/2.4;tw.add(ring);cityGroup.userData.ring=ring;
 // street lamps
 for(var a=-4;a<=4;a++)for(var b2=-4;b2<=4;b2++){if((a+b2)%2)continue;
   cyl(.05,.05,2.2,0x39435a,a*12+1,1.1,b2*12+1,cityGroup);
   var lamp=new THREE.Mesh(new THREE.SphereGeometry(.16,8,8),new THREE.MeshBasicMaterial({color:0xffe2a0}));
   lamp.position.set(a*12+1,2.3,b2*12+1);cityGroup.add(lamp)}
 // Kenney CC0 parked cars + planters along streets
 var carNames=['sedan','taxi','suv'];
 for(var ci=0;ci<9;ci++){var cx2=-48+ci*12,cz2=(ci%2?12:-12)+2.2;
   decor(carNames[ci%3],cx2,cz2,.95,ci%2?Math.PI/2:-Math.PI/2,cityGroup);
   decor('planter',cx2+3,cz2-2.4,2.6,0,cityGroup);decor('bush',cx2-3,cz2-2.4,2.2,ci,cityGroup);}
}
function init(){
 renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
 renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));
 renderer.setSize(innerWidth,innerHeight);
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
 renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.28;
 renderer.domElement.id='gl3d';
 renderer.domElement.style.cssText='position:fixed;inset:0;z-index:0;pointer-events:none;display:block';
 document.body.insertBefore(renderer.domElement,document.body.firstChild);
 scene=new THREE.Scene();
 scene.background=new THREE.Color(0x16224a);
 scene.fog=new THREE.Fog(0x16224a,42,130);
 camera=new THREE.PerspectiveCamera(58,innerWidth/innerHeight,.1,300);camera.position.set(24,13,10);
 scene.add(new THREE.HemisphereLight(0xaac8ff,0x2a3048,1.55));
 if(window.Shared3D){Shared3D.env(scene,renderer,'night',.6,false);Shared3D.credits();Shared3D.adaptive(renderer);}
 var moon=new THREE.DirectionalLight(0xcfe4ff,1.6);
 moon.position.set(28,42,18);moon.castShadow=true;
 moon.shadow.mapSize.set(1024,1024);
 moon.shadow.camera.left=-34;moon.shadow.camera.right=34;moon.shadow.camera.top=34;moon.shadow.camera.bottom=-34;
 scene.add(moon);scene.userData.moon=moon;
 var glow=new THREE.PointLight(0xff3355,60,60);glow.position.set(0,15,0);scene.add(glow);
 // stars
 var starGeo=new THREE.BufferGeometry(),pts=[];
 for(var i=0;i<280;i++){var th=Math.random()*6.28,ph=Math.random()*.9+.15,r=140;
   pts.push(Math.cos(th)*r*Math.sin(ph),Math.cos(ph)*r*.6+8,Math.sin(th)*r*Math.sin(ph))}
 starGeo.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));
 scene.add(new THREE.Points(starGeo,new THREE.PointsMaterial({color:0xcfe4ff,size:.55})));
 hero=makeFigure(0x0f7a5c,0xffd166,false);hero.scale.set(1.15,1.15,1.15);scene.add(hero);
 for(var k=0;k<26;k++){var r=makeFigure(0x4a5872,0xff4455,true);r.visible=false;scene.add(r);robotPool.push(r)}
 for(var q=0;q<40;q++){var b=new THREE.Mesh(new THREE.SphereGeometry(.13,8,8),new THREE.MeshBasicMaterial({color:0xffe27a}));
   b.visible=false;scene.add(b);bulletPool.push(b)}
 buildCity();
 addEventListener('resize',function(){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
 requestAnimationFrame(tick);
}
function animateFigure(g,t,speed){
 var u=g.userData,sw=Math.sin(t*9)*Math.min(1,speed)*.65;
 u.legs.children[0].rotation.x=sw;u.legs.children[1].rotation.x=-sw;
 u.arms.children[0].rotation.x=-sw*.8;u.arms.children[1].rotation.x=sw*.8;
 g.position.y=Math.abs(Math.sin(t*9))*.07*Math.min(1,speed);
}
var lastPx=0,lastPy=0,menuAng=0;
function tick(now){
 requestAnimationFrame(tick);
 if(!on)return;
 frames++;
 var t=(now-t0)/1000;
 var bs=(typeof buildings!=='undefined'&&buildings)||[];
 var key=bs.length+':'+((typeof S!=='undefined'&&S&&S.chapter)||0);
 if(key!==cityKey&&bs.length){cityKey=key;buildCity()}
 if(cityGroup&&cityGroup.userData.core){var p=1+Math.sin(t*2.4)*.12;cityGroup.userData.core.scale.set(p,p,p);
   cityGroup.userData.ring.rotation.z=t*.7}
 var inGame=(typeof P!=='undefined'&&P&&typeof S!=='undefined'&&S&&S.mode!=='menu');
 var menuEl=document.getElementById('menu');
 var menuOpen=menuEl&&getComputedStyle(menuEl).display!=='none';
 if(inGame&&!menuOpen){
   var px=X(P.x),pz=Z(P.y);
   var spd=Math.min(1,Math.hypot(P.x-lastPx,P.y-lastPy)*2.2);lastPx=P.x;lastPy=P.y;
   hero.visible=true;hero.position.x=px;hero.position.z=pz;
   hero.rotation.y=Math.atan2(Math.cos(P.ang||0),Math.sin(P.ang||0));
   animateFigure(hero,t,Math.max(spd,.12));
   var back=15,up=12;
   var tx=px-Math.cos(P.ang||0)*back*.55,tz=pz-Math.sin(P.ang||0)*back*.55;
   camera.position.lerp(new THREE.Vector3(tx,up,tz+back*.72),.06);
   camera.lookAt(px,1.0,pz-2.2);
   if(scene.userData.moon){scene.userData.moon.position.set(px+28,42,pz+18);scene.userData.moon.target.position.set(px,0,pz);scene.userData.moon.target.updateMatrixWorld()}
   var rs=(typeof robots!=='undefined'&&robots)||[];
   robotPool.forEach(function(g,i){
     var r=rs[i];
     if(!r){g.visible=false;return}
     g.visible=true;g.position.x=X(r.x);g.position.z=Z(r.y);
     var s=Math.max(.75,(r.r||18)/18);g.scale.set(s,s,s);
     g.rotation.y=Math.atan2(Math.cos(r.ang||0),Math.sin(r.ang||0));
     animateFigure(g,t+i*.7,.8);
     if(r.stun>0)g.rotation.z=Math.sin(t*22)*.08;else g.rotation.z=0;
   });
   var bl=(typeof bullets!=='undefined'&&bullets)||[];
   bulletPool.forEach(function(m,i){var b=bl[i];if(!b){m.visible=false;return}
     m.visible=true;m.position.set(X(b.x),1.15,Z(b.y))});
 }else{
   // menu attract: orbiting city + hero & robots patrolling from first second
   menuAng=t*.14;
   var cx=Math.cos(menuAng)*26,cz=Math.sin(menuAng)*26;
   camera.position.lerp(new THREE.Vector3(cx,13,cz),.05);
   camera.lookAt(0,3.5,0);
   hero.visible=true;
   var hx=Math.cos(t*.5)*7,hz=Math.sin(t*.5)*7;
   hero.position.x=hx;hero.position.z=hz;hero.rotation.y=Math.atan2(-Math.sin(t*.5),Math.cos(t*.5))+Math.PI/2;
   animateFigure(hero,t,.9);
   robotPool.forEach(function(g,i){
     if(i>7){g.visible=false;return}
     g.visible=true;var a=t*.34+i*.785,r=11+(i%3)*2.4;
     g.position.x=Math.cos(a)*r;g.position.z=Math.sin(a)*r;
     g.rotation.y=-a;animateFigure(g,t+i,.85);
   });
   bulletPool.forEach(function(m){m.visible=false});
 }
 renderer.render(scene,camera);
}
function apply(){
 btn.textContent=on?'🧊 3D':'🖼 2D';
 btn.setAttribute('aria-pressed',on?'true':'false');
 if(cv2)cv2.style.opacity=on?'0':'1';
 var mn=document.getElementById('menu');if(mn)mn.style.background=on?'linear-gradient(180deg,rgba(6,10,30,.30),rgba(6,10,30,.10) 45%,rgba(6,10,30,.42))':'';
 if(renderer)renderer.domElement.style.display=on?'block':'none';
 localStorage.setItem(KEY,on?'1':'0');
}
btn.addEventListener('click',function(){on=!on;if(on&&!renderer){try{init()}catch(e){on=false}}apply()});
try{if(on)init()}catch(e){on=false;if(cv2)cv2.style.opacity='1'}
apply();
window.__scene3d={get frames(){return frames},get on(){return on},toggle:function(){btn.click()},debug:function(){return{hero:hero?hero.position.toArray():null,cam:camera?camera.position.toArray():null}}};
})();
