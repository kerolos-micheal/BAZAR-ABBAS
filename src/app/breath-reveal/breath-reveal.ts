import { Component, OnDestroy, signal } from '@angular/core';

@Component({
  selector: 'app-breath-reveal',
  standalone: true,
  templateUrl: './breath-reveal.html',
  styleUrl: './breath-reveal.css',
})
export class BreathReveal implements OnDestroy {
  protected readonly revealed = signal(false);
  protected readonly listening = signal(false);
  protected readonly message = signal('');

  private stream?: MediaStream;
  private audioContext?: AudioContext;
  private frameId?: number;
  private loudSince = 0;
  private cooldownUntil = 0;

  protected async startListening(): Promise<void> {
    if (this.listening()) {
      this.stopListening();
      return;
    }

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      this.message.set('Microphone access is not available in this browser.');
      return;
    }

    try {
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      this.audioContext = new AudioContext();
      const source = this.audioContext.createMediaStreamSource(this.stream);
      const analyser = this.audioContext.createAnalyser();
      analyser.fftSize = 1024;
      source.connect(analyser);

      const samples = new Float32Array(analyser.fftSize);
      this.listening.set(true);
      this.message.set('Listening…');

      const detectBreath = () => {
        if (!this.listening()) return;
        analyser.getFloatTimeDomainData(samples);
        let sum = 0;
        for (const sample of samples) sum += sample * sample;
        const volume = Math.sqrt(sum / samples.length);
        const now = performance.now();

        if (volume > 0.055 && now > this.cooldownUntil) {
          if (!this.loudSince) this.loudSince = now;
          if (now - this.loudSince > 220) {
            this.revealed.set(true);
            this.message.set('There it is.');
            this.cooldownUntil = now + 1100;
            this.loudSince = 0;
          }
        } else if (volume <= 0.055) {
          this.loudSince = 0;
        }

        this.frameId = requestAnimationFrame(detectBreath);
      };

      this.frameId = requestAnimationFrame(detectBreath);
    } catch {
      this.message.set('Microphone access was denied. Try again.');
      this.stopListening();
    }
  }

  private stopListening(): void {
    this.listening.set(false);
    if (this.frameId !== undefined) cancelAnimationFrame(this.frameId);
    this.frameId = undefined;
    this.stream?.getTracks().forEach((track) => track.stop());
    this.stream = undefined;
    void this.audioContext?.close();
    this.audioContext = undefined;
    this.message.set('');
  }

  ngOnDestroy(): void {
    this.stopListening();
  }
}
