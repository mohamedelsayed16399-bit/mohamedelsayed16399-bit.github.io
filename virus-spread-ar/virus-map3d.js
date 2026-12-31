/* موجة الفيروس — كرة عالم 3D v4 — خريطة حقيقية Natural Earth (ملكية عامة) (Three.js MIT).
   كوكب خيالي تعليمي: خامة أرض حقيقية earth-real.jpg مرسومة من بيانات Natural Earth 1:50m حدود دول (241 دولة) عبر world-atlas، بحار متدرجة،
   سحب دوّارة، غلاف جوي فرينل، إضاءة شمس بحد فاصل، علامات مدن مضيئة وأقواس
   مسارات وانتشار مرئي. لا بيانات حقيقية ولا تفاصيل ممرض. طبقة عرض فقط:
   لا تغيّر منطق اللعب ولا الحفظ؛ لمس مدينة يمرّر للخريطة الأصلية. */
(function(){
"use strict";
var api={ready:false,frames:0,error:"",cities:0,infected:0,version:5,globe:true,declutter:true,assets:false};
window.__virus3d=api;
function fail(m){api.error=String(m||"webgl");var w=document.getElementById("virus3dWrap");if(w)w.style.display="none";}
if(!window.THREE){fail("no-three");return;}
var reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
var DEFS=[
['ميناء النور',16,28,9,31.24,30.06,'القاهرة'],
['واحة الرمال',29,37,6,46.68,24.71,'الرياض'],
['عاصمة الزجاج',44,19,22,28.98,41.01,'إسطنبول'],
['مدينة المطر',36,11,12,-0.13,51.51,'لندن'],
['هضبة الرياح',56,23,8,37.62,55.76,'موسكو'],
['ساحل المرجان',65,40,11,72.88,19.08,'مومباي'],
['مدينة الضباب',29,7,14,2.35,48.86,'باريس'],
['وادي الأنهار',49,42,16,44.36,33.31,'بغداد'],
['جزيرة النخيل',76,50,5,106.85,-6.21,'جاكرتا'],
['ميناء الجليد',15,8,7,-21.94,64.15,'ريكيافيك'],
['مدينة الأسواق',38,34,18,55.27,25.2,'دبي'],
['قمة السحاب',60,14,6,116.4,39.9,'بكين'],
['دلتا الخضرة',71,30,15,90.41,23.81,'دكا'],
['مدينة الفجر',81,26,13,139.69,35.69,'طوكيو'],
['خليج اللؤلؤ',88,42,9,151.21,-33.87,'سيدني'],
['سهول القمح',26,52,10,3.39,6.45,'لاغوس'],
['مدينة الحديد',37,58,12,28.05,-26.2,'جوهانسبرغ'],
['غابة الأمطار',50,64,8,-46.63,-23.55,'ساو باولو'],
['مدينة النجوم',63,64,14,-74.01,40.71,'نيويورك'],
['ساحل العواصف',79,66,7,-118.24,34.05,'لوس أنجلوس'],
['واحة الثلج',91,15,5,126.98,37.57,'سيول'],
['مدينة العبور',58,52,17,67.0,24.86,'كراتشي'],
['ميناء الشمس',12,66,8,18.42,-33.92,'كيب تاون'],
['جزيرة الغروب',92,72,4,174.76,-36.85,'أوكلاند']];
var LINKS=[[0,1],[0,9],[1,10],[10,2],[2,6],[6,9],[2,4],[4,11],[11,20],[2,7],[7,12],[12,13],[13,20],[13,14],
[5,8],[8,14],[5,12],[7,21],[21,18],[18,19],[19,23],[3,6],[3,2],[15,16],[16,17],[17,18],[15,22],[22,16],
[0,15],[1,15],[10,7],[21,5],[18,5],[12,21],[4,7],[9,3],[22,19],[8,23],[14,20],[6,10]];
var R=5;
function lonLat(d){return [d[4],d[5]];} /* خط طول/عرض حقيقي للمدينة المرساة */
function latLon(d){
  var ll=lonLat(d),lon=ll[0]*Math.PI/180,lat=ll[1]*Math.PI/180;
  return new THREE.Vector3(R*Math.cos(lat)*Math.sin(lon),R*Math.sin(lat),R*Math.cos(lat)*Math.cos(lon));
}
function gameCities(){
  try{var g=window.__game&&window.__game.G;if(g&&g.cities&&g.cities.length===24)return g.cities;}catch(e){}
  return DEFS.map(function(d,i){return {id:i,name:d[0],x:d[1],y:d[2],pop:d[3]*1e6,inf:0,closed:0};});
}
/* بذرة ثابتة لثبات القارات */
function rng(seed){var s=seed>>>0;return function(){s=(s*1664525+1013904223)>>>0;return s/4294967296;};}
/* خامة الكوكب: محيط + قارات حول تجمعات المدن + جليد قطبي + أضواء مدن */
function planetTexture(){
  var W=1536,H=768,c=document.createElement("canvas");c.width=W;c.height=H;
  var x=c.getContext("2d"),rand=rng(20261231);
  /* ضجيج قيمي متعدد الطبقات لقارات طبيعية الحواف */
  function grid(n){var g=[];for(var i=0;i<n*n;i++)g.push(rand());return g;}
  var grids=[grid(8),grid(16),grid(32),grid(64),grid(128)];
  function noise(u,v,gi){
    var n=[8,16,32,64,128][gi],g=grids[gi];
    var fx=u*n,fy=v*n,x0=Math.floor(fx)%n,y0=Math.floor(fy)%(n/2+1);
    var x1=(x0+1)%n,y1=y0+1,tx=fx-Math.floor(fx),ty=fy-Math.floor(fy);
    tx=tx*tx*(3-2*tx);ty=ty*ty*(3-2*ty);
    function at(xx,yy){return g[((yy%(n/2+1))*n+xx)%g.length];}
    return at(x0,y0)*(1-tx)*(1-ty)+at(x1,y0)*tx*(1-ty)+at(x0,y1)*(1-tx)*ty+at(x1,y1)*tx*ty;
  }
  function fbm(u,v){return noise(u,v,0)*.34+noise(u,v,1)*.27+noise(u,v,2)*.19+noise(u,v,3)*.12+noise(u,v,4)*.08;}
  var img=x.createImageData(W,H),data=img.data;
  var centers=DEFS.map(function(d){var ll=lonLat(d);return [(ll[0]+180)/360,(90-ll[1])/180,Math.sqrt(d[3])];});
  for(var py2=0;py2<H;py2++){
    var v=py2/H,lat=90-v*180;
    for(var px2=0;px2<W;px2++){
      var u=px2/W;
      var bias=0;
      for(var ci=0;ci<centers.length;ci++){
        var du=Math.abs(u-centers[ci][0]);if(du>.5)du=1-du;
        var dv=(v-centers[ci][1])*1.7;
        var dd=du*du+dv*dv;
        bias+=Math.exp(-dd*260)*(0.10+centers[ci][2]*0.016);
      }
      var e=fbm(u,v)+bias-Math.abs(lat)/420;
      var moist=fbm((u+.37)%1,v+.21);
      var r,g,b;
      if(e<0.565){ /* بحر بعمق متدرج */
        var depth=Math.min(1,(0.565-e)*4);
        r=18+34*(1-depth);g=92+58*(1-depth);b=140+52*(1-depth);
      }else if(e<0.585){r=226;g=202;b=150;} /* ساحل رملي */
      else{
        var h=Math.min(1,(e-0.585)*3.2);
        if(Math.abs(lat)>66){r=238;g=246;b=250;}
        else if(moist<0.42&&Math.abs(lat)<34){ /* صحراء */
          r=196+h*30;g=160+h*22;b=96+h*16;}
        else{ /* خضرة تتدرج مع الارتفاع */
          r=52+h*96;g=128+h*36;b=62+h*30;}
        if(h>0.82){r=225;g=232;b=238;} /* قمم ثلجية */
      }
      if(Math.abs(lat)>78){r=242;g=248;b=252;}
      var o=(py2*W+px2)*4;
      data[o]=r;data[o+1]=g;data[o+2]=b;data[o+3]=255;
    }
  }
  x.putImageData(img,0,0);
  function px(lon){return (lon+180)/360*W;} function py(lat){return (90-lat)/180*H;}
  DEFS.forEach(function(d){var ll=lonLat(d),cx=px(ll[0]),cy=py(ll[1]);
    var g2=x.createRadialGradient(cx,cy,0,cx,cy,22);
    g2.addColorStop(0,"rgba(255,232,175,.95)");g2.addColorStop(1,"rgba(255,232,175,0)");
    x.fillStyle=g2;x.beginPath();x.arc(cx,cy,22,0,7);x.fill();});
  var t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;
  t.anisotropy=4;return t;
}
function cloudTexture(){
  var W=1024,H=512,c=document.createElement("canvas");c.width=W;c.height=H;
  var x=c.getContext("2d"),rand=rng(777);
  x.clearRect(0,0,W,H);
  for(var i=0;i<340;i++){
    var cx=rand()*W,cy=H*.08+rand()*H*.84,r=12+rand()*44;
    var g=x.createRadialGradient(cx,cy,0,cx,cy,r);
    g.addColorStop(0,"rgba(255,255,255,"+(.16+rand()*.30)+")");
    g.addColorStop(1,"rgba(255,255,255,0)");
    x.fillStyle=g;
    [-W,0,W].forEach(function(o){x.beginPath();
      x.ellipse(cx+o,cy,r*1.9,r*.62,0,0,7);x.fill();});
  }
  var t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
}
function glowSprite(color,size){
  var c=document.createElement("canvas");c.width=c.height=128;
  var x=c.getContext("2d"),g=x.createRadialGradient(64,64,0,64,64,64);
  g.addColorStop(0,color);g.addColorStop(.35,color.replace("1)",".55)"));
  g.addColorStop(1,color.replace("1)","0)"));
  x.fillStyle=g;x.fillRect(0,0,128,128);
  var t=new THREE.CanvasTexture(c);
  var s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,
    depthWrite:false,blending:THREE.AdditiveBlending}));
  s.scale.set(size,size,1);return s;
}
function labelSprite(text){
  var c=document.createElement("canvas");c.width=320;c.height=72;
  var x=c.getContext("2d");x.font="bold 34px system-ui,sans-serif";
  x.textAlign="center";x.textBaseline="middle";
  x.shadowColor="rgba(0,0,0,.95)";x.shadowBlur=9;
  x.fillStyle="#f2faff";x.fillText(text,160,36);
  var t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;
  var s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthTest:false}));
  s.scale.set(1.28,.29,1);return s;
}
function init(){
  var mapWrap=document.getElementById("mapWrap");if(!mapWrap||document.getElementById("virus3dWrap"))return;
  var wrap=document.createElement("div");wrap.id="virus3dWrap";
  wrap.style.cssText="margin:0 0 10px;border-radius:16px;overflow:hidden;background:radial-gradient(120% 110% at 50% 0%,#102a44,#030b16);border:1px solid rgba(127,216,255,.35);box-shadow:0 14px 34px rgba(0,0,0,.4)";
  var btnCss="border:1px solid rgba(255,255,255,.35);background:rgba(255,255,255,.10);color:#fff;border-radius:999px;min-width:40px;min-height:40px;padding:4px 10px;font:inherit;font-size:14px;cursor:pointer";
  wrap.innerHTML='<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;padding:8px 12px;color:#eaf6ff">'+
   '<b style="font-size:14px">🌐 كرة العالم — الانتشار مرئيًا</b>'+
   '<span style="display:flex;gap:6px;flex:none">'+
   '<button type="button" id="virus3dZoomOut" aria-label="تصغير الكرة" style="'+btnCss+'">−</button>'+
   '<button type="button" id="virus3dZoomIn" aria-label="تكبير الكرة" style="'+btnCss+'">+</button>'+
   '<button type="button" id="virus3dFull" aria-label="ملء الشاشة" style="'+btnCss+'">⛶</button>'+
   '<button type="button" id="virus3dToggle" aria-pressed="true" style="'+btnCss+'">إخفاء 3D</button></span></div>'+
   '<div id="virus3dHost" style="position:relative;height:min(58dvh,520px);min-height:340px;touch-action:pan-y"></div>'+
   '<div id="virus3dInfo" style="padding:6px 12px;color:#bfe3f5;font-size:12.5px">اسحب لتدوير الكوكب · المس مدينة لتفاصيلها · 🔴 توهج أحمر = إصابات · ⭕ حلقة نابضة = موجة · 〰️ أقواس = مسارات سفر · خريطة حقيقية Natural Earth (ملكية عامة)</div>';
  mapWrap.parentNode.insertBefore(wrap,mapWrap);
  var host=document.getElementById("virus3dHost"),info=document.getElementById("virus3dInfo");
  var renderer;try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});}catch(e){fail(e);return;}
  var qualityMode="auto";try{var _qs=JSON.parse(localStorage.getItem("virusSpreadArSettings")||"{}");if(["auto","high","low"].indexOf(_qs.qualityMode)>=0)qualityMode=_qs.qualityMode;}catch(e){}
  renderer.setPixelRatio(1.2);
  renderer.shadowMap.enabled=false;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.28;
  renderer.domElement.style.cssText="display:block;width:100%;height:100%";
  renderer.domElement.setAttribute("role","img");
  renderer.domElement.setAttribute("aria-label","كرة عالم ثلاثية الأبعاد بخريطة حقيقية وانتشار مرئي تعليمي");
  host.appendChild(renderer.domElement);
  var scene=new THREE.Scene();
  var camera=new THREE.PerspectiveCamera(42,1,.1,160);camera.position.set(0,1.6,14.6);camera.lookAt(0,0,0);
  scene.add(new THREE.HemisphereLight(0xd8f0ff,0x14324a,1.05));
  var sun=new THREE.DirectionalLight(0xfff2dd,3.4);sun.position.set(10,4.5,7);scene.add(sun);
  var rim=new THREE.DirectionalLight(0x3fa9e0,.8);rim.position.set(-9,2,-7);scene.add(rim);
  var world=new THREE.Group();world.rotation.x=.16;world.rotation.y=-31.24*Math.PI/180;scene.add(world);
  api.face=function(lon,lat){world.rotation.y=-lon*Math.PI/180;
    world.rotation.x=Math.max(-.75,Math.min(.85,(lat||0)*Math.PI/180*.55));return world.rotation.y;};
  /* الكوكب */
  var tex=planetTexture();
  var planetMat=new THREE.MeshStandardMaterial({map:tex,bumpMap:tex,bumpScale:.6,
    roughness:.62,metalness:.04});
  var planet=new THREE.Mesh(new THREE.SphereGeometry(R,72,48),planetMat);
  planet.rotation.y=-Math.PI/2; /* محاذاة خط طول الخامة مع علامات المدن */
  new THREE.TextureLoader().load("earth-real.jpg",function(t){
    t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;
    planetMat.map=t;planetMat.bumpMap=t;planetMat.needsUpdate=true;
    api.realMap=true;api.mapSource="Natural Earth 1:50m (public domain) via world-atlas";
  },undefined,function(){api.realMap=false;});
  world.add(planet);
  /* سحب */
  var clouds=new THREE.Mesh(new THREE.SphereGeometry(R*1.018,56,38),
    new THREE.MeshStandardMaterial({map:cloudTexture(),transparent:true,
      depthWrite:false,roughness:1}));
  world.add(clouds);
  /* غلاف جوي فرينل */
  var atmo=new THREE.Mesh(new THREE.SphereGeometry(R*1.16,56,38),
    new THREE.ShaderMaterial({
      vertexShader:"varying vec3 vN;varying vec3 vW;void main(){vN=normalize(normalMatrix*normal);vec4 mv=modelViewMatrix*vec4(position,1.);vW=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}",
      fragmentShader:"varying vec3 vN;varying vec3 vW;void main(){float f=pow(1.-abs(dot(vN,vW)),3.2);gl_FragColor=vec4(vec3(.30,.65,1.),f*.95);}",
      transparent:true,side:THREE.BackSide,depthWrite:false,blending:THREE.AdditiveBlending}));
  scene.add(atmo);
  /* نجوم */
  var sn=420,sp=new Float32Array(sn*3),srand=rng(99);
  for(var si=0;si<sn;si++){
    var th=srand()*Math.PI*2,ph=Math.acos(2*srand()-1),sr=42+srand()*30;
    sp[si*3]=sr*Math.sin(ph)*Math.cos(th);sp[si*3+1]=sr*Math.cos(ph);sp[si*3+2]=sr*Math.sin(ph)*Math.sin(th);
  }
  var sg=new THREE.BufferGeometry();sg.setAttribute("position",new THREE.BufferAttribute(sp,3));
  var stars=new THREE.Points(sg,new THREE.PointsMaterial({color:0xd6ecff,size:.16,transparent:true,opacity:.9}));
  scene.add(stars);
  /* علامات المدن: نقطة مضيئة + توهج + حلقة موجة */
  var markers=[],glows=[],rings=[],pulses=[],labels=[];
  DEFS.forEach(function(d,i){
    var p=latLon(d),n=p.clone().normalize();
    var dot=new THREE.Mesh(new THREE.SphereGeometry(.075+Math.sqrt(d[3])*.012,14,10),
      new THREE.MeshBasicMaterial({color:0xffe9b0}));
    dot.position.copy(n.clone().multiplyScalar(R*1.012));
    dot.userData={id:i,name:d[0]};world.add(dot);markers.push(dot);
    var glow=glowSprite("rgba(255,190,90,1)",.85);
    glow.position.copy(n.clone().multiplyScalar(R*1.03));
    glow.material.opacity=.55;world.add(glow);glows.push(glow);
    var ring=new THREE.Mesh(new THREE.RingGeometry(.30,.38,40),
      new THREE.MeshBasicMaterial({color:0xff5566,transparent:true,opacity:0,
        side:THREE.DoubleSide,depthWrite:false}));
    ring.position.copy(n.clone().multiplyScalar(R*1.015));
    ring.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),n);
    world.add(ring);rings.push(ring);
    var lb=labelSprite(d[6]);
    lb.position.copy(n.clone().multiplyScalar(R*1.13));
    lb.visible=d[3]>=17; /* أسماء أوروبا أقل ازدحامًا: الكبرى فقط، والمصابة تظهر عند إصابتها */
    world.add(lb);labels.push(lb);
  });
  api.cities=DEFS.length;
  /* أقواس المسارات بتدرج لوني + نبضات */
  LINKS.forEach(function(l,li){
    var a=latLon(DEFS[l[0]]),b=latLon(DEFS[l[1]]);
    var mid=a.clone().add(b).multiplyScalar(.5);
    mid.setLength(R+a.distanceTo(b)*.30+.55);
    var curve=new THREE.QuadraticBezierCurve3(
      a.clone().setLength(R*1.02),mid,b.clone().setLength(R*1.02));
    var pts=curve.getPoints(36),cols=new Float32Array(pts.length*3);
    var c1=new THREE.Color(0x2f9fd8),c2=new THREE.Color(0xbfeaff);
    pts.forEach(function(p,i){var c=c1.clone().lerp(c2,Math.sin(i/(pts.length-1)*Math.PI));
      cols[i*3]=c.r;cols[i*3+1]=c.g;cols[i*3+2]=c.b;});
    var geo=new THREE.BufferGeometry().setFromPoints(pts);
    geo.setAttribute("color",new THREE.BufferAttribute(cols,3));
    world.add(new THREE.Line(geo,new THREE.LineBasicMaterial(
      {vertexColors:true,transparent:true,opacity:.5})));
    var s=glowSprite("rgba(255,209,102,1)",.42);world.add(s);
    pulses.push({mesh:s,curve:curve,off:(li*.173)%1});
  });
  function refresh(){
    var cs=gameCities(),inf=0;
    cs.forEach(function(c,i){
      var ratio=c.pop?Math.min(1,(c.inf||0)/c.pop):0;
      var sick=(c.inf||0)>10;if(sick)inf++;
      var glow=glows[i],dot=markers[i];if(!glow)return;
      if(sick){
        glow.material.color.setHex(0xff4455);
        var s=1.15+Math.sqrt(ratio)*3.4;
        glow.scale.set(s,s,1);glow.material.opacity=.85;
        dot.material.color.setHex(0xff6677);
      }else if(c.closed){
        glow.material.color.setHex(0xffcc55);
        glow.scale.set(1,1,1);glow.material.opacity=.7;
        dot.material.color.setHex(0xffcc55);
      }else{
        glow.material.color.setHex(0xffbe5a);
        glow.scale.set(.85,.85,1);glow.material.opacity=.55;
        dot.material.color.setHex(0xffe9b0);
      }
      if(labels[i])labels[i].visible=DEFS[i][3]>=17||sick;
      rings[i].userData.on=sick;
      if(!sick)rings[i].material.opacity=0;
    });
    api.infected=inf;
  }
  refresh();setInterval(refresh,800);
  var aspectF=1,camZ=14.6;
  function applyCam(){var z=camZ*aspectF;
    camera.position.set(0,1.6*(z/14.6),z);camera.lookAt(0,0,0);}
  function resize(){var w=host.clientWidth||360,h=host.clientHeight||340;
    renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
    aspectF=camera.aspect<1?Math.pow(.98/camera.aspect,.8):1;applyCam();}
  resize();addEventListener("resize",resize);
  var drag=null,moved=0;
  renderer.domElement.addEventListener("pointerdown",function(e){
    drag={x:e.clientX,y:e.clientY,ry:world.rotation.y,rx:world.rotation.x};moved=0;});
  renderer.domElement.addEventListener("pointermove",function(e){if(!drag)return;
    var dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    moved=Math.max(moved,Math.abs(dx)+Math.abs(dy));
    world.rotation.y=drag.ry+dx*.009;
    world.rotation.x=Math.max(-.75,Math.min(.85,drag.rx+dy*.005));});
  renderer.domElement.addEventListener("pointerup",function(e){
    var wasDrag=moved>10;drag=null;if(wasDrag)return;
    var r=renderer.domElement.getBoundingClientRect();
    var nd=new THREE.Vector2(((e.clientX-r.left)/r.width)*2-1,
      -((e.clientY-r.top)/r.height)*2+1);
    var ray=new THREE.Raycaster();ray.setFromCamera(nd,camera);
    ray.params.Points={threshold:.4};
    var hit=ray.intersectObjects(markers)[0];
    if(!hit){ /* أقرب مدينة لشعاع اللمس ضمن حد */
      var best=null,bd=.55;
      markers.forEach(function(m){
        var wp=new THREE.Vector3();m.getWorldPosition(wp);
        var d=ray.ray.distanceToPoint(wp);
        if(d<bd&&wp.z>-1){bd=d;best=m;}});
      hit=best?{object:best}:null;
    }
    if(!hit)return;
    var id=hit.object.userData.id,c=gameCities()[id];
    info.textContent="📍 "+hit.object.userData.name+" ("+DEFS[id][6]+")"+
      (c&&c.inf>10?" — إصابات مرصودة في المحاكاة":" — لا إصابات مرصودة بعد")+
      (c&&c.closed?" · مغلقة احترازيًا":"");
    var cv=document.getElementById("map");
    if(cv){var cr=cv.getBoundingClientRect(),d=DEFS[id];
      cv.dispatchEvent(new MouseEvent("click",{bubbles:true,
        clientX:cr.left+cr.width*(d[1]/100),clientY:cr.top+cr.height*(d[2]/100)}));}
  });
  var on=true,visible=true;
  function setZoom(f){camZ=Math.max(9,Math.min(23,camZ*f));applyCam();}
  document.getElementById("virus3dZoomIn").addEventListener("click",function(){setZoom(.84);});
  document.getElementById("virus3dZoomOut").addEventListener("click",function(){setZoom(1.19);});
  document.getElementById("virus3dFull").addEventListener("click",function(){
    if(document.fullscreenElement)document.exitFullscreen();
    else if(wrap.requestFullscreen)wrap.requestFullscreen().catch(function(){});
    setTimeout(resize,350);});
  document.addEventListener("fullscreenchange",function(){setTimeout(resize,120);});
  document.getElementById("virus3dToggle").addEventListener("click",function(){
    on=!on;this.textContent=on?"إخفاء 3D":"إظهار 3D";
    this.setAttribute("aria-pressed",String(on));
    host.style.display=on?"block":"none";info.style.display=on?"block":"none";
    if(on)resize();});
  new IntersectionObserver(function(en){visible=en[0].isIntersecting;if(visible)resize();}).observe(wrap);
  function applyQuality(q){
    if(["auto","high","low"].indexOf(q)>=0)qualityMode=q;
    var dpr=devicePixelRatio||1;
    var target=qualityMode==="low"?Math.min(dpr,.75):
      qualityMode==="high"?Math.min(dpr,1.5):Math.min(dpr,1.2);
    if(Math.abs(renderer.getPixelRatio()-target)>.001){
      renderer.setPixelRatio(target);resize();}
    clouds.visible=qualityMode!=="low";
    stars.visible=qualityMode!=="low";
    pulses.forEach(function(p){p.mesh.visible=qualityMode!=="low";});
    api.quality=qualityMode;api.pixelRatio=renderer.getPixelRatio();
    api.shadows=false;api.particles=qualityMode!=="low";
    return api.quality;
  }
  window.__virusSetQuality=applyQuality;
  applyQuality(qualityMode);
  setInterval(function(){applyQuality(qualityMode);},700);
  var t0=performance.now();
  (function loop(now){
    requestAnimationFrame(loop);
    if(!on||!visible||document.hidden)return;
    var t=(now-t0)/1000;api.frames++;
    if(!reduced&&!drag)world.rotation.y+=.0013;
    if(!reduced)clouds.rotation.y+=.00045;
    rings.forEach(function(r,i){if(r.userData.on){
      var u=reduced?.6:((t*.5+i*.13)%1);
      r.scale.setScalar(.8+u*2.6);r.material.opacity=.9*(1-u);}});
    pulses.forEach(function(p){var u=reduced?.5:((t*.12+p.off)%1);
      p.mesh.position.copy(p.curve.getPoint(u));});
    renderer.render(scene,camera);api.ready=true;
  })(t0);
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
})();
