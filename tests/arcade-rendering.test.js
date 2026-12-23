import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createSky,renderConfig,applyRealism} from '../arcade/realism.js';
test('renderer budgets prevent UHD mobile render targets',()=>{
 assert.equal(renderConfig({touch:true,dpr:3,quality:'balanced'}).pixelRatio,1);
 assert.ok(renderConfig({touch:false,dpr:3,quality:'performance'}).pixelRatio<=1);
 assert.equal(renderConfig({touch:false,dpr:2,quality:'balanced'}).pixelRatio,1.5);
});
test('original sky environment is a varied equirectangular color texture',()=>{
 const t=createSky({day:true});
 assert.equal(t.mapping,THREE.EquirectangularReflectionMapping);
 assert.equal(t.colorSpace,THREE.SRGBColorSpace);
 assert.ok(new Set(t.image.data).size>80);t.dispose();
});
test('scene lighting upgrades preserve existing specialized backgrounds and dispose own textures',()=>{
 const scene=new THREE.Scene();scene.background=new THREE.Color('#123456');
 const old=scene.background;const release=applyRealism(scene,{family:'Marine',id:'submarine'});
 assert.equal(scene.background,old);assert.ok(scene.environment?.isTexture);
 release();assert.equal(scene.environment,null);
});
test('software graphics mode avoids expensive global IBL and runs a lower internal resolution',()=>{
 const cfg=renderConfig({touch:false,dpr:1,software:true,quality:null});
 assert.equal(cfg.quality,'performance');assert.equal(cfg.antialias,false);assert.equal(cfg.pixelRatio,.7);
 const scene=new THREE.Scene();scene.background=new THREE.Color('#a1b3c4');
 const done=applyRealism(scene,{family:'Racing',id:'formula'},cfg);
 assert.equal(scene.environment,null);assert.ok(scene.background.isTexture);done();
});
