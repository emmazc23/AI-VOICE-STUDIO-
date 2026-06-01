import { useState, useRef, useEffect } from 'react';
import { 
  Send, 
  Mic, 
  MicOff, 
  Volume2, 
  VolumeX, 
  MessageSquare, 
  Sparkles, 
  HelpCircle,
  Eye,
  Info,
  Phone,
  Mail,
  Locate
} from 'lucide-react';
import type { Message } from './types';
import VoiceVisualizer from './components/VoiceVisualizer';
import ResumeView from './components/ResumeView';

// Import our Disney-style character avatar generated specifically for Maryne
import maryneAvatar from './assets/images/maryne_avatar_1780317069584.png';

export default function App() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: "hello, i'm mARYNE's assistant, how can i hel you ?",
    },
  ]);
  const [inputText, setInputText] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const [isListening, setIsListening] = useState(false);
  
  // Audio state
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeAudioSource, setActiveAudioSource] = useState<AudioBufferSourceNode | null>(null);
  
  // Refs
  const chatEndRef = useRef<HTMLDivElement>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const recognitionRef = useRef<any>(null);

  // Auto-scroll to lowest message
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isThinking]);

  // Handle Speech Recognition setup (Web Speech API)
  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = 'fr-FR'; // Default to french since she is based in Paris, can adjust dynamically or manually

      recognition.onstart = () => {
        setIsListening(true);
        stopActiveAudio();
      };

      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        if (transcript) {
          handleSendMessage(transcript);
        }
      };

      recognition.onerror = (err: any) => {
        console.error('Speech recognition error:', err);
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
    }
  }, []);

  // Initialize Web Audio context
  const getAudioContextAndAnalyser = (): { ctx: AudioContext; analyser: AnalyserNode } => {
    if (!audioContextRef.current) {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      audioContextRef.current = new AudioCtx();
    }
    
    if (audioContextRef.current.state === 'suspended') {
      audioContextRef.current.resume();
    }

    if (!analyserRef.current) {
      analyserRef.current = audioContextRef.current.createAnalyser();
      analyserRef.current.fftSize = 256;
      analyserRef.current.connect(audioContextRef.current.destination);
    }

    return {
      ctx: audioContextRef.current,
      analyser: analyserRef.current,
    };
  };

  // Stop currently playing voice
  const stopActiveAudio = () => {
    if (activeAudioSource) {
      try {
        activeAudioSource.stop();
      } catch (e) {
        // Already stopped
      }
      activeAudioSource.disconnect();
      setActiveAudioSource(null);
    }
    setIsPlaying(false);
  };

  // Play PCM Base64 audio utilizing Web Audio API API
  const playBase64PCMAudio = async (base64Data: string) => {
    try {
      stopActiveAudio();
      const { ctx, analyser } = getAudioContextAndAnalyser();

      // Convert base64 to binary byte array
      const binary = atob(base64Data);
      const len = binary.length;
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i++) {
        bytes[i] = binary.charCodeAt(i);
      }

      // Read Little-Endian signed 16-bit integers (2 bytes each)
      const pcm16 = new Int16Array(bytes.buffer);
      const float32 = new Float32Array(pcm16.length);
      for (let i = 0; i < pcm16.length; i++) {
        float32[i] = pcm16[i] / 32768.0; // normalization
      }

      // Create audio buffer at 24000Hz (standard output sample rate for gemini speech)
      const buffer = ctx.createBuffer(1, float32.length, 24000);
      buffer.getChannelData(0).set(float32);

      const source = ctx.createBufferSource();
      source.buffer = buffer;
      
      // Connect to analyser for realtime physics calculations in visualizer!
      source.connect(analyser);
      
      source.onended = () => {
        setIsPlaying(false);
        setActiveAudioSource(null);
      };

      source.start();
      setActiveAudioSource(source);
      setIsPlaying(true);
    } catch (err) {
      console.error('Failed to decode or play backend audio packet:', err);
      setIsPlaying(false);
    }
  };

  // Send a message and fetch Gemini response
  const handleSendMessage = async (textToSend: string) => {
    if (!textToSend.trim()) return;
    stopActiveAudio();

    const userMsg: Message = {
      id: Math.random().toString(36).substring(7),
      role: 'user',
      text: textToSend,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputText('');
    setIsThinking(true);

    try {
      // Proxy chat pipeline to node backend
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [...messages, userMsg].map((m) => ({
            role: m.role,
            text: m.text,
          })),
        }),
      });

      const data = await response.json();
      const botText = data.text || "Désolée, j'ai rencontré un petit problème...";

      const assistantMsg: Message = {
        id: Math.random().toString(36).substring(7),
        role: 'assistant',
        text: botText,
      };

      setMessages((prev) => [...prev, assistantMsg]);
      setIsThinking(false);

      // Trigger Text to Speech dynamically if vocal capability is on
      if (voiceEnabled) {
        speakResponseText(botText);
      }
    } catch (error) {
      console.error('Error fetching chat response:', error);
      setIsThinking(false);
      setMessages((prev) => [
        ...prev,
        {
          id: 'error',
          role: 'assistant',
          text: "Oups! Impossible de joindre mon serveur... Peux-tu réessayer ?",
        },
      ]);
    }
  };

  // Speak assistant text using server-side TTS
  const speakResponseText = async (textToSpeak: string) => {
    try {
      setIsThinking(true);
      const response = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: textToSpeak,
          voice: 'Kore' // Beautiful female vocal model
        }),
      });

      if (!response.ok) {
        throw new Error('TTS server responded with an error');
      }

      const data = await response.json();
      setIsThinking(false);

      if (data.audio) {
        playBase64PCMAudio(data.audio);
      }
    } catch (err) {
      console.error('Could not load TTS audio:', err);
      setIsThinking(false);
    }
  };

  // Trigger microphone speech recorder
  const toggleListening = () => {
    if (isListening) {
      recognitionRef.current?.stop();
    } else {
      recognitionRef.current?.start();
    }
  };

  // Quick suggestions buttons helper
  const suggestions = [
    "Quelles sont tes expériences chez Canal+ ?",
    "What kind of internship are you looking for in Tel Aviv?",
    "Quelles sont tes compétences et langues ?",
    "Comment te contacter ?"
  ];

  return (
    <main className="min-h-screen bg-slate-50/50 flex flex-col md:flex-row antialiased font-sans">
      
      {/* LEFT: Maryne's 3D Interactive AI Twin & Companion Panel */}
      <section className="w-full md:w-[45%] flex flex-col p-6 xl:p-8 shrink-0 bg-white border-b md:border-b-0 md:border-r border-slate-100 relative">
        {/* Subtle glowing decorative gradient mesh backing */}
        <div className="absolute top-10 left-10 w-48 h-48 bg-indigo-200/20 rounded-full filter blur-3xl pointer-events-none" />
        <div className="absolute bottom-10 right-10 w-48 h-48 bg-rose-200/20 rounded-full filter blur-3xl pointer-events-none" />

        {/* Brand identity header */}
        <div className="flex justify-between items-center z-10">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-indigo-600 flex items-center justify-center text-white font-bold text-sm tracking-widest">
              M
            </div>
            <div>
              <h1 className="text-sm font-bold tracking-tight text-slate-800">MARYNE LASRY</h1>
              <p className="text-[10px] font-mono tracking-wider text-slate-400 uppercase font-semibold">AI Assistant Companion</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Global Voice Output Toggle */}
            <button
              onClick={() => {
                setVoiceEnabled(!voiceEnabled);
                if (voiceEnabled) stopActiveAudio();
              }}
              title={voiceEnabled ? 'Mute AI voice answers' : 'Unmute AI voice answers'}
              className={`p-2 rounded-lg border transition-all ${
                voiceEnabled 
                  ? 'bg-emerald-50 border-emerald-100 text-emerald-600' 
                  : 'bg-slate-50 border-slate-200 text-slate-400'
              }`}
            >
              {voiceEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* 3D Disney styled avatar block */}
        <div className="flex-1 flex flex-col items-center justify-center py-6 z-10">
          <div className="relative group">
            {/* Ambient breathing aura */}
            <div className={`absolute -inset-1 rounded-full blur-md opacity-75 group-hover:opacity-100 transition duration-1000 ${
              isPlaying ? 'bg-gradient-to-r from-emerald-500 to-teal-500 animate-pulse' :
              isListening ? 'bg-gradient-to-r from-rose-500 to-amber-500 animate-pulse' :
              isThinking ? 'bg-gradient-to-r from-violet-500 to-indigo-500 animate-pulse' :
              'bg-slate-200'
            }`} />
            
            {/* Core Avatar Frame */}
            <div className="relative w-44 h-44 xl:w-52 xl:h-52 rounded-full overflow-hidden border-4 border-white bg-slate-50 shadow-lg select-none">
              <img
                src={maryneAvatar}
                alt="Maryne's Disney Assistant"
                referrerPolicy="no-referrer"
                className={`w-full h-full object-cover transition-transform duration-500 ${
                  isPlaying ? 'scale-105' : 'scale-100'
                }`}
              />
            </div>
          </div>

          <div className="text-center mt-4 max-w-xs">
            <h3 className="text-base font-bold tracking-tight text-slate-800">Maryne</h3>
            <p className="text-xs text-slate-500 mt-1">
              "Je suis Maryne dans un style d'animation 3D. Demandez-moi tout sur mon CV, mes projets et mes ambitions !"
            </p>
          </div>
        </div>

        {/* Canvas dynamic voice oscillator waves visualizer */}
        <div className="mt-auto space-y-4 z-10">
          <VoiceVisualizer
            analyser={analyserRef.current}
            isPlaying={isPlaying}
            isListening={isListening}
            isThinking={isThinking}
          />

          {/* Voice Input trigger bar */}
          <div className="flex items-center gap-3">
            <button
              onClick={toggleListening}
              className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-xs font-bold transition-all shadow-xs ${
                isListening
                  ? 'bg-rose-500 hover:bg-rose-600 text-white animate-pulse'
                  : 'bg-indigo-600 hover:bg-indigo-700 text-white'
              }`}
            >
              {isListening ? (
                <>
                  <MicOff className="w-4 h-4" /> En cours d'écoute...
                </>
              ) : (
                <>
                  <Mic className="w-4 h-4 animate-bounce" /> Parler avec Maryne (Voix)
                </>
              )}
            </button>
            
            {isPlaying && (
              <button
                onClick={stopActiveAudio}
                className="px-3.5 py-3 border border-rose-200 text-rose-500 bg-rose-50/50 hover:bg-rose-100 rounded-xl text-xs font-medium cursor-pointer transition-colors"
              >
                Silence
              </button>
            )}
          </div>
        </div>
      </section>

      {/* RIGHT: Professional interactive CV panel and Text Chat dialogue */}
      <section className="flex-1 flex flex-col md:h-screen overflow-hidden">
        
        {/* Toggle visualizer dashboard layout: CV View vs Chat Details */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 p-6 h-full overflow-hidden">
          
          {/* Interactive Live Dialogue Box (5 cols) */}
          <div className="lg:col-span-5 flex flex-col h-[500px] lg:h-full bg-white rounded-2xl border border-slate-100 shadow-xs overflow-hidden">
            {/* Header chat indicators */}
            <div className="p-4 bg-slate-50/40 border-b border-slate-50 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-indigo-500" />
                <span className="text-xs font-bold tracking-wider text-slate-700 uppercase">Dialogue Interactif</span>
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-100 font-bold text-slate-500">
                Bilingue FR/EN
              </span>
            </div>

            {/* Bubble Logs list scrolling area */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin scrollbar-thumb-slate-200">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3 text-xs leading-relaxed ${
                      msg.role === 'user'
                        ? 'bg-indigo-600 text-white rounded-tr-none'
                        : 'bg-slate-50 text-slate-800 rounded-tl-none border border-slate-100'
                    }`}
                  >
                    <p className="whitespace-pre-line font-medium">{msg.text}</p>
                    
                    {/* Inline sound-replay node */}
                    {msg.role === 'assistant' && msg.id !== 'welcome' && (
                      <button
                        onClick={() => speakResponseText(msg.text)}
                        className="mt-2 inline-flex items-center gap-1 text-[10px] text-indigo-500 hover:text-indigo-600 font-semibold uppercase hover:underline cursor-pointer"
                        title="Réécouter le vocal"
                      >
                        <Volume2 className="w-3 h-3" /> Écouter
                      </button>
                    )}
                  </div>
                </div>
              ))}

              {isThinking && (
                <div className="flex justify-start">
                  <div className="bg-slate-50 border border-slate-100 rounded-2xl rounded-tl-none px-4 py-3 flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-bounce delay-75" />
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-bounce delay-150" />
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-bounce delay-225" />
                  </div>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            {/* Suggestion chip pill buttons wrapper */}
            <div className="px-4 py-2 bg-slate-50/20 border-t border-slate-50 flex items-center gap-1.5 overflow-x-auto whitespace-nowrap scrollbar-none">
              {suggestions.map((s, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSendMessage(s)}
                  className="px-2.5 py-1.5 bg-slate-50 border border-slate-100/80 hover:bg-indigo-50 hover:border-indigo-100 text-slate-600 hover:text-indigo-600 transition-all rounded-md text-[10px] font-semibold flex items-center gap-1 shrink-0 cursor-pointer"
                >
                  <Sparkles className="w-3 h-3 text-indigo-400" />
                  {s.length > 30 ? s.substring(0, 30) + '...' : s}
                </button>
              ))}
            </div>

            {/* Text Input area */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendMessage(inputText);
              }}
              className="p-3 bg-white border-t border-slate-50 flex items-center gap-2"
            >
              <input
                type="text"
                placeholder="Discutez par écrit ici..."
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                disabled={isThinking}
                className="flex-1 bg-slate-50 border border-slate-100 rounded-xl px-3 py-2.5 text-xs font-semibold placeholder-slate-400 focus:bg-white focus:outline-hidden focus:ring-1 focus:ring-indigo-500 transition-all"
              />
              <button
                type="submit"
                disabled={!inputText.trim() || isThinking}
                className="p-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white disabled:bg-slate-200 disabled:text-slate-400 transition-colors cursor-pointer"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>

          {/* Interactive Structured Portfolio CV View (7 cols) */}
          <div className="lg:col-span-7 h-[600px] lg:h-full">
            <ResumeView />
          </div>

        </div>

      </section>

    </main>
  );
}
