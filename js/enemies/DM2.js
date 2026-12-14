// DM2 (Dificultad Media): camina por el suelo, lanza proyectil con gravedad y retrocede si el jugador está cerca.
// Si detecta una pared detrás y al jugador delante, da un salto grande hacia adelante para escapar.
class EnemyDM2 extends Enemy {
  constructor(manager, x, y) {
    super(manager, x, y, {
      type: 'DM2',
      hp: 4,
      damage: 1,
      w: 36,
      h: 54,
      color: 0x42a5f5,
      flying: false
    });
    this.retreatRange = 180;
    this.shootRange = 460;
    this.speed = 130;
    this.jumpCd = 0;
    this.jumpDir = 1;
  }

  update(delta) {
    if (!this.updateBase(delta)) return;
    if (this.jumpCd > 0) this.jumpCd = Math.max(0, this.jumpCd - delta);

    const b = this.sprite.body;
    const onFloor = b.blocked.down || b.touching.down;

    // Salto evasivo grande hacia adelante (por encima del jugador)
    if (this.state === 'escapeJump') {
      this.stateTimer -= delta;
      this.sprite.setVelocityX(this.jumpDir * 350);
      this.playAnim('dm2-jump');
      if (this.stateTimer <= 0 || (onFloor && b.velocity.y >= 0 && this.stateTimer < 520)) {
        this.state = 'idle';
        this.sprite.setVelocityX(0);
      }
      return;
    }

    const dist = this.distToPlayer();
    this.facePlayer();

    if (dist < this.retreatRange) {
      const worldW = this.scene.physics.world.bounds.width;
      const wallBehindLeft = this.facing === 1 && (b.blocked.left || b.touching.left || this.sprite.x <= 48);
      const wallBehindRight = this.facing === -1 && (b.blocked.right || b.touching.right || this.sprite.x >= worldW - 48);

      // Si tiene una pared detrás y al jugador delante, salta hacia adelante para no quedar acorralado
      if (onFloor && this.jumpCd <= 0 && (wallBehindLeft || wallBehindRight)) {
        this.state = 'escapeJump';
        this.stateTimer = 700;
        this.jumpCd = 2000;
        this.jumpDir = this.facing;
        this.sprite.setVelocity(this.jumpDir * 350, -680);
        this.playAnim('dm2-jump');
        return;
      }

      this.sprite.setVelocityX(-this.facing * this.speed * 1.25);
      this.playAnim('dm2-walk');
    } else if (dist <= this.shootRange) {
      this.sprite.setVelocityX(0);
      if (this.cd <= 0) {
        this.cd = 1600;
        const dx = this.player.x - this.sprite.x;
        const vx = Phaser.Math.Clamp(dx * 1.1, -380, 380);
        const vy = -520;
        this.spawnGravityProjectile(vx, vy, 14, 14, this.damage, 0x4fc3f7);
        this.playAnim('dm2-shoot');
      } else {
        this.playAnim('dm2-idle');
      }
    } else {
      this.sprite.setVelocityX(this.facing * this.speed);
      this.playAnim('dm2-walk');
    }
  }
}
