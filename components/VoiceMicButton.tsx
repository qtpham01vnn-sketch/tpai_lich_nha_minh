'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Mic, MicOff } from 'lucide-react';

export function VoiceMicButton({
  onResult,
}: {
  onResult: (spokenText: string) => void;
}) {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const recRef = useRef<any>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const SpeechRec =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRec) setSupported(true);
    return () => {
      try {
        recRef.current?.stop();
      } catch {}
    };
  }, []);

  if (!supported) return null;

  function toggleListen() {
    if (listening) {
      try {
        recRef.current?.stop();
      } catch {}
      setListening(false);
      return;
    }

    const SpeechRec =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) return;

    const rec = new SpeechRec();
    rec.lang = 'vi-VN';
    rec.interimResults = false;
    rec.maxAlternatives = 1;

    rec.onstart = () => setListening(true);
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    rec.onresult = (event: any) => {
      const transcript = event?.results?.[0]?.[0]?.transcript;
      if (transcript) onResult(transcript.trim());
    };

    recRef.current = rec;
    try {
      rec.start();
    } catch {
      setListening(false);
    }
  }

  return (
    <button
      type="button"
      onClick={toggleListen}
      title="Bấm để nói tiếng Việt"
      className={`touch-btn shrink-0 inline-flex items-center gap-1.5 rounded-2xl border px-3.5 py-2 text-base font-semibold transition ${
        listening
          ? 'border-[#9B1C1C] bg-[#FEE2E2] text-[#9B1C1C] animate-pulse'
          : 'border-[#E6D5BE] bg-[#FFF8EC] text-[#9B1C1C] hover:bg-[#F7ECDA]'
      }`}
    >
      {listening ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
      <span>{listening ? 'Đang nghe...' : 'Nói'}</span>
    </button>
  );
}
