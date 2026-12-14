// DA2 (Dificultad Alta): enemigo grande que patrulla por el suelo, vibra brevemente para avisar
// y lanza un proyectil pesado con gravedad (ambos quitan 2 vidas).
class EnemyDA2 extends Enemy {
  constructor(manager, x, y) {
    super(manager, x, y, {
      type: 'DA2',
      hp: 7,
      damage: 2,
      w: 60,
      h: 80,
      color: 0x8d6e63,
      flying: false
    });
    this.shootRange = 560;
    this.speed = 70;
    this.patrolDir = Math.random() < 0.5 ? -1 : 1;
    this.windupBaseX = x;
  }

  update(delta) {
    if (!this.updateBase(delta)) return;

    // Aviso con vibración antes de lanzar el proyectil pesado
    if (this.state === 'windup') {
      this.sprite.setVelocityX(0);
      this.facePlayer();
      this.stateTimer -= delta;
      this.playAnim('da2-windup');

      const jitter = Phaser.Math.Between(-4, 4);
      this.sprite.x = this.windupBaseX + jitter;

      if (this.stateTimer <= 0) {
        this.sprite.x = this.windupBaseX;
        this.state = 'shoot';
        this.stateTimer = 240;
        this.cd = 2100;

        const dx = this.player.x - this.sprite.x;
        const vx = Phaser.Math.Clamp(dx * 0.95, -420, 420);
        const vy = -580;
        this.spawnGravityProjectile(vx, vy, 26, 26, 2, 0xd84315);
        this.playAnim('da2-shoot');
      }
      return;
    }

    // Breve recuperación tras lanzar el proyectil
    if (this.state === 'shoot') {
      this.sprite.setVelocityX(0);
      this.stateTimer -= delta;
      this.playAnim('da2-shoot');
      if (this.stateTimer <= 0) {
        this.state = 'patrol';
      }
      return;
    }

    if (this.distToPlayer() <= this.shootRange && this.cd <= 0) {
      this.facePlayer();
      this.windupBaseX = this.sprite.x;
      this.state = 'windup';
      this.stateTimer = 380;
      this.sprite.setVelocityX(0);
      return;
    }

    // Patrulla constante de un lado a otro
    const b = this.sprite.body;
    const worldW = this.scene.physics.world.bounds.width;
    if (b.blocked.right || this.sprite.x >= worldW - 50) this.patrolDir = -1;
    else if (b.blocked.left || this.sprite.x <= 50) this.patrolDir = 1;

    this.facing = this.patrolDir;
    this.sprite.setFlipX(this.facing < 0);
    this.sprite.setVelocityX(this.patrolDir * this.speed);
    this.playAnim('da2-walk');
  }
}
