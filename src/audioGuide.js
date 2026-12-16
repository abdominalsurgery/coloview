const EN_AUDIO_MAP = {
  './audio/tour_intro.mp3': './audio/en/tour_intro.mp3',
  './audio/station_1_rektumkarzinom.mp3': './audio/en/station_1_rectal_carcinoma.mp3',
  './audio/station_1_gesund.mp3': './audio/en/station_1_normal_mucosa.mp3',
  './audio/station_2_divertikel.mp3': './audio/en/station_2_diverticula.mp3',
  './audio/station_3_hyperplastisch.mp3': './audio/en/station_3_hyperplastic_polyp.mp3',
  './audio/station_7_polypenrasen.mp3': './audio/en/station_7_polyp_carpet.mp3',
  './audio/station_4_gestielt.mp3': './audio/en/station_4_pedunculated_polyp.mp3',
  './audio/station_5_karzinom.mp3': './audio/en/station_5_colon_carcinoma.mp3',
  './audio/station_8_stenosekarzinom.mp3': './audio/en/station_8_stenosing_carcinoma.mp3',
  './audio/station_6_ileum.mp3': './audio/en/station_6_terminal_ileum.mp3'
};

export function resolveAudioFileForLang(audioFile, lang = 'de') {
  if (!audioFile) return null;
  if (lang === 'en') {
    return EN_AUDIO_MAP[audioFile] || audioFile.replace('./audio/', './audio/en/');
  }
  return audioFile;
}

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

  async playFile(audioFile, lang = 'de') {
    this.stop();
    const resolved = resolveAudioFileForLang(audioFile, lang);
    if (!this.enabled || !resolved) return;
    this.audio.src = resolved;
    try {
      await this.audio.play();
    } catch {
      // Keine Audiodatei vorhanden oder Autoplay blockiert: still nichts abspielen
      this.isPlaying = false;
    }
  }

  async playIntro(lang = 'de') {
    await this.playFile('./audio/tour_intro.mp3', lang);
  }

  async playStation(station, lang = 'de') {
    if (!station?.audioFile) {
      this.stop();
      return;
    }
    await this.playFile(station.audioFile, lang);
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
