// Estilo oscuro común (público mayor de 16): colores apagados y duros, viñeta, grano de película y brasas.
(function(){
  const css = `
  .stage > svg{filter:saturate(.55) contrast(1.28) brightness(.82) sepia(.18)}
  .grim-v{position:absolute;inset:0;pointer-events:none;z-index:5;background:
     radial-gradient(120% 95% at 50% 42%, transparent 45%, rgba(8,4,2,.55) 78%, rgba(0,0,0,.88) 100%),
     linear-gradient(180deg, rgba(20,6,2,.25), transparent 30%, transparent 70%, rgba(10,0,0,.45))}
  .grim-g{position:absolute;inset:-50%;pointer-events:none;z-index:6;opacity:.16;mix-blend-mode:overlay;
     background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 .9 0'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)'/%3E%3C/svg%3E");
     animation:grimg .5s steps(4) infinite}
  @keyframes grimg{0%{transform:translate(0,0)}25%{transform:translate(-7%,4%)}50%{transform:translate(5%,-6%)}75%{transform:translate(-3%,-2%)}100%{transform:translate(0,0)}}
  .grim-e{position:absolute;bottom:-10px;width:3px;height:3px;border-radius:50%;background:#ff7a2a;box-shadow:0 0 6px 2px #ff4a0a;pointer-events:none;z-index:7;opacity:0;animation:grime linear infinite}
  @keyframes grime{0%{transform:translate(0,0);opacity:0}10%{opacity:.9}100%{transform:translate(var(--dx),-110vh);opacity:0}}
  @media (prefers-reduced-motion:reduce){.grim-g,.grim-e{animation:none}.grim-e{display:none}}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  addEventListener('DOMContentLoaded', () => {
    const stage = document.getElementById('stage') || document.body; if (getComputedStyle(stage).position === 'static') stage.style.position = 'relative';
    stage.style.overflow = 'hidden';
    for (const c of ['grim-v', 'grim-g']) { const d = document.createElement('div'); d.className = c; d.setAttribute('aria-hidden', 'true'); stage.appendChild(d); }
    for (let i = 0; i < 14; i++) { const e = document.createElement('i'); e.className = 'grim-e'; e.setAttribute('aria-hidden', 'true');
      e.style.left = (Math.random() * 100) + '%'; e.style.setProperty('--dx', ((Math.random() - .5) * 80) + 'px');
      e.style.animationDuration = (4 + Math.random() * 5) + 's'; e.style.animationDelay = (-Math.random() * 8) + 's'; stage.appendChild(e); }
  });
})();
