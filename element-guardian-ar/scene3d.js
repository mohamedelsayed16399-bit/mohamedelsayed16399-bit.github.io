/* حارس العناصر — مشهد Three.js 3D بأصول CC0 مرخصة (Poly Haven PBR/HDRI + Kenney glTF عبر ../shared3d)، يعكس اللاعب والأعداء */
(function(){
'use strict';
if(!window.THREE)return;
var KEY='elementGuardian3D';
var on=localStorage.getItem(KEY)!=='0';
var cv2=document.getElementById('game');
var btn=document.createElement('button');
btn.id='btn3d';btn.textContent='🧊 3D';
btn.style.cssText='order:4;flex:none;pointer-events:auto;min-width:56px;min-height:44px;border-radius:14px;border:2px solid rgba(255,255,255,.5);background:rgba(8,30,34,.85);color:#fff;font-weight:900;font-size:15px;padding:6px 10px;box-shadow:0 6px 18px rgba(0,0,0,.45)';
(document.getElementById('topbar')||document.body).appendChild(btn);
var renderer,scene,camera,hero,heroActor,enemyPool=[],compPool=[],citizenPool=[],projPool=[],clouds=[],waterfalls=[],flames=[],crystals=[],t0=performance.now(),frames=0,lastNow=0,heroOrb,heroGlow;
var SC=0.045;
var qualityMode='auto',qualityLite=false;
function readQuality(){
 try{var d=JSON.parse(localStorage.getItem('elementGuardianSave')||'{}');
  qualityMode=['auto','high','light'].includes(d.quality)?d.quality:'auto';}catch(e){qualityMode='auto';}
 var weak=(navigator.hardwareConcurrency||8)<=4||(navigator.deviceMemory&&navigator.deviceMemory<=2);
 qualityLite=qualityMode==='light'||(qualityMode==='auto'&&!!weak);
 return qualityLite;
}
function applyQuality3D(){
 readQuality();
 if(!renderer)return;
 var targetPR=qualityLite?0.75:qualityMode==='high'?1.5:1.25;
 if(renderer.getPixelRatio()!==targetPR)renderer.setPixelRatio(targetPR);
 renderer.shadowMap.enabled=!qualityLite;
 if(scene&&scene.userData.sunL)scene.userData.sunL.castShadow=!qualityLite;
 crystals.forEach(function(c){c.visible=!qualityLite});
 flames.forEach(function(f){f.visible=!qualityLite});
 clouds.forEach(function(c,i){c.visible=!qualityLite||i%3===0});
 if(renderer.domElement.width!==Math.round(innerWidth*targetPR))renderer.setSize(innerWidth,innerHeight);
}
setInterval(function(){applyQuality3D();btn.style.display=document.querySelector('.overlay:not(.hidden)')?'none':'';},300); // world 5600 -> 252 units along X
function X(x){return x*SC}
function mat(c,r,m){return new THREE.MeshStandardMaterial({color:c,roughness:r==null?.8:r,metalness:m==null?.05:m})}
var M={};
function pbrMats(){if(M.grass||!window.Shared3D)return;
 M.grass=Shared3D.mat('grass',0xffffff,70,7);
 M.lane=Shared3D.mat('cobble',0xe8d9b8,60,1.4);
 M.rock=Shared3D.mat('rock',0xcfd8e2,3,3);
 M.snow=Shared3D.mat('snow',0xffffff,2,2);
 M.plaster=Shared3D.mat('plaster',0xfff2d8,1.5,3);
 M.wood=Shared3D.mat('wood',0xffffff,3,1);
 M.sand=Shared3D.mat('sand',0xffffff,8,3);
 /* أرض لا تسودّ أبدًا لو تأخرت/فشلت الخامة الخارجية */
 if(M.grass&&M.grass.emissive){M.grass.emissive.set(0x1d4a24);M.grass.emissiveIntensity=.55}
 if(M.lane&&M.lane.emissive){M.lane.emissive.set(0x4a3d24);M.lane.emissiveIntensity=.5}}
function decor(name,x,y,z,scale,ry){if(!window.Shared3D)return;
 Shared3D.model(name,function(g){g.position.set(x,y||0,z);g.scale.set(scale,scale,scale);g.rotation.y=ry||0;scene.add(g)});}
/* v34: أصول جاهزة حقيقية (props/) بدل الإجرائي — طبيعة Kenney CC0 وعصي/مشاعل Quaternius CC0
   وصناديق/جرعات Kenney CC0 وأعمدة معابد. تطبيع بالمقياس الحقيقي وتثبيت على الأرض، خلف مسار اللعب. */
var __propCache={},__propQueue={},propsReady=0,propsPlaced=0;
function prop(name,x,y,z,targetH,ry,tintHex){
 propsPlaced++;
 var place=function(gltf){
   try{
     var m=gltf.scene.clone(true);m.updateMatrixWorld(true);
     var bb=new THREE.Box3().setFromObject(m);
     var h=Math.max(.01,bb.max.y-bb.min.y),s=(targetH||1)/h;
     m.scale.setScalar(s);
     m.position.set(x-(bb.min.x+bb.max.x)/2*s,(y||0)-bb.min.y*s,z-(bb.min.z+bb.max.z)/2*s);
     m.rotation.y=ry||0;
     m.traverse(function(o){if(o.isMesh){o.castShadow=true;o.receiveShadow=true;
       if(o.material){o.material=o.material.clone();o.material.envMapIntensity=.55;
         if(tintHex&&o.material.name==='Gem')o.material.color.set(tintHex);
         if(tintHex&&o.material.name==='Fire'){o.material.color.set(tintHex);o.material.emissive=new THREE.Color(tintHex);o.material.emissiveIntensity=.7}}}});
     scene.add(m);propsReady++;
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
function cone(r,h,c,x,y,z,parent,seg){var o=new THREE.Mesh(new THREE.ConeGeometry(r,h,seg||8),typeof c==='object'?c:mat(c,.9,0));o.position.set(x,y,z);o.castShadow=true;(parent||scene).add(o);return o}
function sph(r,c,x,y,z,parent){var o=new THREE.Mesh(new THREE.SphereGeometry(r,14,10),typeof c==='object'?c:mat(c,.85,0));o.position.set(x,y,z);o.castShadow=true;(parent||scene).add(o);return o}
var ELEM={air:0xbfe8ff,water:0x2ea8ff,earth:0x7ac74f,fire:0xff7a2e};
function makeFigure(robeC,accentC,enemy){
 var g=new THREE.Group();
 var legs=new THREE.Group(),arms=new THREE.Group();
 [-0.15,0.15].forEach(function(dx){var l=box(.22,.6,.26,enemy?0x33262e:0x2e4a3a,dx,.3,0,legs);l.geometry.translate(0,-.2,0);l.position.y=.6});
 g.add(legs);
 cone(.52,1.05,robeC,0,.95,0,g,10);                    // robe
 box(.56,.16,.4,accentC,0,1.32,0,g);                   // sash
 [-0.4,0.4].forEach(function(dx){var a=box(.19,.62,.22,robeC,dx,1.05,0,arms);a.geometry.translate(0,-.22,0);a.position.y=1.32});
 g.add(arms);
 sph(.27,enemy?0xc9a189:0xe8b48c,0,1.72,0,g);          // head
 cone(.34,.5,accentC,0,2.05,0,g,10);                   // hood/hat
 var orb=new THREE.Mesh(new THREE.SphereGeometry(.17,12,10),new THREE.MeshBasicMaterial({color:accentC}));
 orb.position.set(.48,1.15,.18);g.add(orb);
 var glow=new THREE.PointLight(accentC,5,5);glow.position.copy(orb.position);g.add(glow);
 g.userData={legs:legs,arms:arms,orb:orb};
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
      model.updateMatrixWorld(true);
      var bb=new THREE.Box3().setFromObject(model,true);
      var h=Math.max(0.01,bb.max.y-bb.min.y);
      var target=opts.height||1.95;
      var sc=target/h;
      model.scale.setScalar(sc);
      model.position.set(-(bb.min.x+bb.max.x)/2*sc,-bb.min.y*sc,-(bb.min.z+bb.max.z)/2*sc);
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
 var b=document.createElement('button');b.id='charCredits';b.textContent='© الشخصيات';
 b.style.cssText='position:fixed;z-index:99990;bottom:calc(54px + env(safe-area-inset-bottom));inset-inline-start:10px;min-height:36px;border-radius:12px;border:1px solid rgba(255,255,255,.45);background:rgba(8,24,34,.8);color:#fff;font-weight:800;font-size:12px;padding:4px 10px';
 b.addEventListener('click',function(){var d=document.getElementById('charCreditsBox');if(d){d.remove();return}
  d=document.createElement('div');d.id='charCreditsBox';
  d.style.cssText='position:fixed;z-index:99999;inset:auto 12px calc(100px + env(safe-area-inset-bottom)) 12px;max-width:520px;margin:auto;background:rgba(8,24,34,.95);color:#fff;border:1px solid rgba(255,255,255,.35);border-radius:16px;padding:14px 16px;font:14px/1.8 system-ui;direction:rtl;text-align:right';
  d.innerHTML='<b>الشخصيات ثلاثية الأبعاد</b><br>البطل والرفقاء: شخصيات استوديو الأنيميشن الموحد (تصميم مرجعي ثم تحويل Tripo AI، خطة مجانية).<br>الأعداء: KayKit Adventurers + Skeletons — Kay Lousberg CC0.<br>سكان الأمم: Quaternius (Ultimate Modular Men/Women) CC0.<br>طبيعة وأعمدة وصناديق وجرعات: Kenney (kenney.nl) CC0. عصيّ سحر ومشاعل: Quaternius CC0.<br>التفاصيل في <span dir="ltr">chars/CREDITS.txt</span>';
  document.body.appendChild(d)});
 document.body.appendChild(b);
}
function buildWorld(){
 // ground strip with depth: playable lane + foreground/background
 pbrMats();var ground=new THREE.Mesh(new THREE.BoxGeometry(280,1,26),M.grass||mat(0x3d6b35,.95,0));
 ground.position.set(126,-.5,-2);ground.receiveShadow=true;scene.add(ground);
 var lane=new THREE.Mesh(new THREE.BoxGeometry(280,.12,4.6),M.lane||mat(0xc9a86a,.95,0));
 lane.position.set(126,.06,0);lane.receiveShadow=true;scene.add(lane);
 // four nation zones tint + landmarks (air, water, earth, fire along the world)
 var zones=[{c:0xbfe8ff,g:0x7fb069},{c:0x2ea8ff,g:0x3d8b6b},{c:0x7ac74f,g:0x5d7a35},{c:0xff7a2e,g:0x6b4a35}];
 zones.forEach(function(zn,zi){
   var cx=zi*63+31;
   var tintMat=M.grass?M.grass.clone():null;if(tintMat){tintMat.color.set(zn.g).multiplyScalar(1.5);if(tintMat.emissive){tintMat.emissive.set(zn.g);tintMat.emissiveIntensity=.45}}
   var tint=new THREE.Mesh(new THREE.BoxGeometry(63,.14,25),tintMat||mat(zn.g,.95,0));
   tint.position.set(cx,.02,-2);tint.receiveShadow=true;scene.add(tint);
   // mountains backdrop
   for(var i=0;i<5;i++){var mx=cx-26+i*13+((i*7+zi*3)%5);
     var mMat=M.rock?M.rock.clone():null;if(mMat)mMat.color.set(zi===3?0xd8a888:0xc4d4e2);
     cone(7+(i%3)*2.2,11+(i%3)*3.4,mMat||(zi===3?0x5a3a30:0x4a6b7a),mx,4.6,-17-(i%2)*4,scene,7);
     cone(2.4,3.4,M.snow||0xffffff,mx,10.6+(i%3)*3.4,-17-(i%2)*4,scene,7);}
   // trees & rocks rows (depth layers)
   var treeNames=['pine','palm','tree','pine'];
   for(var j=0;j<10;j++){var tx=cx-28+j*6.1+((j*13+zi)%3)*.6;
     decor(treeNames[zi],tx,0,-6.5-((j+zi)%3)*1.6,1.9+((j*7)%5)*.35,j*1.3+zi);
     if(j%3===0)decor(treeNames[zi],tx+1.6,0,-4.4,1.5,j); /* خلف مسار اللعب دائمًا: لا شجرة تحجب شخصية */
     if(j%4===1)decor('cliff',tx+1,0,-3.8,1.1+(j%3)*.35,j*2.1);
     if(j%3===1)decor('bush',tx-1.2,0,3.6,1.1,j); /* نبات منخفض بالمقدمة فقط */
     if(zi===2&&j%3===0)decor('flower',tx+.8,0,3.0,1.2,j);
     if(zi===1&&j%4===2)decor('mushroom',tx-.8,0,-4.2,1.7,j);
     /* v34: طبيعة حقيقية إضافية بمقياس منطقي، خلف المسار أو منخفضة بالمقدمة */
     if(j%3===2)prop('rock',tx+2.2,0,-5.2,1.1+(j%3)*.35,j*1.9);
     if(j%4===3)prop('grass',tx-.6,0,3.1,.55,j);
     if(zi!==3&&j%5===4)prop('flower',tx+1.1,0,2.9,.6,j*2.2);
     if(zi===1&&j%5===1)prop('mushroom',tx+1.8,0,-4.6,.8,j);
     if(zi===2&&j%5===3)prop('bush',tx-1.9,0,-4.8,1.15,j);
     if(zi===3&&j%3===1)prop(j%2?'cactus-tall':'cactus-short',tx+1.4,0,-5.0,j%2?2.3:1.5,j*1.4);}
   // nation shrine: pillars + floating crystal
   var sx=cx;
   [-2.2,2.2].forEach(function(dx){
     prop('column',sx+dx,0,-7.5,5.4,0);
     box(1.2,.5,1.2,zn.c,sx+dx,5.65,-7.5)});
   box(6.4,.55,1.4,M.wood||0xe8dcc0,sx,6.15,-7.5);decor('fence',sx-4.4,0,-5.6,3.4,0);decor('fence',sx+4.4,0,-5.6,3.4,0);
   /* v34: عصا الأمة بلون عنصرها + صندوق وجرعة حقيقيان عند المعبد */
   prop(zi===1?'icestaff':'staff',sx+3.1,0,-6.2,2.5,.4,zn.c);
   prop('chest',sx-3.2,0,-6.0,.85,.5);
   prop('potion',sx-2.3,0,-5.7,.55,0);
   var cry=new THREE.Mesh(new THREE.OctahedronGeometry(1.05),new THREE.MeshBasicMaterial({color:zn.c}));
   cry.position.set(sx,4.1,-7.5);scene.add(cry);crystals.push(cry);
   var cl=new THREE.PointLight(zn.c,26,20);cl.position.set(sx,4.4,-6);scene.add(cl);
 });
 // waterfall (water nation)
 var wf=new THREE.Mesh(new THREE.PlaneGeometry(3.4,9),new THREE.MeshBasicMaterial({color:0x7fd4ff,transparent:true,opacity:.55,side:THREE.DoubleSide}));
 wf.position.set(94,4.5,-10);scene.add(wf);waterfalls.push(wf);
 var pool=new THREE.Mesh(new THREE.CylinderGeometry(3.6,3.6,.24,20),new THREE.MeshBasicMaterial({color:0x2ea8ff,transparent:true,opacity:.8}));
 pool.position.set(94,.14,-6.4);scene.add(pool);
 // volcano + flames (fire nation)
 var vMat=M.rock?M.rock.clone():null;if(vMat)vMat.color.set(0xb08068);cone(9,13,vMat||0x4a2e28,232,5.4,-16,scene,9);
 decor('campfire',214,0,-4.4,3.2,0);decor('campfire',226,0,-4.0,2.6,1);decor('bridge',94,.1,-4.6,3.4,Math.PI/2);
 var lava=new THREE.Mesh(new THREE.CylinderGeometry(1.7,2.4,.7,12),new THREE.MeshBasicMaterial({color:0xff5a1e}));
 lava.position.set(232,11.9,-16);scene.add(lava);flames.push(lava);
 for(var f=0;f<7;f++)prop('torch',205+f*7,0,-5.5,2.6,f*.8,0xff7a2e); /* v34: مشاعل حقيقية بدل مخاريط اللهب الإجرائية */
 // air nation floating isles
 for(var a=0;a<5;a++){var isle=cone(2.6-a*.25,2.2,M.rock||0x6b8b5a,8+a*12,8.6+(a%2)*1.6,-11,scene,7);
   isle.rotation.x=Math.PI;decor('pine',8+a*12,9.6+(a%2)*1.6,-11,1.15,a)}
 // clouds
 for(var c2=0;c2<14;c2++){var cl2=new THREE.Group();
   sph(1.5,0xffffff,0,0,0,cl2).material=mat(0xffffff,1,0);
   sph(1.05,0xffffff,1.3,-.15,.2,cl2);sph(.95,0xf2f7ff,-1.25,-.1,-.1,cl2);
   cl2.position.set(c2*18+((c2*17)%7),11.5+(c2%4)*1.5,-13-(c2%3)*3);
   cl2.traverse(function(o){o.castShadow=false});scene.add(cl2);clouds.push(cl2)}
 // sun + birds
 var sun=new THREE.Mesh(new THREE.SphereGeometry(3.2,18,14),new THREE.MeshBasicMaterial({color:0xffdf8a}));
 sun.position.set(40,17,-42);scene.add(sun);scene.userData.sun=sun;
}
function init(){
 readQuality();
 renderer=new THREE.WebGLRenderer({antialias:!qualityLite,powerPreference:qualityLite?'low-power':'high-performance'});
 renderer.setPixelRatio(qualityLite?0.75:qualityMode==='high'?1.5:1.25);
 renderer.setSize(innerWidth,innerHeight);
 renderer.shadowMap.enabled=!qualityLite;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
 renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08;
 renderer.domElement.id='gl3d';
 renderer.domElement.style.cssText='position:fixed;inset:0;z-index:0;pointer-events:none;display:block';
 document.body.insertBefore(renderer.domElement,document.body.firstChild);
 scene=new THREE.Scene();
 scene.background=new THREE.Color(0x9fd4f2);
 scene.fog=new THREE.Fog(0x9fd4f2,55,150);
 camera=new THREE.PerspectiveCamera(55,innerWidth/innerHeight,.1,320);camera.position.set(24,5.2,15.5);
 scene.add(new THREE.HemisphereLight(0xcfeaff,0x3d5a35,.8));
 if(window.Shared3D){Shared3D.env(scene,renderer,'day',.65,false);Shared3D.credits();} /* لا adaptive: الوضع اليدوي/التلقائي تحكمه applyQuality3D وحدها فلا سباق دقة بكسل */
 var sunL=new THREE.DirectionalLight(0xfff2d0,1.9);
 sunL.position.set(18,30,16);sunL.castShadow=!qualityLite;
 sunL.shadow.mapSize.set(1024,1024);
 sunL.shadow.camera.left=-30;sunL.shadow.camera.right=30;sunL.shadow.camera.top=26;sunL.shadow.camera.bottom=-14;
 scene.add(sunL);scene.userData.sunL=sunL;
 buildWorld();
 applyQuality3D();
 charCredits();
 var LK=window.__look||{skin:'#e8b07d',hair:'#292524',robe:'#0f766e'};
 var HEROES=['teacher-man','teacher-woman','student-boy','student-girl'];
 var heroChar=HEROES.includes(LK.char)?LK.char:'teacher-man';
 window.__heroChar=heroChar;
 heroActor=makeActor(heroChar,{height:1.75,
   anims:{idle:'Idle',walk:'Walk',run:'Walk',attack:'Wave',hit:'Idle',cheer:'Wave'}},
   makeFigure(0x1e6b7a,0xbfe8ff,false));
 window.__setHeroChar=function(c){if(!HEROES.includes(c)||c===window.__heroChar)return;
   window.__heroChar=c;var old=heroActor;
   heroActor=makeActor(c,{height:1.75,anims:{idle:'Idle',walk:'Walk',run:'Walk',attack:'Wave',hit:'Idle',cheer:'Wave'}},
     makeFigure(0x1e6b7a,0xbfe8ff,false));
   heroActor.g.position.copy(old.g.position);heroActor.g.rotation.copy(old.g.rotation);
   heroActor.g.visible=old.g.visible;
   if(heroOrb)heroActor.g.add(heroOrb);if(heroGlow)heroActor.g.add(heroGlow);
   scene.remove(old.g);hero=heroActor.g;scene.add(hero);};
 window.__applyLook3D=function(l){window.__look=l;
   if(heroActor&&heroActor.model)heroActor.model.traverse(function(o){
     if(o.isMesh&&o.material){var m={Skin:l.skin,Hair:l.hair,Shirt:l.robe}[o.material.name];
       if(m){if(!o.material.__cloned){o.material=o.material.clone();o.material.__cloned=1}
         o.material.color.set(m)}}});};
 hero=heroActor.g;scene.add(hero);
 heroOrb=new THREE.Mesh(new THREE.SphereGeometry(.2,14,10),new THREE.MeshBasicMaterial({color:0xbfe8ff}));
 heroOrb.position.set(.62,1.55,.25);hero.add(heroOrb);
 heroGlow=new THREE.PointLight(0xbfe8ff,7,6);heroGlow.position.copy(heroOrb.position);hero.add(heroGlow);
 /* أعداء حسب النوع: جندي/نار/أرض/ماء/نخبة هيكل/زعيم — لا شكل واحد مكرر */
 var ENEMY_DEF={soldier:['Knight',6,1.8,0xffffff],fire:['Mage',5,1.78,0xffd9c2],
   earth:['Barbarian',4,1.84,0xe8dcc8],water:['Rogue',4,1.76,0xcfe4ff],
   elite:['Skeleton_Warrior',3,1.88,0xe2d4ff],boss:['Rogue_Hooded',1,1.9,0xffc9c9]};
 Object.keys(ENEMY_DEF).forEach(function(tp){
   var d=ENEMY_DEF[tp];
   for(var k=0;k<d[1];k++){
     var ea=makeActor(d[0],{height:d[2],tint:{'*':d[3]}},makeFigure(0x5a2e3a,0xff5566,true));
     ea.type=tp;ea.g.visible=false;scene.add(ea.g);enemyPool.push(ea)}
 });
 /* سكان الأمم: ناس حقيقيون يمشون في خلفية كل أمة بمقياس منطقي */
 var CITIZENS=['citizen-farmer','citizen-casual','citizen-hoodie','citizen-worker','citizen-woman','citizen-adventurer'];
 citizenPool=[];
 CITIZENS.forEach(function(name,ci){
   for(var rep2=0;rep2<2;rep2++){
     var idx=ci*2+rep2;
     var ca2=makeActor(name,{height:1.62+(idx%5)*.04,
       anims:{idle:'CharacterArmature|Idle_Neutral',walk:'CharacterArmature|Walk',run:'CharacterArmature|Walk',attack:'CharacterArmature|Wave',hit:'CharacterArmature|Idle_Neutral',cheer:'CharacterArmature|Wave'}});
     ca2.homeX=14+idx*21+(idx%3)*4;ca2.phase=idx*1.37;ca2.range=2.6+(idx%3)*.9;
     ca2.g.position.set(ca2.homeX,0,-3.4-(idx%2)*1.1);
     scene.add(ca2.g);citizenPool.push(ca2)}
 });
 window.__citizens=citizenPool;
 var compKinds=['student-girl','student-boy'];
 var compHeights=[1.62,1.68];
 for(var ci=0;ci<2;ci++){
   var ca=makeActor(compKinds[ci],{height:compHeights[ci],
     anims:{idle:'Idle',walk:'Walk',run:'Walk',attack:'Wave',hit:'Idle',cheer:'Wave'}},
     makeFigure(ci?0x7a4a2e:0x2e6b4a,0xffd166,false));
   ca.g.visible=false;scene.add(ca.g);compPool.push(ca)}
 for(var q=0;q<24;q++){var p=new THREE.Mesh(new THREE.SphereGeometry(.3,12,10),new THREE.MeshBasicMaterial({color:0xbfe8ff}));
   p.visible=false;scene.add(p);projPool.push(p)}
 addEventListener('resize',function(){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
 requestAnimationFrame(tick);
}
function animateFigure(g,t,speed,face){
 var u=g.userData,sw=Math.sin(t*9.5)*Math.min(1,speed)*.7;
 u.legs.children[0].rotation.x=sw;u.legs.children[1].rotation.x=-sw;
 u.arms.children[0].rotation.x=-sw*.85;u.arms.children[1].rotation.x=sw*.85-.5;
 g.rotation.y=(face||1)>0?Math.PI/2:-Math.PI/2;
}
var lastX=0;
function tick(now){
 requestAnimationFrame(tick);
 if(!on)return;
 frames++;
 var t=(now-t0)/1000;var dt=Math.min(.05,lastNow?(now-lastNow)/1000:.016);lastNow=now;
 clouds.forEach(function(c,i){c.position.x+=.008+((i%3)*.003);if(c.position.x>262)c.position.x=-8});
 crystals.forEach(function(c,i){c.rotation.y=t*1.2+i;c.position.y=4.1+Math.sin(t*1.6+i)*.35});
 flames.forEach(function(f,i){var s=1+Math.sin(t*7+i*1.7)*.22;f.scale.set(s,1+Math.sin(t*9+i)*.3,s)});
 waterfalls.forEach(function(w){w.material.opacity=.42+Math.sin(t*3)*.14;w.scale.y=1+Math.sin(t*2.2)*.03});
 var Sref=(typeof S!=='undefined')?S:null;
 var startEl=document.getElementById('startScr');
 var menuOpen=startEl&&getComputedStyle(startEl).display!=='none';
 var px=Sref&&Sref.p?X(Sref.p.x):8;
 if(Sref&&Sref.p&&!menuOpen){
   var p=Sref.p,spd=Math.min(1,Math.abs(p.x-lastX)*.35);lastX=p.x;
   hero.visible=true;
   hero.position.x=px;hero.position.z=0;
   hero.position.y=Math.min(2.4,Math.max(0,-(p.y||0)*SC*.55));
   hero.rotation.y=(p.face||1)>0?Math.PI/2:-Math.PI/2;
   if(heroActor.fallback)animateFigure(heroActor.fallback,t,Math.max(spd,.18),p.face||1);
   var casting=(Sref.projs&&Sref.projs.length>0);
   heroActor.setAnim(casting&&spd<.25?'attack':(spd>.5?'run':(spd>.08?'walk':'idle')));
   heroActor.update(dt);
   var ec=ELEM[Sref.elem]||0xbfe8ff;
   heroOrb.material.color.setHex(ec);heroGlow.color.setHex(ec);
   heroOrb.scale.setScalar(Sref.avatarT>0?2.1:1+Math.sin(t*4)*.2);
   heroOrb.position.y=1.55+Math.sin(t*2.6)*.12;
   citizenPool.forEach(function(cz){
     var off=Math.sin(t*.22+cz.phase)*cz.range;
     cz.g.position.x=cz.homeX+off;
     cz.g.rotation.y=Math.cos(t*.22+cz.phase)>0?Math.PI/2:-Math.PI/2;
     var nearHero=Math.abs(cz.g.position.x-px)<4.5;
     cz.setAnim(nearHero?'cheer':'walk');cz.update(dt);
   });
   compPool.forEach(function(ca,i){
     ca.g.visible=true;
     ca.g.position.set(px-(p.face||1)*(1.7+i*1.5),0,-1.1-i*.7);
     ca.g.rotation.y=hero.rotation.y;
     if(ca.fallback)animateFigure(ca.fallback,t+i,.7,p.face||1);
     ca.setAnim(spd>.08?'run':'idle');ca.update(dt);
   });
   var camTx=px+2.6;
   camera.position.lerp(new THREE.Vector3(camTx,4.1,11.6),.07);
   camera.lookAt(px+0.3,1.6,0);
   if(scene.userData.sunL){scene.userData.sunL.position.set(px+18,30,16);scene.userData.sunL.target.position.set(px,0,0);scene.userData.sunL.target.updateMatrixWorld()}
   if(scene.userData.sun)scene.userData.sun.position.x=px+26;
   enemyPool.forEach(function(ea){ea.used=false;ea.g.visible=false});
   (Sref.enemies||[]).forEach(function(e,i){
     var ea=null;
     for(var j=0;j<enemyPool.length;j++){if(!enemyPool[j].used&&enemyPool[j].type===e.type){ea=enemyPool[j];break}}
     if(!ea)for(var j2=0;j2<enemyPool.length;j2++){if(!enemyPool[j2].used){ea=enemyPool[j2];break}}
     if(!ea)return;ea.used=true;
     var g=ea.g;g.visible=true;g.position.x=X(e.x);g.position.z=0;
     g.position.y=Math.min(2.4,Math.max(0,-(e.y||0)*SC*.55));
     g.scale.set(1,1,1);
     g.rotation.y=(e.face||-1)>0?Math.PI/2:-Math.PI/2;
     if(ea.fallback)animateFigure(ea.fallback,t+i*.8,.85,e.face||-1);
     ea.setAnim(e.hurtT>0?'hit':(e.castT>0?'attack':'run'));ea.update(dt);
     if(e.hurtT>0)g.rotation.z=Math.sin(t*26)*.05;else g.rotation.z=0;
   });
   projPool.forEach(function(m,i){
     var pr=Sref.projs&&Sref.projs[i];
     if(!pr){m.visible=false;return}
     m.visible=true;m.position.set(X(pr.x),1.25-Math.max(0,-(pr.y||0))*SC,0);
     if(pr.elem&&ELEM[pr.elem])m.material.color.setHex(ELEM[pr.elem]);
   });
 }else{
   // menu attract: slow dolly across nations, hero + foes sparring from first second
   var cx=26+Math.sin(t*.11)*22;
   camera.position.lerp(new THREE.Vector3(cx,4.2,11.8),.04);
   camera.lookAt(cx-2,2.2,-3);
   hero.visible=true;
   var hx=cx-3+Math.sin(t*.7)*2.2;
   hero.position.set(hx,0,0);
   hero.rotation.y=Math.cos(t*.7)>0?Math.PI/2:-Math.PI/2;
   if(heroActor.fallback)animateFigure(heroActor.fallback,t,.9,Math.cos(t*.7)>0?1:-1);
   heroActor.setAnim(Math.floor(t/2.4)%2?'attack':'run');heroActor.update(dt);
   var mec=[0xbfe8ff,0x2ea8ff,0x7ac74f,0xff7a2e][Math.floor(t/2.4)%4];
   heroOrb.material.color.setHex(mec);heroGlow.color.setHex(mec);
   compPool.forEach(function(ca,i){
     ca.g.visible=true;ca.g.position.set(hx-1.8-i*1.6,0,-1.2-i*.6);
     ca.g.rotation.y=hero.rotation.y;
     if(ca.fallback)animateFigure(ca.fallback,t+i,.7,1);
     ca.setAnim('run');ca.update(dt);
   });
   citizenPool.forEach(function(cz){
     var off=Math.sin(t*.22+cz.phase)*cz.range;
     cz.g.position.x=cz.homeX+off;
     cz.g.rotation.y=Math.cos(t*.22+cz.phase)>0?Math.PI/2:-Math.PI/2;
     cz.setAnim('walk');cz.update(dt);
   });
   var menuFoes=enemyPool.filter(function(ea){return ['soldier','fire','elite'].indexOf(ea.type)>=0});
   var menuPick=[menuFoes.find(function(ea){return ea.type==='soldier'}),
                 menuFoes.find(function(ea){return ea.type==='fire'}),
                 menuFoes.find(function(ea){return ea.type==='elite'})];
   enemyPool.forEach(function(ea){ea.g.visible=false});
   menuPick.forEach(function(ea,i){
     if(!ea)return;var g=ea.g;
     g.visible=true;g.scale.set(1,1,1);
     g.position.set(cx+2.6+i*2.4+Math.sin(t*.9+i*2)*.8,0,-.6-i*.5);
     g.rotation.y=-Math.PI/2;
     if(ea.fallback)animateFigure(ea.fallback,t+i,.8,-1);
     ea.setAnim(i===0?'attack':'run');ea.update(dt);
   });
   projPool.forEach(function(m,i){
     if(i>3){m.visible=false;return}
     var ph=(t*.55+i*.25)%1;
     m.visible=true;m.position.set(hx+ph*6,1.4+Math.sin(ph*3.14)*.8,0);
     m.material.color.setHex([0xbfe8ff,0x2ea8ff,0x7ac74f,0xff7a2e][i%4]);
   });
 }
 renderer.render(scene,camera);
}
function apply(){
 btn.textContent=on?'🧊 3D':'🖼 2D';
 btn.setAttribute('aria-pressed',on?'true':'false');
 if(cv2)cv2.style.opacity=on?'0':'1';
 var mn=document.getElementById('startScr');var cd=mn?mn.querySelector('.card'):null;if(cd){cd.style.background=on?'rgba(8,24,38,.48)':'';cd.style.backdropFilter=on?'blur(3px)':''}if(mn)mn.style.background=on?'linear-gradient(180deg,rgba(6,26,34,.16),rgba(6,26,34,.04) 45%,rgba(6,26,34,.30))':'';
 if(renderer)renderer.domElement.style.display=on?'block':'none';
 localStorage.setItem(KEY,on?'1':'0');
}
btn.addEventListener('click',function(){on=!on;if(on&&!renderer){try{init()}catch(e){on=false}}apply()});
try{if(on)init()}catch(e){on=false;if(cv2)cv2.style.opacity='1'}
apply();
window.__scene3d={get frames(){return frames},get on(){return on},toggle:function(){btn.click()},debug:function(){return{quality:qualityMode,qualityLite:qualityLite,pixelRatio:renderer?renderer.getPixelRatio():null,shadows:renderer?renderer.shadowMap.enabled:null,crystalsVisible:crystals.length?crystals[0].visible:null,hero:hero?hero.position.toArray():null,cam:camera?camera.position.toArray():null,heroReady:!!(heroActor&&heroActor.ready),enemiesReady:enemyPool.filter(function(r){return r.ready}).length,enemyTypes:enemyPool.map(function(r){return r.type+':'+(r.ready?1:0)}),citizensReady:(window.__citizens||[]).filter(function(r){return r.ready}).length,compReady:compPool.filter(function(r){return r.ready}).length,heroChar:window.__heroChar,propsReady:propsReady,propsPlaced:propsPlaced,propModels:Object.keys(__propCache),heights:(function(){function hh(a){if(!a||!a.model)return null;var b=new THREE.Box3().setFromObject(a.model);return Math.round((b.max.y-b.min.y)*100)/100}return{hero:hh(heroActor),comp:compPool.map(hh),enemy:enemyPool.slice(0,3).map(hh)}})()}}};
})();
