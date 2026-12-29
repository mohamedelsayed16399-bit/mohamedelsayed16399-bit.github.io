/* ألعاب الحارة — حيّ مصري Three.js 3D متحرك خلف بوابة الألعاب */
(function(){
'use strict';
if(!window.THREE)return;
var KEY='egyptGames3D';
var on=localStorage.getItem(KEY)!=='0';
var btn=document.createElement('button');
btn.id='btn3d';btn.textContent='🧊 3D';
btn.style.cssText='position:fixed;z-index:99990;bottom:calc(14px + env(safe-area-inset-bottom));inset-inline-end:12px;min-width:62px;min-height:48px;border-radius:16px;border:2px solid rgba(255,255,255,.55);background:rgba(24,10,52,.88);color:#fff;font-weight:900;font-size:16px;padding:8px 12px;box-shadow:0 8px 22px rgba(0,0,0,.5)';
document.body.appendChild(btn);
var renderer,scene,camera,car,kids=[],ball,flags=[],t0=performance.now(),frames=0;
function mat(c,r,m){return new THREE.MeshStandardMaterial({color:c,roughness:r==null?.85:r,metalness:m==null?.05:m})}
function box(w,h,d,c,x,y,z,parent){var o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),typeof c==='object'?c:mat(c));o.position.set(x||0,y||0,z||0);o.castShadow=true;o.receiveShadow=true;(parent||scene).add(o);return o}
function kid(shirt,skin){
 var g=new THREE.Group();var legs=new THREE.Group(),arms=new THREE.Group();
 [-0.13,0.13].forEach(function(dx){var l=box(.19,.52,.22,0x2b3a67,dx,.26,0,legs);l.geometry.translate(0,-.17,0);l.position.y=.52});
 g.add(legs);box(.52,.6,.34,shirt,0,.86,0,g);
 [-0.35,0.35].forEach(function(dx){var a=box(.17,.56,.2,skin,dx,.9,0,arms);a.geometry.translate(0,-.2,0);a.position.y=1.12});
 g.add(arms);
 var head=new THREE.Mesh(new THREE.SphereGeometry(.26,14,10),mat(skin,.8,0));
 head.position.y=1.46;head.castShadow=true;g.add(head);
 var cap=new THREE.Mesh(new THREE.CylinderGeometry(.28,.29,.14,12),mat(0xffd166,.8,0));
 cap.position.y=1.66;g.add(cap);
 g.userData={legs:legs,arms:arms};return g;
}
function buildHara(){
 var street=new THREE.Mesh(new THREE.BoxGeometry(15,.2,90),mat(0x4a4a55,.95,0));
 street.position.set(0,-.1,0);street.receiveShadow=true;scene.add(street);
 for(var i=0;i<16;i++)box(.28,.04,2.2,0xffd166,0,.02,-40+i*5.4).castShadow=false;
 [-8.6,8.6].forEach(function(x){var sw=new THREE.Mesh(new THREE.BoxGeometry(3.4,.34,90),mat(0x9a8a76,.95,0));
   sw.position.set(x,.05,0);sw.receiveShadow=true;scene.add(sw)});
 var cols=[0xe8b48c,0xd98a5a,0xc9d6a3,0xf2d492,0xb8c9e8,0xe8a3a3,0xf7e3b8,0xa3d6c9];
 var winMat=new THREE.MeshBasicMaterial({color:0xfff0b8});
 [-1,1].forEach(function(side){
  for(var b=0;b<9;b++){
   var z=-38+b*9.6,h=7+((b*3+(side>0?2:0))%4)*1.9,x=side*13.4;
   var m=box(6.4,h,8.6,cols[(b+(side>0?3:0))%8],x,h/2,z);
   box(6.9,.4,9.1,0x8a5a3a,x,h+.2,z);
   // balconies + windows + AC boxes facing street
   for(var f=0;f<Math.floor(h/2.4);f++){
     var y=1.9+f*2.4,fx=x-side*3.25;
     box(.7,.16,3.4,0x7a4a2e,fx-side*.3,y-.75,z);
     box(.08,.62,3.4,0x3a3a44,fx-side*.62,y-.35,z);
     for(var w2=-1;w2<=1;w2+=2){
       var win=new THREE.Mesh(new THREE.BoxGeometry(.06,1.05,1.05),winMat);
       win.position.set(fx,y,z+w2*2.6);scene.add(win);
       box(.34,.5,.8,0xd8dde2,fx-side*.2,y-1.05,z+w2*2.6+1.1);
     }
   }
   // shop awning at street level
   if(b%2===0){var aw=box(2.4,.12,5.6,[0x12a35c,0xc2410c,0x0f4c81,0x7b1e5a][b%4],x-side*4.1,2.75,z);
     aw.rotation.z=side*.32;box(.16,2.6,.16,0x555,x-side*5.1,1.3,z-2.6);box(.16,2.6,.16,0x555,x-side*5.1,1.3,z+2.6)}
  }
 });
 // laundry lines across street with colored clothes
 for(var L=0;L<6;L++){
   var z=-30+L*12,y=6.4+(L%3)*1.1;
   var line=new THREE.Mesh(new THREE.CylinderGeometry(.025,.025,19.6,5),mat(0xdddddd,.6,0));
   line.rotation.z=Math.PI/2;line.position.set(0,y,z);scene.add(line);
   for(var c=0;c<7;c++){
     var cloth=box(1.15,1.35,.05,[0xff5566,0x38b6ff,0xffd166,0x7ac74f,0xff8ac2,0xffffff,0x8a6bff][(c+L)%7],-7.8+c*2.6,y-.72,z);
     cloth.castShadow=false;flags.push({m:cloth,ph:c+L*2});
   }
 }
 // street lamps + palm-ish trees
 for(var s2=0;s2<8;s2++){
   var side2=s2%2?1:-1,z2=-34+s2*9.5;
   var pole=new THREE.Mesh(new THREE.CylinderGeometry(.09,.11,4.6,8),mat(0x39435a,.6,.4));
   pole.position.set(side2*7.4,2.3,z2);pole.castShadow=true;scene.add(pole);
   var lamp=new THREE.Mesh(new THREE.SphereGeometry(.3,10,8),new THREE.MeshBasicMaterial({color:0xffe2a0}));
   lamp.position.set(side2*7.4,4.75,z2);scene.add(lamp);
   if(s2%2===0){var tr=new THREE.Group();tr.position.set(-side2*8.4,0,z2+3);scene.add(tr);
     var trunk=new THREE.Mesh(new THREE.CylinderGeometry(.16,.24,3.6,8),mat(0x7a5230,.95,0));
     trunk.position.y=1.8;trunk.castShadow=true;tr.add(trunk);
     for(var p=0;p<7;p++){var leaf=box(.34,.07,2.5,0x2e9e57,0,3.75,0,tr);
       leaf.geometry.translate(0,0,1.1);leaf.rotation.y=p/7*6.28;leaf.rotation.x=-.5}}
 }
 // taxi car (original boxy model)
 car=new THREE.Group();scene.add(car);
 box(1.9,.62,4.2,0xf5b301,0,.62,0,car);
 box(1.7,.66,2.2,0xf5b301,0,1.24,-.15,car);
 box(1.74,.5,2.0,0x18324a,0,1.26,-.15,car);
 box(1.94,.2,.5,0x222222,0,.34,2.05,car);box(1.94,.2,.5,0x222222,0,.34,-2.05,car);
 [[-.85,1.35],[.85,1.35],[-.85,-1.35],[.85,-1.35]].forEach(function(wp){
   var wh=new THREE.Mesh(new THREE.CylinderGeometry(.42,.42,.3,14),mat(0x16181d,.9,0));
   wh.rotation.z=Math.PI/2;wh.position.set(wp[0],.42,wp[1]);wh.castShadow=true;car.add(wh);
   var hub=new THREE.Mesh(new THREE.CylinderGeometry(.19,.19,.32,10),mat(0xd8dde2,.4,.6));
   hub.rotation.z=Math.PI/2;hub.position.copy(wh.position);car.add(hub);car.userData.wheels=car.userData.wheels||[];car.userData.wheels.push(wh,hub)});
 [-.6,.6].forEach(function(dx){var hl=new THREE.Mesh(new THREE.SphereGeometry(.17,10,8),new THREE.MeshBasicMaterial({color:0xfff3b0}));
   hl.position.set(dx,.72,2.12);car.add(hl)});
 box(.8,.3,.5,0xffffff,0,1.72,-.15,car); // taxi sign
 // kids playing football in the street
 var shirts=[0xe63946,0x2a9d8f,0xf4a261,0x4361ee,0xffffff,0xffd166];
 for(var k=0;k<6;k++){var kd=kid(shirts[k],0xc98a5e);scene.add(kd);kids.push(kd)}
 ball=new THREE.Mesh(new THREE.SphereGeometry(.34,14,10),mat(0xffffff,.6,0));
 ball.castShadow=true;scene.add(ball);
 var patch=new THREE.Mesh(new THREE.SphereGeometry(.345,8,6,0,1.4,0,1.2),mat(0x222222,.6,0));
 ball.add(patch);
 // minaret silhouette far end + sun
 var mn=new THREE.Group();mn.position.set(-9,0,-52);scene.add(mn);
 var tower=new THREE.Mesh(new THREE.CylinderGeometry(1.1,1.5,17,10),mat(0xe8dcc0,.9,0));
 tower.position.y=8.5;tower.castShadow=true;mn.add(tower);
 var dome=new THREE.Mesh(new THREE.ConeGeometry(1.5,3.6,10),mat(0x12a35c,.7,.2));
 dome.position.y=18.8;mn.add(dome);
 var sun=new THREE.Mesh(new THREE.SphereGeometry(4.2,18,14),new THREE.MeshBasicMaterial({color:0xffdf8a}));
 sun.position.set(16,20,-70);scene.add(sun);
 for(var cl=0;cl<10;cl++){var cg=new THREE.Group();
   [[0,0,0,1.7],[1.6,-.2,.2,1.15],[-1.5,-.15,-.1,1.05]].forEach(function(s3){
     var sm=new THREE.Mesh(new THREE.SphereGeometry(s3[3],12,9),new THREE.MeshBasicMaterial({color:0xf4f9ff}));
     sm.position.set(s3[0],s3[1],s3[2]);cg.add(sm)});
   cg.position.set(-24+cl*5.4,15+(cl%3)*2.4,-34-cl*3);scene.add(cg);flags.push({m:cg,ph:cl,cloud:true})}
}
function init(){
 renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
 renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));
 renderer.setSize(innerWidth,innerHeight);
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
 renderer.domElement.id='gl3d';
 renderer.domElement.style.cssText='position:fixed;inset:0;z-index:0;pointer-events:none;display:block';
 document.body.insertBefore(renderer.domElement,document.body.firstChild);
 scene=new THREE.Scene();
 scene.background=new THREE.Color(0x8ec9ee);
 scene.fog=new THREE.Fog(0x8ec9ee,55,135);
 camera=new THREE.PerspectiveCamera(56,innerWidth/innerHeight,.1,260);camera.position.set(0,4.1,26);
 scene.add(new THREE.HemisphereLight(0xcfeaff,0x8a6a45,1.0));
 var sunL=new THREE.DirectionalLight(0xfff0cc,2.0);
 sunL.position.set(20,34,14);sunL.castShadow=true;
 sunL.shadow.mapSize.set(1024,1024);
 sunL.shadow.camera.left=-30;sunL.shadow.camera.right=30;sunL.shadow.camera.top=34;sunL.shadow.camera.bottom=-20;
 scene.add(sunL);
 buildHara();
 addEventListener('resize',function(){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
 requestAnimationFrame(tick);
}
function tick(now){
 requestAnimationFrame(tick);
 if(!on)return;
 frames++;
 var t=(now-t0)/1000;
 // slow dolly down the hara, gentle sway — depth from first second
 var cz=26-Math.sin(t*.07)*15;
 camera.position.lerp(new THREE.Vector3(Math.sin(t*.16)*2.6,4.1+Math.sin(t*.23)*.6,cz),.045);
 camera.lookAt(Math.sin(t*.11)*1.6,2.5,cz-26);
 // taxi drives the street, turns at ends
 var ph=(t*.045)%2,dir=ph<1?1:-1,prog=ph<1?ph:2-ph;
 car.position.set(dir>0?-3.1:3.1,0,-34+prog*68);
 car.rotation.y=dir>0?0:Math.PI;
 car.position.y=Math.abs(Math.sin(t*14))*.03;
 (car.userData.wheels||[]).forEach(function(w){w.rotation.x+=dir*.22});
 // kids chase the ball in a circle game
 var bx=Math.sin(t*.85)*3.4,bz=2+Math.cos(t*.62)*7;
 ball.position.set(bx,.34+Math.abs(Math.sin(t*3.4))*.55,bz);
 ball.rotation.x=t*2.6;ball.rotation.z=t*1.4;
 kids.forEach(function(kd,i){
   var a=t*.5+i*1.047,r=4.6+(i%2)*1.3;
   var kx=bx*.45+Math.cos(a)*r,kz=bz*.55+Math.sin(a)*r+1;
   kd.position.set(kx,Math.abs(Math.sin(t*7+i*2))*.14,kz);
   kd.rotation.y=Math.atan2(bx-kx,bz-kz);
   var sw=Math.sin(t*8.5+i*2.1)*.65,u=kd.userData;
   u.legs.children[0].rotation.x=sw;u.legs.children[1].rotation.x=-sw;
   u.arms.children[0].rotation.x=-sw*.8;u.arms.children[1].rotation.x=sw*.8;
 });
 flags.forEach(function(f){
   if(f.cloud){f.m.position.x+=.012;if(f.m.position.x>34)f.m.position.x=-34}
   else f.m.rotation.x=Math.sin(t*2.2+f.ph)*.24;
 });
 renderer.render(scene,camera);
}
function apply(){
 btn.textContent=on?'🧊 3D':'🖼 2D';
 btn.setAttribute('aria-pressed',on?'true':'false');
 document.body.classList.toggle('hara3d',on);
 if(renderer)renderer.domElement.style.display=on?'block':'none';
 localStorage.setItem(KEY,on?'1':'0');
}
var style=document.createElement('style');
style.textContent='body.hara3d #menu{background:linear-gradient(180deg,rgba(18,8,43,.26),rgba(18,8,43,.08) 42%,rgba(18,8,43,.40))!important;position:relative;z-index:1}'+
 'body.hara3d .card{backdrop-filter:blur(2px)}body.hara3d #menu h1,body.hara3d #menu p.sub{text-shadow:0 3px 14px rgba(0,0,0,.75),0 2px 0 rgba(0,0,0,.55)}';
document.head.appendChild(style);
btn.addEventListener('click',function(){on=!on;if(on&&!renderer){try{init()}catch(e){on=false}}apply()});
try{if(on)init()}catch(e){on=false}
apply();
window.__scene3d={get frames(){return frames},get on(){return on},toggle:function(){btn.click()}};
})();
