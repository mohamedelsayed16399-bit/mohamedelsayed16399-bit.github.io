/* عدّاد القلوب v41 أصول بيئة جاهزة CC0 (مبانٍ زخرفية وسيارات وأكشاك ومقاعد Kenney في env/) فوق v38 — كاميرا قريبة منخفضة وشخصيات متنوعة Meshy+Tripo وقلوب ناعمة، مدينة 160×160 بأحياء وشوارع ومحلات وحدائق وسكان متجولين بعدّادات قلوب،
   وشخصيات 3D حقيقية بمحرك Three.js (MIT).
   خامات PBR وHDRI من Poly Haven ومجسمات Kenney — كلها CC0 عبر ../shared3d/ (زر © أصول CC0).
   العمق يحسمه WebGL depth buffer، والمباني تصبح شفافة إذا وقفت الشخصية خلفها. */
(function(){
'use strict';
if(typeof THREE==='undefined')return;
var renderer;
try{
  renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
}catch(e){return;}
renderer.domElement.id='game3d';
renderer.domElement.style.cssText='position:fixed;inset:0;width:100%;height:100%;display:block;touch-action:none;z-index:0';
var cv2d=document.getElementById('game');
cv2d.parentNode.insertBefore(renderer.domElement,cv2d.nextSibling);
cv2d.style.opacity='0'; /* يبقى لاستقبال اللمس/العجلة فوق المشهد */
cv2d.style.zIndex='1';
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputEncoding=THREE.sRGBEncoding;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.12;

var scene=new THREE.Scene();
scene.fog=new THREE.Fog(0xa8d4ec,42,150);
if(window.Shared3D){Shared3D.env(scene,renderer,'day',0.55,false);Shared3D.credits();Shared3D.adaptive(renderer);}
var creditsBtn=document.getElementById('credits3d');
if(creditsBtn)creditsBtn.style.cssText='position:fixed;z-index:5;bottom:4px;left:50%;transform:translateX(-50%);min-height:20px;border-radius:999px;border:1px solid rgba(255,255,255,.45);background:rgba(8,12,24,.55);color:#fff;font-weight:700;font-size:10px;padding:1px 8px;opacity:.8';
var camera=new THREE.PerspectiveCamera(54,1,0.1,320);
var hemi=new THREE.HemisphereLight(0xcfeaff,0x6fae5e,0.95);scene.add(hemi);
var sun=new THREE.DirectionalLight(0xfff2d8,1.55);
sun.castShadow=true;
sun.shadow.mapSize.set(1024,1024);
sun.shadow.camera.left=-22;sun.shadow.camera.right=22;
sun.shadow.camera.top=22;sun.shadow.camera.bottom=-22;
sun.shadow.camera.far=160;sun.shadow.bias=-0.0006;
scene.add(sun);scene.add(sun.target);

function X(x){return x-20;} function Z(y){return y-20;}
function mat(c,rough,metal){return new THREE.MeshStandardMaterial({color:new THREE.Color(c),roughness:rough==null?0.85:rough,metalness:metal||0});}
var PM={};
function pmat(name,color,rx,ry){ if(!window.Shared3D) return mat(color==null?0xffffff:color,0.95);
  var k=name+rx+'x'+ry+String(color&&color.getHexString?color.getHexString():color);
  if(!PM[k]) PM[k]=Shared3D.mat(name,color==null?0xffffff:color,rx,ry); return PM[k]; }
function tint(c,f){ return new THREE.Color(c).lerp(new THREE.Color(0xffffff),f); }
function decorM(name,x,y,z,scale,ry,parent){ if(!window.Shared3D) return;
  Shared3D.model(name,function(g){g.position.set(x,y||0,z);g.scale.set(scale,scale,scale);g.rotation.y=ry||0;(parent||scene).add(g);}); }
/* v41 أصول بيئة جاهزة CC0 (Kenney City/Car/Coaster Kits) في env/ — إسنادها في env/CREDITS.txt
   وزر «© أصول CC0». تُركّب بدل الصناديق الإجرائية بعد حذفها من الجذر، بلا طبقة فوق طبقة. */
var ENV_CACHE={},ENV_Q={},envPlaced=0;
function envModel(name,cb){
  if(ENV_CACHE[name]){cb(ENV_CACHE[name].clone(true));return;}
  if(ENV_Q[name]){ENV_Q[name].push(cb);return;}
  ENV_Q[name]=[cb];
  if(!window.GLTFLoader){delete ENV_Q[name];return;}
  new GLTFLoader().load('env/'+name+'.glb',function(g){
    g.scene.traverse(function(o){if(o.isMesh){o.castShadow=true;o.receiveShadow=true;
      if(o.material)o.material.envMapIntensity=.55;}});
    ENV_CACHE[name]=g.scene;
    var q=ENV_Q[name]||[];delete ENV_Q[name];
    q.forEach(function(f){f(g.scene.clone(true));});
  },undefined,function(){delete ENV_Q[name];});
}
/* envFit: مجموعة ترجع فورًا وتُملأ عند التحميل؛ تُقاس الأبعاد الحقيقية وتُضبط على
   بصمة/ارتفاع مستهدفين مع سقف لتشويه المحاور، وقاعدة المجسم على الأرض تمامًا. */
function envFit(name,x,z,ry,tw,td,th,opts){
  opts=opts||{};
  var grp=new THREE.Group();grp.position.set(x,0,z);grp.rotation.y=ry||0;
  (opts.parent||scene).add(grp);
  envModel(name,function(g){
    var bb=new THREE.Box3().setFromObject(g);
    var size=new THREE.Vector3();bb.getSize(size);
    var ctr=new THREE.Vector3();bb.getCenter(ctr);
    var sx=tw/size.x,sz=(td||tw)/size.z;
    var sy=th?th/size.y:(sx+sz)/2;
    var base=(sx+sz)/2;
    sy=Math.max(base*0.72,Math.min(base*1.5,sy)); /* لا مطّ قبيح ولا قزم */
    g.scale.set(sx,sy,sz);
    g.position.set(-ctr.x*sx,-bb.min.y*sy,-ctr.z*sz);
    var mats=[];
    if(opts.noShadow)g.traverse(function(o){if(o.isMesh)o.castShadow=false;});
    if(opts.cloneMats)g.traverse(function(o){if(o.isMesh){o.material=o.material.clone();
      o.material.transparent=true;mats.push(o.material);}});
    grp.add(g);envPlaced++;
    if(opts.onReady)opts.onReady(size.y*sy,mats,grp);
  });
  return grp;
}
var signTexCache={};
function signSprite(sign,roof){
  if(!signTexCache[sign])signTexCache[sign]=canvasTex(512,112,function(g,W,H){
    g.fillStyle=roof||'#b3402a';
    g.beginPath();if(g.roundRect)g.roundRect(6,10,W-12,H-20,26);else g.rect(6,10,W-12,H-20);g.fill();
    g.strokeStyle='#ffd166';g.lineWidth=7;g.stroke();
    g.fillStyle='#ffffff';g.font='900 52px "Noto Sans Arabic",Tahoma';
    g.textAlign='center';g.textBaseline='middle';g.fillText(sign,W/2,H/2+2);
  });
  var sp=new THREE.Sprite(new THREE.SpriteMaterial({map:signTexCache[sign],transparent:true,depthWrite:false}));
  sp.scale.set(4.4,0.96,1);return sp;
}
function box(w,h,d,c,x,y,z,parent){
  var m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),typeof c==='object'?c:mat(c));
  m.position.set(x||0,y||0,z||0);m.castShadow=true;m.receiveShadow=true;
  (parent||scene).add(m);return m;
}
function cyl(rt,rb,h,c,x,y,z,parent,seg){
  var m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,seg||18),typeof c==='object'?c:mat(c));
  m.position.set(x||0,y||0,z||0);m.castShadow=true;m.receiveShadow=true;
  (parent||scene).add(m);return m;
}
function sph(r,c,x,y,z,parent){
  var m=new THREE.Mesh(new THREE.SphereGeometry(r,22,16),typeof c==='object'?c:mat(c,0.7));
  m.position.set(x||0,y||0,z||0);m.castShadow=true;m.receiveShadow=true;
  (parent||scene).add(m);return m;
}
function canvasTex(w,h,draw){
  var c=document.createElement('canvas');c.width=w;c.height=h;
  draw(c.getContext('2d'),w,h);
  var t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=4;return t;
}

/* ---------- الأرض: مدينة 160×160 — أحياء وشوارع وحدائق وساحات ---------- */
var CITY_MIN3=-60,CITY_MAX3=100;
var AVENUES=[-52,-36,-20,-4,12,28,44,60,76,92];
var DISTRICTS=['حي النور','حي الياسمين','حي الورد','حي النجوم','حي السلام','حي الأمل',
  'حي البحر','حي الشمس','حي القمر','حي الربيع','حي الصفا','حي المروة','وسط البلد','حي الحديقة'];
function districtName(x,y){
  if(x>=-6&&x<=46&&y>=-6&&y<=46)return 'وسط البلد';
  var ix=x<20?0:1,iy=y<20?0:1;
  var ring=Math.max(Math.abs(x-20),Math.abs(y-20))>52?4:0;
  return DISTRICTS[(iy*2+ix+ring+((Math.abs(x+y)/32)|0))%DISTRICTS.length];
}
var PARK_BLOCKS={};
var groundTex=canvasTex(2048,2048,function(g,W,H){
  var s=W/160;
  function px(x){return (x+60)*s;} function py(y){return (y+60)*s;}
  g.fillStyle='#4e9e45';g.fillRect(0,0,W,H);
  /* تدرجات أحياء: كل منطقة بلون أرضية مختلف قليلًا */
  var tints=['#55a84b','#478f3e','#63b455','#3f8438','#52a047','#5cab4f'];
  for(var bx=-60;bx<100;bx+=16)for(var by=-60;by<100;by+=16){
    g.fillStyle=tints[Math.abs(((bx+60)/16)*3+((by+60)/16)*7)%tints.length];
    g.fillRect(px(bx),py(by),16*s,16*s);
  }
  /* بلوكات: رصيف فاتح حول كل بلوك سكني/تجاري */
  var edges=[-60].concat(AVENUES.map(function(a){return a-1.7;})).concat([100]);
  var edges2=[-60].concat(AVENUES.map(function(a){return a+1.7;})).concat([100]);
  for(var i=0;i<edges.length-1;i++)for(var j=0;j<edges.length-1;j++){
    var x0=edges2[i],x1=edges[i+1],y0=edges2[j],y1=edges[j+1];
    if(x1-x0<4||y1-y0<4)continue;
    var park=((i*7+j*13)%9===4)&&!(x0>-8&&x0<44&&y0>-8&&y0<44);
    if(park)PARK_BLOCKS[i+','+j]={x0:x0,x1:x1,y0:y0,y1:y1};
    g.fillStyle=park?'#3f8f3a':'#d9b98a';
    g.fillRect(px(x0),py(y0),(x1-x0)*s,(y1-y0)*s);
    g.fillStyle=park?'#4da344':'#cda978';
    g.fillRect(px(x0+0.7),py(y0+0.7),(x1-x0-1.4)*s,(y1-y0-1.4)*s);
    if(park){ /* ممرات الحديقة */
      g.fillStyle='#f2e2bd';
      g.fillRect(px((x0+x1)/2-0.8),py(y0),1.6*s,(y1-y0)*s);
      g.fillRect(px(x0),py((y0+y1)/2-0.8),(x1-x0)*s,1.6*s);
    }
  }
  /* شوارع رئيسية أسفلتية بخطوط وسط وأرصفة */
  AVENUES.forEach(function(a){
    g.fillStyle='#cbbfa5';g.fillRect(px(a-2.1),0,4.2*s,H);g.fillRect(0,py(a-2.1),W,4.2*s);
    g.fillStyle='#4a5568';g.fillRect(px(a-1.7),0,3.4*s,H);g.fillRect(0,py(a-1.7),W,3.4*s);
    g.fillStyle='#ffd166';
    for(var d=-60;d<100;d+=4){g.fillRect(px(a-0.14),py(d),0.28*s,2*s);g.fillRect(px(d),py(a-0.14),2*s,0.28*s);}
  });
  /* ممرات عبور عند التقاطعات */
  g.fillStyle='rgba(255,255,255,.85)';
  AVENUES.forEach(function(a){AVENUES.forEach(function(b){
    for(var k=-1;k<=1;k++){
      g.fillRect(px(a+k*0.9-0.3),py(b-2.5),0.6*s,0.8*s);
      g.fillRect(px(a-2.5),py(b+k*0.9-0.3),0.8*s,0.6*s);
    }});});
  /* بلاطات وسط البلد الأصلية */
  for(var x=0;x<40;x++)for(var y=0;y<40;y++){
    var dc=Math.hypot(x+.5-20,y+.5-20),col;
    if(dc<4.6)col=(x+y)%2?'#f2d8b3':'#eac79b';
    else if((x>=19&&x<=20)||(y>=19&&y<=20))col=(x+y)%2?'#f6e3bb':'#eed3a1';
    else if(x>=13&&x<=27&&y>=13&&y<=27)col=(x+y)%2?'#4da344':'#438f3a';
    else if(x>=27&&y<=11)col=(x+y)%2?'#f7e7c3':'#f1d9a8';
    else col=(x+y)%2?'#63b455':'#55a84b';
    g.fillStyle=col;g.fillRect(px(x),py(y),s+1,s+1);
  }
  g.fillStyle='rgba(255,255,255,.5)';
  for(var k=0;k<40;k+=2){g.fillRect(px(19.85),py(k),0.3*s,1.1*s);g.fillRect(px(k),py(19.85),1.1*s,0.3*s);}
});
var ground=new THREE.Mesh(new THREE.PlaneGeometry(160,160),
  new THREE.MeshStandardMaterial({map:groundTex,roughness:1}));
ground.rotation.x=-Math.PI/2;ground.position.y=-0.02;ground.receiveShadow=true;scene.add(ground);
(function(){
  function flat(w,d,material,x,y,z){var m=new THREE.Mesh(new THREE.PlaneGeometry(w,d),material);
    m.rotation.x=-Math.PI/2;m.position.set(x,y,z);m.receiveShadow=true;scene.add(m);return m;}
  [[-4.1,-4.1],[4.1,-4.1],[-4.1,4.1],[4.1,4.1]].forEach(function(q){
    flat(5.8,5.8,pmat('grass',0xffffff,7,7),q[0],0.008,q[1]);});
  flat(2,40,pmat('asphalt',0xffffff,1,16),0,0.014,0);
  flat(40,2,pmat('asphalt',0xffffff,16,1),0,0.015,0);
  [-1.3,1.3].forEach(function(o){
    flat(0.55,40,pmat('pavement',0xffffff,0.4,14),o,0.017,0);
    flat(40,0.55,pmat('pavement',0xffffff,14,0.4),0,0.018,o);});
  var plaza=new THREE.Mesh(new THREE.CircleGeometry(4.6,40),pmat('cobble',0xf6e7c8,6,6));
  plaza.rotation.x=-Math.PI/2;plaza.position.y=0.022;plaza.receiveShadow=true;scene.add(plaza);
})();

/* ---------- واجهة مبنى بخامة مرسومة: نوافذ وباب ولافتة ---------- */
function facadeTex(b){
  return canvasTex(512,512,function(g,W,H){
    /* واجهة مصرية غنية: حجر/طوب، شيش أخضر، بلكونات بسور وغسيل، تكييف، مظلة مخططة */
    var seed=0;for(var i=0;i<(b.sign||'').length;i++)seed+=b.sign.charCodeAt(i)*(i+3);
    function rnd(){seed=(seed*16807)%2147483647;return seed/2147483647;}
    g.fillStyle=b.wall;g.fillRect(0,0,W,H);
    /* نسيج طوب/حجر خفيف */
    g.strokeStyle='rgba(90,50,25,.16)';g.lineWidth=2;
    for(var y=0;y<H;y+=26){g.beginPath();g.moveTo(0,y);g.lineTo(W,y);g.stroke();
      for(var x=((y/26)%2)*34;x<W;x+=68){g.beginPath();g.moveTo(x,y);g.lineTo(x,y+26);g.stroke();}}
    /* كورنيش علوي وقاعدة حجرية */
    g.fillStyle=b.roof;g.fillRect(0,0,W,20);
    g.fillStyle='rgba(255,255,255,.35)';g.fillRect(0,20,W,6);
    g.fillStyle='#8a6a4a';g.fillRect(0,H-46,W,46);
    g.fillStyle='rgba(0,0,0,.18)';g.fillRect(0,H-46,W,6);
    var cols=Math.max(2,Math.round(b.w)),rows=2;
    var shutter=['#1f7a5c','#0f766e','#2563eb','#b45309'][seed%4];
    for(var r=0;r<rows;r++)for(var c=0;c<cols;c++){
      if(r===rows-1&&c===Math.floor(cols/2))continue;
      var wx=30+c*(W-60)/cols,wy=64+r*118,ww=(W-60)/cols-26,wh=86;
      /* شيش جانبي */
      g.fillStyle=shutter;
      g.fillRect(wx-16,wy-4,13,wh+8);g.fillRect(wx+ww+3,wy-4,13,wh+8);
      g.fillStyle='rgba(0,0,0,.25)';
      for(var sl=0;sl<6;sl++){g.fillRect(wx-16,wy+6+sl*14,13,3);g.fillRect(wx+ww+3,wy+6+sl*14,13,3);}
      /* إطار وزجاج أزرق عميق بستارة */
      g.fillStyle='#fff7ea';g.fillRect(wx-5,wy-5,ww+10,wh+10);
      var grad=g.createLinearGradient(wx,wy,wx+ww,wy+wh);
      grad.addColorStop(0,'#bfe6ff');grad.addColorStop(.5,'#4aa3d8');grad.addColorStop(1,'#1d6fa8');
      g.fillStyle=grad;g.fillRect(wx,wy,ww,wh);
      g.fillStyle='rgba(255,244,214,.85)';
      g.beginPath();g.moveTo(wx,wy);g.lineTo(wx+ww*.34,wy);g.lineTo(wx+ww*.18,wy+wh);g.lineTo(wx,wy+wh);g.fill();
      g.beginPath();g.moveTo(wx+ww,wy);g.lineTo(wx+ww*.66,wy);g.lineTo(wx+ww*.82,wy+wh);g.lineTo(wx+ww,wy+wh);g.fill();
      g.fillStyle='#fff7ea';g.fillRect(wx+ww/2-3,wy,6,wh);
      /* بلكونة بسور حديد وزرع أو غسيل */
      if(r===0&&rnd()<0.85){
        g.fillStyle='#6b4a2f';g.fillRect(wx-12,wy+wh+16,ww+24,9);
        g.strokeStyle='#334155';g.lineWidth=3;
        for(var bar=0;bar<=6;bar++){g.beginPath();g.moveTo(wx-10+bar*(ww+20)/6,wy+wh-6);g.lineTo(wx-10+bar*(ww+20)/6,wy+wh+16);g.stroke();}
        g.beginPath();g.moveTo(wx-12,wy+wh-6);g.lineTo(wx+ww+12,wy+wh-6);g.stroke();
        if(rnd()<0.55){ /* غسيل ملون */
          var lc=['#e63946','#ffd166','#2a9d8f','#4361ee','#ff8fa3'];
          for(var cl=0;cl<3;cl++){g.fillStyle=lc[(seed+cl)%5];
            g.fillRect(wx+4+cl*(ww-8)/3,wy+wh-4,(ww-16)/3,22);}
        }else{ /* أصص زرع */
          for(var f=0;f<4;f++){g.fillStyle='#2e8b57';g.beginPath();
            g.arc(wx+8+f*(ww-16)/3,wy+wh+8,8,0,7);g.fill();
            g.fillStyle='#e63946';g.beginPath();g.arc(wx+8+f*(ww-16)/3,wy+wh+4,3.4,0,7);g.fill();}
        }
      }
      /* وحدة تكييف */
      if(rnd()<0.5){g.fillStyle='#e5e7eb';g.fillRect(wx+ww-26,wy+wh+26,30,20);
        g.strokeStyle='#9ca3af';g.lineWidth=2;g.strokeRect(wx+ww-26,wy+wh+26,30,20);
        g.beginPath();g.arc(wx+ww-11,wy+wh+36,6,0,7);g.stroke();}
    }
    /* باب خشبي مقوس + مظلة مخططة فوقه */
    var dw=92,dh=224,dx=W/2-dw/2,dy=H-dh;
    for(var st=0;st<6;st++){g.fillStyle=st%2?'#fff7ea':b.roof;
      g.beginPath();g.moveTo(dx-26+st*(dw+52)/6,dy-34);g.lineTo(dx-26+(st+1)*(dw+52)/6,dy-34);
      g.lineTo(dx-18+(st+1)*(dw+36)/6,dy-6);g.lineTo(dx-18+st*(dw+36)/6,dy-6);g.fill();}
    g.fillStyle='#fff7ea';g.fillRect(dx-8,dy-8,dw+16,dh+8);
    g.fillStyle='#7c4a21';g.fillRect(dx,dy,dw,dh);
    g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=3;
    for(var pl=1;pl<4;pl++){g.beginPath();g.moveTo(dx+pl*dw/4,dy);g.lineTo(dx+pl*dw/4,dy+dh);g.stroke();}
    g.fillStyle='rgba(255,255,255,.16)';g.fillRect(dx+8,dy+10,dw-16,54);
    g.fillStyle='#ffd166';g.beginPath();g.arc(dx+dw-16,dy+dh/2+14,8,0,7);g.fill();
    /* لافتة ملونة */
    var tw=310;g.fillStyle=b.roof;
    g.beginPath();if(g.roundRect)g.roundRect(W/2-tw/2,24,tw,46,14);else g.rect(W/2-tw/2,24,tw,46);g.fill();
    g.strokeStyle='#ffd166';g.lineWidth=4;g.stroke();
    g.fillStyle='#ffffff';g.font='900 32px "Noto Sans Arabic",Tahoma';
    g.textAlign='center';g.textBaseline='middle';g.fillText(b.sign,W/2,48);
  });
}
var buildingMeshes=[];
var facadeCache={};
function facadeMat(b){
  var k=b.wall+'|'+b.roof+'|'+b.sign;
  if(!facadeCache[k])facadeCache[k]=new THREE.MeshStandardMaterial({map:facadeTex(b),roughness:0.9,transparent:true});
  return facadeCache[k].clone();
}
var ENV_SHOPS=['city/building-a','city/building-b','city/building-c','city/building-d','city/building-e','city/building-h'];
var ENV_TALL=['city/building-f','city/building-g','city/building-skyscraper-a'];
var ENV_HOMES=['suburb/building-type-a','suburb/building-type-b','suburb/building-type-c'];
function makeBuilding(b,decorative){
  var h=b.h*1.75,w=b.w,d=b.d;
  if(decorative){
    /* v41: مبنى Kenney جاهز بواجهة محل/بيت حقيقية بدل الصندوق الباستيل،
       بلافتة عربية فوقه وتلاشي كاميرا كالمباني الأساسية. */
    var seed=Math.abs(Math.round(b.x*7+b.y*13));
    var isHome=/^(عمارة|بيت)/.test(b.sign||'');
    var variant=isHome?ENV_HOMES[seed%ENV_HOMES.length]
      :(h>7.6?ENV_TALL[seed%ENV_TALL.length]:ENV_SHOPS[seed%ENV_SHOPS.length]);
    var rec={grp:null,b:b,hgt:h,mats:[],decorative:true,_op:1};
    rec.grp=envFit(variant,X(b.x+b.w/2),Z(b.y+b.d/2),0,w,d,h,{cloneMats:true,noShadow:true,
      onReady:function(actualH,mats,grp){
        rec.hgt=actualH;rec.mats=mats;
        var sp=signSprite(b.sign,b.roof);sp.position.y=actualH+0.62;grp.add(sp);rec.sign=sp;
      }});
    buildingMeshes.push(rec);return rec;
  }
  var grp=new THREE.Group();
  var sideMat=facadeMat(b);
  var plainMat=pmat('plaster',tint(b.wall,0.08),2,2).clone();plainMat.transparent=true;
  var roofMat=pmat('roof',tint(b.roof,0.12),3,3).clone();roofMat.transparent=true;
  var body=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),
    [sideMat,plainMat,roofMat,plainMat,sideMat,plainMat]);
  body.position.y=h/2;body.castShadow=true;body.receiveShadow=true;grp.add(body);
  /* سطح مائل */
  var roof=new THREE.Mesh(new THREE.ConeGeometry(Math.max(w,d)*0.64,h*0.27,4),roofMat);
  roof.position.y=h+h*0.135;roof.rotation.y=Math.PI/4;
  roof.scale.set(w/Math.max(w,d),1,d/Math.max(w,d));
  roof.castShadow=true;grp.add(roof);
  var aw=null;
  if(true){
    aw=box(w*0.42,0.09,0.85,mat(b.roof,0.7),0,Math.max(2.4,h*0.44),d/2+0.42,grp);
    aw.rotation.x=0.38;aw.material.transparent=true;
    box(w*0.34,0.12,0.7,mat('#e8dcc4'),0,0.06,d/2+0.35,grp);
    box(0.42,0.9,0.42,mat('#b08968'),w*0.3,h+h*0.18,-d*0.22,grp);
  }
  grp.position.set(X(b.x+b.w/2),0,Z(b.y+b.d/2));
  scene.add(grp);
  var rec={grp:grp,b:b,hgt:h,mats:[sideMat,plainMat,roofMat,aw.material],decorative:false,_op:1};
  buildingMeshes.push(rec);return rec;
}
BUILDINGS.forEach(function(b){makeBuilding(b,false);});
/* أحياء المدينة الكبيرة: بلوكات سكنية وتجارية وحدائق حول وسط البلد */
var SHOP_SIGNS=['مخبز النور','مقهى الياسمين','محل الورد','صيدلية الشفاء','مطعم الحارة','محل عصير',
  'مكتبة المعرفة','محل حلويات','سوبر ماركت السلام','محل هدايا','صالون الأناقة','ورشة النجار',
  'محل ألعاب','مطعم البحر','كافيه النجوم','محل ملابس','مخبز البلد','محل عطور','مكتبة الأطفال',
  'محل خضار','حلويات الشرق','محل أدوات','مقهى الحديقة','محل زهور'];
var HOME_SIGNS=['عمارة النور','بيت الياسمين','عمارة الورد','بيت السلام','عمارة الأمل','بيت الشمس',
  'عمارة القمر','بيت الربيع','عمارة الصفا','بيت المروة','عمارة الحديقة','بيت النجوم'];
(function(){
  var walls=['#e8b06a','#e5989b','#7fb5b5','#a7c957','#f2cc8f','#c77d5a','#81b29a','#e07a5f','#f4d35e','#90be6d'];
  var roofs=['#b3402a','#0f766e','#6d28d9','#9d174d','#1d6fa8','#b45309','#386641','#7c2d12'];
  var seed=1234567;function rnd(){seed=(seed*16807)%2147483647;return seed/2147483647;}
  var placed=0;
  /* مبانٍ إضافية داخل وسط البلد في الفراغات، بلا سدّ أبواب أو أدلة */
  var inner=[
    {x:11,y:3,w:5,d:4,h:2.6,sign:'مخبز الحي'},{x:22,y:2.5,w:5,d:4,h:2.8,sign:'عيادة الحي'},
    {x:2,y:14,w:4.5,d:4,h:2.6,sign:'محل عصير'},{x:26.5,y:15,w:4.5,d:4,h:2.6,sign:'أدوات مدرسية'},
    {x:33,y:21,w:4.5,d:4,h:2.6,sign:'محل هدايا'},{x:4,y:33,w:5,d:4,h:2.6,sign:'محل ألعاب'},
    {x:24,y:33,w:5,d:4,h:2.8,sign:'مطعم الحي'},{x:11,y:10,w:4,d:3.5,h:2.4,sign:'مكتبة الأطفال'}];
  inner.forEach(function(b,i){
    b.wall=walls[i%walls.length];b.roof=roofs[(i*3)%roofs.length];
    makeBuilding(b,true);placed++;
  });
  /* بلوكات الأحياء بين الشوارع الرئيسية */
  var edges=[-60].concat(AVENUES.map(function(a){return a-1.7;})).concat([100]);
  var edges2=[-60].concat(AVENUES.map(function(a){return a+1.7;})).concat([100]);
  for(var i=0;i<edges.length-1;i++)for(var j=0;j<edges.length-1;j++){
    var x0=edges2[i],x1=edges[i+1],y0=edges2[j],y1=edges[j+1];
    if(x1-x0<6||y1-y0<6)continue;
    if(PARK_BLOCKS[i+','+j])continue; /* حديقة حي */
    var cx=(x0+x1)/2,cy=(y0+y1)/2;
    if(cx>-4&&cx<44&&cy>-4&&cy<44)continue; /* وسط البلد له مبانيه */
    var bw=x1-x0,bd=y1-y0;
    var slots=(bw>10&&bd>10)?[[0.27,0.27],[0.73,0.27],[0.27,0.73],[0.73,0.73]]
                             :[[0.5,0.5]];
    slots.forEach(function(sl,si){
      if(slots.length===4&&rnd()<0.2)return; /* فناء/ساحة صغيرة بين المباني */
      var w=Math.min(8.6,bw*0.46)*(0.88+rnd()*0.24);
      var d=Math.min(8.2,bd*0.46)*(0.88+rnd()*0.24);
      var x=x0+bw*sl[0]-w/2,y=y0+bd*sl[1]-d/2;
      var distC=Math.hypot(cx-20,cy-20);
      var h=distC<34?3+rnd()*3.2:2.1+rnd()*2.4; /* أطول قرب الوسط */
      var shop=rnd()<0.45;
      var combo=placed%36;
      makeBuilding({x:x,y:y,w:w,d:d,h:h,
        wall:walls[combo%walls.length],roof:roofs[(combo*3+1)%roofs.length],
        sign:shop?SHOP_SIGNS[combo%SHOP_SIGNS.length]:HOME_SIGNS[combo%HOME_SIGNS.length]},true);
      placed++;
    });
  }
  window.__heartCityBuildings=placed;
})();

/* ---------- طبيعة وديكور ---------- */
var treeKinds=['pine','tree','palm','tree'],treeN=0;
var nearCamProps=[];var pickerMode=false; /* ديكور يلزق في الكاميرا فيحجب الشاشة — يختفي حتى تبتعد */
function makeTree(x,y,s){
  var g=new THREE.Group();
  if(window.Shared3D){decorM(treeKinds[treeN++%treeKinds.length],0,0,0,2.3,(x*7+y*13)%6.28,g);
    g.position.set(X(x),0,Z(y));g.scale.setScalar(s);scene.add(g);return g;}
  cyl(0.14*s,0.2*s,1.1*s,mat('#8a5a33',1),0,0.55*s,0,g,10);
  sph(0.78*s,mat('#3f9e4d',0.95),0,1.65*s,0,g);
  sph(0.68*s,mat('#4cb25c',0.95),0.55*s,1.35*s,0.25*s,g);
  sph(0.6*s,mat('#358544',0.95),-0.55*s,1.45*s,-0.2*s,g);
  for(var i=0;i<5;i++)sph(0.09*s,mat('#eba9bd',0.6),
    Math.sin(i*2.4)*0.8*s,(1.5+((i*37)%40)/60)*s,Math.cos(i*2.4)*0.8*s,g);
  g.position.set(X(x),0,Z(y));scene.add(g);return g;
}
TREES.forEach(function(t){nearCamProps.push({g:makeTree(t.x,t.y,t.s*0.82),x:X(t.x),z:Z(t.y),r:3.6});});
/* أشجار ومصابيح وسياج وزهور ومقاعد عبر المدينة كلها (instanced لخفة الموبايل) */
var lampHeads=[];
var propSeed=987654;function prnd(){propSeed=(propSeed*16807)%2147483647;return propSeed/2147483647;}
function instanced(geo,material,list,shadow){
  var im=new THREE.InstancedMesh(geo,material,list.length);
  var m4=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),v=new THREE.Vector3(),sc=new THREE.Vector3();
  list.forEach(function(it,i){
    e.set(it.rx||0,it.ry||0,it.rz||0);q.setFromEuler(e);
    v.set(it.x,it.y,it.z);sc.set(it.sx||it.s||1,it.sy||it.s||1,it.sz||it.s||1);
    m4.compose(v,q,sc);im.setMatrixAt(i,m4);
    if(it.c)im.setColorAt(i,new THREE.Color(it.c));
  });
  im.instanceMatrix.needsUpdate=true;
  if(im.instanceColor)im.instanceColor.needsUpdate=true;
  im.castShadow=!!shadow;im.receiveShadow=true;scene.add(im);return im;
}
(function(){
  var trunks=[],canopies=[],canopies2=[],poles=[],heads=[],hedges=[],flowers=[],benchSpots=[];
  var leafCols=['#3f9e4d','#4cb25c','#358544','#57b368','#2e8b57'];
  function tree(x,y,s){
    trunks.push({x:X(x),y:0.55*s,z:Z(y),s:s});
    canopies.push({x:X(x),y:1.75*s,z:Z(y),s:s,c:leafCols[(Math.abs(x*7+y*13)|0)%leafCols.length]});
    canopies2.push({x:X(x)+0.55*s,y:1.4*s,z:Z(y)+0.25*s,s:s*0.82,c:leafCols[(Math.abs(x*3+y*11)|0)%leafCols.length]});
  }
  function lamp(x,y){poles.push({x:X(x),y:1.15,z:Z(y)});heads.push({x:X(x),y:2.42,z:Z(y)});}
  function bench(x,y,ry){benchSpots.push([X(x),Z(y),ry]);}
  /* على جوانب الشوارع الرئيسية */
  AVENUES.forEach(function(a){
    for(var d=-56;d<=96;d+=11){
      if(prnd()<0.62)tree(a-2.6,d+prnd()*3,0.95+prnd()*0.55);
      if(prnd()<0.62)tree(d+prnd()*3,a+2.6,0.95+prnd()*0.55);
      if(prnd()<0.45)lamp(a+2.4,d+4);
      if(prnd()<0.45)lamp(d+4,a-2.4);
    }
  });
  /* حدائق الأحياء: أشجار وزهور ومقاعد وسياج */
  Object.keys(PARK_BLOCKS).forEach(function(k){
    var b=PARK_BLOCKS[k],cx=(b.x0+b.x1)/2,cy=(b.y0+b.y1)/2;
    for(var t=0;t<10;t++)tree(b.x0+1.5+prnd()*(b.x1-b.x0-3),b.y0+1.5+prnd()*(b.y1-b.y0-3),1+prnd()*0.7);
    for(var f=0;f<26;f++)flowers.push({x:X(b.x0+1+prnd()*(b.x1-b.x0-2)),y:0.22,z:Z(b.y0+1+prnd()*(b.y1-b.y0-2)),
      s:0.8+prnd()*0.7,c:['#d96a8b','#ffd166','#c77dff','#ff8fa3','#ffffff'][f%5]});
    bench(cx-2,cy-2,0.6);bench(cx+2,cy+2,-2.2);bench(cx-2,cy+2,2.4);bench(cx+2,cy-2,-0.8);
    lamp(cx-3,cy);lamp(cx+3,cy);lamp(cx,cy-3);lamp(cx,cy+3);
    for(var hd=0;hd<8;hd++){
      hedges.push({x:X(b.x0+1+hd*(b.x1-b.x0-2)/7),y:0.35,z:Z(b.y0+0.6),sx:1.5,sy:0.7,sz:0.6});
      hedges.push({x:X(b.x0+1+hd*(b.x1-b.x0-2)/7),y:0.35,z:Z(b.y1-0.6),sx:1.5,sy:0.7,sz:0.6});
    }
  });
  /* أشجار وسياج داخل بلوكات الأحياء حتى لا تبدو الساحات فارغة */
  function inBuilding(x,y){for(var i=0;i<buildingMeshes.length;i++){var b=buildingMeshes[i].b;
    if(x>b.x-0.7&&x<b.x+b.w+0.7&&y>b.y-0.7&&y<b.y+b.d+0.7)return true;}return false;}
  function onAvenue(x,y){for(var i=0;i<AVENUES.length;i++)
    if(Math.abs(x-AVENUES[i])<2.4||Math.abs(y-AVENUES[i])<2.4)return true;return false;}
  for(var bt=0;bt<420&&trunks.length<520;bt++){
    var bx=-57+prnd()*154,by=-57+prnd()*154;
    if(inBuilding(bx,by)||onAvenue(bx,by))continue;
    if(bx>12&&bx<28&&by>12&&by<28)continue; /* حديقة الوسط */
    tree(bx,by,0.9+prnd()*0.6);
    if(prnd()<0.55)hedges.push({x:X(bx+1.2),y:0.35,z:Z(by),sx:1.6,sy:0.7,sz:0.6,ry:prnd()*3.14});
    if(prnd()<0.4)flowers.push({x:X(bx-1),y:0.22,z:Z(by+1),s:0.9,
      c:['#d96a8b','#ffd166','#c77dff','#ff8fa3'][bt%4]});
  }
  /* زهور ومقاعد إضافية في وسط البلد */
  for(var f2=0;f2<90;f2++)flowers.push({x:X(2+prnd()*36),y:0.22,z:Z(2+prnd()*36),
    s:0.8+prnd()*0.6,c:['#d96a8b','#ffd166','#c77dff','#ff8fa3'][f2%4]});
  instanced(new THREE.CylinderGeometry(0.14,0.2,1.1,8),mat('#8a5a33',1),trunks,true);
  instanced(new THREE.SphereGeometry(0.85,8,6),mat('#ffffff',0.95),canopies,true);
  instanced(new THREE.SphereGeometry(0.68,8,6),mat('#ffffff',0.95),canopies2,false);
  instanced(new THREE.CylinderGeometry(0.06,0.09,2.3,8),mat('#45546e',0.6,0.4),poles,false);
  var headMat=new THREE.MeshStandardMaterial({color:0xfff3c4,emissive:0xffd98a,emissiveIntensity:0.2,roughness:0.4});
  instanced(new THREE.SphereGeometry(0.21,8,6),headMat,heads,false);
  lampHeads.push(headMat);
  instanced(new THREE.BoxGeometry(1,1,1),mat('#2e7d32',0.95),hedges,false);
  instanced(new THREE.SphereGeometry(0.13,6,5),mat('#ffffff',0.6),flowers,false);
  benchSpots.forEach(function(bs){envFit('coaster/bench',bs[0],bs[1],bs[2],1.9,1.15,0.95);});
  window.__heartCityProps={trees:trunks.length,lamps:poles.length,flowers:flowers.length,benches:benchSpots.length};
})();
/* أكشاك سوق في الأحياء */
(function(){
  var cols=['#d96a8b','#5aa79b','#e0aa4e','#8577c9','#d99a55','#6fa8c9'];
  var spots=[];
  AVENUES.forEach(function(a){for(var d=-44;d<=88;d+=16){
    if(prnd()<0.55)spots.push([a+3.4,d+prnd()*6]);
    if(prnd()<0.55)spots.push([d+prnd()*6,a-3.4]);
  }});
  spots.slice(0,44).forEach(function(sp,i){
    if(sp[0]>0&&sp[0]<40&&sp[1]>0&&sp[1]<40)return;
    /* v41: كشك سوق Kenney جاهز (طعام/مشروبات) بدل صندوق بمظلة مرسومة */
    envFit(i%2?'coaster/stall-drinks':'coaster/stall-food',X(sp[0]),Z(sp[1]),(i%4)*Math.PI/2,2.1,2.4,2.4);
  });
})();
/* لافتات أسماء الأحياء عند التقاطعات */
(function(){
  var spots=[[-36,-36],[-4,-36],[28,-36],[60,-36],[-36,-4],[60,-4],[-36,28],[60,28],
             [-4,60],[28,60],[60,60],[-36,60],[76,-4],[76,44],[-52,44],[44,-52]];
  spots.forEach(function(sp){
    var name=districtName(sp[0],sp[1]);
    var tex=canvasTex(512,128,function(g,W,H){
      g.fillStyle='#26324a';g.beginPath();
      if(g.roundRect)g.roundRect(6,14,W-12,H-28,36);else g.rect(6,14,W-12,H-28);g.fill();
      g.strokeStyle='#ffd166';g.lineWidth=8;g.stroke();
      g.fillStyle='#ffffff';g.font='900 56px "Noto Sans Arabic",Tahoma';
      g.textAlign='center';g.textBaseline='middle';g.fillText(name,W/2,H/2+2);
    });
    var g2=new THREE.Group();
    cyl(0.07,0.09,2.6,mat('#45546e',0.6,0.4),0,1.3,0,g2,8);
    var board=new THREE.Mesh(new THREE.BoxGeometry(3.4,0.85,0.12),
      [mat('#26324a'),mat('#26324a'),mat('#26324a'),mat('#26324a'),
       new THREE.MeshStandardMaterial({map:tex,roughness:0.8}),
       new THREE.MeshStandardMaterial({map:tex,roughness:0.8})]);
    board.position.y=2.9;board.castShadow=true;g2.add(board);
    g2.position.set(X(sp[0]+2.6),0,Z(sp[1]+2.6));g2.rotation.y=0.6;scene.add(g2);
  });
})();
LAMPS.forEach(function(l){
  var g=new THREE.Group();
  cyl(0.06,0.09,2.3,mat('#45546e',0.6,0.4),0,1.15,0,g,10);
  var head=sph(0.21,new THREE.MeshStandardMaterial({color:0xfff3c4,emissive:0xffd98a,emissiveIntensity:0.15,roughness:0.4}),0,2.42,0,g);
  lampHeads.push(head.material);
  g.position.set(X(l.x),0,Z(l.y));scene.add(g);
  nearCamProps.push({g:g,x:X(l.x),z:Z(l.y),r:2.6});
});
BENCHES.forEach(function(bn){
  var g=envFit('coaster/bench',X(bn.x),Z(bn.y),(bn.x+bn.y)%3,1.9,1.15,0.95);
  nearCamProps.push({g:g,x:X(bn.x),z:Z(bn.y),r:3.0});
});
STALLS.forEach(function(st,i){
  var g=envFit(i%2?'coaster/stall-drinks':'coaster/stall-food',X(st.x),Z(st.y),0,2.1,2.4,2.4);
  nearCamProps.push({g:g,x:X(st.x),z:Z(st.y),r:3.6});
});
var balloons=[];
BALLOONS.forEach(function(bl){
  var g=new THREE.Group();
  var b=sph(0.34,mat(bl.c,0.35),0,2.5,0,g);b.scale.y=1.18;
  cyl(0.012,0.012,2.1,mat('#45546e'),0,1.15,0,g,5);
  g.position.set(X(bl.x),0,Z(bl.y));scene.add(g);
  balloons.push({g:g,ph:bl.x+bl.y});
  nearCamProps.push({g:g,x:X(bl.x),z:Z(bl.y),r:2.8});
});
/* نافورة */
var fountainWater,fountainSpray=[];
(function(){
  var g=new THREE.Group();
  cyl(2.35,2.55,0.55,pmat('pavement',0xe8eef6,2,2),0,0.28,0,g,28);
  fountainWater=cyl(2.1,2.1,0.16,new THREE.MeshStandardMaterial({color:0x3fa7d6,roughness:0.15,metalness:0.1,transparent:true,opacity:0.9}),0,0.58,0,g,28);
  cyl(0.22,0.3,1.5,pmat('pavement',0xe8eef6,2,2),0,1.15,0,g,16);
  cyl(0.85,0.6,0.28,mat('#aebdd2',0.7),0,1.95,0,g,22);
  for(var i=0;i<26;i++){
    var drop=sph(0.055,new THREE.MeshStandardMaterial({color:0xbfeaff,roughness:0.1,transparent:true,opacity:0.85}),0,2.4,0,g);
    fountainSpray.push({m:drop,a:i/26*Math.PI*2,ph:(i%7)/7});
  }
  g.position.set(0,0,0);scene.add(g);
})();
/* زهور */
FLOWERS.forEach(function(f){
  sph(0.1,mat(f.c,0.6),X(f.x),0.16,Z(f.y),scene);
  cyl(0.02,0.02,0.18,mat('#2e7d32'),X(f.x),0.07,Z(f.y),scene,5);
});

/* ديكور Kenney CC0: أحواض وشجيرات حول النافورة وبيوت وسيارات في الأحياء */
(function(){
  for(var q=0;q<8;q++){var qa=q/8*Math.PI*2+0.39;
    decorM('planter',Math.cos(qa)*5.7,0,Math.sin(qa)*5.7,3.0,qa);
    decorM(q%2?'bush':'flower',Math.cos(qa+0.2)*7.6,0,Math.sin(qa+0.2)*7.6,q%2?2.4:2.0,qa);}
  decorM('house-a',-27,0,-25,7,0.6);decorM('house-b',27,0,-24,6.4,-0.5);
  decorM('house-c',-26,0,26,7,2.6);decorM('building-a',28,0,25,6,3.4);
  decorM('sedan',2.8,0,-27,1.42,0);decorM('taxi',-2.8,0,27,1.42,Math.PI);
  decorM('suv',27,0,2.8,1.42,Math.PI/2);
  decorM('house-a',-43,0,43,7,0.4);decorM('building-a',63,0,-43,6,2.2);
  decorM('house-b',63,0,63,6.4,-0.7);decorM('house-c',-43,0,-43,7,1.8);
  /* تصادم بيوت/مبنى الأحياء المزخرفة نفسها (مراكزها بإحداثيات اللعب) */
  [[-7,-5],[47,-4],[-6,46],[48,45]].forEach(function(c){
    buildingMeshes.push({grp:null,b:{x:c[0]-3,y:c[1]-3,w:6,d:6},mats:[],decorative:true});});
})();
/* ---------- شخصية 3D مفصلة متحركة ---------- */
function textSprite(draw,w,h,scaleX,scaleY){
  var tex=canvasTex(w,h,draw);
  var sp=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,depthTest:false,transparent:true}));
  sp.scale.set(scaleX,scaleY,1);sp.renderOrder=99;return sp;
}
function counterSprite(){
  return textSprite(function(){},256,128,1.02,0.51);
}
function paintCounter(sp,count,gold){
  var c=sp.material.map.image,g=c.getContext('2d');
  g.clearRect(0,0,256,128);
  g.fillStyle='rgba(38,50,74,.25)';
  g.beginPath();if(g.roundRect)g.roundRect(28,22,204,72,36);else g.rect(28,22,204,72);g.fill();
  var grad=g.createLinearGradient(0,14,0,86);
  grad.addColorStop(0,'#ffffff');grad.addColorStop(1,gold?'#ffe9a3':'#ffd6e7');
  g.fillStyle=grad;
  g.beginPath();if(g.roundRect)g.roundRect(24,14,204,72,36);else g.rect(24,14,204,72);g.fill();
  g.strokeStyle=gold?'#e0aa4e':'#d96a8b';g.lineWidth=7;g.stroke();
  g.beginPath();g.moveTo(112,84);g.lineTo(140,84);g.lineTo(126,108);g.closePath();
  g.fillStyle=gold?'#ffe9a3':'#ffd6e7';g.fill();g.stroke();
  /* قلب */
  g.save();g.translate(72,52);g.scale(2.6,2.6);g.fillStyle=gold?'#e0aa4e':'#d95d84';
  g.beginPath();g.moveTo(0,5);g.bezierCurveTo(-8,-3,-4,-9,0,-5);g.bezierCurveTo(4,-9,8,-3,0,5);g.fill();g.restore();
  g.fillStyle='#26324a';g.font='900 46px "Noto Sans Arabic",Tahoma';
  g.textAlign='left';g.textBaseline='middle';g.fillText(String(count),104,52);
  sp.material.map.needsUpdate=true;
}
function nameSprite(name,color){
  return textSprite(function(g,W,H){
    g.font='900 44px "Noto Sans Arabic",Tahoma';g.textAlign='center';g.textBaseline='middle';
    g.lineWidth=9;g.strokeStyle='rgba(255,255,255,.92)';
    g.strokeText(name,W/2,H/2);g.fillStyle=color;g.fillText(name,W/2,H/2);
  },384,96,1.15,0.29);
}

/* ===== v28: شخصيات Meshy (حل كلود، CC BY 4.0) — محمّل GLB خفيف ===== */
var MESHY_MODELS={};
function glbAccessor(j,bin,idx){
  var a=j.accessors[idx],bv=j.bufferViews[a.bufferView];
  var comp={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array}[a.componentType];
  var ncomp={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16}[a.type];
  var off=(bv.byteOffset||0)+(a.byteOffset||0);
  if(bv.byteStride&&bv.byteStride!==comp.BYTES_PER_ELEMENT*ncomp){
    var out=new comp(a.count*ncomp),dv=new DataView(bin);
    var getter={5120:'getInt8',5121:'getUint8',5122:'getInt16',5123:'getUint16',5125:'getUint32',5126:'getFloat32'}[a.componentType];
    for(var i=0;i<a.count;i++)for(var k=0;k<ncomp;k++)
      out[i*ncomp+k]=dv[getter](off+i*bv.byteStride+k*comp.BYTES_PER_ELEMENT,true);
    return out;
  }
  return new comp(bin,off,a.count*ncomp);
}
function parseGLB(buf){
  var dv=new DataView(buf);
  var jlen=dv.getUint32(12,true);
  var j=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,20,jlen)));
  var boff=20+jlen, blen=dv.getUint32(boff,true);
  var bin=buf.slice(boff+8,boff+8+blen);
  var prim=j.meshes[0].primitives[0];
  var geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.BufferAttribute(glbAccessor(j,bin,prim.attributes.POSITION),3));
  geo.setAttribute('normal',new THREE.BufferAttribute(glbAccessor(j,bin,prim.attributes.NORMAL),3));
  geo.setAttribute('uv',new THREE.BufferAttribute(glbAccessor(j,bin,prim.attributes.TEXCOORD_0),2));
  geo.setAttribute('skinIndex',new THREE.BufferAttribute(glbAccessor(j,bin,prim.attributes.JOINTS_0),4));
  geo.setAttribute('skinWeight',new THREE.BufferAttribute(glbAccessor(j,bin,prim.attributes.WEIGHTS_0),4));
  geo.setIndex(new THREE.BufferAttribute(glbAccessor(j,bin,prim.indices),1));
  geo.computeBoundingBox();
  var matDef=j.materials[prim.material||0]||{};
  var tex=null;
  try{
    var texIdx=matDef.pbrMetallicRoughness.baseColorTexture.index;
    var img=j.images[j.textures[texIdx].source],bv=j.bufferViews[img.bufferView];
    var blob=new Blob([new Uint8Array(bin,bv.byteOffset||0,bv.byteLength)],{type:img.mimeType});
    tex=new THREE.Texture();tex.flipY=false;tex.encoding=THREE.sRGBEncoding;tex.anisotropy=4;
    var im=new Image();im.onload=function(){tex.image=im;tex.needsUpdate=true;};
    im.src=URL.createObjectURL(blob);
  }catch(e){}
  var ibmArr=glbAccessor(j,bin,j.skins[0].inverseBindMatrices);
  var ibm=[];for(var i=0;i<j.skins[0].joints.length;i++){var m=new THREE.Matrix4();m.fromArray(ibmArr,i*16);ibm.push(m);}
  var clips=(j.animations||[]).map(function(an){
    var tracks=[];
    an.channels.forEach(function(ch){
      var sm=an.samplers[ch.sampler];
      var times=glbAccessor(j,bin,sm.input),vals=glbAccessor(j,bin,sm.output);
      var nodeName=j.nodes[ch.target.node].name;
      var prop=ch.target.path==='rotation'?'quaternion':(ch.target.path==='translation'?'position':ch.target.path);
      var Track=ch.target.path==='rotation'?THREE.QuaternionKeyframeTrack:THREE.VectorKeyframeTrack;
      tracks.push(new Track(nodeName+'.'+prop,Array.from(times),Array.from(vals)));
    });
    var dur=0;tracks.forEach(function(t){dur=Math.max(dur,t.times[t.times.length-1]);});
    return new THREE.AnimationClip(an.name,dur,tracks);
  });
  return{geo:geo,tex:tex,nodes:j.nodes,joints:j.skins[0].joints,ibm:ibm,clips:clips,
         height:geo.boundingBox.max.y-geo.boundingBox.min.y,minY:geo.boundingBox.min.y};
}
function loadMeshy(name){
  if(!MESHY_MODELS[name]){
    MESHY_MODELS[name]=fetch((name.indexOf('people/')===0?name:'meshy-people/'+name)+'.glb')
      .then(function(r){if(!r.ok)throw new Error(r.status);return r.arrayBuffer();})
      .then(parseGLB);
  }
  return MESHY_MODELS[name];
}
function cloneMeshy(def,tint,scale,custom){
  var bones=def.nodes.map(function(n){
    var b=new THREE.Bone();b.name=n.name||'';
    if(n.translation)b.position.fromArray(n.translation);
    if(n.rotation)b.quaternion.fromArray(n.rotation);
    if(n.scale)b.scale.fromArray(n.scale);
    return b;
  });
  def.nodes.forEach(function(n,i){(n.children||[]).forEach(function(c){bones[i].add(bones[c]);});});
  var material=new THREE.MeshStandardMaterial({map:def.tex,color:tint||0xffffff,
    roughness:0.82,metalness:0});
  if(custom){ /* لون بشرة ولون لبس منفصلان: الشيدر يميّز بكسلات البشرة الدافئة عن اللبس */
    material.onBeforeCompile=function(sh){
      sh.uniforms.uSkinMul={value:new THREE.Vector3(custom.skin[0],custom.skin[1],custom.skin[2])};
      sh.uniforms.uClothMul={value:new THREE.Vector3(custom.cloth[0],custom.cloth[1],custom.cloth[2])};
      material.userData.shader=sh;
      sh.fragmentShader=sh.fragmentShader
        .replace('#include <common>','#include <common>\nuniform vec3 uSkinMul;uniform vec3 uClothMul;')
        .replace('#include <map_fragment>','#include <map_fragment>\n'+
          '{vec3 c=diffuseColor.rgb;float mx=max(c.r,max(c.g,c.b));'+
          'float skin=smoothstep(0.08,0.22,c.r-c.b)*step(c.b,c.g)*step(c.g,c.r)*smoothstep(0.25,0.45,c.r);'+
          'float cloth=(1.0-skin)*smoothstep(0.05,0.16,mx);'+
          'diffuseColor.rgb=c*(skin*uSkinMul+cloth*uClothMul+(1.0-skin-cloth));}');
    };
    material.customProgramCacheKey=function(){return 'heroLook';};
  }
  var mesh=new THREE.SkinnedMesh(def.geo,material);
  mesh.castShadow=true;mesh.frustumCulled=false;
  var jointBones=def.joints.map(function(ji){return bones[ji];});
  mesh.bind(new THREE.Skeleton(jointBones,def.ibm),new THREE.Matrix4());
  var g=new THREE.Group();
  g.add(mesh);
  /* جذر الهيكل: العقدة التي ليست ابنًا لأحد ولها أبناء عظام */
  var childSet={};def.nodes.forEach(function(n){(n.children||[]).forEach(function(c){childSet[c]=1;});});
  def.nodes.forEach(function(n,i){if(!childSet[i]&&i!==0)g.add(bones[i]);});
  var targetH=1.72*(scale||1);
  var sc=targetH/def.height;
  g.scale.setScalar(sc);
  g.position.y=-def.minY*sc;
  var mixer=new THREE.AnimationMixer(g);
  var actions={};
  def.clips.forEach(function(c){
    var key=c.name.toLowerCase();
    if(key.indexOf('idle')>=0||key==='parado')actions.idle=mixer.clipAction(c);
    else if(key.indexOf('wave')>=0||key==='acenar')actions.wave=mixer.clipAction(c);
    else if((key.indexOf('walk')>=0||key==='andar')&&!actions.walk)actions.walk=mixer.clipAction(c);
  });
  var boneMap={};bones.forEach(function(b){if(b.name)boneMap[b.name]=b;});
  var _hb=boneMap['Head']||boneMap['mixamorig:Head'];if(_hb)_hb.scale.multiplyScalar(0.9);
  g.userData.isCharModel=true;
  return{group:g,mixer:mixer,actions:actions,current:null,material:material,bones:boneMap};
}
function setMeshyAnim(c,want){
  if(!c.meshy)return;
  var next=c.meshy.actions[want]||c.meshy.actions.idle;
  if(!next||c.meshy.current===next)return;
  if(c.meshy.current)c.meshy.current.fadeOut(0.22);
  next.reset().fadeIn(0.22).play();
  c.meshy.current=next;
}
/* كل شخصية بموديل مختلف من الثمانية (Meshy: جدة/فلاح/ست/عامل — Tripo: مدرّسة/طالب/طالبة/مدرّس)
   مع صبغة ملابس خفيفة وحجم مختلف قليلًا، فلا تتكرر الشخصيات. */
var NPC_MESHY={omar:['teacher-man',0xd9ece2,1.02],layla:['student-girl',0xffffff,0.99],
  karim:['student-boy',0xdde4f2,0.98],reem:['student-girl',0xffe4ec,0.97],
  salma:['woman',0xffe9d6,1.0],nadia:['teacher-woman',0xe9e2f5,1.01],
  youssef:['farmer',0xfff0c2,1.0],fadi:['farmer',0xdfe9d4,0.96],
  mona:['student-girl',0xfff3cf,1.0],mom:['grandma',0xffffff,0.94]};

/* طبقة نموذج واحدة فقط لكل شخصية: أي طبقة قديمة تُحذف من الجذر قبل إضافة الجديدة
   (سبب «٤ دراعات» في v37: تأكيد اختيار الشخصية قبل اكتمال التحميل الأول
   كان يضيف نموذجًا ثانيًا فوق الأول فتظهر أربع أيدٍ). */
function attachMeshy(c,m){
  for(var i=c.root.children.length-1;i>=0;i--){
    var ch=c.root.children[i];
    if(ch.userData&&ch.userData.isCharModel)c.root.remove(ch);
  }
  c.meshy=m;c.root.add(m.group);setMeshyAnim(c,'idle');
}
function makeCharacter(o){
  var root=new THREE.Group();
  var s=(o.small?0.7:1)*(o.scaleMul||1);
  scene.add(root);
  var counter=counterSprite();counter.position.y=2.4*s;root.add(counter);
  var name=nameSprite(o.name,o.hero?'#a83e5f':'#26324a');
  name.position.y=1.9*s;root.add(name);
  var c={root:root,counter:counter,lastCount:null,lastGold:null,face:0,s:s,
         meshy:null,prevX:null,prevY:null,modelName:o.model,gen:0};
  var gen=++c.gen;
  loadMeshy(o.model).then(function(def){
    if(gen!==c.gen)return; /* تحميل قديم وصل متأخرًا — يُرمى ولا يتراكب فوق الجديد */
    attachMeshy(c,cloneMeshy(def,o.tint,s,o.custom));
  }).catch(function(e){console.warn('meshy load failed',o.model,e);});
  return c;
}
var HERO_MODELS=['student-boy','student-girl','teacher-man','teacher-woman','woman','farmer','grandma','keeper'];
var heroLook={model:'student-boy',skin:[1,1,1],cloth:[1,1,1]};
try{var savedLook=JSON.parse(localStorage.getItem('heartCounterLook37')||'null');
  if(savedLook&&HERO_MODELS.indexOf(savedLook.model)>=0&&savedLook.skin&&savedLook.cloth)heroLook=savedLook;}catch(e){}
var hero3d=makeCharacter({name:'سامي (أنت)',hero:true,model:heroLook.model,tint:0xffffff,
  custom:{skin:heroLook.skin,cloth:heroLook.cloth}});
function setHeroLook(model,skin,cloth){
  heroLook={model:model,skin:skin,cloth:cloth};
  if(hero3d.modelName===model&&hero3d.meshy){
    var sh=hero3d.meshy.material.userData.shader;
    if(sh){sh.uniforms.uSkinMul.value.set(skin[0],skin[1],skin[2]);
           sh.uniforms.uClothMul.value.set(cloth[0],cloth[1],cloth[2]);}
    return;
  }
  hero3d.modelName=model;
  var gen=++hero3d.gen; /* يبطل أي تحميل سابق لم يصل بعد */
  if(hero3d.meshy){hero3d.root.remove(hero3d.meshy.group);hero3d.meshy=null;}
  loadMeshy(model).then(function(def){
    if(gen!==hero3d.gen||hero3d.modelName!==model)return;
    attachMeshy(hero3d,cloneMeshy(def,0xffffff,hero3d.s,{skin:heroLook.skin,cloth:heroLook.cloth}));
  }).catch(function(e){console.warn('hero model load failed',model,e);});
}
var npc3d={};
Object.keys(NPCS).forEach(function(id){
  var n=NPCS[id],st=NPC_STYLE[id]||{};
  var mm=NPC_MESHY[id]||['woman',0xffffff];
  npc3d[id]=makeCharacter({name:n.name,small:n.small,model:mm[0],tint:mm[1],scaleMul:mm[2]});
});
/* سكان المدينة: 140 مواطنًا متجولًا بعدّادات قلوب (instanced) */
var citizens=[];
var citizenParts=null,cars=[];
function cityCollides(x,y){
  if(x<CITY_MIN3+0.8||y<CITY_MIN3+0.8||x>CITY_MAX3-0.8||y>CITY_MAX3-0.8)return true;
  for(var i=0;i<buildingMeshes.length;i++){var b=buildingMeshes[i].b;
    if(x>b.x-0.38&&x<b.x+b.w+0.38&&y>b.y-0.38&&y<b.y+b.d+0.38)return true;}
  return false;
}
(function(){
  var shirts=['#d96a8b','#2a9d8f','#4361ee','#d99a55','#9d4edd','#e9c46a','#4cc9f0','#588157','#a83e5f','#ffd166'];
  var skins=['#ffd9b3','#f2c79b','#e0ac82','#c98d5e','#ffe0bd'];
  var hairs=['#26324a','#3b2f2f','#5c3317','#888888','#6d3b1f','#1d1d1d'];
  var pantsC=['#264653','#9d4edd','#1d3557','#6d3b1f','#386641','#3a0ca3','#7f5539'];
  var seed=424242;function rnd(){seed=(seed*16807)%2147483647;return seed/2147483647;}
  function spawn(near){
    for(var t=0;t<60;t++){
      var x,y;
      if(near){var a=rnd()*Math.PI*2,r=6+rnd()*26;x=20+Math.cos(a)*r;y=20+Math.sin(a)*r;}
      else{x=-56+rnd()*152;y=-56+rnd()*152;}
      if(!cityCollides(x,y))return{x:x,y:y};
    }
    return{x:20,y:24};
  }
  var N=28;
  for(var i=0;i<N;i++){
    var p=spawn(i<44);
    var hearts=Math.floor(Math.pow(rnd(),1.6)*29);
    var c={x:p.x,y:p.y,tx:p.x,ty:p.y,wait:rnd()*3,speed:1.1+rnd()*1.15,walk:rnd()*6,
      face:rnd()*6.28,hearts:hearts,scale:0.92+rnd()*0.22,dress:rnd()<0.42,
      shirt:shirts[i%shirts.length],skin:skins[i%skins.length],hair:hairs[i%hairs.length],
      pants:pantsC[i%pantsC.length],moving:false};
    var sp=counterSprite();sp.scale.set(0.92,0.46,1);
    paintCounter(sp,hearts,hearts>=20);
    sp.position.set(X(c.x),2.26,Z(c.y));scene.add(sp);c.sprite=sp;
    citizens.push(c);
  }
  /* v40: سكان جاهزون متنوعون (CC0) بدل تكرار نماذج الأبطال الثمانية — حذف من الجذر، بلا صبغة فوق البشرة */
  var citizenModels=['people/crowd_spectator_man_blue_tshirt','people/crowd_spectator_woman_pink_tshirt','people/crowd_spectator_woman_green_polo','people/crowd_spectator_woman_purple_jacket','people/crowd_spectator_man_gray_jacket','people/crowd_spectator_man_navy_suit_tie','people/crowd_spectator_man_red_shirt_cap','people/crowd_spectator_man_white_polo','people/crowd_spectator_man_white_tshirt_beard','people/crowd_spectator_old_woman_headscarf','people/crowd_spectator_old_man_straw_hat','people/crowd_worker_man_light_blue_shirt','people/farmer_bento','people/mentor_zelia'];
  citizens.forEach(function(c,i){
    c.meshy=null;c.prevX=c.x;c.prevY=c.y;
    loadMeshy(citizenModels[i%citizenModels.length]).then(function(def){
      c.meshy=cloneMeshy(def,0xffffff,c.scale);
      c.meshy.group.position.set(X(c.x),0,Z(c.y));
      scene.add(c.meshy.group);
      var holder={meshy:c.meshy};setMeshyAnim(holder,'idle');
    }).catch(function(){});
  });
  /* سيارات متحركة على الشوارع الرئيسية — v41 مجسمات Kenney Car Kit جاهزة
     (سيدان/تاكسي/SUV/فان/توصيل/هاتشباك) بدل صناديق instanced محذوفة من الجذر */
  var carKinds=['car/sedan','car/taxi','car/suv','car/van','car/delivery','car/hatchback-sports','car/sedan','car/suv'];
  for(var k=0;k<22;k++){
    var vert=k%2===0,avenue=AVENUES[k%AVENUES.length];
    var lane=(k%4<2)?-0.85:0.85;
    var kind=carKinds[k%carKinds.length];
    var big=(kind==='car/van'||kind==='car/delivery');
    cars.push({vert:vert,avenue:avenue,lane:lane,pos:-54+((k*37)%148),
      dir:lane<0?1:-1,speed:6.5+(k%5)*1.3,kind:kind,
      grp:envFit(kind,0,0,0,big?2.0:1.85,big?4.6:3.9,big?2.1:1.5)});
  }
})();
var _m4=new THREE.Matrix4(),_q=new THREE.Quaternion(),_e=new THREE.Euler(),_v=new THREE.Vector3(),_sc=new THREE.Vector3();
function setPart(im,i,x,y,z,rx,ry,rz,sx,sy,sz){
  _e.set(rx||0,ry||0,rz||0);_q.setFromEuler(_e);_v.set(x,y,z);_sc.set(sx||1,sy||1,sz||1);
  _m4.compose(_v,_q,_sc);im.setMatrixAt(i,_m4);
}
var lastCitT=0;
function updateCitizens(t){
  var dt=lastCitT?Math.min(0.25,t-lastCitT):0.016;lastCitT=t; /* زمن حقيقي: السكان والسيارات يتحركون حتى لو الإطارات بطيئة */
  citizens.forEach(function(c,i){
    var dx=c.tx-c.x,dy=c.ty-c.y,d=Math.hypot(dx,dy);
    c.moving=false;
    if(d<0.4){
      c.wait-=dt;
      if(c.wait<=0){
        /* هدف جديد على شارع رئيسي أو رصيف قريب */
        if(Math.random()<0.72){
          var a=AVENUES[(Math.random()*AVENUES.length)|0];
          if(Math.random()<0.5){c.tx=a+(Math.random()<0.5?-2.6:2.6);c.ty=c.y+(Math.random()-0.5)*56;}
          else{c.ty=a+(Math.random()<0.5?-2.6:2.6);c.tx=c.x+(Math.random()-0.5)*56;}
        }else{c.tx=c.x+(Math.random()-0.5)*44;c.ty=c.y+(Math.random()-0.5)*44;}
        c.tx=Math.max(-57,Math.min(97,c.tx));c.ty=Math.max(-57,Math.min(97,c.ty));
        if(cityCollides(c.tx,c.ty)){c.tx=c.x;c.ty=c.y;}
        c.wait=1+Math.random()*4;
      }
    }else{
      var vx=dx/d*c.speed*dt,vy=dy/d*c.speed*dt,moved=false;
      if(!cityCollides(c.x+vx,c.y)){c.x+=vx;moved=true;}
      if(!cityCollides(c.x,c.y+vy)){c.y+=vy;moved=true;}
      if(moved){c.moving=true;c.walk+=dt*2.1;c.face=Math.atan2(dx,dy);}
      else{c.tx=c.x;c.ty=c.y;c.wait=0.4;}
    }
    /* v28: مواطن Meshy — الوجه مع متجه الحركة الفعلي لا الهدف */
    var mvx=c.x-c.prevX,mvy=c.y-c.prevY;
    if(Math.hypot(mvx,mvy)>0.0005)c.face=Math.atan2(mvx,mvy);
    c.prevX=c.x;c.prevY=c.y;
    var camD=Math.hypot(X(c.x)-camera.position.x,1.2-camera.position.y,Z(c.y)-camera.position.z);
    if(c.meshy){
      var near=Math.hypot(c.x-player.x,c.y-player.y)<34&&camD>3.1&&!pickerMode;
      c.meshy.group.visible=near;
      if(near){
        c.meshy.group.position.set(X(c.x),0,Z(c.y));
        c.meshy.group.rotation.y=c.face;
        setMeshyAnim(c,c.moving?'walk':'idle');
        c.meshy.mixer.update(dt);
        naturalArms(c.meshy,c.moving,t,i*1.7);
      }
    }
    c.sprite.position.set(X(c.x),2.4*c.scale+Math.sin(t*2.4+i)*0.03,Z(c.y));
    c.sprite.visible=Math.hypot(c.x-player.x,c.y-player.y)<32&&camD>3.1&&!pickerMode;
  });
  cars.forEach(function(car,i){
    car.pos+=car.dir*car.speed*dt;
    if(car.pos>98)car.pos=-58;if(car.pos<-58)car.pos=98;
    var x=car.vert?car.avenue+car.lane:car.pos;
    var y=car.vert?car.pos:car.avenue+car.lane;
    var ry=car.vert?(car.dir>0?0:Math.PI):(car.dir>0?Math.PI/2:-Math.PI/2);
    /* عربية لازقة في الكاميرا تحجب نص الشاشة — تختفي حتى تبتعد */
    car.grp.visible=!(pickerMode||Math.hypot(X(x)-camera.position.x,Z(y)-camera.position.z)<4.4);
    car.grp.position.set(X(x),0,Z(y));
    car.grp.rotation.y=ry;
  });
}

/* تصحيح وقفة: كليب Idle في الهيكل المحلي رافع الدراعات لبره وكفوف لفوق
   (وقفة «مش عارف»). بعد تحديث الميكسر ننزّل الدراعين جنب الجسم مع تأرجح
   خفيف، وفي المشي تأرجح طبيعي عكس الرجلين. المحور مضبوط بلقطات فحص. */
var _armQ=new THREE.Quaternion(),_armE=new THREE.Euler();
function naturalArms(m,moving,t,phase){
  if(!m||!m.bones)return;
  var sway=moving?Math.sin(t*7.2+(phase||0))*0.38:Math.sin(t*1.6+(phase||0))*0.045;
  var drop=moving?0.28:0.26; /* تنزيل الدراع من وضع الرفع لجنب الجسم */
  var L=m.bones['LArm']||m.bones['mixamorig:LeftArm'];
  var R=m.bones['RArm']||m.bones['mixamorig:RightArm'];
  var LF=m.bones['LForeArm']||m.bones['mixamorig:LeftForeArm'];
  var RF=m.bones['RForeArm']||m.bones['mixamorig:RightForeArm'];
  if(L){_armE.set(sway,0,-drop);_armQ.setFromEuler(_armE);L.quaternion.multiply(_armQ);}
  if(R){_armE.set(-sway,0,drop);_armQ.setFromEuler(_armE);R.quaternion.multiply(_armQ);}
  var bend=moving?0.18:0.12;
  if(LF){_armE.set(-bend,0,0.06);_armQ.setFromEuler(_armE);LF.quaternion.multiply(_armQ);}
  if(RF){_armE.set(-bend,0,-0.06);_armQ.setFromEuler(_armE);RF.quaternion.multiply(_armQ);}
}
function poseCharacter(c,rt,t,animKind,animP){
  c.root.position.set(X(rt.x),0,Z(rt.y));
  var moving=!!rt.moving;
  /* v28 إصلاح «بيمشى بضهره»: الوجه يتبع متجه الحركة الفعلي (الفرق بين
     الموضعين) في كل الاتجاهات، لا هدفًا ثابتًا ولا dir يمين/شمال فقط.
     نموذج Meshy وجهه +Z، وrotation.y=atan2(dx,dy) يوجّه +Z نحو الحركة. */
  if(c.prevX!=null){
    var mvx=rt.x-c.prevX,mvy=rt.y-c.prevY;
    if(Math.hypot(mvx,mvy)>0.0005){
      var targetFace=Math.atan2(mvx,mvy);
      var diff=((targetFace-c.face+Math.PI*3)%(Math.PI*2))-Math.PI;
      c.face+=diff*0.35;
    }
  }
  c.prevX=rt.x;c.prevY=rt.y;
  var face=c.face;
  if(animKind==='spin'&&animP>0&&animP<1)face+=animP*Math.PI*2;
  c.root.rotation.y=face;
  var bob=0;
  if(animKind==='jump'&&animP>0&&animP<1)bob=Math.sin(animP*Math.PI)*0.42;
  c.root.position.y=bob;
  if(c.meshy){
    var want=(animKind==='wave'||animKind==='dance')?'wave':(moving?'walk':'idle');
    setMeshyAnim(c,want);
    c.meshy.mixer.update(1/60);
    if(want!=='wave')naturalArms(c.meshy,moving,t,c.s*7);
  }
}
function syncCounter(c,count,gold){
  if(c.lastCount!==count||c.lastGold!==!!gold){
    paintCounter(c.counter,count,gold);c.lastCount=count;c.lastGold=!!gold;
  }
  c.counter.position.y=2.4*c.s+Math.sin(performance.now()/420)*0.035;
}

/* علامة الهدف */
var marker=new THREE.Group();
var markerRing=new THREE.Mesh(new THREE.TorusGeometry(0.55,0.06,10,36),
  new THREE.MeshStandardMaterial({color:0xffb703,emissive:0xcc8500,emissiveIntensity:0.55,roughness:0.4}));
markerRing.rotation.x=Math.PI/2;markerRing.position.y=0.08;marker.add(markerRing);
var markerCone=new THREE.Mesh(new THREE.ConeGeometry(0.26,0.65,20),
  new THREE.MeshStandardMaterial({color:0xffb703,emissive:0xcc8500,emissiveIntensity:0.5,roughness:0.4}));
markerCone.rotation.x=Math.PI;markerCone.castShadow=true;marker.add(markerCone);
scene.add(marker);
/* أدلة مرئية */
var clueMeshes={};
Object.keys(CLUES).forEach(function(id){
  var c=CLUES[id],g=new THREE.Group();
  var gem=new THREE.Mesh(new THREE.OctahedronGeometry(0.3),
    new THREE.MeshStandardMaterial({color:0xffd166,emissive:0xcc8500,emissiveIntensity:0.7,roughness:0.25,metalness:0.3}));
  gem.castShadow=true;g.add(gem);
  var ring=new THREE.Mesh(new THREE.TorusGeometry(0.5,0.045,8,30),
    new THREE.MeshStandardMaterial({color:0xffb703,emissive:0xcc8500,emissiveIntensity:0.5}));
  ring.rotation.x=Math.PI/2;ring.position.y=-0.55;g.add(ring);
  g.position.set(X(c.x),0.85,Z(c.y));scene.add(g);
  clueMeshes[id]={g:g,gem:gem};
});
/* قلوب متطايرة */
var heartParticles=[];
var HEART_COLS=[0xf2a7bb,0xe98aa8,0xf6c3d2,0xe57b9b];
function heartMesh(col){
  /* قلب صغير ناعم: منحنيان متناسقان وطرف سفلي رفيع، بلا كتل */
  var s=new THREE.Shape();
  s.moveTo(0,-0.16);
  s.bezierCurveTo(-0.2,-0.02,-0.17,0.14,-0.085,0.14);
  s.bezierCurveTo(-0.03,0.14,0,0.09,0,0.06);
  s.bezierCurveTo(0,0.09,0.03,0.14,0.085,0.14);
  s.bezierCurveTo(0.17,0.14,0.2,-0.02,0,-0.16);
  var geo=new THREE.ExtrudeGeometry(s,{depth:0.05,bevelEnabled:true,bevelSize:0.018,bevelThickness:0.018,curveSegments:14});
  geo.center();
  var m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:col||HEART_COLS[0],roughness:0.45,
    emissive:0xc95f83,emissiveIntensity:0.16,transparent:true}));
  scene.add(m);return m;
}
for(var hp=0;hp<36;hp++){var hm=heartMesh(HEART_COLS[hp%4]);hm.visible=false;heartParticles.push(hm);}
/* قلوب محيطة: قلبان صغيران يطفوان بهدوء حول رأس البطل ومن يقرب منه */
var ambientHearts=[];
for(var ah=0;ah<22;ah++){var am=heartMesh(HEART_COLS[ah%4]);am.visible=false;ambientHearts.push(am);}

function skyForHour(){
  var h=S.hour,w=weatherForDay(S.day).id;
  if(h>=20)return{sky:0x232c52,fog:0x2b3a67,sun:0xbfd0ff,sunI:0.55,hemi:0.5};
  if(w==='rain'&&h<17)return{sky:0x8fa9c4,fog:0xa9bfd4,sun:0xdfe9f5,sunI:0.8,hemi:0.75};
  if(h<9)return{sky:0xaee3ff,fog:0xcfeaf7,sun:0xffe0b3,sunI:1.35,hemi:0.9};
  if(h<16.5)return{sky:0x7ec8f7,fog:0xbfe6fa,sun:0xfff2d8,sunI:1.55,hemi:0.95};
  if(h<18.5)return{sky:0xffc79a,fog:0xffdcc0,sun:0xffb37e,sunI:1.25,hemi:0.85};
  return{sky:0xff9e7e,fog:0xffc4a3,sun:0xff8c69,sunI:1.0,hemi:0.7};
}
function resize3d(){
  var w=window.innerWidth,h=window.innerHeight;
  var q='auto';try{q=(JSON.parse(localStorage.getItem('heartCounterPrefs14')||'{}').quality)||'auto';}catch(e){}
  if(window.__hcQuality)q=window.__hcQuality;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,q==='light'?1:1.5));
  renderer.setSize(w,h);
  camera.aspect=w/h;
  camera.fov=camera.aspect<0.62?57:(camera.aspect<1.05?53:49);
  camera.updateProjectionMatrix();
}
window.addEventListener('resize',resize3d);window.__heart3dResize=resize3d;resize3d();

var lastTarget=null;
function targetPos(){
  try{
    if(!S.playing)return null;
    var pos=null;
    if(!S.freeRoam){var st=currentStep();if(st)pos=stepTargetPos(st);}
    if(!pos){var pt=currentPostTask();if(pt)pos=postTargetPos(pt);}
    if(!pos){var et=currentEpiTask();if(et)pos=epiTargetPos(et);}
    if(!pos)pos=escortTargetPos()||chainTargetPos()||starTargetPos()||gentleTargetPos();
    return pos;
  }catch(e){return null;}
}

var frameEMA=16,lastFrameT=0,qualityDropped=false;
function render3d(t){
  var nowMs=performance.now();
  if(lastFrameT){frameEMA=frameEMA*0.92+(nowMs-lastFrameT)*0.08;
    if(!qualityDropped&&frameEMA>55&&t>4){qualityDropped=true;
      renderer.shadowMap.enabled=false;renderer.setPixelRatio(1);
      scene.traverse(function(o){if(o.material)o.material.needsUpdate=true;});}}
  lastFrameT=nowMs;
  var sk=skyForHour();
  scene.background=new THREE.Color(sk.sky);
  scene.fog.color.setHex(sk.fog);
  sun.color.setHex(sk.sun);sun.intensity=sk.sunI;hemi.intensity=sk.hemi;
  var night=S.hour>=17||S.hour<8;
  lampHeads.forEach(function(m){m.emissiveIntensity=night?1.6:0.15;});

  /* كاميرا تملأ الشاشة وتتبع سامي */
  /* كاميرا قريبة منخفضة (زاوية ~22°): الشخصية 1.72م كبيرة والوش باين لا من فوق */
  var portrait=window.innerHeight>window.innerWidth;
  var pickerEl=document.getElementById('charPicker');
  var pickerOpen=!!(pickerEl&&!pickerEl.classList.contains('hidden'));pickerMode=pickerOpen;
  if(creditsBtn){var dlgEl=document.getElementById('dialogue'),startEl=document.getElementById('startScreen');
    creditsBtn.style.display=(pickerOpen||(dlgEl&&!dlgEl.classList.contains('hidden'))||
      (startEl&&!startEl.classList.contains('hidden')))?'none':'';}
  var camDist=(portrait?9.4:8.8)/Math.max(0.62,Math.min(1.65,cam.zoom));
  /* معاينة اختيار الشخصية: اللوحة سفلية، فنزيح هدف الكاميرا نحوها ليرتفع البطل
     فوق اللوحة ويواجه الكاميرا — وإلا اختفى خلف اللوحة نفسها */
  var pv=pickerOpen?(portrait?4.2:2.6):0;
  var tx=X(cam.x+pv),tz=Z(cam.y+pv);
  var shake=camShake>0?(Math.random()-0.5)*camShake*0.03:0;
  camera.position.set(tx+camDist*0.53+shake,camDist*0.40,tz+camDist*0.53);
  camera.lookAt(tx,0.95,tz);
  if(pickerOpen&&hero3d)hero3d.face=Math.PI/4; /* وش البطل للكاميرا في المعاينة */
  nearCamProps.forEach(function(pr){
    pr.g.visible=Math.hypot(pr.x-camera.position.x,pr.z-camera.position.z)>pr.r;});
  sun.position.set(tx+26,34,tz+14);sun.target.position.set(tx,0,tz);

  /* أي مبنى يقطع شعاع الكاميرا→رأس سامي يذوب بنعومة حتى يراه اللاعب دائمًا،
     ويعود معتمًا بنعومة حين يبتعد — بلا قفزات وبلا شخصية فوق مبنى */
  var eyeX=camera.position.x,eyeY=camera.position.y,eyeZ=camera.position.z;
  var headX=X(player.x),headY=1.55,headZ=Z(player.y);
  buildingMeshes.forEach(function(rec){
    var b=rec.b;
    /* إخفاء بعيد للأداء: مبنى زخرفي بعد 95م ولافتته بعد 58م (الضباب يغطي الظهور) */
    if(rec.decorative&&rec.grp){
      var bd=Math.hypot(b.x+b.w/2-player.x,b.y+b.d/2-player.y);
      rec.grp.visible=bd<95;
      if(rec.sign)rec.sign.visible=bd<58;
      if(!rec.grp.visible)return;
    }
    var target=1;
    if(rec.mats.length&&Math.hypot(b.x+b.w/2-player.x,b.y+b.d/2-player.y)<30){
      var hgt=rec.hgt||6;
      for(var s=0.06;s<0.97;s+=0.045){
        var qx=eyeX+(headX-eyeX)*s+20,qz=eyeZ+(headZ-eyeZ)*s+20,qy=eyeY+(headY-eyeY)*s;
        if(qy<hgt+2.6&&qx>b.x-0.7&&qx<b.x+b.w+0.7&&qz>b.y-0.7&&qz<b.y+b.d+0.7){target=0.18;break;}
      }
    }
    rec._op+=(target-rec._op)*0.16;
    if(Math.abs(target-rec._op)<0.01)rec._op=target;
    if(rec._applied!==rec._op){
      rec._applied=rec._op;
      rec.mats.forEach(function(m){m.opacity=rec._op;m.depthWrite=rec._op>0.92;});
    }
  });

  updateCitizens(t);
  poseCharacter(hero3d,{x:player.x,y:player.y,dir:player.dir,walk:player.walk,moving:player.moving,
    tx:player.x+(player.dir||1),ty:player.y+0.6},t,player.animKind,animProgress(player,t));
  syncCounter(hero3d,S.heroHearts,!!S.flags.confessed);
  Object.keys(NPCS).forEach(function(id){
    var r=npcRt[id];
    npc3d[id].root.visible=Math.hypot(r.x-player.x,r.y-player.y)<36&&Math.hypot(X(r.x)-camera.position.x,1.2-camera.position.y,Z(r.y)-camera.position.z)>3.1;
    if(!npc3d[id].root.visible)return;
    var kind=r.animKind||(((S.relations[id]||0)>=30&&dist(r,player)<3.6&&!r.moving&&((t*0.5+id.length)%6)<1.2)?'wave':null);
    var p=r.animKind?animProgress(r,t):(((t*0.5+id.length)%6)/1.2);
    poseCharacter(npc3d[id],r,t,kind,p);
    syncCounter(npc3d[id],npcHearts(id),(id==='reem'&&S.flags.confessed)||(S.relations[id]||0)>=70);
  });

  var pos=targetPos();
  marker.visible=!!pos;
  if(pos){
    marker.position.set(X(pos.x),0,Z(pos.y));
    markerCone.position.y=2.5+Math.sin(t*3.4)*0.16;
    markerRing.scale.setScalar(1+Math.sin(t*4)*0.12);
  }
  Object.keys(CLUES).forEach(function(id){
    var cm=clueMeshes[id],vis=false;
    try{vis=clueVisible(id);}catch(e){}
    cm.g.visible=!!vis;
    if(vis){cm.g.position.y=0.85+Math.sin(t*3+CLUES[id].x)*0.14;cm.gem.rotation.y=t*2.2;}
  });
  balloons.forEach(function(b){b.g.position.y=Math.sin(t*1.8+b.ph)*0.14;});
  fountainWater.rotation.y=t*0.25;
  fountainSpray.forEach(function(d){
    var f=((t*0.75+d.ph)%1);
    d.m.position.set(Math.cos(d.a)*f*1.55,2.35+Math.sin(f*Math.PI)*0.85-f*f*1.5,Math.sin(d.a)*f*1.55);
  });
  /* قلوب الانفجار من نظام الجسيمات الأصلي */
  heartParticles.forEach(function(m,i){
    var pt=particles[i];
    if(!pt){m.visible=false;return;}
    m.visible=true;
    m.position.set(X(pt.x),1.75+(1.6-pt.life)*0.75,Z(pt.y));
    m.rotation.y=Math.PI/4+Math.sin(t*2.2+i*1.7)*0.45;
    m.scale.setScalar(pt.s*0.85);
    m.material.opacity=Math.max(0,Math.min(0.95,pt.life));
  });
  /* قلوب محيطة حول الرؤوس القريبة */
  var heartHosts=[{x:player.x,y:player.y,s:1}];
  Object.keys(NPCS).forEach(function(id){var r=npcRt[id];
    if(Math.hypot(r.x-player.x,r.y-player.y)<13)heartHosts.push({x:r.x,y:r.y,s:NPCS[id].small?0.7:1});});
  ambientHearts.forEach(function(m,i){
    var host=heartHosts[(i/2)|0];
    if(!host||!S.playing){m.visible=false;return;}
    var ph=t*0.9+i*2.4,rad=0.34+0.05*Math.sin(t*1.3+i);
    m.visible=true;
    m.position.set(X(host.x)+Math.cos(ph)*rad,1.92*host.s+Math.sin(t*1.7+i*1.3)*0.07,
                   Z(host.y)+Math.sin(ph)*rad);
    m.rotation.y=Math.PI/4+Math.sin(t*1.6+i)*0.5;
    m.scale.setScalar(0.72+0.1*Math.sin(t*2+i*2.1));
    m.material.opacity=0.88;
  });
  renderer.render(scene,camera);
}
var render2d=render;
render=function(t){
  try{render3d(t);}
  catch(e){cv2d.style.opacity='1';render=render2d;render2d(t);}
};
window.__envPlaced=function(){return envPlaced;};
window.__citizenModels=function(){return citizens.map(function(c){return c.meshy?1:0})};
window.__heart3d={renderer:renderer,scene:scene,camera:camera,hero:hero3d,npcs:npc3d,poseCharacter:poseCharacter,npcModels:NPC_MESHY,ambientHearts:ambientHearts,setHeroLook:setHeroLook,getHeroLook:function(){return heroLook;},
  buildings:buildingMeshes,citizens:citizens,cars:cars,districts:DISTRICTS,
  city:{min:CITY_MIN3,max:CITY_MAX3,avenues:AVENUES,parks:Object.keys(PARK_BLOCKS).length},
  render3d:render3d};
})();
