// Kit común para las animaciones de las pruebas de los dioses.
// Modos: tarjeta (normal), pelea (?fight=1, la app manda {hp, hit} con postMessage) y victoria (?fin=1).
(function(){
  const NS = 'http://www.w3.org/2000/svg';
  const Q = new URLSearchParams(location.search);
  const K = window.K = {
    FIN: Q.get('fin') === '1', FIGHT: Q.get('fight') === '1',
    HP: +(Q.get('hp') ?? 1), hurt: 0, t: 0, T: 0, dt: 0,
    calm: matchMedia('(prefers-reduced-motion: reduce)').matches,
    $: id => document.getElementById(id),
    mk(tag, attrs, parent){ const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; },
    parts: [],
    // partícula simple: círculo o texto que se mueve y se desvanece
    part(o){ K.parts.push(Object.assign({t:0, life:1, vx:0, vy:0, g:0, grow:0}, o)); },
    lerp: (a, b, k) => a + (b - a) * k,
    clamp: (v, a, b) => Math.max(a, Math.min(b, v)),
    ramp: (T, a, b) => Math.max(0, Math.min(1, (T - a) / (b - a))),
    onHit: null, onTap: null, update: null, focusY: 300
  };
  addEventListener('message', e => { const d = e.data || {}; if (typeof d.hp === 'number') { K.HP = K.clamp(d.hp, 0, 1); if (d.hit) { K.hurt = .35; K.onHit && K.onHit(); } } });
  addEventListener('DOMContentLoaded', () => {
    const st = document.getElementById('stage');
    if (st && !K.FIN && !K.FIGHT) st.addEventListener('click', () => K.onTap && K.onTap());
    let last = performance.now(), cam = null;
    const frame = now => {
      const dt = Math.min(.05, (now - last) / 1000); last = now;
      K.dt = dt; K.t += dt; if (K.FIN) K.T += dt; K.hurt = Math.max(0, K.hurt - dt);
      K.update && K.update(K.calm ? 0 : K.t, dt);
      for (let i = K.parts.length - 1; i >= 0; i--) {
        const p = K.parts[i]; p.t += dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
        if (p.el.tagName === 'text') { p.el.setAttribute('x', p.x.toFixed(1)); p.el.setAttribute('y', p.y.toFixed(1)); }
        else { p.el.setAttribute('cx', p.x.toFixed(1)); p.el.setAttribute('cy', p.y.toFixed(1)); if (p.grow) p.el.setAttribute('r', (p.r0 + p.t * p.grow).toFixed(1)); }
        p.el.setAttribute('opacity', ((p.op ?? 1) * Math.max(0, 1 - p.t / p.life)).toFixed(2));
        if (p.t > p.life) { p.el.remove(); K.parts.splice(i, 1); }
      }
      // en la pelea el panel es ancho: la cámara sigue al personaje
      if (K.FIGHT) { const sv = document.querySelector('svg'), w = sv.clientWidth || 1, h = sv.clientHeight || 1, vis = Math.min(520, 400 * h / w);
        const vy = K.clamp(K.focusY - vis * .5, 40, 560 - vis); cam = cam == null ? vy : cam + (vy - cam) * Math.min(1, dt * 3); sv.setAttribute('viewBox', `0 ${cam.toFixed(1)} 400 ${vis.toFixed(1)}`); }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  });
})();
