/* حاكم نيراليا — دولة 3D حقيقية v2 (Three.js r160, MIT — threejs.org).
   محافظات مجسّمة بخامات PBR مرخصة CC0 (Poly Haven عبر ../shared3d) وانعكاس HDRI ومجسمات Kenney، بحر،
   أشجار/جبال، والوزراء الستة مجسّمون بحلقة ولاء حية. طبقة إضافية فقط:
   لا تغيّر منطق اللعب ولا الحفظ ولا زر APK. */
(function(){
"use strict";
var api={ready:false,frames:0,error:"",provinces:0,ministers:0,version:4,assets:false,quality:'auto',pixelRatio:1.2,shadows:true};
function qualityMode(){try{var q=window.__srQuality||localStorage.getItem('srQuality');return ['auto','high','light'].indexOf(q)>=0?q:'auto';}catch(e){return 'auto';}}
function qualityPR(q){return q==='light'?.75:q==='high'?1.25:1.1;}
function tintOf(h,amt){return new THREE.Color(happyColor(h)).lerp(new THREE.Color(0xffffff),amt==null?.42:amt).getHex();}
var BIOME={capital:'pavement',port:'sand',north:'grass',east:'cobble',desert:'sand',south:'grass',west:'pavement',island:'sand'};
window.__sr3d=api;
function fail(m){api.error=String(m||"webgl");var w=document.getElementById("sr3dWrap");if(w)w.style.display="none";}
if(!window.THREE){fail("no-three");return;}
var reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
function labelSprite(text,color){
  var c=document.createElement("canvas");c.width=320;c.height=80;
  var x=c.getContext("2d");x.font="bold 34px system-ui,sans-serif";x.textAlign="center";x.textBaseline="middle";
  x.shadowColor="rgba(0,0,0,.85)";x.shadowBlur=8;x.fillStyle=color||"#fff";x.fillText(text,160,40);
  var t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;
  var s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthTest:false}));
  s.scale.set(3.6,.9,1);return s;
}
function happyColor(h){return h<42?0xc94f4c:h<55?0xd99a2b:h<68?0x3fae8a:0x2ec4a6;}
function provs(){
  try{var s=window.__SR&&window.__SR.state;if(s&&s.provinces&&s.provinces.length)return s.provinces;}catch(e){}
  try{var s2=JSON.parse(localStorage.getItem("stateRulerArV1")||"null");if(s2&&s2.provinces)return s2.provinces;}catch(e){}
  return [
   {id:"capital",name:"العاصمة نيرا",happy:55,dev:68,x:255,y:150,pts:"215,95 300,85 325,140 300,205 225,210 200,150"},
   {id:"port",name:"ميناء اللؤلؤ",happy:57,dev:61,x:120,y:120,pts:"40,60 150,45 200,95 200,150 150,185 55,175 30,115"},
   {id:"north",name:"الشمال الأخضر",happy:58,dev:44,x:180,y:55,pts:"150,10 300,8 300,85 215,95 200,95 150,45"},
   {id:"east",name:"شرق الجبال",happy:50,dev:38,x:390,y:120,pts:"300,8 460,25 475,120 420,190 325,140 300,85"},
   {id:"desert",name:"واحة الرمال",happy:52,dev:40,x:390,y:255,pts:"325,140 420,190 475,120 470,300 380,330 310,275 300,205"},
   {id:"south",name:"الجنوب الزراعي",happy:56,dev:42,x:215,y:280,pts:"225,210 300,205 310,275 380,330 300,360 190,345 165,265"},
   {id:"west",name:"الغرب الصناعي",happy:51,dev:57,x:105,y:255,pts:"55,175 150,185 200,150 225,210 165,265 190,345 70,330 35,250"},
   {id:"island",name:"جزيرة المرجان",happy:63,dev:52,x:445,y:360,pts:"405,330 475,325 485,385 430,405 400,375"}];
}
function init(){
  var view=document.getElementById("view-map");if(!view||document.getElementById("sr3dWrap"))return;
  var wrap=document.createElement("div");wrap.id="sr3dWrap";
  wrap.style.cssText="margin:0 0 12px;border-radius:16px;overflow:hidden;background:linear-gradient(180deg,#0a4a52,#062f36);border:1px solid rgba(246,212,136,.35);box-shadow:0 14px 34px rgba(0,0,0,.35)";
  wrap.innerHTML='<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;padding:10px 12px;color:#eaf6ef">'+
    '<b style="font-size:15px">🏛️ نيراليا 3D — دولة ووزراء مجسّمون</b>'+
    '<span style="display:flex;gap:6px;flex:none">'+
    '<button type="button" id="sr3dZoomOut" aria-label="تصغير المشهد" style="border:1px solid rgba(255,255,255,.4);background:rgba(255,255,255,.12);color:#fff;border-radius:999px;min-width:44px;min-height:44px;font:inherit;cursor:pointer">−</button>'+
    '<button type="button" id="sr3dZoomIn" aria-label="تكبير المشهد" style="border:1px solid rgba(255,255,255,.4);background:rgba(255,255,255,.12);color:#fff;border-radius:999px;min-width:44px;min-height:44px;font:inherit;cursor:pointer">+</button>'+
    '<button type="button" id="sr3dFull" aria-label="ملء الشاشة" style="border:1px solid rgba(255,255,255,.4);background:rgba(255,255,255,.12);color:#fff;border-radius:999px;min-width:44px;min-height:44px;font:inherit;cursor:pointer">⛶</button>'+
    '<button type="button" id="sr3dToggle" aria-pressed="true" style="border:1px solid rgba(255,255,255,.4);background:rgba(255,255,255,.12);color:#fff;border-radius:999px;padding:6px 12px;min-height:44px;font:inherit;cursor:pointer">إخفاء 3D</button></span></div>'+
    '<div id="sr3dHost" style="position:relative;height:min(54dvh,500px);min-height:400px;touch-action:pan-y"></div>'+
    '<div id="sr3dInfo" style="padding:8px 12px;color:#cfe8dc;font-size:13px">اسحب للتدوير · المس محافظة أو وزيرًا · ارتفاع المحافظة = التنمية ولونها = رضا السكان · حلقة الوزير = ولاؤه · خامات Poly Haven CC0 وانعكاس HDRI</div>';
  view.parentNode.insertBefore(wrap,view);
  var host=document.getElementById("sr3dHost"),info=document.getElementById("sr3dInfo");
  var renderer;
  try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});}catch(e){fail(e);return;}
  var q0=qualityMode();api.quality=q0;api.pixelRatio=Math.min(devicePixelRatio||1,qualityPR(q0));
  renderer.setPixelRatio(api.pixelRatio);
  renderer.shadowMap.enabled=q0!=='light';api.shadows=renderer.shadowMap.enabled;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  renderer.domElement.style.cssText="display:block;width:100%;height:100%";
  renderer.domElement.setAttribute("role","img");
  renderer.domElement.setAttribute("aria-label","خريطة ثلاثية الأبعاد مجسمة لمحافظات نيراليا");
  host.appendChild(renderer.domElement);
  var scene=new THREE.Scene();scene.fog=new THREE.Fog(0x07333b,18,34);
  var camera=new THREE.PerspectiveCamera(46,1,.1,120);var CAMY=10.2,CAMZ=13.4;camera.position.set(0,CAMY,CAMZ);camera.lookAt(0,0,.9);
  scene.add(new THREE.HemisphereLight(0xd8fff2,0x1a4a40,1.4));
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.06;
  if(window.Shared3D){api.assets=true;Shared3D.env(scene,renderer,'day',.55,false);if(q0==='auto')Shared3D.adaptive(renderer);}
  api.setQuality=function(q){if(['auto','high','light'].indexOf(q)<0)q='auto';api.quality=q;
    api.pixelRatio=Math.min(devicePixelRatio||1,qualityPR(q));renderer.setPixelRatio(api.pixelRatio);
    var sh=q!=='light';if(renderer.shadowMap.enabled!==sh){renderer.shadowMap.enabled=sh;api.shadows=sh;
      scene.traverse(function(o){if(o.material)o.material.needsUpdate=true;});}
    if(renderer.domElement&&renderer.domElement.parentNode)renderer.setSize(renderer.domElement.parentNode.clientWidth,renderer.domElement.parentNode.clientHeight);};
  var sun=new THREE.DirectionalLight(0xffe3a3,3.0);sun.position.set(6,10,4);sun.castShadow=true;
  sun.shadow.mapSize.set(512,512);sun.shadow.camera.left=-9;sun.shadow.camera.right=9;
  sun.shadow.camera.top=9;sun.shadow.camera.bottom=-9;sun.shadow.bias=-0.0004;scene.add(sun);
  var fill=new THREE.PointLight(0x2ec4a6,18,30);fill.position.set(-7,5,6);scene.add(fill);
  var world=new THREE.Group();scene.add(world);
  /* بحر متحرك */
  var seaGeo=new THREE.PlaneGeometry(16,13,26,20);
  var sea=new THREE.Mesh(seaGeo,new THREE.MeshStandardMaterial({color:0x0a4a56,roughness:.18,metalness:.05,envMapIntensity:.95,transparent:true,opacity:.96}));
  sea.rotation.x=-Math.PI/2;sea.position.y=-.18;sea.receiveShadow=true;world.add(sea);
  var seaBase=seaGeo.attributes.position.array.slice();
  var meshes={},labels={},pulses=[],routes=[];
  var P=provs();api.provinces=P.length;
  P.forEach(function(p){
    var pts=p.pts.trim().split(/\s+/).map(function(q){var a=q.split(",");return [ (+a[0]-250)/48, -(+a[1]-210)/48 ];});
    var shape=new THREE.Shape();pts.forEach(function(q,i){i?shape.lineTo(q[0],q[1]):shape.moveTo(q[0],q[1]);});shape.closePath();
    var geo=new THREE.ExtrudeGeometry(shape,{depth:.34,bevelEnabled:true,bevelThickness:.07,bevelSize:.06,bevelSegments:2});
    var mat=window.Shared3D?Shared3D.mat(BIOME[p.id]||'grass',tintOf(p.happy,BIOME[p.id]==='cobble'?.6:.42),.32,.32,{env:.5,normalScale:.7}):new THREE.MeshStandardMaterial({color:happyColor(p.happy),roughness:.55,metalness:.08});
    var m=new THREE.Mesh(geo,mat);m.rotation.x=-Math.PI/2;m.castShadow=true;m.receiveShadow=true;m.userData.id=p.id;m.userData.name=p.name;
    world.add(m);meshes[p.id]=m;
    var cx=(p.x-250)/48,cz=(p.y-210)/48;
    /* مبانٍ/أشجار حسب التنمية */
    var n=3+Math.round((p.dev||40)/14);
    for(var i=0;i<n;i++){
      var h=.25+((i*37+p.name.length*11)%40)/55;
      var b=new THREE.Mesh(new THREE.BoxGeometry(.16,h,.16),
        (window.Shared3D?Shared3D.mat(['plaster','brick','roof'][i%3],i%3?0xfff0d0:0xd8f2e4,1,1,{env:.45}):new THREE.MeshStandardMaterial({color:i%3?0xf2e3bb:0x9fd8c9,roughness:.6})));
      b.position.set(cx+Math.sin(i*2.4)*.55,.35+h/2,cz+Math.cos(i*1.9)*.45);b.castShadow=true;world.add(b);
    }
    if(p.id==="capital"){
      var tower=new THREE.Mesh(new THREE.CylinderGeometry(.16,.24,1.7,10),
        (window.Shared3D?Shared3D.mat('metal',0xf6d488,1,2,{metalness:.85,roughness:.38,env:1.5}):new THREE.MeshStandardMaterial({color:0xf6d488,roughness:.3,metalness:.45})));
      tower.position.set(cx,1.25,cz);world.add(tower);
      var orb=new THREE.Mesh(new THREE.SphereGeometry(.24,20,16),
        new THREE.MeshStandardMaterial({color:0xffe9a8,emissive:0xcc8a1e,emissiveIntensity:.9}));
      orb.position.set(cx,2.3,cz);orb.name="capitalOrb";world.add(orb);
    }
    for(var ti=0;ti<4;ti++){ /* أشجار إجرائية */
      var tx=cx+Math.sin(ti*2.9+p.name.length)*.85,tz=cz+Math.cos(ti*2.3+1)*.7;
      var trunk=new THREE.Mesh(new THREE.CylinderGeometry(.035,.05,.22,6),
        new THREE.MeshStandardMaterial({color:0x7a4a26,roughness:.9}));
      trunk.position.set(tx,.45,tz);world.add(trunk);
      var crown=new THREE.Mesh(new THREE.ConeGeometry(.17,.48,8),
        new THREE.MeshStandardMaterial({color:p.id==="desert"?0x9aa04e:0x1e7d4f,roughness:.8,flatShading:true}));
      crown.position.set(tx,.78,tz);crown.castShadow=true;world.add(crown);
    }
    if(p.id==="east"||p.id==="north"){for(var mi2=0;mi2<3;mi2++){ /* قمم جبلية */
      var peak=new THREE.Mesh(new THREE.ConeGeometry(.42,.95+mi2*.22,6),
        new THREE.MeshStandardMaterial({color:0x8d99a6,roughness:.95,flatShading:true}));
      peak.position.set(cx-.7+mi2*.65,.8,cz-.55+(mi2%2)*.4);peak.castShadow=true;world.add(peak);
      var snow=new THREE.Mesh(new THREE.ConeGeometry(.16,.34,6),
        new THREE.MeshStandardMaterial({color:0xffffff,roughness:.6,flatShading:true}));
      snow.position.set(peak.position.x,peak.position.y+.42+mi2*.11,peak.position.z);world.add(snow);
    }}
    var lb=labelSprite((p.id==="capital"?"⭐ ":"")+p.name.replace("العاصمة ",""),"#ffffff");
    lb.position.set(cx,1.55,cz);world.add(lb);labels[p.id]=lb;
    if(p.id!=="capital"){
      var cap=P[0],a=new THREE.Vector3((cap.x-250)/48,.75,(cap.y-210)/48),b2=new THREE.Vector3(cx,.75,cz);
      var mid=a.clone().add(b2).multiplyScalar(.5);mid.y=1.7;
      var curve=new THREE.QuadraticBezierCurve3(a,mid,b2);routes.push(curve);
      var line=new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(28)),
        new THREE.LineBasicMaterial({color:0xf6d488,transparent:true,opacity:.55}));
      world.add(line);
      var pulse=new THREE.Mesh(new THREE.SphereGeometry(.09,12,10),
        new THREE.MeshBasicMaterial({color:0xffe9a8}));
      world.add(pulse);pulses.push({mesh:pulse,curve:curve,off:Math.random()});
    }
  });
  /* ===== الوزراء الستة مجسّمين على منصة المجلس ===== */
  var MIN_DEF=[["وزير المالية","سامر الحكيم",72,0x2f6fb2],["وزيرة الصحة","د. ليلى نور",66,0xc94f7c],
   ["وزير التعليم","أ. كريم فؤاد",60,0x3fae8a],["وزير الداخلية","اللواء رامي صقر",78,0x44546e],
   ["وزيرة البيئة","د. سارة خضر",58,0x4d9e4d],["وزير الصناعة","م. عمر الحديدي",64,0xd9822b]];
  var SKIN=[0xe8b48c,0xf0c8a0,0xc98a5e,0xa66a42,0xf2cfae,0xd9a066];
  function ministersData(){
    try{var st=window.__SR&&window.__SR.state;
      if(st&&st.ministers&&st.ministers.length>=6)
        return st.ministers.slice(0,6).map(function(m,i){
          return [m.role||MIN_DEF[i][0],m.name||MIN_DEF[i][1],
                  (typeof m.loyal==="number"?m.loyal:MIN_DEF[i][2]),MIN_DEF[i][3]];});
    }catch(e){}
    return MIN_DEF;
  }
  var dais=new THREE.Mesh(new THREE.BoxGeometry(8.6,.34,1.6),
    new THREE.MeshStandardMaterial({color:0x8a6a3b,roughness:.55,metalness:.25}));
  dais.position.set(0,.02,4.62);dais.castShadow=true;dais.receiveShadow=true;world.add(dais);
  var daisTop=new THREE.Mesh(new THREE.BoxGeometry(8.6,.08,1.6),
    new THREE.MeshStandardMaterial({color:0xf6d488,roughness:.35,metalness:.5}));
  daisTop.position.set(0,.23,4.62);world.add(daisTop);
  var ministers3d=[],ministerHits=[];
  ministersData().forEach(function(md,i){
    var g=new THREE.Group();g.position.set(-3.38+i*1.35,.27,4.62);g.scale.setScalar(.94);
    var suit=new THREE.MeshStandardMaterial({color:md[3],roughness:.6});
    [-.11,.11].forEach(function(lx){
      var leg=new THREE.Mesh(new THREE.CylinderGeometry(.075,.09,.52,8),
        new THREE.MeshStandardMaterial({color:0x2b2f3a,roughness:.8}));
      leg.position.set(lx,.26,0);leg.castShadow=true;g.add(leg);
      var shoe=new THREE.Mesh(new THREE.BoxGeometry(.15,.07,.26),
        new THREE.MeshStandardMaterial({color:0x1c1c22,roughness:.5}));
      shoe.position.set(lx,.035,.05);g.add(shoe);
    });
    var body=new THREE.Mesh(new THREE.CapsuleGeometry(.24,.42,6,14),suit);
    body.position.y=.86;body.castShadow=true;g.add(body);
    var tie=new THREE.Mesh(new THREE.BoxGeometry(.09,.34,.03),
      new THREE.MeshStandardMaterial({color:0xf6d488,roughness:.4,metalness:.4}));
    tie.position.set(0,.92,.235);g.add(tie);
    var head=new THREE.Mesh(new THREE.SphereGeometry(.21,20,16),
      new THREE.MeshStandardMaterial({color:SKIN[i],roughness:.65}));
    head.position.y=1.42;head.castShadow=true;g.add(head);
    var hair=new THREE.Mesh(new THREE.SphereGeometry(.215,20,12,0,Math.PI*2,0,Math.PI*.52),
      new THREE.MeshStandardMaterial({color:i%2?0x3a2417:0x17130f,roughness:.9}));
    hair.position.y=1.455;g.add(hair);
    [-.075,.075].forEach(function(ex){
      var eye=new THREE.Mesh(new THREE.SphereGeometry(.022,8,8),
        new THREE.MeshBasicMaterial({color:0x14100c}));
      eye.position.set(ex,1.45,.195);g.add(eye);
    });
    function arm(side){
      var pivot=new THREE.Group();pivot.position.set(side*.27,1.12,0);
      var a=new THREE.Mesh(new THREE.CapsuleGeometry(.065,.34,4,10),suit);
      a.position.y=-.24;a.castShadow=true;pivot.add(a);
      var hand=new THREE.Mesh(new THREE.SphereGeometry(.07,10,8),
        new THREE.MeshStandardMaterial({color:SKIN[i],roughness:.65}));
      hand.position.y=-.5;pivot.add(hand);
      pivot.rotation.z=side*.28;g.add(pivot);return pivot;
    }
    var armL=arm(-1),armR=arm(1);
    var ring=new THREE.Mesh(new THREE.TorusGeometry(.4,.035,10,36),
      new THREE.MeshStandardMaterial({color:0x2ec4a6,emissive:0x116655,emissiveIntensity:.8,roughness:.4}));
    ring.rotation.x=Math.PI/2;ring.position.y=.05;g.add(ring);
    var lb2=labelSprite(md[1],"#ffe9a8");lb2.scale.set(1.9,.48,1);lb2.position.y=1.95;g.add(lb2);
    var hit=new THREE.Mesh(new THREE.CylinderGeometry(.42,.42,1.9,8),
      new THREE.MeshBasicMaterial({visible:false}));
    hit.position.y=.95;hit.userData={minister:i};g.add(hit);ministerHits.push(hit);
    world.add(g);
    ministers3d.push({group:g,armL:armL,armR:armR,ring:ring,baseY:.27});
  });
  api.ministers=ministers3d.length;
  if(window.Shared3D){[['pine',-1.5,-3.1],['pine',-.6,-3.3],['palm',4.1,3.1],['palm',-2.7,-1.9],['house-a',.35,-1.15],['bush',-3.6,1.6]].forEach(function(d,i){
    Shared3D.model(d[0],function(g){g.position.set(d[1],.42,d[2]);var sc=d[0]==='house-a'?.85:.8;g.scale.set(sc,sc,sc);g.rotation.y=i*1.3;world.add(g);});});}
  function refresh(){
    ministersData().forEach(function(md,i){var m3=ministers3d[i];if(!m3)return;
      var c=md[2]<50?0xc94f4c:md[2]<65?0xd99a2b:0x2ec4a6;
      m3.ring.material.color.setHex(c);m3.ring.material.emissive.setHex(c);});
    provs().forEach(function(p){var m=meshes[p.id];if(!m)return;
      m.material.color.setHex(window.Shared3D?tintOf(p.happy,BIOME[p.id]==='cobble'?.6:.42):happyColor(p.happy));
      m.scale.z=.7+(p.dev||40)/85;});
  }
  refresh();setInterval(refresh,1200);
  var camScale=1,aspectF=1;
  function applyCam(){camera.position.set(0,CAMY*camScale*aspectF,CAMZ*camScale*aspectF);camera.lookAt(0,0,.9);}
  function resize(){var w=host.clientWidth||360,h=host.clientHeight||340;
    renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
    aspectF=camera.aspect<1?Math.pow(.9/camera.aspect,.5):1;applyCam();}
  resize();addEventListener("resize",resize);
  /* تدوير بالسحب + لمس محافظة */
  var drag=null,moved=0;
  renderer.domElement.addEventListener("pointerdown",function(e){drag={x:e.clientX,y:e.clientY,ry:world.rotation.y,rx:world.rotation.x};moved=0;});
  renderer.domElement.addEventListener("pointermove",function(e){if(!drag)return;
    var dx=e.clientX-drag.x,dy=e.clientY-drag.y;moved=Math.max(moved,Math.abs(dx)+Math.abs(dy));
    world.rotation.y=drag.ry+dx*.008;world.rotation.x=Math.max(-.28,Math.min(.28,drag.rx+dy*.004));});
  renderer.domElement.addEventListener("pointerup",function(e){
    var wasDrag=moved>10;drag=null;if(wasDrag)return;
    var r=renderer.domElement.getBoundingClientRect();
    var nd=new THREE.Vector2(((e.clientX-r.left)/r.width)*2-1,-((e.clientY-r.top)/r.height)*2+1);
    var ray=new THREE.Raycaster();ray.setFromCamera(nd,camera);
    var mh=ray.intersectObjects(ministerHits)[0];
    if(mh){var md2=ministersData()[mh.object.userData.minister];
      info.textContent="🧑‍💼 "+md2[0]+" "+md2[1]+" — الولاء "+Math.round(md2[2])+"٪ · إدارته في تبويبات الحكم";
      return;}
    var hit=ray.intersectObjects(Object.values(meshes))[0];
    if(hit){info.textContent="📍 "+hit.object.userData.name+" — التفاصيل والاستثمار تحت الخريطة";
      if(window.SR&&SR.selectProv)SR.selectProv(hit.object.userData.id);}
  });
  var on=true,visible=true;
  document.getElementById("sr3dToggle").addEventListener("click",function(){
    on=!on;this.textContent=on?"إخفاء 3D":"إظهار 3D";this.setAttribute("aria-pressed",String(on));
    host.style.display=on?"block":"none";info.style.display=on?"block":"none";if(on)resize();});
  function setZoom(f){camScale=Math.max(.55,Math.min(1.7,camScale*f));applyCam();}
  document.getElementById("sr3dZoomIn").addEventListener("click",function(){setZoom(.82);});
  document.getElementById("sr3dZoomOut").addEventListener("click",function(){setZoom(1.22);});
  document.getElementById("sr3dFull").addEventListener("click",function(){
    if(document.fullscreenElement)document.exitFullscreen();
    else if(wrap.requestFullscreen)wrap.requestFullscreen().catch(function(){});
    setTimeout(resize,350);});
  document.addEventListener("fullscreenchange",function(){setTimeout(resize,120);});
  new IntersectionObserver(function(en){visible=en[0].isIntersecting;}).observe(wrap);
  function syncVis(){wrap.style.display=view.classList.contains("on")?"block":"none";if(view.classList.contains("on"))resize();}
  new MutationObserver(syncVis).observe(view,{attributes:true,attributeFilter:["class"]});syncVis();
  var t0=performance.now();
  (function loop(now){
    requestAnimationFrame(loop);
    if(!on||!visible||document.hidden||wrap.style.display==="none")return;
    var t=(now-t0)/1000;api.frames++;
    if(!reduced&&!drag)world.rotation.y=Math.sin(t*.22)*.16;
    var pos=seaGeo.attributes.position;
    for(var i=0;i<pos.count;i++){var x=seaBase[i*3],y=seaBase[i*3+1];
      pos.setZ(i,reduced?0:Math.sin(x*1.4+t*1.6)*.045+Math.cos(y*1.8+t*1.2)*.04);}
    pos.needsUpdate=true;
    pulses.forEach(function(p,i){var u=reduced?.5:((t*.14+p.off)%1);p.mesh.position.copy(p.curve.getPoint(u));});
    ministers3d.forEach(function(m3,i){
      if(reduced)return;
      m3.group.position.y=m3.baseY+Math.sin(t*2.1+i*1.05)*.035;
      m3.armR.rotation.z=.28+Math.sin(t*3.2+i)*.55;
      m3.armR.rotation.x=-2.45+Math.sin(t*3.2+i)*.18;
      m3.armL.rotation.x=Math.sin(t*1.7+i*2)*.22;
      m3.ring.rotation.z=t*.8+i;
    });
    var orb=world.getObjectByName("capitalOrb");if(orb&&!reduced)orb.position.y=2.3+Math.sin(t*2)*.09;
    renderer.render(scene,camera);api.ready=true;
  })(t0);
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
})();
