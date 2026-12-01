'use client';
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useStore } from '@/lib/store';
import { notesApi, lectureApi } from '@/lib/api';
import { useAudioRecorder } from '@/hooks/useAudioRecorder';
import { useWebSocket } from '@/hooks/useWebSocket';
import NotesDisplay from './NotesDisplay';
import FlashcardsView from './FlashcardsView';
import VolumeBar from './VolumeBar';
import toast from 'react-hot-toast';
import {
  HiMicrophone, HiStop, HiArrowDownTray, HiDocumentText,
  HiLightBulb, HiTag, HiBookOpen, HiCheckCircle, HiSparkles,
  HiArrowPath
} from 'react-icons/hi2';
import {
  HiOutlineBookOpen, HiOutlineCalendar, HiOutlineSparkles,
  HiOutlineBookmark, HiOutlineTrash, HiOutlineSparkles as SparklesOutline
} from 'react-icons/hi2';

export default function RecordingStudio() {
  const {
    currentLecture, currentSessionId, notes, transcript,
    isRecording, isProcessing, processingMessage,
    activeTab, setActiveTab, setNotes
  } = useStore();

  const { startRecording, stopRecording, volume } = useAudioRecorder();
  useWebSocket(currentSessionId);

  const [elapsedTime, setElapsedTime] = useState(0);
  const [finalizing, setFinalizing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Recording timer
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (isRecording) {
      timer = setInterval(() => setElapsedTime((t) => t + 1), 1000);
    } else {
      setElapsedTime(0);
    }
    return () => clearInterval(timer);
  }, [isRecording]);

  const formatTime = (s: number) => {
    const m = Math.floor(s / 60).toString().padStart(2, '0');
    const sec = (s % 60).toString().padStart(2, '0');
    return `${m}:${sec}`;
  };

  const handleStopAndFinalize = async () => {
    await stopRecording();
    if (!currentSessionId) return;
    setFinalizing(true);
    try {
      toast.loading('Generating final notes...', { id: 'finalize' });
      const res = await notesApi.finalize(currentSessionId);
      setNotes(res.data.data);
      await lectureApi.update(currentSessionId, { status: 'completed', duration: elapsedTime });
      toast.success('Notes saved!', { id: 'finalize' });
    } catch (err: any) {
      toast.error(err?.response?.data?.error || 'Failed to finalize notes', { id: 'finalize' });
    } finally {
      setFinalizing(false);
    }
  };

  const handleRegenerate = async () => {
    if (!currentSessionId || !transcript) return;
    try {
      toast.loading('Regenerating notes...', { id: 'regen' });
      const res = await notesApi.finalize(currentSessionId);
      setNotes(res.data.data);
      toast.success('Notes regenerated!', { id: 'regen' });
    } catch {
      toast.error('Failed to regenerate', { id: 'regen' });
    }
  };

  const handleExport = async (format: 'pdf' | 'docx' | 'json') => {
    if (!currentSessionId) return;
    try {
      toast.loading(`Exporting ${format.toUpperCase()}...`, { id: 'export' });
      const res =
        format === 'pdf' ? await notesApi.exportPDF(currentSessionId) :
        format === 'docx' ? await notesApi.exportDOCX(currentSessionId) :
        await notesApi.exportJSON(currentSessionId);

      const mimeTypes = {
        pdf: 'application/pdf',
        docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        json: 'application/json',
      };

      const url = URL.createObjectURL(new Blob([res.data], { type: mimeTypes[format] }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `${currentLecture?.title?.replace(/\s+/g, '_') || 'notes'}.${format}`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success(`${format.toUpperCase()} downloaded!`, { id: 'export' });
    } catch {
      toast.error('Export failed', { id: 'export' });
    }
  };

  const filteredSections = searchQuery
    ? notes.sections.filter((s) =>
        s.content.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : notes.sections;

  const tabs = [
    { id: 'notes', label: 'Notes', icon: HiDocumentText, count: notes.sections.length },
    { id: 'transcript', label: 'Transcript', icon: HiBookOpen, count: null },
    { id: 'flashcards', label: 'Flashcards', icon: HiLightBulb, count: notes.flashcards.length },
    { id: 'keywords', label: 'Keywords', icon: HiTag, count: notes.keywords.length },
  ] as const;

  if (!currentLecture) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center border border-dashed border-slate-200 dark:border-slate-800 rounded-3xl p-8 bg-white/20 dark:bg-slate-900/5 min-h-[400px]">
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-indigo-500/10 to-violet-500/10 flex items-center justify-center mb-4 border border-indigo-500/10">
          <HiOutlineBookOpen className="w-8 h-8 text-indigo-500 dark:text-indigo-400" />
        </div>
        <h3 className="text-base font-bold text-slate-800 dark:text-slate-200">No active lecture session</h3>
        <p className="text-xs text-slate-400 dark:text-slate-500 mt-1 max-w-xs text-center leading-relaxed">
          Select an existing session from the history or create a new lecture at the top to start capturing.
        </p>
      </div>
    );
  }

  const isCompleted = currentLecture.status === 'completed';

  return (
    <div className="flex flex-col h-full gap-4 min-h-0">
      {/* Session Header Card */}
      <div className="card p-5 flex items-center justify-between gap-4 flex-wrap relative overflow-hidden bg-white/80 dark:bg-slate-900/70">
        <div className="flex-1 min-w-[240px]">
          <h2 className="font-bold text-base text-slate-950 dark:text-white tracking-tight">{currentLecture.title}</h2>
          <div className="flex items-center gap-2 mt-1.5 flex-wrap">
            <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
              {currentLecture.subject} • {currentLecture.language.toUpperCase()}
            </span>
            {currentLecture.wordCount > 0 && (
              <>
                <span className="text-slate-300 dark:text-slate-700">•</span>
                <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                  {currentLecture.wordCount.toLocaleString()} words
                </span>
              </>
            )}
            <span className="text-slate-300 dark:text-slate-700">•</span>
            <span className={`badge text-[10px] px-2 py-0.5 ${
              currentLecture.status === 'completed'
                ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                : currentLecture.status === 'processing'
                ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20'
                : 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20'
            }`}>
              {currentLecture.status}
            </span>
          </div>
        </div>

        {/* Recording Controls */}
        <div className="flex items-center gap-3 flex-wrap">
          {isRecording && <VolumeBar volume={volume} />}

          {isRecording && (
            <div className="flex items-center gap-2 px-3 py-1.5 bg-rose-500/10 rounded-xl border border-rose-500/20">
              <div className="w-2.5 h-2.5 rounded-full bg-rose-500 recording-pulse" />
              <span className="text-xs font-mono font-bold text-rose-600 dark:text-rose-400">
                {formatTime(elapsedTime)}
              </span>
            </div>
          )}

          {isProcessing && (
            <div className="flex items-center gap-2 text-xs font-semibold text-indigo-600 dark:text-indigo-400 bg-indigo-500/10 px-3 py-1.5 rounded-xl border border-indigo-500/20">
              <div className="w-3.5 h-3.5 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
              <span>{processingMessage || 'Processing...'}</span>
            </div>
          )}

          <div className="flex items-center gap-2">
            {!isRecording ? (
              <button onClick={startRecording} className="btn-primary py-2 px-4 text-xs">
                <HiMicrophone className="w-4 h-4" /> Start Recording
              </button>
            ) : (
              <button onClick={handleStopAndFinalize} disabled={finalizing} className="btn-danger py-2 px-4 text-xs">
                <HiStop className="w-4 h-4 animate-pulse" />
                {finalizing ? 'Saving...' : 'Stop & Save'}
              </button>
            )}
            <button
              onClick={handleRegenerate}
              disabled={isRecording || finalizing || !transcript}
              className="btn-secondary p-2.5 h-[36px] w-[36px] flex items-center justify-center border border-slate-200 dark:border-slate-800"
              title="Regenerate notes from full transcript"
            >
              <HiSparkles className="w-4 h-4 text-slate-500 dark:text-slate-400" />
            </button>
          </div>
        </div>
      </div>

      {/* Export buttons & status */}
      {notes.sections.length > 0 && (
        <div className="flex items-center justify-between gap-3 flex-wrap bg-slate-100/50 dark:bg-slate-900/30 px-3 py-2 rounded-2xl border border-slate-200/40 dark:border-slate-850/30">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mr-1.5">Export</span>
            <button onClick={() => handleExport('pdf')} className="btn-secondary py-1 px-2.5 h-7 text-[11px] rounded-lg border border-slate-200 dark:border-slate-800">
              <HiArrowDownTray className="w-3.5 h-3.5 text-slate-500" /> PDF
            </button>
            <button onClick={() => handleExport('docx')} className="btn-secondary py-1 px-2.5 h-7 text-[11px] rounded-lg border border-slate-200 dark:border-slate-800">
              <HiArrowDownTray className="w-3.5 h-3.5 text-slate-500" /> DOCX
            </button>
            <button onClick={() => handleExport('json')} className="btn-secondary py-1 px-2.5 h-7 text-[11px] rounded-lg border border-slate-200 dark:border-slate-800">
              <HiArrowDownTray className="w-3.5 h-3.5 text-slate-500" /> JSON
            </button>
          </div>
          {notes.isComplete && (
            <span className="badge bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 text-[10px] py-1 px-2.5 flex items-center gap-1">
              <HiCheckCircle className="w-3.5 h-3.5 text-emerald-500" /> Saved to local
            </span>
          )}
        </div>
      )}

      {/* Sliding Capsule Tabs */}
      <div className="flex gap-1 p-1 bg-slate-200/50 dark:bg-slate-900/60 backdrop-blur-md rounded-2xl border border-slate-200/50 dark:border-slate-800/40 w-fit max-w-full overflow-x-auto">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`relative flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-xl transition-all duration-200 focus:outline-none ${
                isActive
                  ? 'text-indigo-600 dark:text-white'
                  : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
              }`}
            >
              {isActive && (
                <motion.div
                  layoutId="activeTabIndicator"
                  className="absolute inset-0 bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200/40 dark:border-slate-700/30 z-0"
                  transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                />
              )}
              <span className="relative z-10 flex items-center gap-1.5 whitespace-nowrap">
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-400 dark:text-slate-500'}`} />
                <span>{tab.label}</span>
                {tab.count !== null && tab.count > 0 && (
                  <span className={`px-1.5 py-0.5 rounded-md text-[9px] font-bold transition-colors ${
                    isActive
                      ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-400'
                      : 'bg-slate-200/80 text-slate-600 dark:bg-slate-800/80 dark:text-slate-400'
                  }`}>
                    {tab.count}
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </div>

      {/* Tab Content Panel */}
      <div className="card flex-1 p-5 overflow-y-auto min-h-0 bg-white/70 dark:bg-slate-950/40 relative z-10">
        {activeTab === 'notes' && (
          <div className="space-y-4">
            {notes.summary && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-4 bg-gradient-to-r from-indigo-500/5 to-violet-500/5 dark:from-indigo-500/10 dark:to-violet-500/10 rounded-2xl border border-indigo-500/10 dark:border-indigo-500/20 shadow-sm"
              >
                <div className="flex items-center gap-2 mb-1.5">
                  <SparklesOutline className="w-4 h-4 text-indigo-500 dark:text-indigo-400 animate-pulse" />
                  <p className="text-xs font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">Lecture Summary</p>
                </div>
                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed font-normal">{notes.summary}</p>
              </motion.div>
            )}
            
            {notes.sections.length > 5 && (
              <div className="relative">
                <input
                  className="input pl-10"
                  placeholder="Search in notes..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">🔍</span>
              </div>
            )}
            
            <NotesDisplay sections={filteredSections} />
          </div>
        )}

        {activeTab === 'transcript' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800/80 pb-3">
              <p className="text-xs text-slate-400 dark:text-slate-500 font-bold uppercase tracking-wider">
                Full Transcript
              </p>
              {transcript && (
                <span className="badge bg-slate-100 dark:bg-slate-900 text-slate-500 dark:text-slate-400 text-[10px] px-2 py-0.5 border border-slate-200 dark:border-slate-800">
                  {transcript.trim().split(/\s+/).length} words
                </span>
              )}
            </div>
            {transcript ? (
              <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-1">
                {transcript.split('\n\n').filter(Boolean).map((para, i) => (
                  <p key={i} className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed font-normal">
                    {para.trim()}
                  </p>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-16 text-slate-400 dark:text-slate-600 border border-dashed border-slate-200 dark:border-slate-800/80 rounded-2xl p-4 bg-slate-50/50 dark:bg-slate-900/5">
                <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-900 flex items-center justify-center mb-3">
                  <HiMicrophone className="w-5 h-5 text-slate-400 dark:text-slate-500" />
                </div>
                <p className="text-xs font-semibold text-slate-600 dark:text-slate-450">Transcript will appear as you speak</p>
                <p className="text-[10px] mt-1 text-slate-400 dark:text-slate-500 text-center">Full word-for-word transcript is processed and stored here</p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'flashcards' && <FlashcardsView flashcards={notes.flashcards} />}

        {activeTab === 'keywords' && (
          <div className="space-y-6">
            <div>
              <p className="text-xs text-slate-450 dark:text-slate-500 mb-3 font-bold uppercase tracking-wider">
                Keywords Extracted
              </p>
              {notes.keywords.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {Array.from(new Set(notes.keywords)).map((kw, i) => (
                    <motion.span
                      key={kw + i}
                      initial={{ opacity: 0, scale: 0.85 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="badge bg-indigo-500/5 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/10 dark:border-indigo-500/20 text-xs py-1 px-3 rounded-xl font-medium"
                    >
                      # {kw}
                    </motion.span>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-10 text-slate-400 dark:text-slate-600 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl p-4">
                  <HiTag className="w-6 h-6 mb-2 text-slate-300 dark:text-slate-700" />
                  <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">Keywords extracted automatically</p>
                </div>
              )}
            </div>

            {notes.definitions.length > 0 && (
              <div className="space-y-3">
                <p className="text-xs text-slate-450 dark:text-slate-500 font-bold uppercase tracking-wider">
                  Important Definitions
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  {notes.definitions.map((def, i) => (
                    <div key={i} className="p-4 rounded-2xl bg-emerald-500/5 dark:bg-emerald-500/10 border border-emerald-500/10 dark:border-emerald-500/20 shadow-sm flex flex-col gap-1.5">
                      <span className="font-bold text-emerald-600 dark:text-emerald-400 text-sm tracking-tight">{def.term}</span>
                      <span className="text-xs text-slate-600 dark:text-slate-350 leading-relaxed font-normal">{def.definition}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
