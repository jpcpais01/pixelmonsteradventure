import test from 'node:test'
import assert from 'node:assert/strict'
import {FrameClock,simulate,restDuration,timeLabel,isNight} from '../src/clock.ts'

for(const hz of [30,60,75,90,120,144]){
  test('continuous motion on a '+hz+' Hz display',()=>{
    for(const reduced of [false,true]){
      let frames=0,seconds=0
      const clock=new FrameClock()
      const game={update(dt){
        assert.ok(dt>0.005 && dt<=1/60+1e-10)
        seconds+=dt
      }}
      for(let i=0;i<=hz*3;i++){
        const dt=clock.tick(i*1000/hz,reduced)
        if(dt){frames++;simulate(dt,game)}
      }
      assert.equal(frames,reduced?90:hz*3)
      assert.ok(Math.abs(seconds-3)<1e-6)
      clock.reset()
      assert.equal(clock.tick(75000,reduced),0)
    }
  })
}

test('rest always advances six hours, including across noon and midnight',()=>{
  assert.equal(restDuration,144)
  for(const [seconds,expected,night] of [
    [0,'3:00 PM',false],
    [72,'6:00 PM',true],
    [216,'12:00 AM',true],
    [271.1,'2:17 AM',true],
    [360,'6:00 AM',false],
    [504,'12:00 PM',false],
  ]){
    assert.equal(timeLabel(seconds+restDuration),expected)
    assert.equal(isNight(seconds+restDuration),night)
    assert.equal(timeLabel(seconds+4*restDuration),timeLabel(seconds))
  }
})
