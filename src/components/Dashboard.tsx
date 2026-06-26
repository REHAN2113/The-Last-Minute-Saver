import React, { useState } from 'react';
import { useTasks } from '../context/TaskContext';
import { sortTasksByUrgency, calculateTimeUntilDeadline } from '../lib/taskEngine';
import DoomMeter from './DoomMeter';
import TaskCard from './TaskCard';
import TaskInput from './TaskInput';
import PhotoCapture from './PhotoCapture';
import MorningBriefing from './MorningBriefing';
import VoicePanel from './VoicePanel';
import { Sparkles, Camera, Shield, ShieldAlert, Award, Compass, RefreshCw, Calendar, CheckSquare, ListTodo, Plus, Info, Trash2, HeartHandshake } from 'lucide-react';

export default function Dashboard() {
  const { state, loadDemoData, resetAll, generateBriefing, toggleStep } = useTasks();
  
  const [showAddModal, setShowAddModal] = useState(false);
  const [showVisionModal, setShowVisionModal] = useState(false);
  const [prefilledFromVision, setPrefilledFromVision] = useState<any[]>([]);

  // Sort tasks
  const sortedTasks = sortTasksByUrgency(state.tasks);
  const activeTasks = sortedTasks.filter(t => t.status !== 'completed' && t.status !== 'overdue');
  const completedOrOverdue = sortedTasks.filter(t => t.status === 'completed' || t.status === 'overdue');

  // Gather steps from active tasks as aggregate timeline schedule slots
  const timelineSteps: { taskTitle: string; stepId: string; taskId: string; description: string; est: number; completed: boolean; deadline: string }[] = [];
  activeTasks.forEach(task => {
    task.steps.forEach(step => {
      timelineSteps.push({
        taskTitle: task.title,
        taskId: task.id,
        stepId: step.id,
        description: step.description,
        est: step.estimatedMinutes,
        completed: step.completed,
        deadline: task.deadline
      });
    });
  });

  const handleImportedTasks = (tasks: any[]) => {
    setShowVisionModal(false);
    if (tasks.length > 0) {
      // Prefill task inputs with the first selected item
      setPrefilledFromVision(tasks);
      setShowAddModal(true);
    }
  };

  const popPrefill = () => {
    if (prefilledFromVision.length === 0) return null;
    const item = prefilledFromVision[0];
    return {
      title: item.title,
      category: item.category,
      notes: item.notes
    };
  };

  const prefillItem = popPrefill();

  // App Theme Indicator styling
  let headerDotColor = "bg-emerald-400";
  let backgroundTint = "bg-[#0A0A0F]";
  if (state.currentMode === 'rescue') {
    headerDotColor = "bg-red-500 animate-ping";
    backgroundTint = "bg-gradient-to-b from-red-950/5 via-[#0A0A0F] to-[#0A0A0F]";
  } else if (state.currentMode === 'watch') {
    headerDotColor = "bg-amber-400 animate-pulse";
    backgroundTint = "bg-gradient-to-b from-amber-950/5 via-[#0A0A0F] to-[#0A0A0F]";
  }

  return (
    <div className={`min-h-screen ${backgroundTint} pb-24 text-white relative transition-all duration-500`}>
      
      {/* Dynamic atmospheric grid lines pattern */}
      <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.01)_1.5px,transparent_1.5px),linear-gradient(90deg,rgba(255,255,255,0.01)_1.5px,transparent_1.5px)] bg-[size:32px_32px] pointer-events-none" />

      {/* Main Container */}
      <div className="max-w-6xl mx-auto px-4 py-6 space-y-6 relative z-10">
        
        {/* Header navigation */}
        <header className="flex items-center justify-between border-b border-[#2A2A3A] pb-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-600/10 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
              <Compass className="w-5.5 h-5.5" />
            </div>
            <div>
              <span className="block text-[9px] text-[#22C55E] font-mono font-extrabold tracking-widest uppercase">PROACTIVE AI ASSISTISTANT</span>
              <h1 className="text-lg md:text-xl font-bold font-display tracking-tight">Last-Minute Life Saver</h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Active app-mode indicators */}
            <div className="bg-[#12121A] border border-[#2A2A3A] px-3 py-1.5 rounded-xl hidden md:flex items-center gap-2 text-xs font-mono font-bold uppercase">
              <span className={`w-2 h-2 rounded-full ${headerDotColor}`} />
              <span>{state.currentMode} status active</span>
            </div>

            {/* Quick action tools */}
            <button 
              onClick={loadDemoData}
              className="px-3.5 py-1.5 bg-[#1C1C28] hover:bg-gray-800 text-gray-300 rounded-xl border border-gray-800 text-xs font-semibold cursor-pointer transition"
              title="Loads standard tasks for Instant Judging!"
            >
              Load Demo Plan
            </button>
            <button 
              onClick={resetAll}
              className="p-1.5 bg-[#12121A] border border-red-500/10 hover:border-red-500/30 text-gray-400 hover:text-red-400 rounded-xl transition"
              title="Reset Database"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Morning Briefing card wrapper */}
        <MorningBriefing />

        {/* Big Signature Doom Meter */}
        <DoomMeter />

        {/* Main Section Content blocks Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Column 1 & 2: Main Active Tasks Playbooks list */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ListTodo className="w-4 h-4 text-indigo-400" />
                <h2 className="text-xs font-bold uppercase tracking-widest font-display text-gray-400">ACTIVE RESCUE BOARD</h2>
              </div>
              <span className="text-[10px] text-gray-500 font-mono">Sorted by Escalation Priority</span>
            </div>

            {/* Onboarding block when empty */}
            {state.tasks.length === 0 ? (
              <div className="border border-dashed border-[#2A2A3A] p-10 py-12 text-center rounded-2xl bg-[#12121A]/40 flex flex-col items-center justify-center space-y-4">
                <div className="p-3 bg-indigo-500/10 rounded-full text-indigo-400">
                  <Sparkles className="w-8 h-8 animate-spin" />
                </div>
                <div>
                  <h3 className="text-base font-bold font-display">Let's setup your first rescue playbook!</h3>
                  <p className="text-xs text-gray-400 max-w-sm mt-1 mx-auto">
                    Type a task below or capture your notebook planner checklist to let the AI formulate realistic, padded micro-sprints for success.
                  </p>
                </div>
                <div className="flex gap-2">
                  <button 
                    onClick={() => setShowAddModal(true)}
                    className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-2.5 px-5 rounded-xl text-xs shadow-lg transition"
                  >
                    + Add Single Target
                  </button>
                  <button 
                    onClick={() => setShowVisionModal(true)}
                    className="bg-[#1C1C28] hover:bg-gray-800 text-white font-semibold py-2.5 px-5 rounded-xl text-xs border border-gray-800 transition flex items-center gap-1.5"
                  >
                    <Camera className="w-4 h-4" /> Import From Photo
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {activeTasks.map(task => (
                  <TaskCard key={task.id} task={task} />
                ))}
              </div>
            )}

            {/* Completed historic items list */}
            {completedOrOverdue.length > 0 && (
              <div className="space-y-3 pt-4">
                <h3 className="text-xs font-bold uppercase tracking-widest font-display text-gray-500">History & Archive</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 opacity-60 hover:opacity-100 transition duration-300">
                  {completedOrOverdue.map(task => (
                    <TaskCard key={task.id} task={task} />
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Column 3: Consolidated Timeline Playbook Schedule */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-indigo-400" />
              <h2 className="text-xs font-bold uppercase tracking-widest font-display text-gray-400">OPERATIONAL TIMELINE</h2>
            </div>

            <div className="bg-[#12121A] border border-[#2A2A3A] rounded-2xl p-5 min-h-[320px] max-h-[580px] overflow-y-auto space-y-4">
              <div className="text-[11px] text-gray-400 border-b border-gray-800/80 pb-3 leading-relaxed">
                Here is your composite linear chronological schedule calculated across all active deadline objectives combined.
              </div>

              {timelineSteps.length === 0 ? (
                <div className="text-center py-12 text-gray-500 flex flex-col items-center justify-center space-y-2">
                  <Award className="w-8 h-8 text-gray-600" />
                  <p className="text-xs font-mono">No steps scheduled yet.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {timelineSteps.map((step, idx) => {
                    const diffMins = calculateTimeUntilDeadline(step.deadline);
                    const isTaskEmergency = diffMins < 120;
                    
                    return (
                      <div 
                        key={step.stepId}
                        onClick={() => toggleStep(step.taskId, step.stepId)}
                        className={`group p-3 rounded-xl border cursor-pointer transition flex items-start gap-2.5 ${
                          step.completed 
                            ? 'bg-emerald-950/10 border-emerald-500/10 text-gray-400' 
                            : isTaskEmergency 
                            ? 'border-red-500/20 bg-red-500/5 hover:border-red-500/40 text-white' 
                            : 'bg-[#1C1C28]/50 border-gray-800 hover:border-gray-700 text-white'
                        }`}
                      >
                        <div className="mt-0.5 shrink-0">
                          <CheckSquare className={`w-3.5 h-3.5 transition ${
                            step.completed 
                              ? 'text-emerald-400' 
                              : isTaskEmergency 
                              ? 'text-red-400' 
                              : 'text-gray-500 group-hover:text-indigo-400'
                          }`} />
                        </div>
                        <div className="text-xs flex-1">
                          <span className={`block font-mono text-[8px] uppercase font-bold tracking-wider mb-0.5 ${
                            step.completed ? 'text-gray-500' : isTaskEmergency ? 'text-red-400' : 'text-indigo-400'
                          }`}>
                            {step.taskTitle}
                          </span>
                          <p className={`${step.completed ? 'line-through text-gray-500' : 'text-white'}`}>{step.description}</p>
                          <span className="text-[9px] text-gray-500 font-mono inline-block mt-0.5">{step.est} mins allocation</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Motivational Contract / DNA alert card */}
            <div className="bg-[#12121A] border border-[#2A2A3A] rounded-2xl p-5 space-y-3">
              <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-400 font-display uppercase tracking-wider">
                <HeartHandshake className="w-4 h-4" />
                Your Procrastination Index
              </div>
              <p className="text-xs text-gray-400 leading-relaxed">
                Based on active schedules, your current risk factor is <strong className="text-white">{state.userPatterns.tendencyScore}%</strong>. AI predicts higher vulnerability during {state.userPatterns.underestimatesDesignWork ? "design / formatting" : "research or writing"} phases. Break complex concepts into 15m steps to counteract.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Floating Panel Trigger Actions Bar */}
      <div className="fixed bottom-6 left-6 flex items-center gap-2.5 z-40">
        <button
          onClick={() => { setPrefilledFromVision([]); setShowAddModal(true); }}
          className="bg-indigo-600 hover:bg-indigo-500 text-white py-3 px-6 rounded-full font-bold text-xs tracking-wider uppercase flex items-center gap-1.5 shadow-2xl border-2 border-indigo-400/20 active:scale-95 transition cursor-pointer"
          id="btn-trigger-add-modal"
        >
          <Plus className="w-4 h-4" />
          Add Deadline Target
        </button>

        <button
          onClick={() => setShowVisionModal(true)}
          className="bg-[#1C1C28] hover:bg-gray-800 border-2 border-gray-800 text-indigo-400 hover:text-indigo-300 p-3 rounded-full shadow-2xl active:scale-95 transition cursor-pointer"
          title="Extract checklist from handwriting scan"
          id="btn-trigger-vision-modal"
        >
          <Camera className="w-5.5 h-5.5" />
        </button>
      </div>

      {/* Floating conversational coach voice panel */}
      <VoicePanel />

      {/* MODALS DRAWERS */}

      {/* Task Creation Modal overlay */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50">
          <div className="w-full max-w-lg">
            <TaskInput 
              onClose={() => { setShowAddModal(false); setPrefilledFromVision([]); }} 
              initialTitle={prefillItem?.title || ""}
              initialCategory={prefillItem?.category as any || "assignment"}
              initialNotes={prefillItem?.notes || ""}
            />
          </div>
        </div>
      )}

      {/* Vision Upload Modal overlay */}
      {showVisionModal && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50">
          <div className="w-full max-w-md">
            <PhotoCapture 
              onImport={handleImportedTasks}
              onClose={() => setShowVisionModal(false)}
            />
          </div>
        </div>
      )}
    </div>
  );
}
