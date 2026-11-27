'use client';

import React, { useState } from 'react';
import { Send, Bot, User, Sparkles, Loader2 } from 'lucide-react';
import { useAirwise } from '@/context/AirwiseContext';
import { AskAirwiseMessage } from '@/types/airwise';

const QUICK_QUESTIONS = [
  'Should I go for a run now?',
  'I have to travel to college at 8 AM. What should I do?',
  "My parents don't want to buy an air purifier. What can we do?",
  'When should I open my windows today?',
  'What are the three most important things my family should do today?',
  'Why are you recommending this?',
];

export default function AskAirwisePage() {
  const { profile, airQuality } = useAirwise();
  const [messages, setMessages] = useState<AskAirwiseMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sendQuestion = async (questionText: string) => {
    const trimmed = questionText.trim();
    if (!trimmed || sending) return;

    const userMsg: AskAirwiseMessage = {
      id: `user-${crypto.randomUUID()}`,
      role: 'user',
      content: trimmed,
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setSending(true);
    setError(null);

    try {
      const res = await fetch('/api/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: trimmed,
          profile,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not process your question.');
      }

      const assistantMsg: AskAirwiseMessage = {
        id: `assistant-${crypto.randomUUID()}`,
        role: 'assistant',
        content: data.answer,
        timestamp: new Date().toISOString(),
        mode: data.mode,
        provider: data.provider,
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please retry.');
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendQuestion(input);
  };

  return (
    <div className="space-y-5 max-w-3xl mx-auto">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold text-[#1A2320] tracking-tight">
            Ask Airwise
          </h1>
          <p className="text-xs sm:text-sm text-[#3D5048]">
            Answers grounded in {profile.location.name}&apos;s live Open-Meteo forecast and your
            household profile.
          </p>
        </div>

        {airQuality && (
          <div className="px-3 py-1.5 rounded-full bg-white border border-[#D4E0D7] text-xs text-[#3D5048]">
            Context: PM2.5{' '}
            <span className="font-semibold text-[#1A2320]">
              {airQuality.current.pm2_5 ?? 'N/A'} µg/m³
            </span>
          </div>
        )}
      </div>

      {/* Quick questions */}
      <div className="flex flex-wrap gap-2">
        {QUICK_QUESTIONS.map((q) => (
          <button
            key={q}
            type="button"
            disabled={sending}
            onClick={() => sendQuestion(q)}
            className="px-3 py-1.5 rounded-full bg-white border border-[#D4E0D7] hover:border-[#1A5C40] hover:bg-[#E5F2EB]/60 text-xs text-[#1A2320] text-left transition-colors disabled:opacity-50"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Conversation area */}
      <div className="rounded-2xl bg-white border border-[#D4E0D7] overflow-hidden flex flex-col min-h-[420px]">
        <div className="flex-1 p-5 space-y-4 overflow-y-auto max-h-[55vh]">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-10 space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-[#E5F2EB] text-[#1A5C40] flex items-center justify-center">
                <Sparkles className="w-6 h-6" />
              </div>
              <div className="max-w-md space-y-1.5">
                <p className="text-sm font-semibold text-[#1A2320]">
                  Ask a practical question about today&apos;s air quality
                </p>
                <p className="text-xs text-[#3D5048] leading-relaxed">
                  Airwise uses your location&apos;s hourly forecast, your commute/exercise routine,
                  and our deterministic recommendation engine to give you grounded, actionable advice.
                </p>
              </div>
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {msg.role === 'assistant' && (
                  <div className="w-8 h-8 rounded-xl bg-[#1A5C40] text-white flex items-center justify-center shrink-0 mt-0.5">
                    <Bot className="w-4 h-4" />
                  </div>
                )}

                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'bg-[#1A5C40] text-white'
                      : 'bg-[#F0F4F1] border border-[#D4E0D7] text-[#1A2320]'
                  }`}
                >
                  {msg.content}
                </div>

                {msg.role === 'user' && (
                  <div className="w-8 h-8 rounded-xl bg-[#C8DDD1] text-[#1A5C40] flex items-center justify-center shrink-0 mt-0.5">
                    <User className="w-4 h-4" />
                  </div>
                )}
              </div>
            ))
          )}

          {sending && (
            <div
              className="flex items-center gap-2 text-xs text-[#3D5048]"
              role="status"
              aria-live="polite"
              aria-label="Loading Airwise response"
            >
              <Loader2 className="w-4 h-4 animate-spin text-[#1A5C40]" aria-hidden="true" />
              <span>Checking forecast &amp; household context...</span>
            </div>
          )}

          {error && (
            <div className="p-3 rounded-xl bg-[#FEF7E5] border border-[#E8C47A]/60 text-xs text-[#B84A39]">
              {error}
            </div>
          )}
        </div>

        <form
          onSubmit={handleSubmit}
          className="p-3.5 border-t border-[#D4E0D7] bg-[#F0F4F1] flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about exercise timing, commuting, windows, or indoor air..."
            className="flex-1 px-3.5 py-2.5 rounded-xl bg-white border border-[#D4E0D7] text-sm focus:outline-none focus:ring-2 focus:ring-[#1A5C40]/25 focus:border-[#1A5C40]"
          />
          <button
            type="submit"
            disabled={sending || input.trim().length < 2}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#1A5C40] text-white text-sm font-medium hover:bg-[#134832] disabled:opacity-50 transition-colors"
          >
            <Send className="w-4 h-4" />
            <span className="hidden sm:inline">Ask</span>
          </button>
        </form>
      </div>
    </div>
  );
}
