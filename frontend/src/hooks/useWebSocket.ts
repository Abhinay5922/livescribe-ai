import { useEffect, useRef, useCallback } from 'react';
import { useStore } from '@/lib/store';
import toast from 'react-hot-toast';

const WS_URL = process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:5001';

export const useWebSocket = (sessionId: string | null) => {
  const wsRef = useRef<WebSocket | null>(null);
  const { appendNotesSections, setTranscript, appendTranscript, setIsProcessing } = useStore();

  const connect = useCallback(() => {
    if (!sessionId) return;

    const ws = new WebSocket(`${WS_URL}?sessionId=${sessionId}`);
    wsRef.current = ws;

    ws.onopen = () => {
      console.log('✅ WebSocket connected for session:', sessionId);
    };

    ws.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data);

        switch (message.type) {

          // Processing status update (spinner messages)
          case 'status':
            setIsProcessing(message.status === 'processing', message.message);
            break;

          // New transcript text received — update the full running transcript
          case 'transcript_update':
            if (message.data.fullTranscript) {
              // Always set the FULL transcript (not just append) for accuracy
              setTranscript(message.data.fullTranscript);
            } else if (message.data.newText) {
              appendTranscript(message.data.newText);
            }
            break;

          // Notes generated — append to existing notes
          case 'notes_update':
            const {
              transcript,
              fullTranscript,
              newSections,
              keyPoints,
              keywords,
              summary,
              definitions,
              flashcards,
            } = message.data;

            // Update transcript display
            if (fullTranscript) {
              setTranscript(fullTranscript);
            } else if (transcript) {
              appendTranscript(transcript);
            }

            // Append new notes sections
            if (newSections?.length) {
              appendNotesSections(
                newSections,
                keyPoints || [],
                keywords || [],
                definitions || [],
                flashcards || [],
                summary || ''
              );
            }
            setIsProcessing(false);
            break;

          case 'error':
            toast.error(message.message || 'Processing error');
            setIsProcessing(false);
            break;
        }
      } catch (e) {
        console.error('WebSocket message parse error:', e);
      }
    };

    ws.onerror = (e) => {
      console.warn('WebSocket connection error:', e);
    };

    ws.onclose = () => {
      wsRef.current = null;
      console.log('WebSocket disconnected');
    };
  }, [sessionId, appendNotesSections, setTranscript, appendTranscript, setIsProcessing]);

  useEffect(() => {
    connect();
    return () => {
      wsRef.current?.close();
    };
  }, [connect]);

  return { ws: wsRef.current };
};
