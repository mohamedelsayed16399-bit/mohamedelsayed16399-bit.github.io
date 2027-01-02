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
var renderer,scene,camera,hero,heroActor,robotPool=[],allyPool=[],bulletPool=[],civPool=[],cityGroup=null,cityKey='',t0=performance.now(),frames=0,lastNow=0;
var fxParts=[],fxRings=[],flashLight=null,shieldBubble=null,muzzle=null,blinkers=[],patrolDrones=[],searchCones=[],prevDying=0,prevEmpT=0,prevBullets=0,shakeT=0;
var qualityLite=false,frameMsAvg=16,slowFrames=0,degraded=false,stars=null;
function manualMode(){try{var m=localStorage.getItem('robotInvasionQualityMode');return(m==='lite'||m==='high')?m:'';}catch(e){return '';}}
function manualRatio(){var m=manualMode();return m==='lite'?0.75:m==='high'?Math.min(devicePixelRatio||1,1.5):null;}
function readQuality(){try{var m=manualMode();qualityLite=m?m==='lite':(localStorage.getItem('robotInvasionQuality')==='lite'||((navigator.deviceMemory&&navigator.deviceMemory<=2)||(navigator.hardwareConcurrency&&navigator.hardwareConcurrency<=4)));}catch(e){}return qualityLite;}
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
/* v36: أصول جاهزة حقيقية (props/) بدل الإجرائي — قهوة/مقاعد/لافتات/فيكس/مسجد قاهري CC BY 4.0 (Polyfork)
   وحواجز/أقماع/صناديق/براميل Kenney+Quaternius CC0. تطبيع بالمقياس الحقيقي (ارتفاع بالمتر) وتثبيت على الأرض. */
var __propCache={},__propQueue={},propsReady=0,propsPlaced=0;
function prop(name,x,y,z,targetH,ry,parent){
 propsPlaced++;
 var place=function(gltf){
   if(parent&&parent!==cityGroup)return;
   try{
     var m=gltf.scene.clone(true);m.updateMatrixWorld(true);
     var bb=new THREE.Box3().setFromObject(m);
     var h=Math.max(.01,bb.max.y-bb.min.y),s=(targetH||1)/h;
     m.scale.setScalar(s);
     m.position.set(x-(bb.min.x+bb.max.x)/2*s,(y||0)-bb.min.y*s,z-(bb.min.z+bb.max.z)/2*s);
     m.rotation.y=ry||0;
     m.traverse(function(o){if(o.isMesh){o.castShadow=true;o.receiveShadow=true;if(o.material)o.material.envMapIntensity=.55}});
     (parent||cityGroup||scene).add(m);propsReady++;
   }catch(e){}
 };
 if(__propCache[name]){place(__propCache[name]);return}
 if(__propQueue[name]){__propQueue[name].push(place);return}
 __propQueue[name]=[place];
 var tries=0;
 (function attempt(){
   if(!window.GLTFLoader){if(++tries<60)setTimeout(attempt,250);return}
   new GLTFLoader().load('props/'+name+'.glb',function(g){
     __propCache[name]=g;var q=__propQueue[name]||[];delete __propQueue[name];
     q.forEach(function(f){f(g)});
   },undefined,function(){delete __propQueue[name]});
 })();
}
function box(w,h,d,c,x,y,z,parent){var o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),typeof c==='object'?c:mat(c));o.position.set(x||0,y||0,z||0);o.castShadow=true;o.receiveShadow=true;(parent||scene).add(o);return o}
function cyl(rt,rb,h,c,x,y,z,parent,seg){var o=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,seg||12),typeof c==='object'?c:mat(c,.6,.3));o.position.set(x||0,y||0,z||0);o.castShadow=true;(parent||scene).add(o);return o}
/* ===== شخصيات 3D حقيقية مجسمة متحركة — أصول CC0 مرخصة =====
   KayKit Adventurers (Kay Lousberg) CC0 + Quaternius CC0 + RobotExpressive (Tomás Laulhé/Quaternius) CC0.
   النسب في chars/CREDITS.txt وزر «© أصول CC0». تحميل كسول + بديل إجرائي حتى يصل النموذج. */
var __charCache={},__charQueue={};
function __cloneSkinned(src){
  var clone=src.clone(true),srcBones={},cloneBones={},srcSkinned=[],cloneSkinned=[];
  src.traverse(function(o){if(o.isBone)srcBones[o.name]=o;if(o.isSkinnedMesh)srcSkinned.push(o)});
  clone.traverse(function(o){if(o.isBone)cloneBones[o.name]=o;if(o.isSkinnedMesh)cloneSkinned.push(o)});
  for(var i=0;i<srcSkinned.length;i++){
    var sm=srcSkinned[i],cm=cloneSkinned[i];if(!cm)continue;
    var bones=sm.skeleton.bones.map(function(b){return cloneBones[b.name]||b});
    cm.bind(new THREE.Skeleton(bones,sm.skeleton.boneInverses),cm.matrixWorld);
  }
  return clone;
}
function __loadChar(name,cb){
  if(__charCache[name]){cb(__charCache[name]);return}
  if(__charQueue[name]){__charQueue[name].push(cb);return}
  __charQueue[name]=[cb];
  if(!window.GLTFLoader){
    if(!window.__packLoading){window.__packLoading=true;
      var sc=document.createElement('script');sc.src='../shared3d/pack.js';
      sc.onload=function(){Object.keys(__charQueue).forEach(function(n){var q=__charQueue[n];delete __charQueue[n];q.forEach(function(f){__loadChar(n,f)})})};
      document.body.appendChild(sc);}
    return;
  }
  new GLTFLoader().load('chars/'+name+'.glb',function(g){
    __charCache[name]=g;var q=__charQueue[name]||[];delete __charQueue[name];
    q.forEach(function(f){f(g)});
  },undefined,function(){delete __charQueue[name]});
}
/* actor: group جاهز فورًا (بديل اختياري)، يُستبدل بالنموذج الحقيقي عند التحميل.
   opts: {height, tint:{MaterialName:color|*:color}, anims:{idle,walk,run,attack,hit,cheer}} */
function makeActor(name,opts,fallback){
  opts=opts||{};
  var g=new THREE.Group();
  var actor={g:g,mixer:null,actions:{},cur:null,ready:false,name:name,
    anims:opts.anims||{idle:'Idle',walk:'Walking_A',run:'Running_A',attack:'Spellcast_Shoot',hit:'Hit_A',cheer:'Cheer'}};
  if(fallback){actor.fallback=fallback;g.add(fallback)}
  actor.setAnim=function(state,once){
    if(!actor.mixer)return;
    var clip=actor.anims[state]||actor.anims.idle;
    var a=actor.actions[clip];if(!a||actor.cur===a)return;
    a.reset();a.enabled=true;
    if(once){a.setLoop(THREE.LoopOnce,1);a.clampWhenFinished=true}
    else a.setLoop(THREE.LoopRepeat,Infinity);
    a.fadeIn(0.22);a.play();
    if(actor.cur)actor.cur.fadeOut(0.22);
    actor.cur=a;
  };
  actor.update=function(dt){if(actor.mixer)actor.mixer.update(dt)};
  __loadChar(name,function(gltf){
    try{
      var model=__cloneSkinned(gltf.scene);model.updateMatrixWorld(true);
      var bb=new THREE.Box3().setFromObject(model);
      var h=Math.max(0.01,bb.max.y-bb.min.y);
      var target=opts.height||1.95;
      model.scale.setScalar(target/h);
      model.position.y=-bb.min.y*(target/h);
      model.traverse(function(o){
        if(o.isMesh){o.castShadow=true;o.receiveShadow=false;o.frustumCulled=false;
          if(o.material){
            var t=opts.tint&&(opts.tint[o.material.name]!=null?opts.tint[o.material.name]:opts.tint['*']);
            if(t!=null){o.material=o.material.clone();if(o.material.color)o.material.color.set(t)}
            o.material.envMapIntensity=0.55;
          }
        }
      });
      if(actor.fallback){g.remove(actor.fallback);actor.fallback=null}
      g.add(model);actor.model=model;
      actor.mixer=new THREE.AnimationMixer(model);
      (gltf.animations||[]).forEach(function(c){actor.actions[c.name]=actor.mixer.clipAction(c)});
      actor.ready=true;
      actor.setAnim(actor.want||'idle');
    }catch(e){}
  });
  actor.want='idle';
  var _set=actor.setAnim;
  actor.setAnim=function(s,once){actor.want=s;_set(s,once)};
  return actor;
}
window.__chars={cache:__charCache,load:__loadChar,make:makeActor};

function charCredits(){
 if(document.getElementById('charCredits'))return;
 var b=document.createElement('button');b.id='charCredits';b.textContent='© الأصول';
 b.style.cssText='position:fixed;z-index:99990;bottom:calc(300px + env(safe-area-inset-bottom));left:10px;min-height:36px;border-radius:12px;border:1px solid rgba(255,255,255,.45);background:rgba(8,12,24,.8);color:#fff;font-weight:800;font-size:12px;padding:4px 10px';
 b.addEventListener('click',function(){var d=document.getElementById('charCreditsBox');if(d){d.remove();return}
  d=document.createElement('div');d.id='charCreditsBox';
  d.style.cssText='position:fixed;z-index:99999;inset:auto 12px calc(100px + env(safe-area-inset-bottom)) 12px;max-width:520px;margin:auto;background:rgba(8,12,24,.95);color:#fff;border:1px solid rgba(255,255,255,.35);border-radius:16px;padding:14px 16px;font:14px/1.8 system-ui;direction:rtl;text-align:right';
  d.innerHTML='<b>شخصيات ثلاثية الأبعاد</b><br>البطل باختياراته: مجسمات Meshy/Tripo من رسم مرجعي — CC BY 4.0 مع الإسناد.<br>المقاومة والسكان: مجسمات مختلفة من «Low Poly Characters: 55 Rigged &amp; Animated 3D People» بقلم Kayque Rotondo (kkyqr) — CC0 1.0.<br>روبوتات: RobotExpressive — Tomás Laulhé (Quaternius) CC0.<br>بيئة القاهرة (قهوة بلدي/مقاعد الكورنيش/لافتات الشوارع/شجر الفيكس/مسجد الحي/سور الكورنيش): <b>Polyfork — Contemporary Cairo، CC BY 4.0</b> مع الإسناد.<br>حواجز وأقماع وصناديق وحاويات: Kenney (kenney.nl) CC0، وبراميل: Quaternius CC0.<br>التفاصيل في <span dir="ltr">chars/CREDITS.txt</span>';
  document.body.appendChild(d)});
 document.body.appendChild(b);
}

/* v24: واجهات محلات مصرية مرسومة على Canvas — شبابيك مضيئة وبلكونات ولافتات عربية، بلا ملفات خارجية */
var FACADE_SHOPS=[['مخبز النور','#b45309'],['بقالة الحارة','#15803d'],['صيدلية الشفاء','#0e7490'],['مقهى المدينة','#7c2d12'],['ورشة الأسطى','#334155'],['حلواني نور','#be185d'],['مكتبة الأمل','#6d28d9'],['كشري التحرير','#b91c1c']];
var FACADE_WALLS=['#d8c3a5','#c9b18c','#b7c4d6','#d6b8a6','#c4cdb4','#e0d0ae','#cbb7d9'];
var facadeMats=null;
function makeFacadeMats(){
 if(facadeMats)return facadeMats;
 facadeMats=FACADE_SHOPS.map(function(shop,vi){
  var cv=document.createElement('canvas');cv.width=256;cv.height=512;var c=cv.getContext('2d');
  var ev=document.createElement('canvas');ev.width=256;ev.height=512;var e=ev.getContext('2d');
  var wall=['#d8c3a5','#c9b18c','#b7c4d6','#d6b8a6','#c4cdb4','#e0d0ae','#cbb7d9','#d3b48f'][vi];
  c.fillStyle=wall;c.fillRect(0,0,256,512);
  e.fillStyle='#000';e.fillRect(0,0,256,512);
  var seed=vi*37+11;function rnd(){seed=(seed*1103515245+12345)%2147483648;return seed/2147483648}
  for(var i=0;i<900;i++){c.fillStyle='rgba(90,70,50,'+(rnd()*.08)+')';c.fillRect(rnd()*256,rnd()*512,3,3)}
  // floors of windows with balconies + AC units
  for(var f=0;f<5;f++){var y=26+f*76;
   c.fillStyle='rgba(255,255,255,.35)';c.fillRect(0,y+58,256,4);
   for(var wI=0;wI<3;wI++){var x=22+wI*80,lit=rnd()<.62;
    c.fillStyle='#3a2e22';c.fillRect(x-3,y-3,46,58);
    c.fillStyle=lit?'#ffd98a':'#27405e';c.fillRect(x,y,40,52);
    if(lit){e.fillStyle=rnd()<.3?'#ffb45e':'#ffd98a';e.fillRect(x,y,40,52)}
    c.fillStyle='rgba(255,255,255,.5)';c.fillRect(x+18,y,3,52);c.fillRect(x,y+24,40,3);
    if(rnd()<.55){c.fillStyle='#e8e4da';c.fillRect(x+26,y+54,22,14);c.fillStyle='#9a958a';c.fillRect(x+28,y+57,18,2);c.fillRect(x+28,y+61,18,2)}
    if(rnd()<.4){c.strokeStyle='rgba(60,45,30,.8)';c.lineWidth=3;c.strokeRect(x-6,y+34,52,26);
     c.fillStyle=['#c0392b','#2471a3','#229954','#b7950b'][Math.floor(rnd()*4)];c.fillRect(x-4,y+38,14,20)}
   }}
  // ground floor shop: sign + awning + lit storefront + door
  c.fillStyle=shop[1];c.fillRect(0,398,256,44);
  c.fillStyle='#fff';c.font='bold 30px system-ui,Tahoma,sans-serif';c.textAlign='center';c.textBaseline='middle';
  c.fillText(shop[0],128,421);
  e.fillStyle='#8a6a3a';e.fillRect(0,398,256,44);
  for(var a=0;a<8;a++){c.fillStyle=a%2?'#f3ead8':shop[1];c.beginPath();c.moveTo(a*32,442);c.lineTo(a*32+32,442);c.lineTo(a*32+26,464);c.lineTo(a*32+6,464);c.closePath();c.fill()}
  c.fillStyle='#ffe9b0';c.fillRect(14,466,150,46);e.fillStyle='#ffdf9a';e.fillRect(14,466,150,46);
  c.fillStyle='rgba(120,80,30,.55)';for(var gI=0;gI<4;gI++)c.fillRect(20+gI*38,466,4,46);
  c.fillStyle='#4a3220';c.fillRect(188,460,48,52);c.fillStyle='#ffd166';c.fillRect(196,484,6,6);
  var map=new THREE.CanvasTexture(cv);map.encoding=THREE.sRGBEncoding;map.anisotropy=4;
  var emi=new THREE.CanvasTexture(ev);emi.encoding=THREE.sRGBEncoding;
  return new THREE.MeshStandardMaterial({map:map,emissive:0xffffff,emissiveMap:emi,emissiveIntensity:.55,roughness:.85,metalness:.03});
 });
 return facadeMats;
}
/* v24: جسيمات قتال — شرر وانفجارات وحلقات صدمة */
function spawnFx(x,y,z,color,n,speed,life,size,up){
 for(var i=0;i<n;i++){var p=null;
  for(var j=0;j<fxParts.length;j++)if(!fxParts[j].m.visible){p=fxParts[j];break}
  if(!p)return;
  var a=Math.random()*6.283,sp=speed*(.35+Math.random()*.85);
  p.m.visible=true;p.m.material.color.set(color);p.m.scale.setScalar(size*(.6+Math.random()*.9));
  p.m.position.set(x,y,z);
  p.vx=Math.cos(a)*sp;p.vz=Math.sin(a)*sp;p.vy=(up||1.6)*Math.random()*speed*.55;
  p.life=life*(.6+Math.random()*.7);p.max=p.life;
 }
}
function spawnRing(x,z,color,maxR,life,y){
 for(var j=0;j<fxRings.length;j++){var r=fxRings[j];if(r.m.visible)continue;
  r.m.visible=true;r.m.material.color.set(color);r.m.position.set(x,y||.12,z);
  r.m.scale.setScalar(.4);r.maxR=maxR;r.life=life;r.max=life;return}
}
function updateFx(dt){
 fxParts.forEach(function(p){if(!p.m.visible)return;p.life-=dt;
  if(p.life<=0){p.m.visible=false;return}
  p.vy-=7.5*dt;p.m.position.x+=p.vx*dt;p.m.position.y+=p.vy*dt;p.m.position.z+=p.vz*dt;
  if(p.m.position.y<.06){p.m.position.y=.06;p.vy*=-.35;p.vx*=.7;p.vz*=.7}
  p.m.material.opacity=Math.min(1,p.life/p.max*1.6);});
 fxRings.forEach(function(r){if(!r.m.visible)return;r.life-=dt;
  if(r.life<=0){r.m.visible=false;return}
  var k=1-r.life/r.max;r.m.scale.setScalar(.4+k*r.maxR);
  r.m.material.opacity=.85*(1-k);});
 if(flashLight&&flashLight.intensity>0)flashLight.intensity=Math.max(0,flashLight.intensity-dt*260);
}

function buildCity(){
 if(cityGroup){scene.remove(cityGroup)}
 cityGroup=new THREE.Group();scene.add(cityGroup);cityGroup.userData.occluders=[];blinkers=[];propsReady=0;propsPlaced=0;
 pbrMats();
 // v24: خامة رصيف دافئة مرسومة بدل الأرض الزرقاء المسطحة
 if(!M.groundTex){var gcv=document.createElement('canvas');gcv.width=gcv.height=256;var gc=gcv.getContext('2d');
  gc.fillStyle='#6d7488';gc.fillRect(0,0,256,256);
  var gseed=7;function grnd(){gseed=(gseed*1103515245+12345)%2147483648;return gseed/2147483648}
  for(var gi=0;gi<2600;gi++){gc.fillStyle='rgba('+(40+grnd()*60|0)+','+(44+grnd()*55|0)+','+(58+grnd()*60|0)+','+(.12+grnd()*.2)+')';gc.fillRect(grnd()*256,grnd()*256,2.5,2.5)}
  gc.strokeStyle='rgba(38,42,56,.55)';gc.lineWidth=3;
  for(var gt=0;gt<=256;gt+=64){gc.beginPath();gc.moveTo(gt,0);gc.lineTo(gt,256);gc.stroke();gc.beginPath();gc.moveTo(0,gt);gc.lineTo(256,gt);gc.stroke()}
  M.groundTex=new THREE.CanvasTexture(gcv);M.groundTex.wrapS=M.groundTex.wrapT=THREE.RepeatWrapping;M.groundTex.repeat.set(46,46);M.groundTex.encoding=THREE.sRGBEncoding;
  M.groundMat=new THREE.MeshStandardMaterial({map:M.groundTex,roughness:.96,metalness:0});
  var acv=document.createElement('canvas');acv.width=acv.height=256;var ac=acv.getContext('2d');
  ac.fillStyle='#333a4a';ac.fillRect(0,0,256,256);
  for(var ai=0;ai<3200;ai++){ac.fillStyle='rgba('+(120+grnd()*90|0)+','+(128+grnd()*90|0)+','+(145+grnd()*90|0)+','+(.05+grnd()*.14)+')';ac.fillRect(grnd()*256,grnd()*256,2,2)}
  M.roadTex=new THREE.CanvasTexture(acv);M.roadTex.wrapS=M.roadTex.wrapT=THREE.RepeatWrapping;M.roadTex.repeat.set(30,1);M.roadTex.encoding=THREE.sRGBEncoding;
  M.roadMat=new THREE.MeshStandardMaterial({map:M.roadTex,roughness:.94,metalness:0});}
 var ground=new THREE.Mesh(new THREE.PlaneGeometry(170,170),M.groundMat);
 ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;cityGroup.add(ground);
 // roads grid
 for(var i=-5;i<=5;i++){var r1=box(170,.02,2.2,M.roadMat,0,.01,i*12,cityGroup);r1.castShadow=false;
   var r2=box(2.2,.02,170,M.roadMat,i*12,.01,0,cityGroup);r2.castShadow=false;
   for(var j=-5;j<=5;j++){box(.18,.03,1.1,0xffd166,i*12,.03,j*12+3,cityGroup).castShadow=false}}
 // v24: أرصفة فاتحة ومعابر مشاة وميدان حول البرج
 for(var si2=-5;si2<=5;si2++){
   box(170,.035,.7,mat(0x99a0b2,.95,0),0,.018,si2*12-1.45,cityGroup).castShadow=false;
   box(170,.035,.7,mat(0x99a0b2,.95,0),0,.018,si2*12+1.45,cityGroup).castShadow=false;
   box(.7,.035,170,mat(0x99a0b2,.95,0),si2*12-1.45,.018,0,cityGroup).castShadow=false;
   box(.7,.035,170,mat(0x99a0b2,.95,0),si2*12+1.45,.018,0,cityGroup).castShadow=false;}
 for(var cxI=-2;cxI<=2;cxI++)for(var czI=-2;czI<=2;czI++){
   for(var stI=0;stI<4;stI++)box(.32,.04,1.9,0xe8eef8,cxI*12-1.35+stI*.9,.035,czI*12+2.6,cityGroup).castShadow=false;}
 var plaza=new THREE.Mesh(new THREE.CylinderGeometry(7.6,7.6,.09,36),mat(0x7d90b8,.9,0));
 plaza.position.y=.045;plaza.receiveShadow=true;cityGroup.add(plaza);
 var plazaRing=new THREE.Mesh(new THREE.TorusGeometry(7.6,.09,8,48),new THREE.MeshBasicMaterial({color:0xffd166}));
 plazaRing.rotation.x=Math.PI/2;plazaRing.position.y=.1;cityGroup.add(plazaRing);
 var bs=(typeof buildings!=='undefined'&&buildings)||[];
 var winMat=new THREE.MeshBasicMaterial({color:0xffd98a});
 bs.slice(0,130).forEach(function(b,bi){
   var h=12+Math.max(0,Math.min(1,((b.ht||40)-26)/48))*12,w=b.w*SC,d=b.h*SC; /* v32: مبنى ١٢–٢٤م (٤–٨ أدوار) قدام بطل ١٫٧م */
   var wallMat=makeFacadeMats()[bi%8].clone();
   if(wallMat.map){wallMat.map=wallMat.map.clone();wallMat.map.wrapT=THREE.RepeatWrapping;wallMat.map.repeat.set(1,Math.max(1,Math.round(h/3)/5));wallMat.map.needsUpdate=true;}
   if(wallMat.emissiveMap){wallMat.emissiveMap=wallMat.emissiveMap.clone();wallMat.emissiveMap.wrapT=THREE.RepeatWrapping;wallMat.emissiveMap.repeat.set(1,Math.max(1,Math.round(h/3)/5));wallMat.emissiveMap.needsUpdate=true;}
   var m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),wallMat);
   m.position.set(X(b.x+b.w/2),h/2,Z(b.y+b.h/2));m.castShadow=true;m.receiveShadow=true;cityGroup.add(m);cityGroup.userData.occluders.push(m);
   var door=box(1.15,2.2,.14,mat(0x3a2a1c,.85,.05),m.position.x,1.1,m.position.z+d/2+.05,cityGroup);door.castShadow=false;
   box(1.7,.14,.7,mat(0xb8a888,.95,0),m.position.x,.07,m.position.z+d/2+.4,cityGroup).castShadow=false;
   var roofM=box(w*1.04,.14,d*1.04,mat(0x6b4a3a,.9,.05),m.position.x,h+.07,m.position.z,cityGroup);cityGroup.userData.occluders.push(roofM);
   // v24: سور سطح وخزان مياه وتكييفات وهوائي بنقطة حمراء وامضة
   box(w*1.02,.34,.12,mat(0x9a7d5f,.9,0),m.position.x,h+.28,m.position.z+d/2,cityGroup);
   box(w*1.02,.34,.12,mat(0x9a7d5f,.9,0),m.position.x,h+.28,m.position.z-d/2,cityGroup);
   if(bi%3===0){var tank=cyl(.55,.55,1.0,mat(0x2e4a66,.6,.4),m.position.x+w*.26,h+.64,m.position.z-d*.22,cityGroup,10);
     cyl(.58,.58,.1,mat(0x1d3247,.6,.4),m.position.x+w*.26,h+1.18,m.position.z-d*.22,cityGroup,10);}
   if(bi%2===0)box(.7,.45,.5,mat(0xd8d4ca,.7,.2),m.position.x-w*.28,h+.36,m.position.z+d*.24,cityGroup);
   if(bi%5===0){cyl(.03,.03,1.7,0x8a94a8,m.position.x-w*.36,h+.95,m.position.z-d*.36,cityGroup,6);
     var bl=new THREE.Mesh(new THREE.SphereGeometry(.09,8,8),new THREE.MeshBasicMaterial({color:0xff3344}));
     bl.position.set(m.position.x-w*.36,h+1.85,m.position.z-d*.36);cityGroup.add(bl);blinkers.push(bl);}
   // v24: الشبابيك والباب واللافتة داخل خامة الواجهة — رسم أقل وتفاصيل أكثر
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
 // v24: كشافات بحث دوّارة من برج العقل المركزي
 searchCones=[];
 for(var scI=0;scI<2;scI++){var coneM=new THREE.Mesh(new THREE.ConeGeometry(3.4,17,18,1,true),
   new THREE.MeshBasicMaterial({color:0xfff2b0,transparent:true,opacity:.10,side:THREE.DoubleSide,depthWrite:false}));
  coneM.position.y=14.2;var pivot=new THREE.Group();pivot.position.y=14.2;
  coneM.position.set(0,-4.6,7.6);coneM.rotation.x=Math.PI/2.55;pivot.add(coneM);
  pivot.rotation.y=scI*Math.PI;tw.add(pivot);searchCones.push(pivot);}
 // street lamps
 for(var a=-4;a<=4;a++)for(var b2=-4;b2<=4;b2++){if((a+b2)%2)continue;
   cyl(.05,.05,2.2,0x39435a,a*12+1,1.1,b2*12+1,cityGroup);
   var lamp=new THREE.Mesh(new THREE.SphereGeometry(.16,8,8),new THREE.MeshBasicMaterial({color:0xffe2a0}));
   lamp.position.set(a*12+1,2.3,b2*12+1);cityGroup.add(lamp)}
 // v36: قهاوي بلدي حقيقية (Polyfork CC BY) بدل أكشاك الصناديق الإجرائية + مظلات وصناديق وبراميل وحاويات CC0
 for(var st2=0;st2<6;st2++){var sx=-38+st2*15.2,sz=(st2%2?14.6:-14.6),face=sz>0?Math.PI:0;
   prop('ahwa',sx,0,sz,2.6,face,cityGroup);
   prop('parasol',sx+2.6,0,sz+(sz>0?-1.6:1.6),2.3,st2,cityGroup);
   prop('crate',sx-2.4,0,sz+(sz>0?-.6:.6),.85,st2*.7,cityGroup);
   prop('barrel',sx-3.3,0,sz+(sz>0?-.4:.4),1.05,0,cityGroup);
   if(st2%2===0)prop('dumpster',sx+4.2,0,sz,1.25,face,cityGroup);
   else prop('trashcan',sx+4.0,0,sz+(sz>0?-1:1),.95,0,cityGroup);}
 // v36: أقماع مرور حقيقية حول الميدان بدل الأقماع الإجرائية
 for(var cn=0;cn<10;cn++){var ca=cn/10*Math.PI*2;
   prop('cone',Math.cos(ca)*9.4,0,Math.sin(ca)*9.4,.62,ca,cityGroup);}
 // v36: مقاعد كورنيش النيل الحقيقية (Polyfork CC BY) بدل المقاعد الإجرائية
 for(var bn=0;bn<8;bn++){var ba=bn/8*Math.PI*2+.4;
   prop('bench',Math.cos(ba)*6.6,0,Math.sin(ba)*6.6,.92,-ba+Math.PI/2,cityGroup);}
 // v36: حواجز إنشاءات عند مداخل الميدان + لافتات شوارع قاهرية وشجر فيكس عند التقاطعات
 for(var br=0;br<4;br++){var bra=br*Math.PI/2+.78;
   prop('barrier',Math.cos(bra)*10.8,0,Math.sin(bra)*10.8,1.0,-bra+Math.PI/2,cityGroup);}
 [[-24,-24],[24,-24],[-24,24],[24,24],[0,-36],[0,36]].forEach(function(sp,spi){
   prop('sign',sp[0]+1.2,0,sp[1]+1.2,2.7,spi*.9,cityGroup);
   prop('ficus',sp[0]-1.6,0,sp[1]-1.6,4.4,spi*1.3,cityGroup);});
 // Kenney CC0: مواقف محيطية خارج نطاق اللعب + أفق مبانٍ خلفي يملأ الشاشة (لا تداخل مع مسار الشخصيات)
 var carNames=['sedan','taxi','suv'];
 for(var ci=0;ci<10;ci++){var cx2=-54+ci*12;
   decor(carNames[ci%3],cx2,63.5,.95,Math.PI/2,cityGroup);
   decor(carNames[(ci+1)%3],cx2,-63.5,.95,-Math.PI/2,cityGroup);}
 var skyNames=['building-a','building-b','building-c','skyscraper-a','low-building-a','low-building-b'];
 for(var si=0;si<22;si++){var sa=si/22*Math.PI*2,sr=82+((si*13)%17);
   if(si>=15&&si<=17)continue; /* مكان مسجد الحي الحقيقي — لا مبنى فوقه */
   decor(skyNames[si%6],Math.cos(sa)*sr,Math.sin(sa)*sr,7+((si*7)%5),-sa+Math.PI/2,cityGroup);}
 // v36: مسجد حي قاهري حقيقي بمئذنة (Polyfork CC BY) في الأفق بدل مبانٍ إجرائية في قطاعه
 prop('mosque',-66,0,-54,27,Math.PI/4,cityGroup);
 // v36: سور كورنيش النيل الحجري (Polyfork CC BY) + فيكس بدل أحواض الزرع الإجرائية حول حدود اللعب
 for(var pi2=0;pi2<7;pi2++){var px2=-54+pi2*18;
   prop('balustrade',px2,0,60.5,1.05,0,cityGroup);
   prop('balustrade',px2,0,-60.5,1.05,Math.PI,cityGroup);
   if(pi2%2===0){prop('ficus',px2+4,0,57.5,4.6,pi2,cityGroup);prop('ficus',px2+4,0,-57.5,4.6,pi2+2,cityGroup);}}
}
var HERO_CHARS={'anim-man':'راجل','anim-woman':'ست','anim-boy':'شاب','anim-girl':'بنت','hero-woman':'ست المقاومة','hero-farmer':'الفلاح','hero-keeper':'عامل المزلقان'};
function heroLook(){try{return JSON.parse(localStorage.getItem('robotHeroLook')||'{}')}catch(e){return{}}}
function heroChoice(){try{var c=localStorage.getItem('robotHeroChar');return HERO_CHARS[c]?c:'anim-man'}catch(e){return 'anim-man'}}
function heroAccent(){try{return localStorage.getItem('robotHeroAccent')||'#38bdf8'}catch(e){return '#38bdf8'}}
function buildHero(){
 if(hero&&scene)scene.remove(hero);
 var lk=heroLook();
 heroActor=makeActor(heroChoice(),{height:1.70,tint:{'*':lk.skin||'#ffffff'},
   anims:{idle:'Idle',walk:'Walk',run:'Walk',attack:'Wave',cheer:'Wave'}});
 hero=heroActor.g;
 var ring=new THREE.Mesh(new THREE.TorusGeometry(.55,.05,8,28),new THREE.MeshBasicMaterial({color:new THREE.Color(heroAccent())}));
 ring.rotation.x=Math.PI/2;ring.position.y=.06;hero.add(ring);hero.userData.accentRing=ring;
 scene.add(hero);
}
function init(){
 readQuality();
 renderer=new THREE.WebGLRenderer({antialias:!qualityLite,powerPreference:qualityLite?'low-power':'high-performance'});
 renderer.setPixelRatio(qualityLite?0.75:Math.min(devicePixelRatio||1,1.5));
 var _origSetPR=renderer.setPixelRatio.bind(renderer);
 renderer.setPixelRatio=function(v){var mr=manualRatio();_origSetPR(mr===null?v:mr);};
 renderer.setSize(innerWidth,innerHeight,false);
 renderer.shadowMap.enabled=!qualityLite;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
 renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.5;
 renderer.domElement.id='gl3d';
 renderer.domElement.style.cssText='position:fixed;inset:0;width:100%;height:100%;z-index:0;pointer-events:none;display:block';
 document.body.insertBefore(renderer.domElement,document.body.firstChild);
 scene=new THREE.Scene();
 scene.background=new THREE.Color(0x2a3d6e);
 scene.fog=new THREE.Fog(0x2a3d6e,55,165);
 camera=new THREE.PerspectiveCamera(55,innerWidth/innerHeight,.1,300);camera.position.set(24,13,10);
 scene.add(new THREE.HemisphereLight(0xcfe0ff,0x4a4238,2.1));
 if(window.Shared3D){Shared3D.env(scene,renderer,'night',.6,false);Shared3D.credits();if(!manualMode())Shared3D.adaptive(renderer);}scene.background=new THREE.Color(0x33477a);scene.fog=new THREE.Fog(0x33477a,60,180);
 var moon=new THREE.DirectionalLight(0xffe8c8,2.0);
 moon.position.set(28,42,18);moon.castShadow=true;
 moon.shadow.mapSize.set(qualityLite?512:1024,qualityLite?512:1024); if(qualityLite)moon.castShadow=false;
 moon.shadow.camera.left=-34;moon.shadow.camera.right=34;moon.shadow.camera.top=34;moon.shadow.camera.bottom=-34;
 scene.add(moon);scene.userData.moon=moon;
 var glow=new THREE.PointLight(0xff3355,60,60);glow.position.set(0,15,0);scene.add(glow);
 // stars
 var starGeo=new THREE.BufferGeometry(),pts=[];
 for(var i=0;i<280;i++){var th=Math.random()*6.28,ph=Math.random()*.9+.15,r=140;
   pts.push(Math.cos(th)*r*Math.sin(ph),Math.cos(ph)*r*.6+8,Math.sin(th)*r*Math.sin(ph))}
 starGeo.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));
 stars=new THREE.Points(starGeo,new THREE.PointsMaterial({color:0xcfe4ff,size:.55}));stars.visible=!qualityLite;scene.add(stars);
 charCredits();
 buildHero();
 var robotTints=[0xd84a4a,0x8a94a8,0x4a6ad8,0xd88a2e,0x7a4ad8,0x3aa88a];
 for(var k=0;k<16;k++){
   var ra=makeActor('Robot',{height:1.85,tint:{Main:robotTints[k%6]},
     anims:{idle:'Idle',walk:'Walking',run:'Running',attack:'Punch',hit:'Death',cheer:'Wave'}});
   ra.g.visible=false;scene.add(ra.g);robotPool.push(ra)}
 var allyChars=['crowd_mechanic_man_navy_overalls','crowd_mechanic_woman_orange_overalls','crowd_marshal_man_red_vest','crowd_worker_man_light_blue_shirt'];
 for(var ai=0;ai<4;ai++){
   var aa=makeActor('lib-'+allyChars[ai],{height:1.7,anims:{idle:'parado',walk:'andar',run:'correr',attack:'empurrar',hit:'parado',cheer:'comemorar'}});
   aa.g.visible=false;scene.add(aa.g);allyPool.push(aa)}
 for(var q=0;q<40;q++){var b=new THREE.Mesh(new THREE.SphereGeometry(.16,8,8),new THREE.MeshBasicMaterial({color:new THREE.Color(heroAccent())}));b.scale.set(1,1,2.6);
   b.visible=false;scene.add(b);bulletPool.push(b)}
 // v24: أهالٍ Meshy (محبوسون/متبعون) + جسيمات قتال + درونات دورية + درع ووميض فوهة
 var civChars=['crowd_spectator_woman_pink_tshirt','crowd_spectator_man_blue_tshirt','crowd_spectator_old_woman_headscarf','crowd_spectator_old_man_straw_hat','farmer_bento','crowd_spectator_woman_purple_jacket','crowd_spectator_man_gray_jacket','mentor_zelia'];
 for(var cvi=0;cvi<8;cvi++){
   var ca2=makeActor('lib-'+civChars[cvi],{height:1.66+(cvi%3)*0.03,anims:{idle:'parado',walk:'andar',run:'correr',attack:'empurrar',hit:'parado',cheer:'comemorar'}});
   var cage=new THREE.Group();
   for(var cb=0;cb<8;cb++){var ang2=cb/8*Math.PI*2;
     var bar=cyl(.035,.035,2.15,mat(0x9fb4d8,.4,.7),Math.cos(ang2)*.85,1.07,Math.sin(ang2)*.85,cage,6);}
   var cageTop=new THREE.Mesh(new THREE.TorusGeometry(.85,.05,8,24),new THREE.MeshBasicMaterial({color:0xfbbf24}));
   cageTop.rotation.x=Math.PI/2;cageTop.position.y=2.16;cage.add(cageTop);
   var cageRing=new THREE.Mesh(new THREE.TorusGeometry(.95,.05,8,28),new THREE.MeshBasicMaterial({color:0xfbbf24}));
   cageRing.rotation.x=Math.PI/2;cageRing.position.y=.06;cage.add(cageRing);
   cage.visible=false;ca2.g.add(cage);ca2.cage=cage;
   ca2.g.visible=false;scene.add(ca2.g);civPool.push(ca2)}
 for(var fxi=0;fxi<220;fxi++){var fm=new THREE.Mesh(new THREE.SphereGeometry(.09,6,6),
   new THREE.MeshBasicMaterial({color:0xffd166,transparent:true,opacity:1}));
  fm.visible=false;scene.add(fm);fxParts.push({m:fm,vx:0,vy:0,vz:0,life:0,max:1})}
 for(var rgi=0;rgi<10;rgi++){var rm=new THREE.Mesh(new THREE.TorusGeometry(1,.07,8,40),
   new THREE.MeshBasicMaterial({color:0xffd166,transparent:true,opacity:.8}));
  rm.rotation.x=Math.PI/2;rm.visible=false;scene.add(rm);fxRings.push({m:rm,life:0,max:1,maxR:4})}
 flashLight=new THREE.PointLight(0xffc266,0,26);flashLight.position.y=2;scene.add(flashLight);
 shieldBubble=new THREE.Mesh(new THREE.SphereGeometry(1.25,20,14),
   new THREE.MeshBasicMaterial({color:0x4ade80,transparent:true,opacity:.16,side:THREE.DoubleSide,depthWrite:false}));
 shieldBubble.visible=false;scene.add(shieldBubble);
 muzzle=new THREE.Mesh(new THREE.SphereGeometry(.30,10,8),
   new THREE.MeshBasicMaterial({color:0xffe9a0,transparent:true,opacity:.95}));
 muzzle.visible=false;scene.add(muzzle);
 for(var dri=0;dri<4;dri++){var dg=new THREE.Group();
   var db=new THREE.Mesh(new THREE.OctahedronGeometry(.34),
     new THREE.MeshStandardMaterial({color:0x27324d,emissive:0xff3355,emissiveIntensity:.5,roughness:.4,metalness:.6}));
   dg.add(db);
   var deye=new THREE.Mesh(new THREE.SphereGeometry(.12,10,8),new THREE.MeshBasicMaterial({color:0xff4455}));
   deye.position.y=-.18;dg.add(deye);dg.userData.eye=deye;
   scene.add(dg);patrolDrones.push(dg)}
 buildCity();
 addEventListener('resize',function(){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight,false)});
 requestAnimationFrame(tick);
}
var lastPx=0,lastPy=0,menuAng=0;
function tick(now){
 requestAnimationFrame(tick);
 if(!on)return;
 frames++;
 if(lastNow){var _fm=now-lastNow;if(_fm>0&&_fm<250){frameMsAvg=frameMsAvg*.95+_fm*.05;if(frameMsAvg>34)slowFrames++;else slowFrames=Math.max(0,slowFrames-2);
  if(slowFrames>140&&!degraded&&renderer&&manualMode()!=='high'){degraded=true;qualityLite=true;try{if(!manualMode())localStorage.setItem('robotInvasionQuality','lite')}catch(e){}
   renderer.setPixelRatio(1);renderer.shadowMap.enabled=false;if(scene&&scene.userData.moon)scene.userData.moon.castShadow=false;
   if(scene)scene.traverse(function(o){if(o.material)o.material.needsUpdate=true});}}}
 var t=(now-t0)/1000;var dt=Math.min(.05,lastNow?(now-lastNow)/1000:.016);lastNow=now;
 var bs=(typeof buildings!=='undefined'&&buildings)||[];
 var key=bs.length+':'+((typeof S!=='undefined'&&S&&S.chapter)||0);
 if(key!==cityKey&&bs.length){cityKey=key;buildCity()}
 if(cityGroup&&cityGroup.userData.core){var p=1+Math.sin(t*2.4)*.12;cityGroup.userData.core.scale.set(p,p,p);
   cityGroup.userData.ring.rotation.z=t*.7}
 // v24: حياة المدينة — هوائيات وامضة وكشافات ودرونات دورية وجسيمات
 blinkers.forEach(function(bl,bi2){bl.visible=Math.sin(t*2.6+bi2*1.7)>0});
 searchCones.forEach(function(pv,pi3){pv.rotation.y=t*.45+pi3*Math.PI});
 patrolDrones.forEach(function(dg,di){var da=t*.22+di*1.57,dr=17+di*4.5;
   dg.position.set(Math.cos(da)*dr,7.5+Math.sin(t*1.3+di)*1.1,Math.sin(da)*dr);
   dg.rotation.y=-da;if(dg.userData.eye)dg.userData.eye.visible=Math.sin(t*5+di*2)>-.2;});
 updateFx(dt);
 var inGame=(typeof P!=='undefined'&&P&&typeof S!=='undefined'&&S&&S.mode!=='menu');
 var menuEl=document.getElementById('menu');
 var menuOpen=menuEl&&getComputedStyle(menuEl).display!=='none';
 if(inGame&&!menuOpen){
   var px=X(P.x),pz=Z(P.y);
   var spd=Math.min(1,Math.hypot(P.x-lastPx,P.y-lastPy)*2.2);lastPx=P.x;lastPy=P.y;
   hero.visible=true;hero.position.x=px;hero.position.z=pz;hero.position.y=0;
   hero.rotation.y=Math.atan2(Math.cos(P.ang||0),Math.sin(P.ang||0));
   heroActor.setAnim(spd>.55?'run':(spd>.08?'walk':'idle'));heroActor.update(dt);
   var portrait=innerHeight>innerWidth;
   var back=portrait?12.5:11,up=portrait?7.5:6.5;
   var want=new THREE.Vector3(px,up,pz+back*.82);
   if(camera.position.distanceTo(want)>40)camera.position.copy(want);
   else camera.position.lerp(want,1-Math.pow(0.001,dt));
   camera.lookAt(px,1.25,pz-2.2);
   if(shakeT>0){shakeT-=dt;camera.position.x+=(Math.random()-.5)*shakeT*.9;camera.position.y+=(Math.random()-.5)*shakeT*.6;}
   /* تلاشي أي مبنى بين الكاميرا والبطل: لا شخصية مختفية تحت/خلف مبنى */
   if(cityGroup&&cityGroup.userData.occluders){
     var dir=new THREE.Vector3(px-camera.position.x,1.2-camera.position.y,pz-camera.position.z);
     var dist=dir.length();dir.normalize();
     var ray=new THREE.Raycaster(camera.position,dir,0.5,dist-0.6);
     var hits=ray.intersectObjects(cityGroup.userData.occluders,false);
     var hitSet={};hits.forEach(function(h){hitSet[h.object.uuid]=1});
     cityGroup.userData.occluders.forEach(function(m){
       var fade=!!hitSet[m.uuid];
       if(m.userData.faded!==fade){m.userData.faded=fade;
         m.material.transparent=fade;m.material.opacity=fade?0.10:1;m.material.depthWrite=!fade;m.material.needsUpdate=true;
         m.castShadow=!fade;}
     });
   }
   if(scene.userData.moon){scene.userData.moon.position.set(px+28,42,pz+18);scene.userData.moon.target.position.set(px,0,pz);scene.userData.moon.target.updateMatrixWorld()}
   var rs=(typeof robots!=='undefined'&&robots)||[];
   robotPool.forEach(function(ra,i){
     var r=rs[i],g=ra.g;
     if(!r){g.visible=false;return}
     g.visible=true;g.position.x=X(r.x);g.position.z=Z(r.y);
     var s=Math.max(.75,Math.min(2.6,(r.r||18)/19))*(r.mirror?1.18+Math.sin(t*6+i)*.05:1);g.scale.set(s,s,s);
     g.rotation.y=Math.atan2(Math.cos(r.ang||0),Math.sin(r.ang||0));
     ra.setAnim(r.stun>0?'idle':((r.atkT>0)?'attack':(r.type==='drone'?'walk':'run')));
     ra.update(dt);
     g.position.y=r.type==='drone'?1.15+Math.sin(t*3+i)*.18:0;
     if(r.stun>0)g.rotation.z=Math.sin(t*22)*.08;else g.rotation.z=0;
   });
   var als=(typeof allies!=='undefined'&&allies)||[];
   allyPool.forEach(function(aa,i){
     var al=als[i],g=aa.g;
     if(!al){g.visible=false;return}
     g.visible=true;g.position.set(X(al.x),0,Z(al.y));
     g.rotation.y=Math.atan2(Math.cos(al.ang||0),Math.sin(al.ang||0));
     aa.setAnim('run');aa.update(dt);
   });
   var cd=(typeof compDrone!=='undefined'&&compDrone)||null;
   if(cd){if(!scene.userData.compDrone){var cg=new THREE.Group();
      var body=new THREE.Mesh(new THREE.OctahedronGeometry(.42),new THREE.MeshStandardMaterial({color:0x0f2748,emissive:0x38bdf8,emissiveIntensity:.55,roughness:.35,metalness:.6}));
      cg.add(body);
      var ring=new THREE.Mesh(new THREE.TorusGeometry(.62,.05,8,28),new THREE.MeshBasicMaterial({color:0x7dd3fc}));
      ring.rotation.x=Math.PI/2;cg.add(ring);cg.userData.ring=ring;
      var eye=new THREE.Mesh(new THREE.SphereGeometry(.14,12,10),new THREE.MeshBasicMaterial({color:0xe0f2fe}));
      eye.position.y=.1;cg.add(eye);scene.add(cg);scene.userData.compDrone=cg;}
     var cm=scene.userData.compDrone;cm.visible=true;
     cm.position.set(X(cd.x),1.55+Math.sin(t*3.2)*.14,Z(cd.y));
     cm.rotation.y=t*1.4;if(cm.userData.ring)cm.userData.ring.rotation.z=t*5;}
   else if(scene.userData.compDrone)scene.userData.compDrone.visible=false;
   var bl=(typeof bullets!=='undefined'&&bullets)||[];
   bulletPool.forEach(function(m,i){var b=bl[i];if(!b){m.visible=false;return}
     m.visible=true;m.position.set(X(b.x),1.15,Z(b.y));
     m.rotation.y=Math.atan2(Math.cos(b.ang||0),Math.sin(b.ang||0));});
   // v24: الأهالي في 3D — قفص طاقة للمحبوس ومشي للمتبع وتلويح للحر
   var cits=(typeof citizens!=='undefined'&&citizens)||[];
   civPool.forEach(function(ca3,ci2){
     var ct=cits[ci2],g=ca3.g;
     if(!ct){g.visible=false;return}
     g.visible=true;g.position.set(X(ct.x),0,Z(ct.y));
     var cspd=Math.min(1,Math.hypot(ct.x-(ca3.px||ct.x),ct.y-(ca3.py||ct.y))*2.4);
     if(cspd>.05)g.rotation.y=Math.atan2(ct.x-ca3.px,ct.y-ca3.py)+Math.PI;
     ca3.px=ct.x;ca3.py=ct.y;
     if(ca3.cage)ca3.cage.visible=(ct.state==='caged');
     ca3.setAnim(ct.state==='caged'?'attack':(cspd>.08?'walk':'cheer'));ca3.update(dt);
   });
   // v24: مؤثرات قتال من حالة اللعب الحقيقية
   var dy=(typeof dying!=='undefined'&&dying)||[];
   if(dy.length>prevDying){for(var dI=prevDying;dI<dy.length;dI++){var dd=dy[dI];
     spawnFx(X(dd.x),1.1,Z(dd.y),0xffa53a,26,4.6,.75,1.5,1.8);
     spawnFx(X(dd.x),1.1,Z(dd.y),0xff4455,14,3.2,.6,1.2,1.4);
     spawnRing(X(dd.x),Z(dd.y),0xffb45e,dd.type==='boss'?9:4.6,.55);
     flashLight.position.set(X(dd.x),2.2,Z(dd.y));flashLight.intensity=90;
     shakeT=Math.max(shakeT,dd.type==='boss'?.5:.22);}}
   prevDying=dy.length;
   if(bl.length>prevBullets){muzzle.visible=true;
     muzzle.position.set(px+Math.sin(hero.rotation.y)*.85,1.32,pz+Math.cos(hero.rotation.y)*.85);
     muzzle.scale.setScalar(1+Math.random()*.7);
     flashLight.position.copy(muzzle.position);flashLight.intensity=Math.max(flashLight.intensity,26);
     spawnFx(muzzle.position.x,1.32,muzzle.position.z,0xffd98a,3,1.6,.22,.8,.6);}
   else if(!(P.muzzleT>0))muzzle.visible=false;
   prevBullets=bl.length;
   if(prevEmpT<=0&&P.empT>2.4){spawnRing(px,pz,0xfbbf24,11,.8,.25);
     spawnFx(px,1.2,pz,0xfde68a,30,6.5,.6,1.2,1.2);shakeT=Math.max(shakeT,.3);}
   prevEmpT=P.empT||0;
   if(P.shieldT>0){shieldBubble.visible=true;
     shieldBubble.position.set(px,1.05,pz);
     var sps=1+Math.sin(t*7)*.05;shieldBubble.scale.set(sps,sps,sps);}
   else shieldBubble.visible=false;
   if(P.dashT>0)spawnFx(px,.7,pz,0xfda4af,2,1.1,.4,1.1,.5);
   if(P.hurtT>.2&&Math.random()<.6)spawnFx(px,1.2,pz,0xf87171,3,2.2,.4,1,1);
 }else{
   // menu attract: orbiting city + hero & robots patrolling from first second
   menuAng=t*.14;
   var cx=Math.cos(menuAng)*26,cz=Math.sin(menuAng)*26;
   camera.position.lerp(new THREE.Vector3(cx,13,cz),.05);
   camera.lookAt(0,3.5,0);
   hero.visible=true;
   var hx=Math.cos(t*.5)*7,hz=Math.sin(t*.5)*7;
   hero.position.set(hx,0,hz);hero.rotation.y=Math.atan2(-Math.sin(t*.5),Math.cos(t*.5))+Math.PI/2;
   heroActor.setAnim('run');heroActor.update(dt);
   robotPool.forEach(function(ra,i){
     var g=ra.g;
     if(i>7){g.visible=false;return}
     g.visible=true;var a=t*.34+i*.785,r=11+(i%3)*2.4;
     g.position.set(Math.cos(a)*r,0,Math.sin(a)*r);
     g.rotation.y=-a;
     ra.setAnim(i%3===0?'attack':'run');ra.update(dt);
   });
   allyPool.forEach(function(aa){aa.g.visible=false});
   civPool.forEach(function(ca4,ci3){var g=ca4.g;
     if(ci3>3){g.visible=false;return}
     g.visible=true;if(ca4.cage)ca4.cage.visible=false;
     var wa=t*.3+ci3*1.57,wr=13.5;
     g.position.set(Math.cos(wa)*wr,0,Math.sin(wa)*wr);
     g.rotation.y=-wa+Math.PI;
     ca4.setAnim('walk');ca4.update(dt);});
   shieldBubble.visible=false;muzzle.visible=false;
   if(scene.userData.compDrone)scene.userData.compDrone.visible=false;
   bulletPool.forEach(function(m){m.visible=false});
 }
 renderer.render(scene,camera);
}
function applyQuality3D(){
  if(!renderer)return;
  var lite=false,m=manualMode();
  try{lite=m?m==='lite':localStorage.getItem('robotInvasionQuality')==='lite';}catch(e){}
  qualityLite=lite;
  renderer.setPixelRatio(lite?0.75:Math.min(devicePixelRatio||1,1.5));
  renderer.shadowMap.enabled=!lite;
  if(scene&&scene.userData.moon)scene.userData.moon.castShadow=!lite;
  if(stars)stars.visible=!lite;
  if(scene)scene.traverse(function(o){if(o.material)o.material.needsUpdate=true});
}
setInterval(applyQuality3D,700);
addEventListener('storage',function(e){if(e.key==='robotInvasionQualityMode'||e.key==='robotInvasionQuality')applyQuality3D();});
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
window.__scene3d={get frames(){return frames},get on(){return on},get quality(){return qualityLite?'lite':'high'},get degraded(){return degraded},get pixelRatio(){return renderer?renderer.getPixelRatio():null},get shadows(){return renderer?renderer.shadowMap.enabled:null},get stars(){return stars?stars.visible:null},applyQuality3D:applyQuality3D,setHero:function(){if(scene)buildHero()},heroChoice:heroChoice,get frameMsAvg(){return Math.round(frameMsAvg*10)/10},toggle:function(){btn.click()},debug:function(){return{heroH:1.70,heroChoice:heroChoice(),heroLook:heroLook(),buildingH:cityGroup?cityGroup.children.filter(function(o){return o.geometry&&o.geometry.parameters&&o.geometry.parameters.height>=12&&o.geometry.parameters.height<=24}).map(function(o){return o.geometry.parameters.height}).slice(0,5):[],hero:hero?hero.position.toArray():null,cam:camera?camera.position.toArray():null,heroReady:!!(heroActor&&heroActor.ready),robotsReady:robotPool.filter(function(r){return r.ready}).length,alliesReady:allyPool.filter(function(r){return r.ready}).length,civReady:civPool.filter(function(r){return r.ready}).length,allyModels:allyPool.map(function(r){return r.name}),civModels:civPool.map(function(r){return r.name}),heroFallback:!!(heroActor&&heroActor.fallback),fxActive:fxParts.filter(function(p){return p.m.visible}).length,blinkers:blinkers.length,propsReady:propsReady,propsPlaced:propsPlaced,propModels:Object.keys(__propCache)}}};
})();
