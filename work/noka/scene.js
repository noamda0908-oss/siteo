/* NŌKA PLANET — the 3D block: a villa with garden, a cafe and an apartment building at dusk.
   window.NOKA3D(canvas) -> {setT(t), start(), stop(), ready} or null when WebGL is unavailable. */
window.NOKA3D=function(canvas){
var T=window.THREE;if(!T)return null;
var renderer;try{renderer=new T.WebGLRenderer({canvas:canvas,antialias:true,powerPreference:"high-performance"})}catch(e){return null}
if(!renderer.getContext())return null;
var mobile=Math.min(window.innerWidth,window.innerHeight)<700;
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,mobile?1.5:1.75));
renderer.outputEncoding=T.sRGBEncoding;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.02;
var scene=new T.Scene();scene.fog=new T.FogExp2(0x080d16,.0095);
var cam=new T.PerspectiveCamera(50,1,.15,500);

/* ---------- helpers ---------- */
var seed=7;function rnd(){seed=(seed*16807)%2147483647;return(seed-1)/2147483646}
function tex(size,draw,rx,ry){var c=document.createElement("canvas");c.width=c.height=size;draw(c.getContext("2d"),size);var t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rx||1,ry||1);t.encoding=T.sRGBEncoding;t.anisotropy=4;return t}
function speck(base,amp,n){return function(g,s){g.fillStyle=base;g.fillRect(0,0,s,s);for(var i=0;i<n;i++){g.fillStyle="rgba("+(Math.random()>.5?"255,255,255,":"0,0,0,")+(Math.random()*amp)+")";var k=1+Math.random()*3;g.fillRect(Math.random()*s,Math.random()*s,k,k)}}}
function slats(a,b,n){return function(g,s){var w=s/n;for(var i=0;i<n;i++){g.fillStyle=Math.random()>.5?a:b;g.fillRect(i*w,0,w,s);g.fillStyle="rgba(0,0,0,.55)";g.fillRect(i*w,0,w*.16,s);g.fillStyle="rgba(255,255,255,"+(Math.random()*.06)+")";g.fillRect(i*w+w*.3,0,w*.2,s)}}}
function tiles(base,line,n){return function(g,s){speck(base,.06,900)(g,s);g.strokeStyle=line;g.lineWidth=2;var w=s/n;for(var i=0;i<=n;i++){g.beginPath();g.moveTo(i*w,0);g.lineTo(i*w,s);g.moveTo(0,i*w);g.lineTo(s,i*w);g.stroke()}}}
function planks(a,b,n){return function(g,s){var w=s/n;for(var i=0;i<n;i++){g.fillStyle=i%2?a:b;g.fillRect(0,i*w,s,w);g.fillStyle="rgba(0,0,0,.35)";g.fillRect(0,i*w,s,1.5);for(var j=0;j<40;j++){g.fillStyle="rgba(0,0,0,"+(Math.random()*.08)+")";g.fillRect(Math.random()*s,i*w+Math.random()*w,20+Math.random()*60,1)}}}}
function M(color,o){o=o||{};var m=new T.MeshStandardMaterial({color:color,roughness:o.r==null?.85:o.r,metalness:o.m||0,map:o.map||null,envMapIntensity:o.env==null?.22:o.env*.5});if(o.side)m.side=o.side;return m}
function E(color){return new T.MeshBasicMaterial({color:color})}
var BG=new T.BoxGeometry(1,1,1),ICO=new T.IcosahedronGeometry(1,2),SPH=new T.SphereGeometry(1,20,14);
function box(w,h,d,m,x,y,z,ry,p){var o=new T.Mesh(BG,m);o.scale.set(w,h,d);o.position.set(x,y,z);if(ry)o.rotation.y=ry;(p||scene).add(o);return o}
function cyl(rt,rb,h,m,x,y,z,seg,p){var o=new T.Mesh(new T.CylinderGeometry(rt,rb,h,seg||16),m);o.position.set(x,y,z);(p||scene).add(o);return o}
function ball(r,m,x,y,z,sy,p){var o=new T.Mesh(SPH,m);o.scale.set(r,r*(sy||1),r);o.position.set(x,y,z);(p||scene).add(o);return o}
function pl(color,i,dist,x,y,z){var l=new T.PointLight(color,i,dist,1.6);l.position.set(x,y,z);scene.add(l);return l}

/* ---------- materials ---------- */
var mStone=M(0xcfc4ae,{map:tex(256,speck("#cfc4ae",.1,2600),3,1)}),
mStoneV=M(0xc9bda6,{map:tex(256,tiles("#c9bda6","rgba(60,50,40,.45)",4),4,2)}),
mPlaster=M(0xd9d1c3,{map:tex(128,speck("#d9d1c3",.05,900))}),
mWoodV=M(0xffffff,{map:tex(256,slats("#7d5636","#6b4729",24),1,1),r:.7}),
mWoodV2=M(0xffffff,{map:tex(256,slats("#8a6040","#74502f",40),2,1),r:.7}),
mOak=M(0xffffff,{map:tex(256,planks("#9a7650","#8b6843",10),3,3),r:.55,env:.7}),
mWood=M(0x7a5434,{r:.65}),mWoodD=M(0x4a3221,{r:.6}),
mDark=M(0x1b1a18,{r:.5,m:.3}),mConc=M(0x57544e,{r:.9}),
mPave=M(0xffffff,{map:tex(256,tiles("#8f887b","rgba(30,28,24,.6)",4),6,2),r:.8}),
mPave2=M(0xffffff,{map:tex(256,tiles("#7f796e","rgba(30,28,24,.6)",2),1,1),r:.8}),
mGrass=M(0xffffff,{map:tex(256,speck("#141f13",.2,5000),90,90),r:1,env:.2}),
mAsph=M(0x15171a,{r:.95}),
mGlass=new T.MeshStandardMaterial({color:0x9fbccb,transparent:true,opacity:.13,roughness:.04,metalness:0,envMapIntensity:1.6,depthWrite:false}),
mSofa=M(0xb3a894,{r:1}),mCush=M(0x8f7d62,{r:1}),mCush2=M(0x566650,{r:1}),mVelvet=M(0x2f4a3f,{r:.9}),
mTrav=M(0xd6c8ad,{map:tex(128,speck("#d6c8ad",.12,1400)),r:.5,env:.8}),
mRug=M(0xffffff,{map:tex(256,function(g,s){speck("#b9aa90",.1,3000)(g,s);g.strokeStyle="rgba(80,62,40,.5)";g.lineWidth=3;for(var i=20;i<s/2;i+=26)g.strokeRect(i,i,s-2*i,s-2*i)}),r:1}),
mTerr=M(0xffffff,{map:tex(256,function(g,s){g.fillStyle="#b9ae9d";g.fillRect(0,0,s,s);var c=["#7c5b44","#e8e0d0","#4c5a4a","#c98f6a","#2f2c28"];for(var i=0;i<700;i++){g.fillStyle=c[i%5];g.beginPath();g.arc(Math.random()*s,Math.random()*s,1+Math.random()*3.5,0,7);g.fill()}},4,4),r:.35,env:.9}),
mTrunk=M(0x4a3f33,{r:1}),mPot=M(0x8c7a66,{r:.9}),mPotD=M(0x2a2826,{r:.7}),
mOl=[M(0x4f5a43,{r:1,env:.15}),M(0x3f4a38,{r:1,env:.15}),M(0x5a654c,{r:1,env:.15})],
mCyp=M(0x14241a,{r:1,env:.1}),mShrub=[M(0x21372a,{r:1,env:.15}),M(0x2a4530,{r:1,env:.15}),M(0x1b2d22,{r:1,env:.15})],
mLav=M(0x4a3f6e,{r:1}),mLeaf=M(0x2c4e33,{r:.8,env:.3}),
mBrass=M(0xc9a15e,{r:.3,m:.9,env:1.4}),
eWarm=E(0xffd39a),eWarm2=E(0xe9a55c),eSoft=E(0x7d532b),eFire=E(0xff7a2a),eCool=E(0x25364a),eWin=[E(0xc48a4c),E(0xa9743d),E(0xd69e60)];

/* ---------- sky, stars, environment ---------- */
(function(){var g=new T.SphereGeometry(380,32,20),pos=g.attributes.position,col=[],a=new T.Color(0x05080f),b=new T.Color(0x122036),c=new T.Color(0x3a465c),d=new T.Color(0x7a5a48),t=new T.Color();
for(var i=0;i<pos.count;i++){var y=pos.getY(i)/380;if(y>.35)t.copy(b).lerp(a,(y-.35)/.65);else if(y>.05)t.copy(c).lerp(b,(y-.05)/.3);else t.copy(d).lerp(c,Math.max(0,(y+.06)/.11));col.push(t.r,t.g,t.b)}
g.setAttribute("color",new T.Float32BufferAttribute(col,3));
var sky=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.BackSide,fog:false,depthWrite:false}));scene.add(sky);
var sp=[];for(i=0;i<700;i++){var u=rnd()*6.283,v=Math.acos(rnd()*.92),r=360;sp.push(r*Math.sin(v)*Math.cos(u),r*Math.cos(v)+10,r*Math.sin(v)*Math.sin(u))}
var sg=new T.BufferGeometry();sg.setAttribute("position",new T.Float32BufferAttribute(sp,3));
scene.add(new T.Points(sg,new T.PointsMaterial({color:0xdfe6ff,size:1.6,sizeAttenuation:false,fog:false,transparent:true,opacity:.8,depthWrite:false})));
try{var pm=new T.PMREMGenerator(renderer),es=new T.Scene();es.add(sky.clone());var wb=new T.Mesh(BG,E(0xffb060));wb.scale.set(60,6,60);wb.position.y=-12;es.add(wb);scene.environment=pm.fromScene(es,.03).texture;pm.dispose()}catch(e){}
})();
scene.add(new T.HemisphereLight(0x40557a,0x14110d,.3));
var moon=new T.DirectionalLight(0x9db4dc,.3);moon.position.set(-40,60,30);scene.add(moon);

/* ---------- ground, road, distant context ---------- */
var gr=new T.Mesh(new T.PlaneGeometry(700,700),mGrass);gr.rotation.x=-Math.PI/2;scene.add(gr);
box(700,.06,8,mAsph,20,.03,44);box(700,.16,2.4,mConc,20,.08,38.6);
box(150,2.3,.45,mStoneV,20,1.15,-11);
function cypress(x,z,h){var o=new T.Mesh(new T.ConeGeometry(h*.14,h,9),mCyp);o.position.set(x,h/2,z);scene.add(o)}
for(var i=0;i<34;i++)cypress(-34+i*3.1+rnd(),-13.5-rnd()*2,6+rnd()*5);
[[-30,-34,12,7,10],[-8,-38,16,6,9],[18,-36,12,8,9],[62,-30,14,11,12],[78,6,12,9,14],[-44,2,12,7,12]].forEach(function(h){box(h[2],h[3],h[4],M(0x2a2c30,{r:1}),h[0],h[3]/2,h[1]);for(var k=0;k<5;k++)if(rnd()>.35)box(1.3,1.2,.1,eWin[k%3],h[0]-h[2]/2+1.6+k*(h[2]-3)/4,1.6+Math.floor(rnd()*2)*2.8,h[1]+h[4]/2+.06)});

/* ---------- planting ---------- */
function olive(x,z,s){var g=new T.Group(),tr=cyl(.15*s,.28*s,2.3*s,mTrunk,0,1.15*s,0,7,g);tr.rotation.z=.1;
for(var i=0;i<16;i++){var b=new T.Mesh(ICO,mOl[i%3]),a=rnd()*6.283,r=rnd()*1.8*s,k=(.55+rnd()*.55)*s;b.position.set(Math.cos(a)*r,(2.7+rnd()*1.4)*s,Math.sin(a)*r);b.scale.set(k,k*.72,k);g.add(b)}
g.position.set(x,0,z);scene.add(g)}
function shrub(x,z,r,y){var o=new T.Mesh(ICO,mShrub[Math.floor(rnd()*3)]);o.scale.set(r,r*.7,r);o.position.set(x,(y||0)+r*.45,z);scene.add(o)}
function grassT(x,z,y){for(var i=0;i<4;i++){var o=new T.Mesh(new T.ConeGeometry(.16,.9+rnd()*.5,5),mShrub[1]);o.position.set(x+rnd()*.5-.25,(y||0)+.5,z+rnd()*.5-.25);o.rotation.z=rnd()*.5-.25;scene.add(o)}}
function lav(x,z){var o=new T.Mesh(ICO,mLav);o.scale.set(.3,.28,.3);o.position.set(x,.24,z);scene.add(o)}
function potPlant(x,y,z,s,p){cyl(.34*s,.26*s,.6*s,mPotD,x,y+.3*s,z,14,p);for(var i=0;i<16;i++){var o=new T.Mesh(ICO,mLeaf),a=rnd()*6.283,r=(.1+rnd()*.5)*s;o.scale.set(.2*s,.36*s,.07*s);o.rotation.set(rnd()-.5,a,rnd()-.5);o.position.set(x+Math.cos(a)*r,y+(.9+rnd()*1.3)*s,z+Math.sin(a)*r);(p||scene).add(o)}cyl(.03*s,.04*s,1.4*s,mTrunk,x,y+1.1*s,z,6,p)}
function bollard(x,z){cyl(.06,.06,.5,mDark,x,.25,z,8);box(.14,.08,.14,eWarm,x,.52,z)}

/* ---------- VILLA ---------- */
box(14.6,.3,10.6,mConc,0,.15,0);                                   // slab
var fl=box(14,.02,10,mOak,0,.31,0);
box(14.3,3.2,.3,mStone,0,1.9,-5);box(.3,3.2,10.3,mStone,-7,1.9,0);box(.3,3.2,2.6,mStone,7,1.9,-3.7);
box(16.4,.36,13,mPlaster,0,3.68,.9);box(16.5,.1,13.1,mDark,0,3.9,.9);  // first-floor slab with overhang
box(13.8,.04,9.8,mPlaster,0,3.48,0);
[-7.9,7.9].forEach(function(x){box(.16,3.4,.16,mDark,x,1.8,7.1)});
[[-4.5,5],[4.5,5]].forEach(function(p){box(5,3.2,.05,mGlass,p[0],1.9,5)});
[-7,-5.3,-3.6,-2,2,3.6,5.3,7].forEach(function(x){box(.07,3.2,.1,mDark,x,1.9,5)});box(14,.08,.1,mDark,0,3.46,5);
box(.05,3.2,3,mGlass,7,1.9,-.9);                                     // side glass, opening beyond
// upper volume
box(10.4,2.9,8.4,mWoodV,-2.2,5.3,-.8);box(10.8,.22,9,mDark,-2.2,6.86,-.8);
box(6.4,1.9,.08,eWin[0],-2.6,5.2,3.42);[-5.8,-4.2,-2.6,-1,.6].forEach(function(x){box(.06,1.9,.12,mDark,x,5.2,3.46)});
box(.08,1.5,3,eWin[1],3.02,5.3,-1);
box(5,1,.04,mGlass,5.5,4.4,7.2);box(.04,1,6,mGlass,8,4.4,4.2);box(5.1,.05,.07,mDark,5.5,4.92,7.2);
potPlant(6.2,3.95,5.6,.9);
// interior — living
box(5.4,.03,3.8,mRug,-1.4,.33,-.9);
box(4.2,.42,1.15,mSofa,-1.4,.55,-2.5);box(4.2,.55,.3,mSofa,-1.4,1,-2.95);box(1.15,.42,2.1,mSofa,-3.5,.55,-1.2);box(.3,.55,2.1,mSofa,-3.95,1,-1.2);
[[-2.6,mCush],[-1.4,mCush2],[-.2,mCush]].forEach(function(c){box(.55,.45,.2,c[1],c[0],1.02,-2.72,rnd()*.3-.15)});
cyl(.75,.75,.3,mTrav,-1.2,.48,-.6,28);cyl(.3,.3,.42,mTrav,.1,.54,-.9,20);cyl(.12,.16,.3,mBrass,-1.3,.78,-.6,12);
box(.95,.4,.95,mCush,2.3,.52,-1.9,.5);box(.95,.5,.2,mCush,2.6,.95,-2.3,.5);
var pend=new T.Mesh(SPH,eWarm);pend.scale.set(.5,.2,.5);pend.position.set(-1.2,2.95,-.7);scene.add(pend);cyl(.01,.01,.5,mDark,-1.2,3.25,-.7,4);
var Lliv=pl(0xffc58a,.95,15,-1.2,2.6,-.7);
box(8.4,3.1,.1,mWoodV2,-2.5,1.88,-4.8);                             // timber wall
box(3,1.15,.24,mDark,-1.6,.9,-4.7);var fire1=box(2.2,.36,.08,eFire,-1.6,.82,-4.57);
box(1.5,1,.05,M(0x2b3a36,{r:.6}),-1.6,2.25,-4.72);box(1.6,1.1,.03,mBrass,-1.6,2.25,-4.74);
[1,1.75,2.5].forEach(function(y){box(3.6,.05,.42,mWoodD,4.3,y,-4.62);box(3.5,.025,.04,eWarm,4.3,y-.04,-4.44);for(var k=0;k<5;k++){var h=.15+rnd()*.3;if(rnd()>.4)cyl(.07,.09,h,k%2?mTrav:mPotD,2.8+k*.72+rnd()*.2,y+.03+h/2,-4.62,10);else box(.3,h,.2,k%2?mCush2:mBrass,2.8+k*.72,y+.03+h/2,-4.62)}});
cyl(.015,.015,1.7,mDark,6.2,1.15,-4.2,6);cyl(.22,.3,.36,eWarm2,6.2,2.05,-4.2,16);cyl(.2,.2,.03,mDark,6.2,.32,-4.2,16);
potPlant(-6.1,.3,-4,1.25);potPlant(6.1,.3,-2.1,1);
// interior — dining
box(2.6,.07,1.05,mWoodD,-4.7,1.06,2.4);[[-5.8,2],[-3.6,2],[-5.8,2.8],[-3.6,2.8]].forEach(function(p){box(.07,.75,.07,mDark,p[0],.68,p[1])});
[-5.5,-4.7,-3.9].forEach(function(x){[1.55,3.25].forEach(function(z){box(.45,.06,.45,mCush,x,.76,z);box(.45,.5,.05,mCush,x,1.05,z+(z<2?-.2:.2));cyl(.02,.02,.44,mDark,x,.53,z,5)})});
[-5.4,-4.7,-4].forEach(function(x){cyl(.09,.13,.2,eWarm2,x,2.45,2.4,12);cyl(.008,.008,.95,mDark,x,3.02,2.4,4)});
cyl(.1,.14,.32,mTrav,-4.7,1.26,2.4,12);
pl(0xffc58a,.6,9,-4.7,2.2,2.4);

/* ---------- GARDEN ---------- */
box(17,.1,4.6,mPave,0,.05,7.3);
var pool=null;
try{pool=new T.Reflector(new T.PlaneGeometry(6,12.5),{clipBias:.003,textureWidth:mobile?384:640,textureHeight:mobile?768:1280,color:0x7f9aa3});pool.rotation.x=-Math.PI/2;pool.position.set(0,.09,15.85);scene.add(pool)}
catch(e){var w=new T.Mesh(new T.PlaneGeometry(6,12.5),M(0x0d2a33,{r:.08,env:2}));w.rotation.x=-Math.PI/2;w.position.set(0,.09,15.85);scene.add(w)}
box(6.7,.16,.35,mStone,0,.08,22.28);box(.35,.16,12.5,mStone,-3.17,.08,15.85);box(.35,.16,12.5,mStone,3.17,.08,15.85);
box(6,.3,.02,M(0x0a1c22,{r:.3}),0,-.08,15.85);
for(i=0;i<11;i++){box(1.5,.06,1.1,mPave2,-5,.03,10.3+i*1.55);box(1.5,.06,1.1,mPave2,5,.03,10.3+i*1.55)}
for(i=0;i<6;i++){bollard(-6.1,10.5+i*3.1);bollard(6.1,10.5+i*3.1)}
for(i=0;i<13;i++){lav(-3.9,10+i*1);lav(3.9,10+i*1)}
// pergola lounge
[[-14,5.2],[-8.2,5.2],[-14,10],[-8.2,10]].forEach(function(p){box(.18,2.7,.18,mWoodD,p[0],1.35,p[1])});
box(6.2,.2,.16,mWoodD,-11.1,2.75,5.2);box(6.2,.2,.16,mWoodD,-11.1,2.75,10);
for(i=0;i<17;i++)box(.09,.14,5.4,mWood,-13.9+i*.355,2.92,7.6);
box(7,.08,6,mPave,-11.1,.04,7.6);
box(4.2,.4,1,mSofa,-11.3,.32,5.9);box(4.2,.5,.26,mSofa,-11.3,.78,5.5);box(1,.4,2.6,mSofa,-13.4,.32,7.7);box(.26,.5,2.6,mSofa,-13.8,.78,7.7);
[-12.4,-11.3,-10.2].forEach(function(x,k){box(.5,.4,.18,k==1?mCush2:mCush,x,.78,5.72)});
box(2.2,.36,.8,mTrav,-11,.26,7.9);var fire2=box(1.6,.1,.3,eFire,-11,.47,7.9);
var flames=[];for(i=0;i<9;i++){var f=new T.Mesh(new T.ConeGeometry(.07,.3,5),eFire);f.position.set(-11.7+i*.175,.6,7.9);scene.add(f);flames.push(f)}
var Lfire=pl(0xff8a3a,1.3,12,-11,1,7.9);
box(.1,2.6,5,mWoodV2,-14.1,1.3,7.6);
potPlant(-8.6,.08,9.4,.8);
// trees and beds
olive(-17,13,1.25);olive(11.5,15,1.15);olive(10,27,1);olive(-12,29,1.1);
pl(0xffc98a,.9,9,-16,.6,14.5);pl(0xffc98a,.8,9,11,.6,16.5);
for(i=0;i<26;i++){var sx=(rnd()>.5?1:-1)*(7.5+rnd()*9),sz=11+rnd()*20;if(sx<0&&sx>-15&&sz<12)continue;rnd()>.45?shrub(sx,sz,.5+rnd()*.7):grassT(sx,sz)}
for(i=0;i<9;i++){shrub(-7.6-rnd(),-4+i*1.1,.6);}
[-20,-17.5,-15].forEach(function(x){cypress(x,3-rnd()*4,7+rnd()*3)});
for(i=0;i<14;i++)if(Math.abs(-19+i*3)>4)shrub(-19+i*3,33.5,.8+rnd()*.3);

/* ---------- CAFE ---------- */
var cx=24;
box(10.4,.2,8.4,mConc,cx,.1,0);box(10,.02,8,mTerr,cx,.21,0);
box(10.3,3.7,.3,mPlaster,cx,2.05,-4);box(.3,3.7,8.3,mPlaster,cx-5,2.05,0);box(.3,3.7,8.3,mPlaster,cx+5,2.05,0);
box(10.8,.3,9,mPlaster,cx,4.05,.2);box(10.9,.08,9.1,mDark,cx,4.24,.2);
box(3.6,3.5,.05,mGlass,cx-3.1,1.95,4);box(3.6,3.5,.05,mGlass,cx+3.1,1.95,4);
[-4.9,-3.1,-1.3,1.3,3.1,4.9].forEach(function(x){box(.07,3.5,.1,mDark,cx+x,1.95,4)});
box(10.4,.6,.2,mWoodV2,cx,3.55,4.12);
var aw=box(10,.07,2.3,mVelvet,cx,3.05,5.15);aw.rotation.x=.2;
box(.9,1.1,5.2,mWoodV2,cx-2.9,.76,-.4);box(1.1,.07,5.4,mTrav,cx-2.9,1.34,-.4);
[.9,1.6,2.3].forEach(function(y){box(.4,.05,5,mWoodD,cx-4.6,y+.4,-.4);box(.04,.025,4.9,eWarm,cx-4.42,y+.36,-.4);for(var k=0;k<9;k++)cyl(.05,.06,.3+rnd()*.14,k%3?mPotD:mBrass,cx-4.6,y+.6,-2.6+k*.55,8)});
[-2.2,-1,.2,1.4].forEach(function(z){cyl(.1,.17,.24,eWarm2,cx-2.9,2.5,z,12);cyl(.008,.008,1.3,mDark,cx-2.9,3.25,z,4);cyl(.2,.2,.05,mCush,cx-1.95,.98,z,14);cyl(.025,.025,.75,mBrass,cx-1.95,.6,z,6)});
function table(x,z,y){cyl(.42,.42,.04,mTrav,x,(y||.21)+.74,z,22);cyl(.035,.035,.74,mDark,x,(y||.21)+.37,z,8);cyl(.24,.24,.03,mDark,x,(y||.21)+.02,z,14)}
function chair(x,z,ry,y){var g=new T.Group();cyl(.22,.2,.06,mCush2,0,.46,0,14,g);box(.42,.42,.05,mWoodD,0,.76,-.2,0,g);[[-.16,-.16],[.16,-.16],[-.16,.16],[.16,.16]].forEach(function(p){cyl(.015,.015,.44,mDark,p[0],.22,p[1],4,g)});g.position.set(x,y||.21,z);g.rotation.y=ry;scene.add(g)}
[[25.6,.9],[27,-1.3],[25.3,-2.7]].forEach(function(p){table(p[0],p[1]);chair(p[0]-.65,p[1],1.57);chair(p[0]+.1,p[1]+.68,3.14)});
box(.7,.46,6.4,mVelvet,cx+4.45,.44,-.6);box(.18,.7,6.4,mVelvet,cx+4.76,.95,-.6);
var arch=new T.Mesh(new T.CircleGeometry(1.2,24,0,Math.PI),eSoft);arch.position.set(cx+.8,2.3,-3.83);scene.add(arch);box(2.4,2,.02,eSoft,cx+.8,1.3,-3.83);
[1,1.7].forEach(function(y){box(2.2,.04,.3,mWoodD,cx+.8,y,-3.7);for(var k=0;k<4;k++)cyl(.07,.09,.26,k%2?mTrav:mPotD,cx+.05+k*.5,y+.16,-3.7,10)});
potPlant(cx+3.6,.21,2.7,1.5);potPlant(cx-.2,.21,-3.2,.8);
var Lcafe=pl(0xffbe7c,1.05,14,cx+.6,2.9,-.2);pl(0xffbe7c,.55,9,cx-2.6,2.3,-.5);
box(11,.08,3,mPave,cx,.04,5.6);
table(20.9,5.9,.08);chair(20.2,5.9,1.57,.08);chair(21.6,5.9,-1.57,.08);table(27.2,5.9,.08);chair(26.5,5.9,1.57,.08);chair(27.9,5.9,-1.57,.08);
[22.4,25.6].forEach(function(x){box(.7,.6,.7,mPotD,x,.38,4.6);shrub(x,4.6,.5,.6)});
olive(31.5,9,.95);for(i=0;i<8;i++)shrub(14+rnd()*3,-3+rnd()*5,.5+rnd()*.5);for(i=0;i<7;i++)grassT(31+rnd()*4,2+rnd()*9);
for(i=0;i<5;i++)bollard(9.5+i*2.1,8.4+i*.25);

/* ---------- APARTMENT BUILDING ---------- */
var bx=44,FL=5,FH=3.1,G=3.7;
box(12,FL*FH,10,mPlaster,bx,G+FL*FH/2,-3);box(12.4,.25,10.4,mDark,bx,G+FL*FH+.12,-3);
box(3.4,G+FL*FH,.25,mWoodV2,bx-4.3,(G+FL*FH)/2,2.1);
box(.3,G,10,mStoneV,bx-6,G/2,-3);box(.3,G,10,mStoneV,bx+6,G/2,-3);box(12,G,.3,mWoodV2,bx,G/2,-6.5);
box(12,.12,10,mTrav,bx,.06,-3);
box(8.4,G-.3,.05,mGlass,bx+1.7,G/2,2);[-2.5,-.4,1.7,3.8,5.9].forEach(function(x){box(.07,G-.3,.1,mDark,bx+x,G/2,2)});
box(8,.06,.1,eWarm,bx+1.7,G-.25,-6.3);box(3.4,.5,.9,mTrav,bx+3.4,.4,-4.6);box(1,1,.4,mDark,bx-.2,.62,-4.8);
var lp=new T.Mesh(SPH,eWarm);lp.scale.set(.5,.5,.5);lp.position.set(bx+1.8,2.6,-2);scene.add(lp);
potPlant(bx+5,.12,-1,1.4);potPlant(bx-1.6,.12,-5.2,1.1);
pl(0xffc58a,1.1,13,bx+1.8,2.5,-2.2);
box(8.6,.24,4.4,mDark,bx+1.7,G+.02,4.1);box(8.4,.04,4.2,mWoodV2,bx+1.7,G-.12,4.1);
[-1.6,.6,2.8,5].forEach(function(x){cyl(.09,.09,.03,eWarm,bx+x,G-.15,4.6,10)});box(.16,G,.16,mDark,bx-2.4,G/2,6.1);box(.16,G,.16,mDark,bx+5.8,G/2,6.1);
pl(0xffc58a,.8,10,bx+1.7,3,5);
for(var f=0;f<FL;f++){var y0=G+f*FH;
box(8.6,.16,1.7,mPlaster,bx+1.7,y0+.08,2.8);box(8.6,.95,.04,mGlass,bx+1.7,y0+.65,3.62);box(8.7,.05,.07,mDark,bx+1.7,y0+1.14,3.62);
for(var k=0;k<5;k++){var lit=rnd()>.4;box(1.25,2,.06,lit?eWin[Math.floor(rnd()*3)]:eCool,bx-1.7+k*1.7,y0+1.3,2.04)}
for(k=0;k<3;k++)box(.06,1.5,1.1,rnd()>.5?eWin[k]:eCool,bx+6.04,y0+1.4,-6+k*2.6);
if(rnd()>.4)potPlant(bx+5.3,y0+.16,3,.55)}
box(5,.08,15,mPave,bx+1.7,.04,13.5);
[[-1.6],[5]].forEach(function(p){box(1.5,.5,13,mStone,bx+p[0],.25,13.5);for(var k=0;k<7;k++){k%2?shrub(bx+p[0],7.6+k*1.9,.6,.4):grassT(bx+p[0],7.6+k*1.9,.5)}});
for(i=0;i<5;i++){bollard(bx-.6,8+i*3);bollard(bx+4,8+i*3)}
olive(bx-7.5,7,1.1);olive(bx+8.5,14,1.2);pl(0xffc98a,.8,9,bx-6.4,.6,8.5);
for(i=0;i<8;i++)shrub(34+rnd()*4,-2+rnd()*8,.5+rnd()*.6);

/* ---------- post-processing ---------- */
var composer=null,bloom=null;
try{composer=new T.EffectComposer(renderer);composer.addPass(new T.RenderPass(scene,cam));bloom=new T.UnrealBloomPass(new T.Vector2(256,256),.5,.7,.86);composer.addPass(bloom);composer.addPass(new T.ShaderPass(T.GammaCorrectionShader))}catch(e){composer=null}

/* ---------- camera path ---------- */
var K=[[0,3,36, 0,3.1,0],[-7.5,2.8,26, -7,1.7,8],[-15,1.9,17.5, -11,1.3,7.4],[-5.2,1.9,11.2, -1,1.6,2],[.2,1.9,3.7, -1.6,1.4,-3],[3.7,1.9,.3, 12,1.6,2.2],[15.5,1.85,11.5, 24,1.95,1],[23.8,1.8,6.6, 23.4,1.5,-2],[39.5,1.9,19, 45,5.4,1],[35,14,38, 31,3,0],[20,31,60, 20,1,-2]];
var cp=new T.CatmullRomCurve3(K.map(function(k){return new T.Vector3(k[0],k[1],k[2])}),false,"catmullrom",.5),
cl=new T.CatmullRomCurve3(K.map(function(k){return new T.Vector3(k[3],k[4],k[5])}),false,"catmullrom",.5),
MAXT=(K.length-1)/2,SNAP=location.search.indexOf("snap")>-1,tgt=0,cur=0,P=new T.Vector3(),L=new T.Vector3(),first=true;
function camT(t){t=Math.max(0,Math.min(MAXT,t));var i=Math.floor(t),u=t-i;return i+.2*u+.8*u*u*u*u}
function size(){var w=canvas.clientWidth||window.innerWidth,h=canvas.clientHeight||window.innerHeight;renderer.setSize(w,h,false);if(composer)composer.setSize(w,h);cam.aspect=w/h;cam.fov=cam.aspect<.8?64:cam.aspect<1.3?54:44;cam.updateProjectionMatrix()}
window.addEventListener("resize",size);size();
var running=false,clock=new T.Clock(),api={ready:false};
function frame(){if(!running)return;requestAnimationFrame(frame);var t=clock.getElapsedTime();
cur+=(tgt-cur)*(first||SNAP?1:.085);first=false;var c=camT(cur)/MAXT;cp.getPoint(c,P);cl.getPoint(c,L);
cam.position.set(P.x+Math.sin(t*.31)*.07,P.y+Math.sin(t*.43)*.045,P.z);cam.lookAt(L.x+Math.sin(t*.23)*.08,L.y-(cam.aspect<.8&&cur<4.3?1:0),L.z);
var fl=.8+Math.sin(t*11)*.1+Math.sin(t*23.7)*.08;Lfire.intensity=1.4*fl;for(var i=0;i<flames.length;i++){flames[i].scale.y=.6+Math.abs(Math.sin(t*(7+i)+i*1.7))*1.2;flames[i].position.y=.52+flames[i].scale.y*.15}
fire1.scale.y=.3+fl*.08;
if(pool&&pool.isReflector)pool.visible=!(cur>1.7&&cur<4.2);
if(composer)composer.render();else renderer.render(scene,cam);
if(!api.ready){api.ready=true;if(api.onready)api.onready()}}
api.setT=function(t){tgt=t};
api.start=function(){if(!running){running=true;clock.getDelta();requestAnimationFrame(frame)}};
api.stop=function(){running=false};
return api};
