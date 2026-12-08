export function installAriNativeAudioDoubles() {
  const audios = [], contexts = [], requests = [], revoked = [];
  let serial = 0;
  const bytes = new ArrayBuffer(8);
  const response = () => ({ ok: true, status: 200, headers: { get: () => "audio/mpeg" },
    arrayBuffer: async () => bytes, clone: () => response() });
  const previous = { fetch: global.fetch, create: URL.createObjectURL, revoke: URL.revokeObjectURL, context: window.AudioContext };
  global.fetch = jest.fn(async src => { requests.push(src); return response(); });
  URL.createObjectURL = jest.fn(() => `blob:ari-test-${++serial}`);
  URL.revokeObjectURL = jest.fn(url => revoked.push(url));
  window.AudioContext = jest.fn(function Context() {
    this.state = "suspended";
    this.resume = jest.fn(async () => { this.state = "running"; });
    this.close = jest.fn(async () => { this.state = "closed"; });
    this.decodeAudioData = jest.fn(async () => ({ duration: 1.2 }));
    contexts.push(this);
  });
  jest.spyOn(global, "Audio").mockImplementation(() => {
    const audio = { src: "", currentTime: 0, paused: true, ended: false, error: null, setAttribute: jest.fn(),
      play: jest.fn(function play() { this.paused = false; return Promise.resolve(); }),
      pause: jest.fn(function pause() { this.paused = true; }),
    };
    audios.push(audio);
    return audio;
  });
  return { audios, contexts, requests, revoked, response,
    restore() { global.fetch = previous.fetch; URL.createObjectURL = previous.create; URL.revokeObjectURL = previous.revoke; window.AudioContext = previous.context; },
  };
}
