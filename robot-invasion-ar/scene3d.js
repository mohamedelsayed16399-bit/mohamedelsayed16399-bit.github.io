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
var renderer,scene,camera,hero,heroActor,robotPool=[],allyPool=[],bulletPool=[],cityGroup=null,cityKey='',t0=performance.now(),frames=0,lastNow=0;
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
      var model=__cloneSkinned(gltf.scene);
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
  d.innerHTML='<b>شخصيات ثلاثية الأبعاد</b><br>البطل والرفقاء: مجسمات Meshy من رسم مرجعي (حل كلود) — CC BY 4.0 مع الإسناد.<br>روبوتات: RobotExpressive — Tomás Laulhé (Quaternius) CC0.<br>التفاصيل في <span dir="ltr">chars/CREDITS.txt</span>';
  document.body.appendChild(d)});
 document.body.appendChild(b);
}
function buildCity(){
 if(cityGroup){scene.remove(cityGroup)}
 cityGroup=new THREE.Group();scene.add(cityGroup);cityGroup.userData.occluders=[];
 pbrMats();var ground=new THREE.Mesh(new THREE.PlaneGeometry(170,170),mat(0x51638c,.95,0));
 ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;cityGroup.add(ground);
 // roads grid
 for(var i=-5;i<=5;i++){var r1=box(170,.02,2.2,mat(0x2e3c5e,.9,0),0,.01,i*12,cityGroup);r1.castShadow=false;
   var r2=box(2.2,.02,170,mat(0x2e3c5e,.9,0),i*12,.01,0,cityGroup);r2.castShadow=false;
   for(var j=-5;j<=5;j++){box(.18,.03,1.1,0xffd166,i*12,.03,j*12+3,cityGroup).castShadow=false}}
 var bs=(typeof buildings!=='undefined'&&buildings)||[];
 var winMat=new THREE.MeshBasicMaterial({color:0xffd98a});
 bs.slice(0,130).forEach(function(b,bi){
   var h=4.2+Math.max(0,Math.min(1,((b.ht||40)-26)/48))*7.8,w=b.w*SC,d=b.h*SC; /* v23: مبنى ٤٫٢–١٢م قدام بطل ١٫٧٢م */ /* بصمة بصرية = بصمة التصادم بالضبط: لا شخصية تحت مبنى */
   var col=new THREE.Color(b.c||'#3a4a6b');col.multiplyScalar(2.1);
   var wallMat=mat(col.lerp(new THREE.Color(0xffffff),.55).getHex(),.85,.05);
   var m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),wallMat||mat(col.getHex(),.85,.05));
   m.position.set(X(b.x+b.w/2),h/2,Z(b.y+b.h/2));m.castShadow=true;m.receiveShadow=true;cityGroup.add(m);cityGroup.userData.occluders.push(m);
   var roofM=box(w*1.04,.14,d*1.04,mat(0x6b4a3a,.9,.05),m.position.x,h+.07,m.position.z,cityGroup);cityGroup.userData.occluders.push(roofM);
   // lit windows facing street (cheap emissive strips)
   var floors=Math.max(1,Math.round(h/2.9));
   for(var k=0;k<floors;k++){var wy=1.9+k*2.9;if(wy>h-.6)break;
     var win=new THREE.Mesh(new THREE.BoxGeometry(w*.72,.5,.03),winMat);
     win.position.set(m.position.x,wy,m.position.z+d/2+.02);cityGroup.add(win);
     var win2=new THREE.Mesh(new THREE.BoxGeometry(w*.72,.5,.03),winMat);
     win2.position.set(m.position.x,wy,m.position.z-d/2-.02);cityGroup.add(win2)}
   var door=new THREE.Mesh(new THREE.BoxGeometry(.95,2.1,.06),mat(0x5a3a22,.8,.05));
   door.position.set(m.position.x,1.05,m.position.z+d/2+.03);cityGroup.add(door);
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
 // Kenney CC0: مواقف محيطية خارج نطاق اللعب + أفق مبانٍ خلفي يملأ الشاشة (لا تداخل مع مسار الشخصيات)
 var carNames=['sedan','taxi','suv'];
 for(var ci=0;ci<10;ci++){var cx2=-54+ci*12;
   decor(carNames[ci%3],cx2,63.5,.95,Math.PI/2,cityGroup);
   decor(carNames[(ci+1)%3],cx2,-63.5,.95,-Math.PI/2,cityGroup);}
 var skyNames=['building-a','building-b','building-c','skyscraper-a','low-building-a','low-building-b'];
 for(var si=0;si<22;si++){var sa=si/22*Math.PI*2,sr=82+((si*13)%17);
   decor(skyNames[si%6],Math.cos(sa)*sr,Math.sin(sa)*sr,7+((si*7)%5),-sa+Math.PI/2,cityGroup);}
 for(var pi2=0;pi2<12;pi2++){var pa2=pi2/12*Math.PI*2;
   decor('planter',Math.cos(pa2)*61.5,Math.sin(pa2)*61.5,2.6,pa2,cityGroup);}
}
var HERO_CHARS={'hero-woman':'ست المقاومة','hero-farmer':'الفلاح','hero-keeper':'عامل المزلقان'};
function heroChoice(){try{var c=localStorage.getItem('robotHeroChar');return HERO_CHARS[c]?c:'hero-woman'}catch(e){return 'hero-woman'}}
function heroAccent(){try{return localStorage.getItem('robotHeroAccent')||'#38bdf8'}catch(e){return '#38bdf8'}}
function buildHero(){
 if(hero&&scene)scene.remove(hero);
 heroActor=makeActor(heroChoice(),{height:1.72,
   anims:{idle:'Idle',walk:'Walk',run:'Walk',attack:'Wave',cheer:'Wave'}},
   makeFigure(0x0f7a5c,0xffd166,false));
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
     anims:{idle:'Idle',walk:'Walking',run:'Running',attack:'Punch',hit:'Death',cheer:'Wave'}},
     makeFigure(0x4a5872,0xff4455,true));
   ra.g.visible=false;scene.add(ra.g);robotPool.push(ra)}
 var allyChars=['hero-farmer','hero-keeper','hero-woman','hero-farmer'];
 for(var ai=0;ai<4;ai++){
   var aa=makeActor(allyChars[ai],{height:1.7,
     anims:{idle:'Idle',walk:'Walk',run:'Walk',attack:'Wave',cheer:'Wave'}},
     makeFigure(0x2f7fd0,0xffffff,false));
   aa.g.visible=false;scene.add(aa.g);allyPool.push(aa)}
 for(var q=0;q<40;q++){var b=new THREE.Mesh(new THREE.SphereGeometry(.16,8,8),new THREE.MeshBasicMaterial({color:new THREE.Color(heroAccent())}));b.scale.set(1,1,2.6);
   b.visible=false;scene.add(b);bulletPool.push(b)}
 buildCity();
 addEventListener('resize',function(){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight,false)});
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
 var inGame=(typeof P!=='undefined'&&P&&typeof S!=='undefined'&&S&&S.mode!=='menu');
 var menuEl=document.getElementById('menu');
 var menuOpen=menuEl&&getComputedStyle(menuEl).display!=='none';
 if(inGame&&!menuOpen){
   var px=X(P.x),pz=Z(P.y);
   var spd=Math.min(1,Math.hypot(P.x-lastPx,P.y-lastPy)*2.2);lastPx=P.x;lastPy=P.y;
   hero.visible=true;hero.position.x=px;hero.position.z=pz;hero.position.y=0;
   hero.rotation.y=Math.atan2(Math.cos(P.ang||0),Math.sin(P.ang||0));
   if(heroActor.fallback)animateFigure(heroActor.fallback,t,Math.max(spd,.12));
   heroActor.setAnim(spd>.55?'run':(spd>.08?'walk':'idle'));heroActor.update(dt);
   var portrait=innerHeight>innerWidth;
   var back=portrait?21:17,up=portrait?16.5:13;
   var want=new THREE.Vector3(px,up,pz+back*.82);
   if(camera.position.distanceTo(want)>40)camera.position.copy(want);
   else camera.position.lerp(want,1-Math.pow(0.001,dt));
   camera.lookAt(px,0.9,pz-1.5);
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
         m.material.transparent=fade;m.material.opacity=fade?0.22:1;m.material.needsUpdate=true;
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
     if(ra.fallback)animateFigure(ra.fallback,t+i*.7,.8);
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
     if(aa.fallback)animateFigure(aa.fallback,t+i,.8);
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
     m.visible=true;m.position.set(X(b.x),1.15,Z(b.y))});
 }else{
   // menu attract: orbiting city + hero & robots patrolling from first second
   menuAng=t*.14;
   var cx=Math.cos(menuAng)*26,cz=Math.sin(menuAng)*26;
   camera.position.lerp(new THREE.Vector3(cx,13,cz),.05);
   camera.lookAt(0,3.5,0);
   hero.visible=true;
   var hx=Math.cos(t*.5)*7,hz=Math.sin(t*.5)*7;
   hero.position.set(hx,0,hz);hero.rotation.y=Math.atan2(-Math.sin(t*.5),Math.cos(t*.5))+Math.PI/2;
   if(heroActor.fallback)animateFigure(heroActor.fallback,t,.9);
   heroActor.setAnim('run');heroActor.update(dt);
   robotPool.forEach(function(ra,i){
     var g=ra.g;
     if(i>7){g.visible=false;return}
     g.visible=true;var a=t*.34+i*.785,r=11+(i%3)*2.4;
     g.position.set(Math.cos(a)*r,0,Math.sin(a)*r);
     g.rotation.y=-a;
     if(ra.fallback)animateFigure(ra.fallback,t+i,.85);
     ra.setAnim(i%3===0?'attack':'run');ra.update(dt);
   });
   allyPool.forEach(function(aa){aa.g.visible=false});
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
window.__scene3d={get frames(){return frames},get on(){return on},get quality(){return qualityLite?'lite':'high'},get degraded(){return degraded},get pixelRatio(){return renderer?renderer.getPixelRatio():null},get shadows(){return renderer?renderer.shadowMap.enabled:null},get stars(){return stars?stars.visible:null},applyQuality3D:applyQuality3D,setHero:function(){if(scene)buildHero()},heroChoice:heroChoice,get frameMsAvg(){return Math.round(frameMsAvg*10)/10},toggle:function(){btn.click()},debug:function(){return{hero:hero?hero.position.toArray():null,cam:camera?camera.position.toArray():null,heroReady:!!(heroActor&&heroActor.ready),robotsReady:robotPool.filter(function(r){return r.ready}).length,alliesReady:allyPool.filter(function(r){return r.ready}).length}}};
})();
