'use client';
import { motion, AnimatePresence } from 'framer-motion';
import { NoteSection } from '@/lib/store';
import { 
  HiMiniChevronRight, 
  HiMiniBookOpen, 
  HiMiniLightBulb, 
  HiMiniExclamationTriangle, 
  HiMiniSparkles 
} from 'react-icons/hi2';

interface Props {
  sections: NoteSection[];
}

export default function NotesDisplay({ sections }: Props) {
  if (sections.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-slate-400 dark:text-slate-600 border border-dashed border-slate-200 dark:border-slate-800/80 rounded-2xl p-4 bg-slate-50/50 dark:bg-slate-900/5">
        <span className="text-4xl mb-3">📋</span>
        <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">Notes will appear here as you speak</p>
        <p className="text-[10px] text-slate-400 dark:text-slate-505 mt-1">Start recording to generate AI notes in real-time</p>
      </div>
    );
  }

  return (
    <div className="notes-content space-y-2">
      <AnimatePresence initial={false}>
        {sections.map((section, idx) => {
          let contentNode = <span>{section.content}</span>;
          let className = '';

          switch (section.type) {
            case 'heading':
              className = 'text-base md:text-lg font-bold text-indigo-600 dark:text-indigo-400 mt-5 border-b border-slate-100 dark:border-slate-900/80 pb-2 tracking-tight';
              contentNode = <h2>{section.content}</h2>;
              break;
            case 'subheading':
              className = 'text-sm md:text-base font-bold text-slate-800 dark:text-slate-200 mt-4 ml-1 tracking-tight';
              contentNode = <h3>{section.content}</h3>;
              break;
            case 'bullet':
              className = 'bullet';
              contentNode = (
                <>
                  <HiMiniChevronRight className="w-3.5 h-3.5 text-indigo-500 dark:text-indigo-400 mt-0.5 flex-shrink-0" />
                  <span>{section.content}</span>
                </>
              );
              break;
            case 'definition':
              className = 'definition';
              contentNode = (
                <>
                  <HiMiniBookOpen className="w-3.5 h-3.5 text-emerald-500 dark:text-emerald-400 mt-0.5 flex-shrink-0" />
                  <span>{section.content}</span>
                </>
              );
              break;
            case 'example':
              className = 'example';
              contentNode = (
                <>
                  <HiMiniLightBulb className="w-3.5 h-3.5 text-purple-500 dark:text-purple-400 mt-0.5 flex-shrink-0" />
                  <span>{section.content}</span>
                </>
              );
              break;
            case 'important':
              className = 'important';
              contentNode = (
                <>
                  <HiMiniExclamationTriangle className="w-3.5 h-3.5 text-rose-500 dark:text-rose-450 mt-0.5 flex-shrink-0" />
                  <span className="font-semibold">{section.content}</span>
                </>
              );
              break;
            case 'summary':
              className = 'summary';
              contentNode = (
                <>
                  <HiMiniSparkles className="w-3.5 h-3.5 text-indigo-500 dark:text-indigo-450 mt-0.5 mr-1 flex-shrink-0 animate-pulse" />
                  <span>{section.content}</span>
                </>
              );
              break;
            default:
              className = 'text-sm text-slate-700 dark:text-slate-300 ml-4';
          }

          return (
            <motion.div
              key={`${section.type}-${idx}-${section.content.slice(0, 30)}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
              className={`${className} flex gap-2.5 items-start`}
            >
              {contentNode}
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
