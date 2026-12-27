import * as THREE from "three";
import { RGBELoader } from "three/examples/jsm/loaders/RGBELoader.js";

export type SpatialEnvironment = {
  studio: THREE.Texture;
  blue: THREE.Texture;
};

let cached: SpatialEnvironment | null = null;

/**
 * 本地同源 HDR 影棚环境：RGBELoader + PMREMGenerator 生成 IBL。
 * studio 用于玻璃雕塑/台面，blue 用于棱镜冷色反光。不触网、不热链。
 */
export async function loadSpatialEnvironment(
  renderer: THREE.WebGLRenderer,
): Promise<SpatialEnvironment | null> {
  if (cached) return cached;
  const pmrem = new THREE.PMREMGenerator(renderer);
  try {
    const loader = new RGBELoader();
    const [studioRaw, blueRaw] = await Promise.all([
      loader.loadAsync("/env/studio_small_09_1k.hdr"),
      loader.loadAsync("/env/blue_photo_studio_1k.hdr"),
    ]);
    studioRaw.mapping = THREE.EquirectangularReflectionMapping;
    blueRaw.mapping = THREE.EquirectangularReflectionMapping;
    const studio = pmrem.fromEquirectangular(studioRaw).texture;
    const blue = pmrem.fromEquirectangular(blueRaw).texture;
    studioRaw.dispose();
    blueRaw.dispose();
    cached = { studio, blue };
    return cached;
  } catch {
    return null;
  } finally {
    pmrem.dispose();
  }
}
