import React, { useState, useRef, useEffect } from 'react';
import { MessageSquare, X, Send, ShieldAlert, User, ShieldCheck } from 'lucide-react';
import api from '../services/api';

interface Message {
  sender: 'user' | 'bot';
  text: string;
}

interface ChatbotProps {
  contextUrl?: string;
}

export const Chatbot: React.FC<ChatbotProps> = ({ contextUrl }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [chatHistory, setChatHistory] = useState<Message[]>([
    {
      sender: 'bot',
      text: 'Hello! I am your PhishShield AI security analyst. Ask me security questions or query threat factors about analyzed links.',
    },
  ]);
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Scroll chat to bottom on new messages
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [chatHistory, isOpen]);

  const handleSend = async (textToSend: string) => {
    if (!textToSend.trim()) return;

    const userMsg = textToSend.trim();
    setChatHistory((prev) => [...prev, { sender: 'user', text: userMsg }]);
    setMessage('');
    setLoading(true);

    try {
      const response = await api.post('/scans/chatbot', {
        message: userMsg,
        context: contextUrl || null,
      });

      setChatHistory((prev) => [...prev, { sender: 'bot', text: response.data.reply }]);
    } catch (err) {
      setChatHistory((prev) => [
        ...prev,
        {
          sender: 'bot',
          text: 'Security node routing timeout. Please check server connections and retry.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const chips = [
    'What if I clicked a phishing URL?',
    'Why is domain age a risk factor?',
    'What do SSL check flags mean?',
  ];

  return (
    <div className="fixed bottom-6 right-6 z-50">
      {/* Floating Toggle Button */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="flex h-14 w-14 items-center justify-center rounded-full bg-slate-900 text-white dark:bg-slate-50 dark:text-slate-900 shadow-2xl hover:scale-105 active:scale-95 transition-all duration-300 pointer-events-auto"
        >
          <MessageSquare className="h-6 w-6" />
        </button>
      )}

      {/* Chat Window Panel */}
      {isOpen && (
        <div className="w-80 sm:w-96 h-[500px] rounded-2xl bg-white/95 dark:bg-slate-900/95 border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col backdrop-blur-xl animate-fade-in">
          {/* Header */}
          <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-900 text-white dark:bg-slate-950 rounded-t-2xl">
            <div className="flex items-center space-x-2.5">
              <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="font-outfit font-bold text-sm">PhishShield Security AI</span>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="text-slate-400 hover:text-white transition-colors"
            >
              <X className="h-4.5 w-4.5" />
            </button>
          </div>

          {/* Messages Area */}
          <div ref={scrollRef} className="flex-1 p-4 overflow-y-auto space-y-3 scroll-smooth">
            {chatHistory.map((msg, i) => (
              <div
                key={i}
                className={`flex space-x-2.5 ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {msg.sender === 'bot' && (
                  <div className="h-7 w-7 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center flex-shrink-0">
                    <ShieldCheck className="h-4.5 w-4.5 text-slate-500" />
                  </div>
                )}
                <div
                  className={`p-3 rounded-2xl text-xs max-w-[75%] leading-relaxed ${
                    msg.sender === 'user'
                      ? 'bg-slate-900 text-white dark:bg-slate-50 dark:text-slate-950 rounded-tr-none'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 rounded-tl-none'
                  }`}
                  style={{ whiteSpace: 'pre-line' }}
                >
                  {msg.text}
                </div>
                {msg.sender === 'user' && (
                  <div className="h-7 w-7 rounded-lg bg-slate-200 dark:bg-slate-700 flex items-center justify-center flex-shrink-0">
                    <User className="h-4.5 w-4.5 text-slate-600 dark:text-slate-300" />
                  </div>
                )}
              </div>
            ))}
            {loading && (
              <div className="flex space-x-2.5">
                <div className="h-7 w-7 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                  <ShieldCheck className="h-4.5 w-4.5 text-slate-400 animate-bounce" />
                </div>
                <div className="bg-slate-100 dark:bg-slate-800 p-3 rounded-2xl rounded-tl-none text-xs text-slate-400 animate-pulse">
                  Analyzing queries...
                </div>
              </div>
            )}
          </div>

          {/* Chips presets */}
          {chatHistory.length === 1 && (
            <div className="px-4 py-2 flex flex-wrap gap-1.5 border-t border-slate-100 dark:border-slate-850 bg-slate-50/50 dark:bg-slate-900/50">
              {chips.map((chip, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSend(chip)}
                  className="px-2.5 py-1 text-[10px] bg-white border border-slate-200 hover:border-slate-400 dark:bg-slate-800 dark:border-slate-700 dark:hover:border-slate-500 rounded-full text-slate-500 dark:text-slate-300 transition-colors"
                >
                  {chip}
                </button>
              ))}
            </div>
          )}

          {/* Input Box */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend(message);
            }}
            className="p-3 border-t border-slate-100 dark:border-slate-800 flex space-x-2"
          >
            <input
              type="text"
              placeholder="Ask for security advice..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="flex-1 px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-250 dark:border-slate-800 rounded-xl text-xs placeholder-slate-400 focus:outline-none focus:border-slate-800 dark:focus:border-slate-400 transition-colors"
            />
            <button
              type="submit"
              className="px-3 bg-slate-900 hover:bg-slate-800 text-white dark:bg-slate-50 dark:hover:bg-slate-200 dark:text-slate-900 rounded-xl flex items-center justify-center transition-colors active:scale-95"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
export default Chatbot;
