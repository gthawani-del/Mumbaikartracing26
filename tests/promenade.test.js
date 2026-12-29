import test from "node:test";
import assert from "node:assert/strict";
import { route } from "../src/promenade.js";

test("buses dwell at shelters and cover one stop without jumping",()=>{
  const length=720;
  for(const i of [0,3,6]) {
    const start=route(0,i,length);
    assert.deepEqual(route(2.9,i,length),start);
    assert.ok(start.stopped);
    assert.equal(route(5,i,length).stopped,false);
    assert.ok(Math.abs(route(16,i,length).distance-start.distance-90)<1e-8);
  }
});
test("traffic wraps and leaves the central lane open",()=>{
  for(let i=0;i<8;i++) {
    let prev=route(0,i,720).distance;
    for(let step=1;step<=4200;step++){
      const car=route(step/30,i,720);
      assert.ok(Math.abs(car.lane)>3.8 && Math.abs(car.lane)<=6.8);
      assert.ok((car.distance-prev+720)%720<.29);
      prev=car.distance;
    }
  }
});
