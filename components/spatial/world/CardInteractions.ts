import * as THREE from "three";

import { CARD_COUNT } from "./CardRing";

export type CardInteractionSnapshot = {
  hoveredCardId: string | null;
  pressMix: number;
  pressedCardId: string | null;
  hoveredCardScaleFactor: number;
  uHover: number;
  uActive: number;
};

/**
 * 3D 卡环指针微交互控制器：
 * - uHover 仅表示指针悬停（阻尼 1-exp(-dt*14)）；uActive 对应按压 pressMix（时间常数 ~0.055s 上升、~0.075s 衰减回弹）；
 * - pointerup 与 pointerdown 位移 ≥6px 或跨卡时抑制跳转；只改 uniform value 不改材质 define，programs 恒定。
 */
export class CardInteractionController {
  private hoverMix = new Float32Array(CARD_COUNT);
  private pressMix = new Float32Array(CARD_COUNT);
  private ndc = new THREE.Vector2(-10, -10);
  private raycaster = new THREE.Raycaster();
  private hoveredSlot = -1;
  private pressedSlot = -1;
  private watchSlot = -1;
  private lastPressSlot = -1;
  private pressedCardId: string | null = null;
  private downInfo: { x: number; y: number; slot: number; cardId: string } | null = null;
  private suppressUntil = 0;

  setPointer(clientX: number, clientY: number) {
    this.ndc.set(
      (clientX / Math.max(window.innerWidth, 1)) * 2 - 1,
      -(clientY / Math.max(window.innerHeight, 1)) * 2 + 1,
    );
  }

  private pickSlot(meshes: THREE.Mesh[]): number {
    this.raycaster.setFromCamera(this.ndc, this.activeCamera);
    const visible = meshes.filter((m) => m.visible);
    const hits = this.raycaster.intersectObjects(visible, false);
    if (!hits.length) return -1;
    const s = hits[0].object.userData.slot;
    return typeof s === "number" ? s : -1;
  }

  private activeCamera: THREE.PerspectiveCamera;

  constructor(camera: THREE.PerspectiveCamera) {
    this.activeCamera = camera;
  }

  onPointerDown(event: PointerEvent, meshes: THREE.Mesh[], gallery3d: boolean) {
    this.setPointer(event.clientX, event.clientY);
    this.pressedSlot = -1;
    this.pressedCardId = null;
    this.downInfo = null;
    if (!gallery3d) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    const target = event.target as HTMLElement | null;
    if (target?.closest("[data-spatial-hud-interactive]")) return;
    const slot = this.pickSlot(meshes);
    if (slot < 0) return;
    const item = meshes[slot]?.userData.item as { id: string } | undefined;
    this.pressedSlot = slot;
    this.lastPressSlot = slot;
    this.watchSlot = slot;
    this.pressedCardId = item?.id ?? null;
    this.downInfo = {
      x: event.clientX,
      y: event.clientY,
      slot,
      cardId: item?.id ?? "",
    };
  }

  onPointerUp(event: PointerEvent, meshes: THREE.Mesh[], gallery3d: boolean) {
    const d = this.downInfo;
    this.downInfo = null;
    this.pressedSlot = -1;
    this.pressedCardId = null;
    if (!d || !gallery3d) return;
    this.setPointer(event.clientX, event.clientY);
    const dist = Math.hypot(event.clientX - d.x, event.clientY - d.y);
    const upSlot = this.pickSlot(meshes);
    if (dist >= 6 || (upSlot >= 0 && upSlot !== d.slot)) {
      this.suppressUntil = performance.now() + 450;
    }
  }

  onPointerCancel() {
    this.downInfo = null;
    this.pressedSlot = -1;
    this.pressedCardId = null;
  }

  shouldSuppressClick(): boolean {
    return performance.now() < this.suppressUntil;
  }

  reset() {
    this.hoverMix.fill(0);
    this.pressMix.fill(0);
    this.hoveredSlot = -1;
    this.pressedSlot = -1;
    this.watchSlot = -1;
    this.pressedCardId = null;
    this.downInfo = null;
  }

  update(dt: number, meshes: THREE.Mesh[], gallery3d: boolean): { hover: number; press: number }[] {
    const nextHover = gallery3d ? this.pickSlot(meshes) : -1;
    if (nextHover !== this.hoveredSlot && nextHover >= 0) this.watchSlot = nextHover;
    this.hoveredSlot = nextHover;
    if (this.watchSlot < 0 && this.lastPressSlot >= 0) this.watchSlot = this.lastPressSlot;

    const hoverAlpha = 1 - Math.exp(-dt * 14);
    const pressAttack = 1 - Math.exp(-dt / 0.055);
    const pressRelease = Math.exp(-dt / 0.075);

    for (let i = 0; i < CARD_COUNT; i += 1) {
      const targetHover = i === this.hoveredSlot && gallery3d ? 1 : 0;
      this.hoverMix[i] += (targetHover - this.hoverMix[i]) * hoverAlpha;
      if (this.hoverMix[i] < 0.0004) this.hoverMix[i] = 0;
      if (i === this.pressedSlot && gallery3d) {
        this.pressMix[i] += (1 - this.pressMix[i]) * pressAttack;
      } else {
        this.pressMix[i] *= pressRelease;
        if (this.pressMix[i] < 0.0005) this.pressMix[i] = 0;
      }
      const m = meshes[i];
      if (m) {
        const mat = m.material as THREE.ShaderMaterial | undefined;
        if (mat?.uniforms?.uHover) mat.uniforms.uHover.value = this.hoverMix[i];
        if (mat?.uniforms?.uActive) mat.uniforms.uActive.value = this.pressMix[i];
      }
    }

    return Array.from({ length: CARD_COUNT }, (_, i) => ({
      hover: this.hoverMix[i],
      press: this.pressMix[i],
    }));
  }

  getProbe(meshes: THREE.Mesh[]): CardInteractionSnapshot {
    let maxPress = 0;
    for (let i = 0; i < CARD_COUNT; i += 1) maxPress = Math.max(maxPress, this.pressMix[i]);
    const ws = this.watchSlot >= 0 ? this.watchSlot : this.lastPressSlot;
    const factor = ws >= 0 ? (1 + 0.08 * this.hoverMix[ws]) * (1 - 0.07 * this.pressMix[ws]) : 1;
    const hId =
      this.hoveredSlot >= 0
        ? ((meshes[this.hoveredSlot]?.userData.item as { id?: string } | undefined)?.id ?? null)
        : null;
    return {
      hoveredCardId: hId,
      pressMix: +maxPress.toFixed(4),
      pressedCardId: this.pressedCardId,
      hoveredCardScaleFactor: +factor.toFixed(4),
      uHover: ws >= 0 ? +this.hoverMix[ws].toFixed(4) : 0,
      uActive: ws >= 0 ? +this.pressMix[ws].toFixed(4) : 0,
    };
  }
}
