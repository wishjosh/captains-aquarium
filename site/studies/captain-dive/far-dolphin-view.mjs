// The buoy's film of the school under the water, shown after the leap.
export function buoyFilm(world,ocean,time,dt) {
  for(const [i,dolphin] of ocean.dolphins.entries()){
    const x=(time-1.10)*3.5-i*1.75;
    dolphin.root.position.set(x,-2.85-i*.15+.13*Math.sin(time*2.7+i),-4.6-(i%3)*1.58);
    dolphin.root.rotation.y=-.23;
    dolphin.update(time+i*.25,dt,{speed:.86});
  }
  world.setupCamera({time,dt});
}
