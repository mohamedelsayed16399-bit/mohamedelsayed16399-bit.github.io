/* موجة الفيروس — كرة عالم 3D حقيقية v2 (Three.js r160, MIT — threejs.org).
   قارات ومبانٍ بخامات PBR مرخصة CC0 (Poly Haven عبر ../shared3d) ومحيط يعكس HDRI. خيالي تعليمي فقط:
   مدن وهمية على كوكب وهمي، لا بيانات حقيقية. طبقة إضافية لا تغيّر
   منطق اللعب ولا الحفظ ولا زر APK؛ لمس مدينة يمرّر للخريطة الأصلية. */
(function(){
"use strict";
var api={ready:false,frames:0,error:"",cities:0,infected:0,version:2,globe:true,assets:false};
window.__virus3d=api;
function fail(m){api.error=String(m||"webgl");var w=document.getElementById("virus3dWrap");if(w)w.style.display="none";}
if(!window.THREE){fail("no-three");return;}
var reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
var DEFS=[['ميناء النور',16,28,9],['واحة الرمال',29,37,6],['عاصمة الزجاج',44,19,22],['مدينة المطر',36,11,12],
['هضبة الرياح',56,23,8],['ساحل المرجان',65,40,11],['مدينة الضباب',29,7,14],['وادي الأنهار',49,42,16],
['جزيرة النخيل',76,50,5],['ميناء الجليد',15,8,7],['مدينة الأسواق',38,34,18],['قمة السحاب',60,14,6],
['دلتا الخضرة',71,30,15],['مدينة الفجر',81,26,13],['خليج اللؤلؤ',88,42,9],['سهول القمح',26,52,10],
['مدينة الحديد',37,58,12],['غابة الأمطار',50,64,8],['مدينة النجوم',63,64,14],['ساحل العواصف',79,66,7],
['واحة الثلج',91,15,5],['مدينة العبور',58,52,17],['ميناء الشمس',12,66,8],['جزيرة الغروب',92,72,4]];
var LINKS=[[0,1],[0,9],[1,10],[10,2],[2,6],[6,9],[2,4],[4,11],[11,20],[2,7],[7,12],[12,13],[13,20],[13,14],
[5,8],[8,14],[5,12],[7,21],[21,18],[18,19],[19,23],[3,6],[3,2],[15,16],[16,17],[17,18],[15,22],[22,16],
[0,15],[1,15],[10,7],[21,5],[18,5],[12,21],[4,7],[9,3],[22,19],[8,23],[14,20],[6,10]];
var R=5;
function latLon(d){ /* x:0..100 -> lon -105..105, y:0..100 -> lat 62..-58 */
  var lon=(d[1]-50)*2.1*Math.PI/180, lat=(42-d[2])*1.45*Math.PI/180;
  return new THREE.Vector3(
    R*Math.cos(lat)*Math.sin(lon), R*Math.sin(lat), R*Math.cos(lat)*Math.cos(lon));
}
function gameCities(){
  try{var g=window.__game&&window.__game.G;if(g&&g.cities&&g.cities.length===24)return g.cities;}catch(e){}
  return DEFS.map(function(d,i){return {id:i,name:d[0],x:d[1],y:d[2],pop:d[3]*1e6,inf:0,closed:0};});
}
function labelSprite(text){
  var c=document.createElement("canvas");c.width=320;c.height=72;
  var x=c.getContext("2d");x.font="bold 32px system-ui,sans-serif";x.textAlign="center";x.textBaseline="middle";
  x.shadowColor="rgba(0,0,0,.9)";x.shadowBlur=8;x.fillStyle="#eaf6ff";x.fillText(text,160,36);
  var t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;
  var s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthTest:false}));
  s.scale.set(2.0,.45,1);return s;
}
function init(){
  var mapWrap=document.getElementById("mapWrap");if(!mapWrap||document.getElementById("virus3dWrap"))return;
  var wrap=document.createElement("div");wrap.id="virus3dWrap";
  wrap.style.cssText="margin:0 0 10px;border-radius:16px;overflow:hidden;background:radial-gradient(120% 110% at 50% 0%,#14324e,#050f1c);border:1px solid rgba(127,216,255,.35);box-shadow:0 14px 34px rgba(0,0,0,.4)";
  var btnCss="border:1px solid rgba(255,255,255,.4);background:rgba(255,255,255,.12);color:#fff;border-radius:999px;min-width:44px;min-height:44px;padding:6px 12px;font:inherit;cursor:pointer";
  wrap.innerHTML='<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;padding:10px 12px;color:#eaf6ff">'+
   '<b style="font-size:15px">🌐 كرة العالم 3D — انتشار مرئي (خيالي تعليمي)</b>'+
   '<span style="display:flex;gap:6px;flex:none">'+
   '<button type="button" id="virus3dZoomOut" aria-label="تصغير الكرة" style="'+btnCss+'">−</button>'+
   '<button type="button" id="virus3dZoomIn" aria-label="تكبير الكرة" style="'+btnCss+'">+</button>'+
   '<button type="button" id="virus3dFull" aria-label="ملء الشاشة" style="'+btnCss+'">⛶</button>'+
   '<button type="button" id="virus3dToggle" aria-pressed="true" style="'+btnCss+'">إخفاء 3D</button></span></div>'+
   '<div id="virus3dHost" style="position:relative;height:min(66dvh,580px);min-height:420px;touch-action:pan-y"></div>'+
   '<div id="virus3dInfo" style="padding:8px 12px;color:#bfe3f5;font-size:13px">اسحب لتدوير الكوكب · المس مدينة لتفاصيلها · القبة الحمراء = إصابات، الحلقة النابضة = موجة انتشار، الأقواس = مسارات · خامات Poly Haven CC0 وانعكاس HDRI</div>';
  mapWrap.parentNode.insertBefore(wrap,mapWrap);
  var host=document.getElementById("virus3dHost"),info=document.getElementById("virus3dInfo");
  var renderer;try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});}catch(e){fail(e);return;}
  var qualityMode="auto";try{var _qs=JSON.parse(localStorage.getItem("virusSpreadArSettings")||"{}");if(["auto","high","low"].indexOf(_qs.qualityMode)>=0)qualityMode=_qs.qualityMode;}catch(e){}
  renderer.setPixelRatio(1.2);
  renderer.shadowMap.enabled=false; /* أداء موبايل: إضاءة وعمق بلا خريطة ظلال على الكرة */
  renderer.domElement.style.cssText="display:block;width:100%;height:100%";
  renderer.domElement.setAttribute("role","img");
  renderer.domElement.setAttribute("aria-label","كرة أرضية ثلاثية الأبعاد لمدن خيالية وانتشار مرئي تعليمي");
  host.appendChild(renderer.domElement);
  var scene=new THREE.Scene();
  var camera=new THREE.PerspectiveCamera(44,1,.1,120);camera.position.set(0,2.2,15.5);camera.lookAt(0,0,0);
  scene.add(new THREE.HemisphereLight(0xcfeaff,0x10283d,1.45));
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
  if(window.Shared3D){api.assets=true;Shared3D.env(scene,renderer,'dusk',.7,false);Shared3D.adaptive(renderer);}
  var sun=new THREE.DirectionalLight(0xffffff,3.1);sun.position.set(9,7,9);
  sun.castShadow=false;
  sun.shadow.camera.left=-8;sun.shadow.camera.right=8;sun.shadow.camera.top=8;sun.shadow.camera.bottom=-8;
  scene.add(sun);
  var rim=new THREE.PointLight(0x38b6ff,60,60);rim.position.set(-11,4,-6);scene.add(rim);
  var world=new THREE.Group();world.rotation.x=.18;scene.add(world);
  /* الكوكب: كرة بمحيطات + قارات إجرائية مرتفعة قليلًا */
  var ocean=new THREE.Mesh(new THREE.SphereGeometry(R,42,30),
    new THREE.MeshStandardMaterial({color:0x14608c,roughness:.16,metalness:.05,envMapIntensity:1.35}));
  ocean.receiveShadow=true;world.add(ocean);
  var landMat=window.Shared3D?Shared3D.mat('grass',0xb8ecd2,3,3,{env:.5,normalScale:.7}):new THREE.MeshStandardMaterial({color:0x2e9e6b,roughness:.85,flatShading:true});
  var landMat2=window.Shared3D?Shared3D.mat('sand',0xffe8b8,3,3,{env:.5,normalScale:.7}):new THREE.MeshStandardMaterial({color:0xc9a95c,roughness:.9,flatShading:true});
  DEFS.forEach(function(d,i){
    var p=latLon(d),n=p.clone().normalize();
    var patch=new THREE.Mesh(new THREE.SphereGeometry(.60+((i*37)%40)/72,10,8),
      i%4===1?landMat2:landMat);
    patch.position.copy(n.clone().multiplyScalar(R-.26));
    patch.scale.set(1.25,1,.5);
    patch.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),n);
    patch.receiveShadow=true;world.add(patch);
  });
  /* غلاف جوي */
  var atmo=new THREE.Mesh(new THREE.SphereGeometry(R*1.07,48,32),
    new THREE.MeshBasicMaterial({color:0x4db8ff,transparent:true,opacity:.13,side:THREE.BackSide,depthWrite:false}));
  world.add(atmo);
  /* نجوم */
  var sn=280,sp=new Float32Array(sn*3);
  for(var si=0;si<sn;si++){
    var th=Math.random()*Math.PI*2,ph=Math.acos(2*Math.random()-1),sr=34+Math.random()*22;
    sp[si*3]=sr*Math.sin(ph)*Math.cos(th);sp[si*3+1]=sr*Math.cos(ph);sp[si*3+2]=sr*Math.sin(ph)*Math.sin(th);
  }
  var sg=new THREE.BufferGeometry();sg.setAttribute("position",new THREE.BufferAttribute(sp,3));
  var stars=new THREE.Points(sg,new THREE.PointsMaterial({color:0xcfeaff,size:.14,transparent:true,opacity:.85}));scene.add(stars);
  var towers=[],domes=[],rings=[],pulses=[],labels=[];
  var up=new THREE.Vector3(0,1,0);
  DEFS.forEach(function(d,i){
    var p=latLon(d),n=p.clone().normalize();
    var q=new THREE.Quaternion().setFromUnitVectors(up,n);
    var h=.45+Math.log10(d[3]+1)*.85;
    var tower=new THREE.Mesh(new THREE.CylinderGeometry(.13,.19,h,10),
      (window.Shared3D?Shared3D.mat(i%2?'plaster':'brick',0xeaf6ff,1,2,{env:.55}):new THREE.MeshStandardMaterial({color:0xf4fbff,roughness:.42,metalness:.18})));
    tower.position.copy(n.clone().multiplyScalar(R+h/2));
    tower.quaternion.copy(q);tower.castShadow=true;
    tower.userData={id:i,name:d[0]};world.add(tower);towers.push(tower);
    var cap=new THREE.Mesh(new THREE.SphereGeometry(.15,16,12),
      new THREE.MeshStandardMaterial({color:0x7fd8ff,emissive:0x1c6f8e,emissiveIntensity:.85}));
    cap.position.copy(n.clone().multiplyScalar(R+h+.13));world.add(cap);
    tower.userData.cap=cap;
    for(var bi=0;bi<4;bi++){var bh=.18+((bi*29+i*7)%30)/70;
      var bb=new THREE.Mesh(new THREE.BoxGeometry(.12,bh,.12),
        (window.Shared3D?Shared3D.mat(['roof','wood','pavement','metal'][bi%4],0xdceef8,1,1,{env:.5,metalness:bi%4===3?.6:0}):new THREE.MeshStandardMaterial({color:bi%2?0xbfe0ee:0x8fc3d9,roughness:.6})));
      var off=new THREE.Vector3(Math.sin(bi*1.7+i)*.3,0,Math.cos(bi*2.1+i)*.27).applyQuaternion(q);
      bb.position.copy(n.clone().multiplyScalar(R+bh/2)).add(off);
      bb.quaternion.copy(q);bb.castShadow=true;world.add(bb);}
    var dome=new THREE.Mesh(new THREE.SphereGeometry(.5,20,14),
      new THREE.MeshStandardMaterial({color:0xff4455,transparent:true,opacity:0,emissive:0xaa1122,emissiveIntensity:1.15,depthWrite:false}));
    dome.position.copy(n.clone().multiplyScalar(R+.22));dome.quaternion.copy(q);
    world.add(dome);domes.push(dome);
    var ring=new THREE.Mesh(new THREE.RingGeometry(.36,.45,36),
      new THREE.MeshBasicMaterial({color:0xff6677,transparent:true,opacity:0,side:THREE.DoubleSide,depthWrite:false}));
    ring.position.copy(n.clone().multiplyScalar(R+.06));
    ring.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),n);
    world.add(ring);rings.push(ring);
    if(d[3]>=14){var lb=labelSprite(d[0]);
      lb.position.copy(n.clone().multiplyScalar(R+h+.75));world.add(lb);labels.push(lb);}
  });
  api.cities=DEFS.length;
  LINKS.forEach(function(l,li){
    var a=latLon(DEFS[l[0]]),b=latLon(DEFS[l[1]]);
    var mid=a.clone().add(b).multiplyScalar(.5);
    mid.setLength(R+a.distanceTo(b)*.34+.7);
    var curve=new THREE.QuadraticBezierCurve3(
      a.clone().setLength(R+.55),mid,b.clone().setLength(R+.55));
    world.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(28)),
      new THREE.LineBasicMaterial({color:0x7fd8ff,transparent:true,opacity:.36})));
    var s=new THREE.Mesh(new THREE.SphereGeometry(.065,10,8),
      new THREE.MeshBasicMaterial({color:0xffd166}));
    world.add(s);pulses.push({mesh:s,curve:curve,off:(li*.173)%1,a:l[0],b:l[1]});
  });
  function refresh(){
    var cs=gameCities(),inf=0;
    cs.forEach(function(c,i){
      var ratio=c.pop?Math.min(1,(c.inf||0)/c.pop):0;
      if((c.inf||0)>10)inf++;
      var d=domes[i];if(!d)return;
      var s=.4+Math.sqrt(ratio)*2.6;d.scale.set(s,s*.75,s);
      d.material.opacity=(c.inf||0)>10?.36+Math.min(.42,ratio*2.4):0;
      rings[i].userData.on=(c.inf||0)>10;
      if(!rings[i].userData.on)rings[i].material.opacity=0;
      var cap=towers[i].userData.cap;
      cap.material.color.setHex(c.closed?0xffcc55:(c.inf>10?0xff5566:0x7fd8ff));
      cap.material.emissive.setHex(c.closed?0x8a5a00:(c.inf>10?0xaa1122:0x1c6f8e));
    });
    api.infected=inf;
  }
  refresh();setInterval(refresh,800);
  var aspectF=1,camZ=15.5;
  function resize(){var w=host.clientWidth||360,h=host.clientHeight||420;
    renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
    aspectF=camera.aspect<1?Math.pow(.98/camera.aspect,.8):1;applyCam();}
  resize();addEventListener("resize",resize);
  var drag=null,moved=0,spinV=0;
  renderer.domElement.addEventListener("pointerdown",function(e){
    drag={x:e.clientX,y:e.clientY,ry:world.rotation.y,rx:world.rotation.x};moved=0;spinV=0;});
  renderer.domElement.addEventListener("pointermove",function(e){if(!drag)return;
    var dx=e.clientX-drag.x,dy=e.clientY-drag.y;moved=Math.max(moved,Math.abs(dx)+Math.abs(dy));
    world.rotation.y=drag.ry+dx*.009;
    world.rotation.x=Math.max(-.75,Math.min(.85,drag.rx+dy*.005));});
  renderer.domElement.addEventListener("pointerup",function(e){
    var wasDrag=moved>10;drag=null;if(wasDrag)return;
    var r=renderer.domElement.getBoundingClientRect();
    var nd=new THREE.Vector2(((e.clientX-r.left)/r.width)*2-1,-((e.clientY-r.top)/r.height)*2+1);
    var ray=new THREE.Raycaster();ray.setFromCamera(nd,camera);
    var hit=ray.intersectObjects(towers)[0];if(!hit)return;
    var id=hit.object.userData.id,c=gameCities()[id];
    info.textContent="📍 "+hit.object.userData.name+
      (c&&c.inf>10?" — إصابات مرصودة في المحاكاة":" — لا إصابات مرصودة بعد")+
      (c&&c.closed?" · مغلقة احترازيًا":"");
    var cv=document.getElementById("map");
    if(cv){var cr=cv.getBoundingClientRect(),d=DEFS[id];
      cv.dispatchEvent(new MouseEvent("click",{bubbles:true,
        clientX:cr.left+cr.width*(d[1]/100),clientY:cr.top+cr.height*(d[2]/100)}));}
  });
  var on=true,visible=true;
  function applyCam(){var z=camZ*aspectF;
    camera.position.set(0,2.2*(z/15.5),z);camera.lookAt(0,0,0);}
  function setZoom(f){camZ=Math.max(9.5,Math.min(24,camZ*f));applyCam();}
  document.getElementById("virus3dZoomIn").addEventListener("click",function(){setZoom(.84);});
  document.getElementById("virus3dZoomOut").addEventListener("click",function(){setZoom(1.19);});
  document.getElementById("virus3dFull").addEventListener("click",function(){
    if(document.fullscreenElement)document.exitFullscreen();
    else if(wrap.requestFullscreen)wrap.requestFullscreen().catch(function(){});
    setTimeout(resize,350);});
  document.addEventListener("fullscreenchange",function(){setTimeout(resize,120);});
  document.getElementById("virus3dToggle").addEventListener("click",function(){
    on=!on;this.textContent=on?"إخفاء 3D":"إظهار 3D";this.setAttribute("aria-pressed",String(on));
    host.style.display=on?"block":"none";info.style.display=on?"block":"none";if(on)resize();});
  new IntersectionObserver(function(en){visible=en[0].isIntersecting;if(visible)resize();}).observe(wrap);
  function applyQuality(q){
    if(["auto","high","low"].indexOf(q)>=0)qualityMode=q;
    var dpr=devicePixelRatio||1;
    var target=qualityMode==="low"?Math.min(dpr,.75):qualityMode==="high"?Math.min(dpr,1.5):Math.min(dpr,1.2);
    if(Math.abs(renderer.getPixelRatio()-target)>.001){renderer.setPixelRatio(target);resize();}
    var shadows=qualityMode==="high";
    if(renderer.shadowMap.enabled!==shadows){renderer.shadowMap.enabled=shadows;
      scene.traverse(function(o){if(o.material)o.material.needsUpdate=true;});}
    sun.castShadow=shadows;
    var particles=qualityMode!=="low";
    stars.visible=particles;
    pulses.forEach(function(p){p.mesh.visible=particles;});
    api.quality=qualityMode;api.pixelRatio=renderer.getPixelRatio();
    api.shadows=shadows;api.particles=particles;
    return api.quality;
  }
  window.__virusSetQuality=applyQuality;
  applyQuality(qualityMode);
  /* إعادة تأكيد دورية: Shared3D.adaptive قد يرفع pixelRatio فوق الخفيفة */
  setInterval(function(){applyQuality(qualityMode);},700);
  var t0=performance.now();
  (function loop(now){
    requestAnimationFrame(loop);
    if(!on||!visible||document.hidden)return;
    var t=(now-t0)/1000;api.frames++;
    if(!reduced&&!drag)world.rotation.y+=.0016;
    atmo.scale.setScalar(1+Math.sin(t*1.3)*.006);
    rings.forEach(function(r,i){if(r.userData.on){var u=reduced?.6:((t*.5+i*.13)%1);
      r.scale.setScalar(.75+u*2.3);r.material.opacity=.85*(1-u);}});
    pulses.forEach(function(p){var u=reduced?.5:((t*.13+p.off)%1);
      p.mesh.position.copy(p.curve.getPoint(u));});
    renderer.render(scene,camera);api.ready=true;
  })(t0);
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
})();
