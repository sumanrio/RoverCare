import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import { Info, ExternalLink, Send, Shield, Users, Heart, Zap, Camera, Loader2, Check } from 'lucide-react';

const About = () => {
    const { user } = useAuth();
    const [qrCodes, setQrCodes] = useState({ qrGeneral: null, qrTeamLead: null, qrVolunteer: null });
    const [uploading, setUploading] = useState({ team_lead: false, volunteer: false });
    const teamLeadInput = useRef(null);
    const volunteerInput = useRef(null);

    useEffect(() => {
        fetchQRCodes();
    }, []);

    const fetchQRCodes = async () => {
        try {
            const res = await axios.get('http://localhost:5000/api/settings/qr');
            if (res.data.success) {
                setQrCodes({
                    qrGeneral: res.data.qrGeneral,
                    qrTeamLead: res.data.qrTeamLead,
                    qrVolunteer: res.data.qrVolunteer
                });
            }
        } catch (err) {
            console.error('Error fetching QR codes:', err);
        }
    };

    const handleUpload = async (role, file) => {
        if (!file) return;
        setUploading(prev => ({ ...prev, [role]: true }));
        const formData = new FormData();
        formData.append('role', role);
        formData.append('qrImage', file);

        try {
            const token = localStorage.getItem('token');
            const res = await axios.post('http://localhost:5000/api/settings/qr', formData, {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'multipart/form-data'
                }
            });
            if (res.data.success) {
                fetchQRCodes();
            }
        } catch (err) {
            console.error('Upload failed:', err);
            const errorMsg = err.response?.data?.message || 'Upload failed. Must be an image and you must be an admin.';
            alert(errorMsg);
        } finally {
            setUploading(prev => ({ ...prev, [role]: false }));
        }
    };

    const getRoleContent = () => {
        switch (user?.role) {
            case 'superadmin':
            case 'admin':
                return {
                    title: 'Admin Command HQ',
                    description: 'Welcome to the core of the RoverCare network. As an administrator, you oversee the tactical deployment of resources and manage the safety of our canine units across all sectors.',
                    telegramLink: 'https://t.me/RoverCareHQ',
                    qrKey: 'qrGeneral',
                    roleColor: '#1B3D1B',
                    icon: <Shield size={40} className="text-[#1B3D1B]" />,
                    features: [
                        'Global fleet management and routing.',
                        'Real-time mission monitoring and extraction.',
                        'Strategic resource allocation across zones.'
                    ]
                };
            case 'team_lead':
                return {
                    title: 'Strategic Sector Command',
                    description: 'You are the backbone of sector operations. Your leadership ensures that every volunteer under your command is supported, and every rescue mission in your zone is executed with precision.',
                    telegramLink: 'https://t.me/rovercare_alerts_chennai',
                    qrKey: 'qrTeamLead',
                    roleColor: '#2D6B2D',
                    icon: <Users size={40} className="text-[#2D6B2D]" />,
                    features: [
                        'Direct squad coordination and support.',
                        'Zone-wide mission oversight and escalation.',
                        'Secure communication with HQ Command.'
                    ]
                };
            default: // Volunteer
                return {
                    title: 'Tactical Rescue Unit',
                    description: 'You are the feet on the ground. Your dedication and quick response are what save lives. Stay connected with your squad and stay alert for new missions in your assigned sector.',
                    telegramLink: 'https://t.me/rover_care_volunteers',
                    qrKey: 'qrVolunteer',
                    roleColor: '#4A8A4A',
                    icon: <Heart size={40} className="text-[#1B3D1B]" />,
                    features: [
                        'Direct mission alerts and navigation.',
                        'Real-time reporting and evidence upload.',
                        'Community support within your squad.'
                    ]
                };
        }
    };

    const content = getRoleContent();
    if (!user || !content) return null;

    return (
        <div className="min-h-full bg-[#fcfdfc] pt-3 pb-10 px-6 lg:px-10 font-body">
            <div className="w-full mx-auto space-y-6">

                {/* Tactical Header - Balanced Straight Line */}
                <div className="flex items-center justify-between gap-4 pb-3 border-b border-[#C8DCC8]/40">
                    <div className="flex flex-col">
                        <span className="text-[7px] font-black text-[#82B882] uppercase tracking-[0.4em] mb-0.5">Operational Briefing</span>
                        <h1 className="text-base lg:text-lg font-black text-[#1B3D1B] uppercase tracking-tight leading-none" style={{ fontFamily: "'Outfit', sans-serif" }}>
                            {content.title}
                        </h1>
                    </div>

                    <div className="flex items-center gap-2 flex-shrink-0">
                        <div className="h-7 w-7 bg-white rounded-lg border border-[#C8DCC8] flex items-center justify-center text-[#2D6B2D] shadow-sm"><Shield size={14} /></div>
                        <div className="h-7 w-7 bg-white rounded-lg border border-[#C8DCC8] flex items-center justify-center text-[#2D6B2D] shadow-sm"><Heart size={14} /></div>
                        <div className="h-7 w-7 bg-white rounded-lg border border-[#C8DCC8] flex items-center justify-center text-[#2D6B2D] shadow-sm"><Zap size={14} /></div>
                    </div>
                </div>

                {/* Content based on Role */}
                {!(user?.role === 'admin' || user?.role === 'superadmin') ? (
                    <>
                        {/* Important Reminder for Volunteers/TLs */}
                        {(user?.role === 'volunteer' || user?.role === 'team_lead') && (
                            <div className="bg-[#1B3D1B] p-4 rounded-xl flex items-center gap-4 shadow-xl shadow-[#1B3D1B]/10 border border-white/5 animate-in fade-in slide-in-from-top-2 duration-500">
                                <div className="h-8 w-8 bg-white/10 rounded-lg flex items-center justify-center flex-shrink-0">
                                    <Send size={16} className="text-[#82B882]" />
                                </div>
                                <p className="text-[11px] lg:text-xs font-black text-white/90 uppercase tracking-[0.2em] leading-relaxed">
                                    <span className="text-[#82B882]">Mandatory Requirement:</span> Every {user?.role?.replace('_', ' ')} must join the Telegram channel for real-time mission dispatch.
                                </p>
                            </div>
                        )}

                        <div className="grid lg:grid-cols-12 gap-8 items-start">
                            {/* Left: Brief & Protocols */}
                            <div className="lg:col-span-7 space-y-8">
                                <div className="bg-white rounded-[24px] p-8 border border-[#C8DCC8]/60 shadow-sm relative overflow-hidden group">
                                    <div className="absolute top-0 right-0 w-48 h-48 bg-[#fcfdfc] rounded-full -translate-y-1/2 translate-x-1/2 opacity-50"></div>
                                    <div className="relative z-10">
                                        <p className="text-lg text-[#1B3D1B] font-bold leading-relaxed mb-8">
                                            {content.description}
                                        </p>
                                        <div className="space-y-4 mb-8">
                                            {content.features.map((f, i) => (
                                                <div key={i} className="flex items-center gap-4 group">
                                                    <div className="w-1.5 h-1.5 bg-[#82B882] rounded-full group-hover:scale-150 transition-transform"></div>
                                                    <span className="text-[11px] font-black text-[#4A8A4A] uppercase tracking-widest">{f}</span>
                                                </div>
                                            ))}
                                        </div>
                                        <a
                                            href={content.telegramLink}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="flex items-center justify-center gap-3 w-full sm:w-auto sm:inline-flex px-8 py-4 bg-[#1B3D1B] text-white rounded-2xl font-black text-xs uppercase tracking-[0.2em] hover:bg-black transition-all hover:shadow-2xl hover:shadow-[#1B3D1B]/30"
                                        >
                                            <Send size={18} />
                                            Launch Telegram Interface
                                            <ExternalLink size={14} className="opacity-40" />
                                        </a>
                                    </div>
                                </div>
                            </div>

                            {/* Right: QR Code */}
                            <div className="lg:col-span-5">
                                <div className="bg-white rounded-[24px] p-8 border-2 border-[#1B3D1B] shadow-2xl relative">
                                    <div className="flex flex-col items-center text-center">
                                        <h3 className="text-[10px] font-black text-[#1B3D1B] uppercase tracking-[0.3em] mb-6">Quick-Join QR Protocol</h3>

                                        <div className="p-4 bg-white border border-[#C8DCC8] rounded-[24px] mb-6 shadow-inner relative group">
                                            <img
                                                src={qrCodes[content.qrKey] ? `http://localhost:5000${qrCodes[content.qrKey]}?t=${Date.now()}` : `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(content.telegramLink)}&color=1B3D1B&bgcolor=ffffff&margin=10`}
                                                alt="Telegram QR"
                                                className="h-32 w-32 md:h-40 md:w-40 object-contain"
                                            />
                                            {!qrCodes[content.qrKey] && (
                                                <div className="absolute inset-0 flex items-center justify-center bg-white/10 backdrop-blur-[1px] opacity-0 group-hover:opacity-100 transition-opacity rounded-[24px]">
                                                    <span className="text-[8px] font-black uppercase text-[#1B3D1B]/40">Auto-Generated</span>
                                                </div>
                                            )}
                                        </div>

                                        <p className="text-[10px] font-bold text-[#4A8A4A] uppercase tracking-widest leading-relaxed px-4">
                                            Scan with your mobile device to bridge the tactical connection instantly.
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </>
                ) : (
                    /* Admin View - Only Upload Center */
                    <div className="max-w-4xl mx-auto pt-10 animate-in fade-in slide-in-from-bottom-4 duration-700">
                        <div className="bg-white rounded-[32px] p-10 border border-[#C8DCC8]/60 shadow-xl shadow-[#1B3D1B]/5 space-y-8">
                            <div className="text-center space-y-2">
                                <div className="inline-flex p-3 rounded-2xl bg-[#E8F5E9] text-[#2D6B2D] mb-2 border border-[#C8DCC8]/40">
                                    <Shield size={24} />
                                </div>
                                <h3 className="text-xl font-black text-[#1B3D1B] uppercase tracking-tight">QR Resource Command</h3>
                                <p className="text-[10px] font-black text-[#82B882] uppercase tracking-[0.3em]">Operational QR Dispatch Center</p>
                            </div>

                            <div className="grid md:grid-cols-2 gap-8">
                                {/* Upload Team Lead QR */}
                                <div className="bg-[#fcfdfc] p-8 rounded-[24px] border border-[#C8DCC8]/40 space-y-4 hover:border-[#2D6B2D]/50 transition-all group">
                                    <div className="flex items-center justify-between">
                                        <span className="text-[10px] font-black text-[#1B3D1B] uppercase tracking-widest">Team Lead Channel</span>
                                        {qrCodes.qrTeamLead ? (
                                            <div className="h-2 w-2 bg-green-500 rounded-full shadow-[0_0_8px_#22c55e]"></div>
                                        ) : (
                                            <div className="h-2 w-2 bg-[#C8DCC8] rounded-full"></div>
                                        )}
                                    </div>
                                    <input type="file" ref={teamLeadInput} className="hidden" accept="image/*" onChange={(e) => handleUpload('team_lead', e.target.files[0])} />
                                    <button
                                        onClick={() => teamLeadInput.current?.click()}
                                        disabled={uploading.team_lead}
                                        className="w-full py-6 bg-white border-2 border-dashed border-[#C8DCC8] rounded-2xl group-hover:border-[#2D6B2D] transition-all flex flex-col items-center gap-3"
                                    >
                                        {uploading.team_lead ? <Loader2 size={24} className="animate-spin text-[#2D6B2D]" /> : <><Camera size={24} className="text-[#82B882] group-hover:text-[#2D6B2D]" /><span className="text-[10px] font-black uppercase tracking-widest text-[#82B882] group-hover:text-[#1B3D1B]">Select QR Image</span></>}
                                    </button>
                                    <p className="text-[9px] text-center font-bold text-[#82B882] uppercase tracking-widest">
                                        {qrCodes.qrTeamLead ? 'Current QR is Active' : 'No custom QR uploaded'}
                                    </p>
                                </div>

                                {/* Upload Volunteer QR */}
                                <div className="bg-[#fcfdfc] p-8 rounded-[24px] border border-[#C8DCC8]/40 space-y-4 hover:border-[#2D6B2D]/50 transition-all group">
                                    <div className="flex items-center justify-between">
                                        <span className="text-[10px] font-black text-[#1B3D1B] uppercase tracking-widest">Volunteer Channel</span>
                                        {qrCodes.qrVolunteer ? (
                                            <div className="h-2 w-2 bg-green-500 rounded-full shadow-[0_0_8px_#22c55e]"></div>
                                        ) : (
                                            <div className="h-2 w-2 bg-[#C8DCC8] rounded-full"></div>
                                        )}
                                    </div>
                                    <input type="file" ref={volunteerInput} className="hidden" accept="image/*" onChange={(e) => handleUpload('volunteer', e.target.files[0])} />
                                    <button
                                        onClick={() => volunteerInput.current?.click()}
                                        disabled={uploading.volunteer}
                                        className="w-full py-6 bg-white border-2 border-dashed border-[#C8DCC8] rounded-2xl group-hover:border-[#2D6B2D] transition-all flex flex-col items-center gap-3"
                                    >
                                        {uploading.volunteer ? <Loader2 size={24} className="animate-spin text-[#2D6B2D]" /> : <><Camera size={24} className="text-[#82B882] group-hover:text-[#2D6B2D]" /><span className="text-[10px] font-black uppercase tracking-widest text-[#82B882] group-hover:text-[#1B3D1B]">Select QR Image</span></>}
                                    </button>
                                    <p className="text-[9px] text-center font-bold text-[#82B882] uppercase tracking-widest">
                                        {qrCodes.qrVolunteer ? 'Current QR is Active' : 'No custom QR uploaded'}
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* Tactical Footer */}
                <div className="pt-12 text-center flex flex-col items-center gap-4 opacity-30">
                    <div className="flex items-center gap-6">
                        <div className="h-px w-20 bg-[#1B3D1B]"></div>
                        <img src="/rc-logo.png" alt="" className="h-6 w-6 grayscale invert" />
                        <div className="h-px w-20 bg-[#1B3D1B]"></div>
                    </div>
                    <span className="text-[9px] font-black uppercase tracking-[0.6em] text-[#1B3D1B]">RoverCare Unified Interface • 2026</span>
                </div>
            </div>
        </div>
    );
};

export default About;
