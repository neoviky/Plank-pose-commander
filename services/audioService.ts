export class AudioService {
  private static instance: AudioService;
  private audioContext: AudioContext | null = null;
  private gainNode: GainNode | null = null;
  private activeSources: Set<AudioBufferSourceNode> = new Set();

  private constructor() {}

  public static getInstance(): AudioService {
    if (!AudioService.instance) {
      AudioService.instance = new AudioService();
    }
    return AudioService.instance;
  }

  public async initialize() {
    if (!this.audioContext) {
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      this.gainNode = this.audioContext.createGain();
      this.gainNode.connect(this.audioContext.destination);
      
      // Resume if suspended (browser policy)
      if (this.audioContext.state === 'suspended') {
        await this.audioContext.resume();
      }
    }
  }

  public async decodeAudioData(base64Data: string): Promise<AudioBuffer> {
    if (!this.audioContext) await this.initialize();
    
    // Decode base64
    const binaryString = atob(base64Data);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }

    // Gemini TTS returns raw PCM (Int16), not a file with headers.
    // We must manually create the AudioBuffer.
    // The model output is 24kHz mono.
    const sampleRate = 24000;
    const numChannels = 1;
    
    // Ensure we have an even number of bytes for Int16Array
    let bufferRef = bytes.buffer;
    if (bytes.byteLength % 2 !== 0) {
        bufferRef = bytes.buffer.slice(0, bytes.byteLength - (bytes.byteLength % 2));
    }

    const int16Data = new Int16Array(bufferRef);
    const frameCount = int16Data.length / numChannels;
    
    const buffer = this.audioContext!.createBuffer(numChannels, frameCount, sampleRate);
    
    for (let channel = 0; channel < numChannels; channel++) {
      const channelData = buffer.getChannelData(channel);
      for (let i = 0; i < frameCount; i++) {
        // Convert Int16 to Float32 (-1.0 to 1.0)
        channelData[i] = int16Data[i * numChannels + channel] / 32768.0;
      }
    }

    return buffer;
  }

  public playBuffer(buffer: AudioBuffer): AudioBufferSourceNode | undefined {
    if (!this.audioContext || !this.gainNode) return;
    
    const source = this.audioContext.createBufferSource();
    source.buffer = buffer;
    source.connect(this.gainNode);
    
    source.onended = () => {
        this.activeSources.delete(source);
    };
    
    this.activeSources.add(source);
    source.start(0);
    return source;
  }

  public stopAll() {
      this.activeSources.forEach(source => {
          try {
              source.stop();
          } catch (e) {
              // Ignore already stopped sources
          }
      });
      this.activeSources.clear();
  }

  public playTone(frequency: number = 800, duration: number = 0.1, type: OscillatorType = 'square') {
    if (!this.audioContext || !this.gainNode) return;

    const osc = this.audioContext.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, this.audioContext.currentTime);
    
    const gain = this.audioContext.createGain();
    gain.gain.setValueAtTime(0.1, this.audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.audioContext.currentTime + duration);

    osc.connect(gain);
    gain.connect(this.audioContext.destination);
    
    osc.start();
    osc.stop(this.audioContext.currentTime + duration);
  }
}