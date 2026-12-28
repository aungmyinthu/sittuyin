import * as THREE from 'three';
import { squareToWorld } from '../assets/board.js?v=my7ooznw';
import { METRIC } from '../core/config.js?v=my7ooznw';
import { audio } from '../core/audio.js?v=my7ooznw';

// Smooth cinematic easing library
const EASINGS = {
  linear: (t) => t,
  easeInOutCubic: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  easeInOutQuart: (t) => (t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2),
  easeInOutQuint: (t) => (t < 0.5 ? 16 * Math.pow(t, 5) : 1 - Math.pow(-2 * t + 2, 5) / 2),
  easeOutCubic: (t) => 1 - Math.pow(1 - t, 3),
  easeOutQuart: (t) => 1 - Math.pow(1 - t, 4),
  easeOutQuint: (t) => 1 - Math.pow(1 - t, 5),
  easeOutBack: (t) => {
    const c1 = 1.2;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  }
};

function smoothBell(t) {
  const s = Math.sin(Math.max(0, Math.min(1, t)) * Math.PI);
  return s * s * 0.35 + s * 0.65;
}

// Compute realistic gravity-reactive heavy metal-on-wood vertical trajectory + micro-bounces + settle wobble
function evalMetalGravityTrajectory(t, { arcH, gravityStrength, bounceHeightM, bounceCount, wobbleRad, impactT }) {
  // Phase 1: Weighted lift & gravity drop onto wooden board
  if (t < impactT) {
    const u = Math.max(0, Math.min(1, t / impactT));
    const apexU = 0.50;
    let y;
    let lean;
    if (u < apexU) {
      // Heavy lift-off with slight inertia lag
      const lu = u / apexU;
      y = arcH * Math.pow(Math.sin(lu * Math.PI * 0.5), 0.9);
      lean = -Math.sin(lu * Math.PI) * 0.055; // tiny inertial backward lean on pickup
    } else {
      // Accelerating gravity fall straight onto the wooden square
      const du = (u - apexU) / (1 - apexU);
      const gravExp = 1.55 + Math.max(0.3, gravityStrength) * 0.55;
      y = arcH * Math.max(0, 1 - Math.pow(du, gravExp));
      lean = Math.sin(du * Math.PI * 0.85) * 0.075 * (1 - du * 0.65);
    }
    return { y, lean, bounceIdx: -1 };
  }

  // Phase 2: Low-restitution metallic micro-rebounds + damped base rocking on teak wood
  if (bounceCount <= 0 || bounceHeightM <= 0.0001) {
    return { y: 0, lean: 0, bounceIdx: 0 };
  }

  const s = Math.max(0, Math.min(1, (t - impactT) / Math.max(0.001, 1 - impactT)));
  let y = 0;
  let bounceIdx = 0;

  if (bounceCount === 1) {
    y = 4 * s * (1 - s) * bounceHeightM;
    bounceIdx = s >= 0.99 ? 1 : 0;
  } else if (bounceCount === 2) {
    if (s < 0.62) {
      const b1 = s / 0.62;
      y = 4 * b1 * (1 - b1) * bounceHeightM;
      bounceIdx = 0;
    } else {
      const b2 = (s - 0.62) / 0.38;
      y = 4 * b2 * (1 - b2) * bounceHeightM * 0.27;
      bounceIdx = 1;
    }
  } else {
    if (s < 0.52) {
      const b1 = s / 0.52;
      y = 4 * b1 * (1 - b1) * bounceHeightM;
      bounceIdx = 0;
    } else if (s < 0.82) {
      const b2 = (s - 0.52) / 0.30;
      y = 4 * b2 * (1 - b2) * bounceHeightM * 0.28;
      bounceIdx = 1;
    } else {
      const b3 = (s - 0.82) / 0.18;
      y = 4 * b3 * (1 - b3) * bounceHeightM * 0.10;
      bounceIdx = 2;
    }
  }

  // Heavy cast-metal flat base micro-rock settle wobble on wooden board
  const lean = wobbleRad * Math.exp(-4.6 * s) * Math.sin(s * Math.PI * (2.2 + bounceCount * 0.65));
  return { y, lean, bounceIdx };
}

export class CaptureAnimationController {
  constructor(engine, pieceManager, config) {
    this.engine = engine;
    this.pieceManager = pieceManager;
    this.config = config;
    this.activeAnims = [];

    this.engine.onFrameCallbacks.add((now) => this.update(now));
  }

  isAnimating() {
    return this.activeAnims.length > 0;
  }

  flushAll() {
    if (!this.activeAnims.length) return;
    const list = this.activeAnims.slice();
    this.activeAnims = [];
    for (const anim of list) {
      try { anim.finish(); } catch {}
    }
    this.engine.requestRender();
  }

  animateMove({ attackerEntry, victimEntry = null, toCol, toRow, traySlotIndex = 0, onComplete }) {
    if (!attackerEntry) {
      onComplete?.();
      return;
    }

    const startPos = attackerEntry.anchor.position.clone();
    const endPos = squareToWorld(toCol, toRow, 0);
    const baseAttackerQuat = attackerEntry.anchor.quaternion.clone();
    const preset = this.config.capture || {};

    const dir = endPos.clone().sub(startPos);
    dir.y = 0;
    if (dir.lengthSq() < 1e-6) dir.set(0, 0, -1);
    dir.normalize();
    const leanAxis = new THREE.Vector3(-dir.z, 0, dir.x).normalize();

    const gravityStrength = preset.gravityStrength ?? 1.35;
    const weightKg = preset.pieceWeightKg ?? 2.1;
    const bounceHeightM = Math.max(0, (preset.bounceHeightMm ?? 4.5) * 0.001);
    const bounceCount = Math.max(0, Math.min(3, Math.round(preset.bounceCount ?? 2)));
    const wobbleRad = THREE.MathUtils.degToRad(preset.settleWobbleDeg ?? 2.8);

    if (!victimEntry) {
      // GRAVITY-REACTIVE HEAVY METAL SCULPTURE ON WOODEN BOARD MOVE
      const baseDur = Math.max(240, preset.moveDurationMs ?? 660);
      const hasBounce = bounceCount > 0 && bounceHeightM > 0.0001;
      const settleRatio = hasBounce ? 0.28 : 0.0;
      const impactT = 1.0 - settleRatio;
      const duration = Math.round(baseDur * (hasBounce ? 1.18 : 1.0));
      const dist = startPos.distanceTo(endPos);
      const arcH = Math.min(0.052, Math.max(0.018, dist * 0.19));

      let primaryLanded = false;
      let lastBounceFired = 0;

      const anim = {
        startTime: performance.now(),
        duration,
        step: (t) => {
          const xzU = Math.min(1, t / impactT);
          const xzE = EASINGS.easeInOutQuart(xzU);
          attackerEntry.anchor.position.lerpVectors(startPos, endPos, xzE);

          const phys = evalMetalGravityTrajectory(t, {
            arcH,
            gravityStrength,
            bounceHeightM,
            bounceCount,
            wobbleRad,
            impactT
          });
          attackerEntry.anchor.position.y = endPos.y + phys.y;

          const qLean = new THREE.Quaternion().setFromAxisAngle(leanAxis, phys.lean);
          attackerEntry.anchor.quaternion.copy(qLean).multiply(baseAttackerQuat);

          // Primary heavy metal-on-wood landing impact
          if (t >= impactT && !primaryLanded) {
            primaryLanded = true;
            const hitPower = Math.min(1.25, 0.72 + weightKg * 0.18);
            audio.playMetalOnWoodLand(hitPower, weightKg, 0);
            if (weightKg >= 1.4) {
              this.engine.triggerScreenShake(0.0011 * Math.min(2.2, weightKg / 1.6), 0.09);
            }
          }

          // Secondary micro-bounce metallic taps on wood
          if (primaryLanded && phys.bounceIdx > lastBounceFired) {
            lastBounceFired = phys.bounceIdx;
            audio.playMetalOnWoodLand(0.65, weightKg, phys.bounceIdx);
          }
        },
        finish: () => {
          attackerEntry.anchor.position.copy(endPos);
          attackerEntry.anchor.quaternion.copy(baseAttackerQuat);
          if (!primaryLanded) {
            audio.playMetalOnWoodLand(0.95, weightKg, 0);
          } else if (hasBounce && bounceCount >= 1) {
            audio.playMetalOnWoodLand(0.26, weightKg, Math.min(2, bounceCount));
          }
          onComplete?.();
        }
      };
      this.activeAnims.push(anim);
      this.engine.requestRender();
      return;
    }

    // CINEMATIC, GRAVITY-WEIGHTED CAPTURE / KNOCK MOTION
    const attackDur = Math.max(260, preset.attackDurationMs ?? 840);
    const arcHeightM = (preset.arcHeightCm || 0) * 0.01;
    const impactDelay = Math.min(attackDur * 0.88, Math.max(80, preset.impactDelayMs ?? 520));
    const knockDistM = (preset.knockbackDistCm || 0) * 0.01;
    const tiltRad = THREE.MathUtils.degToRad(preset.tiltAngleDeg || 0);
    const easeFn = EASINGS[preset.easing] || EASINGS.easeInOutQuart;
    const presetId = preset.id || 'heritage-knockback';

    const victimStart = victimEntry.anchor.position.clone();
    const trayX = victimEntry.side === 'red' ? -0.315 : 0.315;
    const trayTopY = -METRIC.BOARD_THICKNESS + METRIC.TRAY_THICKNESS * 0.65;
    const trayPos = new THREE.Vector3(
      trayX + ((traySlotIndex % 2) - 0.5) * 0.036,
      trayTopY,
      -0.155 + Math.floor(traySlotIndex / 2) * 0.044
    );

    const knockEndPos = victimStart.clone().addScaledVector(dir, knockDistM);
    const baseVictimQuat = victimEntry.anchor.quaternion.clone();
    const victimStartScale = this.pieceManager.getEffectivePieceScale(victimEntry.type, false);
    const victimTrayScale = this.pieceManager.getEffectivePieceScale(victimEntry.type, true);
    let impactTriggered = false;
    let attackerBounceFired = false;
    const knockTailMs = presetId === 'instant' ? 240 : 800;
    const totalDuration = Math.max(attackDur, impactDelay + knockTailMs);

    const anim = {
      startTime: performance.now(),
      duration: totalDuration,
      step: (_t, elapsed) => {
        // 1. Attacker gravity-weighted sweep & crisp metallic settle bounce on landing
        const at = Math.min(1, elapsed / attackDur);
        const attImpactT = bounceCount > 0 && bounceHeightM > 0 ? 0.78 : 1.0;
        const xzU = Math.min(1, at / attImpactT);
        const ae = easeFn(xzU);
        attackerEntry.anchor.position.lerpVectors(startPos, endPos, ae);

        const attPhys = evalMetalGravityTrajectory(at, {
          arcH: Math.max(0.012, arcHeightM),
          gravityStrength,
          bounceHeightM: bounceHeightM * 0.85,
          bounceCount: Math.min(2, bounceCount),
          wobbleRad: wobbleRad * 1.15,
          impactT: attImpactT
        });
        attackerEntry.anchor.position.y = endPos.y + attPhys.y;
        const strikeLean = at < attImpactT ? Math.sin(xzU * Math.PI) * 0.14 : attPhys.lean;
        const qAttLean = new THREE.Quaternion().setFromAxisAngle(leanAxis, strikeLean);
        attackerEntry.anchor.quaternion.copy(qAttLean).multiply(baseAttackerQuat);

        if (at >= attImpactT && !attackerBounceFired) {
          attackerBounceFired = true;
          if (impactTriggered) {
            audio.playMetalOnWoodLand(0.55, weightKg, 1);
          }
        }

        // 2. Impact audio & weight-scaled board shake
        if (elapsed >= impactDelay && !impactTriggered) {
          impactTriggered = true;
          audio.playCaptureImpact(presetId === 'heritage-knockback' || presetId === 'high-arc');
          const shakeAmp = presetId === 'high-arc' ? 0.0065 : 0.0024 * Math.min(2.0, weightKg / 1.8);
          this.engine.triggerScreenShake(shakeAmp, presetId === 'high-arc' ? 0.22 : 0.14);
        }

        // 3. Victim eased knock / topple / graceful glide to side board
        if (elapsed >= impactDelay) {
          const vt = Math.min(1, (elapsed - impactDelay) / Math.max(160, totalDuration - impactDelay));
          if (presetId === 'slide-off') {
            const ve = EASINGS.easeInOutQuint(vt);
            victimEntry.anchor.position.lerpVectors(victimStart, trayPos, ve);
            victimEntry.anchor.position.y += smoothBell(vt) * 0.022;
            const qTilt = new THREE.Quaternion().setFromAxisAngle(leanAxis, tiltRad * smoothBell(vt));
            victimEntry.anchor.quaternion.copy(qTilt).multiply(baseVictimQuat);
            victimEntry.anchor.scale.setScalar(THREE.MathUtils.lerp(victimStartScale, victimTrayScale, ve));
          } else if (presetId === 'heritage-knockback') {
            if (vt < 0.62) {
              const kt = vt / 0.62;
              const ke = EASINGS.easeOutQuart(kt);
              victimEntry.anchor.position.lerpVectors(victimStart, knockEndPos, ke);
              const bounce = Math.abs(Math.sin(kt * Math.PI * 1.4)) * 0.018 * Math.pow(1 - kt, 1.2);
              victimEntry.anchor.position.y = victimStart.y + bounce;
              const qTilt = new THREE.Quaternion().setFromAxisAngle(leanAxis, tiltRad * EASINGS.easeOutCubic(kt));
              const qSpin = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ke * 0.75);
              victimEntry.anchor.quaternion.copy(qTilt).multiply(qSpin).multiply(baseVictimQuat);
            } else {
              const st = (vt - 0.62) / 0.38;
              const se = EASINGS.easeInOutQuint(st);
              victimEntry.anchor.position.lerpVectors(knockEndPos, trayPos, se);
              victimEntry.anchor.position.y = THREE.MathUtils.lerp(0, trayTopY, se) + smoothBell(st) * 0.032;
              victimEntry.anchor.scale.setScalar(THREE.MathUtils.lerp(victimStartScale, victimTrayScale, se));
              const toppledQ = new THREE.Quaternion()
                .setFromAxisAngle(leanAxis, tiltRad)
                .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), 0.75))
                .multiply(baseVictimQuat);
              victimEntry.anchor.quaternion.copy(toppledQ).slerp(baseVictimQuat, se);
            }
          } else if (presetId === 'high-arc') {
            const ve = EASINGS.easeInOutQuart(vt);
            victimEntry.anchor.position.lerpVectors(victimStart, trayPos, ve);
            victimEntry.anchor.position.y += smoothBell(vt) * 0.095;
            const qTilt = new THREE.Quaternion().setFromAxisAngle(leanAxis, tiltRad * smoothBell(vt));
            victimEntry.anchor.quaternion.copy(qTilt).multiply(baseVictimQuat);
            victimEntry.anchor.scale.setScalar(THREE.MathUtils.lerp(victimStartScale, victimTrayScale, ve));
          } else {
            const ve = EASINGS.easeOutQuart(vt);
            victimEntry.anchor.position.lerpVectors(victimStart, trayPos, ve);
            victimEntry.anchor.position.y += smoothBell(vt) * 0.015;
            victimEntry.anchor.scale.setScalar(THREE.MathUtils.lerp(victimStartScale, victimTrayScale, ve));
          }
        }
      },
      finish: () => {
        attackerEntry.anchor.position.copy(endPos);
        attackerEntry.anchor.quaternion.copy(baseAttackerQuat);
        victimEntry.anchor.position.copy(trayPos);
        victimEntry.anchor.quaternion.copy(baseVictimQuat);
        victimEntry.anchor.scale.setScalar(victimTrayScale);
        onComplete?.();
      }
    };

    this.activeAnims.push(anim);
    this.engine.requestRender();
  }

  previewStandardMove(selectedEntry = null) {
    if (this.isAnimating()) return;
    const all = Array.from(this.pieceManager.pieces.values()).filter((p) => !p.captured);
    if (!all.length) return;
    const piece = selectedEntry && !selectedEntry.captured ? selectedEntry : all.find((p) => p.type === 'K') || all[0];
    const savedPos = piece.anchor.position.clone();
    const savedQuat = piece.anchor.quaternion.clone();
    const targetCol = Math.min(7, Math.max(0, (piece.col >= 0 ? piece.col : 3) + (piece.col >= 5 ? -2 : 2)));
    const targetRow = Math.min(7, Math.max(0, (piece.row >= 0 ? piece.row : 2) + (piece.row >= 5 ? -1 : 1)));

    this.animateMove({
      attackerEntry: piece,
      victimEntry: null,
      toCol: targetCol,
      toRow: targetRow,
      onComplete: () => {
        setTimeout(() => {
          piece.anchor.position.copy(savedPos);
          piece.anchor.quaternion.copy(savedQuat);
          this.engine.requestRender();
        }, 700);
      }
    });
  }

  previewCaptureMotion(selectedEntry = null) {
    if (this.isAnimating()) return;
    const all = Array.from(this.pieceManager.pieces.values()).filter((p) => !p.captured);
    if (all.length < 2) return;

    const attacker = selectedEntry && !selectedEntry.captured ? selectedEntry : all.find((p) => p.side === 'red') || all[0];
    let victim = all
      .filter((p) => p.id !== attacker.id && p.side !== attacker.side)
      .sort((a, b) => attacker.anchor.position.distanceTo(a.anchor.position) - attacker.anchor.position.distanceTo(b.anchor.position))[0];
    if (!victim) victim = all.find((p) => p.id !== attacker.id);
    if (!victim) return;

    const savedA = {
      pos: attacker.anchor.position.clone(),
      quat: attacker.anchor.quaternion.clone(),
      scale: attacker.anchor.scale.clone()
    };
    const savedV = {
      pos: victim.anchor.position.clone(),
      quat: victim.anchor.quaternion.clone(),
      scale: victim.anchor.scale.clone()
    };

    this.animateMove({
      attackerEntry: attacker,
      victimEntry: victim,
      toCol: victim.col >= 0 ? victim.col : 4,
      toRow: victim.row >= 0 ? victim.row : 4,
      traySlotIndex: 0,
      onComplete: () => {
        setTimeout(() => {
          attacker.anchor.position.copy(savedA.pos);
          attacker.anchor.quaternion.copy(savedA.quat);
          attacker.anchor.scale.copy(savedA.scale);
          victim.anchor.position.copy(savedV.pos);
          victim.anchor.quaternion.copy(savedV.quat);
          victim.anchor.scale.copy(savedV.scale);
          this.engine.requestRender();
        }, 850);
      }
    });
  }

  update(now) {
    if (this.activeAnims.length === 0) return false;
    const remaining = [];
    for (const anim of this.activeAnims) {
      const elapsed = now - anim.startTime;
      const t = Math.min(1, elapsed / anim.duration);
      anim.step(t, elapsed);
      if (t >= 1) {
        anim.finish();
      } else {
        remaining.push(anim);
      }
    }
    this.activeAnims = remaining;
    return true;
  }
}
