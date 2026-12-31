// Brand paths from https://github.com/simple-icons/simple-icons
const icons=require('./icons.json');
function escapeXML(s){return s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')}
const render=(data,stack,mobile=false)=>{
const w=mobile?500:1000,h=mobile?628:310
let seed=82,rand=()=>((seed=seed*16807%2147483647)/2147483647)
const list=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
const txt=(x,y,t,size,fill='#f2f6ff',anchor='start',more='')=>'<text x="'+x+'" y="'+y+'" font-size="'+size+'" fill="'+fill+'" text-anchor="'+anchor+'" '+more+'>'+t+'</text>'
const circ=(x,y,r,c,a=1)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'" opacity="'+a+'"/>'
const star=(x,y,r,c)=>'<path transform="translate('+x+' '+y+') scale('+r/10+')" d="M0 -11 Q1 -1 9 0 Q1 1 0 11 Q-1 1 -9 0 Q-1 -1 0 -11" fill="'+c+'"/>'
const title=(s,from)=>star(40,44,10,'#a5f9f5')+star(48,34,3.8,'#ffc0d9')+txt(62,54,s,33,'#faf9ff','start','font-family="Georgia,serif" font-style="italic"')+'<path d="M'+from+' 45H461" stroke="#acb8f3" opacity=".31"/>'+star(463,45,4,'#ffb7dc')
const sky=list(mobile?160:140,()=>circ(5+rand()*(w-10),rand()*h,rand()*.97+.2,'#c7daff',.11+rand()*.38))

let tiles=stack.map(([slug,name,col],i)=>{
 if(!Object.hasOwn(icons,slug)) throw Error('Missing icon: '+slug);
 const columns=Math.min(4,stack.length-4*Math.floor(i/4));
 const x=80+i%4*113+(4-columns)*56.5,y=(stack.length<=4?170:117)+Math.floor(i/4)*106,sz=(slug==='react'?46:slug==='typescript'?38:42)
 return '<path d="'+icons[slug]+'" fill="'+col+'" transform="translate('+(x-sz/2)+' '+(y-sz/2)+') scale('+sz/24+')"/>'+txt(x,y+47,name,(mobile?18.7:17.8),'#ebefff','middle','font-weight="500"')
}).join('')
let arcs='',legend='',at=-95
function point(a,r){return (r*Math.cos(a*Math.PI/180)).toFixed(3)+' '+(r*Math.sin(a*Math.PI/180)).toFixed(3)}
for(const [i,[name,v,c]] of data.entries()){
 const end=at+v*3.6, gap=Math.min(.75,v*.6)
 if (v) arcs+='<path d="M'+point(at+gap,91)+' A91 91 0 '+(end-at-2*gap>180?1:0)+' 1 '+point(end-gap,91)+'" stroke="'+c+'" stroke-width="15" fill="none"/>'
 at=end
 let y=184+(i-(data.length-1)/2)*32
 legend+=circ(259,y-6,5.1,c)+txt(276,y,escapeXML(name),mobile?20.5:18.5,'#edf1ff','start',name.length>11?'textLength="117" lengthAdjust="spacingAndGlyphs"':'')+txt(465,y,(v?v.toFixed(1):'&lt;0.1')+'%',mobile?20.5:18.6,c,'end','font-weight="600" style="font-variant-numeric:tabular-nums"')
}
let city=''
for(let x=-82;x<82;){let wd=4+Math.floor(rand()*10),top=32+Math.round(rand()*17);city+='<rect x="'+x+'" y="'+top+'" width="'+wd+'" height="60" fill="#232860"/>';for(let a=x+1;a<x+wd-1;a+=3)for(let b=top+2;b<62;b+=4)if(rand()>.78)city+='<rect x="'+a+'" y="'+b+'" width="1.5" height="1.7" fill="#ffdcad" opacity=".78"/>';x+=wd-0.35}
const scene='<g clip-path="url(#disc)">'+circ(0,0,76,'url(#dusk)')+list(40,()=>circ(rand()*142-71,rand()*81-70,rand()*.85+.15,'#f5f7ff',rand()*.65+.24))+
'<path d="M-20 -39 A21 21 0 1 0 4 -10 A23 23 0 0 1 -20 -39" fill="#fff4de"/>'+star(16,-36,5,'#fffafa')+star(26,-25,2.6,'#ffddd9')+star(-47,2,3,'#eefcff')+
'<path d="M17 8 Q37 -3 65 -13" fill="none" stroke="url(#trail)" stroke-width="1.6"/>'+star(17,8,3,'#ffefff')+
'<path d="M-78 39L-42 29L-21 37L3 34L28 29L46 33L77 30V70H-78Z" fill="#60548f" opacity=".55"/>'+city+'<path d="M-39 48V27H-37L-36 21L-35 10L-34 21L-33 27H-31V48Z" fill="#232860"/>'+circ(-35,11,1.1,'#ffd4e3')+'</g>'
return '<svg xmlns="http://www.w3.org/2000/svg" width="'+w*3+'" height="'+h*3+'" viewBox="0 0 '+w+' '+h+'" font-family="Segoe UI,Arial,sans-serif"><defs>'+
'<linearGradient id="bg" x2="0.94" y2="0.47"><stop stop-color="#151d45"/><stop offset=".53" stop-color="#1c2354"/><stop offset="1" stop-color="#171d46"/></linearGradient>'+
'<radialGradient id="bloom" cx=".50" cy="1.45" r=".93"><stop stop-color="#ba739e" stop-opacity=".49"/><stop offset=".55" stop-color="#6451ae" stop-opacity=".25"/><stop offset="1" stop-color="#413f98" stop-opacity="0"/></radialGradient>'+
'<linearGradient id="line"><stop stop-color="#839ddd" stop-opacity=".18"/><stop offset="1" stop-color="#f7b8d9" stop-opacity=".48"/></linearGradient>'+
'<linearGradient id="trail" x2="1" y2="0"><stop stop-color="white"/><stop offset="1" stop-color="white" stop-opacity="0"/></linearGradient>'+
'<linearGradient id="dusk" x2="0" y2="1"><stop stop-color="#222d76"/><stop offset=".42" stop-color="#514eb1"/><stop offset=".73" stop-color="#ff9bb5"/><stop offset="1" stop-color="#ffc4af"/></linearGradient><clipPath id="disc"><circle r="76"/></clipPath></defs>'+
'<rect width="100%" height="100%" fill="url(#bg)"/><rect width="100%" height="100%" fill="url(#bloom)"/>'+sky+title('Tech Stack',238)+tiles+
(mobile?'<path d="M34 310H466" stroke="#afc2ff" opacity=".16"/>':'<path d="M500 32V278" stroke="#afc2ff" opacity=".19"/>')+
'<g transform="translate('+(mobile?'0 310':'500 0')+')">'+title('Languages',239)+'<g transform="translate(130 178)">'+scene+arcs+'</g>'+legend+'</g></svg>'
};
module.exports={render,escapeXML};
