import React, { useState } from 'react';
import { useTasks } from '../context/TaskContext';
import { TaskCategory } from '../types';
import { Sparkles, Calendar, Clock, Lock, Plus, X } from 'lucide-react';

interface TaskInputProps {
  onClose?: () => void;
  initialTitle?: string;
  initialCategory?: TaskCategory;
  initialNotes?: string;
}

export default function TaskInput({ onClose, initialTitle = "", initialCategory = "assignment", initialNotes = "" }: TaskInputProps) {
  const { addTask } = useTasks();
  
  const [title, setTitle] = useState(initialTitle);
  const [category, setCategory] = useState<TaskCategory>(initialCategory);
  const [description, setDescription] = useState(initialNotes);
  const [commitmentContract, setCommitmentContract] = useState('');
  
  // Create solid defaults
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(12, 0, 0, 0);
  
  const [date, setDate] = useState(tomorrow.toISOString().split('T')[0]);
  const [time, setTime] = useState('12:00');
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setErrorMsg("Please specify a task title.");
      return;
    }

    setIsSubmitting(true);
    setErrorMsg('');

    try {
      // Assemble final deadline
      const finalDeadline = new Date(`${date}T${time}:00`).toISOString();
      await addTask(title, category, finalDeadline, description, commitmentContract || undefined);
      if (onClose) onClose();
    } catch (err: any) {
      setErrorMsg("Failed to setup task schedule. Check connection.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-[#12121A] border border-[#2A2A3A] rounded-2xl p-6 shadow-2xl relative" id="task-creation-card">
      {onClose && (
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 bg-[#1C1C28] hover:bg-gray-800 text-gray-400 hover:text-white rounded-lg transition"
          id="btn-close-task-modal"
        >
          <X className="w-4 h-4" />
        </button>
      )}

      <div className="flex items-center gap-2 mb-5">
        <Sparkles className="w-5 h-5 text-indigo-400" />
        <h2 className="text-lg font-bold font-display text-white">Commit a New Deadline</h2>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4 text-xs">
        {errorMsg && (
          <div className="bg-red-950/20 border border-red-500/20 text-red-400 p-3 rounded-xl">
            {errorMsg}
          </div>
        )}

        {/* Task Title */}
        <div>
          <label className="block text-gray-400 font-semibold uppercase tracking-wider mb-1">TASK OR END-GOAL</label>
          <input 
            type="text" 
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Design Pitch Deck, Complete Biology Lab Submit..."
            className="w-full bg-[#1C1C28] border border-gray-800 focus:border-indigo-500 rounded-xl p-3 text-white outline-none transition text-sm"
            required
            id="input-task-title"
          />
        </div>

        {/* Category & Info row */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-gray-400 font-semibold uppercase tracking-wider mb-1">CATEGORY</label>
            <select 
              value={category}
              onChange={(e) => setCategory(e.target.value as TaskCategory)}
              className="w-full bg-[#1C1C28] border border-gray-800 focus:border-indigo-500 rounded-xl p-3 text-white outline-none h-11"
              id="select-task-category"
            >
              <option value="assignment">Assignment</option>
              <option value="meeting">Business Meeting</option>
              <option value="payment">Urgent Payment</option>
              <option value="interview">Interview Preparation</option>
              <option value="project">Project Work</option>
              <option value="personal">Personal Goals</option>
              <option value="other">Other Duties</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-gray-400 font-semibold uppercase tracking-wider mb-1">DUE DATE</label>
              <div className="relative">
                <input 
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full bg-[#1C1C28] border border-gray-800 focus:border-indigo-500 rounded-xl p-3 text-white outline-none h-11"
                  required
                  id="input-task-date"
                />
              </div>
            </div>
            <div>
              <label className="block text-gray-400 font-semibold uppercase tracking-wider mb-1">TIME (24H)</label>
              <input 
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="w-full bg-[#1C1C28] border border-gray-800 focus:border-indigo-500 rounded-xl p-3 text-white outline-none h-11"
                required
                id="input-task-time"
              />
            </div>
          </div>
        </div>

        {/* Task description */}
        <div>
          <label className="block text-gray-400 font-semibold uppercase tracking-wider mb-1">OPTIONAL CONTEXT / GUIDELINE</label>
          <textarea 
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Add rubrics, slide counts, or specifications to help the AI map realistic sprint times..."
            className="w-full bg-[#1C1C28] border border-gray-800 focus:border-indigo-500 rounded-xl p-3 text-white outline-none min-h-20 transition"
            id="input-task-description"
          />
        </div>

        {/* Commitment Contract */}
        <div>
          <label className="flex items-center gap-1.5 text-gray-400 font-semibold uppercase tracking-wider mb-1">
            <Lock className="w-3.5 h-3.5 text-red-400" />
            COMMITMENT CONTRACT (CONSEQUENCE)
          </label>
          <input 
            type="text" 
            value={commitmentContract}
            onChange={(e) => setCommitmentContract(e.target.value)}
            placeholder="If I miss this, I will do/give up..."
            className="w-full bg-[#1C1C28] border border-gray-800 focus:border-indigo-500 rounded-xl p-3 text-white outline-none"
            id="input-task-contract"
          />
          <span className="text-[10px] text-gray-500 mt-1 block leading-relaxed">
            Adds structural accountability. If you fail to finish before the deadline, your failure will be logged with this consequence displayed permanently.
          </span>
        </div>

        {/* Submit */}
        <button 
          type="submit"
          disabled={isSubmitting}
          className="w-full h-11 bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-800 text-white font-bold rounded-xl mt-3 flex items-center justify-center gap-2 shadow-lg transition duration-200 active:scale-98 cursor-pointer"
          id="btn-submit-task"
        >
          {isSubmitting ? (
            <>
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              Saving & Creating Custom Playbook...
            </>
          ) : (
            <>
              <Plus className="w-4 h-4" />
              Launch Playbook Schedule
            </>
          )}
        </button>
      </form>
    </div>
  );
}
