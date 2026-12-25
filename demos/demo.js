// Shared helpers for the course demos. Each demo page calls these and keeps its own ideas in its own script.
(function(){
var $=function(i){return document.getElementById(i)},D=window.D={$:$,ink:'#0b0b0b',ink2:'#52514e',grid:'#efeee9',line:'#c3c2b7',blue:'#2a78d6',orange:'#c2571a',green:'#2f7d4f',purple:'#783ca0',gray:'#8a887f'};
// fixed random numbers, so that every student sees the same start
D.rng=function(s){s=s>>>0||1;var f=function(){s|=0;s=s+0x6D2B79F5|0;var t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
 f.n=function(){return Math.sqrt(-2*Math.log(1-f()))*Math.cos(2*Math.PI*f())};f.i=function(n){return Math.floor(f()*n)};f.shuffle=function(a){for(var i=a.length-1;i>0;i--){var j=f.i(i+1),t=a[i];a[i]=a[j];a[j]=t}return a};return f};
D.fmt=function(v,d){if(!isFinite(v))return'not defined';d=d==null?2:d;v=Math.abs(v)<.5*Math.pow(10,-d)?0:v;var s=v.toFixed(d);return d?s.replace(/\.?0+$/,''):s.replace(/\B(?=(\d{3})+$)/g,',')};
D.pct=function(v,d){return D.fmt(100*v,d||0)+'%'};
// plot('id',{x:[lo,hi],y:[lo,hi],ratio:height/width,equal:true,pad:[l,r,t,b]}): a canvas with data coordinates
D.plot=function(id,o){var c=$(id),g=c.getContext('2d'),P={c:c,g:g,o:o};c.tabIndex=c.tabIndex<0&&o.focus?0:c.tabIndex;
 P.begin=function(){var r=window.devicePixelRatio||1;P.W=Math.max(120,c.clientWidth);/* a hidden frame has no width yet; the page draws again when it gets one */P.H=Math.round(P.W*(o.ratio||.8));c.style.height=P.H+'px';c.width=P.W*r;c.height=P.H*r;g.setTransform(r,0,0,r,0,0);g.fillStyle='#fff';g.fillRect(0,0,P.W,P.H);
  var p=o.pad||[0,0,0,0],w=P.W-p[0]-p[1],h=P.H-p[2]-p[3];P.sx=w/(o.x[1]-o.x[0]);P.sy=h/(o.y[1]-o.y[0]);P.ox=p[0];P.oy=p[2]+h;if(o.equal){var s=Math.min(P.sx,P.sy);P.ox+=(w-s*(o.x[1]-o.x[0]))/2;P.oy-=(h-s*(o.y[1]-o.y[0]))/2;P.sx=P.sy=s}return P};
 P.X=function(v){return P.ox+(v-o.x[0])*P.sx};P.Y=function(v){return P.oy-(v-o.y[0])*P.sy};P.inv=function(a,b){return[o.x[0]+(a-P.ox)/P.sx,o.y[0]+(P.oy-b)/P.sy]};
 P.line=function(a,b,col,w,dash){g.strokeStyle=col||D.ink;g.lineWidth=w||2;g.setLineDash(dash||[]);g.beginPath();g.moveTo(P.X(a[0]),P.Y(a[1]));g.lineTo(P.X(b[0]),P.Y(b[1]));g.stroke();g.setLineDash([]);return P};
 P.path=function(pts,col,w,fill,dash){g.beginPath();pts.forEach(function(p,i){i?g.lineTo(P.X(p[0]),P.Y(p[1])):g.moveTo(P.X(p[0]),P.Y(p[1]))});if(fill){g.fillStyle=fill;g.fill()}if(col){g.strokeStyle=col;g.lineWidth=w||2;g.setLineDash(dash||[]);g.stroke();g.setLineDash([])}return P};
 P.fn=function(f,col,w,dash){var a=[],i,x,y;for(i=0;i<=200;i++){x=o.x[0]+(o.x[1]-o.x[0])*i/200;y=f(x);if(isFinite(y))a.push([x,Math.max(o.y[0]-9*(o.y[1]-o.y[0]),Math.min(o.y[1]+9*(o.y[1]-o.y[0]),y))])}P.clip();P.path(a,col,w,null,dash);g.restore();return P};
 P.clip=function(){g.save();g.beginPath();g.rect(P.X(o.x[0]),P.Y(o.y[1]),(o.x[1]-o.x[0])*P.sx,(o.y[1]-o.y[0])*P.sy);g.clip();return P};
 // shape: 'o' round, 's' square, 't' triangle, 'x' cross. Use shape as well as color for classes.
 P.dot=function(x,y,col,r,shape,ring){x=P.X(x);y=P.Y(y);r=r||6;g.beginPath();if(shape=='s')g.rect(x-r*.9,y-r*.9,1.8*r,1.8*r);else if(shape=='t'){g.moveTo(x,y-1.15*r);g.lineTo(x+r*1.05,y+r*.8);g.lineTo(x-r*1.05,y+r*.8);g.closePath()}else if(shape=='x'){g.moveTo(x-r,y-r);g.lineTo(x+r,y+r);g.moveTo(x+r,y-r);g.lineTo(x-r,y+r);g.strokeStyle=col;g.lineWidth=2.5;g.stroke();return P}else g.arc(x,y,r,0,7);g.fillStyle=col;g.fill();if(ring){g.strokeStyle=ring===true?D.ink:ring;g.lineWidth=2.5;g.stroke()}return P};
 P.rect=function(x0,y0,x1,y1,fill,col,w){var a=P.X(Math.min(x0,x1)),b=P.Y(Math.max(y0,y1)),q=Math.abs(x1-x0)*P.sx,h=Math.abs(y1-y0)*P.sy;if(fill){g.fillStyle=fill;g.fillRect(a,b,q,h)}if(col){g.strokeStyle=col;g.lineWidth=w||1;g.strokeRect(a,b,q,h)}return P};
 P.text=function(s,x,y,col,align,size,dx,dy,bold){g.font=(bold?'650 ':'')+(size||13)+'px system-ui,-apple-system,"Segoe UI",sans-serif';g.fillStyle=col||D.ink2;g.textAlign=align||'left';g.textBaseline='middle';g.fillText(s,P.X(x)+(dx||0),P.Y(y)+(dy||0));return P};
 // axes(xs,ys,xname,yname): light grid lines with numbers below and to the left; give pad room for them, about [38,10,10,34]
 P.axes=function(xs,ys,xn,yn,fx,fy){(xs||[]).forEach(function(v){P.line([v,o.y[0]],[v,o.y[1]],D.grid,1);P.text((fx||D.fmt)(v),v,o.y[0],D.ink2,'center',12,0,10)});(ys||[]).forEach(function(v){P.line([o.x[0],v],[o.x[1],v],D.grid,1);P.text((fy||D.fmt)(v),o.x[0],v,D.ink2,'right',12,-5,0)});P.line([o.x[0],o.y[0]],[o.x[1],o.y[0]],D.line,1).line([o.x[0],o.y[0]],[o.x[0],o.y[1]],D.line,1);if(xn)P.text(xn,o.x[1],o.y[0],D.ink2,'right',12,0,25);if(yn)P.text(yn,o.x[0],o.y[1],D.ink2,'left',12,6,8);return P};
 // drag({points:()=>[[x,y],...],move(i,x,y),press(x,y),done(i)}): moves the nearest point within a finger's reach; press is a click on empty space
 P.drag=function(h){var at=null;function pos(e){var r=c.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]}
  c.addEventListener('pointerdown',function(e){var q=pos(e),best=26,k=null;(h.points?h.points():[]).forEach(function(p,i){var d=Math.hypot(P.X(p[0])-q[0],P.Y(p[1])-q[1]);if(d<best){best=d;k=i}});if(k==null){if(h.press){var v=P.inv(q[0],q[1]);h.press(v[0],v[1])}return}at=k;c.setPointerCapture(e.pointerId);c.style.cursor='grabbing'});
  c.addEventListener('pointermove',function(e){if(at==null)return;var q=pos(e),v=P.inv(q[0],q[1]);h.move(at,Math.max(o.x[0],Math.min(o.x[1],v[0])),Math.max(o.y[0],Math.min(o.y[1],v[1])))});
  ['pointerup','pointercancel'].forEach(function(n){c.addEventListener(n,function(){if(at!=null&&h.done)h.done(at);at=null;c.style.cursor='grab'})});return P};
 return P};
// slider('box',{id,label,min,max,step,value,show:v=>text,on:v=>{}}): returns {get,set}
D.slider=function(box,o){var l=document.createElement('label'),s=document.createElement('span'),i=document.createElement('input'),u=document.createElement('output');s.textContent=o.label;i.type='range';i.id=o.id;i.min=o.min;i.max=o.max;i.step=o.step;i.value=o.value;function t(){var v=(o.show||D.fmt)(+i.value);u.textContent=v;i.setAttribute('aria-valuetext',v)}i.addEventListener('input',function(){t();o.on(+i.value)});l.appendChild(s);l.appendChild(i);l.appendChild(u);$(box).appendChild(l);t();return{el:i,label:l,get:function(){return+i.value},set:function(v){i.value=v;t()}}};
// buttons('box',['A','B'],k=>{},{pick:0}): pick makes it a choice of one, with the chosen button dark; without pick they are plain actions
D.buttons=function(box,names,on,o){o=o||{};var r=document.createElement('div');r.className='row';if(o.label){r.setAttribute('role','group');r.setAttribute('aria-label',o.label)}var b=names.map(function(n,k){var e=document.createElement('button');e.type='button';e.textContent=n;e.onclick=function(){if('pick' in o)R.set(k);on(k)};r.appendChild(e);return e});$(box).appendChild(r);
 var R={el:b,k:o.pick,set:function(k){R.k=k;b.forEach(function(e,j){e.setAttribute('aria-pressed',String(j===k))})}};if('pick' in o)R.set(o.pick);return R};
D.say=function(id,t){if($(id).textContent!==t)$(id).textContent=t};
// play(step,ms): a timer for step-by-step runs. step returns false when finished. With reduced motion it runs to the end at once.
D.play=function(step,ms){var h=null,A={on:false,stop:function(){clearInterval(h);A.on=false},start:function(){A.stop();if(matchMedia('(prefers-reduced-motion: reduce)').matches){for(var i=0;i<5000&&step()!==false;i++);return}A.on=true;h=setInterval(function(){if(step()===false)A.stop()},ms||400)}};return A};
D.ready=function(draw){var w=0;window.addEventListener('resize',function(){if(innerWidth!==w){w=innerWidth;draw()}});w=innerWidth;draw();document.documentElement.setAttribute('data-ready','1')};
})();
