(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const words = JSON.parse($("words").textContent);
  const photos = JSON.parse($("photos").textContent);
  $("photos").remove();

  // Frame the first portrait for the tiny tab icon only. Keep the gallery full-size.
  if (photos.length) {
    const portrait = new Image();
    portrait.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 96;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      const w = portrait.naturalWidth, h = portrait.naturalHeight;
      const side = Math.min(w, h) * .8;
      const top = Math.max(0, h * .405 - side / 2);
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(portrait, (w - side) / 2, top, side, side, 0, 0, 96, 96);
      const icon = $("tabIcon");
      icon.type = "image/png";
      icon.href = canvas.toDataURL("image/png");
    };
    portrait.src = photos[0];
  }
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const scene = $("scene"), garden = $("garden"), intro = $("intro");
  const modal = $("overlay"), card = $("polaroid"), photo = $("photo");
  const svgNS = "http://www.w3.org/2000/svg";
  function svg(tag, attrs, parent) {
    const el = document.createElementNS(svgNS, tag);
    for (const [name, value] of Object.entries(attrs)) el.setAttribute(name, value);
    parent.append(el);
    return el;
  }

  drawBotanicals(document.querySelector(".palette defs"),svg);

  // The wrapping and foliage never bend. Cache just that SVG layer before opening
  // so the browser needn't paint hundreds of tiny flowers on every frame.
  function prepareWrapping() {
    if (reduce.matches) return;
    const original = document.querySelector("svg.bouquet");
    const art = original.cloneNode(true);
    art.setAttribute("width",1200);
    art.setAttribute("height",1480);
    art.prepend(document.querySelector(".palette defs").cloneNode(true));
    const style = svg("style",{},art);
    style.textContent = ".edgeLeaves {filter:drop-shadow(2px 4px 2px #452e1b42)} #ribbon {filter:drop-shadow(3px 6px 3px #6a211d52)}";
    const layer = new Image();
    layer.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = 1200;
      canvas.height = 1480;
      canvas.className = "bouquet";
      canvas.setAttribute("aria-hidden","true");
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.drawImage(layer,0,0);
      // Retain the SVG definitions shared by the illustrated Polaroids.
      original.after(canvas);
      original.style.display = "none";
    };
    layer.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(art));
  }
  // Show the envelope first. Preparation never blocks the Open button.
  window.addEventListener("load", () => {
    if ("requestIdleCallback" in window) window.requestIdleCallback(prepareWrapping,{timeout:650});
    else setTimeout(prepareWrapping,100);
  }, {once:true});

  // Keep the handwritten line centred, including the separately inked heart.
  const heart = /♡$/.test(words.greeting);
  const greeting = $("greeting");
  greeting.textContent = words.greeting.replace(/\s*♡$/, "");
  $("envelope").setAttribute("aria-label", words.greeting + " — Open your surprise");
  $("bouquetLine").textContent = words.bouquet;
  $("recipient").textContent = words.recipient ? "Dear " + words.recipient + "," : "";
  $("sender").textContent = words.sender && !words.sender.startsWith("-")
    ? "With love, " + words.sender : words.sender;
  // Keep a short sign-off in handwriting when the message changes.
  const lastLine = words.note.split(". ").pop();
  const ending = lastLine !== words.note && lastLine.length <= 18 ? lastLine : "";
  $("message").textContent = ending ? words.note.slice(0, -ending.length).trim() : words.note;
  $("ending").textContent = ending;

  function fitGreeting() {
    if (intro.hidden) return;
    greeting.setAttribute("font-size", 65);
    const initial = greeting.getComputedTextLength();
    const size = Math.min(65, 65 * (heart ? 390 : 438) / (initial || 1));
    greeting.setAttribute("font-size", size);
    greeting.setAttribute("x", heart ? 276 : 300);
    const end = 276 + greeting.getComputedTextLength()/2;
    $("signatureHeart").setAttribute("transform", heart ?
      "translate(" + (end + 29) + " 308) rotate(9) scale(1.13)" : "scale(0)");
  }
  fitGreeting();
  document.fonts.ready.then(fitGreeting);

  // Individual pressed petals stay near the margins, away from the photo.
  const air = [
    [7,42,34,32,.71], [23,26,24,121,.67], [28,78,40,96,.83],
    [85,33,36,146,.86], [91,54,23,42,.64], [73,69,30,47,.72],
    [58,7,24,84,.62], [12,68,18,56,.62], [65,89,34,113,.6]
  ];
  air.forEach(([x,y,w,a,o],i) => {
    const petal = svg("svg", {viewBox:"-27 -27 54 54", class:"fall"}, $("drift"));
    const styles = {x:x+"%",y:y+"%",size:"clamp(15px,"+ w/11 +"vw,"+w+"px)",
      spin:a+"deg",o,time:(7 + i%4*1.42)+"s",delay:(-i*2.06)+"s"};
    for (const [k,v] of Object.entries(styles)) petal.style.setProperty("--" + k,v);
    svg("use", {href:"#petal",transform:"scale(.77 1.1)"},petal);
  });

  // Coordinates, rotation, paint scale and bloom sequence in the 600 x 740 illustration.
  const flowers = [
    ["tulip",436,183,23,1.04,1.09,3],
    ["fieldDaisy",483,284,37,1,.81,7],
    ["silkBud",380,317,22,-1.14,1.08,9],
    ["daisy",281,364,-11,1.13,1,10],
    ["coralTulip",168,335,-32,.94,1.02,8],
    ["sunDaisy",95,261,-33,.94,.73,6],
    ["bud",147,142,-29,1.03,1.13,2],
    ["daisy",201,223,6,.97,.94,4],
    ["apricotTulip",268,99,-8,1.14,1.18,0],
    ["fieldDaisy",355,163,24,.91,.71,1],
    ["openTulip",300,250,-4,1.06,1.06,5]
  ];
  flowers.forEach(([kind,x,y,angle,sx,sy,order], index) => {
    // Each flower can move independently of the detailed leaves and paper underneath.
    const box = (parent, className) => {
      const el = document.createElement("div");
      el.className = className;
      parent.append(el);
      return el;
    };
    const group = box($("blossoms"),"flowerHead");
    group.style.cssText = "left:"+x/6+"%;top:"+y/7.4+"%;transform:translate(-50%,-50%) rotate("+angle+"deg) scale("+sx+","+sy+")";
    const bloom = box(group,"bloom");
    bloom.style.setProperty("--wait", (1.37 + order*.16) + "s");
    const bend = box(bloom,"bend");
    const face = index === 0 ? box(bend,"wave") : bend;
    const daisy = kind.toLowerCase().endsWith("daisy");
    const layers = daisy ? [""] : ["cup","right","left","face"];
    for (const layer of layers) {
      const petal = svg("svg",{viewBox:"-80 -80 160 160",class:layer ? "unfurl "+layer : "rays"},face);
      svg("use",{href:"#"+kind+(layer?"-"+layer:"")},petal);
    }
    const choice = document.createElement("button");
    choice.type = "button";
    choice.className = "flower";
    choice.setAttribute("aria-label", (daisy ? "Daisy" : "Tulip") +
      " " + (index + 1) + " — " + (photos.length ? "see a photo" : "read a love note"));
    choice.style.left = (x/6)+"%";
    choice.style.top = (y/7.4)+"%";
    for (const event of ["pointerenter","focus"]) choice.addEventListener(event, () => group.classList.add("lift"));
    for (const event of ["pointerleave","blur"]) choice.addEventListener(event, () => group.classList.remove("lift"));
    choice.onclick = () => remember(index);
    $("choices").append(choice);
  });
  // The smaller white flowers also lead to the nearest large bloom's keepsake.
  document.querySelector(".arrangement").addEventListener("click", e => {
    if (e.target.closest("button")) return;
    const area = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX-area.left)*600/area.width, y = (e.clientY-area.top)*740/area.height;
    if (y < 40 || y > 420 || x < 20 || x > 581) return;
    const distance = flowers.map(([,cx,cy]) => Math.hypot(x-cx,y-cy));
    const nearest = Math.min(...distance);
    if (nearest < 100) remember(distance.indexOf(nearest));
  });

  let opening = false;
  function openLetter() {
    if (opening) return;
    opening = true;
    intro.inert = true;
    garden.hidden = false;
    scene.classList.add("opened");
    const reveal = () => {
      garden.inert = false;
      intro.hidden = true;
      $("bouquetLine").focus({preventScroll:true});
    };
    if (reduce.matches) reveal();
    else setTimeout(reveal, 2660);
  }
  $("envelope").onclick = $("open").onclick = openLetter;
  $("hint").onclick = () => remember(0);

  // The first flower points to the first file. A single photo still receives
  // a different caption at every bloom, as do the illustrated keepsakes.
  const total = photos.length > 1 ? photos.length : flowers.length;
  let index = 0, compliment = 0;
  function remember(flower) {
    garden.classList.add("explored");
    index = flower % total;
    compliment = flower;
    $("letter").hidden = true;
    $("memory").hidden = false;
    paintMemory();
    modal.showModal();
    modal.scrollTop = 0;
  }

  function illustrate(i) {
    const art = $("drawing");
    art.replaceChildren();
    art.removeAttribute("hidden");
    photo.hidden = true;
    card.style.setProperty("--ratio", 1);
    const place = (name,x,y,a,s) => svg("use", {href:"#"+name,
      transform:"translate("+x+" "+y+") rotate("+a+") scale("+s+")"},art);
    const focus = flowers[i % flowers.length][0];
    place("branch",147,250,-36,.77);
    place("spray",139,250,28,.85);
    place("spear",155,250,19,.86);
    svg("path",{d:"M149 254Q135 162 149 96", stroke:"#798558", "stroke-width":6, fill:"none"},art);
    place(focus,148,99,(i % 5)*5-11,1.12);
    place(i%2 ? "daisy" : "bud",98,169,-32,.49);
    place("loop",150,230,10,.36);
    place("loop",150,230,174,.36);
    place("knot",150,230,0,.5);
    place("inkHeart",222,63,12,.88);
    place("heart",212,80,-8,.44);
    place("shine",56,75,-5,.74);
    place("shine",246,217,5,.84);
  }

  function paintMemory() {
    const src = photos[index % (photos.length || 1)];
    const caption = words.compliments[compliment % words.compliments.length];
    $("caption").textContent = caption;
    $("count").textContent = (index + 1) + " / " + total;
    card.style.setProperty("--tilt", index % 2 ? "2.5deg" : "-2.7deg");
    if (src) {
      $("drawing").setAttribute("hidden","");
      photo.hidden = false;
      photo.alt = "Photo " + (index % photos.length + 1) + " of " + photos.length;
      photo.onload = () => {
        card.style.setProperty("--ratio", photo.naturalWidth / photo.naturalHeight);
      };
      photo.onerror = () => illustrate(compliment);
      photo.src = src;
      if (photo.complete && photo.naturalWidth) photo.onload();
    } else illustrate(compliment);
    card.classList.remove("arrive");
    void card.offsetWidth;
    card.classList.add("arrive");
  }
  function move(step) {
    index = (index + step + total) % total;
    compliment = index;
    paintMemory();
  }
  $("prev").onclick = () => move(-1);
  $("next").onclick = () => move(1);
  modal.addEventListener("keydown", e => {
    if ($("memory").hidden) return;
    if (e.key === "ArrowLeft") move(-1);
    if (e.key === "ArrowRight") move(1);
  });
  let start = null;
  const gallery = $("memory");
  gallery.onpointerdown = e => {
    start = null;
    if (!e.isPrimary || e.target.closest("button")) return;
    start = {x:e.clientX, y:e.clientY};
    gallery.setPointerCapture(e.pointerId);
  };
  gallery.onpointercancel = () => { start = null };
  gallery.onpointerup = e => {
    if (!start) return;
    const dx = e.clientX - start.x, dy = e.clientY - start.y;
    if (Math.abs(dx)>40 && Math.abs(dx)>Math.abs(dy)*1.25) move(dx<0 ? 1 : -1);
    start = null;
  };
  $("back").onclick = $("close").onclick = () => modal.close();
  $("tag").onclick = () => {
    garden.classList.add("explored");
    $("memory").hidden = true;
    $("letter").hidden = false;
    modal.showModal();
    $("paper").focus({preventScroll:true});
    modal.scrollTop = 0;
  };
  $("replay").onclick = () => {
    modal.close();
    garden.hidden = true;
    garden.inert = true;
    garden.classList.remove("explored");
    scene.classList.remove("opened");
    intro.hidden = false;
    intro.inert = false;
    opening = false;
    fitGreeting();
    $("open").focus({preventScroll:true});
    if (!reduce.matches) setTimeout(openLetter, 820);
  };
})();
