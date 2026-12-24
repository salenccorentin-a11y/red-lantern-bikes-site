/* Carte en relief du Vietnam : un seul moteur pour le site et pour les reels.
 * Demande : three.js r128 (window.THREE) et donnees.js (window.RELIEF_VIETNAM).
 *
 *   const carte = await CarteRelief.creer({ canvas, calque, textures: { vietnam, sol }, langue: "en" });
 *   const film  = carte.film({ duree: 16, jalons: [{ ville: "saigon", t: 2 }, …, { ville: "hanoi", t: 13 }] });
 *   carte.poser(film(t));      // t en secondes ; tout dépend de t seul, donc rendu image par image possible
 *
 * Aucune horloge, aucun hasard, aucun réseau ici : c'est l'appelant qui décide du temps.
 */
(function () {
  "use strict";
  const U = 1 / 100;              // 1 unité = 100 km
  const KM = 111.2;
  const RELIEF = 0.115;           // hauteur à l'écran d'un km de montagne (≈ ×11, lisible à l'échelle du pays)
  const PLAQUE = 0.26;            // épaisseur du pays découpé
  const FOV = 28;
  const rad = Math.PI / 180;
  const borne = (x, a, b) => Math.min(b, Math.max(a, x));
  const mix = (a, b, k) => a + (b - a) * k;
  const doux = (a, b, x) => { const k = borne((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
  const ample = (k) => { k = borne(k, 0, 1); return k * k * k * (k * (6 * k - 15) + 10); };
  const rebond = (k) => { k = borne(k, 0, 1); const c = 1.9; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };

  // Côté du nom par rapport au point (évite la route et les voisins)
  const COTE = { "saigon": "g", "cat-tien": "d", "da-lat": "h", "nha-trang": "d", "quy-nhon": "d", "mang-den": "g", "hoi-an": "b", "da-nang": "d", "hue": "d", "khe-sanh": "g", "phong-nha": "g", "mai-chau": "g", "hanoi": "d" };

  // Noms gardés pour la vue rapprochée (trop serrés à l'échelle du pays)
  const PRES = ["cat-tien", "hoi-an", "khe-sanh"];

  const LANTERNE = '<svg viewBox="-12 -14 24 28" aria-hidden="true"><line y1="-13" y2="-8.5" stroke="#FFCC00" stroke-width="1.2"/><rect x="-4.5" y="-8.5" width="9" height="2.6" rx="1" fill="#FFCC00"/><ellipse rx="7.4" ry="6.6" fill="#DE2E0C"/><path d="M0-6.4V6.4M-3.6-5.6Q-5.4 0-3.6 5.6M3.6-5.6Q5.4 0 3.6 5.6" fill="none" stroke="#FFCC00" stroke-width=".8" opacity=".85"/><rect x="-4" y="5.9" width="8" height="2.4" rx="1" fill="#FFCC00"/><line y1="8.3" y2="13" stroke="#FFCC00" stroke-width="1.4"/></svg>';

  const STYLE = `
.cr-calque{position:absolute;inset:0;overflow:hidden;pointer-events:none;font-family:"Be Vietnam Pro",system-ui,sans-serif;color:#fff;font-size:var(--cr-taille,15px)}
.cr-v,.cr-tete{position:absolute;left:0;top:0;width:0;height:0;will-change:transform,opacity}
.cr-pt{position:absolute;width:.62em;height:.62em;margin:-.31em 0 0 -.31em;border-radius:50%;background:#fff;box-shadow:0 0 0 .16em #071548}
.cr-lan{position:absolute;width:2.5em;height:2.9em;left:-1.25em;top:-2.95em;transform-origin:50% 100%}
.cr-lan svg{width:100%;height:100%;display:block;overflow:visible}
.cr-lan::before{content:"";position:absolute;inset:-1.1em;border-radius:50%;background:radial-gradient(circle,rgba(255,120,50,.75),rgba(222,46,12,.28) 45%,rgba(222,46,12,0) 70%);opacity:var(--feu,1)}
.cr-lan svg{position:relative}
.cr-n{position:absolute;white-space:nowrap;font-weight:700;line-height:1;top:-.5em;text-shadow:0 0 .3em #071548,0 0 .3em #071548,0 0 .7em #071548}
.cr-d .cr-n{left:.75em}.cr-g .cr-n{right:.75em}
.cr-h .cr-n{transform:translateX(-84%);top:-1.6em}.cr-b .cr-n{left:.75em;top:.05em}
.cr-l .cr-n{font-weight:800;font-size:1.28em;top:-1.65em}.cr-l.cr-d .cr-n{left:1.05em}.cr-l.cr-g .cr-n{right:1.05em}
.cr-tete i{position:absolute;border-radius:50%;display:block}
.cr-halo{width:4.4em;height:4.4em;margin:-2.2em 0 0 -2.2em;background:radial-gradient(circle,rgba(255,204,0,.75),rgba(255,120,20,.3) 40%,rgba(255,120,20,0) 70%)}
.cr-onde{width:3em;height:3em;margin:-1.5em 0 0 -1.5em;border:.14em solid #FFCC00}
.cr-coeur{width:1.05em;height:1.05em;margin:-.525em 0 0 -.525em;background:#FFCC00;box-shadow:0 0 0 .2em #071548}
`;

  function image(src) {
    return new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ko(new Error("Image introuvable : " + String(src).slice(0, 80))); i.src = src; });
  }

  // Site : la photo est décodée hors du fil principal (≈ 0,2 s d'arrêt en moins par texture sur un téléphone).
  // Sinon, ou si le navigateur ne sait pas faire : l'image ordinaire.
  async function dalle(src, souffler) {
    if (souffler && window.createImageBitmap) {
      try {
        const rep = await fetch(src);
        if (rep.ok) return await createImageBitmap(await rep.blob(), { premultiplyAlpha: "none", colorSpaceConversion: "none" });
      } catch (e) { /* image ordinaire ci-dessous */ }
    }
    return image(src);
  }

  // Interpolation monotone (Fritsch-Carlson) : la route ne recule jamais, la vitesse ne saute pas
  function monotone(xs, ys) {
    const n = xs.length, d = [], m = [];
    for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]));
    m[0] = 0; m[n - 1] = 0;       // départ et arrivée arrêtés
    for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : 2 / (1 / d[i - 1] + 1 / d[i]);
    return (x) => {
      if (x <= xs[0]) return ys[0];
      if (x >= xs[n - 1]) return ys[n - 1];
      let i = 0; while (x > xs[i + 1]) i++;
      const h = xs[i + 1] - xs[i], t = (x - xs[i]) / h, t2 = t * t, t3 = t2 * t;
      return ys[i] * (2 * t3 - 3 * t2 + 1) + h * m[i] * (t3 - 2 * t2 + t) + ys[i + 1] * (3 * t2 - 2 * t3) + h * m[i + 1] * (t3 - t2);
    };
  }

  async function creer(o) {
    const T = o.three || window.THREE, D = o.donnees || window.RELIEF_VIETNAM;
    const [LON0, LON1, LAT0, LAT1] = D.emprise, [LONC, LATC] = D.centre;
    const X = (lon) => (lon - LONC) * D.cos * KM * U, Z = (lat) => -(lat - LATC) * KM * U;
    const GX = (u) => X(mix(LON0, LON1, u)), GZ = (v) => Z(mix(LAT1, LAT0, v));
    const [imA, imV, imS] = await Promise.all([image(D.altitudes), dalle(o.textures.vietnam, o.souffler), dalle(o.textures.sol, o.souffler)]);

    // Site : rend la main au navigateur entre deux étapes (option « souffler »), la page ne se fige pas.
    // Reels : tout d'un trait, sans minuterie.
    const souffle = () => (o.souffler ? new Promise((ok) => setTimeout(ok, 0)) : null);
    await souffle();

    // --- Altitudes
    const gw = imA.width, gh = imA.height;
    const cv = document.createElement("canvas"); cv.width = gw; cv.height = gh;
    const cx = cv.getContext("2d", { willReadFrequently: true });
    cx.drawImage(imA, 0, 0);
    const brut = cx.getImageData(0, 0, gw, gh).data, alt = new Float32Array(gw * gh);
    for (let i = 0; i < alt.length; i++) { const s = brut[i * 4] / 255; alt[i] = s * s * D.hmax; }
    const altA = (u, v) => {
      const x = borne(u * gw - 0.5, 0, gw - 1.001), y = borne(v * gh - 0.5, 0, gh - 1.001);
      const i = x | 0, j = y | 0, a = x - i, b = y - j, k = j * gw + i;
      return mix(mix(alt[k], alt[k + 1], a), mix(alt[k + gw], alt[k + gw + 1], a), b);
    };
    const Y = (u, v) => altA(u, v) / 1000 * RELIEF;
    // masque des mailles à garder : le contour, avec une petite marge
    cx.fillStyle = "#000"; cx.fillRect(0, 0, gw, gh);
    cx.beginPath(); D.contour.forEach(([u, v], i) => cx[i ? "lineTo" : "moveTo"](u * gw, v * gh)); cx.closePath();
    cx.fillStyle = cx.strokeStyle = "#fff"; cx.lineWidth = 5; cx.fill(); cx.stroke();
    const garde = cx.getImageData(0, 0, gw, gh).data;

    await souffle();

    // --- Rendu
    const rendu = new T.WebGLRenderer({ canvas: o.canvas, antialias: true, alpha: !!o.transparent, preserveDrawingBuffer: !!o.garderImage, powerPreference: "high-performance" });
    rendu.setClearColor(new T.Color(o.fond || "#071548"), o.transparent ? 0 : 1);
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(FOV, 1, 0.05, 200);
    const tex = (im) => { const t = new T.Texture(im);
      if (window.ImageBitmap && im instanceof ImageBitmap) { t.flipY = false; t.repeat.set(1, -1); t.offset.set(0, 1); }   // WebGL ne retourne pas un ImageBitmap
      t.anisotropy = Math.min(8, rendu.capabilities.getMaxAnisotropy()); t.needsUpdate = true; return t; };

    // Sol : mer et voisins
    const sol = new T.Mesh(new T.PlaneGeometry(GX(1) - GX(0), GZ(1) - GZ(0)), new T.MeshBasicMaterial({ map: tex(imS), transparent: true, depthWrite: false }));
    sol.rotation.x = -Math.PI / 2; sol.position.set((GX(0) + GX(1)) / 2, -PLAQUE, (GZ(0) + GZ(1)) / 2); sol.renderOrder = -1;
    scene.add(sol);

    await souffle();

    // Vietnam : maillage du relief, limité aux mailles utiles
    {
      const p = o.pas || 1, nx = Math.floor((gw - 1) / p), ny = Math.floor((gh - 1) / p);
      const id = new Int32Array((nx + 1) * (ny + 1)).fill(-1), pos = [], uv = [], ind = [];
      const som = (i, j) => {
        const k = j * (nx + 1) + i;
        if (id[k] < 0) {
          const u = (i * p + 0.5) / gw, v = (j * p + 0.5) / gh;
          id[k] = pos.length / 3; pos.push(GX(u), Y(u, v), GZ(v)); uv.push(u, 1 - v);
        }
        return id[k];
      };
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        let ok = false;
        for (let b = 0; b <= p && !ok; b++) for (let a = 0; a <= p && !ok; a++) ok = garde[((j * p + b) * gw + i * p + a) * 4] > 0;
        if (!ok) continue;
        const a = som(i, j), b = som(i + 1, j), c = som(i, j + 1), d = som(i + 1, j + 1);
        ind.push(a, c, b, b, c, d);
      }
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
      g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
      g.setIndex(ind);
      scene.add(new T.Mesh(g, new T.MeshBasicMaterial({ map: tex(imV), alphaTest: 0.5 })));
    }

    await souffle();

    // Tranche : le bord du pays
    {
      const pos = [], col = [], ind = [], n = D.contour.length;
      const haut = new T.Color("#3d6df0"), bas = new T.Color("#0a1f6b");
      for (let i = 0; i <= n; i++) {
        const [u, v] = D.contour[i % n], [u0, v0] = D.contour[(i + n - 1) % n], [u1, v1] = D.contour[(i + 1) % n];
        const tx = GX(u1) - GX(u0), tz = GZ(v1) - GZ(v0), l = Math.hypot(tx, tz) || 1;
        const lum = 0.72 + 0.28 * Math.abs(tx / l) + 0.12 * (tz / l);
        pos.push(GX(u), Y(u, v), GZ(v), GX(u), -PLAQUE, GZ(v));
        col.push(haut.r * lum, haut.g * lum, haut.b * lum, bas.r * lum, bas.g * lum, bas.b * lum);
        if (i < n) { const a = i * 2; ind.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
      }
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
      g.setAttribute("color", new T.Float32BufferAttribute(col, 3)); g.setIndex(ind);
      scene.add(new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })));
    }

    await souffle();

    // --- Route
    const km = D.kmTotal, N = 1500, P = [];
    {
      const r = D.route, c = new T.CatmullRomCurve3(r.map((p) => new T.Vector3(X(p[0]), 0, Z(p[1]))), false, "centripetal");
      const kms = r.map((p) => p[2]);
      for (let i = 0, j = 0; i <= N; i++) {
        const k = i / N * km;
        while (j < kms.length - 2 && k > kms[j + 1]) j++;
        const a = (kms[j + 1] - kms[j]) ? (k - kms[j]) / (kms[j + 1] - kms[j]) : 0;
        P.push(c.getPoint(borne((j + a) / (r.length - 1), 0, 1)));
      }
      const U0 = GX(0), DU = GX(1) - U0, V0 = GZ(0), DV = GZ(1) - V0;
      const h = P.map((p) => Y((p.x - U0) / DU, (p.z - V0) / DV));
      P.forEach((p, i) => { let s = 0; for (let d = -3; d <= 3; d++) s = Math.max(s, h[borne(i + d, 0, N)]); p.y = mix(h[i], s, 0.6) + 0.012; });
    }
    const uRoute = { uH: { value: 1 }, uFin: { value: 0 } }, rubans = [];
    {
      const pos = [], tan = [], cote = [], dist = [], ind = [];
      for (let i = 0; i <= N; i++) {
        const a = P[Math.max(0, i - 2)], b = P[Math.min(N, i + 2)], p = P[i];
        for (const s of [-1, 1]) { pos.push(p.x, p.y, p.z); tan.push(b.x - a.x, b.y - a.y, b.z - a.z); cote.push(s); dist.push(i / N); }
        if (i < N) { const k = i * 2; ind.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); }
      }
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("tan", new T.Float32BufferAttribute(tan, 3));
      g.setAttribute("cote", new T.Float32BufferAttribute(cote, 1)); g.setAttribute("dist", new T.Float32BufferAttribute(dist, 1)); g.setIndex(ind);
      const ruban = (ordre, couleur, larg, alpha, mode, profondeur) => {
        const m = new T.ShaderMaterial({
          transparent: true, depthWrite: false, depthTest: profondeur, side: T.DoubleSide,
          uniforms: { uH: uRoute.uH, uFin: uRoute.uFin, uL: { value: larg }, uC: { value: new T.Color(couleur) }, uA: { value: alpha }, uM: { value: mode } },
          vertexShader: `attribute vec3 tan; attribute float cote, dist; uniform float uH, uL; varying float vD, vS;
            void main(){ vec4 p = modelViewMatrix*vec4(position,1.); vec3 t = (modelViewMatrix*vec4(tan,0.)).xyz;
              vec3 n = normalize(cross(t, p.xyz)); float px = max(-p.z,.05)*2./(uH*projectionMatrix[1][1]);
              p.xyz += n*cote*uL*.5*px; vD = dist; vS = cote; gl_Position = projectionMatrix*p; gl_Position.z -= .0012*gl_Position.w; }`,
          fragmentShader: `uniform float uFin, uA, uM; uniform vec3 uC; varying float vD, vS;
            void main(){ vec3 c = uC; float a = uA;
              if (uM > 1.5) { if (vD < uFin || fract(vD*170.) > .5) discard; }
              else { if (vD > uFin) discard; if (uM < .5) c = mix(c, vec3(1.,.8,0.), smoothstep(.022,0.,uFin-vD)*step(uFin,.9995)); else a *= pow(1.-abs(vS),1.6); }
              a *= uM > .5 && uM < 1.5 ? 1. : smoothstep(1.,.72,abs(vS));
              gl_FragColor = vec4(c, a); }`,
        });
        m.uniforms.uL.base = larg;
        const me = new T.Mesh(g, m); me.renderOrder = ordre; me.frustumCulled = false; scene.add(me); rubans.push(m); return m;
      };
      ruban(2, "#ffffff", 2.4, 0.42, 2, true);        // la suite du trajet, en pointillé
      ruban(3, "#DE2E0C", 5.5, 0.34, 0, false);       // la route vue à travers les crêtes
      ruban(4, "#ff7a2a", 26, 0.5, 1, true);          // lueur
      ruban(5, "#071548", 9.5, 0.7, 0, true).uniforms.uC.value.set("#071548");
      ruban(6, "#F03A14", 5.6, 1, 0, true);
    }
    const surRoute = (f) => { const x = borne(f, 0, 1) * N, i = Math.min(N - 1, x | 0); return P[i].clone().lerp(P[i + 1], x - i); };

    await souffle();

    // Trajectoire de caméra : la route lissée (±70 km), le cap lissé (±230 km)
    const lisse = (sig) => {
      const s = sig / km * N, r = Math.ceil(s * 2.5), out = [];
      for (let i = 0; i <= N; i++) {
        let x = 0, z = 0, w = 0;
        for (let d = -r; d <= r; d += 4) { const q = P[borne(i + d, 0, N)], g = Math.exp(-d * d / (2 * s * s)); x += q.x * g; z += q.z * g; w += g; }
        out.push([x / w, z / w]);
      }
      return out;
    };
    const L1 = lisse(70);
    await souffle();
    const L2 = lisse(230);
    await souffle();
    const entre = (L, f) => { const x = borne(f, 0, 1) * N, i = Math.min(N - 1, x | 0), a = x - i; return [mix(L[i][0], L[i + 1][0], a), mix(L[i][1], L[i + 1][1], a)]; };
    const cap = (f) => { const a = entre(L2, f - 0.05), b = entre(L2, f + 0.05); return Math.atan2(b[0] - a[0], -(b[1] - a[1])) / rad; };

    // --- Calque : villes et tête du trajet
    if (!document.getElementById("cr-style")) { const s = document.createElement("style"); s.id = "cr-style"; s.textContent = STYLE; document.head.appendChild(s); }
    const calque = o.calque; calque.classList.add("cr-calque");
    const villes = D.villes.map((v) => {
      const e = document.createElement("div"), c = COTE[v.id] || "d";
      e.className = `cr-v cr-${c}${v.lanterne ? " cr-l" : ""}`;
      e.innerHTML = (v.lanterne ? `<span class="cr-lan">${LANTERNE}</span>` : '<span class="cr-pt"></span>') + '<span class="cr-n"></span>';
      e.lastChild.textContent = v[o.langue || "en"];
      calque.appendChild(e);
      const u = (v.lon - LON0) / (LON1 - LON0), w = (LAT1 - v.lat) / (LAT1 - LAT0);
      return { ...v, f: v.km / km, e, nom: e.lastChild, lan: v.lanterne && e.firstChild, cote: c, p: new T.Vector3(X(v.lon), Y(u, w) + 0.012, Z(v.lat)), l: 0 };
    });
    const tete = document.createElement("div"); tete.className = "cr-tete";
    tete.innerHTML = '<i class="cr-halo"></i><i class="cr-onde"></i><i class="cr-coeur"></i>'; calque.appendChild(tete);
    const onde = tete.children[1];

    await souffle();

    // --- Cadrages
    let larg = 1, haut = 1, em = 15, ens = null, marges = o.marges || { haut: 0.07, bas: 0.05, gauche: 0.07, droite: 0.07 };
    const viser = (q) => {
      const e = q.elev * rad, a = q.az * rad;
      cam.position.set(q.x - Math.sin(a) * Math.cos(e) * q.dist, Math.sin(e) * q.dist, q.z + Math.cos(a) * Math.cos(e) * q.dist);
      cam.lookAt(q.x, 0, q.z); cam.updateMatrixWorld();
    };
    const vec = new T.Vector3();
    const contour3 = D.contour.filter((_, i) => i % 12 === 0).map(([u, v]) => new T.Vector3(GX(u), 0, GZ(v)));
    function cadrerPays(elev, az) {        // tout le pays tient dans le cadre, marges comprises
      const q = { x: 0.2, z: 0, dist: 40, elev, az };
      const cy = marges.bas - marges.haut, dx = 1 - marges.gauche - marges.droite, sx = marges.gauche - marges.droite, dy = 1 - marges.haut - marges.bas;
      for (let k = 0; k < 24; k++) {
        viser(q); let a = 9, b = -9, c = 9, d = -9;
        for (const p of contour3) { vec.copy(p).project(cam); a = Math.min(a, vec.x); b = Math.max(b, vec.x); c = Math.min(c, vec.y); d = Math.max(d, vec.y); }
        const t = Math.tan(FOV / 2 * rad) * q.dist, ex = ((a + b) / 2 - sx) * t * cam.aspect, ey = ((c + d) / 2 - cy) * t / Math.sin(elev * rad), r = az * rad;
        q.x += ex * Math.cos(r) + ey * Math.sin(r); q.z += ex * Math.sin(r) - ey * Math.cos(r);
        q.dist *= mix(1, Math.max((b - a) / 2 / dx, (d - c) / 2 / dy), 0.8);
      }
      return q;
    }
    function taille(l, h, dpr) {
      larg = l; haut = h; rendu.setPixelRatio(dpr || 1); rendu.setSize(l, h, false);
      cam.aspect = l / h; cam.updateProjectionMatrix();
      em = o.em || borne(Math.min(l, h) / 28, 13, 40); calque.style.setProperty("--cr-taille", em + "px");
      uRoute.uH.value = h;
      villes.forEach((v) => { v.l = v.nom.offsetWidth; });
      ens = cadrerPays(o.elevation || 56, o.azimut === undefined ? -4 : o.azimut);
    }

    /** etat = { route: 0..1, suivi: 0 (tout le pays) .. 1 (au plus près), az, elev (ajouts en degrés), t (s, pour l'onde) } */
    function poser(etat) {
      const f = borne(etat.route, 0, 1), s = borne(etat.suivi || 0, 0, 1);
      const [ax, az] = entre(L1, f), c = borne(cap(f) * 0.55, -32, 32);
      const th = Math.tan(FOV / 2 * rad), pres = (o.largeurSuivi || 3.6) / (2 * th * Math.min(1, cam.aspect * 1.05));
      const avance = 0.28;
      const q = {
        x: mix(ens.x, ax + Math.sin(c * rad) * avance, s), z: mix(ens.z, az - Math.cos(c * rad) * avance, s),
        dist: Math.exp(mix(Math.log(ens.dist), Math.log(pres), s)),
        elev: borne(mix(ens.elev, 43, s) + (etat.elev || 0), 22, 88), az: mix(ens.az, c, s) + (etat.az || 0),
      };
      viser(q); uRoute.uFin.value = f;
      rubans.forEach((m) => { m.uniforms.uL.value = m.uniforms.uL.base * em / 15 * mix(0.62, 1, s); }); rendu.render(scene, cam);

      const ecran = (p) => { vec.copy(p).applyMatrix4(cam.matrixWorldInverse); const prof = -vec.z; vec.copy(p).project(cam); return [(vec.x + 1) / 2 * larg, (1 - vec.y) / 2 * haut, prof]; };
      const rang = (v) => { const i = (o.priorite || []).indexOf(v.id); return i < 0 ? 99 : i; };
      const poses = [], tp = ecran(surRoute(f));
      const ordre = villes.slice().sort((a, b) => b.lanterne - a.lanterne || rang(a) - rang(b) || Math.abs(a.f - f) - Math.abs(b.f - f));
      for (const v of ordre) {
        const [x, y, prof] = ecran(v.p), feu = v.f === 0 ? 1 : borne((f - v.f + 0.012) / 0.012, 0, 1);
        let op = v.lanterne ? mix(0.55, 1, feu) : feu;
        if (PRES.includes(v.id)) op *= doux(0.35, 0.8, s);
        op *= prof < 0.1 ? 0 : 1 - doux(1.45, 1.95, prof / q.dist);
        if (o.titreJusqua) op *= doux(o.titreJusqua, o.titreJusqua + em, y - em * (v.lanterne ? 2.9 : 0.6));   // rien sous le titre
        op *= 1 - doux(0, em * 2, -x) - doux(0, em * 2, x - larg);
        // Chevauchements : le nom le moins important s'efface en douceur (pas de saut d'une image à l'autre)
        const h = em * (v.lanterne ? 2.9 : 1.05), w = v.l + em * 1.3, x0 = v.cote === "h" ? x - w * 0.84 : v.cote === "g" ? x - w : x - em * 0.5, y1 = y + em * (v.cote === "h" ? -0.5 : v.cote === "b" ? 1.1 : 0.55);
        let cache = 0;
        if (op > 0.02) for (const r of poses) {
          const ox = Math.min(x0 + w, r.x0 + r.w) - Math.max(x0, r.x0), oy = Math.min(y1, r.y1) - Math.max(y1 - h, r.y1 - r.h);
          if (ox > 0 && oy > 0) cache = Math.max(cache, borne(Math.min(ox, oy) / (em * 0.2), 0, 1) * r.op);
        }
        op *= 1 - cache;
        if (op > 0.02) poses.push({ x0, y1, w, h, op });
        // un nom ne sort jamais à moitié du cadre : il s'efface, le point reste
        const g0 = v.cote === "g" ? x - v.l - em : x, d0 = v.cote === "d" || v.cote === "b" ? x + v.l + em * (v.lanterne ? 1.2 : 0.9) : x;
        v.nom.style.opacity = (1 - doux(-em * 0.9, 0, Math.max(-g0, d0 - larg))).toFixed(3);
        v.e.style.opacity = op.toFixed(3);
        v.e.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) scale(${(v.lanterne ? mix(0.72, 1, rebond(feu)) : Math.max(0.01, rebond(feu))).toFixed(3)})`;
        if (v.lan) { v.lan.style.setProperty("--feu", feu.toFixed(3)); v.lan.style.filter = feu < 1 ? `grayscale(${(1 - feu).toFixed(2)})` : "none"; }
      }
      const vis = etat.tete === undefined ? doux(0, 0.004, f) * (1 - doux(0.996, 1, f)) : etat.tete, b = ((etat.t || 0) % 1.4) / 1.4;
      tete.style.opacity = vis.toFixed(3);
      tete.style.transform = `translate3d(${tp[0].toFixed(2)}px,${tp[1].toFixed(2)}px,0)`;
      onde.style.transform = `scale(${mix(0.35, 1.15, b).toFixed(3)})`; onde.style.opacity = (0.9 * (1 - b)).toFixed(3);
    }

    /** Film : jalons = [{ ville, t, pause? }] (secondes). Caler t sur les mots de la voix pour un reel. */
    function film(p) {
      const xs = [], ys = [];
      p.jalons.forEach((j) => {
        const f = j.route !== undefined ? j.route : villes.find((v) => v.id === j.ville).f;
        xs.push(j.t); ys.push(f); if (j.pause) { xs.push(j.t + j.pause); ys.push(f); }
      });
      const route = monotone(xs, ys), a = xs[0], b = xs[xs.length - 1];
      const plonge = p.plonge || [Math.max(0, a - 1.4), a + 0.9], sort = p.sort || [b - 0.6, b + 1.8];
      return (t) => {
        const s = (p.suivi === undefined ? 1 : p.suivi) * ample((t - plonge[0]) / (plonge[1] - plonge[0])) * (1 - ample((t - sort[0]) / (sort[1] - sort[0])));
        const der = (p.derive === undefined ? 5 : p.derive) * Math.sin(t / Math.max(8, p.duree) * Math.PI * 1.6);
        return { route: route(t), suivi: s, az: der * (1 - 0.5 * s), elev: 0, t };
      };
    }

    const r0 = o.canvas.getBoundingClientRect();
    taille(o.largeur || r0.width || 800, o.hauteur || r0.height || 800, o.dpr || 1);
    // Textures et maillage envoyés un par un à la carte graphique : la première image est le moment le plus lourd
    if (o.souffler) {
      for (const x of [...scene.children]) {
        if (x.material.map) rendu.initTexture(x.material.map);
        await souffle();
      }
      rendu.compile(scene, cam);
      await souffle();
    }
    return {
      poser, film, taille, villes, kmTotal: km, sources: D.sources,
      marges(m) { marges = m; taille(larg, haut, rendu.getPixelRatio()); },
      liberer() { scene.traverse((x) => { if (x.geometry) x.geometry.dispose(); if (x.material) { if (x.material.map) x.material.map.dispose(); x.material.dispose(); } }); rendu.dispose(); calque.replaceChildren(); },
    };
  }
  window.CarteRelief = { creer };
})();
