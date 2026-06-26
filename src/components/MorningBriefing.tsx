import React, { useEffect, useState } from 'react';
import { useTasks } from '../context/TaskContext';
import { Sparkles, X, Volume2, ShieldAlert, Zap, Compass, CheckCircle } from 'lucide-react';

export default function MorningBriefing() {
  const { state, morningBriefing, isLoadingBriefing, generateBriefing, dismissBriefing } = useTasks();
  const [isPlaying, setIsPlaying] = useState(false);

  // Auto trigger briefing generation if tasks exist and we don't have today's yet
  useEffect(() => {
    const todayStr = new Date().toLocaleDateString();
    if (state.tasks.length > 0 && !morningBriefing && state.lastMorningBriefing !== todayStr) {
      generateBriefing();
    }
  }, [state.tasks, morningBriefing, state.lastMorningBriefing]);

  const handleSpeech = () => {
    if (!morningBriefing) return;

    if (isPlaying) {
      try {
        if (typeof window !== 'undefined' && window.speechSynthesis) {
          window.speechSynthesis.cancel();
        }
      } catch (e) {}
      setIsPlaying(false);
      return;
    }

    try {
      const textToSpeak = `Good morning. Here is your LifeSaver AI morning briefing. Today's most critical objective is ${morningBriefing.urgentTask}. The primary danger is that ${morningBriefing.riskReason}. Your highly tactical game plan is: ${morningBriefing.gamePlan}. Stay focused. Let's finish on time.`;
      
      const utterance = new SpeechSynthesisUtterance(textToSpeak);
      utterance.onend = () => setIsPlaying(false);
      utterance.onerror = () => setIsPlaying(false);
      
      setIsPlaying(true);
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.speak(utterance);
      } else {
        setIsPlaying(false);
      }
    } catch (e) {
      console.error("Speech Synthesis unsupported or blocked", e);
      setIsPlaying(false);
    }
  };

  // Keep speaker states cleaned up if unmounted
  useEffect(() => {
    return () => {
      try {
        if (typeof window !== 'undefined' && window.speechSynthesis) {
          window.speechSynthesis.cancel();
        }
      } catch (e) {}
    };
  }, []);

  if (state.tasks.length === 0) return null;

  if (isLoadingBriefing) {
    return (
      <div className="bg-[#12121A] border border-[#2A2A3A] p-6 rounded-2xl flex flex-col items-center justify-center text-center space-y-3 animate-pulse">
        <Sparkles className="w-5 h-5 text-indigo-400 animate-spin" />
        <span className="text-xs text-gray-400 font-mono uppercase tracking-widest">Assembling daily threat forecast & playbook...</span>
      </div>
    );
  }

  if (!morningBriefing) {
    const todayStr = new Date().toLocaleDateString();
    const briefingShownToday = state.lastMorningBriefing === todayStr;
    
    // Provide explicit button to regenerate/show briefing
    if (briefingShownToday) {
      return (
        <div className="flex justify-between items-center bg-[#12121A]/40 border border-[#2A2A3A] p-3 px-4 rounded-xl text-xs text-gray-400">
          <div className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-400" />
            <span>You reviewed today's LifeSaver morning strategic report.</span>
          </div>
          <button 
            onClick={generateBriefing}
            className="text-indigo-400 hover:text-indigo-300 font-bold font-mono text-[10px] uppercase"
          >
            Refresh Briefing
          </button>
        </div>
      );
    }
    return null;
  }

  return (
    <div className="bg-gradient-to-r from-indigo-950/20 via-[#12121A] to-indigo-950/10 border border-indigo-500/20 rounded-2xl p-5 relative overflow-hidden shadow-2xl" id="morning-briefing-card">
      <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500/5 rounded-full blur-2xl pointer-events-none" />

      {/* Dismiss button */}
      <button 
        onClick={dismissBriefing}
        className="absolute top-4 right-4 p-1.5 bg-[#1C1C28] hover:bg-gray-800 text-gray-400 rounded-lg transition"
        title="Dismiss Briefing"
        id="btn-dismiss-morning-briefing"
      >
        <X className="w-3.5 h-3.5" />
      </button>

      {/* Header */}
      <div className="flex items-center gap-2 mb-4">
        <Sparkles className="w-5 h-5 text-indigo-400" />
        <h2 className="text-sm font-bold uppercase tracking-wider font-display text-white">Morning Rescue Strategy Briefing</h2>
        <span className="text-[10px] text-gray-500 font-mono ml-1">{new Date().toLocaleDateString()}</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
        {/* Urgent objective */}
        <div className="bg-[#1C1C28]/60 p-3.5 rounded-xl border border-gray-800">
          <div className="flex items-center gap-1.5 text-red-400 font-bold uppercase tracking-wider mb-1.5 font-mono text-[10px]">
            <Zap className="w-3.5 h-3.5" />
            TODAY'S PRIORITY
          </div>
          <p className="text-white font-bold leading-snug">{morningBriefing.urgentTask}</p>
        </div>

        {/* Procrastination block warning */}
        <div className="bg-[#1C1C28]/60 p-3.5 rounded-xl border border-gray-800">
          <div className="flex items-center gap-1.5 text-amber-400 font-bold uppercase tracking-wider mb-1.5 font-mono text-[10px]">
            <ShieldAlert className="w-3.5 h-3.5" />
            SLIPPAGE WARNING
          </div>
          <p className="text-gray-300 leading-snug">{morningBriefing.riskReason}</p>
        </div>

        {/* Operational game plan */}
        <div className="bg-[#1C1C28]/60 p-3.5 rounded-xl border border-gray-800">
          <div className="flex items-center gap-1.5 text-indigo-400 font-bold uppercase tracking-wider mb-1.5 font-mono text-[10px]">
            <Compass className="w-3.5 h-3.5" />
            GAME PLAN
          </div>
          <p className="text-gray-300 leading-relaxed text-[11px]">{morningBriefing.gamePlan}</p>
        </div>
      </div>

      {/* Voice reader controls / Action triggers */}
      <div className="flex items-center justify-between border-t border-gray-800/60 mt-4 pt-3 text-xs">
        <span className="text-gray-500 font-mono tracking-wide">
          Coach Engine: Gemini 3.5 Active
        </span>

        <button
          onClick={handleSpeech}
          className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition duration-200 cursor-pointer ${
            isPlaying 
              ? 'bg-red-500/10 border border-red-500/30 text-red-400' 
              : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-md'
          }`}
          id="btn-trigger-speech"
        >
          <Volume2 className="w-3.5 h-3.5" />
          {isPlaying ? "Stop Speaking" : "Listen Playbook Voice"}
        </button>
      </div>
    </div>
  );
}
