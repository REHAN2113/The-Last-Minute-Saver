import React, { useState, useRef } from 'react';
import { Camera, Upload, Sparkles, CheckSquare, Square, X, PlusCircle } from 'lucide-react';
import { useTasks } from '../context/TaskContext';
import { TaskCategory } from '../types';

interface PhotoCaptureProps {
  onImport: (tasks: any[]) => void;
  onClose: () => void;
}

export default function PhotoCapture({ onImport, onClose }: PhotoCaptureProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [scannedResult, setScannedResult] = useState<any[]>([]);
  const [selectedIndices, setSelectedIndices] = useState<number[]>([]);
  const [err, setErr] = useState('');
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
      setScannedResult([]);
      setErr('');
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) {
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
      setScannedResult([]);
      setErr('');
    }
  };

  const processImage = async () => {
    if (!selectedFile) return;

    setIsAnalyzing(true);
    setErr('');

    try {
      // FileReader to convert image to Base64 string
      const reader = new FileReader();
      reader.readAsDataURL(selectedFile);
      reader.onloadend = async () => {
        const base64String = reader.result as string;
        
        try {
          const response = await fetch('/api/vision/taskify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              imageBase64: base64String,
              mimeType: selectedFile.type
            })
          });

          if (!response.ok) {
            throw new Error("Analysis failed on Server. Key may be missing or file is too large.");
          }

          const data = await response.json();
          if (data.extractedTasks && data.extractedTasks.length > 0) {
            setScannedResult(data.extractedTasks);
            // Auto select all of them
            setSelectedIndices(data.extractedTasks.map((_: any, idx: number) => idx));
          } else {
            setErr("No clear task-like handwriting or lists were found in this image. Try another clear picture.");
          }
        } catch (apiErr: any) {
          setErr(apiErr.message || "Failed to call Gemini Vision API. Config issues?");
        } finally {
          setIsAnalyzing(false);
        }
      };
    } catch (e) {
      setErr("Failed to read image content binary.");
      setIsAnalyzing(false);
    }
  };

  const toggleSelect = (idx: number) => {
    setSelectedIndices(prev => 
      prev.includes(idx) ? prev.filter(i => i !== idx) : [...prev, idx]
    );
  };

  const handleFinishImport = () => {
    const tasksToImport = scannedResult.filter((_, idx) => selectedIndices.includes(idx));
    onImport(tasksToImport);
  };

  return (
    <div className="bg-[#12121A] border border-[#2A2A3A] p-6 rounded-2xl shadow-2xl relative" id="photo-capture-panel">
      <button 
        onClick={onClose}
        className="absolute top-4 right-4 p-1.5 bg-[#1C1C28] hover:bg-gray-800 text-gray-400 hover:text-white rounded-lg transition"
        id="btn-close-vision"
      >
        <X className="w-4 h-4" />
      </button>

      <div className="flex items-center gap-2 mb-4">
        <Camera className="w-5 h-5 text-indigo-400" />
        <h2 className="text-lg font-bold font-display text-white">Photo-To-Task Converter</h2>
      </div>

      <p className="text-xs text-gray-400 mb-4 leading-relaxed">
        Snap or upload a photo of your handwritten workbook lists, planning notebooks, or post-it reminders.
        LifeSaver AI Vision will extract the notes and help schedule them in real-time.
      </p>

      {err && (
        <div className="bg-red-950/20 border border-red-500/20 text-red-400 p-3 rounded-xl text-xs mb-4">
          {err}
        </div>
      )}

      {/* Upload box */}
      {!previewUrl && (
        <div 
          onClick={() => fileInputRef.current?.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDrop}
          className="border-2 border-dashed border-[#2A2A3A] hover:border-indigo-400/50 rounded-2xl p-8 py-10 text-center cursor-pointer transition flex flex-col items-center justify-center space-y-3 bg-[#12121A]"
          id="vision-upload-dropzone"
        >
          <div className="p-3.5 bg-indigo-500/10 rounded-full text-indigo-400">
            <Upload className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <p className="text-sm font-semibold">Click to upload photo or drag & drop</p>
            <p className="text-xs text-gray-500 mt-1">Accepts JPG, PNG up to 8MB</p>
          </div>
          <input 
            type="file" 
            ref={fileInputRef}
            onChange={handleFileChange}
            accept="image/*"
            className="hidden"
          />
        </div>
      )}

      {/* Image Preview and Analysis triggers */}
      {previewUrl && scannedResult.length === 0 && (
        <div className="space-y-4">
          <div className="relative border border-[#2A2A3A] rounded-xl overflow-hidden max-h-56 bg-black flex items-center justify-center">
            <img src={previewUrl} alt="Preview" className="max-w-full max-h-56 object-contain" />
            <button 
              onClick={() => { setSelectedFile(null); setPreviewUrl(null); }}
              className="absolute top-2 right-2 p-1 bg-black/60 hover:bg-black rounded-lg text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <button
            onClick={processImage}
            disabled={isAnalyzing}
            className="w-full h-11 bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-800 text-white font-bold rounded-xl flex items-center justify-center gap-2 tracking-wide text-xs transition active:scale-98 cursor-pointer"
            id="btn-trigger-vision-analysis"
          >
            {isAnalyzing ? (
              <>
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Reading list using AI Multimodal Vision...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                Transcribe & Extract To-Dos
              </>
            )}
          </button>
        </div>
      )}

      {/* Scan results */}
      {scannedResult.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400">Extracted proposals</h3>
            <span className="text-[10px] text-emerald-400 font-mono">Found {scannedResult.length} items</span>
          </div>

          <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
            {scannedResult.map((task, idx) => (
              <div 
                key={idx}
                onClick={() => toggleSelect(idx)}
                className={`p-3 rounded-xl border flex items-start gap-3 cursor-pointer transition text-xs ${
                  selectedIndices.includes(idx)
                    ? 'bg-indigo-950/20 border-indigo-500/30 text-white'
                    : 'bg-[#1C1C28]/40 border-gray-800 text-gray-400'
                }`}
              >
                <div className="mt-0.5 shrink-0">
                  {selectedIndices.includes(idx) ? (
                    <CheckSquare className="w-4 h-4 text-indigo-400" />
                  ) : (
                    <Square className="w-4 h-4" />
                  )}
                </div>
                <div className="flex-1">
                  <div className="font-bold">{task.title}</div>
                  <div className="text-[10px] text-gray-400 mt-0.5 flex items-center gap-1.5 font-mono uppercase">
                    <span>{task.category}</span>
                    <span>•</span>
                    <span className="text-amber-400">{task.suggestedPriority}</span>
                  </div>
                  {task.notes && <p className="text-[10px] text-gray-500 mt-1 italic">"{task.notes}"</p>}
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2 pt-2 text-xs">
            <button
              onClick={() => { setSelectedFile(null); setPreviewUrl(null); setScannedResult([]); }}
              className="bg-[#1C1C28] hover:bg-gray-800 text-white font-semibold py-2.5 rounded-xl border border-gray-800 transition text-center"
            >
              Clear & Scan New Image
            </button>
            <button
              onClick={handleFinishImport}
              disabled={selectedIndices.length === 0}
              className="bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-800 text-white font-bold py-2.5 rounded-xl transition flex items-center justify-center gap-1.5"
              id="btn-confirm-import"
            >
              <PlusCircle className="w-4 h-4" />
              Configure selected ({selectedIndices.length})
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
