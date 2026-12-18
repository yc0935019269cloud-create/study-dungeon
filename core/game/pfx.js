/* Optional, isolated PixelFX overlay. */
window.PFX = (() => {
  let layers = [], disabled = false, slow = 0, raf = 0, last = 0;
  function cleanup(layer) {
    layer.canvas.remove();
    if (layer.changedPosition && layer.host.style.position === 'relative') layer.host.style.position = layer.position;
    layers = layers.filter(x => x !== layer);
  }
  function tick(now) {
    raf = 0;
    const start = performance.now(), dt = last ? Math.min((now - last) / 1000, .05) : .016;
    last = now;
    try {
      const api = window.PixelFXBundle;
      if (!api) throw new Error('missing bundle');
      for (const layer of [...layers]) {
        if (!layer.host.isConnected || !layer.canvas.isConnected) { cleanup(layer); continue; }
        api.clearFrame(layer.frame);
        layer.items = layer.items.filter(item => {
          if (now - item.started >= item.maxMs && !item.stopped) { item.fx.stop(); item.stopped = true; }
          item.fx.update(dt * item.speed);
          if (item.fx.done() || now - item.started > item.maxMs + 300) return false;
          item.fx.draw(layer.frame, 'back'); item.fx.draw(layer.frame, 'front'); return true;
        });
        if (!layer.items.length) { cleanup(layer); continue; }
        api.composite(layer.frame, layer.image.data, null);
        layer.ctx.putImageData(layer.image, 0, 0);
      }
      slow = performance.now() - start > 14 ? slow + 1 : 0;
      if (slow >= 20) { disabled = true; layers.slice().forEach(cleanup); }
      if (layers.length) raf = requestAnimationFrame(tick); else last = 0;
    } catch (_) { layers.slice().forEach(cleanup); last = 0; }
  }
  function play(id, opt = {}) {
    try {
      const api = window.PixelFXBundle;
      if (disabled || !api || !api.effects[id] || (typeof Store !== 'undefined' && Store.settings && Store.settings.pfx === false) || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) return false;
      const host = opt.host || document.getElementById('stage') || document.getElementById('lbStage');
      if (!host || !host.isConnected) return false;
      const zoom = Math.max(.5, opt.zoom || 2), width = host.clientWidth, height = host.clientHeight;
      if (!width || !height) return false;
      let layer = layers.find(x => x.host === host && x.zoom === zoom && x.width === width && x.height === height);
      for (const old of layers.filter(x => x.host === host && x !== layer)) cleanup(old);
      if (!layer) {
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.ceil(width / zoom)); canvas.height = Math.max(1, Math.ceil(height / zoom));
        canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:8;image-rendering:pixelated';
        const position = host.style.position, changedPosition = getComputedStyle(host).position === 'static';
        if (changedPosition) host.style.position = 'relative';
        host.appendChild(canvas);
        const ctx = canvas.getContext('2d');
        layer = { host, canvas, ctx, zoom, width, height, position, changedPosition, frame: api.createFrame(canvas.width, canvas.height), image: ctx.createImageData(canvas.width, canvas.height), items: [] };
        layers.push(layer);
      }
      const target = opt.at === 'hero' ? document.getElementById('eHero') || document.getElementById('lbHeroBody') : opt.at === 'mon' ? document.getElementById('eMon') || document.getElementById('lbMonBody') : null;
      const h = host.getBoundingClientRect(), t = target && target.getBoundingClientRect();
      const sx = width / h.width, sy = height / h.height;
      const x = t ? (t.left - h.left + t.width / 2) * sx : width / 2;
      const y = t ? (t.top - h.top + t.height * .65) * sy : height * .65;
      const fx = api.createFx(api.effects[id], { x: x / zoom, y: (y + (opt.dy || 0)) / zoom, flip: !!opt.flip, ...(opt.palette ? { palette: opt.palette } : {}), seed: Math.floor(Math.random() * 100000) });
      while (layers.reduce((n, l) => n + l.items.length, 0) >= 3) {
        const oldest = layers.flatMap(l => l.items.map(item => ({ l, item }))).sort((a, b) => a.item.started - b.item.started)[0];
        oldest.l.items.splice(oldest.l.items.indexOf(oldest.item), 1);
      }
      layer.items.push({ fx, started: performance.now(), speed: Math.max(.1, opt.speed || 2), maxMs: Math.min(900, opt.maxMs || 650), stopped: false });
      if (!raf) { last = 0; raf = requestAnimationFrame(tick); }
      return true;
    } catch (_) { layers.slice().forEach(cleanup); if (raf) cancelAnimationFrame(raf); raf = 0; last = 0; return false; }
  }
  return { play };
})();
