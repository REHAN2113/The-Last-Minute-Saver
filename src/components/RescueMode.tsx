import React, { useState, useEffect } from 'react';
import { useTasks } from '../context/TaskContext';
import { calculateTimeUntilDeadline } from '../lib/taskEngine';
import { Play, Pause, AlertOctagon, HelpCircle, Check, Sparkles, RefreshCw } from 'lucide-react';

export default function RescueMode() {
  const { state, activeRescueTaskId, toggleStep, updateTask, cancelRescueSprint } = useTasks();
  
  const task = state.tasks.find(t => t.id === activeRescueTaskId);

  // Sprint Timer states (15 minutes index)
  const [timeLeft, setTimeLeft] = useState(15 * 60);
  const [timerActive, setTimerActive] = useState(false);
  const [sprintIndex, setSprintIndex] = useState(0);

  // Generated Sprint Guide states
  const [sprintInstruction, setSprintInstruction] = useState('');
  const [warningLabel, setWarningLabel] = useState('LOCK YOUR DOOR. SHUT OFF SOCIAL MEDIA SELECTED.');
  const [loadingSprint, setLoadingSprint] = useState(false);

  // Time left until total deadline countdown
  const [deadlineMinutesLeft, setDeadlineMinutesLeft] = useState(0);

  useEffect(() => {
    if (!task) return;
    
    const updateDeadlineMins = () => {
      const remainingDefMins = calculateTimeUntilDeadline(task.deadline);
      setDeadlineMinutesLeft(remainingDefMins);
    };

    updateDeadlineMins();
    const interval = setInterval(updateDeadlineMins, 10000);
    return () => clearInterval(interval);
  }, [task]);

  // Retrieve AI Instructions for the micro sprint
  const fetchSprintData = async () => {
    if (!task) return;
    setLoadingSprint(true);
    try {
      const res = await fetch('/api/gemini/rescue-sprint', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          taskTitle: task.title,
          remainingTime: deadlineMinutesLeft || 120,
          stepCount: task.steps.length,
          currentSprintIndex: sprintIndex
        })
      });

      if (!res.ok) throw new Error();
      const content = await res.json();
      setSprintInstruction(content.sprintDescription);
      setWarningLabel(content.warningText);
    } catch {
      // Fallback local calculations
      const currentStep = task.steps[sprintIndex] || task.steps[0];
      setSprintInstruction(`Focus purely on: "${currentStep ? currentStep.description : task.title}". No secondary tabs, produce raw draft now!`);
      setWarningLabel("WARNING: Zero tolerance. Your countdown has officially started.");
    } finally {
      setLoadingSprint(false);
    }
  };

  useEffect(() => {
    if (task) {
      fetchSprintData();
    }
  }, [activeRescueTaskId, sprintIndex]);

  // Sprint timer countdown
  useEffect(() => {
    let interval: any = null;
    if (timerActive && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft(prev => prev - 1);
        if (timeLeft <= 1) {
          triggerChime();
        }
      }, 1000);
    } else if (timeLeft === 0) {
      setTimerActive(false);
    }
    return () => clearInterval(interval);
  }, [timerActive, timeLeft]);

  const triggerChime = () => {
    // Generate soft synthesizer beep utilizing browser Web Audio API
    try {
      const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContext) return;
      const ctx = new AudioContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.type = "sine";
      // Escalated beep pitch
      osc.frequency.setValueAtTime(880, ctx.currentTime); 
      gain.gain.setValueAtTime(0.4, ctx.currentTime);

      osc.start();
      osc.stop(ctx.currentTime + 1.2);
    } catch (e) {
      console.warn("Web Audio API blocked or unsupported");
    }
  };

  if (!task) return null;

  // Format countdown string
  const formatTimer = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const handleStepDone = (stepId: string) => {
    toggleStep(task.id, stepId);
    // Auto increment sprint index if there are more steps
    if (sprintIndex < task.steps.length - 1) {
      setSprintIndex(prev => prev + 1);
      setTimeLeft(15 * 60);
      setTimerActive(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-[#0A0A0F] z-50 overflow-y-auto flex items-center justify-center p-4" id="lifesaver-rescue-screen-overlay">
      {/* Background urgent glow pulse */}
      <div className="absolute inset-0 bg-red-950/20 shadow-[inset_0_0_120px_rgba(239,68,68,0.2)] pointer-events-none animate-pulse" />

      <div className="w-full max-w-2xl bg-[#12121A] border-2 border-red-500 rounded-3xl p-6 md:p-8 shadow-2xl relative z-10 flex flex-col space-y-6">
        
        {/* Banner with warning */}
        <div className="flex items-center justify-between border-b border-[#2A2A3A] pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-red-500/10 text-red-500 rounded-2xl animate-bounce">
              <AlertOctagon className="w-6 h-6" />
            </div>
            <div>
              <span className="block text-[9px] text-red-500 font-mono font-bold tracking-widest uppercase">ACTIVE RESCUE MANEUVER</span>
              <h2 className="text-lg md:text-xl font-bold font-display text-white">Emergency Intervention</h2>
            </div>
          </div>
          <button 
            onClick={cancelRescueSprint}
            className="text-xs bg-[#1C1C28] hover:bg-gray-800 text-gray-400 font-mono px-3.5 py-1.5 rounded-xl border border-gray-800 transition"
            id="btn-dismiss-rescue-intervention"
          >
            Suspend Core
          </button>
        </div>

        {/* Task description */}
        <div className="space-y-1.5">
          <span className="text-[10px] text-gray-400 font-mono tracking-wider uppercase">COLLAPSED DEADLINE TARGET</span>
          <h3 className="text-base font-bold text-white leading-snug">{task.title}</h3>
          <p className="text-xs text-gray-400">{task.description || "Uninterrupted focus is mandatory to complete this job."}</p>
        </div>

        {/* Total remaining target countdown */}
        <div className="grid grid-cols-2 gap-4 bg-[#1C1C28]/60 border border-gray-800/80 rounded-2xl p-4 text-center">
          <div>
            <span className="block text-[10px] text-gray-400 font-mono uppercase tracking-wider mb-0.5">DEADLINE BREACH IN</span>
            <span className="text-xl font-bold font-mono text-red-400">{deadlineMinutesLeft} MINS</span>
          </div>
          <div>
            <span className="block text-[10px] text-gray-400 font-mono uppercase tracking-wider mb-0.5">CURRENT PROGRESS</span>
            <span className="text-xl font-bold font-mono text-white">
              {task.steps.filter(s => s.completed).length}/{task.steps.length} STEPS
            </span>
          </div>
        </div>

        {/* Sprint Timer widget */}
        <div className="bg-[#1C1C28] border border-red-500/10 rounded-2xl p-6 flex flex-col items-center justify-center text-center relative overflow-hidden">
          <div className="absolute top-2 right-2 flex gap-1">
            <button 
              onClick={fetchSprintData}
              disabled={loadingSprint}
              className="p-1 text-gray-400 hover:text-white hover:bg-[#12121A] rounded transition"
              title="Regenerate Sprint Focus"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>

          <span className="text-[10px] text-amber-400 font-mono tracking-widest uppercase mb-1">
            ⏱️ 15-MINUTE DURATION SPRINT
          </span>
          
          <div className="text-5xl font-mono font-bold text-white tracking-tight my-2">
            {formatTimer(timeLeft)}
          </div>

          {/* Action timer controls */}
          <div className="flex gap-2.5 mt-2.5">
            <button
              onClick={() => setTimerActive(!timerActive)}
              className={`px-6 py-2 rounded-xl text-xs font-bold tracking-wide transition flex items-center gap-1.5 ${
                timerActive 
                  ? 'bg-amber-600 hover:bg-amber-500 text-white' 
                  : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg'
              }`}
            >
              {timerActive ? (
                <>
                  <Pause className="w-3.5 h-3.5" /> Pause Timer
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" /> Initiate Timer
                </>
              )}
            </button>
            <button
              onClick={() => setTimeLeft(15 * 60)}
              className="bg-[#12121A] hover:bg-[#1A1A26] border border-gray-800 text-gray-300 px-4 py-2 rounded-xl text-xs font-medium transition"
            >
              Reset 15m
            </button>
          </div>
        </div>

        {/* AI Sprint Tactical Instructions */}
        <div className="bg-[#1C1C28]/80 border border-red-500/20 p-5 rounded-2xl relative">
          <div className="absolute top-3.5 right-3.5 flex items-center gap-1 px-2.5 py-0.5 bg-red-500/10 border border-red-500/20 rounded-full text-[10px] font-mono font-semibold text-red-400">
            <Sparkles className="w-3 h-3 animate-spin" />
            CRITICAL AI RECOMMENDATION
          </div>
          
          <div className="space-y-2 mt-2">
            <p className="text-gray-400 text-xs font-mono tracking-widest uppercase">TACTICAL FOCUS</p>
            {loadingSprint ? (
              <div className="flex items-center gap-2 text-xs text-gray-500 p-2">
                <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
                Recalculating absolute priority steps...
              </div>
            ) : (
              <p className="text-white font-medium text-xs leading-relaxed md:text-sm">
                "{sprintInstruction}"
              </p>
            )}
            <div className="text-[10.5px] font-bold text-red-400/90 font-mono mt-2 italic flex items-center gap-1">
              <span>⚠️</span>
              <span className="uppercase">{warningLabel}</span>
            </div>
          </div>
        </div>

        {/* Steps checklists explicitly targeted */}
        <div className="space-y-2.5">
          <span className="text-[10px] text-gray-400 font-mono tracking-wider uppercase block">PLAYBOOK PROGRESS TARGETS</span>
          <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
            {task.steps.map((step, idx) => (
              <div 
                key={step.id}
                className={`p-3 rounded-xl border flex items-center justify-between gap-3 text-xs text-left ${
                  step.completed 
                    ? 'bg-emerald-950/10 border-emerald-500/10 text-gray-400' 
                    : idx === sprintIndex 
                    ? 'border-red-500/30 bg-red-500/5 text-white' 
                    : 'border-gray-800 bg-[#12121A] text-gray-300'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className={`w-5 h-5 rounded-full flex items-center justify-center font-mono font-bold text-[10px] shrink-0 border ${
                    step.completed 
                      ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' 
                      : 'bg-[#1C1C28] border-gray-700 text-gray-400'
                  }`}>
                    {idx + 1}
                  </span>
                  <div>
                    <span className={`${step.completed ? 'line-through text-gray-500' : ''}`}>{step.description}</span>
                    <span className="text-[9px] text-gray-500 font-mono block mt-0.5">{step.estimatedMinutes} mins allocated</span>
                  </div>
                </div>

                {!step.completed && (
                  <button
                    onClick={() => handleStepDone(step.id)}
                    className="p-1.5 bg-indigo-600 hover:bg-indigo-500 rounded-lg text-white font-bold transition flex items-center gap-1 cursor-pointer hover:scale-105 active:scale-95"
                    title="Mark finished"
                  >
                    <Check className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
