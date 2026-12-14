// Botanical elements are SVG paths. A fixed seed keeps the brushwork identical on replay.
function drawBotanicals(defs, svg) {
  let seed = 7247;
  function random() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  const round = n => Math.round(n * 100) / 100;
  const pt = pair => pair.map(round).join(",");
  const mix = (a,b,t) => a.map((v,i)=> v+(b[i]-v)*t);
  const curve = (a,b,c,d,t) => {
    const bc = mix(b,c,t);
    return mix(mix(mix(a,b,t),bc,t),mix(bc,mix(c,d,t),t),t);
  };
  const paint = name => "url(#"+name+")";
  const path = (g,d,fill,opacity=1) => svg("path",{d,fill,opacity},g);
  const stroke = (g,d,color,w,opacity=1) => svg("path",{
    d,fill:"none",stroke:color,"stroke-width":w,"stroke-opacity":opacity,"stroke-linecap":"round"
  },g);
  const group = (id,parent=defs) => svg("g",id ? {id} : {},parent);
  const use = (g,name,x=0,y=0,a=0,sx=1,sy=sx) => svg("use",{
    href:"#"+name,transform:"translate("+x+" "+y+") rotate("+a+") scale("+sx+" "+sy+")"
  },g);
  function gradient(id,coords,stops) {
    const linear = coords.length===4;
    const [x1,y1,x2,y2] = coords;
    const g = svg(linear?"linearGradient":"radialGradient",
      linear ? {id,x1,y1,x2,y2} : {id,cx:x1,cy:y1,r:x2},defs);
    for (const [offset,color,alpha=1] of stops)
      svg("stop",{offset,"stop-color":color,"stop-opacity":alpha},g);
    return paint(id);
  }

  // Each tepal has a returning lip, two curved sides and veins that fan from the stem.
  const glow = gradient("throat",[.5,.99,.46],[[0,"#fee8a6",.94],[.23,"#fff5c6",.59],[.72,"#ffcca9",.1],[1,"#ffccaa",0]]);
  const lip = gradient("lip",[0,.35,1,.6],[[0,"#ee706d",.68],[.18,"#fff6e2"],[.52,"#fff9ef"],[.87,"#ffdddb"],[1,"#efa19c",.21]]);
  const palettes = {
    blush:["#fffaf5","#ffded9","#f99fae","#db5073","#a32c54"],
    rose:["#ffe6e4","#ffacb9","#f46786","#cb3059","#8a1740"],
    shell:["#fff9e9","#ffe0cd","#ffac9e","#ef6876","#bb3658"],
    ruby:["#fff1dc","#ff9aa1","#ef4869","#bd1946","#651234"],
    deep:["#ffbbbb","#f25a73","#b42251","#7d153b","#470e2e"]
  };
  function tepal(g,color,base,left,edge,right,bend=0,shine=.25) {
    const [a,b] = left, [c,d] = right;
    // A small uneven edge where the petal turns back towards the light.
    const edgePoint = t => edge.length===4 ? curve(...edge,t) :
      t<.5 ? curve(...edge.slice(0,4),t*2) : curve(...edge.slice(3),t*2-1);
    const phase = random()*6.28;
    const tip = t => {
      const v = edgePoint(t);
      v[1] += Math.sin(Math.PI*t)*(1.18*Math.sin(t*16+phase)+.48*Math.sin(t*36));
      return v;
    };
    let rim="M"+pt(edge[0]);
    for (let k=1;k<=38;k++) rim+="L"+pt(tip(k/38));
    const shape = rim+"C"+pt(d)+" "+pt(c)+" "+pt(base)+"C"+pt(a)+" "+pt(b)+" "+pt(edge[0])+"Z";
    const id = "pigment"+defs.childElementCount;
    const [white,light,mid,red,dark] = palettes[color];
    const wash = gradient(id,[shine,.17,.94],[
      [0,white],[.23,light],[.55,mid],[.83,red],[1,dark]
    ]);
    path(g,shape,wash);
    // These curved ribbons of pigment follow the surface instead of the image axes.
    const rib = t => {
      const end = tip(t);
      const q = mix(a,c,t), r = mix(b,d,t);
      q[0] += 2*t*(1-t)*bend;
      r[0] += 4*t*(1-t)*bend;
      return [q,r,end];
    };
    let shadow="",lightBands="";
    for (let i=0;i<29;i++) {
      const t = (i+.24+random()*.45)/29;
      const [p,q,r] = rib(t), [l,m,n] = rib(Math.min(1,t+(i%4===0 ? .018 : .006)));
      const vein = "M"+pt(base)+"C"+pt(p)+" "+pt(q)+" "+pt(r)+"L"+pt(n)+"C"+pt(m)+" "+pt(l)+" "+pt(base);
      if (i%2) shadow+=vein;
      else lightBands+=vein;
    }
    path(g,shadow,dark,.104);
    path(g,lightBands,"#fff2d8",.21);
    path(g,shape,glow,color==="deep"?.22:.87);
    const roll = [];
    for (let k=38;k>=0;k--){
      const t=k/38, v=tip(t);
      v[1]+=Math.sin(Math.PI*t)*(2.9+1.65*Math.sin(8*t+phase));
      roll.push(pt(v));
    }
    path(g,rim+"L"+roll.join(" ")+"Z",lip,.61);
    stroke(g,rim,lip,1.35,.81);
    stroke(g,rim,"#fffbea",.59,.88);
    stroke(g,"M"+pt(base)+"C"+pt(a)+" "+pt(b)+" "+pt(edge[0]),"#fff8de",1,.56);
  }
  const dew = gradient("dew",[.6,.9,.78],[[0,"#fffcec",.92],[.45,"#ffd8d1",.19],[.85,"#8d153e",.3],[1,"#94354c",.68]]);
  function drop(g,x,y,r) {
    svg("ellipse",{cx:x+.65,cy:y+1.2,rx:r,ry:r*.96,fill:"#821439",opacity:.24},g);
    svg("circle",{cx:x,cy:y,r,fill:dew},g);
    svg("circle",{cx:x-.33*r,cy:y-.46*r,r:r*.29,fill:"#fffef7"},g);
  }
  function tulip(id,kind,shade,highlight) {
    const flower = group(id);
    const part = suffix => {
      const layer = group(id+suffix);
      use(flower,id+suffix);
      return layer;
    };
    const rear = part("-cup");
    const root=[0,59];
    const open = kind==="open", tight = kind==="tight";
    const mouth = open? -18 : tight? -54 : -39;
    const w = open?52:tight?33:43;
    const high = open?-58:tight?-66:-63;
    tepal(rear,"deep",root,[[-38,38],[-w-4,-15]],
      [[-w,mouth],[-w+12,high-6],[-17,high+4],[-5,high],[7,high-4],[w-7,high+9],[w,mouth+3]],
      [[44,29],[w+5,-8]],0,.17);
    tepal(rear,shade,root,[[-51,40],[-w-8,-16]],
      [[-w,mouth-2],[-w+9,mouth-18],[-12,mouth-14],[12,mouth+4]],
      [[-16,11],[21,-23]],-12,.15);
    if(open) {
      for(let i=0;i<6;i++) {
        const x=-18+i*7.6,y=-19-random()*14;
        stroke(rear,"M3 17Q"+round(x*.8)+" -10 "+round(x)+" "+round(y),"#ffcc81",1.7);
        svg("ellipse",{cx:x,cy:y,rx:2,ry:4.7,fill:i%2?"#5a2c25":"#ffc361"},rear);
      }
    }
    const right = part("-right");
    const left = part("-left");
    const face = part("-face");
    if (tight) {
      tepal(right,shade,root,[[-24,19],[-13,-36]],
        [[-11,-56],[12,-68],[32,-55],[38,-27]],[[34,48],[50,11]],5,.6);
      tepal(left,highlight,root,[[-45,48],[-54,-13]],
        [[-28,-48],[-17,-64],[-1,-60],[8,-55],[15,-51],[18,-51],[23,-51]],[[21,18],[28,-16]],-9,.25);
      tepal(face,shade,root,[[-26,52],[-33,12]],
        [[-6,-15],[8,-30],[25,-39],[32,-44],[48,-23],[43,2],[35,23]],[[16,58],[32,39]],8,.56);
      if(id==="bud") {
        drop(face,13,8,3.5);
        drop(face,18,15,1.3);
      }
    } else if (open) {
      tepal(right,"rose",root,[[23,19],[12,-15]],
        [[31,-36],[47,-48],[62,-40],[69,-37],[61,-27],[63,-12],[62,0]],[[55,52],[63,24]],4,.71);
      tepal(left,shade,root,[[-58,50],[-63,20]],
        [[-65,-4],[-67,-18],[-64,-27],[-68,-32],[-48,-44],[-31,-30],[-20,-17]],[[3,45],[-21,5]],-8,.19);
      tepal(face,highlight,root,[[-32,59],[-50,33]],
        [[-51,7],[-49,-8],[-49,-16],[-30,-19],[-5,-22],[9,-26],[27,-6]],[[28,43],[40,16]],2,.17);
      tepal(face,shade,[2,59],[[7,55],[9,9]],
        [[20,-3],[32,-20],[45,-15],[54,-25],[52,-17],[56,-12],[55,-6]],[[43,59],[54,22]],5,.48);
      if(id==="openTulip"){
        drop(face,-17,17,3.3);
        drop(face,-24,12,1.6);
      } else drop(face,25,31,2.6);
    } else {
      tepal(right,shade,root,[[21,13],[-13,-6]],
        [[-8,-26],[9,-50],[24,-46],[35,-55],[48,-46],[51,-28],[52,-8]],[[44,58],[57,19]],12,.63);
      tepal(left,highlight,root,[[-42,55],[-56,18]],
        [[-52,-10],[-49,-29],[-47,-31],[-47,-48],[-27,-55],[-5,-38],[8,-25]],[[25,34],[25,-3]],-4,.18);
      tepal(face,shade,[1,59],[[-18,58],[-32,34]],
        [[-29,6],[-31,-24],[-10,-25],[4,-30],[19,-35],[26,-47],[38,-38]],[[40,57],[57,-7]],10,.32);
      if(id==="tulip"){
        drop(face,13,-8,3.7);
        drop(face,19,-11,1.6);
      } else {
        drop(left,-38,1,2.8);
        drop(face,-5,27,1.9);
      }
    }
  }
  tulip("tulip","cup","rose","shell");
  tulip("bud","tight","blush","rose");
  tulip("openTulip","open","rose","blush");
  tulip("silkBud","tight","ruby","rose");
  tulip("apricotTulip","cup","blush","shell");
  tulip("coralTulip","open","shell","rose");

  // Cream ray florets encircle a shallow, domed disk of golden florets.
  const ivory = gradient("porcelain",[0,.1,.94,.35],[
    [0,"#cbb3a0"],[.12,"#fff7df"],[.3,"#fffef8"],[.58,"#fffdf5"],[.84,"#ede5d5"],[1,"#fffef3"]
  ]);
  const reverse = gradient("petalBack",[0,.08,.98,.15],[
    [0,"#998470"],[.19,"#d8c6ae"],[.5,"#fffaed"],[.91,"#fffcf1"],[1,"#e6d5bf"]
  ]);
  const depth = gradient("diskShade",[0,1,0,0],[[0,"#9e551e"],[.28,"#cd9545",.36],[.7,"#c09461",0],[1,"#fff",.12]]);
  for (let i=0;i<6;i++) {
    const ray = group("ray"+i);
    const lean = (i%3-1)*5.5;
    const d = "M-2-11C-3-24 "+(lean-10)+" -36 "+(lean-8)+" -53q1-9 7-8q3-2 6 1c9 9 "+(2-lean)+" 36 "+(-3-lean)+" 49Z";
    path(ray,d,i<3?reverse:ivory);
    path(ray,d,depth);
    stroke(ray,"M-1-18Q"+(lean-5)+" -44 "+(lean-2)+" -56M1-25Q"+(lean+4)+" -47 "+(lean+2)+" -58","#a78360",.65,.33);
    stroke(ray,"M0-18Q"+lean+" -35 "+lean+" -57","#fff",1.7,.61);
  }
  const disk = group("disk");
  const honey = gradient("honey",[.33,.22,.78],[
    [0,"#ffe997"],[.4,"#ffbc25"],[.7,"#dc7712"],[.91,"#9b4e13"],[1,"#693912"]
  ]);
  svg("ellipse",{cx:1,cy:3,rx:20,ry:18,fill:"#9c5629",opacity:.43},disk);
  svg("ellipse",{rx:19,ry:18,fill:honey},disk);
  // Spiral packing avoids a repeated, stamped centre.
  // Batch dots with the same pigment into one path to keep phone rendering light.
  const dots = new Map();
  function pollen(x,y,r,color) {
    const move = "M"+pt([x-r,y])+"a"+pt([r,r])+" 0 1 0 "+round(2*r)+" 0a"+pt([r,r])+" 0 1 0 "+round(-2*r)+" 0";
    dots.set(color,(dots.get(color)||"")+move);
  }
  for(let i=0;i<137;i++){
    const t=i*2.39996,r=Math.sqrt(i)*1.54;
    const x=round(Math.cos(t)*r+random()-.5), y=round(.96*Math.sin(t)*r+random()-.5);
    const size=round(.92+random()*.9);
    pollen(x,y,size,y+x*.42<3?"#cb620d":"#823809");
    pollen(x-.4,y-.74,size*.77,y+x*.4<4 ? (i%3?"#ffdd51":"#fff8ac") : (i%3?"#ffad20":"#ffe477"));
  }
  for (const color of ["#cb620d","#823809","#ffdd51","#fff8ac","#ffad20","#ffe477"])
    path(disk,dots.get(color),color,color==="#cb620d"||color==="#823809"?.66:1);
  for (const [id,count,tilt] of [["daisy",25,0],["fieldDaisy",21,1],["sunDaisy",24,-1]]) {
    const flower = group(id);
    for (let pass=0;pass<2;pass++) {
      for (let i=pass;i<count;i+=2) {
        const a=(i+random()*.34)*360/count;
        const length=.88+random()*.17+tilt*Math.cos(a*Math.PI/180)*.13;
        use(flower,"ray"+(3*pass+Math.floor(random()*3)),0,0,round(a),
          round(.8+random()*.43),round(length));
      }
    }
    use(flower,"disk",0,-tilt*2,0,1,tilt===0 ? 1:1.12);
  }

  // Long tulip blades twist from a silvery face to a deep green underside.
  const blade = gradient("blade",[.07,.28,.94,.58],[
    [0,"#93aa73"],[.23,"#66896b"],[.46,"#436b58"],[.75,"#2f5645"],[1,"#183e33"]
  ]);
  const bladeLight = gradient("bladeLight",[0,.17,1,.74],[
    [0,"#c7cf8b"],[.38,"#97b278"],[.72,"#618569"],[1,"#295d4c"]
  ]);
  const spear = group("spear");
  path(spear,"M0 0C-25-40-22-77-21-116C-19-145-25-170-37-190C-8-173 21-130 16-90C12-52-1-29 0 0",blade);
  path(spear,"M0 0C-21-68 10-131-37-190C-1-156 4-108 0-82C-3-57-9-45 0 0",bladeLight);
  path(spear,"M-37-190C-27-168-18-147-29-104C-35-81-20-32 0 0C-17-50-15-78-13-111Q-8-154-37-190",bladeLight);
  for(let i=0;i<12;i++){
    const h = i/12;
    stroke(spear,"M-1-3C"+round(-47+49*h)+" -89 "+round(2+37*h)+" -115 -36-189",
      i%2?"#f3f1a7":"#314e39",.78,i%2?.25:.15);
  }
  stroke(spear,"M-37-190C-11-154-9-142-14-100Q-20-45-2-4","#f2df9c",1.38,.71);

  const eucalyptus = gradient("eucalyptus",[.17,.09,.98],[
    [0,"#b1c598"],[.44,"#7d9b83"],[.78,"#426958"],[1,"#284639"]
  ]);
  const leaf = group("leaf");
  path(leaf,"M0 0C-26-6-27-33-16-54Q-4-68-4-77C7-70 23-51 21-31C20-15 12-4 0 0",eucalyptus);
  path(leaf,"M0 0Q7-43-4-77C15-63 32-20 0 0","#193d35",.26);
  stroke(leaf,"M-1 3Q6-42-4-75","#dfe2ad",1.16,.76);
  for (let i=0;i<5;i++){
    const y=-7-i*9;
    stroke(leaf,"M1 "+y+"q-15-9-17-21M1 "+y+"q10-6 14-18","#d7dc99",.75,.47);
  }
  const branch = group("branch");
  stroke(branch,"M0 0Q-26-77-9-164M-11-62L-29-86M-12-98L9-118M-6-30L20-59M-10-122L-28-146","#66764b",2.2);
  [[-9,-156,15,.56,.82],[-26,-144,-34,-.76,.63],[5,-114,45,.79,.91],
   [-25,-82,-55,-.9,1.12],[15,-55,67,1,.82],[-6,-33,-74,.68,1.04]]
   .forEach(args=>use(branch,"leaf",...args));

  // Rounded, dusty blue-green eucalyptus spills over the rim of the wrap.
  const silver = gradient("silver",[.7,.08,.92],[
    [0,"#cad6b8"],[.39,"#97b5a0"],[.66,"#719182"],[1,"#345b4b"]
  ]);
  const dollar = group("dollar");
  path(dollar,"M0-2C-15 6-28-10-26-27C-24-46-6-57 10-53C33-47 35-19 17-6Q8 2 0-2",silver);
  path(dollar,"M0-2Q-15-29 8-53Q-6-29 0-2","#d4d4aa",.69);
  stroke(dollar,"M0 1Q-10-30 7-52M-3-13Q12-21 19-33M-3-18L-20-32M-2-29L-12-41M0-33L15-43","#f5e6ab",.6,.6);
  const cascade = group("cascade");
  stroke(cascade,"M0 0Q-71-13-128 87M-59 14L-93 10M-82 32L-87 63M-111 62L-139 63M-28 2L-35 30","#776544",2);
  use(cascade,"dollar",-32,28,-163,.9,.81);
  use(cascade,"dollar",-61,14,-72,.83,1.2);
  use(cascade,"dollar",-91,9,-62,.58,.75);
  use(cascade,"dollar",-85,60,153,-.69,.85);
  use(cascade,"dollar",-128,83,-151,-.53,.83);
  use(cascade,"dollar",-134,64,-81,.54,.7);

  // Airy baby's breath, with some tight buds left on the fine stems.
  const baby = group("baby");
  path(baby,"M-7 0Q-11-7-4-7Q-2-14 3-9Q8-9 8-5Q13-3 8 3Q9 9 3 8Q-2 12-5 7Q-11 6-7 0",ivory);
  path(baby,"M-4 3Q-10-2-5-5Q-1-6 0-3Q4-10 6-4Q10 1 3 2Q6 9-2 6Z","#fffef4");
  path(baby,"M-2 0L0-2L2 0L0 2Z","#e7bf60");
  for(const [id,flip] of [["fork",1],["sprig",-1]]){
    const twig=group(id);
    stroke(twig,"M0 0Q-2-20-7-37L-17-56M-6-36L8-59M-4-22L-23-40","#617645",1.37);
    [[-17,-56,-35,-71],[-18,-56,-13,-73],[8,-59,22,-74],[8,-59,5,-85],
      [-23,-40,-36,-54],[-23,-40,-32,-34],[-7,-37,-2,-56],[8,-59,24,-54],
      [-17,-56,-25,-55],[8,-59,12,-55],[-4,-22,19,-34]].forEach(([a,b,c,d],k)=>{
        const x=round(c+random()*10),y=round(d+random()*10);
        stroke(twig,"M"+a+" "+b+"Q"+round(.7*a+.3*x)+" "+round((y+b)*.5)+" "+x+" "+y,"#7b854e",.94);
        const size=k%3===0 ? .44 : .5+random()*.52;
        use(twig,"baby",x,y,k*flip*61,round(size),round(size*(.66+random()*.33)));
      });
  }
  const spray=group("spray");
  stroke(spray,"M0 0Q0-66-12-133M-7-78L23-108M-2-53L-34-91M-9-104L-32-128","#687647",1.69);
  use(spray,"sprig",-12,-132,16,.91);
  use(spray,"fork",-31,-128,-25,.73);
  use(spray,"fork",23,-108,42,.94);
  use(spray,"sprig",-33,-90,-37,.86);
  use(spray,"fork",0,-70,5,.85);
  use(spray,"sprig",-3,-59,54,.64);
}

