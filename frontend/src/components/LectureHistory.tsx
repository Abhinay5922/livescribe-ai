'use client';
import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { lectureApi } from '@/lib/api';
import { useStore, Lecture } from '@/lib/store';
import toast from 'react-hot-toast';
import { HiOutlineCalendar, HiOutlineBookOpen, HiOutlineArrowPath, HiOutlineTrash } from 'react-icons/hi2';
import { formatDistanceToNow } from 'date-fns';

interface Props {
  onSelect: (lecture: Lecture) => void;
}

export default function LectureHistory({ onSelect }: Props) {
  const { lectures, setLectures, setNotes, setCurrentLecture, currentSessionId, setCurrentSessionId, setTranscript } = useStore();
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');

  const fetchLectures = async () => {
    setLoading(true);
    try {
      const res = await lectureApi.getAll();
      setLectures(res.data.data);
    } catch {
      toast.error('Failed to load lectures');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLectures();
  }, []);

  const handleSelect = (lecture: Lecture) => {
    setCurrentLecture(lecture);
    setCurrentSessionId(lecture.sessionId);
    setNotes(lecture.notes);
    setTranscript(lecture.fullTranscript || '');
    onSelect(lecture);
    toast.success(`Loaded: ${lecture.title}`);
  };

  const handleDelete = async (e: React.MouseEvent, lecture: Lecture) => {
    e.stopPropagation();
    if (!confirm(`Delete "${lecture.title}"? This will permanently remove the file.`)) return;
    try {
      await lectureApi.delete(lecture.sessionId);
      setLectures(lectures.filter((l) => l.sessionId !== lecture.sessionId));
      toast.success('Lecture deleted');
    } catch {
      toast.error('Failed to delete');
    }
  };

  const statusColors: Record<string, string> = {
    recording: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20 dark:border-rose-500/10',
    processing: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20 dark:border-amber-500/10',
    completed: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 dark:border-emerald-500/10',
  };

  const filtered = lectures.filter(
    (l) =>
      l.title.toLowerCase().includes(search.toLowerCase()) ||
      l.subject.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="flex flex-col h-full gap-3">
      {/* Search Header */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <input
            className="input pr-8"
            placeholder="Search lectures..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-xs font-semibold"
            >
              Clear
            </button>
          )}
        </div>
        <button
          onClick={fetchLectures}
          disabled={loading}
          className="btn-secondary p-2.5 h-[38px] w-[38px] flex items-center justify-center border border-slate-200 dark:border-slate-800"
          title="Refresh List"
        >
          <HiOutlineArrowPath className={`w-4 h-4 text-slate-500 dark:text-slate-400 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Loading Skeletons */}
      {loading && (
        <div className="space-y-2 flex-1 overflow-y-auto pr-1">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="card p-3 animate-pulse border-l-4 border-l-transparent bg-white/30 dark:bg-slate-950/20">
              <div className="flex justify-between items-start gap-4">
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-3/4" />
                  <div className="h-3 bg-slate-200 dark:bg-slate-800 rounded w-1/2" />
                </div>
                <div className="h-5 bg-slate-200 dark:bg-slate-800 rounded w-16" />
              </div>
              <div className="flex gap-4 mt-3">
                <div className="h-3 bg-slate-200 dark:bg-slate-800 rounded w-20" />
                <div className="h-3 bg-slate-200 dark:bg-slate-800 rounded w-16" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Empty State */}
      {!loading && filtered.length === 0 && (
        <div className="flex flex-col items-center justify-center h-48 text-slate-400 dark:text-slate-600 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl p-4 bg-white/20 dark:bg-slate-900/10">
          <HiOutlineBookOpen className="w-8 h-8 mb-2.5 text-slate-300 dark:text-slate-700" />
          <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">No lectures found</p>
          <p className="text-[11px] text-slate-400 dark:text-slate-500 text-center mt-0.5">Create a new session to get started</p>
        </div>
      )}

      {/* Lecture Cards List */}
      {!loading && filtered.length > 0 && (
        <div className="space-y-2 overflow-y-auto flex-1 pr-1">
          {filtered.map((lecture, i) => {
            const isActive = currentSessionId === lecture.sessionId;
            return (
              <motion.div
                key={lecture.sessionId}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25, delay: i * 0.03, ease: 'easeOut' }}
                onClick={() => handleSelect(lecture)}
                className={`card p-3.5 cursor-pointer transition-all group border-l-4 relative overflow-hidden ${
                  isActive
                    ? 'border-l-indigo-600 bg-white/90 dark:bg-slate-900/80 border-slate-200 dark:border-slate-800 ring-1 ring-indigo-500/15 dark:ring-indigo-400/10 shadow-md'
                    : 'border-l-transparent bg-white/60 dark:bg-slate-950/40 hover:border-slate-300 dark:hover:border-slate-800'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <p className={`font-semibold text-sm truncate transition-colors ${
                      isActive
                        ? 'text-indigo-600 dark:text-indigo-400'
                        : 'text-slate-900 dark:text-slate-100 group-hover:text-indigo-500 dark:group-hover:text-indigo-400'
                    }`}>
                      {lecture.title}
                    </p>
                    <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5 font-medium">{lecture.subject}</p>
                  </div>
                  <div className="flex items-center gap-1.5 flex-shrink-0 z-10">
                    <span className={`badge text-[10px] px-2 py-0.5 ${statusColors[lecture.status] || statusColors.recording}`}>
                      {lecture.status}
                    </span>
                    <button
                      onClick={(e) => handleDelete(e, lecture)}
                      className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/30 text-slate-400 hover:text-rose-500 transition-all border border-transparent hover:border-rose-100 dark:hover:border-rose-900/50"
                      title="Delete Session"
                    >
                      <HiOutlineTrash className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <div className="flex items-center gap-3 mt-3 text-[11px] text-slate-400 dark:text-slate-500 font-medium">
                  <span className="flex items-center gap-1">
                    <HiOutlineCalendar className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                    {formatDistanceToNow(new Date(lecture.createdAt), { addSuffix: true })}
                  </span>
                  {lecture.wordCount > 0 && (
                    <span>{lecture.wordCount.toLocaleString()} words</span>
                  )}
                  {lecture.notes?.sections?.length > 0 && (
                    <span>{lecture.notes.sections.length} notes</span>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
