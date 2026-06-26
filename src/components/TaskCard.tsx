import React, { useState, useEffect } from 'react';
import { Task, TaskStep } from '../types';
import { useTasks } from '../context/TaskContext';
import { calculateTimeUntilDeadline, calculateDoomScore } from '../lib/taskEngine';
import { CheckCircle2, Clock, PlayCircle, Trash2, ShieldAlert, ChevronDown, ChevronUp, Star, Lock } from 'lucide-react';

interface TaskCardProps {
  task: Task;
  key?: string;
}

export default function TaskCard({ task }: TaskCardProps) {
  const { toggleStep, deleteTask, startRescueSprint } = useTasks();
  const [expanded, setExpanded] = useState(task.mode === 'rescue');
  const [timeStr, setTimeStr] = useState('');

  // Update countdown display every 10 seconds
  useEffect(() => {
    const updateCountdown = () => {
      if (task.status === "completed") {
        setTimeStr("Conquered! 🎉");
        return;
      }

      const diffMins = calculateTimeUntilDeadline(task.deadline);
      if (diffMins === 0) {
        setTimeStr("OVERDUE 💀");
        return;
      }

      const days = Math.floor(diffMins / 1440);
      const hours = Math.floor((diffMins % 1440) / 60);
      const mins = diffMins % 60;

      if (days > 0) {
        setTimeStr(`${days}d ${hours}h left`);
      } else if (hours > 0) {
        setTimeStr(`${hours}h ${mins}m left`);
      } else {
        setTimeStr(`${mins}m remaining! 🚨`);
      }
    };

    updateCountdown();
    const timer = setInterval(updateCountdown, 10000);
    return () => clearInterval(timer);
  }, [task.deadline, task.status]);

  const doomVal = calculateDoomScore(task);

  // Styling based on active mode
  let modeColors = {
    border: "border-l-emerald-500",
    text: "text-emerald-400",
    bg: "bg-emerald-500/10",
    badge: "bg-emerald-500/10 border-emerald-500/20 text-emerald-400",
    dot: "bg-emerald-400",
    glow: ""
  };

  if (task.mode === 'rescue') {
    modeColors = {
      border: "border-l-red-500",
      text: "text-red-400",
      bg: "bg-red-500/10",
      badge: "bg-red-500/10 border-red-500/20 text-red-400 animate-pulse",
      dot: "bg-red-500 animate-ping",
      glow: "shadow-[inset_0_0_12px_rgba(239,68,68,0.15)] bg-red-950/5"
    };
  } else if (task.mode === 'watch') {
    modeColors = {
      border: "border-l-amber-500",
      text: "text-amber-400",
      bg: "bg-amber-500/10",
      badge: "bg-amber-500/10 border-amber-500/20 text-amber-400",
      dot: "bg-amber-400",
      glow: "bg-amber-950/5"
    };
  }

  // If status is completed
  if (task.status === "completed") {
    modeColors = {
      border: "border-l-gray-600",
      text: "text-gray-400",
      bg: "bg-gray-800/10",
      badge: "bg-gray-800/20 border-gray-700 text-gray-400",
      dot: "bg-gray-500",
      glow: ""
    };
  }

  const completionPct = task.steps.length > 0
    ? Math.round((task.steps.filter(s => s.completed).length / task.steps.length) * 100)
    : 0;

  return (
    <div 
      className={`bg-[#12121A] hover:bg-[#151520] border border-[#2A2A3A] hover:border-gray-700 border-l-4 ${modeColors.border} rounded-2xl p-5 transition-all duration-300 ${modeColors.glow} relative flex flex-col space-y-4 shadow-xl`}
      id={`task-card-${task.id}`}
    >
      {/* Top Section */}
      <div className="flex items-start justify-between gap-2">
        <div>
          <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-semibold tracking-wider uppercase border border-solid ${modeColors.badge} mb-2.5`}>
            <span className={`w-1.5 h-1.5 rounded-full ${modeColors.dot}`} />
            {task.status === 'completed' ? 'CONQUERED' : `${task.mode} Mode`}
          </span>
          <h3 className={`text-base font-bold font-display leading-snug text-white ${task.status === 'completed' ? 'line-through text-gray-400' : ''}`}>
            {task.title}
          </h3>
          <p className="text-gray-400 text-xs mt-1 line-clamp-2 leading-relaxed">
            {task.description || "No supplemental details provided."}
          </p>
        </div>

        {/* Action icons */}
        <div className="flex items-center gap-1 text-gray-400">
          <button 
            onClick={() => deleteTask(task.id)}
            className="p-1.5 hover:bg-gray-800 rounded-lg hover:text-red-400 transition"
            title="Delete task"
            id={`btn-delete-${task.id}`}
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Countdown and Doom Indicator */}
      <div className="grid grid-cols-2 gap-4 border-y border-[#2A2A3A] py-3 text-xs">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-gray-400" />
          <div>
            <span className="block text-[10px] text-gray-400 uppercase tracking-widest font-mono">DEADLINE</span>
            <span className={`font-mono font-bold ${task.status === "completed" ? "text-emerald-400" : (task.mode === "rescue" ? "text-red-400" : "text-white")}`}>
              {timeStr}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 text-gray-400" />
          <div>
            <span className="block text-[10px] text-gray-400 uppercase tracking-widest font-mono">DOOM LEVEL</span>
            <span className="font-mono font-bold text-white">
              {task.status === "completed" ? "0%" : `${doomVal}%`}
            </span>
          </div>
        </div>
      </div>

      {/* Commitment contract if any */}
      {task.commitmentContract && task.status !== 'completed' && (
        <div className="bg-red-950/30 border border-red-500/10 p-2.5 rounded-xl text-[11px] text-red-300/90 flex items-start gap-1.5">
          <Lock className="w-3.5 h-3.5 mt-0.5 text-red-400 shrink-0" />
          <span><strong className="text-white">CONTRACT:</strong> {task.commitmentContract}</span>
        </div>
      )}

      {/* AI Advice snippet banner */}
      {task.aiNotes && task.status !== "completed" && (
        <div className="bg-[#1C1C28] p-2.5 rounded-xl text-[11px] border border-gray-800 text-gray-300">
          <span className="text-amber-400/90 font-semibold font-mono uppercase tracking-wider block text-[9px] mb-0.5">LifeSaver AI Forecast</span>
          "{task.aiNotes}"
        </div>
      )}

      {/* Progress metrics and show steps button */}
      <div>
        <div className="flex justify-between items-center text-xs mb-1.5 text-gray-400">
          <span className="font-mono">Progress: {completionPct}%</span>
          <span className="font-mono">{task.steps.filter(s => s.completed).length}/{task.steps.length} Steps</span>
        </div>
        {/* Progress bar */}
        <div className="h-1.5 bg-[#1C1C28] rounded-full overflow-hidden">
          <div 
            className={`h-full ${task.status === 'completed' ? 'bg-emerald-500' : 'bg-indigo-500'} transition-all duration-300`}
            style={{ width: `${completionPct}%` }}
          />
        </div>
      </div>

      {/* Toggle steps expansion */}
      <button 
        onClick={() => setExpanded(!expanded)}
        className="flex items-center justify-center gap-1.5 text-xs text-gray-400 hover:text-white pt-1 transition"
        id={`btn-toggle-steps-${task.id}`}
      >
        <span>{expanded ? "Hide Playbook Steps" : `View Playbook (${task.steps.length} steps)`}</span>
        {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
      </button>

      {/* Steps List */}
      {expanded && (
        <div className="space-y-2 pt-1 border-t border-[#1C1C28] max-h-60 overflow-y-auto pr-1">
          {task.steps.map((step) => (
            <div 
              key={step.id} 
              onClick={() => toggleStep(task.id, step.id)}
              className={`flex items-start gap-2.5 p-2 rounded-xl border text-xs cursor-pointer select-none transition ${
                step.completed 
                  ? 'bg-emerald-950/10 border-emerald-500/10 hover:border-emerald-500/20 text-gray-400' 
                  : 'bg-[#1C1C28]/60 border-gray-800 hover:border-gray-700 text-white'
              }`}
            >
              <div className="mt-0.5 shrink-0">
                <div className={`w-4 h-4 rounded-md border flex items-center justify-center transition-all ${
                  step.completed 
                    ? 'bg-emerald-500 border-emerald-400 text-[#0A0A0F]' 
                    : 'border-gray-600 hover:border-gray-400'
                }`}>
                  {step.completed && <CheckCircle2 className="w-3.5 h-3.5 stroke-[3]" />}
                </div>
              </div>
              <div className="flex-1">
                <p className={`${step.completed ? 'line-through text-gray-400' : ''}`}>{step.description}</p>
                <span className="text-[10px] text-gray-400 font-mono inline-block mt-0.5">{step.estimatedMinutes} min</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Action Play Sprint button - only render when active or rescue mode tasks triggers */}
      {task.status !== 'completed' && task.status !== 'overdue' && task.mode === 'rescue' && (
        <button
          onClick={() => startRescueSprint(task.id)}
          className="w-full bg-red-600 hover:bg-red-500 text-white py-2.5 rounded-xl font-semibold text-xs flex items-center justify-center gap-2 shadow-lg transition active:scale-98"
          id={`btn-sprint-${task.id}`}
        >
          <PlayCircle className="w-4 h-4" />
          INITIATE EMERGENCY SPRINT!
        </button>
      )}
    </div>
  );
}
