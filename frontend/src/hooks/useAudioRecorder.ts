import { useRef, useCallback, useState } from 'react';
import { transcriptApi } from '@/lib/api';
import { useStore } from '@/lib/store';
import toast from 'react-hot-toast';

/**
 * SOLUTION TO WHISPER "invalid media file" ERROR:
 *
 * MediaRecorder produces fragmented WebM — only the first chunk has the file header.
 * Sending any single chunk to Whisper fails because it's not a complete audio file.
 *
 * FIX: We convert raw PCM samples to a proper WAV file manually using AudioContext.
 * WAV is always a self-contained, valid file. Whisper handles it perfectly.
 *
 * Flow:
 * 1. Get mic stream
 * 2. Use ScriptProcessor to collect raw PCM samples
 * 3. Every 30 seconds, package samples into a valid WAV blob
 * 4. Upload WAV blob → Whisper transcribes it perfectly
 */

const SAMPLE_RATE = 16000;          // 16kHz — optimal for Whisper
const SEGMENT_SECONDS = 30;         // Process every 30 seconds
const BUFFER_SIZE = 4096;           // ScriptProcessor buffer size

/** Convert raw PCM Float32 samples to a proper WAV Blob */
function float32ToWav(samples: Float32Array, sampleRate: number): Blob {
  const numSamples = samples.length;
  const bytesPerSample = 2; // 16-bit PCM
  const buffer = new ArrayBuffer(44 + numSamples * bytesPerSample);
  const view = new DataView(buffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };

  // RIFF header
  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + numSamples * bytesPerSample, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);          // PCM chunk size
  view.setUint16(20, 1, true);           // PCM format
  view.setUint16(22, 1, true);           // Mono
  view.setUint32(24, sampleRate, true);  // Sample rate
  view.setUint32(28, sampleRate * bytesPerSample, true); // Byte rate
  view.setUint16(32, bytesPerSample, true);
  view.setUint16(34, 16, true);          // Bits per sample
  writeStr(36, 'data');
  view.setUint32(40, numSamples * bytesPerSample, true);

  // Convert Float32 [-1, 1] → Int16
  const offset = 44;
  for (let i = 0; i < numSamples; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset + i * bytesPerSample, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
  }

  return new Blob([buffer], { type: 'audio/wav' });
}

export const useAudioRecorder = () => {
  const audioCtxRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animRef = useRef<number | null>(null);
  const samplesRef = useRef<Float32Array[]>([]);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const isActiveRef = useRef(false);
  const segmentIndexRef = useRef(0);

  const [volume, setVolume] = useState(0);
  const { currentSessionId, setIsRecording } = useStore();

  // ── Volume visualizer ──────────────────────────────────────────────────────
  const startVolumeMonitor = (analyser: AnalyserNode) => {
    const data = new Uint8Array(analyser.frequencyBinCount);
    const tick = () => {
      analyser.getByteFrequencyData(data);
      const avg = data.reduce((a, b) => a + b, 0) / data.length;
      setVolume(Math.min(100, avg * 2.5));
      animRef.current = requestAnimationFrame(tick);
    };
    tick();
  };

  // ── Build WAV and upload ──────────────────────────────────────────────────
  const flushAndUpload = useCallback(async (label: string) => {
    if (!currentSessionId) return;
    const chunks = samplesRef.current.splice(0); // grab all and clear
    if (chunks.length === 0) return;

    // Combine all sample chunks into one Float32Array
    const totalLength = chunks.reduce((n, c) => n + c.length, 0);
    const combined = new Float32Array(totalLength);
    let offset = 0;
    for (const chunk of chunks) {
      combined.set(chunk, offset);
      offset += chunk.length;
    }

    const durationSecs = combined.length / SAMPLE_RATE;
    console.log(`[${label}] Building WAV: ${durationSecs.toFixed(1)}s of audio (${combined.length} samples)`);

    if (durationSecs < 0.5) {
      console.log(`[${label}] Too short, skipping`);
      return;
    }

    const wavBlob = float32ToWav(combined, SAMPLE_RATE);
    console.log(`[${label}] WAV size: ${(wavBlob.size / 1024).toFixed(1)}KB — uploading...`);

    const fd = new FormData();
    fd.append('audio', wavBlob, `segment-${label}.wav`);
    fd.append('sessionId', currentSessionId);

    try {
      const res = await transcriptApi.uploadChunk(fd);
      console.log(`[${label}] Upload success`);
    } catch (err: any) {
      const msg = err?.response?.data?.error || err.message || 'Upload failed';
      console.error(`[${label}] Upload error:`, msg);
      toast.error(`Audio processing error: ${msg}`, { id: 'upload-err' });
    }
  }, [currentSessionId]);

  // ── Start recording ────────────────────────────────────────────────────────
  const startRecording = useCallback(async () => {
    if (!currentSessionId) {
      toast.error('Please create a lecture session first');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, channelCount: 1 },
      });
      streamRef.current = stream;

      // Create AudioContext at 16kHz for best Whisper performance
      const audioCtx = new AudioContext({ sampleRate: SAMPLE_RATE });
      audioCtxRef.current = audioCtx;

      const source = audioCtx.createMediaStreamSource(stream);
      sourceRef.current = source;

      // Analyser for volume visualizer
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      analyserRef.current = analyser;
      startVolumeMonitor(analyser);

      // ScriptProcessor to collect raw PCM samples
      // @ts-ignore — createScriptProcessor is deprecated but still works in all browsers
      const processor = audioCtx.createScriptProcessor(BUFFER_SIZE, 1, 1);
      processorRef.current = processor;

      processor.onaudioprocess = (e) => {
        if (!isActiveRef.current) return;
        // Copy the input buffer (it gets reused after this event)
        const input = e.inputBuffer.getChannelData(0);
        samplesRef.current.push(new Float32Array(input));
      };

      // Connect: source → analyser → processor → destination
      analyser.connect(processor);
      processor.connect(audioCtx.destination);

      isActiveRef.current = true;
      segmentIndexRef.current = 1;

      // Upload accumulated samples every SEGMENT_SECONDS
      const scheduleNext = () => {
        timerRef.current = setTimeout(async () => {
          if (!isActiveRef.current) return;
          await flushAndUpload(`seg${segmentIndexRef.current++}`);
          if (isActiveRef.current) scheduleNext(); // schedule next only if still recording
        }, SEGMENT_SECONDS * 1000);
      };
      scheduleNext();

      setIsRecording(true);
      toast.success('🎙️ Recording started — speak clearly');

    } catch (err: any) {
      const msg =
        err.name === 'NotAllowedError' ? 'Microphone access denied — allow it in browser settings' :
        err.name === 'NotFoundError' ? 'No microphone found — please connect one' :
        'Could not start recording: ' + err.message;
      toast.error(msg);
    }
  }, [currentSessionId, flushAndUpload, setIsRecording]);

  // ── Stop recording ─────────────────────────────────────────────────────────
  const stopRecording = useCallback(async () => {
    isActiveRef.current = false;

    // Clear segment timer
    if (timerRef.current) { clearTimeout(timerRef.current); timerRef.current = null; }

    // Stop volume animation
    if (animRef.current) { cancelAnimationFrame(animRef.current); animRef.current = null; }

    // Disconnect audio nodes
    try {
      processorRef.current?.disconnect();
      sourceRef.current?.disconnect();
      analyserRef.current?.disconnect();
    } catch {}

    // Send whatever samples remain (final segment)
    await flushAndUpload(`seg${segmentIndexRef.current}-final`);

    // Close audio context and mic stream
    await audioCtxRef.current?.close().catch(() => {});
    streamRef.current?.getTracks().forEach(t => t.stop());

    // Cleanup refs
    audioCtxRef.current = null;
    streamRef.current = null;
    processorRef.current = null;
    sourceRef.current = null;
    analyserRef.current = null;
    samplesRef.current = [];

    setIsRecording(false);
    setVolume(0);
    console.log('Recording stopped and final segment uploaded');
  }, [flushAndUpload, setIsRecording]);

  return { startRecording, stopRecording, volume };
};
