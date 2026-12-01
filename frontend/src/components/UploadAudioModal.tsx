'use client';
import { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { transcriptApi, notesApi } from '@/lib/api';
import { useStore } from '@/lib/store';
import toast from 'react-hot-toast';
import { HiXMark, HiArrowUpTray, HiMusicalNote } from 'react-icons/hi2';

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

export default function UploadAudioModal({ isOpen, onClose }: Props) {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const { currentSessionId, setNotes } = useStore();

  const handleUpload = async () => {
    if (!file || !currentSessionId) {
      toast.error('Please select a file and create a lecture session first');
      return;
    }

    setLoading(true);
    setProgress('Uploading audio...');

    try {
      const formData = new FormData();
      formData.append('audio', file, file.name);
      formData.append('sessionId', currentSessionId);

      setProgress('Transcribing with Whisper AI...');
      await transcriptApi.uploadChunk(formData);

      setProgress('Generating final notes...');
      const res = await notesApi.finalize(currentSessionId);
      setNotes(res.data.data);

      toast.success('Audio processed and notes saved!');
      onClose();
    } catch (err: any) {
      toast.error(err?.response?.data?.error || 'Upload failed. Please try again.');
    } finally {
      setLoading(false);
      setProgress('');
      setFile(null);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const f = e.dataTransfer.files[0];
    if (f) setFile(f);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }} 
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-slate-950/40 backdrop-blur-md"
            onClick={!loading ? onClose : undefined}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            className="relative card w-full max-w-md p-6 bg-white/90 dark:bg-slate-900/80 backdrop-blur-xl border border-white/40 dark:border-slate-800/40 rounded-2xl shadow-2xl z-10"
          >
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="text-base font-bold text-slate-950 dark:text-white tracking-tight">Upload Lecture Audio</h2>
                <p className="text-[11px] text-slate-400 dark:text-slate-500 font-medium">Notes will generate automatically in the background</p>
              </div>
              {!loading && (
                <button 
                  onClick={onClose} 
                  className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-450 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-350 transition-colors border border-transparent hover:border-slate-200 dark:hover:border-slate-750"
                >
                  <HiXMark className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Drop zone */}
            <div
              onDrop={handleDrop}
              onDragOver={(e) => e.preventDefault()}
              onClick={() => !loading && fileRef.current?.click()}
              className={`border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all duration-300 ${
                file
                  ? 'border-indigo-400 bg-indigo-500/5 dark:bg-indigo-500/10'
                  : 'border-slate-250 dark:border-slate-800 hover:border-indigo-400/80 hover:bg-slate-50 dark:hover:bg-slate-900/20'
              }`}
            >
              <input
                ref={fileRef}
                type="file"
                accept="audio/*,video/mp4"
                className="hidden"
                disabled={loading}
                onChange={(e) => setFile(e.target.files?.[0] || null)}
              />
              {file ? (
                <div className="flex flex-col items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 flex items-center justify-center border border-indigo-500/10">
                    <HiMusicalNote className="w-6 h-6 text-indigo-500 dark:text-indigo-400" />
                  </div>
                  <p className="font-semibold text-slate-850 dark:text-slate-200 text-sm max-w-xs truncate">{file.name}</p>
                  <p className="badge bg-indigo-500/10 text-indigo-650 dark:text-indigo-400 border-indigo-500/20 text-[10px] py-0.5 px-2">
                    {(file.size / 1024 / 1024).toFixed(2)} MB
                  </p>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-900 flex items-center justify-center border border-slate-205 dark:border-slate-800/80">
                    <HiArrowUpTray className="w-5 h-5 text-slate-500" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-700 dark:text-slate-350">Drop audio file or click to browse</p>
                    <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1 max-w-xs mx-auto">Supports MP3, MP4, WAV, M4A, OGG, WEBM (up to 25MB)</p>
                  </div>
                </div>
              )}
            </div>

            {loading && progress && (
              <div className="mt-4 flex items-center gap-3 p-3.5 bg-indigo-500/5 dark:bg-indigo-500/10 rounded-2xl border border-indigo-500/10">
                <div className="w-4 h-4 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin flex-shrink-0" />
                <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">{progress}</p>
              </div>
            )}

            <div className="flex gap-3 mt-5">
              <button disabled={loading} onClick={onClose} className="btn-secondary flex-1 text-xs">
                Cancel
              </button>
              <button disabled={!file || loading} onClick={handleUpload} className="btn-primary flex-1 text-xs">
                {loading ? 'Processing...' : '🚀 Process Audio'}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
