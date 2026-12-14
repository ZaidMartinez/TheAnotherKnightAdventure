// Configuración editable del juego: resolución, mundo, imágenes y plataformas.
const GAME_CONFIG = {
  width: 1280,            // resolución interna 16:9 (la ventana de pausa solo la escala)
  height: 720,
  worldWidth: 1280,       // si es mayor que 'width', la cámara sigue al jugador
  gravity: 1800,
  pixelArt: true,         // sin suavizado al escalar (para pixel art)
  debug: false,           // true = dibuja las hitboxes para ajustarlas

  // Capas de fondo, de atrás hacia delante.
  backgrounds: [
    { key: 'bg-3', path: 'assets/Final/Background_Church.jpg' },
  ],

  // Imágenes sueltas de decoración. x, y en píxeles del juego; origin = punto de anclaje (0 a 1)
  props: [
    // { key: 'farol', path: 'assets/sprites/farol.png', x: 300, y: 672, origin: [0.5, 1], scale: 1 },
  ],

  // Plataformas: x, y = centro; w, h en píxeles. Por ahora solo el suelo.
  // showPlatforms: false = invisible pero con hitbox (el fondo ya dibuja el suelo)
  showPlatforms: false,
  platforms: [
    { x: 640, y: 696, w: 1280, h: 48 },   // suelo
    // { x: 360, y: 540, w: 220, h: 24 },  // plataformas para más adelante
  ],

  // Sprite sheets: PNG con los cuadros en cuadrícula. frameWidth/frameHeight = tamaño de UN cuadro.
  spritesheets: [
    // { key: 'player', path: 'assets/Final/player.png', frameWidth: 64, frameHeight: 64 },
  ],

  // Animaciones: los cuadros se numeran de izquierda a derecha y de arriba abajo, empezando en 0.
  animations: [
    // { key: 'idle', sheet: 'player', start: 0, end: 5,  frameRate: 8,  repeat: -1 },
    // { key: 'run',  sheet: 'player', start: 6, end: 13, frameRate: 12, repeat: -1 },
    // { key: 'jump', sheet: 'player', start: 14, end: 17, frameRate: 10, repeat: 0 },
  ],

  // Jugador. w/h = hitbox. Con sprite sheet: sheet = su key, scale = escala,
  // anim = animación inicial; hitbox: { w, h, offsetX, offsetY } es opcional (en píxeles del cuadro).
  player: { x: 160, y: 500, w: 40, h: 68 /*, sheet: 'player', scale: 1, anim: 'idle' */ },
};