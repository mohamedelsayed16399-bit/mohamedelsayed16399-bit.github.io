/* حاكم نيراليا — خريطة دولة 3D حقيقية (Three.js r160, MIT) فوق الخريطة الأصلية.
   طبقة إضافية فقط: لا تغيّر منطق اللعب ولا الحفظ ولا زر APK. */
(function(){
"use strict";
var api={ready:false,frames:0,error:"",provinces:0};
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
  s.scale.set(3.1,.78,1);return s;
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
  wrap.innerHTML='<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:10px 12px;color:#eaf6ef">'+
    '<b style="font-size:15px">🏛️ نيراليا مجسّمة 3D — اسحب للتدوير والمس محافظة</b>'+
    '<button type="button" id="sr3dToggle" aria-pressed="true" style="border:1px solid rgba(255,255,255,.4);background:rgba(255,255,255,.12);color:#fff;border-radius:999px;padding:6px 12px;font:inherit;cursor:pointer">إخفاء 3D</button></div>'+
    '<div id="sr3dHost" style="position:relative;height:340px;touch-action:pan-y"></div>'+
    '<div id="sr3dInfo" style="padding:8px 12px;color:#cfe8dc;font-size:13px">الارتفاع = التنمية · اللون = رضا السكان · النبضات الذهبية طرق للعاصمة</div>';
  view.parentNode.insertBefore(wrap,view);
  var host=document.getElementById("sr3dHost"),info=document.getElementById("sr3dInfo");
  var renderer;
  try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});}catch(e){fail(e);return;}
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.35));
  renderer.domElement.style.cssText="display:block;width:100%;height:100%";
  renderer.domElement.setAttribute("role","img");
  renderer.domElement.setAttribute("aria-label","خريطة ثلاثية الأبعاد مجسمة لمحافظات نيراليا");
  host.appendChild(renderer.domElement);
  var scene=new THREE.Scene();scene.fog=new THREE.Fog(0x07333b,18,34);
  var camera=new THREE.PerspectiveCamera(46,1,.1,100);camera.position.set(0,9.2,11.6);camera.lookAt(0,0,.4);
  scene.add(new THREE.HemisphereLight(0xd8fff2,0x1a4a40,1.7));
  var sun=new THREE.DirectionalLight(0xffe3a3,3.0);sun.position.set(6,10,4);scene.add(sun);
  var fill=new THREE.PointLight(0x2ec4a6,18,30);fill.position.set(-7,5,6);scene.add(fill);
  var world=new THREE.Group();scene.add(world);
  /* بحر متحرك */
  var seaGeo=new THREE.PlaneGeometry(16,13,26,20);
  var sea=new THREE.Mesh(seaGeo,new THREE.MeshStandardMaterial({color:0x0d5a63,roughness:.35,metalness:.1,transparent:true,opacity:.96}));
  sea.rotation.x=-Math.PI/2;sea.position.y=-.18;world.add(sea);
  var seaBase=seaGeo.attributes.position.array.slice();
  var meshes={},labels={},pulses=[],routes=[];
  var P=provs();api.provinces=P.length;
  P.forEach(function(p){
    var pts=p.pts.trim().split(/\s+/).map(function(q){var a=q.split(",");return [ (+a[0]-250)/48, -(+a[1]-210)/48 ];});
    var shape=new THREE.Shape();pts.forEach(function(q,i){i?shape.lineTo(q[0],q[1]):shape.moveTo(q[0],q[1]);});shape.closePath();
    var geo=new THREE.ExtrudeGeometry(shape,{depth:.34,bevelEnabled:true,bevelThickness:.07,bevelSize:.06,bevelSegments:2});
    var mat=new THREE.MeshStandardMaterial({color:happyColor(p.happy),roughness:.55,metalness:.08});
    var m=new THREE.Mesh(geo,mat);m.rotation.x=-Math.PI/2;m.userData.id=p.id;m.userData.name=p.name;
    world.add(m);meshes[p.id]=m;
    var cx=(p.x-250)/48,cz=(p.y-210)/48;
    /* مبانٍ/أشجار حسب التنمية */
    var n=3+Math.round((p.dev||40)/14);
    for(var i=0;i<n;i++){
      var h=.25+((i*37+p.name.length*11)%40)/55;
      var b=new THREE.Mesh(new THREE.BoxGeometry(.16,h,.16),
        new THREE.MeshStandardMaterial({color:i%3?0xf2e3bb:0x9fd8c9,roughness:.6}));
      b.position.set(cx+Math.sin(i*2.4)*.55,.35+h/2,cz+Math.cos(i*1.9)*.45);world.add(b);
    }
    if(p.id==="capital"){
      var tower=new THREE.Mesh(new THREE.CylinderGeometry(.16,.24,1.7,10),
        new THREE.MeshStandardMaterial({color:0xf6d488,roughness:.3,metalness:.45}));
      tower.position.set(cx,1.25,cz);world.add(tower);
      var orb=new THREE.Mesh(new THREE.SphereGeometry(.24,20,16),
        new THREE.MeshStandardMaterial({color:0xffe9a8,emissive:0xcc8a1e,emissiveIntensity:.9}));
      orb.position.set(cx,2.3,cz);orb.name="capitalOrb";world.add(orb);
    }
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
  function refresh(){
    provs().forEach(function(p){var m=meshes[p.id];if(!m)return;
      m.material.color.setHex(happyColor(p.happy));
      m.scale.z=.7+(p.dev||40)/85;});
  }
  refresh();setInterval(refresh,1200);
  function resize(){var w=host.clientWidth||360,h=host.clientHeight||340;
    renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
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
    var hit=ray.intersectObjects(Object.values(meshes))[0];
    if(hit){info.textContent="📍 "+hit.object.userData.name+" — التفاصيل والاستثمار تحت الخريطة";
      if(window.SR&&SR.selectProv)SR.selectProv(hit.object.userData.id);}
  });
  var on=true,visible=true;
  document.getElementById("sr3dToggle").addEventListener("click",function(){
    on=!on;this.textContent=on?"إخفاء 3D":"إظهار 3D";this.setAttribute("aria-pressed",String(on));
    host.style.display=on?"block":"none";info.style.display=on?"block":"none";if(on)resize();});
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
    var orb=world.getObjectByName("capitalOrb");if(orb&&!reduced)orb.position.y=2.3+Math.sin(t*2)*.09;
    renderer.render(scene,camera);api.ready=true;
  })(t0);
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
})();
