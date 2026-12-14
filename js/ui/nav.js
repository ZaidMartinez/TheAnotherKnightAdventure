// Navegación de una lista de opciones: un solo elemento activo a la vez (ratón o flechas).
// Las opciones son los elementos con la clase "nav-item" dentro de root.
function createNav(root) {
  let idx = 0;
  const items = () => [...root.querySelectorAll('.nav-item')];

  function set(i) {
    const list = items();
    idx = (i + list.length) % list.length;
    list.forEach((el, n) => el.classList.toggle('is-active', n === idx));
    list[idx].focus({ preventScroll: true });
  }

  root.addEventListener('mouseover', e => {
    const el = e.target.closest('.nav-item');
    if (el) set(items().indexOf(el));
  });

  return { move: d => set(idx + d), reset: () => set(0) };
}