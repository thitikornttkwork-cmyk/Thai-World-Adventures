/* Original lightweight perspective-rendered 3D town. Geometry is built locally. */
const canvas=document.querySelector("#world"),ctx=canvas.getContext("2d",{alpha:false});
const G={x:0,z:-1.6,yaw:0,mode:3,pitch:.30,face:0,walking:false,keys:{},joy:[0,0],paused:true,camera:null,height:0,vy:0,running:false,runToggle:false,emote:"",emoteUntil:0,face:0};
const mesh=[],solid=[],trees=[],flowers=[],landmarks=[],props=[];
let W=1,H=1,DPR=1,phase=0,frame=0;
const rnd=(seed)=>{let x=Math.sin(seed*127.1+311.7)*43758.5453;return x-Math.floor(x)};
const colorShade=(s,k)=>{if(!s.startsWith("#"))return s;let h=s.slice(1);if(h.length===3)h=h.split("").map(c=>c+c).join("");const n=parseInt(h,16);return "#"+[n>>16,(n>>8)&255,n&255].map(v=>Math.max(0,Math.min(255,Math.round(v*k))).toString(16).padStart(2,"0")).join("")};
function poly(arr,c,into=mesh){let mx=0,mz=0;for(const p of arr){mx+=p[0];mz+=p[2]}into.push({p:arr,c,x:mx/arr.length,z:mz/arr.length})}
function box(x,y,z,w,h,d,c,into=mesh){let X=x+w/2,L=x-w/2,Y=y+h,Z=z+d/2,F=z-d/2;poly([[L,y,F],[X,y,F],[X,Y,F],[L,Y,F]],colorShade(c,.92),into);poly([[X,y,F],[X,y,Z],[X,Y,Z],[X,Y,F]],colorShade(c,.76),into);poly([[X,y,Z],[L,y,Z],[L,Y,Z],[X,Y,Z]],colorShade(c,.87),into);poly([[L,y,Z],[L,y,F],[L,Y,F],[L,Y,Z]],colorShade(c,.84),into);poly([[L,Y,F],[X,Y,F],[X,Y,Z],[L,Y,Z]],colorShade(c,1.13),into)}
function ground(x,z,w,d,c){poly([[x-w/2,.008,z-d/2],[x+w/2,.008,z-d/2],[x+w/2,.008,z+d/2],[x-w/2,.008,z+d/2]],c)}
function roof(x,y,z,w,d,h,c,into=mesh){let a=x-w/2,b=x+w/2,f=z-d/2,g=z+d/2;poly([[a,y,f],[b,y,f],[x,y+h,f]],colorShade(c,.8),into);poly([[b,y,g],[a,y,g],[x,y+h,g]],colorShade(c,.8),into);poly([[a,y,f],[x,y+h,f],[x,y+h,g],[a,y,g]],colorShade(c,1.10),into);poly([[b,y,f],[b,y,g],[x,y+h,g],[x,y+h,f]],colorShade(c,.91),into)}
function disk(x,y,z,rx,rz,c,into=mesh){const a=[];for(let i=0;i<14;i++){let t=i*Math.PI*2/14;a.push([x+Math.cos(t)*rx,y,z+Math.sin(t)*rz])}poly(a,c,into)}
function gem(x,y,z,rx,ry,rz,c,into=mesh){let top=[x,y+ry,z],bottom=[x,y-ry,z],n=7;let points=[];for(let i=0;i<n;i++){let t=i*2*Math.PI/n;points.push([x+Math.cos(t)*rx,y,z+Math.sin(t)*rz])}for(let i=0;i<n;i++){poly([top,points[i],points[(i+1)%n]],colorShade(c,1.05+.07*Math.sin(i*2)),into);poly([bottom,points[(i+1)%n],points[i]],colorShade(c,.88+.06*Math.sin(i*2)),into)}}
function fence(x,z,len){for(let i=0;i<=len;i+=1.2)box(x,0,z+i,.13,.85,.13,"#8d7561");box(x,.30,z+len/2,.1,.1,len,"#bc9976");box(x,.65,z+len/2,.1,.11,len,"#bc9976")}
function building(x,z,w,d,h,wall,roofC,label,type){let side=Math.sign(x),front=x-side*w/2;solid.push({x,z,w:w+.2,d:d+.2});disk(x,.018,z,w*.78,d*.70,"#78947b");box(x,0,z,w,h,d,wall);box(x,0,z,w+.13,.19,d+.22,"#8b9181");roof(x,h,z,w+.55,d+.65,1.7,roofC);box(x,h-.07,z,w+.65,.08,d+.74,"#eac278");if(type==="school"||type==="library"){roof(x,h+.72,z,w*.78,d*.81,1.55,roofC);box(x,h+.70,z,w*.80,.08,d*.83,"#f0c76d")}box(x,h-.12,z,w+.40,.18,d+.43,colorShade(roofC,.76));for(let i=0;i<Math.floor(d/1.6);i++){let q=z-d/2+.85+i*1.6;if(Math.abs(q-z)<.9){box(front-side*.04,0,q,.13,1.85,.95,"#76594a");box(front-side*.12,.84,q,.06,.12,.12,"#e5c88b")}else{box(front-side*.05,1.0,q,.17,1.1,.95,"#f6e8cb");box(front-side*.17,1.11,q,.05,.86,.76,"#65999e");box(front-side*.21,1.12,q,.05,.86,.045,"#e8d1ab");box(front-side*.23,1.50,q,.05,.04,.78,"#e8d1ab")}}
for(let i=0;i<Math.floor(w/1.5);i++){let q=x-w/2+.8+i*1.5;box(q,1.0,z-d/2-.05,.9,1.0,.13,"#e9d2af");box(q,1.1,z-d/2-.13,.74,.8,.05,"#78a8a7");}
if(type==="store"){box(front-side*.60,2.06,z,1.20,.22,d+.1,"#408e6f");box(front-side*.61,2.27,z,1.20,.12,d+.1,"#f8e9cf");box(front-side*.61,2.39,z,1.20,.14,d+.1,"#82b5c4");for(let q of [-d/2+.25,d/2-.25])box(front-side*1.05,0,z+q,.10,2.1,.1,"#d1dbca")}
else{box(front-side*.55,1.98,z,1.25,.14,1.75,roofC);box(front-side*1.03,0,z-.74,.10,2,.10,"#95785c");box(front-side*1.03,0,z+.74,.10,2,.10,"#95785c")}
landmarks.push({x:front-side*.23,y:h+.1,z,label,type});}
function canopy(x,y,z,rx,ry,rz,c){let rings=[];for(let [h,r] of [[-.89,.31],[-.48,.80],[.32,1.0],[.85,.58]]){let ring=[];for(let i=0;i<7;i++){let a=i*2*Math.PI/7;ring.push([x+Math.cos(a)*rx*r,y+h*ry,z+Math.sin(a)*rz*r])}rings.push(ring)}for(let j=0;j<3;j++)for(let i=0;i<7;i++)poly([rings[j][i],rings[j][(i+1)%7],rings[j+1][(i+1)%7],rings[j+1][i]],colorShade(c,.9+j*.06+.045*Math.sin(i*2)));poly(rings[3],colorShade(c,1.13));poly(rings[0],colorShade(c,.84))}
const characterImages=[],natureImages=[],animImages=[];
function loadSprite(file){let img=new Image();img.src="assets/"+file+".webp";return img}
for(let i=0;i<8;i++){characterImages.push(loadSprite("person-"+i));animImages.push(loadSprite("anim-"+i))}
for(let i=0;i<6;i++)natureImages.push(loadSprite("nature-"+i))
const themeRoot="https://thai-language-world.vercel.app/adventures/theme/",themePic=(n)=>{let i=new Image();i.src=themeRoot+n+".webp";return i},heroMotion=Array.from({length:2},(_,a)=>Array.from({length:8},(_,f)=>themePic("th-hero-"+a+"-"+f))),beastMotion=Array.from({length:4},(_,a)=>Array.from({length:2},(_,f)=>themePic("th-beast-"+a+"-"+f)));
const countryRoster=Array.from({length:4},()=>Array(4));const rosterSheet=themePic("th-roster");rosterSheet.onload=()=>{const cw=rosterSheet.naturalWidth/4,ch=rosterSheet.naturalHeight/4;for(let i=0;i<4;i++)for(let j=0;j<4;j++){const c=document.createElement("canvas");c.width=cw;c.height=ch;c.getContext("2d").drawImage(rosterSheet,j*cw,i*ch,cw,ch,0,0,cw,ch);c.complete=true;c.naturalWidth=c.width;c.naturalHeight=c.height;c.rigKey="th-roster-"+i+"-"+j;countryRoster[i][j]=c}};
 const npcMotion=Array.from({length:4},(_,a)=>Array.from({length:6},(_,f)=>loadSprite("walk-"+a+"-"+f)));
const animalMotion=Array.from({length:5},(_,a)=>Array.from({length:4},(_,f)=>loadSprite("pet-"+a+"-"+f)));
const decorImages=Array.from({length:9},(_,i)=>loadSprite("decor-"+i));
const addProp=(x,z,h,type)=>props.push({x,z,h,type});
function tree(x,z,seed,pink=true){let h=3.8+rnd(seed)*1.2;trees.push({x,z,h,type:pink?Math.floor(rnd(seed+17)*2):2});disk(x,.023,z,1.15,.85,"#789b7b")}
function lantern(x,z){box(x,0,z,.12,2.65,.12,"#544d4a");box(x,2.52,z,.43,.58,.42,"#e0aa82");box(x,2.49,z,.50,.10,.51,"#564b49");box(x,3.10,z,.50,.10,.51,"#564b49");}
function bench(x,z){box(x,.42,z,1.25,.13,.44,"#ab8a6b");box(x,.70,z+.21,1.25,.42,.08,"#ab8a6b");box(x-.48,0,z,.13,.42,.2,"#596967");box(x+.48,0,z,.13,.42,.2,"#596967")}
function stall(x,z,c){box(x,0,z,2.3,.95,1.5,"#b99d7c");box(x,.96,z,2.42,.12,1.61,"#e3c6a0");for(let dx of [-1.03,1.03])for(let dz of [-.63,.63])box(x+dx,.98,z+dz,.10,1.22,.10,"#85664d");roof(x,2.18,z,2.7,1.85,.54,c);for(let q=-.75;q<=.75;q+=.5)box(x+q,1.08,z,.26,.18,.29,"#e8b5a0")}
function planter(x,z,w=.9){box(x,.01,z,w,.23,.56,"#aa795b");box(x,.20,z,w+.05,.06,.61,"#ba9676");for(let i=0;i<5;i++){let px=x-w*.4+i*w*.2;gem(px,.43,z,.15,.18,.13,["#f0a6ba","#f9e0ae","#d2b0e8"][i%3]);gem(px,.27,z,.13,.09,.16,"#5f986c")}}
function bollard(x,z){box(x,0,z,.14,.62,.14,"#687779");box(x,.46,z,.15,.085,.15,"#f4d9ab")}
function paving(x,z,w,d){ground(x,z,w,d,"#dacbb2");for(let tz=z-d/2+.4;tz<z+d/2;tz+=.75)ground(x,tz,w,.035,"#b9aa94")}
function extraDecor(){
 // Small streetside plazas and decorative objects, clear of the walking lanes.
 for(let side of [-1,1]){
  for(let z of [3.5,9,17,25.5,31,37,46,52,62]){let x=side*4.27;planter(x,z,.72);if(z%2===0)bollard(side*3.3,z+.7)}
  for(let z of [5.2,16.7,27.4,37.5]){box(side*4.45,0,z,.16,.95,.16,"#686266");box(side*4.45,.8,z,.55,.40,.09,"#c58c99")}
 }
 // Neighborhood props: station sign, café terrace, bicycles, flower shop,
 // vending machines, benches, stone lanterns, shrine wishes, stalls.
 for(let [x,z,h,i] of [
 [4.45,-3.8,1.65,6],[-4.65,1.5,1.75,2],[-4.58,-3.5,1.25,1],[4.55,4,1.75,0],
 [4.6,10.4,1.25,3],[-4.7,15.3,1.15,1],[4.65,19.3,1.85,0],[-4.65,23.7,1.4,3],
 [-4.6,30.2,1.2,6],[4.65,34,1.95,2],[-4.6,36.5,1.1,7],
 [6.5,40,1.1,4],[6.5,47,1.1,4],[12.7,47,1.55,8],[12.8,40,1.0,7],
 [-4.7,49,1.3,3],[4.6,51,2.15,5],[-4.7,58,2.0,5],[5.0,60,1.55,8]]) addProp(x,z,h,i);
 // Pond path, stepping stones, reeds, lily pads, round stone ornaments.
 for(let i=0;i<17;i++){let a=i*Math.PI*2/17;disk(11+Math.cos(a)*3.4,.037,44+Math.sin(a)*2.75,.30,.23,"#a1a9a0")}
 for(let i=0;i<9;i++){let a=i*1.9;let x=11+Math.cos(a)*1.95,z=44+Math.sin(a)*1.45;disk(x,.043,z,.21,.15,"#6f9b6b");if(i%3===0)gem(x,.09,z,.10,.10,.10,"#ecb5c5")}
 for(let z of [40.3,47.6]){for(let i=0;i<5;i++)disk(7+i*.7,.037,z,.30,.25,"#e5d5ba")}
 // Warm strings of festival lanterns across the market, with alternating flags.
 for(let j=0;j<3;j++){let z=54+j*4;for(let s of [-1,1])box(s*3.3,0,z,.12,3.1,.12,"#80574a");box(0,3.03,z,6.62,.036,.04,"#695452");for(let i=0;i<9;i++){let x=-3.2+i*.8;gem(x,2.83-Math.sin(i*Math.PI/8)*.12,z,.17,.24,.17,i%2?"#f7d0a1":"#e78486")}}
 for(let z of [9,19,30,41,52]) for(let s of [-1,1]) {paving(s*3.68,z,.88,1.7);disk(s*4.15,.019,z,.12,.16,"#aab7a7")}
}
function build(){for(let z=-18;z<76;z+=4){for(let x=-26;x<27;x+=4)ground(x,z,4.02,4.02,["#93b996","#98bb98","#a1c39f","#9bbb95"][Math.floor(rnd(x+z*12)*4)]);ground(0,z,6.25,4.02,"#c49a70");ground(-3.64,z,.97,4.02,"#e2d7be");ground(3.64,z,.97,4.02,"#e2d7be");for(let s of [-1,1]){ground(s*3.11,z,.12,4.02,"#e9e0cf");ground(s*4.18,z,.12,4.02,"#b7b69d")}}
for(let z=-12;z<66;z+=3){ground(0,z,.08,1.15,"#ead1a0");for(let s of [-1,1]){ground(s*3.65,z,1,.045,"#c7baa4");if(z%6===0)lantern(s*4.30,z)}}
for(let z of [6,18,29,39,50])for(let i=0;i<8;i++)ground(-2.55+i*.72,z,.38,.75,"#e7e2d2");
building(8.3,0,6.4,7.6,3.5,"#eee0c2","#506c73","สถานีรถไฟ","station");
building(-9,0,6.5,7,3,"#e0bca9","#826e79","ร้านกาแฟมะลิ");
building(-10.1,12,9.2,10,4.3,"#e1d2ba","#6c8d9a","โรงเรียน","school");
building(8.6,12,6.1,7,3.1,"#eddec6","#866d61","ร้านดอกไม้");
building(8.5,22,6.5,8.2,3.5,"#ebeadb","#78988a","ศูนย์ภาษาไทย","store");
building(-8.8,22,6.5,7,3.1,"#e9d1b5","#b57e79","ร้านอาหาร");
building(-9.1,33,7.1,9.3,4.0,"#c7d9cb","#50777a","สนามบินจำลอง","library");
building(9.3,33,7.0,8.3,3.0,"#dfc6ac","#706b86","คลินิก");
building(-8.7,43,6.3,6.5,3.1,"#e4d0b7","#7c8e7c","บ้านชุมชน");building(9,45,5.8,5.4,3.1,"#f6e5ba","#b56549","วัดบ้านมะลิ","school");building(-8.8,52,5.8,5.8,2.7,"#d7c7e5","#826c8f","บ้านหมอดู");building(9.3,63,5.9,5.5,3.0,"#e6c797","#ad6d4d","ตลาดเย็น","store");for(let j=0;j<3;j++)roof(9,4.1+j*.72,45,3.8-j*.85,4.0-j*.9,1.2,"#b46542");gem(9,7.1,45,.10,.65,.10,"#e7c16b");
// Distinct riverside layout: a navigable canal district, three wooden bridges
// and a parallel village footpath (instead of a duplicate Japanese avenue).
for(let z=-9;z<66;z+=3){poly([[13.8,.028,z-1.5],[16.9,.028,z-1.5],[16.9,.028,z+1.5],[13.8,.028,z+1.5]],z%2===0?"#67a6ad":"#78b8b8");poly([[-16.4,.021,z-1.5],[-13.0,.021,z-1.5],[-13.0,.021,z+1.5],[-16.4,.021,z+1.5]],"#c2a575");for(let k=0;k<3;k++){let xx=14.2+k*.85;poly([[xx,.035,z],[xx+.45,.035,z+.10],[xx+.46,.035,z+.16],[xx,.035,z+.06]],"#a8d2c6")}}
for(let [a,b] of [[-11,8],[12,29],[33,49],[53,66]])solid.push({x:15.35,z:(a+b)/2,w:3.1,d:b-a,kind:"canal"});
for(let z of [10,31,51]){box(15.35,.005,z,3.55,.095,2.75,"#9d633d");for(let j=0;j<8;j++)box(15.35,.09,z-1.2+j*.34,3.52,.035,.027,"#d5ab77");for(let j of [-1,1]){box(15.35,.18,z+j*1.29,3.6,.35,.08,"#a87040");for(let k of [-1,1])box(15.35+k*1.65,.11,z+j*1.29,.11,.65,.11,"#704a36");}}
for(let z of [10,31,51]){ground(-5.0,z,8.9,2.45,"#c6a578");ground(5.0,z,8.9,2.45,"#c6a578");}
for(let z of [5,25,45,63]){box(15.35,.05,z,.68,.12,1.8,"#ae6c43");box(15.35,.17,z,.40,.10,1.43,"#d9a266");}
// Original Thai courtyard: brick, temple boundary and riverside market.
for(let z of [18,42,58]){ground(0,z,8.2,4.1,"#c8a17e");for(let x of [-3.6,3.6]){box(x,0,z,.65,.45,.65,"#ba784a");gem(x,.49,z,.31,.22,.31,"#e6c36d");}}
for(let z=5;z<64;z+=8){for(let side of [-1,1]){let x=side*4.65;box(x,0,z,.14,2.05,.14,"#845632");box(x,1.86,z,.77,.12,.77,"#a76c37");gem(x,2.1,z,.23,.27,.23,"#e5bd64");}}
for(let z=-10;z<=65;z+=7)for(let side of [-1,1]){let x=side*(4.8+rnd(z+side)*.6);tree(x,z+.5,z+side*6,z%3===0)}
for(let z=2;z<65;z+=12){tree(-15.5,z,z*4,false);tree(17.6,z,z*7,false)}
ground(10.5,44,12,9,"#a6c4a0");disk(11,.028,44,3.0,2.35,"#80b7bd");disk(11,.032,44,2.73,2.06,"#93c7c8");bench(7.3,44);bench(10,47);fence(16.2,39,10);tree(14,40,18,true);tree(14,47,81,true);
for(let i=0;i<5;i++){stall(7.4,49+i*3,["#bc6675","#71969b","#d09b71"][i%3]);stall(-7.4,52+i*3,["#789b81","#bd7788","#7b88a8"][i%3])}
for(let s of [-1,1]){box(s*2.65,0,56,.40,3.5,.40,"#ac7041");box(s*2.65,3.25,56,.60,.22,.60,"#d9b76a");box(s*2.65,0,56,.72,.42,.72,"#c99755")}roof(0,3.45,56,6.6,1.9,1.20,"#ad5530");roof(0,4.18,56,4.9,1.6,.92,"#c9703a");gem(0,5.45,56,.18,.45,.18,"#f0cb70");
for(let z=3;z<60;z+=9)for(let side of [-1,1]){let x=side*5.4;box(x,.02,z,.85,.20,.55,"#966d57");for(let n=0;n<5;n++)gem(x-.3+n*.15,.34,z,.12,.17,.12,["#f7d8a6","#eab3bf","#f0e5ba"][n%3])}
for(let i=0;i<25;i++){let x=(rnd(i*8)-.5)*54,z=9+rnd(i*7)*61;if(Math.abs(x)>17)tree(x,z,i+100,false)}
extraDecor();
}
build();
function resize(){DPR=Math.min(matchMedia("(any-pointer:coarse)").matches?1.25:1.7,devicePixelRatio||1);W=canvas.clientWidth||innerWidth;H=canvas.clientHeight||innerHeight;canvas.width=Math.round(W*DPR);canvas.height=Math.round(H*DPR);ctx.setTransform(DPR,0,0,DPR,0,0)}
addEventListener("resize",resize);resize();
function camera(){let sy=Math.sin(G.yaw),cy=Math.cos(G.yaw),third=G.mode===3,dist=third?6.3:0;if(third)while(dist>1.2&&!canWalk(G.x-sy*dist,G.z-cy*dist))dist-=.4;let cx=G.x-sy*dist,cz=G.z-cy*dist,cyy=(third?4.1:1.64)+G.height*.55,p=third?G.pitch:Math.max(-.65,Math.min(.65,G.pitch-.30));return {x:cx,z:cz,y:cyy,sy,cy,sp:Math.sin(p),cp:Math.cos(p),f:Math.min(W,H)*.95,ox:W*.5,oy:H*.49}}
function transform(p,C){let dx=p[0]-C.x,dz=p[2]-C.z,dy=p[1]-C.y;let side=dx*C.cy-dz*C.sy,front=dx*C.sy+dz*C.cy;return [side,dy*C.cp+front*C.sp,front*C.cp-dy*C.sp]}
function project(p,C){let q=transform(p,C);if(q[2]<.15)return null;return [C.ox+q[0]*C.f/q[2],C.oy-q[1]*C.f/q[2],q[2]]}
function clip(points){let r=[];for(let i=0;i<points.length;i++){let a=points[i],b=points[(i+1)%points.length],ia=a[2]>=.16,ib=b[2]>=.16;if(ia)r.push(a);if(ia!==ib){let t=(.16-a[2])/(b[2]-a[2]);r.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,.16])}}return r}
function drawPoly(o,C,list){let pts=o.p.map(p=>transform(p,C));if(pts.every(p=>p[2]<.16)||pts.every(p=>p[2]>48))return;let z=pts.reduce((a,p)=>a+p[2],0)/pts.length;pts=clip(pts);if(pts.length<3)return;let coords=pts.map(p=>[C.ox+p[0]*C.f/p[2],C.oy-p[1]*C.f/p[2]]);if(coords.every(p=>p[0]<-2)||coords.every(p=>p[0]>W+2)||coords.every(p=>p[1]<-2)||coords.every(p=>p[1]>H+2))return;list.push({z,coords,c:o.c})}
function pushSprite(list,C,o){
 const p=project([o.x,o.height||0,o.z],C),t=project([o.x,(o.height||0)+o.h,o.z],C);
 if(!p||!t||p[2]>46||!o.img?.complete||!o.img.naturalWidth)return;
 let h=Math.abs(p[1]-t[1]); if(h<3||h>H*3)return;
 let w=h*o.img.naturalWidth/o.img.naturalHeight;
 if(p[0]+w<0||p[0]-w>W||p[1]<-10||p[1]-h>H+10)return;
 list.push({...o,z:p[2],sx:p[0],sy:p[1],w,h});
}
function facing(face){const a=Math.atan2(Math.sin(face-G.yaw),Math.cos(face-G.yaw));return Math.abs(a)<.8?1:Math.abs(a)>2.35?0:a>0?3:2}
const ready=img=>img?.complete&&img.naturalWidth;
function avatarImage(avatar,face,moving,running,emote,stride=0,hero=false,height=0){
 let dir=emote==="spin"?[0,3,1,2][Math.floor(phase*6)%4]:facing(face),idx=avatar>0?avatar+3:dir,step=Math.floor(stride)%2;
 if(hero){let f=height>.05?7:emote==="sit"?6:emote==="wave"?4:emote==="bow"?0:emote==="dance"||emote==="cheer"||emote==="heart"||emote==="cast"||emote==="stretch"?5:dir===1?1:dir===0?0:moving?2+Math.floor((stride||phase*6))%2:2;let img=heroMotion[avatar%2]?.[f];if(ready(img))return {img,mirror:dir===2&&f>=2&&f<=3};let first=heroMotion[avatar%2]?.find(ready);return {img:first,mirror:false};}
 if(!hero){let row=countryRoster[Math.max(0,avatar-2)%4],f=dir===0?0:dir===1?1:moving?2+step:2;if(ready(row?.[f]))return {img:row[f],mirror:dir===2};return {img:row?.find(ready),mirror:false};}
 if(avatar===0){
  let anim=-1;
  if(emote==="wave")anim=6;else if(emote==="bow")anim=7;
  else if(moving){if(dir===0)anim=step;else if(dir===1)anim=2+step;else anim=dir===2?4:5}
  if(ready(animImages[anim]))return {img:animImages[anim],mirror:false};
 }else {
  let row=npcMotion[avatar-1],a=dir===0?(moving?step:0):dir===1?2+(moving?step:0):4+(moving?step:0);
  if(ready(row?.[a]))return {img:row[a],mirror:dir===2};
 }
 return {img:characterImages[idx]||characterImages[0],mirror:false};
}
function actor(list,flat,C,o){
 let emote=o.emote||"",moving=!!o.moving,running=!!o.running,base=o.height||0;
 const art=avatarImage(o.avatar||0,o.face||0,moving,running,emote,o.stride??phase*(running?11:6)+(o.seed||0),!!(o.self||o.online),o.jumpHeight??o.height??0);
 // Real alternating strides have their feet anchored to the ground. Only jump/emotes move vertically.
 let lift=0;
 const shadow=project([o.x,.025,o.z],C);
 if(shadow&&shadow[2]<46)flat.push({shadow:true,z:shadow[2],sx:shadow[0],sy:shadow[1],w:Math.max(3,C.f*.38/shadow[2]),opacity:Math.max(.12,.28-base*.10)});
 pushSprite(list,C,{...o,...art,h:1.62,kind:"person",height:base+lift,lean:0,emote,motionHero:true,motionDir:emote==="spin"?[0,3,1,2][Math.floor(phase*6)%4]:facing(o.face||0),motionMoving:moving,motionRunning:running,motionStride:o.stride??null,air:(o.jumpHeight??0)>.05});
}
// Original artwork is rendered as an articulated 2D cutout; the gait drives
// each foot independently, rather than sliding an unanimated billboard.
// Render the original character artwork only. No replacement pants, skin,
// shoes or drawn limbs. All motion is a texture-preserving sprite mesh.
const spriteMetrics={"en-hero-0-7":[6,5,151,153,79.0,65.2,40.8,0.73],"fr-hero-0-4":[31,8,115,219,94.0,91.5,46.0,0.7],"th-hero-0-7":[23,41,117,186,79.5,40.5,23.0,0.67],"ja-hero-0-3":[15,10,118,197,67.5,72.0,66.8,0.73],"en-hero-0-0":[28,10,107,197,82.0,81.0,34.8,0.73],"fr-hero-0-5":[18,5,142,222,93.5,75.0,20.0,0.7],"fr-hero-1-2":[31,27,122,200,83.0,92.2,67.0,0.78],"en-hero-1-1":[27,5,112,195,82.0,82.8,20.2,0.78],"zh-hero-1-0":[39,9,115,218,94.0,101.5,23.0,0.91],"fr-hero-1-5":[20,16,144,211,101.5,79.2,19.2,0.78],"en-hero-1-7":[5,24,156,158,81.5,65.0,47.8,0.78],"ja-hero-1-3":[21,5,117,196,73.0,78.0,68.2,0.75],"th-hero-0-2":[20,7,124,220,79.0,80.8,71.2,0.67],"th-hero-0-5":[4,9,156,218,67.5,58.8,37.0,0.67],"th-hero-1-6":[26,59,134,168,88.5,50.5,64.0,0.87],"zh-hero-1-7":[12,46,169,181,99.0,137.0,48.5,0.91],"fr-hero-1-0":[48,26,88,201,91.5,92.0,25.8,0.78],"zh-hero-1-4":[33,5,126,222,101.0,104.0,23.0,0.91],"en-hero-0-1":[31,10,100,196,80.5,80.0,36.5,0.73],"zh-hero-1-6":[12,69,169,158,94.0,94.0,0,0.91],"fr-hero-1-7":[28,23,128,176,80.0,72.5,15.0,0.78],"en-hero-0-3":[12,13,138,193,82.0,90.5,70.0,0.73],"zh-hero-0-6":[7,64,163,163,93.0,25.5,74.0,0.88],"ja-hero-1-7":[6,35,148,183,72.5,66.5,35.2,0.75],"ja-hero-0-1":[26,10,96,198,73.5,75.0,34.2,0.73],"en-hero-1-0":[25,5,116,195,83.5,83.5,20.2,0.78],"fr-hero-0-7":[6,21,166,182,90.0,67.0,39.2,0.7],"zh-hero-1-1":[37,9,119,218,97.0,97.0,24.5,0.91],"th-hero-1-2":[32,7,121,220,95.5,90.5,74.5,0.87],"fr-hero-0-1":[43,8,92,219,88.5,89.5,32.0,0.7],"ja-hero-1-2":[19,30,121,197,80.0,75.5,78.2,0.75],"ja-hero-1-4":[31,21,116,206,92.5,88.0,20.0,0.75],"ja-hero-0-4":[31,5,101,191,91.0,82.5,37.2,0.73],"fr-hero-0-6":[4,52,170,175,102.0,76.0,34.0,0.7],"zh-hero-1-5":[4,8,185,219,105.0,98.5,29.0,0.91],"ja-hero-0-5":[7,5,130,191,61.5,82.0,28.2,0.73],"fr-hero-1-1":[55,5,87,200,100.5,101.0,25.0,0.78],"th-hero-0-0":[38,5,88,222,83.5,78.0,40.8,0.67],"ja-hero-1-0":[35,5,90,198,80.0,80.5,18.8,0.75],"ja-hero-1-1":[34,5,91,197,79.0,78.5,19.8,0.75],"fr-hero-0-0":[42,7,94,220,88.5,88.0,42.5,0.7],"en-hero-0-5":[11,5,141,195,75.5,66.0,17.2,0.73],"ja-hero-0-0":[26,10,96,198,73.5,73.0,35.5,0.73],"fr-hero-1-4":[38,17,108,210,97.5,97.0,30.5,0.78],"zh-hero-0-4":[32,5,114,222,86.0,91.0,41.0,0.88],"zh-hero-1-3":[26,14,141,213,93.5,104.0,78.0,0.91],"th-hero-0-1":[41,5,82,222,83.0,81.5,38.8,0.67],"en-hero-0-4":[24,5,114,195,79.5,83.5,38.5,0.73],"fr-hero-0-3":[22,8,134,219,80.5,88.8,81.8,0.7],"zh-hero-0-5":[4,8,170,219,93.0,79.8,18.5,0.88],"ja-hero-1-6":[12,59,136,168,77.5,100.5,49.5,0.75],"ja-hero-1-5":[22,22,133,205,76.5,92.2,26.2,0.75],"th-hero-1-5":[4,5,178,222,82.0,64.5,40.5,0.87],"en-hero-1-6":[4,76,158,151,79.5,79.5,0,0.78],"en-hero-1-5":[6,24,153,203,78.0,67.5,14.5,0.78],"zh-hero-0-1":[38,6,102,221,86.5,86.0,39.5,0.88],"ja-hero-0-7":[11,5,126,154,66.0,57.5,33.0,0.73],"th-hero-0-4":[38,13,87,214,88.0,78.0,21.5,0.67],"en-hero-1-3":[12,5,142,195,69.5,93.2,75.5,0.78],"fr-hero-1-3":[28,30,129,197,89.0,92.2,80.2,0.78],"en-hero-1-4":[24,24,117,203,84.0,87.5,23.2,0.78],"zh-hero-0-2":[21,7,136,220,88.0,95.2,70.2,0.88],"th-hero-1-7":[27,43,131,184,84.5,97.0,21.0,0.87],"th-hero-1-0":[53,5,80,222,91.0,89.0,17.5,0.87],"th-hero-1-3":[31,10,124,217,93.0,90.8,80.2,0.87],"ja-hero-0-6":[9,35,131,155,75.5,97.5,52.0,0.73],"en-hero-0-6":[4,55,155,145,88.0,88.0,0,0.73],"fr-hero-0-2":[22,8,134,219,77.0,88.0,76.2,0.7],"zh-hero-1-2":[28,12,136,215,97.0,105.0,70.8,0.91],"fr-hero-1-6":[4,59,177,168,88.5,108.0,64.0,0.78],"th-hero-1-4":[52,6,81,221,93.5,90.0,11.8,0.87],"zh-hero-0-7":[13,29,152,198,80.5,108.8,25.8,0.88],"en-hero-0-2":[11,34,140,193,78.5,93.8,69.8,0.73],"th-hero-1-1":[50,7,85,220,94.5,94.5,0,0.87],"th-hero-0-3":[20,9,124,218,79.5,82.5,70.8,0.67],"th-hero-0-6":[21,60,121,167,84.5,79.0,41.0,0.67],"zh-hero-0-0":[37,5,103,222,87.5,89.0,42.2,0.88],"en-hero-1-2":[14,32,138,195,77.5,93.2,70.2,0.78],"zh-hero-0-3":[19,7,140,220,81.0,95.2,75.8,0.88],"ja-hero-0-2":[14,29,120,198,69.5,72.8,72.8,0.73],"ja-roster-0-0":[32,8,126,278,95.5,94.5,32.5,0.7],"ja-roster-0-1":[34,8,124,278,96.5,99.5,40.5,0.7],"ja-roster-0-2":[30,8,131,278,97.5,99.5,62.8,0.7],"ja-roster-0-3":[29,8,134,278,94.0,94.2,73.5,0.7],"ja-roster-1-0":[27,8,137,278,84.5,90.5,20.0,0.73],"ja-roster-1-1":[29,8,133,278,104.0,102.2,24.2,0.73],"ja-roster-1-2":[14,8,163,278,110.0,104.0,98.5,0.73],"ja-roster-1-3":[20,9,152,277,113.0,100.5,61.2,0.73],"ja-roster-2-0":[36,8,119,278,98.0,98.5,52.2,0.75],"ja-roster-2-1":[40,8,111,278,93.5,92.5,45.0,0.75],"ja-roster-2-2":[20,8,151,278,104.5,92.0,101.0,0.75],"ja-roster-2-3":[26,8,140,278,98.0,93.8,83.5,0.75],"ja-roster-3-0":[35,8,122,278,95.5,108.0,25.2,0.91],"ja-roster-3-1":[39,8,113,278,95.5,97.5,21.5,0.91],"ja-roster-3-2":[18,8,156,278,106.5,113.2,86.8,0.91],"ja-roster-3-3":[14,8,163,278,77.0,107.5,86.2,0.91],"th-roster-0-0":[41,8,110,278,95.5,96.0,49.2,0.68],"th-roster-0-1":[40,8,111,278,95.5,95.5,47.2,0.68],"th-roster-0-2":[28,8,136,278,90.5,94.2,67.2,0.68],"th-roster-0-3":[27,8,138,278,87.5,92.2,74.5,0.68],"th-roster-1-0":[35,8,122,278,96.5,95.5,32.0,0.91],"th-roster-1-1":[37,8,118,278,89.0,90.5,31.8,0.91],"th-roster-1-2":[25,8,142,278,96.0,98.0,67.5,0.91],"th-roster-1-3":[25,8,142,278,94.0,95.0,73.0,0.91],"th-roster-2-0":[35,8,121,278,95.0,95.2,49.0,0.69],"th-roster-2-1":[36,8,120,278,95.5,96.0,46.0,0.69],"th-roster-2-2":[22,8,147,278,83.0,95.5,75.5,0.69],"th-roster-2-3":[22,8,148,278,88.0,94.0,76.2,0.69],"th-roster-3-0":[43,8,106,278,98.5,99.0,23.5,0.82],"th-roster-3-1":[45,8,102,278,95.5,96.0,25.0,0.82],"th-roster-3-2":[27,8,137,278,97.0,96.2,70.0,0.82],"th-roster-3-3":[25,8,141,278,90.0,94.5,79.5,0.82],"en-roster-0-0":[16,8,159,278,95.0,97.0,46.0,0.85],"en-roster-0-1":[18,8,156,278,95.5,96.5,48.2,0.85],"en-roster-0-2":[9,8,173,278,104.0,108.2,79.0,0.85],"en-roster-0-3":[3,22,186,264,107.5,104.5,97.2,0.85],"en-roster-1-0":[15,8,162,278,94.5,96.0,24.0,0.93],"en-roster-1-1":[16,8,160,278,98.0,68.5,34.5,0.93],"en-roster-1-2":[12,8,167,278,104.0,103.2,90.0,0.93],"en-roster-1-3":[12,8,168,278,103.5,105.5,89.0,0.93],"en-roster-2-0":[12,8,167,278,97.5,93.5,51.5,0.76],"en-roster-2-1":[18,8,156,278,99.5,101.0,51.0,0.76],"en-roster-2-2":[3,8,186,278,101.0,113.2,79.8,0.76],"en-roster-2-3":[3,17,186,269,100.0,105.0,98.5,0.76],"en-roster-3-0":[8,8,175,278,97.5,97.0,29.0,0.78],"en-roster-3-1":[12,8,167,278,94.0,96.2,30.0,0.78],"en-roster-3-2":[3,9,186,277,99.5,110.8,91.2,0.78],"en-roster-3-3":[3,12,186,274,102.5,106.5,99.5,0.78],"zh-roster-0-0":[25,8,142,278,93.5,95.0,43.5,0.92],"zh-roster-0-1":[24,8,143,278,95.0,96.0,40.2,0.92],"zh-roster-0-2":[14,8,164,278,83.0,106.2,83.8,0.92],"zh-roster-0-3":[15,8,161,278,78.0,110.2,75.0,0.92],"zh-roster-1-0":[15,8,161,278,97.0,97.5,29.0,0.94],"zh-roster-1-1":[24,8,144,278,98.0,101.5,31.0,0.94],"zh-roster-1-2":[4,8,184,278,82.0,117.5,92.2,0.94],"zh-roster-1-3":[5,8,182,278,86.0,118.8,84.8,0.94],"zh-roster-2-0":[11,8,170,278,100.0,100.0,57.0,0.84],"zh-roster-2-1":[15,8,162,278,92.0,94.0,56.5,0.84],"zh-roster-2-2":[3,8,186,278,96.5,116.0,87.2,0.84],"zh-roster-2-3":[3,8,185,278,108.5,118.2,83.5,0.84],"zh-roster-3-0":[12,8,168,278,95.5,103.2,30.5,0.94],"zh-roster-3-1":[13,8,165,278,98.0,91.5,30.8,0.94],"zh-roster-3-2":[3,28,186,258,81.5,122.0,83.0,0.94],"zh-roster-3-3":[3,34,186,252,80.0,124.0,81.0,0.94]};
function paintSpriteRaw(c,img,w,h,opts={}){
 const {moving=false,running=false,dir="down",emote="",clock=0,air=false,stride=null}=opts;
 const iw=img.naturalWidth,ih=img.naturalHeight;if(!iw||!ih)return;
 const artKey=img.rigKey||((img.src||"").split("/").pop()||"").split("?")[0].replace(/\.webp$/,"");
 const m=spriteMetrics[artKey];
 const side=dir==="left"||dir==="right",walk=moving&&!emote&&!air;
 const [sx,sy,sw,sh,center,seam,span,cut]=m||[0,0,iw,ih,iw/2,iw/2,0,.9];
 const scale=h*.94/sh; // a character's height and ground anchor do not change with frame padding
 const left=(sx-center)*scale,top=-sh*scale,beat=clock*2*Math.PI;
 c.save();
 if(emote==="bow")c.transform(1,0,.10,.9,0,0);
 else if(emote==="wave")c.transform(1,0,.018*Math.sin(beat*2),1,0,0);
 else if(emote==="dance"||emote==="cheer")c.transform(1,0,.045*Math.sin(beat*2),1+.018*Math.cos(beat*2),0,0);
 else if(emote==="stretch")c.scale(1,1.015+.015*Math.sin(beat));
 else if(emote==="cast")c.transform(1,0,.025*Math.sin(beat*3),1,0,0);
 if((!walk&&(!side||emote||air)) || !m || span<4){
  // Full pose, with the original alpha and clothing silhouette.
  c.drawImage(img,sx,sy,sw,sh,left,top,sw*scale,sh*scale);c.restore();return;
 }
 // The two legs are made of the real illustrated pixels below the garment.
 // Two independent textures move in opposite phases through a passing pose.
 // Long robes have only a tiny exposed-foot mesh; the skirt is never replaced.
 const phase=((stride===null?clock*(running?2.35:1.65):stride/2)%1+1)%1;
 const t=phase*2*Math.PI,travel=walk?Math.pow(Math.sin(t),2):.83;
 const start=Math.min(sh-3,Math.round(sh*cut)),legH=sh-start;
 const maxShift=side?Math.min(span*.42,legH*(cut>.88?.28:.64)):Math.min(span*.035,legH*.13);
 const shift=side?travel*maxShift:0;
 const footLift=Math.min(legH*.24,sh*.035)*(running?1.15:1);
 const p=walk?[Math.max(0,Math.sin(t)),Math.max(0,-Math.sin(t))]:[0,0];
 // upper body & entire robe remain the original image.
 c.drawImage(img,sx,sy,sw,start+1,left,top,sw*scale,(start+1)*scale);
 // Return texture to the unaltered contact pose at the end of a cycle.
 // Render each strip continuously; the overlap at the hip is subpixel.
 const step=2;
 for(const k of (Math.sin(t)>=0?[1,0]:[0,1])){
  for(let y=start;y<sh;y+=step){
   const e=Math.min(sh,y+step),u=(y-start)/legH,v=(e-start)/legH;
   const smooth=x=>x*x*(3-2*x);
   const f=smooth(u),g=smooth(v),split=Math.round(center+(seam-center)*f);
   const l=k===0?sx:Math.max(sx,Math.min(sx+sw-1,split)),r=k===0?Math.max(sx+1,Math.min(sx+sw,split)):sx+sw;
   if(r<=l)continue;
   const dx=(k===0?1:-1)*shift*f,dy=-p[k]*footLift*f,dy2=-p[k]*footLift*g;
   c.drawImage(img,l,sy+y,r-l,e-y,(l-center+dx)*scale,top+(y+dy)*scale,(r-l)*scale,Math.max(.1,(e-y+dy2-dy)*scale+.28));
  }
 }
 c.restore();
}


// Cache the complete textured pose at a fixed raster size; each actor is
// drawn with one image call on mobile. Only the artwork (never synthetic parts)
// is in the cache. Separate cache entries for every character and direction.
const spriteFrameCache=new WeakMap();
function paintHeroMotion(c,img,w,h,o={}){
 if(!img?.naturalWidth||!img.naturalHeight)return;
 const key=img.rigKey||((img.src||"").split("/").pop()||"").split("?")[0].replace(/\.webp$/,"");
 if(!spriteMetrics[key]||o.emote||o.air||(!o.moving&&o.dir!=="left"&&o.dir!=="right")){paintSpriteRaw(c,img,w,h,o);return}
 const phase=((o.stride==null?(o.clock||0)*(o.running?2.35:1.65):o.stride/2)%1+1)%1;
 const frame=Math.floor(phase*12)%12, id=(o.dir==="left"||o.dir==="right"?"side":"straight")+":"+(o.moving?frame:"stand");
 let frames=spriteFrameCache.get(img);if(!frames){frames=new Map();spriteFrameCache.set(img,frames)}
 let raster=frames.get(id);
 if(!raster){raster=document.createElement("canvas");raster.width=200;raster.height=172;const brush=raster.getContext("2d");brush.translate(100,168);paintSpriteRaw(brush,img,100,166,{...o,stride:frame/6});frames.set(id,raster)}
 const s=h/166;c.drawImage(raster,-100*s,-168*s,200*s,172*s);
}

function drawActor(o){
 ctx.save();ctx.translate(o.sx,o.sy);if(o.lean)ctx.rotate(o.lean);if(o.mirror)ctx.scale(-1,1);
 if(o.kind==="person"){
  const w=o.w,h=o.h;
  let paint=()=>{if(o.motionHero)paintHeroMotion(ctx,o.img,w,h,{moving:o.motionMoving,running:o.motionRunning,dir:["down","up","left","right"][o.motionDir],emote:o.emote,air:o.air,clock:phase,stride:o.motionStride});else ctx.drawImage(o.img,-w/2,-h,w,h)};paint();
  if(o.outfit>0){ctx.save();ctx.beginPath();ctx.rect(-w*.48,-h*.68,w*.96,h*.35);ctx.clip();ctx.filter="hue-rotate("+[0,45,100,175,235,310][o.outfit]+"deg) saturate(1.16)";paint();ctx.restore()}
  if(o.emote==="heart"){ctx.font=Math.max(13,h*.19)+"px system-ui";ctx.textAlign="center";ctx.fillText("♡",0,-h-11);ctx.fillStyle="#f05f8b";ctx.fillText("♥",0,-h-10)}
  else if(o.emote==="cheer"||o.emote==="dance"){ctx.fillStyle="#fff1b8";ctx.font=Math.max(12,h*.15)+"px system-ui";ctx.fillText("✦",-w*.70,-h*.8);ctx.fillText("✧",w*.50,-h*.55)}
  else if(o.emote==="wave"&&o.avatar>0){ctx.font=Math.max(12,h*.15)+"px system-ui";ctx.fillText("👋",w*.48,-h*.70)}
 }else{ctx.drawImage(o.img,-o.w/2,-o.h,o.w,o.h)}
 ctx.restore();
 if((o.kind==="monster"||o.kind==="mount")&&o.name){label(o.name+(o.kind==="monster"?" · "+o.hp+" HP":""),[o.sx,o.sy-o.h-10]);}if(o.kind==="person"&&o.name){const p=[o.sx,o.sy-o.h-12];if(p[1]>40&&p[0]>5&&p[0]<W-5)label(o.name,p,!!o.active,!!(o.online||o.self))}
 if(o.message){let p=[o.sx,o.sy-o.h-45];if(p[1]>30&&p[0]>0&&p[0]<W){label(o.message.slice(0,30),[p[0],p[1]+5],false,false,true)}}
}
// Autonomous residents choose collision-free destinations, pause, and turn toward their next waypoint.
const walkers=Array.from({length:18},(_,i)=>({x:(i%2?1:-1)*(2.9+rnd(i*17)*.65),z:-8+i*4,avatar:2+i%4,outfit:0,seed:i+5,speed:.65+rnd(i+217)*.52,face:i%2?0:Math.PI,moving:false,stride:0,wait:rnd(i+16)*2,kind:"resident"}));
const petDefs=[[2,-2,12,.92],[1,2,25,1.0],[2,3,36,.85],[1,-2,49,1.0],[0,2,58,1.35],[3,2,42,.64]];
const pets=petDefs.map(([type,x,z,h],i)=>({type,x,z,h,homeX:x,homeZ:z,seed:80+i,speed:type===4?1.15:.38+rnd(79+i)*.52,face:rnd(i)*6.28,moving:false,stride:0,wait:rnd(i+91)*2,kind:"animal"}));
for(const [i,n] of NPC.entries()){n.homeX=n.x;n.homeZ=n.z;n.avatar=[2,5,5,2,4,5,4,3,3][i]??2;n.seed=170+i;n.speed=.60+rnd(i*21)*.23;n.face=0;n.moving=false;n.stride=0;n.wait=1+rnd(i+413)*2;n.kind="quest"}
const residents=[...walkers,...NPC];
function routeClear(x,z,tx,tz){for(let i=1;i<=8;i++){let k=i/8;if(!canWalk(x+(tx-x)*k,z+(tz-z)*k))return false}return true}
function walkableTarget(a){
 for(let tries=0;tries<16;tries++){
  let x,z;
  if(a.kind==="quest"){x=Math.max(-3.7,Math.min(3.7,a.homeX+(Math.random()-.5)*2.1));z=a.homeZ+(Math.random()-.5)*3.1}
  else if(a.kind==="animal"){let rr=a.type===4?4.3:2.7;x=a.homeX+(Math.random()-.5)*rr*2;z=a.homeZ+(Math.random()-.5)*rr*2}
  else{x=(Math.random()<.24?0:Math.sign(a.x||1)*3)+(Math.random()-.5)*1.3;z=Math.max(-9,Math.min(64,a.z+(Math.random()-.5)*16))}
  if(Math.hypot(x-a.x,z-a.z)>.65&&canWalk(x,z)&&routeClear(a.x,a.z,x,z))return [x,z];
 }
 return null
}
function turnToward(a,target,dt){let delta=Math.atan2(Math.sin(target-a.face),Math.cos(target-a.face));a.face+=delta*Math.min(1,dt*7)}
 function advanceWander(a,dt){
 if(a.kind==="quest"&&(Math.hypot(G.x-a.x,G.z-a.z)<3.0||G.paused&&typeof selected!=="undefined"&&selected===a)){
  a.moving=false;turnToward(a,Math.atan2(G.x-a.x,G.z-a.z),dt);a.target=null;a.wait=.8;return;
 }
 if(a.wait>0){a.wait-=dt;a.moving=false;return}
 if(!a.target){a.target=walkableTarget(a);if(!a.target){a.wait=.7+Math.random()*1.5;return}}
 let dx=a.target[0]-a.x,dz=a.target[1]-a.z,dist=Math.hypot(dx,dz);
 if(dist<.12){a.target=null;a.wait=.7+Math.random()*3;a.moving=false;return}
 let step=Math.min(dist,a.speed*dt),nx=a.x+dx/dist*step,nz=a.z+dz/dist*step;
 // Residents keep a little space around each other and the player.
 if(a.kind!=="animal"){
  let near=residents.some(b=>b!==a&&Math.hypot(nx-b.x,nz-b.z)<.40&&Math.hypot(a.x-b.x,a.z-b.z)>.39);
  if(near||Math.hypot(nx-G.x,nz-G.z)<.34){a.target=null;a.wait=.3+Math.random()*.7;a.moving=false;return}
 }
 if(!canWalk(nx,nz)){a.target=null;a.wait=.45;a.moving=false;return}
 turnToward(a,Math.atan2(dx,dz),dt);a.x=nx;a.z=nz;a.moving=true;a.stride+=step*(a.kind==="animal"?5.3:2.8);
}
function moveTown(dt){for(const w of residents)advanceWander(w,dt);for(const p of pets)advanceWander(p,dt)}
function drawPet(list,flat,C,p){let dir=facing(p.face),row=animalMotion[p.type],step=Math.floor(p.stride)%2,idx=p.moving?1+step:(dir===1?3:0);let img=beastMotion[p.type%4]?.[p.moving?step:0];if(!ready(img))img=row?.[idx];if(!ready(img))img=natureImages[p.type===1?4:p.type===4?5:3];let mirror=p.moving&&dir===2;let y=p.type===2&&p.moving?Math.abs(Math.sin(p.stride*Math.PI*.5))*.13:p.type===4&&p.moving?.13:0;
 let shadow=project([p.x,.025,p.z],C);if(shadow&&shadow[2]<46)flat.push({shadow:true,z:shadow[2],sx:shadow[0],sy:shadow[1],w:Math.max(2,C.f*p.h*.22/shadow[2]),opacity:.22});pushSprite(list,C,{...p,img,mirror,kind:"pet",height:y})
}
function roundRect(x,y,w,h,r){ctx.beginPath();ctx.roundRect(x,y,w,h,r)}
let labelQueue=[];function label(s,p,active=false,online=false,bubble=false){labelQueue.push({s:String(s),p,active,online,bubble})}function paintLabels(){const used=[];for(const t of labelQueue.sort((a,b)=>(Number(b.online)*3+Number(b.active)*2+Number(b.bubble))-(Number(a.online)*3+Number(a.active)*2+Number(a.bubble))||b.p[1]-a.p[1])){ctx.save();ctx.font=(t.active?"bold ":"")+"13px system-ui";ctx.textAlign="center";const w=Math.min(230,W-12,ctx.measureText(t.s).width+20),x=Math.max(w/2+5,Math.min(W-w/2-5,t.p[0]));let y=t.p[1],r;for(let i=0;i<4;i++){r={x:x-w/2,y:y-21,w,h:25};if(!used.some(a=>r.x<a.x+a.w+3&&r.x+r.w+3>a.x&&r.y<a.y+a.h+3&&r.y+r.h+3>a.y))break;y-=28;r=null}if(r&&r.y>42&&r.y<H-50){used.push(r);roundRect(r.x,r.y,w,25,8);ctx.fillStyle=t.bubble?"#fff6ed":t.online?"#395f9cef":t.active?"#f2d0d4":"#254940ee";ctx.fill();ctx.fillStyle=t.active||t.bubble?"#314e42":"#fff9e9";ctx.fillText(t.s,x,y-4,w-10)}ctx.restore()}labelQueue=[]}
const themeMounts=[{x:-1.7,z:2.5,type:0,h:2.05,name:"ช้างไทย"},{x:1.8,z:5.5,type:1,h:1.65,name:"ม้าไทย"}],themeMonsters=[{x:0,z:17,type:3,name:"พญานาคฝึกวิชา",hp:100},{x:1.5,z:40,type:2,name:"กระบือผู้พิทักษ์",hp:100}];
 let battleWins=Number(localStorage.getItem("lw-battle-th")||0),activeMount=null,health=100;
 function themeRide(){if(G.paused)return;if(activeMount){activeMount.x=G.x;activeMount.z=G.z;activeMount=null;notify("ลงจากพาหนะ");return}let m=themeMounts.find(m=>Math.hypot(G.x-m.x,G.z-m.z)<3.3);if(m){activeMount=m;notify(m.name)}else notify("เข้าใกล้พาหนะก่อน")}
 function themeHit(i){let m=themeMonsters.filter(m=>m.hp>0&&Math.hypot(G.x-m.x,G.z-m.z)<4.3).sort((a,b)=>Math.hypot(G.x-a.x,G.z-a.z)-Math.hypot(G.x-b.x,G.z-b.z))[0];if(!m)return false;m.hp=Math.max(0,m.hp-[25,20,35,15][i]);m.anger=performance.now()+4000;if(!m.hp){m.respawn=performance.now()+15000;battleWins++;localStorage.setItem("lw-battle-th",battleWins);notify("✦ "+m.name+" · ชนะแล้ว "+battleWins+" ครั้ง")}else notify(m.name+" · "+m.hp+" HP");return true}
 function themeTick(dt){let now=performance.now();for(let m of themeMonsters){if(!m.hp&&now>m.respawn)m.hp=100;if(m.hp&&m.anger>now&&!G.paused&&Math.hypot(G.x-m.x,G.z-m.z)<1.8&&now>(m.attack||0)){health=Math.max(0,health-9);m.attack=now+1700;if(health===0){G.x=0;G.z=-1.6;health=100;activeMount=null;notify("กลับมาพักที่สถานี")}}}if(!themeMonsters.some(m=>m.anger>now))health=Math.min(100,health+dt*3)}
 function drawTheme(list,flat,C){for(let m of themeMounts){let mounted=activeMount===m,x=mounted?G.x:m.x,z=mounted?G.z:m.z,img=beastMotion[m.type][mounted&&G.walking?Math.floor(phase*9)%2:0];pushSprite(list,C,{x,z,h:m.h,img,kind:"mount",mirror:mounted&&facing(G.face)===2,name:m.name})}for(let m of themeMonsters)if(m.hp>0){let img=beastMotion[m.type][Math.floor(phase*3)%2];pushSprite(list,C,{...m,img,kind:"monster",h:1.65,height:.10+Math.sin(phase*3)*.08})}}
 
const townActivitySites=[[2.2,0,"📷","ถ่ายรูปสถานี","ขอถ่ายรูปตรงนี้หน่อย","cheer"],[-2.5,7,"🌼","เก็บดอกไม้","ดอกไม้สวยมาก","bow"],[2.6,12,"📖","อ่านหนังสือ","วันนี้ฉันมาอ่านหนังสือ","sit"],[-2.4,18,"🍜","ชิมอาหาร","ขออาหารหนึ่งจาน","sit"],[2.3,23,"🥭","เลือกผลไม้","มะม่วงนี้หวานไหม","wave"],[-2,31,"🐟","ให้อาหารปลา","ปลาอยู่ในคลอง","bow"],[2.4,36,"🪷","ชมสะพาน","สะพานนี้สวยจัง","cheer"],[-2.4,43,"🙏","ไหว้พระ","ขอให้มีความสุข","bow"],[2.3,49,"🏮","ประดิษฐ์โคม","ฉันกำลังทำโคมไฟ","cast"],[-2.4,58,"🧺","ตลาดชุมชน","อันนี้ราคาเท่าไหร่","wave"],[2,63,"🎵","เต้นรำ","มาเต้นด้วยกันไหม","dance"]];
townActivitySites.push(...[[1.8, 3, "🪷", "พับดอกบัว", "ลองพับดอกบัวด้วยกันไหม", "cast"], [-2.3, 15, "🥥", "น้ำมะพร้าว", "ขอน้ำมะพร้าวหนึ่งลูก", "wave"], [2.4, 27, "🎣", "ตกปลา", "ฉันตกปลาได้แล้ว", "cheer"], [-2.2, 40, "🏺", "ปั้นหม้อ", "เรามาลองปั้นหม้อกันเถอะ", "cast"], [2.1, 55, "🪁", "เล่นว่าว", "วันนี้ลมดีจังเลย", "cheer"]]);
const townActivityDone=new Set((()=>{try{return JSON.parse(localStorage.getItem("townActivities-v4-th")||"[]")}catch{return []}})());
function paintTownActivities(C){for(let [i,a] of townActivitySites.entries()){let p=project([a[0],.02,a[1]],C);if(!p||p[2]<.1||p[2]>24||p[0]<0||p[0]>W||p[1]<0||p[1]>H)continue;let d=Math.hypot(G.x-a[0],G.z-a[1]),r=Math.min(21,C.f*.24/p[2]);ctx.save();ctx.fillStyle="#183d396e";ctx.strokeStyle=townActivityDone.has(i)?"#a6e7aa":"#f4d496";ctx.lineWidth=1.5;ctx.beginPath();ctx.ellipse(p[0],p[1],r,r*.4,0,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.font=Math.max(12,Math.min(24,C.f*.28/p[2]))+"px system-ui";ctx.textAlign="center";ctx.fillStyle="#fff";ctx.fillStyle="#96754d";ctx.fillRect(p[0]-r*.65,p[1]-r*.65,r*1.3,r*.55);ctx.fillStyle="#e6c795";ctx.fillRect(p[0]-r*.78,p[1]-r*.8,r*1.56,r*.23);ctx.fillStyle="#fff";ctx.fillText(townActivityDone.has(i)?"✓":a[2],p[0],p[1]-r*.8-Math.sin(phase*2+i)*2);ctx.restore();if(d<3.5)label(a[3],[p[0],p[1]-r-9]);}}

function draw(){const C=camera();G.camera=C;const sky=ctx.createLinearGradient(0,0,0,H);sky.addColorStop(0,"#91c6cf");sky.addColorStop(.65,"#f0e6d5");sky.addColorStop(1,"#92b494");ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);let horizon=C.oy-C.f*C.sp/C.cp;ctx.fillStyle="#93b594";ctx.fillRect(0,Math.max(0,horizon),W,H-Math.max(0,horizon));
// Layered hills along the horizon.
for(let k=0;k<3;k++){ctx.fillStyle=["#b4cbc0","#a4c0ae","#91b39c"][k];ctx.beginPath();ctx.moveTo(0,horizon+15);for(let x=0;x<=W+24;x+=24){let y=horizon-18-k*7-(Math.sin(x*.008+G.yaw*2+k)*.5+.5)*(24+k*7);ctx.lineTo(x,y)}ctx.lineTo(W,horizon+16);ctx.lineTo(0,horizon+16);ctx.fill()}
const list=[],flat=[];for(const o of mesh){if(Math.abs(o.x-C.x)>46||Math.abs(o.z-C.z)>46)continue;drawPoly(o,C,o.p.every(p=>p[1]<.035)?flat:list)}
for(const t of trees){if(Math.abs(t.x-C.x)>40||Math.abs(t.z-C.z)>40)continue;pushSprite(list,C,{...t,img:natureImages[t.type],kind:"tree"})}
for(const p of props){if(Math.abs(p.x-C.x)>40||Math.abs(p.z-C.z)>40)continue;pushSprite(list,C,{...p,img:decorImages[p.type],kind:"decor"})}
NPC.forEach(n=>actor(list,flat,C,{...n,active:typeof activeNPC!=="undefined"&&activeNPC()===n}));
for(const w of walkers)actor(list,flat,C,{...w,message:Math.floor(phase/5+w.seed)%9===0?["สวัสดี!","ไปตลาดกัน","อากาศดีจัง","เจอกันนะ"][w.seed%4]:""});
for(const p of pets)drawPet(list,flat,C,p);drawTheme(list,flat,C);
if(typeof remotePlayers!=="undefined")for(const p of remotePlayers.values())actor(list,flat,C,{...p,online:true,message:p.bubbleUntil>Date.now()?p.bubble:""});
if(G.mode===3){let pf=typeof profile!=="undefined"?profile:{name:"Mali",avatar:0,outfit:0};actor(list,flat,C,{x:G.x,z:G.z,height:G.height+(activeMount?activeMount.h*.55:0),jumpHeight:G.height,self:true,face:G.face,avatar:pf.avatar,outfit:pf.outfit,name:pf.name,moving:G.walking,running:G.running,stride:G.stride,emote:activeMount?"sit":G.emoteUntil>performance.now()?G.emote:"",message:G.bubbleUntil>Date.now()?G.bubble:""})}
list.sort((a,b)=>b.z-a.z);for(const o of [...flat,...list]){
 if(o.shadow){ctx.save();ctx.globalAlpha=o.opacity;ctx.fillStyle="#40554b";ctx.beginPath();ctx.ellipse(o.sx,o.sy,o.w,o.w*.30,0,0,Math.PI*2);ctx.fill();ctx.restore();continue}
 if(o.img){if(o.kind==="tree"&&o.img!==natureImages[2]){ctx.save();ctx.filter="hue-rotate(70deg) saturate(1.1)";drawActor(o);ctx.restore()}else drawActor(o);continue}
 ctx.beginPath();ctx.moveTo(...o.coords[0]);for(let i=1;i<o.coords.length;i++)ctx.lineTo(...o.coords[i]);ctx.closePath();ctx.fillStyle=o.c;ctx.fill();}
paintTownActivities(C);paintLabels();
// Cherry petals in foreground; no external textures.
for(let i=0;i<24;i++){let x=((rnd(i+77)*W+phase*(9+rnd(i)*13))%W),y=((rnd(i+5)*H+phase*(7+rnd(i+4)*10))%H);ctx.save();ctx.translate(x,y);ctx.rotate(phase*.5+i);ctx.fillStyle=i%2?"#f9d36caa":"#fff1babb";ctx.beginPath();ctx.ellipse(0,0,3,1.8,0,0,Math.PI*2);ctx.fill();ctx.restore()}
for(const l of landmarks){let p=project([l.x,l.y,l.z],C);if(p&&p[2]<19&&p[0]>15&&p[0]<W-15&&p[1]>65&&p[1]<H*.76)label(l.label,p)}}
function canWalk(x,z){if(x<-17||x>17||z<-11||z>66)return false;return !solid.some(r=>Math.abs(x-r.x)<r.w/2+.22&&Math.abs(z-r.z)<r.d/2+.22)}
function tapGround(clientX,clientY){let r=canvas.getBoundingClientRect(),C=camera(),sx=(clientX-r.left)*W/r.width,sy=(clientY-r.top)*H/r.height,u=(sx-C.ox)/C.f,v=(C.oy-sy)/C.f,den=v*C.cp-C.sp;if(den>=-.01)return;let d=-C.y/den,front=d*(v*C.sp+C.cp),side=d*u,x=C.x+front*C.sy+side*C.cy,z=C.z+front*C.cy-side*C.sy;if(d<0||d>70)return;x=Math.max(-16.7,Math.min(16.7,x));z=Math.max(-10.7,Math.min(65.7,z));if(canWalk(x,z))G.tapTarget={x,z};}
let last=performance.now();
function loop(t){let dt=Math.min(.12,(t-last)/1000);last=t;phase+=dt;let dx=0,dz=0;if(!G.paused){dx=(G.keys.d||G.keys.ArrowRight?1:0)-(G.keys.a||G.keys.ArrowLeft?1:0)+G.joy[0];dz=(G.keys.w||G.keys.ArrowUp?1:0)-(G.keys.s||G.keys.ArrowDown?1:0)+G.joy[1];let manual=Math.hypot(dx,dz);if(manual>.05)G.tapTarget=null;else if(G.tapTarget){let tx=G.tapTarget.x-G.x,tz=G.tapTarget.z-G.z,d=Math.hypot(tx,tz);if(d<.32)G.tapTarget=null;else{dx=(tx*Math.cos(G.yaw)-tz*Math.sin(G.yaw))/d;dz=(tx*Math.sin(G.yaw)+tz*Math.cos(G.yaw))/d;}}let mag=Math.hypot(dx,dz);G.walking=mag>.05;if(mag>1){dx/=mag;dz/=mag}if(G.walking){if(G.emote)G.emoteUntil=0;let wx=dx*Math.cos(G.yaw)+dz*Math.sin(G.yaw),wz=-dx*Math.sin(G.yaw)+dz*Math.cos(G.yaw);G.face=Math.atan2(wx,wz);G.running=!!(G.keys.Shift||G.keys.shift||G.runToggle);const ox=G.x,oz=G.z,speed=(activeMount?9.8:G.running?6.5:3.6)*dt;if(canWalk(G.x+wx*speed,G.z))G.x+=wx*speed;if(canWalk(G.x,G.z+wz*speed))G.z+=wz*speed;if(G.tapTarget&&Math.hypot(G.x-ox,G.z-oz)<.0001)G.tapTarget=null;G.stride=(G.stride||0)+Math.hypot(G.x-ox,G.z-oz)*(G.running?.68:.85);G.walking=Math.hypot(G.x-ox,G.z-oz)>.0002;if(!G.walking)G.running=false}}else {G.walking=false;G.running=false;}if(G.height>0||G.vy>0){G.vy-=10.8*dt;G.height=Math.max(0,G.height+G.vy*dt);if(!G.height)G.vy=0}themeTick(dt);moveTown(dt);if(typeof smoothRemote==="function")smoothRemote(dt);draw();if(typeof themeFollow==="function")themeFollow();if(typeof updateHUD==="function"&&frame++%8===0)updateHUD();requestAnimationFrame(loop)}
requestAnimationFrame(loop);

function jump(){if(!G.paused&&G.height<=.001){G.vy=4.8;G.height=.015;if(typeof playFX==="function")playFX("jump")}}


