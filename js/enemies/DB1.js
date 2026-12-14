// DB1 (Dificultad Baja): enemigo pequeño que camina lento de un lado a otro por el suelo.
class EnemyDB1 extends Enemy {
  constructor(manager, x, y) {
    super(manager, x, y, {
      type: 'DB1',
      hp: 2,
      damage: 1,
      w: 30,
      h: 28,
      color: 0x8bc34a,
      flying: false
    });
    this.speed = 80;
    this.patrolDir = 1;
  }

  update(delta) {
    this.updateBase(delta);
    const b = this.sprite.body;
    if (b.blocked.right) this.patrolDir = -1;
    else if (b.blocked.left) this.patrolDir = 1;

    this.facing = this.patrolDir;
    this.sprite.setFlipX(this.facing < 0);
    this.sprite.setVelocityX(this.patrolDir * this.speed);
    this.playAnim('db1-walk');
  }
}
