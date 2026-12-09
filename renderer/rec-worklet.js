// BK Audio Player — the Recorder's ear: takes the sound as it comes in and hands it on in pieces of 16-bit
// samples (left and right in turn), with the loudest value of each side for the level meters.
class BkRec extends AudioWorkletProcessor {
  constructor() {
    super();
    this.size = 4096;                              // frames in a piece (about a twelfth of a second)
    this.buf = new Int16Array(this.size * 2); this.n = 0; this.pl = 0; this.pr = 0;
  }
  process(inputs) {
    const inp = inputs[0];
    if (!inp || !inp.length) return true;
    const l = inp[0], r = inp[1] || inp[0];
    for (let i = 0; i < l.length; i++) {
      const a = l[i], b = r[i];
      const aa = a < 0 ? -a : a, bb = b < 0 ? -b : b;
      if (aa > this.pl) this.pl = aa;
      if (bb > this.pr) this.pr = bb;
      this.buf[this.n * 2] = a >= 1 ? 32767 : a <= -1 ? -32768 : Math.round(a * 32767);
      this.buf[this.n * 2 + 1] = b >= 1 ? 32767 : b <= -1 ? -32768 : Math.round(b * 32767);
      if (++this.n === this.size) {
        const out = this.buf.buffer;
        this.port.postMessage({ pcm: out, peak: [this.pl, this.pr] }, [out]);
        this.buf = new Int16Array(this.size * 2); this.n = 0; this.pl = 0; this.pr = 0;
      }
    }
    return true;
  }
}
registerProcessor('bk-rec', BkRec);
