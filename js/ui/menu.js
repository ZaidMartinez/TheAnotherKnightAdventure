// Menú principal: navegación y botones Jugar / Tutorial.
function initMenu({ onStart }) {
  const el = document.getElementById('menu');
  const nav = createNav(el);

  // Cada botón tiene data-mode ("play" o "tutorial")
  el.querySelectorAll('[data-mode]').forEach(btn =>
    btn.addEventListener('click', () => onStart(btn.dataset.mode)));

  document.addEventListener('keydown', e => {
    if (el.hidden) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      nav.move(e.key === 'ArrowDown' ? 1 : -1);
    }
  });

  nav.reset();
  return {
    show() { el.hidden = false; nav.reset(); },
    hide() { el.hidden = true; }
  };
}