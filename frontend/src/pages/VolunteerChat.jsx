import { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { Send, MessageSquare, Users, Shield, Loader2, AlertCircle } from 'lucide-react';
import socket from '../socket';

const VolunteerChat = () => {
    const { user } = useAuth();
    const [squad, setSquad] = useState(null);
    const [messages, setMessages] = useState([]);
    const [text, setText] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const bottomRef = useRef(null);
    const inputRef = useRef(null);

    const fetchSquad = async () => {
        try {
            setLoading(true);
            const config = { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } };
            const res = await axios.get('http://localhost:5000/api/squads/my-squad', config);
            setSquad(res.data);

            // Check cache for this specific squad
            if (window._chatCache && window._chatCache[res.data._id]) {
                setMessages(window._chatCache[res.data._id]);
            }
        } catch (err) {
            console.error('Squad sync failed:', err);
            setError(err.response?.status === 404 ? 'No squad assignment found' : 'System synchronization failed');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (user) fetchSquad();
    }, [user]);

    // Socket logic
    useEffect(() => {
        if (!user || !squad) return;

        socket.emit('join_volunteer_chat', {
            userId: user._id,
            name: user.name,
            role: user.role,
            squadId: squad._id
        });

        const handleHistory = (history) => {
            setMessages(history);
            if (!window._chatCache) window._chatCache = {};
            window._chatCache[squad._id] = history;
        };

        const handleMessage = (msg) => {
            setMessages(prev => {
                const updated = [...prev, msg];
                if (!window._chatCache) window._chatCache = {};
                window._chatCache[squad._id] = updated;
                return updated;
            });
        };

        socket.on('volunteer_chat_history', handleHistory);
        socket.on('volunteer_chat_message', handleMessage);

        return () => {
            socket.off('volunteer_chat_history', handleHistory);
            socket.off('volunteer_chat_message', handleMessage);
        };
    }, [user, squad?._id]);

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const sendMessage = (e) => {
        e.preventDefault();
        const trimmed = text.trim();
        if (!trimmed || !squad) return;

        socket.emit('volunteer_chat_send', {
            senderId: user._id,
            senderName: user.name,
            senderRole: user.role,
            squadId: squad._id,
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

    if (loading && !squad) return (
        <div className="absolute inset-0 flex flex-col justify-center items-center bg-[#F8FAF8] font-body">
            <Loader2 className="animate-spin text-[#2D6B2D] mb-4" size={32} />
            <p className="text-[#2D6B2D] text-[10px] font-black uppercase tracking-[0.4em]">Synchronizing Secure Feed...</p>
        </div>
    );

    if (error) return (
        <div className="absolute inset-0 flex flex-col justify-center items-center bg-[#F8FAF8] font-body px-6 text-center">
            <AlertCircle className="text-rose-500 mb-6" size={48} />
            <h2 className="text-xl font-black text-[#1B3D1B] uppercase tracking-tight mb-2">{error}</h2>
            <p className="text-[10px] font-black text-[#82B882] uppercase tracking-[0.2em] mb-10 italic">Tactical communication requires squad assignment.</p>
            <button
                onClick={() => window.history.back()}
                className="px-8 py-3.5 bg-[#1B3D1B] text-white rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-black transition-all shadow-lg active:scale-95"
            >
                Return to Dashboard
            </button>
        </div>
    );

    return (
        <div className="absolute inset-0 bg-[#F5F8F5] flex flex-col font-body">
            {/* Header */}
            <div className="bg-white border-b border-[#C8DCC8]/50 px-3 lg:px-6 pt-2 pb-4 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-4">
                    <div className="h-10 w-10 bg-[#F8FAF8] border-2 border-[#C8DCC8]/30 rounded-2xl flex items-center justify-center text-[#2D6B2D]">
                        <Users size={20} />
                    </div>
                    <div className="flex flex-col">
                        <h1 className="text-lg font-black text-[#1B3D1B] uppercase tracking-tight leading-none">{squad?.name || 'Squad Channel'}</h1>
                        <p className="text-[9px] font-black text-[#82B882] uppercase tracking-[0.2em] mt-1.5 flex items-center gap-2">
                            <div className="h-1 w-1 bg-green-500 rounded-full shadow-[0_0_4px_#22c55e]"></div>
                            Sector {squad?.zone || 'Active'} • Operational
                        </p>
                    </div>
                </div>

                <div className="flex flex-col items-end">
                    <span className="text-[8px] font-black text-[#82B882] uppercase tracking-widest mb-1">Squad Leader</span>
                    <span className="text-[10px] font-black text-[#1B3D1B] uppercase tracking-widest bg-[#F8FAF8] px-3 py-1 rounded-lg border border-[#C8DCC8]/40">
                        {squad?.leader?.name || 'Unassigned'}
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
                    if (msg.type === 'system') {
                        return (
                            <div key={i} className="flex justify-center my-2 animate-in fade-in zoom-in-95 duration-300">
                                <span className="text-[8px] font-black text-[#82B882] uppercase tracking-[0.3em] bg-[#F8FAF8] border border-[#C8DCC8] rounded-full px-5 py-2 shadow-sm italic">
                                    {msg.text}
                                </span>
                            </div>
                        );
                    }

                    const mine = isMe(msg);
                    const isLead = msg.senderRole === 'team_lead';

                    return (
                        <div key={i} className={`flex gap-3 animate-in fade-in slide-in-from-bottom-2 duration-300 ${mine ? 'flex-row-reverse' : 'flex-row'}`}>
                            {/* Avatar */}
                            <div className={`h-9 w-9 lg:h-10 lg:w-10 rounded-2xl flex items-center justify-center font-black text-xs lg:text-sm shrink-0 shadow-sm transition-all ${mine ? 'bg-[#2D6B2D] text-white' : isLead ? 'bg-[#1B3D1B] text-white' : 'bg-white border-2 border-[#C8DCC8] text-[#1B3D1B]'}`}>
                                {msg.senderName?.charAt(0).toUpperCase()}
                            </div>

                            {/* Bubble */}
                            <div className={`max-w-[80%] lg:max-w-[70%] flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
                                <div className="flex items-center gap-2 mb-1.5 px-1.5">
                                    <span className={`text-[9px] font-black uppercase tracking-widest flex items-center gap-2 ${mine ? 'text-[#1B3D1B] order-2' : isLead ? 'text-[#1B3D1B]' : 'text-[#4A8A4A]'}`}>
                                        {mine ? 'You' : msg.senderName}
                                        {isLead && !mine && <span className="text-[7px] bg-[#1B3D1B] text-white px-1.5 py-0.5 rounded border border-white/10 flex items-center gap-1"><Shield size={8} /> Team Lead</span>}
                                    </span>
                                    <span className="text-[8px] text-[#A5C8A5] font-black">{formatTime(msg.timestamp)}</span>
                                </div>
                                <div className={`px-5 py-3.5 min-w-[80px] rounded-[1.5rem] text-[14px] font-semibold leading-relaxed shadow-sm transition-all ${mine
                                    ? 'bg-[#2D6B2D] text-white rounded-tr-sm border border-[#1B3D1B]/5'
                                    : isLead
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
                            placeholder="Message your squad..."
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
                        Channel restricted to <span className="text-[#1B3D1B]">{squad?.name || 'Assigned Personnel'}</span>
                    </p>
                    <div className="h-[1px] flex-1 bg-gradient-to-l from-transparent to-[#C8DCC8]"></div>
                </div>
            </div>
        </div>
    );
};

export default VolunteerChat;
