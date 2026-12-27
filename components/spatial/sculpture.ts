import * as THREE from "three";

const RIPPLE_URLS = [
  "/normals/ripple-01.webp",
  "/normals/ripple-02.webp",
  "/normals/ripple-03.webp",
];

function loadRipple(index: number, repeatX: number, repeatY: number): THREE.Texture {
  const tex = new THREE.TextureLoader().load(RIPPLE_URLS[index % RIPPLE_URLS.length]);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.NoColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export type PhysicalSet = {
  materials: THREE.Material[];
  rippleTextures: THREE.Texture[];
  applyEnv: (env: THREE.Texture | null) => void;
};

/**
 * 圆形截面玻璃环几何：闭合圆形中心线 + 椭圆压扁截面 + 沿切线平滑扭转（无随机尖刺）。
 * twist=0 为圆润开口环；twist=1 为规整莫比乌斯式扭转环带。
 */
export function createRingGeometry(opts: {
  segU: number;
  segV: number;
  R: number;
  wide: number;
  thin: number;
  twist: number;
  wave: number;
}): THREE.BufferGeometry {
  const { segU, segV, R, wide, thin, twist, wave } = opts;
  const positions = new Float32Array((segU + 1) * (segV + 1) * 3);
  const uvs = new Float32Array((segU + 1) * (segV + 1) * 2);
  const indices: number[] = [];

  const center = (t: number, out: THREE.Vector3) => {
    out.set(R * Math.cos(t), R * Math.sin(t), wave * Math.sin(2 * t + 0.4));
    return out;
  };
  const c = new THREE.Vector3();
  const cNext = new THREE.Vector3();
  const cPrev = new THREE.Vector3();
  const tangent = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const binormal = new THREE.Vector3();
  const wDir = new THREE.Vector3();
  const tDir = new THREE.Vector3();
  const p = new THREE.Vector3();

  let k = 0;
  for (let i = 0; i <= segU; i += 1) {
    const u = i / segU;
    const t = u * Math.PI * 2;
    center(t, c);
    center(t + 0.004, cNext);
    center(t - 0.004, cPrev);
    tangent.copy(cNext).sub(cPrev).normalize();
    normal.set(Math.cos(t), Math.sin(t), wave * 2 * Math.cos(2 * t + 0.4)).normalize();
    normal.addScaledVector(tangent, -normal.dot(tangent)).normalize();
    binormal.crossVectors(tangent, normal).normalize();
    const phi = twist * t;
    wDir.copy(normal).multiplyScalar(Math.cos(phi)).addScaledVector(binormal, Math.sin(phi));
    tDir.copy(normal).multiplyScalar(-Math.sin(phi)).addScaledVector(binormal, Math.cos(phi));
    const swell = 1 + 0.08 * Math.cos(2 * t + 0.5);
    for (let j = 0; j <= segV; j += 1) {
      const v = (j / segV) * Math.PI * 2;
      p.copy(c)
        .addScaledVector(wDir, Math.cos(v) * wide * swell)
        .addScaledVector(tDir, Math.sin(v) * thin);
      positions[k * 3] = p.x;
      positions[k * 3 + 1] = p.y;
      positions[k * 3 + 2] = p.z;
      uvs[k * 2] = u;
      uvs[k * 2 + 1] = j / segV;
      k += 1;
    }
  }
  for (let i = 0; i < segU; i += 1) {
    for (let j = 0; j < segV; j += 1) {
      const a = i * (segV + 1) + j;
      const b = a + segV + 1;
      indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function inkGlass(opts: {
  color: string;
  atten: string;
  attenDist: number;
  thickness: number;
  dispersion: number;
  envIntensity: number;
  normalMap: THREE.Texture;
  normalScale: number;
}) {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(opts.color),
    metalness: 0,
    roughness: 0.04,
    transmission: 1,
    thickness: opts.thickness,
    ior: 1.48,
    dispersion: opts.dispersion,
    iridescence: 0.12,
    iridescenceIOR: 1.3,
    clearcoat: 1,
    clearcoatRoughness: 0.04,
    attenuationColor: new THREE.Color(opts.atten),
    attenuationDistance: opts.attenDist,
    envMapIntensity: opts.envIntensity,
    specularIntensity: 1,
    normalMap: opts.normalMap,
    normalScale: new THREE.Vector2(opts.normalScale, opts.normalScale),
    side: THREE.FrontSide,
  });
}

/**
 * HERO 玻璃雕塑组合（参照 refs/01）：画面中央偏左一大一小两件
 * 1) 圆润的大开口玻璃环（椭圆压扁截面 + 微扭转，一眼可辨认的环形轮廓）
 * 2) 穿插其上的规整莫比乌斯式扭转玻璃环带
 * 材质：深墨绿吸收色（#1d4f46）+ 小 attenuationDistance，厚处墨绿、薄边冷青高光；normalMap 微液态波纹
 */
export function createHeroSculpture(): PhysicalSet & { group: THREE.Group } {
  const group = new THREE.Group();
  const texMain = loadRipple(0, 2.2, 1);
  const texBand = loadRipple(1, 2.6, 1);
  const texSmall = loadRipple(2, 2, 1);

  const ringMat = inkGlass({
    color: "#cfeae2",
    atten: "#123f36",
    attenDist: 0.82,
    thickness: 1.9,
    dispersion: 3,
    envIntensity: 1.35,
    normalMap: texMain,
    normalScale: 0.1,
  });
  const bandMat = inkGlass({
    color: "#c6e4dc",
    atten: "#12464a",
    attenDist: 0.95,
    thickness: 1.6,
    dispersion: 2.4,
    envIntensity: 1.4,
    normalMap: texBand,
    normalScale: 0.12,
  });
  const smallMat = inkGlass({
    color: "#d2ece4",
    atten: "#17564a",
    attenDist: 1.1,
    thickness: 1.2,
    dispersion: 2,
    envIntensity: 1.3,
    normalMap: texSmall,
    normalScale: 0.08,
  });

  // 1) 大开口玻璃环：主视觉，居中偏左
  const ring = new THREE.Mesh(
    createRingGeometry({
      segU: 300,
      segV: 56,
      R: 1.0,
      wide: 0.15,
      thin: 0.1,
      twist: 0.35,
      wave: 0.1,
    }),
    ringMat,
  );
  ring.position.set(-0.3, -0.16, -0.72);
  ring.rotation.set(0.24, -0.34, 0.12);
  ring.userData.baseRot = [ring.rotation.x, ring.rotation.y, ring.rotation.z];
  group.add(ring);

  // 2) 莫比乌斯式扭转玻璃环带：穿插在大环上缘，部分在前部分在后
  const band = new THREE.Mesh(
    createRingGeometry({
      segU: 320,
      segV: 40,
      R: 0.78,
      wide: 0.26,
      thin: 0.055,
      twist: 1.0,
      wave: 0.16,
    }),
    bandMat,
  );
  band.position.set(0.16, 0.44, -1.02);
  band.rotation.set(0.62, 0.42, -0.36);
  band.userData.baseRot = [band.rotation.x, band.rotation.y, band.rotation.z];
  group.add(band);

  // 3) 左上小开口环：补充层次，不抢主环
  const small = new THREE.Mesh(
    createRingGeometry({
      segU: 200,
      segV: 36,
      R: 0.42,
      wide: 0.08,
      thin: 0.055,
      twist: 0.2,
      wave: 0.05,
    }),
    smallMat,
  );
  small.position.set(-0.98, 0.52, -1.22);
  small.rotation.set(-0.3, 0.5, 0.4);
  small.userData.baseRot = [small.rotation.x, small.rotation.y, small.rotation.z];
  group.add(small);

  const materials = [ringMat, bandMat, smallMat];
  return {
    group,
    materials,
    rippleTextures: [texMain, texBand, texSmall],
    applyEnv: (env) => {
      for (const m of materials) {
        (m as THREE.MeshPhysicalMaterial).envMap = env;
        m.needsUpdate = true;
      }
    },
  };
}

/**
 * GALLERY 中央虹彩水晶主柱：外层高透多棱水晶柱/簇 + 内芯不透明虹彩折射光带。
 * 内芯为不透明 ShaderMaterial，会被 three 的透射 pass 捕获进缓冲 → 透过外层玻璃产生真实二次折射与色散。
 */
export function createCrystalCluster(): PhysicalSet & {
  group: THREE.Group;
  update: (time: number) => void;
} {
  const group = new THREE.Group();
  const texNorm = loadRipple(2, 1.6, 4);

  const shellMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color("#cfc6f0"),
    metalness: 0,
    roughness: 0.16,
    transmission: 1,
    thickness: 0.85,
    ior: 1.56,
    dispersion: 3.2,
    iridescence: 0.28,
    iridescenceIOR: 1.35,
    clearcoat: 0.25,
    clearcoatRoughness: 0.25,
    attenuationColor: new THREE.Color("#5b34c8"),
    attenuationDistance: 1.15,
    envMapIntensity: 0.06,
    normalMap: texNorm,
    normalScale: new THREE.Vector2(0.08, 0.08),
    flatShading: true,
    side: THREE.FrontSide,
  });

  const coreMat = new THREE.ShaderMaterial({
    vertexShader: `varying vec3 vPos; varying vec3 vN; varying vec2 vUv;
      void main(){ vUv = uv; vec4 wp = modelMatrix * vec4(position,1.0); vPos = wp.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * wp; }`,
    fragmentShader: `precision highp float; varying vec3 vPos; varying vec3 vN; varying vec2 vUv;
      uniform float uTime; uniform vec3 uAccent;
      void main(){
        vec3 V = normalize(cameraPosition - vPos);
        vec3 N = normalize(vN);
        float fres = pow(1.0 - abs(dot(V, N)), 1.8);
        float bands = 0.5 + 0.5 * sin(vPos.y * 2.4 + vPos.x * 3.1 + uTime * 0.5);
        float bands2 = 0.5 + 0.5 * sin(vPos.y * 4.6 - vUv.x * 6.0 - uTime * 0.35);
        vec3 irid = 0.5 + 0.5 * cos(6.28318 * (vec3(0.02, 0.36, 0.70) + bands * 0.42 + bands2 * 0.18 + fres * 0.35));
        vec3 col = irid * (0.5 + bands2 * 0.45) * (0.6 + fres * 0.7);
        col += vec3(0.45, 0.62, 1.0) * pow(fres, 2.2) * 0.32;
        col += uAccent * bands * 0.3;
        col *= 0.9;
        gl_FragColor = vec4(col, 1.0);
      }`,
    uniforms: { uTime: { value: 0 }, uAccent: { value: new THREE.Color("#c84ba6") } },
  });

  // 外层主柱（八棱、上细下粗，高约 1.4 倍屏高，上下出画）
  const main = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.56, 7.6, 8, 10, false), shellMat);
  main.position.set(0, 0.05, 0);
  group.add(main);
  // 内芯主柱
  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 7.2, 8, 1, false), coreMat);
  core.position.set(0, 0.05, 0);
  group.add(core);

  const shards: {
    r0: number;
    r1: number;
    h: number;
    x: number;
    y: number;
    z: number;
    rx: number;
    rz: number;
  }[] = [
    { r0: 0.2, r1: 0.32, h: 4.2, x: -0.56, y: -0.5, z: 0.18, rx: 0.06, rz: 0.22 },
    { r0: 0.17, r1: 0.28, h: 3.4, x: 0.54, y: -0.8, z: 0.22, rx: -0.04, rz: -0.26 },
    { r0: 0.14, r1: 0.24, h: 2.6, x: -0.34, y: -1.5, z: 0.34, rx: 0.1, rz: 0.42 },
    { r0: 0.12, r1: 0.2, h: 2.2, x: 0.36, y: 0.9, z: 0.3, rx: -0.08, rz: -0.4 },
  ];
  for (const s of shards) {
    const shard = new THREE.Mesh(
      new THREE.CylinderGeometry(s.r0, s.r1, s.h, 6, 4, false),
      shellMat,
    );
    shard.position.set(s.x, s.y, s.z);
    shard.rotation.set(s.rx, 0.4, s.rz);
    group.add(shard);
    const inner = new THREE.Mesh(
      new THREE.CylinderGeometry(s.r0 * 0.5, s.r1 * 0.55, s.h * 0.92, 6, 1, false),
      coreMat,
    );
    inner.position.copy(shard.position);
    inner.rotation.copy(shard.rotation);
    group.add(inner);
  }

  group.position.set(1.46, 0.02, -3.56);
  return {
    group,
    materials: [shellMat, coreMat],
    rippleTextures: [texNorm],
    applyEnv: (env) => {
      shellMat.envMap = env;
      shellMat.needsUpdate = true;
    },
    update: (time) => {
      coreMat.uniforms.uTime.value = time;
      texNorm.offset.y = time * 0.03;
    },
  };
}
