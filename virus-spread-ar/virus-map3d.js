/* موجة الفيروس — خريطة عمق 3D حقيقية (Three.js r160, MIT).
   خيالي تعليمي فقط: مدن وهمية، لا بيانات حقيقية. طبقة إضافية لا تغيّر المنطق/الحفظ/زر APK. */
(function(){
"use strict";
var api={ready:false,frames:0,error:"",cities:0,infected:0};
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
function xy(c){return [(c[1]-50)/7.2,(c[2]-42)/7.2];}
function gameCities(){
  try{var g=window.__game&&window.__game.G;if(g&&g.cities&&g.cities.length===24)return g.cities;}catch(e){}
  return DEFS.map(function(d,i){return {id:i,name:d[0],x:d[1],y:d[2],pop:d[3]*1e6,inf:0,closed:0};});
}
function init(){
  var mapWrap=document.getElementById("mapWrap");if(!mapWrap||document.getElementById("virus3dWrap"))return;
  var wrap=document.createElement("div");wrap.id="virus3dWrap";
  wrap.style.cssText="margin:0 0 10px;border-radius:16px;overflow:hidden;background:linear-gradient(180deg,#10283d,#081827);border:1px solid rgba(127,216,255,.35);box-shadow:0 14px 34px rgba(0,0,0,.4)";
  wrap.innerHTML='<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:10px 12px;color:#eaf6ff">'+
   '<b style="font-size:15px">🌐 خريطة عمق 3D — انتشار مرئي (خيالي تعليمي)</b>'+
   '<button type="button" id="virus3dToggle" aria-pressed="true" style="border:1px solid rgba(255,255,255,.4);background:rgba(255,255,255,.12);color:#fff;border-radius:999px;padding:6px 12px;font:inherit;cursor:pointer">إخفاء 3D</button></div>'+
   '<div id="virus3dHost" style="position:relative;height:330px;touch-action:pan-y"></div>'+
   '<div id="virus3dInfo" style="padding:8px 12px;color:#bfe3f5;font-size:13px">اسحب للتدوير · المس مدينة لتفاصيلها · القبة الحمراء = إصابات، الحلقة = موجة انتشار</div>';
  mapWrap.parentNode.insertBefore(wrap,mapWrap);
  var host=document.getElementById("virus3dHost"),info=document.getElementById("virus3dInfo");
  var renderer;try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});}catch(e){fail(e);return;}
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.35));
  renderer.domElement.style.cssText="display:block;width:100%;height:100%";
  renderer.domElement.setAttribute("role","img");
  renderer.domElement.setAttribute("aria-label","خريطة ثلاثية الأبعاد لمدن خيالية وانتشار مرئي تعليمي");
  host.appendChild(renderer.domElement);
  var scene=new THREE.Scene();scene.fog=new THREE.Fog(0x0a1e30,26,46);
  var camera=new THREE.PerspectiveCamera(47,1,.1,100);camera.position.set(0,10.5,12.5);camera.lookAt(0,0,.3);
  scene.add(new THREE.HemisphereLight(0xcfeaff,0x1a3a52,1.75));
  var sun=new THREE.DirectionalLight(0xffffff,3.0);sun.position.set(7,11,5);scene.add(sun);
  var glow=new THREE.PointLight(0xff5566,14,26);glow.position.set(0,4,4);scene.add(glow);
  var world=new THREE.Group();scene.add(world);
  /* تضاريس */
  var tg=new THREE.PlaneGeometry(16.5,12.5,38,30),tp=tg.attributes.position;
  for(var i=0;i<tp.count;i++){var x=tp.getX(i),y=tp.getY(i);
    tp.setZ(i,Math.sin(x*.75)*Math.cos(y*.9)*.34+Math.sin(x*2.1+y*1.4)*.1);}
  tg.computeVertexNormals();
  var terrain=new THREE.Mesh(tg,new THREE.MeshStandardMaterial({color:0x1f7d94,roughness:.85,flatShading:true}));
  terrain.rotation.x=-Math.PI/2;terrain.position.y=-.25;world.add(terrain);
  var water=new THREE.Mesh(new THREE.PlaneGeometry(19,15),
    new THREE.MeshStandardMaterial({color:0x0b3552,roughness:.3,transparent:true,opacity:.9}));
  water.rotation.x=-Math.PI/2;water.position.y=-.55;world.add(water);
  function groundY(px,pz){return Math.sin(px*.75)*Math.cos(-pz*.9)*.34+Math.sin(px*2.1-pz*1.4)*.1-.25;}
  var towers=[],domes=[],rings=[],pulses=[];
  DEFS.forEach(function(d,i){
    var p=xy(d),gy=groundY(p[0],p[1]),h=.5+Math.log10(d[3]+1)*1.15;
    var tower=new THREE.Mesh(new THREE.CylinderGeometry(.17,.24,h,10),
      new THREE.MeshStandardMaterial({color:0xf4fbff,roughness:.45,metalness:.15}));
    tower.position.set(p[0],gy+h/2,p[1]);tower.userData={id:i,name:d[0]};world.add(tower);towers.push(tower);
    var cap=new THREE.Mesh(new THREE.SphereGeometry(.17,16,12),
      new THREE.MeshStandardMaterial({color:0x7fd8ff,emissive:0x1c6f8e,emissiveIntensity:.7}));
    cap.position.set(p[0],gy+h+.14,p[1]);world.add(cap);tower.userData.cap=cap;tower.userData.topY=gy+h+.14;
    for(var bi=0;bi<4;bi++){var bh=.22+((bi*29+i*7)%30)/60;
      var bb=new THREE.Mesh(new THREE.BoxGeometry(.15,bh,.15),
        new THREE.MeshStandardMaterial({color:bi%2?0xbfe0ee:0x8fc3d9,roughness:.6}));
      bb.position.set(p[0]+Math.sin(bi*1.7+i)*.34,gy+bh/2,p[1]+Math.cos(bi*2.1+i)*.30);world.add(bb);}
    var baseDisc=new THREE.Mesh(new THREE.CylinderGeometry(.42,.48,.07,20),
      new THREE.MeshStandardMaterial({color:0x14586e,roughness:.7}));
    baseDisc.position.set(p[0],gy+.03,p[1]);world.add(baseDisc);
    var dome=new THREE.Mesh(new THREE.SphereGeometry(.55,20,14),
      new THREE.MeshStandardMaterial({color:0xff4455,transparent:true,opacity:0,emissive:0xaa1122,emissiveIntensity:1.1,depthWrite:false}));
    dome.position.set(p[0],gy+.35,p[1]);world.add(dome);domes.push(dome);
    var ring=new THREE.Mesh(new THREE.RingGeometry(.42,.5,36),
      new THREE.MeshBasicMaterial({color:0xff6677,transparent:true,opacity:0,side:THREE.DoubleSide,depthWrite:false}));
    ring.rotation.x=-Math.PI/2;ring.position.set(p[0],gy+.06,p[1]);world.add(ring);rings.push(ring);
  });
  api.cities=DEFS.length;
  LINKS.forEach(function(l){
    var a=xy(DEFS[l[0]]),b=xy(DEFS[l[1]]);
    var va=new THREE.Vector3(a[0],groundY(a[0],a[1])+1.15,a[1]),vb=new THREE.Vector3(b[0],groundY(b[0],b[1])+1.15,b[1]);
    var mid=va.clone().add(vb).multiplyScalar(.5);mid.y+=va.distanceTo(vb)*.22+.5;
    var curve=new THREE.QuadraticBezierCurve3(va,mid,vb);
    world.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(24)),
      new THREE.LineBasicMaterial({color:0x7fd8ff,transparent:true,opacity:.34})));
    if(pulses.length<22){var s=new THREE.Mesh(new THREE.SphereGeometry(.07,10,8),new THREE.MeshBasicMaterial({color:0xbfeaff}));
      world.add(s);pulses.push({mesh:s,curve:curve,off:Math.random(),a:l[0],b:l[1]});}
  });
  /* جسيمات هواء */
  var pn=260,pp=new Float32Array(pn*3);
  for(var j=0;j<pn;j++){pp[j*3]=(Math.random()-.5)*16;pp[j*3+1]=Math.random()*4.5;pp[j*3+2]=(Math.random()-.5)*12;}
  var pg=new THREE.BufferGeometry();pg.setAttribute("position",new THREE.BufferAttribute(pp,3));
  var particles=new THREE.Points(pg,new THREE.PointsMaterial({color:0x9fdcff,size:.055,transparent:true,opacity:.75}));
  world.add(particles);
  function refresh(){
    var cs=gameCities(),inf=0;
    cs.forEach(function(c,i){
      var ratio=c.pop?Math.min(1,(c.inf||0)/c.pop):0;
      if((c.inf||0)>10)inf++;
      var d=domes[i];if(!d)return;
      var s=.35+Math.sqrt(ratio)*2.4;d.scale.set(s,s*.72,s);
      d.material.opacity=(c.inf||0)>10?.38+Math.min(.4,ratio*2.2):0;
      rings[i].material.opacity=(c.inf||0)>10?.85:0;
      var cap=towers[i].userData.cap;
      cap.material.color.setHex(c.closed?0xffcc55:(c.inf>10?0xff5566:0x7fd8ff));
      cap.material.emissive.setHex(c.closed?0x8a5a00:(c.inf>10?0xaa1122:0x1c6f8e));
    });
    api.infected=inf;
  }
  refresh();setInterval(refresh,800);
  function resize(){var w=host.clientWidth||360,h=host.clientHeight||330;
    renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
  resize();addEventListener("resize",resize);
  var drag=null,moved=0;
  renderer.domElement.addEventListener("pointerdown",function(e){drag={x:e.clientX,y:e.clientY,ry:world.rotation.y,rx:world.rotation.x};moved=0;});
  renderer.domElement.addEventListener("pointermove",function(e){if(!drag)return;
    var dx=e.clientX-drag.x,dy=e.clientY-drag.y;moved=Math.max(moved,Math.abs(dx)+Math.abs(dy));
    world.rotation.y=drag.ry+dx*.008;world.rotation.x=Math.max(-.26,Math.min(.26,drag.rx+dy*.004));});
  renderer.domElement.addEventListener("pointerup",function(e){
    var wasDrag=moved>10;drag=null;if(wasDrag)return;
    var r=renderer.domElement.getBoundingClientRect();
    var nd=new THREE.Vector2(((e.clientX-r.left)/r.width)*2-1,-((e.clientY-r.top)/r.height)*2+1);
    var ray=new THREE.Raycaster();ray.setFromCamera(nd,camera);
    var hit=ray.intersectObjects(towers)[0];if(!hit)return;
    var id=hit.object.userData.id,c=gameCities()[id];
    info.textContent="📍 "+hit.object.userData.name+(c&&c.inf>10?" — إصابات مرصودة في المحاكاة":" — لا إصابات مرصودة بعد");
    var cv=document.getElementById("map");
    if(cv){var cr=cv.getBoundingClientRect(),d=DEFS[id];
      cv.dispatchEvent(new MouseEvent("click",{bubbles:true,
        clientX:cr.left+cr.width*(d[1]/100),clientY:cr.top+cr.height*(d[2]/100)}));}
  });
  var on=true,visible=true;
  document.getElementById("virus3dToggle").addEventListener("click",function(){
    on=!on;this.textContent=on?"إخفاء 3D":"إظهار 3D";this.setAttribute("aria-pressed",String(on));
    host.style.display=on?"block":"none";info.style.display=on?"block":"none";if(on)resize();});
  new IntersectionObserver(function(en){visible=en[0].isIntersecting;if(visible)resize();}).observe(wrap);
  var t0=performance.now();
  (function loop(now){
    requestAnimationFrame(loop);
    if(!on||!visible||document.hidden)return;
    var t=(now-t0)/1000;api.frames++;
    if(!reduced&&!drag)world.rotation.y=Math.sin(t*.18)*.15;
    rings.forEach(function(r,i){if(r.material.opacity>0){var u=reduced?.6:((t*.55+i*.13)%1);
      r.scale.setScalar(.7+u*2.1);r.material.opacity=.85*(1-u);}});
    pulses.forEach(function(p){var u=reduced?.5:((t*.16+p.off)%1);p.mesh.position.copy(p.curve.getPoint(u));});
    if(!reduced){particles.rotation.y=t*.03;particles.position.y=Math.sin(t*.7)*.12;}
    renderer.render(scene,camera);api.ready=true;
  })(t0);
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
})();
