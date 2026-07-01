import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { Send, MessageSquare, Circle } from 'lucide-react';
import socket from '../socket';

const AdminChat = () => {
    const { user } = useAuth();
    const [messages, setMessages] = useState([]);
    const [text, setText] = useState('');
    const [joined, setJoined] = useState(false);
    const bottomRef = useRef(null);
    const inputRef = useRef(null);

    // Join room on mount
    useEffect(() => {
        if (!user) return;

        socket.emit('join_admin_chat', {
            userId: user._id,
            name: user.name,
            role: user.role,
        });
        setJoined(true);

        // Receive history when first joining
        socket.on('chat_history', (history) => {
            setMessages(history);
        });

        // Receive live messages
        socket.on('admin_chat_message', (msg) => {
            setMessages((prev) => [...prev, msg]);
        });

        return () => {
            socket.off('chat_history');
            socket.off('admin_chat_message');
        };
    }, [user]);

    // Scroll to bottom on new message
    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const sendMessage = (e) => {
        e.preventDefault();
        const trimmed = text.trim();
        if (!trimmed) return;

        socket.emit('admin_chat_send', {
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

    return (
        <div className="absolute inset-0 bg-[#F8FAF8] flex flex-col font-body">

            {/* Header */}
            <div className="bg-white border-b border-[#C8DCC8]/50 px-3 lg:px-5 pt-2 pb-3 flex items-center gap-4 shrink-0">
                <MessageSquare size={24} className="text-[#1B3D1B]" />
                <div>
                    <h1 className="text-xl font-black text-[#1B3D1B] uppercase tracking-tight leading-none">Admin Chat</h1>
                    <p className="text-[11px] font-bold text-[#82B882] uppercase tracking-[0.2em] mt-1.5">Command Channel</p>
                </div>
            </div>

            {/* Messages area */}
            <div className="flex-1 overflow-y-auto px-4 lg:px-6 py-6 space-y-4 max-w-full w-full mx-auto">
                {messages.length === 0 && (
                    <div className="flex flex-col items-center justify-center h-64 gap-4 opacity-40">
                        <MessageSquare size={40} className="text-[#C8DCC8]" />
                        <p className="text-[11px] font-black text-[#82B882] uppercase tracking-widest text-center">
                            No messages yet.<br />Start the conversation.
                        </p>
                    </div>
                )}

                {messages.map((msg, i) => {
                    if (msg.type === 'system') {
                        return (
                            <div key={i} className="flex justify-center">
                                <span className="text-[9px] font-black text-[#82B882] uppercase tracking-[0.25em] bg-[#F5F8F5] border border-[#C8DCC8] rounded-full px-4 py-1.5">
                                    {msg.text}
                                </span>
                            </div>
                        );
                    }

                    const mine = isMe(msg);
                    return (
                        <div key={i} className={`flex gap-3 ${mine ? 'flex-row-reverse' : 'flex-row'}`}>
                            {/* Avatar */}
                            <div className={`h-9 w-9 rounded-xl flex items-center justify-center font-black text-xs shrink-0 shadow-sm ${mine ? 'bg-[#1B3D1B] text-white' : 'bg-white border-2 border-[#C8DCC8] text-[#1B3D1B]'}`}>
                                {msg.senderName?.charAt(0).toUpperCase()}
                            </div>

                            {/* Bubble */}
                            <div className={`max-w-[72%] flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
                                <div className="flex items-center gap-2 mb-1.5">
                                    <span className={`text-[9px] font-black uppercase tracking-widest ${mine ? 'text-[#1B3D1B] order-2' : 'text-[#2D6B2D]'}`}>
                                        {mine ? 'You' : msg.senderName}
                                    </span>
                                    <span className="text-[8px] text-[#C8DCC8] font-bold">{formatTime(msg.timestamp)}</span>
                                </div>
                                <div className={`px-5 py-3.5 rounded-2xl text-sm font-semibold leading-relaxed shadow-sm ${mine
                                    ? 'bg-[#1B3D1B] text-white rounded-tr-sm'
                                    : 'bg-white border-2 border-[#C8DCC8] text-[#1B3D1B] rounded-tl-sm'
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
            <div className="bg-white border-t-2 border-[#C8DCC8] px-4 lg:px-6 py-4 shrink-0">
                <form onSubmit={sendMessage} className="max-w-full mx-auto flex items-center gap-3">
                    <input
                        ref={inputRef}
                        type="text"
                        value={text}
                        onChange={(e) => setText(e.target.value)}
                        placeholder="Type a message..."
                        className="flex-1 bg-[#F5F8F5] border-2 border-[#C8DCC8] rounded-2xl px-5 py-3.5 text-sm font-semibold text-[#1B3D1B] placeholder-[#82B882]/60 focus:outline-none focus:border-[#2D6B2D] focus:ring-4 focus:ring-[#2D6B2D]/10 transition-all"
                        autoFocus
                    />
                    <button
                        type="submit"
                        disabled={!text.trim()}
                        className="h-12 w-12 flex items-center justify-center rounded-2xl bg-[#1B3D1B] text-white shadow-lg hover:bg-black transition-all active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
                    >
                        <Send size={18} />
                    </button>
                </form>
            </div>
        </div>
    );
};

export default AdminChat;
