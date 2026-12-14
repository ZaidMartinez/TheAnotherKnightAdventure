// Efectos visuales ligeros en estilo pixel art (compatibles con Canvas y WebGL).
const Effects = {
  burst(scene, x, y, opts = {}) {
    const count = opts.count || 8;
    const colors = opts.colors || [0xffffff];
    const minSize = opts.minSize || 4;
    const maxSize = opts.maxSize || 8;
    const minSpeed = opts.minSpeed || 40;
    const maxSpeed = opts.maxSpeed || 180;
    const minAngle = opts.minAngle !== undefined ? opts.minAngle : 0;
    const maxAngle = opts.maxAngle !== undefined ? opts.maxAngle : Math.PI * 2;
    const gravity = opts.gravity !== undefined ? opts.gravity : 0;
    const duration = opts.duration || 360;
    const depth = opts.depth !== undefined ? opts.depth : 25;

    for (let i = 0; i < count; i++) {
      const size = Phaser.Math.Between(minSize, maxSize);
      const color = colors[Math.floor(Math.random() * colors.length)];
      const angle = Phaser.Math.FloatBetween(minAngle, maxAngle);
      const speed = Phaser.Math.FloatBetween(minSpeed, maxSpeed);

      const p = scene.add.rectangle(x, y, size, size, color).setDepth(depth);
      const vx = Math.cos(angle) * speed;
      const vy = Math.sin(angle) * speed;
      const t = duration / 1000;

      scene.tweens.add({
        targets: p,
        x: x + vx * t,
        y: y + vy * t + 0.5 * gravity * t * t,
        alpha: 0,
        scale: 0.25,
        duration: Phaser.Math.Between(Math.floor(duration * 0.75), duration),
        ease: 'Quad.easeOut',
        onComplete: () => { if (p.active) p.destroy(); }
      });
    }
  },

  // Chispas blancas/doradas al golpear a un enemigo
  enemyHit(scene, x, y) {
    this.burst(scene, x, y, {
      count: 10,
      colors: [0xffffff, 0xfff59d, 0xffcc80],
      minSize: 4,
      maxSize: 8,
      minSpeed: 80,
      maxSpeed: 240,
      gravity: 320,
      duration: 340,
      depth: 40
    });
  },

  // Partículas carmesí/rojas muy visibles cuando el jugador recibe daño
  playerHit(scene, x, y) {
    this.burst(scene, x, y, {
      count: 20,
      colors: [0xff1744, 0xd50000, 0xff5252, 0xffffff],
      minSize: 6,
      maxSize: 12,
      minSpeed: 120,
      maxSpeed: 340,
      gravity: 460,
      duration: 500,
      depth: 50
    });
  },

  // Chispas azules cuando el jugador hace un parry exitoso
  parrySpark(scene, x, y) {
    this.burst(scene, x, y, {
      count: 14,
      colors: [0xffffff, 0x4fc3f7, 0x80deea],
      minSize: 4,
      maxSize: 8,
      minSpeed: 120,
      maxSpeed: 260,
      gravity: 0,
      duration: 300,
      depth: 50
    });
  },

  // Chispas blancas al rebotar con pogo
  pogoSpark(scene, x, y) {
    this.burst(scene, x, y, {
      count: 8,
      colors: [0xffffff, 0xffe082],
      minSize: 4,
      maxSize: 7,
      minSpeed: 70,
      maxSpeed: 190,
      minAngle: Math.PI,
      maxAngle: Math.PI * 2,
      gravity: 220,
      duration: 240,
      depth: 45
    });
  },

  // Efecto de polvo antes y durante la aparición de un enemigo (suelo o techo)
  spawnDust(scene, x, y, fromCeiling = false) {
    const dirY = fromCeiling ? 1 : -1;
    const colors = [0xd7ccc8, 0xbcaaa4, 0x8d6e63, 0xefebe9];

    for (let i = 0; i < 4; i++) {
      const ox = Phaser.Math.Between(-24, 24);
      const radius = Phaser.Math.Between(8, 15);
      const puff = scene.add.circle(x + ox, y, radius, colors[i % colors.length], 0.65).setDepth(14);
      scene.tweens.add({
        targets: puff,
        x: x + ox + Phaser.Math.Between(-18, 18),
        y: y + dirY * Phaser.Math.Between(14, 34),
        scale: 1.9,
        alpha: 0,
        duration: Phaser.Math.Between(420, 620),
        ease: 'Sine.easeOut',
        onComplete: () => { if (puff.active) puff.destroy(); }
      });
    }

    this.burst(scene, x, y, {
      count: 9,
      colors,
      minSize: 3,
      maxSize: 7,
      minSpeed: 40,
      maxSpeed: 130,
      minAngle: fromCeiling ? 0.25 : Math.PI + 0.25,
      maxAngle: fromCeiling ? Math.PI - 0.25 : Math.PI * 2 - 0.25,
      gravity: fromCeiling ? 240 : 120,
      duration: 500,
      depth: 15
    });
  },

  // Chispas al golpear el tótem de siguiente ronda
  gongHit(scene, x, y) {
    this.burst(scene, x, y, {
      count: 18,
      colors: [0xffd54f, 0xffffff, 0xffab40],
      minSize: 5,
      maxSize: 9,
      minSpeed: 90,
      maxSpeed: 260,
      gravity: 160,
      duration: 420,
      depth: 45
    });
  }
};
