import * as THREE from "three";
import { CardInteractionController } from "./CardInteractions";

type InputDeps = {
  camera: THREE.PerspectiveCamera;
  isGallery3d: () => boolean;
  getCardMeshes: () => THREE.Mesh[];
  onStep: (direction: number) => void;
  onResize: () => void;
};

/** 舞台指针 / 滚轮 / 键盘 / 触摸滑动 / 按压微交互统一输入控制（从 SpatialEngine 拆出保持主引擎精简） */
export class StageInputController {
  readonly interactions: CardInteractionController;
  readonly pointer = new THREE.Vector2(0.5, 0.5);
  readonly pointerWorld = new THREE.Vector2(0, 0);
  private wheelAccum = 0;
  private wheelLockUntil = 0;
  private swipeStart: { x: number; y: number; t: number } | null = null;
  private touchSwipe: { x: number; y: number; t: number } | null = null;
  private lastPointerSwipeAt = -1000;
  private deps: InputDeps;

  constructor(deps: InputDeps) {
    this.deps = deps;
    this.interactions = new CardInteractionController(deps.camera);
  }

  attach() {
    window.addEventListener("resize", this.deps.onResize);
    window.addEventListener("pointermove", this.onPointerMove, { passive: true });
    window.addEventListener("wheel", this.onWheel, { passive: false });
    window.addEventListener("keydown", this.onKeyDown);
    window.addEventListener("pointerdown", this.onPointerDown, { passive: true });
    window.addEventListener("pointerup", this.onPointerUp, { passive: true });
    window.addEventListener("pointercancel", this.onPointerCancel, { passive: true });
    window.addEventListener("touchstart", this.onTouchStart, { passive: true });
    window.addEventListener("touchend", this.onTouchEnd, { passive: true });
  }

  detach() {
    window.removeEventListener("resize", this.deps.onResize);
    window.removeEventListener("pointermove", this.onPointerMove);
    window.removeEventListener("wheel", this.onWheel);
    window.removeEventListener("keydown", this.onKeyDown);
    window.removeEventListener("pointerdown", this.onPointerDown);
    window.removeEventListener("pointerup", this.onPointerUp);
    window.removeEventListener("pointercancel", this.onPointerCancel);
    window.removeEventListener("touchstart", this.onTouchStart);
    window.removeEventListener("touchend", this.onTouchEnd);
  }

  private onPointerMove = (event: PointerEvent) => {
    this.interactions.setPointer(event.clientX, event.clientY);
    this.pointer.set(
      event.clientX / Math.max(window.innerWidth, 1),
      1 - event.clientY / Math.max(window.innerHeight, 1),
    );
    const ndc = new THREE.Vector3(this.pointer.x * 2 - 1, this.pointer.y * 2 - 1, 0.5);
    ndc.unproject(this.deps.camera);
    const dir = ndc.sub(this.deps.camera.position).normalize();
    const dist = (0 - this.deps.camera.position.z) / (dir.z || -1);
    const p = this.deps.camera.position.clone().add(dir.multiplyScalar(dist));
    this.pointerWorld.set(p.x, p.y);
  };

  private onWheel = (event: WheelEvent) => {
    if (!this.deps.isGallery3d()) return;
    const target = event.target as HTMLElement | null;
    const tag = target?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
    if (target?.closest("[data-wheel-native]") || target?.closest('[role="dialog"]')) return;
    const now = performance.now();
    if (event.cancelable) event.preventDefault();
    if (now < this.wheelLockUntil) {
      this.wheelAccum = 0;
      return;
    }
    const horizontal = Math.abs(event.deltaX) > Math.abs(event.deltaY);
    this.wheelAccum += horizontal ? event.deltaX : event.deltaY;
    if (Math.abs(this.wheelAccum) >= 36) {
      this.deps.onStep(this.wheelAccum > 0 ? 1 : -1);
      this.wheelAccum = 0;
      this.wheelLockUntil = now + 170;
    }
  };

  private onPointerDown = (event: PointerEvent) => {
    const gallery3d = this.deps.isGallery3d();
    this.interactions.onPointerDown(event, this.deps.getCardMeshes(), gallery3d);
    if (!gallery3d || (event.pointerType === "mouse" && event.button !== 0)) return;
    const target = event.target as HTMLElement | null;
    if (target?.closest("[data-spatial-hud-interactive]")) return;
    this.swipeStart = { x: event.clientX, y: event.clientY, t: performance.now() };
  };

  private onPointerUp = (event: PointerEvent) => {
    const gallery3d = this.deps.isGallery3d();
    this.interactions.onPointerUp(event, this.deps.getCardMeshes(), gallery3d);
    const s = this.swipeStart;
    this.swipeStart = null;
    if (!s || !gallery3d) return;
    if (performance.now() - s.t > 900) return;
    const dx = event.clientX - s.x;
    const dy = event.clientY - s.y;
    const delta = Math.abs(dx) >= Math.abs(dy) ? dx : dy;
    if (Math.abs(delta) >= 48) {
      this.deps.onStep(delta < 0 ? 1 : -1);
      this.lastPointerSwipeAt = performance.now();
    }
  };

  private onPointerCancel = () => {
    this.swipeStart = null;
    this.interactions.onPointerCancel();
  };

  private onTouchStart = (event: TouchEvent) => {
    if (!this.deps.isGallery3d()) return;
    const t = event.touches[0];
    if (t) this.touchSwipe = { x: t.clientX, y: t.clientY, t: performance.now() };
  };

  private onTouchEnd = (event: TouchEvent) => {
    const s = this.touchSwipe;
    this.touchSwipe = null;
    if (!s || !this.deps.isGallery3d()) return;
    const now = performance.now();
    if (now - this.lastPointerSwipeAt < 250) return;
    if (now - s.t > 1200) return;
    const t = event.changedTouches[0];
    if (!t) return;
    const dx = t.clientX - s.x;
    const dy = t.clientY - s.y;
    const useX = Math.abs(dx) >= Math.abs(dy);
    const delta = useX ? dx : dy;
    if (Math.abs(delta) >= (useX ? 44 : 56)) this.deps.onStep(delta < 0 ? 1 : -1);
  };

  private onKeyDown = (event: KeyboardEvent) => {
    if (!this.deps.isGallery3d()) return;
    const tag = (event.target as HTMLElement | null)?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
    if (event.key === "ArrowLeft") this.deps.onStep(-1);
    if (event.key === "ArrowRight") this.deps.onStep(1);
  };
}
