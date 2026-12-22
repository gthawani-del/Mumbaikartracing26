import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
test('scan stays below 150k triangles with all three photogrammetry textures',()=>{
 const b=readFileSync(new URL('../urban-downhill/assets/alley.glb',import.meta.url));
 const d=JSON.parse(b.toString('utf8',20,20+b.readUInt32LE(12)));
 const triangles=d.meshes.flatMap(m=>m.primitives).reduce((sum,p)=>sum+d.accessors[p.indices].count/3,0);
 assert.ok(triangles<=150000,'triangle count '+triangles);
 assert.equal(d.images.length,3);
 const offset=28+b.readUInt32LE(12);
 const textureHashes=d.images.map(im=>{const v=d.bufferViews[im.bufferView];return createHash('sha256').update(b.subarray(offset+(v.byteOffset||0),offset+(v.byteOffset||0)+v.byteLength)).digest('hex')});
 assert.deepEqual(textureHashes,[
 '95ada02d1ddcd8a2deffa57894dc054c4d164ed4224943298034a2235cac28c9',
 '67810e908247cfbcc45915267ed9ef8ed0f38c580571cf29dea079a8ea8eae40',
 '2594b3a84a7475b72e561cfa7b3efe0c8a7845324497b5cdb2a22e799d67f262']);
});
