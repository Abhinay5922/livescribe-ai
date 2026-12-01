'use client';
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { lectureApi } from '@/lib/api';
import { useStore, Lecture } from '@/lib/store';
import toast from 'react-hot-toast';
import { HiXMark } from 'react-icons/hi2';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onCreated: (lecture: Lecture, sessionId: string) => void;
}

const LANGUAGES = [
  { code: 'en', label: '🇺🇸 English' },
  { code: 'es', label: '🇪🇸 Spanish' },
  { code: 'fr', label: '🇫🇷 French' },
  { code: 'de', label: '🇩🇪 German' },
  { code: 'ar', label: '🇸🇦 Arabic' },
  { code: 'zh', label: '🇨🇳 Chinese' },
  { code: 'hi', label: '🇮🇳 Hindi' },
  { code: 'ur', label: '🇵🇰 Urdu' },
  { code: 'pt', label: '🇧🇷 Portuguese' },
  { code: 'it', label: '🇮🇹 Italian' },
  { code: 'ja', label: '🇯🇵 Japanese' },
  { code: 'ko', label: '🇰🇷 Korean' },
  { code: 'ru', label: '🇷🇺 Russian' },
  { code: 'tr', label: '🇹🇷 Turkish' },
  { code: 'auto', label: '🔍 Auto-detect' },
];

const NOTES_LANGUAGES = [
  { code: 'en', label: '🇺🇸 English' },
  { code: 'es', label: '🇪🇸 Spanish' },
  { code: 'fr', label: '🇫🇷 French' },
  { code: 'de', label: '🇩🇪 German' },
  { code: 'ar', label: '🇸🇦 Arabic' },
  { code: 'zh', label: '🇨🇳 Chinese' },
  { code: 'hi', label: '🇮🇳 Hindi' },
  { code: 'ur', label: '🇵🇰 Urdu' },
  { code: 'pt', label: '🇧🇷 Portuguese' },
  { code: 'it', label: '🇮🇹 Italian' },
  { code: 'ja', label: '🇯🇵 Japanese' },
  { code: 'ko', label: '🇰🇷 Korean' },
  { code: 'ru', label: '🇷🇺 Russian' },
  { code: 'tr', label: '🇹🇷 Turkish' },
];

export default function NewLectureModal({ isOpen, onClose, onCreated }: Props) {
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('');
  const [language, setLanguage] = useState('en');
  const [notesLanguage, setNotesLanguage] = useState('en');
  const [loading, setLoading] = useState(false);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) { toast.error('Please enter a lecture title'); return; }

    setLoading(true);
    try {
      const res = await lectureApi.create({ title: title.trim(), subject: subject.trim() || 'General', language, notesLanguage });
      onCreated(res.data.data, res.data.sessionId);
      toast.success('Lecture session created!');
      setTitle(''); setSubject(''); setLanguage('en'); setNotesLanguage('en');
      onClose();
    } catch (err: any) {
      toast.error(err?.response?.data?.error || 'Failed to create lecture');
    } finally {
      setLoading(false);
    }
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
            onClick={onClose}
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
                <h2 className="text-base font-bold text-slate-950 dark:text-white tracking-tight">New Lecture Session</h2>
                <p className="text-[11px] text-slate-400 dark:text-slate-500 font-medium">Create a session to begin real-time notes capture</p>
              </div>
              <button 
                onClick={onClose} 
                className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-450 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-350 transition-colors border border-transparent hover:border-slate-200 dark:hover:border-slate-750"
              >
                <HiXMark className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5 px-0.5">
                  Lecture Title <span className="text-rose-500">*</span>
                </label>
                <input
                  className="input"
                  placeholder="e.g., Introduction to Machine Learning"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  autoFocus
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5 px-0.5">
                  Subject
                </label>
                <input
                  className="input"
                  placeholder="e.g., Computer Science, Physics..."
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5 px-0.5">
                  Lecture Language <span className="text-slate-400 font-normal normal-case">(audio)</span>
                </label>
                <select
                  className="input appearance-none bg-no-repeat"
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  style={{
                    backgroundImage: `url("data:image/svg+xml;utf8,<svg fill='gray' height='24' viewBox='0 0 24 24' width='24' xmlns='http://www.w3.org/2000/svg'><path d='M7 10l5 5 5-5z'/><path d='M0 0h24v24H0z' fill='none'/></svg>")`,
                    backgroundPosition: 'right 12px center',
                    backgroundSize: '18px'
                  }}
                >
                  {LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code} className="dark:bg-slate-900">{l.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5 px-0.5">
                  Notes Language <span className="text-indigo-500 font-normal normal-case">(AI writes notes in this language)</span>
                </label>
                <select
                  className="input appearance-none bg-no-repeat border-indigo-200 dark:border-indigo-900/50 focus:ring-indigo-500"
                  value={notesLanguage}
                  onChange={(e) => setNotesLanguage(e.target.value)}
                  style={{
                    backgroundImage: `url("data:image/svg+xml;utf8,<svg fill='gray' height='24' viewBox='0 0 24 24' width='24' xmlns='http://www.w3.org/2000/svg'><path d='M7 10l5 5 5-5z'/><path d='M0 0h24v24H0z' fill='none'/></svg>")`,
                    backgroundPosition: 'right 12px center',
                    backgroundSize: '18px'
                  }}
                >
                  {NOTES_LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code} className="dark:bg-slate-900">{l.label}</option>
                  ))}
                </select>
                {notesLanguage !== language && language !== 'auto' && (
                  <p className="text-[10px] text-indigo-500 dark:text-indigo-400 mt-1 px-0.5 font-medium">
                    ✨ Lecture will be in {LANGUAGES.find(l => l.code === language)?.label.split(' ')[1]}, notes in {NOTES_LANGUAGES.find(l => l.code === notesLanguage)?.label.split(' ')[1]}
                  </p>
                )}
              </div>
              <div className="flex gap-3 pt-3">
                <button type="button" onClick={onClose} className="btn-secondary flex-1 text-xs">
                  Cancel
                </button>
                <button type="submit" disabled={loading} className="btn-primary flex-1 text-xs">
                  {loading ? 'Creating...' : '🎙️ Create & Record'}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
