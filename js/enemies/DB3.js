// DB3 (Dificultad Baja): camina patrullando el suelo; cuando el jugador se acerca,
// aumenta su tamaño (y su hitbox) y se mantiene quieto mientras está expandido.
class EnemyDB3 extends Enemy {
  constructor(manager, x, y) {
    super(manager, x, y, {
      type: 'DB3',
      hp: 3,
      damage: 1,
      w: 32,
      h: 32,
      color: 0xab47bc,
      flying: false
    });
    this.triggerRange = 170;
    this.baseScale = 1;
    this.bigScale = 2.1;
    this.speed = 80;
    this.patrolDir = Math.random() < 0.5 ? -1 : 1;
  }

  update(delta) {
    if (!this.updateBase(delta)) return;

    const isNear = this.distToPlayer() <= this.triggerRange;
    const targetScale = isNear ? this.bigScale : this.baseScale;
    const nextScale = Phaser.Math.Linear(this.sprite.scaleX, targetScale, 0.12);

    // Escala el sprite sin llamar updateFromGameObject() para no bloquear la física dinámica
    if (Math.abs(nextScale - this.sprite.scaleX) > 0.002) {
      this.sprite.setScale(nextScale);
    }

    if (isNear || this.sprite.scaleX > 1.12) {
      this.sprite.setVelocityX(0);
      this.playAnim('db3-expand');
    } else {
      const b = this.sprite.body;
      const worldW = this.scene.physics.world.bounds.width;
      if (b.blocked.right || this.sprite.x >= worldW - 36) this.patrolDir = -1;
      else if (b.blocked.left || this.sprite.x <= 36) this.patrolDir = 1;

      this.facing = this.patrolDir;
      this.sprite.setFlipX(this.facing < 0);
      this.sprite.setVelocityX(this.patrolDir * this.speed);
      this.playAnim('db3-walk');
    }
  }
}
