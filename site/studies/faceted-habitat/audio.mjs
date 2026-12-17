// Layered original procedural cues; no downloaded recordings or audio assets.
export class CaptureAudio{
 constructor(){this.enabled=true;this.ctx=null;this.events=[];this.charge=null;this.reel=null;}
 unlock(){if(!this.enabled)return;try{this.ctx??=new AudioContext();if(!this.master){this.master=this.ctx.createGain();this.master.gain.value=.22;this.master.connect(this.ctx.destination);}if(this.ctx.state==='suspended')this.ctx.resume();}catch{this.enabled=false;}}
 tone(f,to,duration,gain=.18,delay=0){const c=this.ctx;if(!c||!this.enabled)return;const t=c.currentTime+delay,o=c.createOscillator(),g=c.createGain();o.type='sine';o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(to,t+duration);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(gain,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+duration);o.connect(g);g.connect(this.master);o.start(t);o.stop(t+duration+.02);}
 noise(duration=.12,gain=.2,frequency=800){const c=this.ctx;if(!c||!this.enabled)return;const count=Math.ceil(c.sampleRate*duration),buffer=c.createBuffer(1,count,c.sampleRate),a=buffer.getChannelData(0);let seed=719;for(let i=0;i<count;i++){seed=(seed*1664525+1013904223)>>>0;a[i]=(seed/4294967296*2-1)*Math.sin(Math.PI*i/count);}const source=c.createBufferSource(),filter=c.createBiquadFilter(),g=c.createGain();source.buffer=buffer;filter.type='lowpass';filter.frequency.value=frequency;g.gain.value=gain;source.connect(filter);filter.connect(g);g.connect(this.master);source.start();}
 cue(type,power=0){this.events.push(type);if(!this.enabled||!this.ctx)return;
  if(type==='edge'){
   this.tone(360,925,.115,.28);
   this.tone(510,1310,.095,.21,.085);
   this.tone(285,720,.16,.25,.18);
   return;
  }
  if(type==='shot'){this.noise(.1,.28,900);this.tone(250+power*80,90,.18,.22);this.tone(680,380,.13,.05,.025);}if(type==='impact'){this.tone(580,260,.18,.16);this.tone(920,620,.2,.07,.04);this.noise(.16,.07,1800);}if(type==='secured')this.tone(630,780,.14,.1);if(type==='dock'){this.noise(.12,.05,1200);this.tone(340,520,.15,.1);}if(type==='recovered'){this.tone(520,520,.18,.12);this.tone(650,650,.2,.11,.09);this.tone(780,780,.27,.1,.18);}if(type==='miss'||type==='rock'){this.noise(.09,.1,1600);this.tone(430,140,.1,.07);}}
 update(charge,reeling){if(!this.ctx||!this.enabled){this.stopLoops();return;}const c=this.ctx;for(const [key,active,frequency] of [['charge',charge>0,320+charge*420],['reel',reeling,180]]){if(active&&!this[key]){const o=c.createOscillator(),g=c.createGain();o.type=key==='charge'?'sine':'triangle';o.connect(g);g.connect(this.master);g.gain.value=key==='charge'?.025:.018;o.frequency.value=frequency;o.start();this[key]={o,g};}if(active&&this[key])this[key].o.frequency.setTargetAtTime(frequency,c.currentTime,.035);if(!active&&this[key]){const node=this[key];node.g.gain.setTargetAtTime(.0001,c.currentTime,.02);node.o.stop(c.currentTime+.1);this[key]=null;}}}
 stopLoops(){if(!this.ctx)return;for(const key of ['charge','reel'])if(this[key]){try{this[key].o.stop();}catch{}this[key]=null;}}
 setEnabled(value){this.enabled=!!value;if(this.enabled)this.unlock();else this.stopLoops();}
 report(){return{enabled:this.enabled,unlocked:!!this.ctx,events:[...this.events],originalSynthesized:true};}
 captureStream(){this.unlock();if(!this.ctx)return null;if(!this.destination){this.destination=this.ctx.createMediaStreamDestination();this.master.connect(this.destination);}return this.destination.stream;}
}
