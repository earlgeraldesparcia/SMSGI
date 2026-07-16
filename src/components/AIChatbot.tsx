import { useState, useRef, useEffect } from 'react';
import { MessageSquare, X, Send, Bot, User, Loader2 } from 'lucide-react';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { useLocation } from 'react-router-dom';
import { api } from '../lib/api';

// Replace with your actual Gemini API Key from Google AI Studio.
const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
const openAiKey = import.meta.env.VITE_OPENAI_API_KEY;
const groqKey = import.meta.env.VITE_GROQ_API_KEY;

interface Message {
  role: 'user' | 'model';
  content: string;
}

export default function AIChatbot() {
  const location = useLocation();
  const [isOpen, setIsOpen] = useState(false);
  const [contextString, setContextString] = useState<string>('');
  const [messages, setMessages] = useState<Message[]>([
    { role: 'model', content: "Hello! I'm your IT Assistant. How can I help you fix something today?" }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isOpen]);

  useEffect(() => {
    const fetchContext = async () => {
      let ctx = 'The user is currently browsing the application.';
      
      if (location.pathname.startsWith('/workstation/') && !location.pathname.includes('/new')) {
        const parts = location.pathname.split('/');
        const id = parts[2];
        if (id) {
          try {
            const [ws, logs] = await Promise.all([
              api.getWorkstationById(id),
              api.getLogsByWorkstation(id)
            ]);
            if (ws) {
              ctx = `The technician is currently viewing the details page for workstation: ${ws.asset_tag} located in ${ws.location}. Device Type: ${ws.device_type}, OS: ${ws.os}. Recent status: ${ws.status}. `;
              if (logs && logs.length > 0) {
                const recentLog = logs[0];
                ctx += `Its most recent maintenance log was on ${new Date(recentLog.created_at).toLocaleDateString()} with status: ${recentLog.status}. Problem described: ${recentLog.problem_description || 'None'}.`;
              }
            }
          } catch (e) {
            console.error('Error fetching context:', e);
          }
        }
      } else if (location.pathname === '/reports') {
        ctx = 'The technician is currently viewing the Analytics and Reports dashboard.';
      } else if (location.pathname === '/maintenance-logs') {
        ctx = 'The technician is currently viewing the list of all Maintenance Logs.';
      }
      
      setContextString(ctx);
    };

    fetchContext();
  }, [location.pathname]);

  const handleSend = async () => {
    if (!input.trim()) return;

    const userMessage = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMessage }]);
    setIsLoading(true);

    if (!apiKey && !openAiKey && !groqKey) {
      setTimeout(() => {
        setMessages(prev => [...prev, { 
          role: 'model', 
          content: '⚠️ Configuration Error: Please set either VITE_GEMINI_API_KEY, VITE_OPENAI_API_KEY, or VITE_GROQ_API_KEY environment variable in your .env file to use the AI chatbot.'
        }]);
        setIsLoading(false);
      }, 1000);
      return;
    }

    try {
      let text = '';
      
      const systemPrompt = `You are an expert IT technician assistant working for Sisters of Mary School-Girlstown, Inc. 
Your job is to help technicians troubleshoot hardware and software issues on workstations. Keep your answers concise, practical, and step-by-step.

[Current Context: ${contextString}]`;

      const tryGemini = async () => {
        if (!apiKey) throw new Error("Gemini key not configured");
        const genAI = new GoogleGenerativeAI(apiKey);
        const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
        const fullPrompt = `${systemPrompt}\n\nUser question: ${userMessage}`;
        const result = await model.generateContent(fullPrompt);
        const response = await result.response;
        return response.text();
      };

      const tryOpenAI = async () => {
        if (!openAiKey) throw new Error("OpenAI key not configured");
        const response = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${openAiKey}`
          },
          body: JSON.stringify({
            model: "gpt-4o-mini",
            messages: [
              { role: "system", content: systemPrompt },
              { role: "user", content: userMessage }
            ]
          })
        });
        
        if (!response.ok) {
          const errData = await response.json().catch(() => ({}));
          throw new Error(`OpenAI Error: ${errData.error?.message || response.statusText}`);
        }
        
        const data = await response.json();
        return data.choices[0].message.content;
      };

      const tryGroq = async () => {
        if (!groqKey) throw new Error("Groq key not configured");
        const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${groqKey}`
          },
          body: JSON.stringify({
            model: "llama-3.1-8b-instant",
            messages: [
              { role: "system", content: systemPrompt },
              { role: "user", content: userMessage }
            ]
          })
        });
        
        if (!response.ok) {
          const errData = await response.json().catch(() => ({}));
          throw new Error(`Groq Error: ${errData.error?.message || response.statusText}`);
        }
        
        const data = await response.json();
        return data.choices[0].message.content;
      };

      // Cascade logic
      const errors: string[] = [];
      try {
        text = await tryGemini();
      } catch (e: any) {
        if (apiKey) errors.push(e.message);
        try {
          if (apiKey) console.log('Gemini failed, attempting fallback to OpenAI...');
          text = await tryOpenAI();
        } catch (e2: any) {
          if (openAiKey) errors.push(e2.message);
          try {
            if (openAiKey) console.log('OpenAI failed, attempting fallback to Groq...');
            text = await tryGroq();
          } catch (e3: any) {
            if (groqKey) errors.push(e3.message);
            throw new Error(`All configured AI providers failed. Errors: ${errors.join(' | ')}`);
          }
        }
      }

      setMessages(prev => [...prev, { role: 'model', content: text }]);
    } catch (error: any) {
      console.error('AI Chatbot Error:', error);
      setMessages(prev => [...prev, { role: 'model', content: `Sorry, I encountered an error: ${error.message}` }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      {/* Floating Action Button */}
      <button
        onClick={() => setIsOpen(true)}
        className={`fixed bottom-6 right-6 w-14 h-14 bg-blue-600 hover:bg-blue-700 text-white rounded-full shadow-lg flex items-center justify-center transition-transform hover:scale-105 z-50 ${isOpen ? 'scale-0' : 'scale-100'}`}
        aria-label="Open AI Assistant"
      >
        <MessageSquare className="w-6 h-6" />
      </button>

      {/* Chat Window */}
      <div 
        className={`fixed bottom-6 right-6 w-80 sm:w-96 bg-white rounded-2xl shadow-2xl border border-gray-200 flex flex-col transition-all duration-300 transform origin-bottom-right z-50 ${isOpen ? 'scale-100 opacity-100' : 'scale-0 opacity-0 pointer-events-none'}`}
        style={{ height: '500px', maxHeight: 'calc(100vh - 48px)' }}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 bg-blue-600 text-white rounded-t-2xl">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center">
              <Bot className="w-5 h-5" />
            </div>
            <h3 className="font-bold">AI Assistant</h3>
          </div>
          <button 
            onClick={() => setIsOpen(false)}
            className="p-1 hover:bg-white/20 rounded-md transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50">
          {messages.map((msg, index) => (
            <div 
              key={index}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div className={`flex max-w-[85%] gap-2 ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                <div className={`w-6 h-6 shrink-0 rounded-full flex items-center justify-center mt-1 ${msg.role === 'user' ? 'bg-blue-100 text-blue-600' : 'bg-gray-200 text-gray-600'}`}>
                  {msg.role === 'user' ? <User className="w-3.5 h-3.5" /> : <Bot className="w-3.5 h-3.5" />}
                </div>
                <div 
                  className={`p-3 rounded-2xl text-sm ${
                    msg.role === 'user' 
                      ? 'bg-blue-600 text-white rounded-tr-sm' 
                      : 'bg-white border border-gray-200 text-gray-800 rounded-tl-sm shadow-sm'
                  }`}
                  style={{ whiteSpace: 'pre-wrap' }}
                >
                  {msg.content}
                </div>
              </div>
            </div>
          ))}
          {isLoading && (
            <div className="flex justify-start">
              <div className="flex max-w-[85%] gap-2 flex-row">
                <div className="w-6 h-6 shrink-0 rounded-full flex items-center justify-center mt-1 bg-gray-200 text-gray-600">
                  <Bot className="w-3.5 h-3.5" />
                </div>
                <div className="p-3 rounded-2xl bg-white border border-gray-200 text-gray-800 rounded-tl-sm shadow-sm flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                  <span className="text-sm text-gray-500">Thinking...</span>
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <div className="p-3 bg-white border-t border-gray-200 rounded-b-2xl">
          <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-full p-1 pr-1.5">
            <input 
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              placeholder="Ask for troubleshooting help..."
              className="flex-1 bg-transparent border-none focus:outline-none focus:ring-0 text-sm px-3 py-2"
            />
            <button
              onClick={handleSend}
              disabled={!input.trim() || isLoading}
              className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center shrink-0 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-blue-700 transition-colors"
            >
              <Send className="w-4 h-4 ml-0.5" />
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
