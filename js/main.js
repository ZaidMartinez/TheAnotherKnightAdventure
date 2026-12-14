// Punto de entrada: une el menú, la pausa, el tamaño de ventana y el juego de Phaser.
// Todos los archivos son scripts normales (sin módulos), así que el juego funciona
// abriendo index.html con doble clic. El orden de carga está en index.html.
(() => {
  const container = document.getElementById('game-container');
  const frame = document.getElementById('game-frame');
  const aviso = document.getElementById('aviso');
  let game = null;

  const archivoLocal = location.protocol === 'file:';

  const ventana = initVentana({
    container,
    frame,
    panel: document.getElementById('pause-settings'),
    onChange: () => requestAnimationFrame(() => game && game.scale.refresh())
  });

  const pausa = initPausa({ getGame: () => game, ventana, onQuit: backToMenu });
  const menu = initMenu({ onStart: startGame });

  function mostrarAviso(texto) {
    aviso.textContent = texto;
    aviso.hidden = false;
  }

  // mode: 'play' | 'tutorial'. La escena lo lee con this.registry.get('mode')
  function startGame(mode) {
    if (game) return;
    const existe = leer => { try { return leer() !== undefined; } catch (e) { return false; } };
    const faltan = [];
    if (!existe(() => Phaser)) faltan.push('js/lib/phaser.min.js');
    if (!existe(() => GAME_CONFIG)) faltan.push('js/config.js');
    if (!existe(() => GameScene)) faltan.push('js/scenes/GameScene.js');
    if (!existe(() => TutorialScene)) faltan.push('js/scenes/TutorialScene.js');
    if (faltan.length) {
      const detalle = (window.__errores || []).join(' | ');
      mostrarAviso('No se cargó: ' + faltan.join(', ') + '. Comprueba que el archivo exista en tu carpeta ' +
        'y que sea la versión nueva (sin "export" ni "import" al inicio). Recarga con Ctrl+F5.' +
        (detalle ? ' Detalle: ' + detalle : ''));
      return;
    }
    try {
      aviso.hidden = true;
      menu.hide();
      container.hidden = false;
      pausa.reset();
      ventana.apply();

      game = new Phaser.Game({
        type: archivoLocal ? Phaser.CANVAS : Phaser.AUTO,
        parent: frame,
        width: GAME_CONFIG.width,
        height: GAME_CONFIG.height,
        backgroundColor: '#000000',
        pixelArt: GAME_CONFIG.pixelArt !== false,
        loader: { imageLoadType: archivoLocal ? 'HTMLImageElement' : 'XHR' },
        physics: { default: 'arcade', arcade: { gravity: { y: GAME_CONFIG.gravity }, debug: !!GAME_CONFIG.debug } },
        scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
        scene: [GameScene, TutorialScene],
        callbacks: {
          preBoot: g => {
            g.registry.set('mode', mode);
            g.registry.set('onQuit', backToMenu);
          }
        }
      });
    } catch (err) {
      console.error(err);
      game = null;
      container.hidden = true;
      menu.show();
      mostrarAviso('No se pudo iniciar el juego: ' + err.message);
    }
  }

  function backToMenu() {
    if (!game) return;
    if (document.fullscreenElement) document.exitFullscreen();
    pausa.reset();
    game.destroy(true);
    game = null;
    container.hidden = true;
    menu.show();
  }
})();
