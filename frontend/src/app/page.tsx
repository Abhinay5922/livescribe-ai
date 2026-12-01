'use client';
import { useState } from 'react';
import { motion } from 'framer-motion';
import { useStore, Lecture } from '@/lib/store';
import RecordingStudio from '@/components/RecordingStudio';
import LectureHistory from '@/components/LectureHistory';
import NewLectureModal from '@/components/NewLectureModal';
import UploadAudioModal from '@/components/UploadAudioModal';
import ThemeToggle from '@/components/ThemeToggle';
import { HiPlus, HiArrowUpTray, HiBars3, HiXMark, HiAcademicCap, HiClock } from 'react-icons/hi2';

export default function HomePage() {
  const {
    currentLecture,
    setCurrentLecture,
    setCurrentSessionId,
    setNotes,
    setTranscript,
  } = useStore();

  const [showNewModal, setShowNewModal] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showSidebar, setShowSidebar] = useState(true);

  const handleLectureCreated = (lecture: Lecture, sessionId: string) => {
    setCurrentLecture(lecture);
    setCurrentSessionId(sessionId);
    setNotes({
      title: '',
      sections: [],
      keyPoints: [],
      definitions: [],
      keywords: [],
      summary: '',
      flashcards: [],
      isComplete: false,
    });
    setTranscript('');
  };

  return (
    <div className="relative flex flex-col h-screen overflow-hidden bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-300">
      {/* Ambient background glows */}
      <div className="absolute top-0 right-0 w-[500px] h-[500px] rounded-full mesh-glow-blue pointer-events-none z-0" />
      <div className="absolute bottom-0 left-0 w-[600px] h-[600px] rounded-full mesh-glow-purple pointer-events-none z-0" />

      {/* Header */}
      <header className="relative z-10 flex-shrink-0 bg-white/70 dark:bg-slate-900/60 backdrop-blur-xl border-b border-slate-200/80 dark:border-slate-800/50 px-4 py-3 shadow-sm">
        <div className="max-w-[1600px] mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowSidebar(!showSidebar)}
              className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-all hover:scale-105 active:scale-95 text-slate-600 dark:text-slate-400 border border-transparent hover:border-slate-200 dark:hover:border-slate-700/50"
              aria-label="Toggle sidebar"
            >
              {showSidebar ? <HiXMark className="w-5 h-5" /> : <HiBars3 className="w-5 h-5" />}
            </button>
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-500 to-violet-600 flex items-center justify-center shadow-md shadow-indigo-500/20">
                <HiAcademicCap className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="text-sm font-bold text-slate-950 dark:text-white leading-none tracking-tight">LectureAI</h1>
                <p className="text-[10px] text-slate-400 dark:text-slate-500 font-medium tracking-wide uppercase leading-none mt-1">Smart Notes Generator</p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowUploadModal(true)}
              disabled={!currentLecture}
              className="btn-secondary py-1.5 px-3.5 text-xs hidden sm:flex border border-slate-200/80 dark:border-slate-800"
              title={!currentLecture ? 'Create a session first' : 'Upload audio file'}
            >
              <HiArrowUpTray className="w-4 h-4 text-slate-500" /> Upload Audio
            </button>
            <button onClick={() => setShowNewModal(true)} className="btn-primary py-1.5 px-3.5 text-xs">
              <HiPlus className="w-4 h-4" /> New Lecture
            </button>
            <div className="h-6 w-px bg-slate-200 dark:bg-slate-800 mx-1" />
            <ThemeToggle />
          </div>
        </div>
      </header>

      {/* Body */}
      <div className="relative z-10 flex flex-1 overflow-hidden max-w-[1600px] w-full mx-auto">
        {/* Sidebar */}
        <motion.aside
          initial={false}
          animate={{ width: showSidebar ? 300 : 0, opacity: showSidebar ? 1 : 0 }}
          transition={{ duration: 0.25, ease: 'easeInOut' }}
          className="flex-shrink-0 overflow-hidden border-r border-slate-200/80 dark:border-slate-800/50 bg-white/40 dark:bg-slate-900/20 backdrop-blur-md"
        >
          <div className="w-[300px] h-full flex flex-col p-4">
            <div className="flex items-center gap-2 mb-4 px-1">
              <HiClock className="w-4 h-4 text-indigo-500 dark:text-indigo-400" />
              <h2 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Lecture History</h2>
            </div>
            <div className="flex-1 min-h-0">
              <LectureHistory onSelect={(lecture) => {
                setCurrentLecture(lecture);
                setCurrentSessionId(lecture.sessionId);
              }} />
            </div>
          </div>
        </motion.aside>

        {/* Main */}
        <main className="flex-1 overflow-hidden p-4 md:p-6 flex flex-col min-h-0">
          <RecordingStudio />
        </main>
      </div>

      <NewLectureModal
        isOpen={showNewModal}
        onClose={() => setShowNewModal(false)}
        onCreated={handleLectureCreated}
      />
      <UploadAudioModal
        isOpen={showUploadModal}
        onClose={() => setShowUploadModal(false)}
      />
    </div>
  );
}
