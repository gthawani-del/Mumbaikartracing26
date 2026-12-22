import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('lobby includes a direct independent downhill entry and preserves original modes',()=>{
 const page=read('index.html');assert.match(page,/href="\/urban-downhill\/"[^>]*>[^<]*<[^>]*>[^<]*Urban Downhill|href="\/urban-downhill\/"[^>]*>Urban Downhill/);
 assert.match(page,/data-race="auto"/);assert.match(page,/data-race="kart"/);assert.match(read('vite.config.js'),/urban-downhill\/index.html/);
});
test('approved bike solver is byte-identical',()=>{
 assert.ok(existsSync(new URL('../urban-downhill/physics/bike.js',import.meta.url)));
 const hash=createHash('sha256').update(read('urban-downhill/physics/bike.js')).digest('hex');assert.equal(hash,'9cc2a3f091eec3a74ccc7b8f5fe0e6a6fac11b1a84f0df6b782953310bdb9386');
});
test('input adapter supports keyboard aliases, multi-touch, release and reset',async()=>{
 const {createInput}=await import('../urban-downhill/input.js');let input=createInput();
 input.key('ArrowUp',true);input.key('KeyA',true);assert.deepEqual(input.read(),{throttle:true,brake:0,steer:-1,jump:false});
 input.pointer(1,'KeyS');input.pointer(2,'KeyD');assert.deepEqual(input.read(),{throttle:true,brake:1,steer:0,jump:false});
 input.pointer(3,'KeyS');input.release(1);assert.equal(input.read().brake,1);input.release(3);assert.equal(input.read().brake,0);
 input.key('KeyA',false);assert.equal(input.read().steer,1);input.release(2);assert.equal(input.read().steer,0);
 input.pointer(4,'Space');assert.equal(input.read().jump,true);input.clear();assert.deepEqual(input.read(),{throttle:false,brake:0,steer:0,jump:false});
});
test('approved constants, course and collision profile remain byte-identical',()=>{
 const expected={
 'physics/constants.js':'a459c4346c6a86fb14323338936ab314d1c8d7504a63fe66cf95863f9dbcccdd',
 'course.js':'c8e8877d4696866207fa03bf004790a41ef64fe88937a36e99a1ad20d290f1b4',
 'profile.json':'b3fc8e33e360f7cfbbf3d852832e380349ea6a1c7bf6cc9167b1a26b9c1d8be5'};
 for(const [file,hash] of Object.entries(expected))assert.equal(createHash('sha256').update(read('urban-downhill/'+file)).digest('hex'),hash,file);
});
