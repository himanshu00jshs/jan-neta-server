'use strict';
/* असली-जैसी कार: Nissan Patrol मॉडल (GLB). दरवाज़ा मॉडल के अपने क्लिप से खुलता है; पहिए शेडर में घूमते हैं। */
const PATROL = { scale: .7, R: .56, doorTime: 3.0, spinFix: .46 / .378 };
/* पहियों के केंद्र (मॉडल की मूल इकाई में): side (-1 बायाँ / +1 दायाँ), y, z */
const WHEEL_U = { value: [[-1, .61, -2.57], [1, .61, -2.57], [-1, .65, 1.42], [1, .65, 1.42]].map(([s, y, z]) => new THREE.Vector4(s, y, z, 0)) };
function patchWheels(mat) {
  if (mat.userData.wheelPatched) return; mat.userData.wheelPatched = true;
  mat.onBeforeCompile = shader => {
    shader.uniforms.uW = WHEEL_U;
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nuniform vec4 uW[4];');
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      for (int i = 0; i < 4; i++) {
        vec4 w = uW[i];
        if (sign(transformed.x) == w.x && abs(transformed.x) > 0.55) {
          float dy = transformed.y - w.y, dz = transformed.z - w.z;
          if (dy * dy + dz * dz < ${PATROL.R * PATROL.R}) {
            float c = cos(w.w), s = sin(w.w);
            transformed.y = w.y + c * dy - s * dz; transformed.z = w.z + s * dy + c * dz;
            float ny = objectNormal.y, nz = objectNormal.z;
            objectNormal.y = c * ny - s * nz; objectNormal.z = s * ny + c * nz;
          }
        }
      }`);
  };
  mat.needsUpdate = true;
}
/* GLB लोड करके कार का वही ढाँचा बनाता है जो makeCar देता है */
function loadPatrol(done) {
  new THREE.GLTFLoader().load('models/patrol.glb', gltf => {
    const root = gltf.scene, promo = [];
    root.traverse(o => { if (o.name === 'Text') promo.push(o); }); /* निर्माता का प्रचार वाला टेक्स्ट हटाएँ */
    promo.forEach(o => o.parent && o.parent.remove(o));
    const inner = new THREE.Group(); inner.position.set(-.105, -.07, .27); inner.add(root); /* केंद्र और ज़मीन को मूल पर लाएँ */
    const wrap = new THREE.Group(); wrap.rotation.y = Math.PI; wrap.scale.setScalar(PATROL.scale); wrap.add(inner); /* आगे = +z */
    const body = new THREE.Group(); body.add(wrap);
    const g = new THREE.Group(); g.rotation.order = 'YXZ'; g.add(body); scene.add(g);
    let paint = null;
    root.traverse(o => {
      if (!o.isMesh) return;
      o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false;
      for (const m of [].concat(o.material)) { patchWheels(m); if (m.name === 'All in one') paint = m; if (m.isMeshStandardMaterial) m.envMapIntensity = 1; }
    });
    const mixer = new THREE.AnimationMixer(root);
    const clip = gltf.animations.find(a => a.name === 'front-door-open & close.L');
    const action = mixer.clipAction(clip); action.play(); action.paused = true;
    done({ g, body, wheels: [], pivots: [], paint: paint || { color: new THREE.Color() }, tl: { color: new THREE.Color() }, glows: [], glb: { mixer, action } });
  }, undefined, () => done(null));
}
/* हर फ़्रेम: दरवाज़ा (0..1) और पहिए का घूमना */
function patrolStep(doorValue, spin) {
  const gl = carModel && carModel.glb; if (!gl) return;
  gl.action.time = doorValue * PATROL.doorTime; gl.mixer.update(0);
  for (const w of WHEEL_U.value) w.w = spin * PATROL.spinFix;
}
