import * as THREE from "three";

import type { SpatialCardItem } from "../types";

export const CARD_COUNT = 7;
export const CARD_W = 2.15;
/** 与 2048×1536 高清矢量卡面严格等比（2.15 × 1536/2048），杜绝贴图拉伸 */
export const CARD_H = 2.15 * 0.75;
export const RING_RADIUS = 5.2;
export const RING_STEP = 0.4;

export type SlotBinding = {
  slot: number;
  k: number;
  /** 视觉连续位置参数：u = k + (round(ringOffset) - ringOffset)，跨越整数边界时同一 item 的位置连续 */
  u: number;
  idx: number | null;
};

export function resolveSlotBindings(len: number, ringOffset: number): SlotBinding[] {
  const center = Math.round(ringOffset);
  const out: SlotBinding[] = [];
  for (let i = 0; i < CARD_COUNT; i += 1) {
    const k = i - Math.floor(CARD_COUNT / 2);
    const u = k + (center - ringOffset);
    const raw = center + k;
    let idx: number | null = null;
    if (len >= CARD_COUNT) {
      idx = ((raw % len) + len) % len;
    } else if (len > 0 && raw >= 0 && raw < len) {
      // len < 7 时不取模、不复制凑卡，只有恰好落在 [0, len) 的槽位显示
      idx = raw;
    }
    out.push({ slot: i, k, u, idx });
  }
  return out;
}

export function normalizeStepTarget(len: number, currentTarget: number, direction: number): number {
  if (len <= 0) return 0;
  const next = currentTarget + direction;
  if (len < CARD_COUNT) {
    return ((next % len) + len) % len;
  }
  return next;
}

export type CardPose = {
  x: number;
  y: number;
  z: number;
  rotY: number;
  rotZ: number;
  theta: number;
  depth: number;
  visible: boolean;
  active: boolean;
  opacity: number;
};

export function computeCardPose(
  u: number,
  mobile: boolean,
  hoverMix: number,
  baseXShift: number,
): CardPose {
  const mRadius = mobile ? 0.58 : 1;
  const radius = RING_RADIUS * mRadius;
  const step = RING_STEP * (mobile ? 0.74 : 1);
  const dwell = Math.max(0, Math.abs(u) - 1);
  const theta = u * step + Math.sign(u) * 0.57 * dwell * dwell;
  const negLimit = mobile ? 0.5 : 0.52;
  const limit = mobile ? 0.78 : 1.56;
  const cardLimit = theta < 0 ? negLimit : limit;
  const visible = Math.abs(theta) < cardLimit;
  const depth = Math.min(1, Math.max(0, Math.abs(theta) / cardLimit));
  const x = (mobile ? 0 : 0.36) + baseXShift + radius * Math.sin(theta) * 1.04;
  const y = 0.02 + Math.sin(theta * 1.25) * 0.07 - Math.abs(theta) * 0.06;
  const z = -2.55 - radius * (1 - Math.cos(theta)) * 0.82 + 0.28 * hoverMix;
  const rotY = (mobile ? -theta * 0.5 : -theta * 0.72) * (1 - 0.2 * hoverMix);
  let opacity = 1 - Math.pow(depth, 3) * 0.25;
  if (theta < 0)
    opacity *= Math.min(1, Math.max(0, 1 - Math.max(-theta - 0.04, 0) / (negLimit - 0.04)));
  return {
    x,
    y,
    z,
    rotY,
    rotZ: theta * 0.02,
    theta,
    depth,
    visible,
    active: Math.abs(u) < 0.23,
    opacity,
  };
}

export function projectCardRect(
  mesh: THREE.Mesh,
  camera: THREE.PerspectiveCamera,
  cardW: number,
  cardH: number,
) {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const corners = [
    new THREE.Vector3(-cardW / 2, -cardH / 2, 0),
    new THREE.Vector3(cardW / 2, -cardH / 2, 0),
    new THREE.Vector3(cardW / 2, cardH / 2, 0),
    new THREE.Vector3(-cardW / 2, cardH / 2, 0),
  ];
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const c of corners) {
    c.applyMatrix4(mesh.matrixWorld).project(camera);
    const sx = (c.x * 0.5 + 0.5) * w;
    const sy = (-c.y * 0.5 + 0.5) * h;
    minX = Math.min(minX, sx);
    maxX = Math.max(maxX, sx);
    minY = Math.min(minY, sy);
    maxY = Math.max(maxY, sy);
  }
  return { x: minX, y: minY, width: Math.max(maxX - minX, 1), height: Math.max(maxY - minY, 1) };
}

export type BoundSlot = {
  mesh: THREE.Mesh;
  mat: THREE.ShaderMaterial;
  boundIdx: number | null;
  boundSource: SpatialCardItem[] | null;
};

export function bindSlots(
  cards: BoundSlot[],
  items: SpatialCardItem[],
  ringOffset: number,
  getTexture: (item: SpatialCardItem) => THREE.Texture,
): number {
  const bindings = resolveSlotBindings(items.length, ringOffset);
  let swaps = 0;
  for (let i = 0; i < CARD_COUNT; i += 1) {
    const slot = cards[i];
    const b = bindings[i];
    if (slot.boundIdx === b.idx && slot.boundSource === items) continue;
    slot.boundIdx = b.idx;
    slot.boundSource = items;
    const item = b.idx !== null ? items[b.idx] : undefined;
    if (item) {
      slot.mat.uniforms.uArt.value = getTexture(item);
      slot.mat.uniforms.uArtRect.value.set(0, 0, 1, 1);
      slot.mesh.userData.item = item;
    } else {
      slot.mesh.userData.item = undefined;
    }
    slot.mesh.userData.slot = i;
    slot.mesh.userData.boundIdx = b.idx;
    swaps += 1;
  }
  return swaps;
}
