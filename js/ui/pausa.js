// Menú de pausa (Esc): continuar, tamaño de la ventana y volver al menú.
function initPausa({ getGame, ventana, onQuit }) {
  const pauseEl = document.getElementById('pause');
  const panelMain = document.getElementById('pause-main');
  const panelSettings = document.getElementById('pause-settings');
  const mainNav = createNav(panelMain);
  const settingsNav = createNav(panelSettings);
  let paused = false;
  let view = 'main';   // 'main' | 'settings'

  const currentNav = () => (view === 'settings' ? settingsNav : mainNav);

  function showPanel(name) {
    view = name;
    panelMain.hidden = name !== 'main';
    panelSettings.hidden = name !== 'settings';
    if (name === 'settings') ventana.sync();
    currentNav().reset();
  }

  function pause() {
    const game = getGame();
    if (!game) return;
    paused = true;
    game.scene.pause('GameScene');
    pauseEl.hidden = false;
    showPanel('main');
  }

  function resume() {
    const game = getGame();
    paused = false;
    pauseEl.hidden = true;
    if (game) game.scene.resume('GameScene');
  }

  // Deja la pausa lista para una partida nueva
  function reset() {
    paused = false;
    pauseEl.hidden = true;
    panelMain.hidden = false;
    panelSettings.hidden = true;
    view = 'main';
  }

  document.getElementById('btn-resume').addEventListener('click', resume);
  document.getElementById('btn-settings').addEventListener('click', () => showPanel('settings'));
  document.getElementById('btn-back').addEventListener('click', () => showPanel('main'));
  document.getElementById('btn-quit').addEventListener('click', onQuit);

  document.addEventListener('keydown', e => {
    if (!getGame()) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      if (e.repeat) return;
      if (!paused) pause();
      else if (view === 'settings') showPanel('main');
      else resume();
      return;
    }
    if (paused && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      e.preventDefault();
      currentNav().move(e.key === 'ArrowDown' ? 1 : -1);
    }
  });

  return { reset };
}