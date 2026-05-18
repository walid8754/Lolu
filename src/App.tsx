import React, { useState, useRef, useEffect } from 'react';
import { Send, Search, Sparkles, Loader2, ExternalLink, User, Bot, Trash2, Mic, MicOff, Copy, Check, Terminal } from 'lucide-react';
import Markdown from 'react-markdown';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { askAssistant, ChatMessage } from './services/geminiService';
import { motion, AnimatePresence } from 'motion/react';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const CodeBlock = ({ language, value }: { language: string; value: string }) => {
  const [copied, setCopied] = useState(false);

  const copyToClipboard = () => {
    navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="relative group my-4">
      <div className="absolute right-2 top-2 z-10 flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
        <button
          onClick={copyToClipboard}
          className="p-1.5 bg-zinc-700/50 hover:bg-zinc-700 rounded-md text-zinc-100 backdrop-blur-sm transition-colors border border-zinc-600"
          title="Copy code"
        >
          {copied ? <Check size={14} className="text-green-400" /> : <Copy size={14} />}
        </button>
      </div>
      <div className="absolute left-4 top-2 z-10 text-[10px] font-mono text-zinc-500 uppercase tracking-widest pointer-events-none">
        {language || 'code'}
      </div>
      <SyntaxHighlighter
        language={language || 'text'}
        style={vscDarkPlus}
        showLineNumbers={true}
        lineNumberStyle={{
          minWidth: '2.5em',
          paddingRight: '1em',
          color: '#52525b',
          textAlign: 'right',
          userSelect: 'none',
          fontSize: '0.75rem',
        }}
        customStyle={{
          margin: 0,
          padding: '3rem 1rem 1rem 0.5rem',
          borderRadius: '1rem',
          fontSize: '0.85rem',
          backgroundColor: '#09090b',
          border: '1px solid #27272a',
        }}
        codeTagProps={{
          style: { 
            fontFamily: '"JetBrains Mono", ui-monospace, monospace',
            lineHeight: '1.6'
          }
        }}
      >
        {value}
      </SyntaxHighlighter>
    </div>
  );
};

export default function App() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  // Voice Recognition Setup
  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = 'en-US';

      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setInput(transcript);
        setIsListening(false);
      };

      recognition.onerror = () => {
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
    }
  }, []);

  const toggleListening = () => {
    if (isListening) {
      recognitionRef.current?.stop();
    } else {
      setIsListening(true);
      recognitionRef.current?.start();
    }
  };

  const handleSend = async (e?: React.FormEvent, overrideInput?: string) => {
    e?.preventDefault();
    const finalInput = overrideInput || input;
    if (!finalInput.trim() || isLoading) return;

    const userMessage: ChatMessage = { role: 'user', text: finalInput };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    const response = await askAssistant(finalInput, messages);
    setMessages(prev => [...prev, response]);
    setIsLoading(false);
  };

  const clearChat = () => {
    setMessages([]);
  };

  const suggestions = [
    { title: "Research & Analysis", items: [
      "Current state of Quantum Computing evolution",
      "Impact of Universal Basic Income in small-scale trials",
      "The architectural comparison: Monolith vs Microservices in 2024"
    ]},
    { title: "Programming & Code", items: [
      "Explain the Rust 'Ownership' concept with examples",
      "How to build a high-performance API in Go?",
      "Best free resources to master TypeScript and React"
    ]}
  ];

  return (
    <div className="flex flex-col h-screen max-w-4xl mx-auto bg-white shadow-2xl overflow-hidden border-x border-zinc-100">
      {/* Header */}
      <header className="flex items-center justify-between px-6 py-4 border-b border-zinc-100 bg-white/80 backdrop-blur-md sticky top-0 z-10 transition-all">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-lg shadow-indigo-200">
            <Sparkles size={22} className={cn(isLoading && "animate-pulse")} />
          </div>
          <div>
            <h1 className="text-lg font-semibold tracking-tight">Insight Agent</h1>
            <p className="text-xs text-zinc-500 font-medium">Mission • Reconnaissance • Analysis</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {messages.length > 0 && (
            <button 
              onClick={clearChat}
              className="p-2 text-zinc-400 hover:text-red-500 hover:bg-zinc-50 rounded-lg transition-all"
              title="Abort Operations"
            >
              <Trash2 size={18} />
            </button>
          )}
        </div>
      </header>

      {/* Chat Area */}
      <div 
        ref={scrollRef}
        className="flex-1 overflow-y-auto p-6 space-y-8 scroll-smooth"
      >
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-center space-y-8 max-w-2xl mx-auto py-12">
            <div className="w-20 h-20 rounded-3xl bg-zinc-50 flex items-center justify-center text-zinc-400 shadow-inner">
              <Search size={36} />
            </div>
            <div className="space-y-3">
              <h2 className="text-2xl font-bold text-zinc-800">Agent Ready. Command?</h2>
              <p className="text-sm text-zinc-500 max-w-md mx-auto">
                I am an autonomous research agent. Assign a mission, and I will search, analyze, and provide a definitive conclusion.
              </p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full text-left">
              {suggestions.map((cat) => (
                <div key={cat.title} className="space-y-3">
                  <h3 className="text-[11px] font-bold text-zinc-400 uppercase tracking-widest pl-1 flex items-center gap-2">
                    {cat.title === "Programming & Code" ? <Terminal size={12} /> : <Search size={12} />}
                    {cat.title}
                  </h3>
                  <div className="space-y-2">
                    {cat.items.map((item) => (
                      <button
                        key={item}
                        onClick={() => handleSend(undefined, item)}
                        className="w-full text-left px-4 py-3 text-sm text-zinc-600 bg-zinc-50/50 hover:bg-zinc-100 hover:border-zinc-300 rounded-xl border border-zinc-100 transition-all active:scale-[0.98]"
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <AnimatePresence initial={false}>
          {messages.map((msg, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={cn(
                "flex gap-4",
                msg.role === 'user' ? "flex-row-reverse" : "flex-row"
              )}
            >
              <div className={cn(
                "w-9 h-9 rounded-xl flex items-center justify-center shrink-0 shadow-sm",
                msg.role === 'user' ? "bg-zinc-800 text-white" : "bg-indigo-600 text-white"
              )}>
                {msg.role === 'user' ? <User size={18} /> : <Bot size={18} />}
              </div>
              <div className={cn(
                "max-w-[88%] space-y-3",
                msg.role === 'user' ? "items-end" : "items-start"
              )}>
                <div className={cn(
                  "p-5 rounded-3xl text-[14px]",
                  msg.role === 'user' 
                    ? "bg-zinc-800 text-white rounded-tr-none" 
                    : "bg-white text-zinc-800 rounded-tl-none border border-zinc-100 shadow-sm"
                )}>
                  <div className="markdown-body">
                    <Markdown
                      components={{
                        code({ node, inline, className, children, ...props }: any) {
                          const match = /language-(\w+)/.exec(className || '');
                          return !inline && match ? (
                            <CodeBlock
                              language={match[1]}
                              value={String(children).replace(/\n$/, '')}
                            />
                          ) : (
                            <code className={className} {...props}>
                              {children}
                            </code>
                          );
                        }
                      }}
                    >
                      {msg.text}
                    </Markdown>
                  </div>
                </div>

                {msg.sources && msg.sources.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    <span className="w-full text-[10px] text-zinc-400 font-bold uppercase tracking-wider pl-1 mb-1">Citations</span>
                    {msg.sources.map((source, sIdx) => (
                      <a
                        key={sIdx}
                        href={source.uri}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-zinc-50 border border-zinc-200 rounded-full text-[10px] text-zinc-500 hover:border-indigo-300 hover:text-indigo-600 hover:bg-indigo-50 transition-all font-medium"
                      >
                        <ExternalLink size={10} />
                        <span className="max-w-[150px] truncate">{source.title}</span>
                      </a>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>

        {isLoading && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex gap-4"
          >
            <div className="w-9 h-9 rounded-xl bg-indigo-600 shadow-lg shadow-indigo-100 text-white flex items-center justify-center shrink-0">
              <Sparkles size={18} className="animate-pulse" />
            </div>
            <div className="bg-zinc-50 border border-zinc-100 p-5 rounded-3xl rounded-tl-none flex flex-col gap-3 min-w-[200px]">
              <div className="flex items-center gap-3">
                <Loader2 size={16} className="animate-spin text-indigo-600" />
                <span className="text-xs text-zinc-500 font-bold uppercase tracking-widest">Processing</span>
              </div>
              <div className="space-y-1.5">
                <div className="h-2 w-32 bg-zinc-200 rounded-full animate-pulse" />
                <div className="h-2 w-24 bg-zinc-200 rounded-full animate-pulse delay-75" />
              </div>
            </div>
          </motion.div>
        )}
      </div>

      {/* Input Area */}
      <footer className="p-6 bg-white border-t border-zinc-100">
        <form 
          onSubmit={(e) => handleSend(e)}
          className="relative flex items-center gap-3"
        >
          <div className="relative flex-1">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={isListening ? "Listening..." : "Ask me anything to research and analyze..."}
              className={cn(
                "w-full pl-5 pr-14 py-4 bg-zinc-50 border border-zinc-200 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all placeholder:text-zinc-400",
                isListening && "border-indigo-500 shadow-[0_0_15px_rgba(99,102,241,0.2)]"
              )}
              disabled={isLoading}
            />
            <button
              type="button"
              onClick={toggleListening}
              className={cn(
                "absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-xl transition-all",
                isListening 
                  ? "bg-red-500 text-white shadow-lg shadow-red-200 animate-pulse" 
                  : "text-zinc-400 hover:text-indigo-600 hover:bg-indigo-50"
              )}
              disabled={isLoading}
            >
              {isListening ? <MicOff size={20} /> : <Mic size={20} />}
            </button>
          </div>
          <button
            type="submit"
            disabled={!input.trim() || isLoading}
            className="p-4 bg-indigo-600 text-white rounded-2xl hover:bg-indigo-700 disabled:opacity-50 disabled:hover:bg-indigo-600 transition-all shadow-lg shadow-indigo-200 active:scale-95"
          >
            <Send size={20} />
          </button>
        </form>
        <div className="flex items-center justify-center gap-4 mt-4">
          <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-widest">
            Gemini 3 Flash • Grounding: Google Search
          </p>
        </div>
      </footer>
    </div>
  );
}
