import * as THREE from "three";

export class Car {
  public mesh: THREE.Group;

  private speed = 0;

  private maxSpeed = 30;
  private reverseSpeed = 8;

  private acceleration = 22;
  private brakePower = 30;

  // Drift physics
private steeringPower = 3.8;

// Càng thấp = càng trượt
private grip = 1.2;

// Lực kéo xe theo hướng đang quay
private driftSteering = 7;

  // Current velocity
  private velocity =
    new THREE.Vector3();

  constructor(scene: THREE.Scene) {
    this.mesh =
      new THREE.Group();

    // =====================================
    // BODY
    // =====================================

    const bodyGeometry =
      new THREE.BoxGeometry(
        3,
        0.8,
        5
      );

    const bodyMaterial =
      new THREE.MeshStandardMaterial({
        color: 0xff3333,
        roughness: 0.5,
      });

    const body =
      new THREE.Mesh(
        bodyGeometry,
        bodyMaterial
      );

    body.position.y = 1.1;

    body.castShadow = true;

    this.mesh.add(body);

    // =====================================
    // CABIN
    // =====================================

    const cabinGeometry =
      new THREE.BoxGeometry(
        2.2,
        0.9,
        2.2
      );

    const cabinMaterial =
      new THREE.MeshStandardMaterial({
        color: 0x222222,
        roughness: 0.3,
      });

    const cabin =
      new THREE.Mesh(
        cabinGeometry,
        cabinMaterial
      );

    cabin.position.set(
      0,
      1.8,
      -0.2
    );

    cabin.castShadow = true;

    this.mesh.add(cabin);

    // =====================================
    // WHEELS
    // =====================================

    const wheelGeometry =
      new THREE.CylinderGeometry(
        0.55,
        0.55,
        0.45,
        20
      );

    const wheelMaterial =
      new THREE.MeshStandardMaterial({
        color: 0x111111,
        roughness: 0.9,
      });

    const wheelPositions = [
      [-1.6, 0.6, -1.7],
      [1.6, 0.6, -1.7],
      [-1.6, 0.6, 1.7],
      [1.6, 0.6, 1.7],
    ];

    for (
      const [x, y, z]
      of wheelPositions
    ) {
      const wheel =
        new THREE.Mesh(
          wheelGeometry,
          wheelMaterial
        );

      wheel.rotation.z =
        Math.PI / 2;

      wheel.position.set(
        x,
        y,
        z
      );

      wheel.castShadow = true;

      this.mesh.add(wheel);
    }

    // =====================================
    // SMOKE
    // =====================================

    this.createSmoke();

    scene.add(this.mesh);
  }

  // =====================================
  // SMOKE
  // =====================================

  private smokeParticles:
    THREE.Mesh[] = [];

  private smokeTimer = 0;

  private createSmoke() {
    for (let i = 0; i < 12; i++) {
      const geometry =
        new THREE.SphereGeometry(
          0.35,
          8,
          8
        );

      const material =
        new THREE.MeshBasicMaterial({
          color: 0xdddddd,
          transparent: true,
          opacity: 0,
        });

      const smoke =
        new THREE.Mesh(
          geometry,
          material
        );

      smoke.visible = false;

      this.mesh.add(smoke);

      this.smokeParticles.push(
        smoke
      );
    }
  }

  // =====================================
  // UPDATE
  // =====================================

  update(
    delta: number,
    keys: Set<string>
  ) {
    const accelerating =
      keys.has("w") ||
      keys.has("arrowup");

    const braking =
      keys.has("s") ||
      keys.has("arrowdown");

    // ===================================
    // ACCELERATION
    // ===================================

    if (accelerating) {
      this.speed +=
        this.acceleration *
        delta;
    } else if (braking) {
      this.speed -=
        this.brakePower *
        delta;
    } else {
      // Natural engine friction
      this.speed = THREE.MathUtils.lerp(
        this.speed,
        0,
        2.5 * delta
      );
    }

    this.speed =
      THREE.MathUtils.clamp(
        this.speed,
        -this.reverseSpeed,
        this.maxSpeed
      );

    // ===================================
    // STEERING
    // ===================================

    let steering = 0;

    if (
      keys.has("a") ||
      keys.has("arrowleft")
    ) {
      steering = 1;
    }

    if (
      keys.has("d") ||
      keys.has("arrowright")
    ) {
      steering = -1;
    }

    const speedFactor =
      Math.min(
        Math.abs(this.speed) /
          this.maxSpeed,
        1
      );

    // Steering gets weaker at low speed
    const steeringAmount =
      steering *
      this.steeringPower *
      speedFactor *
      delta;

    this.mesh.rotation.y +=
      steeringAmount;

    // ===================================
    // FORWARD VECTOR
    // ===================================

    const forward =
      new THREE.Vector3(
        0,
        0,
        -1
      );

    forward.applyQuaternion(
      this.mesh.quaternion
    );

    // ===================================
    // SIDE VECTOR
    // ===================================

    const side =
      new THREE.Vector3(
        1,
        0,
        0
      );

    side.applyQuaternion(
      this.mesh.quaternion
    );

    // ===================================
    // TARGET VELOCITY
    // ===================================

    const targetVelocity =
      forward
        .clone()
        .multiplyScalar(
          this.speed
        );

    // ===================================
    // DRIFT / GRIP
    // ===================================

    const forwardVelocity =
      forward
        .clone()
        .multiplyScalar(
          this.velocity.dot(
            forward
          )
        );

    const sidewaysVelocity =
      side
        .clone()
        .multiplyScalar(
          this.velocity.dot(
            side
          )
        );

    // Keep forward velocity,
    // slowly remove sideways velocity.
    const correctedSideVelocity =
      sidewaysVelocity.multiplyScalar(
        Math.max(
          0,
          1 -
            this.grip *
              delta
        )
      );

    this.velocity.copy(
      forwardVelocity
        .add(
          correctedSideVelocity
        )
    );

    // Push toward desired velocity
    this.velocity.lerp(
      targetVelocity,
      4 * delta
    );

    // ===================================
    // MOVE
    // ===================================

    this.mesh.position.add(
      this.velocity
        .clone()
        .multiplyScalar(delta)
    );

    // ===================================
    // SMOKE
    // ===================================

    const sidewaysSpeed =
      Math.abs(
        this.velocity.dot(
          side
        )
      );

    const drifting =
      sidewaysSpeed > 3 &&
      Math.abs(this.speed) > 8;

    this.updateSmoke(
      delta,
      drifting
    );
  }

  // =====================================
  // SMOKE UPDATE
  // =====================================

  private updateSmoke(
    delta: number,
    drifting: boolean
  ) {
    if (!drifting) {
      this.smokeParticles.forEach(
        (particle) => {
          particle.visible = false;
        }
      );

      this.smokeTimer = 0;

      return;
    }

    this.smokeTimer -= delta;

    if (this.smokeTimer <= 0) {
      this.smokeTimer = 0.06;

      const particle =
        this.smokeParticles.find(
          (p) => !p.visible
        );

      if (particle) {
        particle.visible = true;

        particle.position.set(
          THREE.MathUtils.randFloat(
            -1.5,
            1.5
          ),
          0.45,
          THREE.MathUtils.randFloat(
            1.4,
            2
          )
        );

        (
          particle.material as THREE.MeshBasicMaterial
        ).opacity = 0.6;
      }
    }

    this.smokeParticles.forEach(
      (particle) => {
        if (!particle.visible) {
          return;
        }

        particle.position.y +=
          delta * 1.5;

        particle.scale.multiplyScalar(
          1 + delta * 1.5
        );

        const material =
          particle.material as THREE.MeshBasicMaterial;

        material.opacity -=
          delta * 0.7;

        if (
          material.opacity <= 0
        ) {
          particle.visible = false;

          particle.scale.set(
            1,
            1,
            1
          );
        }
      }
    );
  }

  // =====================================
  // RESET
  // =====================================

  reset(
    position: THREE.Vector3,
    rotationY: number
  ) {
    this.speed = 0;

    this.velocity.set(
      0,
      0,
      0
    );

    this.mesh.position.copy(
      position
    );

    this.mesh.rotation.set(
      0,
      rotationY,
      0
    );

    this.smokeParticles.forEach(
      (particle) => {
        particle.visible = false;
      }
    );
  }

  getSpeed() {
    return this.speed;
  }
}