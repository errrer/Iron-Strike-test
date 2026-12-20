// VR support (WebXR): Quest / Pico / Index / any headset with a WebXR browser.
//  * Weapons live in your hands. One hand holds the gun, the other grabs the fore-end for a two-handed hold that steadies and aims it like the real thing;
//    bullets leave the muzzle along the barrel (no crosshair), and the gun kicks in your hands.
//  * Body holsters: primary over the shoulder, secondary on the hip, knife on the chest strap. Squeeze the grip on a holster to draw, squeeze again on it to put away.
//  * Physical reloads: press A to drop the magazine, grab a fresh one from your belt pouch with the other hand's grip, push it into the gun and let go.
//    (Racking the charging handle is automatic unless you turn that off; shotguns, bolt guns and revolvers are loaded one round at a time.)
//  * Grenades come off the chest rig: grab, throw with real velocity. Knife: stab / slash with the controller.
//  * Wrist panel (ammo, health, score) on the off hand, floating prompts, comfort vignette, snap / smooth turn, in-VR pause + lobby menu, hand tracking (pinch = trigger).
// Everything is driven from game.js through a handful of hooks (preUpdate / render / vrAim); the desktop game is untouched when no headset is in use.
import * as THREE from 'three';
import * as M from './vrmath.js?v=0.27.0';
import { buildGun } from './gunmodels.js?v=0.27.0';

export const VR_DEFAULTS = { hand: 'right', turn: 'snap', moveRel: 'head', reload: 'physical', autoCharge: true, comfort: true, quality: 'perf', haptics: true };
const MAG_CLASS_NONE = (w) => w.cls === 'shotgun' || w.cls === 'sniper' || w.id === 'magnum';        // loaded one round at a time
const V3 = (a) => new THREE.Vector3(a[0], a[1], a[2]);
const GLOVE = 0x23271f, SLEEVE = 0x3b4a3a;

// ---------------------------------------------------------------------------------------------- hands
function makeHand(left) {
  const mir = left ? -1 : 1, root = new THREE.Group(), gm = new THREE.MeshStandardMaterial({ color: GLOVE, roughness: 0.85 }), sm = new THREE.MeshStandardMaterial({ color: SLEEVE, roughness: 0.95 });
  const box = (w, h, d, mat, x, y, z, par = root) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); par.add(m); return m; };
  box(0.03, 0.085, 0.095, gm, 0, 0, 0.004);                                                            // palm: normal points at -x (right hand) / +x (left hand), fingers along -z
  box(0.034, 0.05, 0.05, gm, mir * -0.002, 0.0, 0.06);                                                 // heel of the hand
  const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.04, 0.07, 10), gm); cuff.rotation.x = Math.PI / 2; cuff.position.set(0, 0, 0.1); root.add(cuff);
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.047, 0.24, 10), sm); arm.rotation.x = Math.PI / 2; arm.position.set(0, 0, 0.26); root.add(arm);
  const fingers = [], L = [[0.034, 0.024, 0.02], [0.037, 0.026, 0.021], [0.034, 0.024, 0.019], [0.028, 0.019, 0.016]];
  [0.032, 0.011, -0.01, -0.03].forEach((y, i) => {
    const base = new THREE.Group(); base.position.set(0, y, -0.047); root.add(base);
    let par = base; const segs = [];
    for (let s = 0; s < 3; s++) { const l = L[i][s], g = new THREE.Group(); if (s) g.position.z = -L[i][s - 1]; par.add(g); box(0.016, 0.017, l, gm, 0, 0, -l / 2, g); segs.push(g); par = g; }
    fingers.push(segs);
  });
  const th = new THREE.Group(); th.position.set(mir * -0.012, 0.04, -0.012); th.rotation.set(0, mir * 0.25, 0); root.add(th);
  const t1 = new THREE.Group(); th.add(t1); box(0.017, 0.018, 0.034, gm, 0, 0, -0.017, t1);