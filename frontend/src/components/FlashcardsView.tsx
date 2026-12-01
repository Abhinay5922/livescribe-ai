'use client';
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Flashcard } from '@/lib/store';
import { HiChevronLeft, HiChevronRight, HiEye, HiOutlineLightBulb } from 'react-icons/hi2';

interface Props {
  flashcards: Flashcard[];
}

export default function FlashcardsView({ flashcards }: Props) {
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  if (flashcards.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-slate-400 dark:text-slate-600 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl p-4 bg-slate-50/50 dark:bg-slate-900/5">
        <span className="text-4xl mb-3">🃏</span>
        <p className="text-xs font-semibold text-slate-650 dark:text-slate-400">Flashcards will be generated from lecture content</p>
        <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1">Generate complete notes first to get flashcards</p>
      </div>
    );
  }

  const current = flashcards[index];

  return (
    <div className="flex flex-col items-center gap-5 py-4 min-h-0">
      <div className="flex items-center gap-2 bg-indigo-500/5 dark:bg-indigo-500/10 px-3 py-1 rounded-xl border border-indigo-500/10 text-indigo-600 dark:text-indigo-400 text-xs font-bold uppercase tracking-wider">
        <HiOutlineLightBulb className="w-3.5 h-3.5 animate-pulse" />
        <span>Card {index + 1} of {flashcards.length}</span>
      </div>

      {/* 3D Flip Card Container */}
      <div 
        className="w-full max-w-md h-52 perspective-1000 cursor-pointer relative"
        onClick={() => setFlipped(!flipped)}
      >
        <div
          className="w-full h-full relative transition-transform duration-500 ease-out"
          style={{
            transform: flipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
            transformStyle: 'preserve-3d',
          }}
        >
          {/* Front Face (Question) */}
          <div
            className="absolute inset-0 w-full h-full rounded-2xl p-6 flex flex-col items-center justify-center text-center gap-3 border border-slate-200 dark:border-slate-850 bg-white/95 dark:bg-slate-900/90 backdrop-blur-md shadow-md hover:shadow-xl transition-shadow"
            style={{
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
            }}
          >
            <p className="text-[10px] uppercase font-bold tracking-widest text-slate-400 dark:text-slate-500">
              Question
            </p>
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-100 leading-relaxed max-w-xs">
              {current.question}
            </p>
            <p className="text-[10px] text-slate-400 dark:text-slate-500 flex items-center gap-1 mt-1 font-medium">
              <HiEye className="w-3.5 h-3.5 text-indigo-500" /> Click to reveal answer
            </p>
          </div>

          {/* Back Face (Answer) */}
          <div
            className="absolute inset-0 w-full h-full rounded-2xl p-6 flex flex-col items-center justify-center text-center gap-3 border border-indigo-200 dark:border-indigo-950 bg-gradient-to-tr from-indigo-50/95 to-violet-50/95 dark:from-indigo-950/70 dark:to-violet-950/70 backdrop-blur-md shadow-lg"
            style={{
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
              transform: 'rotateY(180deg)',
            }}
          >
            <p className="text-[10px] uppercase font-bold tracking-widest text-indigo-600 dark:text-indigo-400">
              Answer
            </p>
            <p className="text-sm font-semibold text-indigo-950 dark:text-indigo-200 leading-relaxed max-w-xs">
              {current.answer}
            </p>
            <p className="text-[10px] text-indigo-500 dark:text-indigo-400 flex items-center gap-1 mt-1 font-medium">
              <HiEye className="w-3.5 h-3.5" /> Click to see question
            </p>
          </div>
        </div>
      </div>

      {/* Navigation Controls */}
      <div className="flex items-center gap-4">
        <button
          onClick={(e) => {
            e.stopPropagation();
            setIndex((i) => Math.max(0, i - 1));
            setFlipped(false);
          }}
          disabled={index === 0}
          className="btn-secondary p-2 h-9 w-9 flex items-center justify-center border border-slate-200 dark:border-slate-800 rounded-xl"
        >
          <HiChevronLeft className="w-4 h-4 text-slate-500" />
        </button>

        {/* Carousel indicator dots */}
        <div className="flex gap-1.5 max-w-[200px] overflow-x-auto py-1">
          {flashcards.map((_, i) => (
            <button
              key={i}
              onClick={(e) => {
                e.stopPropagation();
                setIndex(i);
                setFlipped(false);
              }}
              className={`h-2 rounded-full transition-all duration-300 focus:outline-none ${
                i === index ? 'bg-indigo-600 dark:bg-indigo-500 w-5' : 'bg-slate-350 dark:bg-slate-700 w-2 hover:bg-slate-450'
              }`}
            />
          ))}
        </div>

        <button
          onClick={(e) => {
            e.stopPropagation();
            setIndex((i) => Math.min(flashcards.length - 1, i + 1));
            setFlipped(false);
          }}
          disabled={index === flashcards.length - 1}
          className="btn-secondary p-2 h-9 w-9 flex items-center justify-center border border-slate-200 dark:border-slate-800 rounded-xl"
        >
          <HiChevronRight className="w-4 h-4 text-slate-500" />
        </button>
      </div>
    </div>
  );
}
