import * as THREE from "three";

export interface DissolveUniforms {
  uTime: THREE.IUniform<number>;
  uDissolve: THREE.IUniform<number>;
}

export interface DissolveMaterial extends THREE.MeshPhongMaterial {
  userData: {
    dissolveUniforms: DissolveUniforms;
    [key: string]: unknown;
  };
}

export function computeDissolveOpacity(progress: number): number {
  if (!Number.isFinite(progress)) return 1;
  const v = Math.min(1, Math.max(0, progress));
  const fadeStart = 0.9;
  if (v < fadeStart) return 1;
  const fadeProgress = (v - fadeStart) / (1 - fadeStart);
  return Math.max(0, 1 - Math.pow(fadeProgress, 1.4));
}

export function prepareDissolveGeometry(source: THREE.BufferGeometry): THREE.BufferGeometry {
  let geometry = source;
  if (source.getIndex() !== null) {
    geometry = source.toNonIndexed();
    source.dispose();
  }

  const positionAttr = geometry.getAttribute("position") as THREE.BufferAttribute;
  const vertexCount = positionAttr.count;
  const faceCount = Math.floor(vertexCount / 3);

  const aAnimation = new Float32Array(vertexCount * 2);
  const aDisplacement = new Float32Array(vertexCount * 3);
  const aCentroid = new Float32Array(vertexCount * 3);
  const aDrift = new Float32Array(vertexCount * 3);

  for (let faceIdx = 0; faceIdx < faceCount; faceIdx++) {
    const i0 = faceIdx * 3;
    const i1 = i0 + 1;
    const i2 = i0 + 2;

    const delay = THREE.MathUtils.randFloat(0, 0.15);
    const duration = Math.max(0.05, THREE.MathUtils.randFloat(0.4, 0.7));

    const dx = THREE.MathUtils.randFloatSpread(0.025);
    const dy = THREE.MathUtils.randFloat(0.005, 0.025);
    const dz = THREE.MathUtils.randFloatSpread(0.02);

    const cx = (positionAttr.getX(i0) + positionAttr.getX(i1) + positionAttr.getX(i2)) / 3;
    const cy = (positionAttr.getY(i0) + positionAttr.getY(i1) + positionAttr.getY(i2)) / 3;
    const cz = (positionAttr.getZ(i0) + positionAttr.getZ(i1) + positionAttr.getZ(i2)) / 3;

    const safeCx = Number.isFinite(cx) ? cx : 0;
    const safeCy = Number.isFinite(cy) ? cy : 0;
    const safeCz = Number.isFinite(cz) ? cz : 0;

    const driftX = THREE.MathUtils.randFloatSpread(0.02);
    const driftY = THREE.MathUtils.randFloat(0.005, 0.025);
    const driftZ = THREE.MathUtils.randFloatSpread(0.015);

    for (const vertIdx of [i0, i1, i2]) {
      aAnimation[vertIdx * 2] = delay;
      aAnimation[vertIdx * 2 + 1] = duration;

      aDisplacement[vertIdx * 3] = dx;
      aDisplacement[vertIdx * 3 + 1] = dy;
      aDisplacement[vertIdx * 3 + 2] = dz;

      aCentroid[vertIdx * 3] = safeCx;
      aCentroid[vertIdx * 3 + 1] = safeCy;
      aCentroid[vertIdx * 3 + 2] = safeCz;

      aDrift[vertIdx * 3] = driftX;
      aDrift[vertIdx * 3 + 1] = driftY;
      aDrift[vertIdx * 3 + 2] = driftZ;
    }
  }

  geometry.setAttribute("aAnimation", new THREE.BufferAttribute(aAnimation, 2));
  geometry.setAttribute("aDisplacement", new THREE.BufferAttribute(aDisplacement, 3));
  geometry.setAttribute("aCentroid", new THREE.BufferAttribute(aCentroid, 3));
  geometry.setAttribute("aDrift", new THREE.BufferAttribute(aDrift, 3));

  return geometry;
}

export function createDissolveMaterial(
  diffuseColor: string | number = 0xfcf7f8,
  flatShading = true
): DissolveMaterial {
  const uniforms: DissolveUniforms = {
    uTime: { value: 0 },
    uDissolve: { value: 0 },
  };

  const material = new THREE.MeshPhongMaterial({
    color: new THREE.Color(diffuseColor),
    specular: new THREE.Color(0x222222),
    shininess: 20,
    flatShading,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 1,
  }) as DissolveMaterial;

  material.userData.dissolveUniforms = uniforms;
  material.customProgramCacheKey = () => "hero-dissolve-v1";

  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.uniforms.uDissolve = uniforms.uDissolve;

    shader.vertexShader = shader.vertexShader.replace(
      "#include <common>",
      `#include <common>
uniform float uTime;
uniform float uDissolve;
attribute vec2 aAnimation;
attribute vec3 aDisplacement;
attribute vec3 aCentroid;
attribute vec3 aDrift;

float easeCubicOut(float t, float b, float c, float d) {
  float safeD = max(d, 0.0001);
  float u = clamp(t / safeD, 0.0, 1.0) - 1.0;
  return c * (u * u * u + 1.0) + b;
}`
    );

    shader.vertexShader = shader.vertexShader.replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
float tProgress = 0.0;
if (uTime > 0.0001) {
  float tDelay = aAnimation.x;
  float tDuration = max(aAnimation.y, 0.0001);
  float tTime = clamp(uTime - tDelay, 0.0, tDuration);
  tProgress = easeCubicOut(tTime, 0.0, 1.0, tDuration);
}
float finishPhase = smoothstep(0.88, 1.0, clamp(uDissolve, 0.0, 1.0));
float shrinkPower = finishPhase > 0.0 ? pow(max(finishPhase, 0.00001), 1.6) : 0.0;
float driftPower = finishPhase > 0.0 ? pow(max(finishPhase, 0.00001), 1.3) : 0.0;
float shrink = clamp(1.0 - shrinkPower, 0.0, 1.0);
vec3 toVertex = transformed - aCentroid;
transformed = aCentroid + (toVertex + aDisplacement * tProgress) * shrink + aDrift * driftPower;`
    );
  };

  return material;
}

export function updateDissolveMesh(
  mesh: THREE.Mesh<THREE.BufferGeometry, DissolveMaterial>,
  duration: number,
  shaderProgress: number,
  opacity: number
): void {
  const uniforms = mesh.material.userData.dissolveUniforms;
  uniforms.uTime.value = duration * shaderProgress;
  uniforms.uDissolve.value = shaderProgress;
  mesh.material.opacity = opacity;
}

