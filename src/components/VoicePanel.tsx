import React, { useState, useEffect, useRef } from 'react';
import { useTasks } from '../context/TaskContext';
import { Mic, MicOff, Volume2, VolumeX, Sparkles, Send, Bot, User, X } from 'lucide-react';

interface Message {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  timestamp: string;
}

export default function VoicePanel() {
  const { state, addTask } = useTasks();
  
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      sender: 'ai',
      text: "I am LifeSaver AI. Speak or write to me here. I've scanned all your active milestones. Ready for critical advice?",
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);
  
  const [typedText, setTypedText] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  
  const scrollRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);

  // Initialize browser-native Web Speech API Recognition
  useEffect(() => {
    try {
      if (typeof window === 'undefined') return;
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        const rec = new SpeechRecognition();
        rec.continuous = false;
        rec.interimResults = false;
        rec.lang = 'en-US';

        rec.onstart = () => {
          setIsListening(true);
        };

        rec.onresult = (event: any) => {
          const resultText = event.results[0][0].transcript;
          if (resultText?.trim()) {
            sendUserQuery(resultText);
          }
        };

        rec.onerror = (e: any) => {
          console.error("Speech Recognition error:", e);
          setIsListening(false);
        };

        rec.onend = () => {
          setIsListening(false);
        };

        recognitionRef.current = rec;
      }
    } catch (err) {
      console.warn("SpeechRecognition setup failed or denied in this context:", err);
    }
  }, []);

  // Scroll to bottom whenever messages list grows
  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isOpen]);

  const toggleListen = () => {
    if (!recognitionRef.current) {
      // Append a helpful system notice to the chat instead of using a blocking browser alert Window
      setMessages(prev => [
        ...prev,
        {
          id: `sys-${Date.now()}`,
          sender: 'ai',
          text: "[System Notice] Voice microphone recording is restricted or not supported in this frame context. Please use the high-speed text input below!",
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
      return;
    }

    try {
      if (isListening) {
        recognitionRef.current.stop();
      } else {
        try {
          if (typeof window !== 'undefined' && window.speechSynthesis) {
            window.speechSynthesis.cancel();
          }
        } catch (e) {}
        setIsPlayingAudio(false);
        recognitionRef.current.start();
      }
    } catch (err) {
      console.error("Microphone activation failed", err);
      setIsListening(false);
    }
  };

  const handleSendText = (e: React.FormEvent) => {
    e.preventDefault();
    if (!typedText.trim()) return;
    sendUserQuery(typedText);
    setTypedText('');
  };

  const sendUserQuery = async (queryText: string) => {
    const userMsg: Message = {
      id: `msg-${Date.now()}-user`,
      sender: 'user',
      text: queryText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMsg]);
    setIsGenerating(true);

    try {
      // Assemble conversation history for contextual intelligence
      const conversationHistory = messages.map(m => ({
        role: m.sender === 'user' ? 'user' : 'model',
        content: m.text
      }));

      const res = await fetch('/api/gemini/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: queryText,
          taskContext: state.tasks.filter(t => t.status !== 'completed'),
          conversationHistory
        })
      });

      if (!res.ok) throw new Error();
      const info = await res.json();
      
      const aiReply = info.reply || "I am processing. Keep working on active goals.";
      
      const aiMsg: Message = {
        id: `msg-${Date.now()}-ai`,
        sender: 'ai',
        text: aiReply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };

      setMessages(prev => [...prev, aiMsg]);
      speakResponse(aiReply);

    } catch {
      const errorMsg: Message = {
        id: `msg-${Date.now()}-ai`,
        sender: 'ai',
        text: "I faced a connection timeout. Let me recap: keep your active steps structured. Focus is critical right now.",
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setIsGenerating(false);
    }
  };

  // Speaks response aloud using Web Speech Synthesis
  const speakResponse = (text: string) => {
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.onend = () => setIsPlayingAudio(false);
      utterance.onerror = () => setIsPlayingAudio(false);
      setIsPlayingAudio(true);
      window.speechSynthesis.speak(utterance);
    } catch (e) {
      console.error("Synthesizer error", e);
    }
  };

  const stopSpeaking = () => {
    try {
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    } catch (e) {}
    setIsPlayingAudio(false);
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      try {
        if (typeof window !== 'undefined' && window.speechSynthesis) {
          window.speechSynthesis.cancel();
        }
      } catch (e) {}
    };
  }, []);

  return (
    <>
      {/* Floating launcher trigger button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="fixed bottom-6 right-6 p-4 bg-indigo-600 hover:bg-indigo-500 rounded-full text-white shadow-2xl z-40 flex items-center justify-center cursor-pointer transition-all hover:scale-105 active:scale-95 border-2 border-indigo-400/20"
        title="Open Coach AI Voice Workspace"
        id="btn-trigger-voice-panel"
      >
        <Bot className="w-6 h-6 animate-pulse" />
      </button>

      {/* Slide-out Panel Drawer */}
      {isOpen && (
        <div 
          className="fixed bottom-24 right-6 w-full max-w-sm md:max-w-md h-[480px] bg-[#12121A] border-2 border-[#2A2A3A] hover:border-indigo-500/30 rounded-3xl overflow-hidden shadow-2xl z-40 flex flex-col transition-all duration-300 transform translate-y-0"
          id="coaching-chat-panel"
        >
          {/* Header */}
          <div className="bg-[#1C1C28] p-4 border-b border-[#2A2A3A] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-indigo-500"></span>
              </span>
              <h3 className="text-xs font-bold uppercase tracking-wider font-display text-white">Coach Workspace Chat</h3>
            </div>

            <div className="flex items-center gap-2">
              {isPlayingAudio && (
                <button 
                  onClick={stopSpeaking}
                  className="p-1.5 bg-red-500/15 text-red-400 rounded-md hover:bg-red-500/20 transition flex items-center gap-1 text-[10px] font-mono font-bold uppercase"
                  title="Shut off sound output"
                >
                  <VolumeX className="w-3.5 h-3.5" />
                  Mute
                </button>
              )}
              <button 
                onClick={() => setIsOpen(false)}
                className="p-1 hover:bg-gray-800 rounded text-gray-400 hover:text-white transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Prompt Guidelines/Help snippet */}
          <div className="bg-[#1C1C28]/40 border-b border-[#2A2A3A]/60 p-2.5 px-4 text-[10px] text-gray-400 flex items-center justify-between leading-relaxed">
            <span>Ask me to plan your week or review immediate deadline failures.</span>
            <span className="text-indigo-400 font-bold uppercase tracking-widest font-mono text-[8px]">Gemini 3.5</span>
          </div>

          {/* Messages view */}
          <div className="flex-1 p-4 overflow-y-auto space-y-3.5">
            {messages.map((m) => (
              <div 
                key={m.id} 
                className={`flex gap-2.5 max-w-[85%] ${m.sender === 'user' ? 'ml-auto flex-row-reverse' : ''}`}
              >
                <div className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${
                  m.sender === 'ai' ? 'bg-indigo-500/10 text-indigo-400' : 'bg-gray-800 text-gray-300'
                }`}>
                  {m.sender === 'ai' ? <Bot className="w-3.5 h-3.5" /> : <User className="w-3.5 h-3.5" />}
                </div>

                <div className={`rounded-2xl p-3 text-xs leading-relaxed ${
                  m.sender === 'ai' 
                    ? 'bg-[#1C1C28] text-gray-200 border border-gray-800 rounded-tl-none' 
                    : 'bg-indigo-600 text-white rounded-tr-none'
                }`}>
                  <p>{m.text}</p>
                  <span className={`block text-[8px] mt-1 text-right ${m.sender === 'ai' ? 'text-gray-500' : 'text-indigo-200'}`}>
                    {m.timestamp}
                  </span>
                </div>
              </div>
            ))}

            {isGenerating && (
              <div className="flex gap-2.5 max-w-[85%]">
                <div className="w-6 h-6 rounded-full bg-indigo-500/10 text-indigo-400 flex items-center justify-center">
                  <Bot className="w-3.5 h-3.5" />
                </div>
                <div className="bg-[#1C1C28] text-gray-400 rounded-2xl p-3 text-xs border border-gray-800 rounded-tl-none flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-bounce" />
                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-bounce [animation-delay:0.2s]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-bounce [animation-delay:0.4s]" />
                  <span className="text-[10px] ml-1 font-mono uppercase tracking-widest">Formulating...</span>
                </div>
              </div>
            )}
            <div ref={scrollRef} />
          </div>

          {/* Command controls */}
          <div className="p-3 bg-[#1C1C28] border-t border-[#2A2A3A] space-y-2">
            
            {/* Native recognition bar */}
            <div className="flex items-center justify-between text-[11px] px-1">
              <span className="text-gray-400">Microphone Input:</span>
              <button 
                onClick={toggleListen}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold font-mono uppercase transition ${
                  isListening 
                    ? 'bg-red-500 text-white animate-pulse' 
                    : 'bg-[#12121A] hover:bg-gray-800 border border-gray-700 text-gray-300'
                }`}
              >
                {isListening ? (
                  <>
                    <Mic className="w-3 h-3 animate-spin" />
                    Listening...
                  </>
                ) : (
                  <>
                    <MicOff className="w-3 h-3 text-gray-500" />
                    Speak
                  </>
                )}
              </button>
            </div>

            {/* Custom Input prompt form */}
            <form onSubmit={handleSendText} className="flex gap-2">
              <input 
                type="text"
                value={typedText}
                onChange={(e) => setTypedText(e.target.value)}
                placeholder={isListening ? "Listening directly..." : "Write message or command..."}
                disabled={isListening}
                className="flex-1 bg-[#12121A] border border-gray-800 focus:border-indigo-500 rounded-xl px-3 py-2 text-xs text-white outline-none outline-0 transition-all disabled:opacity-50"
                id="input-voice-chat-text"
              />
              <button
                type="submit"
                disabled={!typedText.trim() || isListening}
                className="p-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-800 text-white rounded-xl transition cursor-pointer shrink-0"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
