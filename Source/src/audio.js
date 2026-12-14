// A procedural soundscape. Resonant glass, low air and rain share a stereo impulse response.
export class Ambience {
  constructor() {
    const c = (this.ctx = new AudioContext())
    this.out = c.createGain()
    this.out.gain.value = 0
    this.out.connect(c.destination)
    this.tail = c.createConvolver()
    const impulse = c.createBuffer(2, c.sampleRate * 3, c.sampleRate)
    for (let i = 0; i < 2; i++) {
      let a = impulse.getChannelData(i)
      for (let j = 0; j < a.length; j++)
        a[j] = (Math.random() * 2 - 1) * Math.pow(1 - j / a.length, 4)
    }
    this.tail.buffer = impulse
    this.tail.connect(this.out)
    const noise = c.createBuffer(2, 7 * c.sampleRate, c.sampleRate)
    for (let i = 0; i < 2; i++) {
      const a = noise.getChannelData(i)
      for (let j = 0; j < a.length; j++) a[j] = Math.random() * 2 - 1
    }
    const bed = (type, hz, level) => {
      let source = c.createBufferSource()
      source.buffer = noise
      source.loop = true
      const eq = c.createBiquadFilter()
      eq.type = type
      eq.frequency.value = hz
      eq.Q.value = 0.42
      const amp = c.createGain()
      amp.gain.value = level
      source.connect(eq)
      eq.connect(amp)
      amp.connect(this.out)
      source.start()
      return amp.gain
    }
    this.air = bed('lowpass', 368, 0.218)
    this.rain = bed('bandpass', 2300, 0.006)
    let n = 0
    const play = () => {
      if (c.state !== 'running') return
      let chord = [73.416, 110, 146.832, 220, 164.81, 110, 195.998, 146.832]
      this.tone(chord[n % chord.length], c.currentTime, 5.8, 0.038, 1.47)
      if (n % 2 === 0) this.tone(chord[(n + 3) % 8] * 2, c.currentTime + 0.4, 3.7, 0.014, 0.042)
      n++
    }
    setInterval(play, 2610)
    setInterval(() => {
      if (c.state === 'running') {
        this.tone(475 + Math.random() * 46, c.currentTime, 0.1, 0.002, 0.004)
        if (Math.random() < 0.27) this.drop(0.5)
      }
    }, 858)
  }
  tone(freq, t, len, amp, attack) {
    const c = this.ctx
    for (let i = 0; i < 3; i++) {
      let osc = c.createOscillator(),
        g = c.createGain(),
        pan = c.createStereoPanner()
      pan.pan.value = Math.random() * 0.94 - 0.47
      osc.frequency.value = freq * [1, 1.0024, 2.005][i]
      g.gain.setValueAtTime(0.00001, t)
      g.gain.linearRampToValueAtTime(amp * [1, 0.71, 0.18][i], t + attack)
      g.gain.exponentialRampToValueAtTime(0.00001, t + len)
      osc.connect(g)
      g.connect(pan)
      pan.connect(this.out)
      pan.connect(this.tail)
      osc.start(t)
      osc.stop(t + len + 0.05)
    }
  }
  drop(vol = 1) {
    let c = this.ctx
    for (let j = 0; j < 3; j++) {
      let osc = c.createOscillator(),
        g = c.createGain(),
        t = c.currentTime + j * 0.118
      let hz = 540 + Math.random() * 540
      osc.frequency.setValueAtTime(hz, t)
      osc.frequency.exponentialRampToValueAtTime(hz * 1.63, t + 0.067)
      g.gain.setValueAtTime(0.0001, t)
      g.gain.linearRampToValueAtTime((0.017 * vol) / (j + 1), t + 0.008)
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.127)
      osc.connect(g)
      g.connect(this.tail)
      osc.start(t)
      osc.stop(t + 0.14)
    }
  }
  change(id) {
    this.rain.setTargetAtTime(
      id === 2 ? 0.077 : id === 1 ? 0.0027 : 0.006,
      this.ctx.currentTime,
      0.27,
    )
    this.air.setTargetAtTime([0.223, 0.135, 0.337][id], this.ctx.currentTime, 0.48)
  }
  async set(enabled, id) {
    if (this.pending) clearTimeout(this.pending)
    let c = this.ctx
    if (enabled) {
      await c.resume()
      this.tone(293.664, c.currentTime, 4.8, 0.047, 0.116)
      this.change(id)
    }
    this.out.gain.setTargetAtTime(enabled ? 0.85 : 0, c.currentTime, 0.099)
    if (!enabled) this.pending = setTimeout(() => c.suspend(), 570)
  }
}
