export class AudioGuide {
  constructor() {
    this.audio = new Audio();
    this.audio.preload = 'none';
    this.isPlaying = false;
    this.enabled = false;

    this.audio.addEventListener('play', () => {
      this.isPlaying = true;
    });
    this.audio.addEventListener('ended', () => {
      this.isPlaying = false;
    });
    this.audio.addEventListener('pause', () => {
      this.isPlaying = false;
    });
    this.audio.addEventListener('error', () => {
      this.isPlaying = false;
    });
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
    if (!this.enabled) {
      this.stop();
    }
  }

  async playFile(audioFile) {
    this.stop();
    if (!this.enabled || !audioFile) return;
    this.audio.src = audioFile;
    try {
      await this.audio.play();
    } catch {
      // Keine Audiodatei vorhanden oder Autoplay blockiert: still nichts abspielen
      this.isPlaying = false;
    }
  }

  async playStation(station) {
    if (!station?.audioFile) {
      this.stop();
      return;
    }
    await this.playFile(station.audioFile);
  }

  stop() {
    try {
      this.audio.pause();
      if (this.audio.src) {
        this.audio.removeAttribute('src');
        this.audio.load();
      }
    } catch {
      // Ignorieren
    }
    this.isPlaying = false;
  }
}
