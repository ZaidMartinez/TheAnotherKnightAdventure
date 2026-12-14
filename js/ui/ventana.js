// Tamaño de la ventana de juego (siempre 16:9) y pantalla completa.
// Se guarda en el navegador para recordarlo la próxima vez.

function initVentana({ container, frame, panel, onChange }) {
  const KEY = 'juego.ventana';
  const slider = document.getElementById('size-slider');
  const label = document.getElementById('size-label');
  const fsBtn = document.getElementById('btn-fullscreen');

  const settings = { fit: true, width: 1280 };
  try { Object.assign(settings, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch (e) {} };

  const maxWidth = () => Math.floor(Math.min(window.innerWidth, window.innerHeight * 16 / 9));
  const currentWidth = () =>
    settings.fit ? maxWidth() : Math.max(320, Math.min(settings.width, maxWidth()));

  // Aplica el tamaño a la ventana y avisa para que Phaser reescale el canvas
  function apply() {
    const w = currentWidth(), h = Math.round(w * 9 / 16);
    frame.style.width = w + 'px';
    frame.style.height = h + 'px';
    label.textContent = `${w} × ${h}`;
    onChange();
  }

  // Refleja el estado actual en los controles del panel de ajustes
  function sync() {
    slider.max = maxWidth();
    slider.min = Math.min(480, slider.max);
    slider.value = currentWidth();
    panel.querySelectorAll('[data-size]').forEach(b => {
      const v = b.dataset.size;
      b.classList.toggle('is-selected', v === 'fit' ? settings.fit : (!settings.fit && settings.width === +v));
    });
    fsBtn.textContent = document.fullscreenElement ? 'Salir de pantalla completa' : 'Pantalla completa';
  }

  panel.querySelectorAll('[data-size]').forEach(b => b.addEventListener('click', () => {
    if (b.dataset.size === 'fit') settings.fit = true;
    else { settings.fit = false; settings.width = +b.dataset.size; }
    save(); apply(); sync();
  }));

  slider.addEventListener('input', () => {
    settings.fit = false;
    settings.width = +slider.value;
    save(); apply(); sync();
  });

  fsBtn.addEventListener('click', () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else if (container.requestFullscreen) container.requestFullscreen();
  });

  document.addEventListener('fullscreenchange', () => { apply(); sync(); });
  window.addEventListener('resize', () => { apply(); sync(); });

  return { apply, sync };
}