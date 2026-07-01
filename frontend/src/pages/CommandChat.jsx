import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { Send, MessageSquare, Shield, Loader2, AlertCircle, Terminal } from 'lucide-react';
import socket from '../socket';

const CommandChat = () => {
    const { user } = useAuth();
    const [messages, setMessages] = useState(window._commandChatCache || []);
    const [text, setText] = useState('');
    const [loading, setLoading] = useState(true);
    const bottomRef = useRef(null);
    const inputRef = useRef(null);

    // Filter access
    const hasAccess = ['admin', 'superadmin', 'team_lead'].includes(user?.role);

    useEffect(() => {
        if (!user) return;

        if (!hasAccess) {
            setLoading(false);
            return;
        }

        // Connection fallback if socket is slow to return history
        const fallback = setTimeout(() => setLoading(false), 2000);

        socket.emit('join_command_chat', {
            userId: user._id,
            name: user.name,
            role: user.role,
        });

        const handleHistory = (history) => {
            clearTimeout(fallback);
            setMessages(history);
            window._commandChatCache = history;
            setLoading(false);
        };

        const handleMessage = (msg) => {
            setMessages(prev => {
                const updated = [...prev, msg];
                window._commandChatCache = updated;
                return updated;
            });
        };

        socket.on('command_chat_history', handleHistory);
        socket.on('command_chat_message', handleMessage);

        return () => {
            clearTimeout(fallback);
            socket.off('command_chat_history', handleHistory);
            socket.off('command_chat_message', handleMessage);
        };
    }, [user, hasAccess]);

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const sendMessage = (e) => {
        e.preventDefault();
        const trimmed = text.trim();
        if (!trimmed) return;

        socket.emit('command_chat_send', {
            senderId: user._id,
            senderName: user.name,
            senderRole: user.role,
            text: trimmed,
        });
        setText('');
        inputRef.current?.focus();
    };

    const formatTime = (iso) => {
        const d = new Date(iso);
        return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };

    const isMe = (msg) => msg.senderId === user?._id;

    if (!hasAccess && !loading) return (
        <div className="absolute inset-0 flex flex-col justify-center items-center bg-[#F8FAF8] font-body px-6 text-center">
            <AlertCircle className="text-rose-500 mb-6" size={48} />
            <h2 className="text-xl font-black text-[#1B3D1B] uppercase tracking-tight mb-2">Access Denied</h2>
            <p className="text-[10px] font-black text-[#82B882] uppercase tracking-[0.2em] mb-10 italic">Command clearance level required.</p>
            <button
                onClick={() => window.history.back()}
                className="px-8 py-3.5 bg-[#1B3D1B] text-white rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-black transition-all shadow-lg active:scale-95"
            >
                Return to Dashboard
            </button>
        </div>
    );

    if (loading && messages.length === 0) return (
        <div className="absolute inset-0 flex flex-col justify-center items-center bg-[#F8FAF8] font-body">
            <Loader2 className="animate-spin text-[#2D6B2D] mb-4" size={32} />
            <p className="text-[#2D6B2D] text-[10px] font-black uppercase tracking-[0.4em]">Synchronizing Secure Feed...</p>
        </div>
    );

    return (
        <div className="absolute inset-0 bg-[#F5F8F5] flex flex-col font-body">
            {/* Header */}
            <div className="bg-white border-b border-[#C8DCC8]/50 px-3 lg:px-6 pt-2 pb-4 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-4">
                    <div className="h-10 w-10 bg-[#F8FAF8] border-2 border-[#C8DCC8]/30 rounded-2xl flex items-center justify-center text-[#2D6B2D]">
                        <Shield size={20} />
                    </div>
                    <div className="flex flex-col">
                        <h1 className="text-lg font-black text-[#1B3D1B] uppercase tracking-tight leading-none">ADMIN-TEAM LEAD CHAT SYSTEM</h1>
                        <p className="text-[9px] font-black text-[#82B882] uppercase tracking-[0.2em] mt-1.5 flex items-center gap-2">
                            <div className="h-1 w-1 bg-green-500 rounded-full shadow-[0_0_4px_#22c55e]"></div>
                            HQ Node • Secured Feed
                        </p>
                    </div>
                </div>

                <div className="flex flex-col items-end">
                    <span className="text-[8px] font-black text-[#82B882] uppercase tracking-widest mb-1">Clearance</span>
                    <span className="text-[10px] font-black text-[#1B3D1B] uppercase tracking-widest bg-[#F8FAF8] px-3 py-1 rounded-lg border border-[#C8DCC8]/40">
                        Level Alpha
                    </span>
                </div>
            </div>

            {/* Messages area */}
            <div className="flex-1 overflow-y-auto px-4 lg:px-6 py-6 space-y-4 max-w-full w-full mx-auto custom-scrollbar">
                {messages.length === 0 && (
                    <div className="flex flex-col items-center justify-center h-64 gap-4 opacity-50">
                        <MessageSquare size={48} className="text-[#C8DCC8]" />
                        <p className="text-[10px] font-black text-[#2D6B2D] uppercase tracking-[0.2em] text-center">
                            Secure Channel Initialized.<br />No messages recorded.
                        </p>
                    </div>
                )}

                {messages.map((msg, i) => {
                    const mine = isMe(msg);
                    const isAdmin = ['admin', 'superadmin'].includes(msg.senderRole);

                    return (
                        <div key={i} className={`flex gap-3 animate-in fade-in slide-in-from-bottom-2 duration-300 ${mine ? 'flex-row-reverse' : 'flex-row'}`}>
                            {/* Avatar */}
                            <div className={`h-9 w-9 lg:h-10 lg:w-10 rounded-2xl flex items-center justify-center font-black text-xs lg:text-sm shrink-0 shadow-sm transition-all ${mine ? 'bg-[#2D6B2D] text-white' : isAdmin ? 'bg-[#1B3D1B] text-white' : 'bg-white border-2 border-[#C8DCC8] text-[#1B3D1B]'}`}>
                                {msg.senderName?.charAt(0).toUpperCase()}
                            </div>

                            {/* Bubble */}
                            <div className={`max-w-[80%] lg:max-w-[70%] flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
                                <div className="flex items-center gap-2 mb-1.5 px-1.5">
                                    <span className={`text-[9px] font-black uppercase tracking-widest flex items-center gap-2 ${mine ? 'text-[#1B3D1B] order-2' : isAdmin ? 'text-[#1B3D1B]' : 'text-[#4A8A4A]'}`}>
                                        {mine ? 'You' : msg.senderName}
                                        {isAdmin && !mine && <span className="text-[7px] bg-[#1B3D1B] text-white px-1.5 py-0.5 rounded border border-white/10 flex items-center gap-1"><Terminal size={8} /> HQ</span>}
                                    </span>
                                    <span className="text-[8px] text-[#A5C8A5] font-black">{formatTime(msg.timestamp)}</span>
                                </div>
                                <div className={`px-5 py-3.5 min-w-[80px] rounded-[1.5rem] text-[14px] font-semibold leading-relaxed shadow-sm transition-all ${mine
                                    ? 'bg-[#2D6B2D] text-white rounded-tr-sm border border-[#1B3D1B]/5'
                                    : isAdmin
                                        ? 'bg-[#1B3D1B] text-white rounded-tl-sm border border-black/10'
                                        : 'bg-white border-2 border-[#C8DCC8] text-[#1B3D1B] rounded-tl-sm hover:border-[#82B882]'
                                    }`}>
                                    {msg.text}
                                </div>
                            </div>
                        </div>
                    );
                })}

                <div ref={bottomRef} />
            </div>

            {/* Input bar */}
            <div className="bg-white border-t-2 border-[#C8DCC8]/40 px-4 lg:px-6 py-5 shrink-0 z-10 shadow-[0_-8px_30px_rgba(0,0,0,0.03)] rounded-t-[2.5rem]">
                <form onSubmit={sendMessage} className="max-w-full mx-auto flex items-center gap-3 relative">
                    <div className="relative flex-1 group">
                        <input
                            ref={inputRef}
                            type="text"
                            value={text}
                            onChange={(e) => setText(e.target.value)}
                            placeholder="Message the command team..."
                            className="w-full bg-[#F8FAF8] border-2 border-transparent hover:border-[#C8DCC8]/50 rounded-2xl pl-6 pr-16 py-4 text-[14px] font-semibold text-[#1B3D1B] placeholder-[#82B882]/60 focus:outline-none focus:bg-white focus:border-[#2D6B2D] focus:ring-4 focus:ring-[#2D6B2D]/5 transition-all shadow-inner"
                            autoFocus
                        />
                        <button
                            type="submit"
                            disabled={!text.trim()}
                            className="absolute right-2 top-1/2 -translate-y-1/2 h-10 w-10 flex items-center justify-center rounded-xl bg-[#2D6B2D] text-white hover:bg-[#1B3D1B] transition-all active:scale-95 disabled:opacity-0 disabled:scale-90 disabled:pointer-events-none shadow-lg shadow-[#2D6B2D]/20 group-focus-within:bg-[#2D6B2D]"
                        >
                            <Send size={18} className="ml-0.5" />
                        </button>
                    </div>
                </form>
                <div className="max-w-4xl mx-auto mt-3 flex items-center justify-center gap-3 opacity-60">
                    <div className="h-[1px] flex-1 bg-gradient-to-r from-transparent to-[#C8DCC8]"></div>
                    <p className="text-[8px] font-black text-[#A5C8A5] uppercase tracking-[0.25em]">
                        High-Level <span className="text-[#1B3D1B]">Encrypted Coordination Layer</span>
                    </p>
                    <div className="h-[1px] flex-1 bg-gradient-to-l from-transparent to-[#C8DCC8]"></div>
                </div>
            </div>
        </div>
    );
};

export default CommandChat;
