/* ============================================================
 * ARTIFACT — a hairline figure for the CND Shop hero.
 *
 * An isometric altar (plinth) holding three units, with a floating
 * ring and a small cube hanging above them. The pointer chooses a
 * unit: it lifts, and the bright stroke moves to it. The ring and
 * cube drift toward the pointer on springs. Rest is composed —
 * the ring offset, the cube inside it, one bright mark.
 *
 * Engine: @lucasmarkes/hairline kernel (js/hairline.js).
 * Rules leaned on: 01 hit · 04 accent · 05 rest · 07 cost · 08 clock.
 * ============================================================ */
(function () {
  'use strict';

  const {
    Cam, fit, proj, facing, unproj, rrect, prism, mk, put, solid, pointer,
    register, spring, stepS, tween, tset, tval, tdone, reflect, clamp, r2
  } = HL;

  /* ---------- world ---------- */

  const P_X0 = -46, P_X1 = 46, P_Y0 = -30, P_Y1 = 30, P_R = 8, P_B = 2, P_Z = 14;

  const UNITS = [
    { key: 'a', x0: -38, x1: -14, y0: -24, y1: -2,  h: 26, r: 3.0, b: 1.2 },
    { key: 'b', x0: -4,  x1: 24,  y0: -26, y1: -4,  h: 40, r: 3.0, b: 1.2 },
    { key: 'c', x0: 26,  x1: 44,  y0: 4,   y1: 24,  h: 20, r: 2.5, b: 1.0 }
  ];
  const LIFT = 12;

  const RING_R = 25, RING_Z0 = 60, RING_Z1 = 64;
  const CUBE_R = 7, CUBE_Z0 = 46, CUBE_Z1 = 60;

  const shift = (ring, dx, dy) => ring.map(q => ({ u: q.u + dx, v: q.v + dy, nu: q.nu, nv: q.nv }));

  function mount({ stage, svg, read }, value) {
    /* camera fitted to the most extreme pose: tallest unit lifted, ring at bob peak */
    const C = Cam(45, 0.5, 1.78);
    fit(C, [
      [P_X0, P_Y0, 0], [P_X1, P_Y1, 0], [P_X1, P_Y0, 0], [P_X0, P_Y1, 0],
      [UNITS[1].x0, UNITS[1].y0, P_Z + UNITS[1].h + LIFT],
      [-RING_R, -RING_R, RING_Z1 + 3], [RING_R, RING_R, RING_Z1 + 3]
    ], 200, 162);
    const P = proj(C), front = facing(C);

    /* ---------- statics ---------- */

    const plinthOuter = rrectRing(P_X0, P_Y0, P_X1, P_Y1, P_R);
    const plinthInner = rrectRing(P_X0 + P_B, P_Y0 + P_B, P_X1 - P_B, P_Y1 - P_B, P_R - P_B);

    const root = mk('g', {}, svg);
    reflect(svg, root, P, front, plinthOuter, 0, 16);

    const plinth = solid(root);
    put(plinth, prism(P, front, plinthOuter, plinthInner, 0, P_Z));

    /* three units, painted back to front by x0 + y0 (far corner first) */
    const units = UNITS
      .map((u, i) => ({ ...u, i }))
      .sort((a, b) => (a.x0 + a.y0) - (b.x0 + b.y0))
      .map(u => {
        const outer = rrectRing(u.x0, u.y0, u.x1, u.y1, u.r);
        const inner = rrectRing(u.x0 + u.b, u.y0 + u.b, u.x1 - u.b, u.y1 - u.b, u.r - u.b);
        const g = mk('g', {}, root);
        const s = solid(g);
        const lift = tween(0);
        return { ...u, outer, inner, solid: s, lift, drawn: -1 };
      });

    /* floating ring + cube: drawn last, they are above everything */
    const ringOuter = rrectRing(-RING_R, -RING_R, RING_R, RING_R, 11);
    const ringInner = rrectRing(-RING_R + 1.6, -RING_R + 1.6, RING_R - 1.6, RING_R - 1.6, 11 - 1.6);
    const ringG = mk('g', {}, root);
    const ringSolid = solid(ringG);

    const cubeOuter = rrectRing(-CUBE_R, -CUBE_R, CUBE_R, CUBE_R, 2);
    const cubeInner = rrectRing(-CUBE_R + 0.8, -CUBE_R + 0.8, CUBE_R - 0.8, CUBE_R - 0.8, 2 - 0.8);
    const cubeG = mk('g', {}, root);
    const cubeSolid = solid(cubeG);

    /* rest accent: the ring is the one bright mark */
    ringSolid.sil.classList.add('hi');

    /* ---------- motion ---------- */

    const ox = spring(6, { k: 100, c: 18, m: 1 });
    const oy = spring(-4, { k: 100, c: 18, m: 1 });
    let bobT = 0;

    function drawRing(dx, dy, bob) {
      const z0 = RING_Z0 + bob, z1 = RING_Z1 + bob;
      const o = shift(ringOuter, dx, dy), n = shift(ringInner, dx, dy);
      const paths = prism(P, front, o, n, z0, z1);
      ringSolid.sil.setAttribute('d', paths.sil);
      ringSolid.cr.setAttribute('d', paths.crease);
      /* cube hangs inside the ring, half a beat behind the bob */
      const cb = bob * 0.72;
      const co = shift(cubeOuter, dx * 0.82, dy * 0.82), cn = shift(cubeInner, dx * 0.82, dy * 0.82);
      const cpaths = prism(P, front, co, cn, CUBE_Z0 + cb, CUBE_Z1 + cb);
      cubeSolid.sil.setAttribute('d', cpaths.sil);
      cubeSolid.cr.setAttribute('d', cpaths.crease);
    }

    function drawUnit(u, lift) {
      const dz = Math.round(lift * 100) / 100;
      if (u.drawn === dz) return;
      u.drawn = dz;
      const z0 = P_Z, z1 = P_Z + u.h + dz;
      const paths = prism(P, front, u.outer, u.inner, z0, z1);
      u.solid.sil.setAttribute('d', paths.sil);
      u.solid.cr.setAttribute('d', paths.crease);
    }

    const B = register(stage, (dt, now) => {
      bobT += dt;
      const bob = Math.sin(bobT * 1.1) * 2.2;
      stepS(ox, dt); stepS(oy, dt);
      units.forEach(u => drawUnit(u, tval(u.lift, now)));
      drawRing(ox.x, oy.x, bob);
      /* ambient bob runs only while the stage is on screen — the kernel owns visibility */
      return true;
    });

    /* ---------- choosing ---------- */

    let active = -1;

    /* rule 01: hit anchors are the REST pose, projected once — they never move. */
    const anchors = units.map(u => {
      const cut = (u.x0 + u.x1) / 2, cv = (u.y0 + u.y1) / 2, cz = P_Z + u.h;
      const c = P(cut, cv, cz);
      const corners = [[u.x0, u.y0], [u.x1, u.y0], [u.x1, u.y1], [u.x0, u.y1]]
        .map(([x, y]) => P(x, y, cz));
      const r = Math.max(...corners.map(q => Math.hypot(q[0] - c[0], q[1] - c[1]))) * 1.22;
      return { i: u.i, c, r };
    });
    const ringAnchor = { c: P(6, -4, RING_Z0 + 2), r: RING_R * 1.7 };

    function hit(p) {
      let best = -1, bestGap = 1;
      for (const a of anchors) {
        const d = Math.hypot(p[0] - a.c[0], p[1] - a.c[1]);
        if (d < a.r) {
          const gap = d / a.r;
          if (gap < bestGap) { bestGap = gap; best = a.i; }
        }
      }
      if (best >= 0) return best;
      if (Math.hypot(p[0] - ringAnchor.c[0], p[1] - ringAnchor.c[1]) < ringAnchor.r) return 3;
      return -1;
    }

    function setActive(a) {
      if (a === active) return;
      const now = performance.now();
      active = a;
      units.forEach(u => {
        const delay = Math.abs(u.i - (a >= 0 ? a : 0)) * 40;
        tset(u.lift, a === u.i ? LIFT : 0, now, delay);
        const lit = a === u.i;
        u.solid.sil.classList.toggle('hi', lit);
        u.solid.cr.classList.toggle('hi', lit);
        u.solid.cr.classList.toggle('lo', !lit);
      });
      /* the rest mark gives the bright up to whatever was chosen */
      const ringLit = a === 3 || a === -1;
      ringSolid.sil.classList.toggle('hi', ringLit);
      ringSolid.cr.classList.toggle('hi', a === 3);
      ringSolid.cr.classList.toggle('lo', a !== 3);
      cubeSolid.cr.classList.toggle('lo', a >= 0 && a !== 3);
      read.textContent = a < 0 ? 'rest' : a === 3 ? 'orbit' : 'unit ' + String(a + 1).padStart(2, '0');
      B.wake();
    }

    const ptr = pointer(stage, {
      move: p => {
        setActive(hit(p));
        /* springs follow the pointer on the ring's own plane */
        const w = unproj(C, p[0], p[1], RING_Z0);
        ox.t = clamp(w[0] * 0.5, -18, 18);
        oy.t = clamp(w[1] * 0.5, -18, 18);
        B.wake();
      },
      leave: () => { setActive(-1); ox.t = 6; oy.t = -4; B.wake(); }
    });

    const cleanup = () => {
      B.unregister();
      ptr();
      svg.replaceChildren();
    };

    return { set: () => {}, destroy: cleanup };
  }

  /* rounded footprint ring, six samples per corner so the round reads round */
  function rrectRing(x0, y0, x1, y1, r) {
    return rrect(x0, y0, x1, y1, r, 6);
  }

  window.Artifact = { mount };
})();
