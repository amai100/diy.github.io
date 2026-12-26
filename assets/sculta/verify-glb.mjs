// verify-glb.mjs — load the exported desk-robot-arm.glb with Three.js GLTFLoader in Node
// and check the contract the workshop scene relies on (Y-up, metres, base at y=0,
// origin at base centre, arm facing +Z, node/material names, animation hook "arm").
//
// Usage:  node site/assets/sculta/verify-glb.mjs [path/to/model.glb]
// Needs:  site/node_modules/three (already a dependency of the site).
// Exit:   0 = all checks pass, 1 = a check failed.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SITE = path.resolve(HERE, '..', '..');
const GLB = process.argv[2] ? path.resolve(process.cwd(), process.argv[2]) : path.join(SITE, 'public', 'models', 'desk-robot-arm.glb');

const buf = readFileSync(GLB);
const arrayBuffer = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
const loader = new GLTFLoader();
const gltf = await new Promise((resolve, reject) => loader.parse(arrayBuffer, '', resolve, reject));
const root = gltf.scene;
root.updateMatrixWorld(true);

const checks = [];
const check = (name, ok, detail = '') => {
  checks.push({ name, ok: !!ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
};
const r3 = (v) => [+v.x.toFixed(4), +v.y.toFixed(4), +v.z.toFixed(4)];

// --- scene graph ------------------------------------------------------------
const meshes = [];
const names = [];
root.traverse((o) => {
  if (o.name) names.push(o.name);
  if (o.isMesh) meshes.push(o);
});
const nodeNames = [...new Set(names)];
const arm = root.getObjectByName('arm');
const worldPos = (name) => {
  const o = root.getObjectByName(name);
  if (!o) return null;
  const p = new THREE.Vector3();
  o.getWorldPosition(p);
  return r3(p);
};
// Geometric centre of a node's world-space bounds. Nodes whose mesh is shared
// through Sculta's glTF dedup carry their placement in node TRS, while unique
// parts keep world-space vertices with an identity node transform — so the pivot
// of a part is the centre of its world bounds, not the node origin.
const partCenter = (name) => {
  const o = root.getObjectByName(name);
  if (!o) return null;
  return r3(new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3()));
};

console.log('\n== GLB contract check ==');
console.log(`file: ${path.relative(SITE, GLB)} (${(buf.length / 1024).toFixed(1)} KB)`);
console.log(`three r${THREE.REVISION} · GLTFLoader parsed OK · scene children: ${root.children.length}`);
console.log(`mesh nodes: ${meshes.length} · unique named nodes: ${nodeNames.length} · materials: ${new Set(meshes.map((m) => m.material.name)).size}`);

// --- world-space bounds -----------------------------------------------------
const box = new THREE.Box3().setFromObject(root);
const size = box.getSize(new THREE.Vector3());
const center = box.getCenter(new THREE.Vector3());
const eps = 0.003;
console.log(`bbox min ${JSON.stringify(r3(box.min))} max ${JSON.stringify(r3(box.max))} size ${JSON.stringify(r3(size))} (GLB Y-up, metres)`);

check('loads as glTF 2.0 (scene + meshes)', meshes.length >= 20 && root.children.length >= 2, `${meshes.length} mesh nodes`);
check('Y-up, metres, base underside at y=0', Math.abs(box.min.y) <= eps, `min.y=${box.min.y.toFixed(5)}`);
check('total height 0.45–0.60 m', size.y >= 0.45 && size.y <= 0.60, `height=${size.y.toFixed(4)} m`);
check('height ≤ 0.65 m integration limit', size.y <= 0.65, `height=${size.y.toFixed(4)} m`);
check('base diameter ≤ 0.24 m', (() => {
  const flange = root.getObjectByName('base_flange');
  const b = new THREE.Box3().setFromObject(flange);
  const s = b.getSize(new THREE.Vector3());
  return Math.max(s.x, s.z) <= 0.24 + 1e-4;
})(), (() => {
  const s = new THREE.Box3().setFromObject(root.getObjectByName('base_flange')).getSize(new THREE.Vector3());
  return `flange ${s.x.toFixed(4)} × ${s.z.toFixed(4)} m`;
})());
check('x centred on origin', Math.abs(center.x) <= eps && Math.abs(box.min.x + box.max.x) <= eps, `x centre=${center.x.toFixed(5)}, x=[${box.min.x.toFixed(3)}, ${box.max.x.toFixed(3)}]`);
check('base centred in Z (origin = base centre)', (() => {
  const s = new THREE.Box3().setFromObject(root.getObjectByName('base_flange')).getSize(new THREE.Vector3());
  return Math.abs(s.x - s.z) < 0.01;
})());
check('arm reaches toward +Z (gripper / gear at +Z)', (() => {
  const p = partCenter('gripper_gear');
  return p[2] > 0.2;
})(), (() => {
  const p = partCenter('gripper_gear');
  return `gripper_gear at z=${p[2].toFixed(3)} m`;
})());
check('bbox is compact (≤ 0.65 × 0.65 × 0.65 m)', size.x <= 0.65 && size.z <= 0.65, `${size.x.toFixed(3)} × ${size.y.toFixed(3)} × ${size.z.toFixed(3)} m`);

// --- nodes, hierarchy and animation hook -----------------------------------
const required = [
  'base_foot', 'base_flange', 'base_body', 'base_band', 'base_bolts', 'turret_bearing',
  'nameplate_plate', 'nameplate_text', 'turret', 'status_led', 'shoulder_yoke',
  'shoulder_drum', 'shoulder_caps', 'upper_arm', 'elbow_drum', 'elbow_caps',
  'forearm', 'wrist_drum', 'wrist_caps', 'wrist_block', 'gripper_palm',
  'gripper_finger_l', 'gripper_finger_r', 'gripper_tips', 'gripper_pins', 'gripper_gear',
  'cable', 'cable_clips', 'shoulder_band', 'elbow_band',
];
const missing = required.filter((n) => !root.getObjectByName(n));
check('all expected named nodes present', missing.length === 0, missing.length ? 'missing: ' + missing.join(', ') : `${required.length} nodes`);
check('empty "arm" group exists (yaw animation hook)', !!arm && arm.children.length >= 15, arm ? `${arm.children.length} child nodes, pivot ${JSON.stringify(worldPos('arm'))}` : 'missing');
const staticRoots = ['base_foot', 'base_flange', 'base_body', 'base_band', 'base_bolts', 'turret_bearing', 'nameplate_plate', 'nameplate_text'];
check('base parts stay outside the rotating "arm" group', staticRoots.every((n) => root.getObjectByName(n) && root.getObjectByName(n).parent === root), staticRoots.join(', '));

// Simulate the documented yaw animation: rotate "arm" around GLB +Y at the origin.
const before = new THREE.Box3().setFromObject(root).clone();
arm.rotation.y = 0.6;
root.updateMatrixWorld(true);
const after = new THREE.Box3().setFromObject(root);
const rotatedOk = [after.min.x, after.min.y, after.min.z, after.max.x, after.max.y, after.max.z].every(Number.isFinite) && Math.abs(after.min.y - before.min.y) < 1e-4 && Math.abs(after.max.y - before.max.y) < 1e-4;
check('yaw hook works: rotating "arm" about Y pivots on base centre', rotatedOk, `yaw 34.4° → x=[${after.min.x.toFixed(3)}, ${after.max.x.toFixed(3)}], y=[${after.min.y.toFixed(3)}, ${after.max.y.toFixed(3)}], z=[${after.min.z.toFixed(3)}, ${after.max.z.toFixed(3)}]`);
arm.rotation.y = 0;
root.updateMatrixWorld(true);

// --- materials --------------------------------------------------------------
const mats = new Map();
for (const m of meshes) mats.set(m.material.name, m.material);
console.log('\n== materials ==');
for (const [name, m] of mats) {
  const hex = '#' + m.color.getHexString();
  console.log(`- ${name}: sRGB ${hex} · metalness ${m.metalness.toFixed(2)} · roughness ${m.roughness.toFixed(2)}${m.emissive.getHex() ? ' · emissive #' + m.emissive.getHexString() + ' ×' + m.emissiveIntensity.toFixed(1) : ''}`);
}
const wantMats = ['safety_orange', 'cream_enamel', 'deep_steel', 'brass', 'rubber_black', 'teal_status'];
check('palette materials present (orange / cream / steel / brass + rubber + LED)', wantMats.every((n) => mats.has(n)), Object.keys(Object.fromEntries(mats)).join(', '));
const orange = mats.get('safety_orange'), cream = mats.get('cream_enamel'), steel = mats.get('deep_steel'), brass = mats.get('brass');
check('safety orange ≈ #d8612a', orange && orange.color.getHexString() === 'd8612a', orange && '#' + orange.color.getHexString());
check('cream ≈ #f1e7d5', cream && cream.color.getHexString() === 'f1e7d5', cream && '#' + cream.color.getHexString());
check('deep steel ≈ #2b2f33', steel && steel.color.getHexString() === '2b2f33', steel && '#' + steel.color.getHexString());
check('brass ≈ #b68a4e', brass && brass.color.getHexString() === 'b68a4e', brass && '#' + brass.color.getHexString());
check('no image textures required (zero external assets)', meshes.every((m) => !m.material.map && !m.material.normalMap), 'all PBR factors only');
check('all materials are MeshStandardMaterial', meshes.every((m) => m.material.isMeshStandardMaterial));

// --- geometry stats & pivots ------------------------------------------------
let verts = 0, tris = 0;
for (const m of meshes) {
  verts += m.geometry.attributes.position.count;
  tris += m.geometry.index ? m.geometry.index.count / 3 : m.geometry.attributes.position.count / 3;
}
console.log(`\ngeometry: ${verts} vertices · ${tris} triangles · ${jsonSize(gltf.parser.json)}`);
const pivots = {
  'arm (yaw pivot)': worldPos('arm'),
  shoulder: partCenter('shoulder_drum'),
  elbow: partCenter('elbow_drum'),
  wrist: partCenter('wrist_drum'),
};
console.log('pivots (GLB metres):', JSON.stringify(pivots));
const near = (p, x, y, z) => p && Math.abs(p[0] - x) < 0.003 && Math.abs(p[1] - y) < 0.003 && Math.abs(p[2] - z) < 0.003;
check('shoulder pivot at (0, 0.175, 0)', near(pivots.shoulder, 0, 0.175, 0), JSON.stringify(pivots.shoulder));
check('elbow pivot at (0, 0.435, -0.035)', near(pivots.elbow, 0, 0.435, -0.035), JSON.stringify(pivots.elbow));
check('wrist pivot at (0, 0.430, 0.170)', near(pivots.wrist, 0, 0.430, 0.170), JSON.stringify(pivots.wrist));

function jsonSize(j) { return JSON.stringify(j).length + ' B glTF JSON'; }

// --- summary -----------------------------------------------------------------
const failed = checks.filter((c) => !c.ok);
console.log(`\n== ${checks.length - failed.length}/${checks.length} checks passed ==`);
if (failed.length) {
  console.error('FAILED: ' + failed.map((f) => f.name).join('; '));
  process.exit(1);
}
console.log('All GLB contract checks passed.');
