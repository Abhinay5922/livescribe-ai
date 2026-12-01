import { create } from 'zustand';

export interface NoteSection {
  type: 'heading' | 'subheading' | 'bullet' | 'definition' | 'example' | 'important' | 'summary';
  content: string;
  order: number;
}

export interface Definition {
  term: string;
  definition: string;
}

export interface Flashcard {
  question: string;
  answer: string;
}

export interface Notes {
  title: string;
  sections: NoteSection[];
  keyPoints: string[];
  definitions: Definition[];
  keywords: string[];
  summary: string;
  flashcards: Flashcard[];
  isComplete: boolean;
}

// A Lecture is the full JSON file saved on disk
export interface Lecture {
  sessionId: string;
  title: string;
  subject: string;
  language: string;        // audio/speech language (for Whisper)
  notesLanguage: string;   // language the notes should be written in
  status: 'recording' | 'processing' | 'completed';
  duration: number;
  wordCount: number;
  fullTranscript: string;
  notes: Notes;
  createdAt: string;
  updatedAt: string;
}

interface LectureStore {
  currentLecture: Lecture | null;
  currentSessionId: string | null;
  notes: Notes;
  transcript: string;
  isRecording: boolean;
  isProcessing: boolean;
  processingMessage: string;
  theme: 'light' | 'dark';
  activeTab: 'notes' | 'transcript' | 'flashcards' | 'keywords';
  lectures: Lecture[];

  setCurrentLecture: (lecture: Lecture | null) => void;
  setCurrentSessionId: (id: string | null) => void;
  setNotes: (notes: Notes) => void;
  appendNotesSections: (
    sections: NoteSection[],
    keyPoints: string[],
    keywords: string[],
    definitions: Definition[],
    flashcards: Flashcard[],
    summary: string
  ) => void;
  setTranscript: (text: string) => void;
  appendTranscript: (text: string) => void;
  setIsRecording: (v: boolean) => void;
  setIsProcessing: (v: boolean, message?: string) => void;
  setTheme: (t: 'light' | 'dark') => void;
  setActiveTab: (tab: 'notes' | 'transcript' | 'flashcards' | 'keywords') => void;
  setLectures: (lectures: Lecture[]) => void;
  resetSession: () => void;
}

const emptyNotes: Notes = {
  title: '',
  sections: [],
  keyPoints: [],
  definitions: [],
  keywords: [],
  summary: '',
  flashcards: [],
  isComplete: false,
};

export const useStore = create<LectureStore>((set) => ({
  currentLecture: null,
  currentSessionId: null,
  notes: emptyNotes,
  transcript: '',
  isRecording: false,
  isProcessing: false,
  processingMessage: '',
  theme: 'light',
  activeTab: 'notes',
  lectures: [],

  setCurrentLecture: (lecture) => set({ currentLecture: lecture }),
  setCurrentSessionId: (id) => set({ currentSessionId: id }),
  setNotes: (notes) => set({ notes }),

  appendNotesSections: (sections, keyPoints, keywords, definitions, flashcards, summary) =>
    set((state) => ({
      notes: {
        ...state.notes,
        sections: [...state.notes.sections, ...sections],
        keyPoints: [...new Set([...state.notes.keyPoints, ...keyPoints])],
        keywords: [...new Set([...state.notes.keywords, ...keywords])],
        definitions: [...state.notes.definitions, ...definitions],
        flashcards: [...state.notes.flashcards, ...flashcards],
        summary: summary || state.notes.summary,
      },
    })),

  setTranscript: (text) => set({ transcript: text }),
  appendTranscript: (text) =>
    set((state) => ({
      transcript: state.transcript ? state.transcript + ' ' + text : text,
    })),

  setIsRecording: (v) => set({ isRecording: v }),
  setIsProcessing: (v, message = '') => set({ isProcessing: v, processingMessage: message }),
  setTheme: (t) => set({ theme: t }),
  setActiveTab: (tab) => set({ activeTab: tab }),
  setLectures: (lectures) => set({ lectures }),

  resetSession: () =>
    set({
      currentLecture: null,
      currentSessionId: null,
      notes: emptyNotes,
      transcript: '',
      isRecording: false,
    }),
}));
