import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { locationsData } from '../utils/locations';
import { User, Mail, Lock, Phone, MapPin, ArrowRight, AlertCircle, ShieldCheck, RefreshCw, ChevronDown, Layers, Shield } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import translations from '../translations';

const CustomSelect = ({ label, icon: Icon, value, onChange, options, placeholder, disabled, required, slotNum }) => {
    const [isOpen, setIsOpen] = useState(false);
    const containerRef = useRef(null);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (containerRef.current && !containerRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleSelect = (val) => {
        onChange(val);
        setIsOpen(false);
    };

    return (
        <div className={`flex flex-col gap-1.5 relative transition-all duration-300 ${disabled ? 'opacity-40 grayscale pointer-events-none' : 'opacity-100'}`} ref={containerRef}>
            <label className="text-[10px] font-black text-[#4A8A4A] uppercase tracking-[0.15em] flex items-center gap-2">
                {slotNum}. {label}
                {disabled && <Lock size={10} className="text-[#2D6B2D]/40" />}
            </label>

            <div
                className={`relative group h-[44px] bg-white border-2 rounded-xl flex items-center cursor-pointer transition-all ${isOpen ? 'border-[#2D6B2D] ring-4 ring-[#2D6B2D]/10' : 'border-[#C8DCC8] hover:border-[#82B882]'}`}
                onClick={() => !disabled && setIsOpen(!isOpen)}
            >
                <div className="absolute left-4">
                    <Icon className={`${isOpen || value ? 'text-[#2D6B2D]' : 'text-[#82B882]'}`} size={16} />
                </div>

                <div className="pl-11 pr-10 text-sm font-semibold text-[#1B3D1B] truncate">
                    {value || <span className="text-[#82B882]/60">{placeholder}</span>}
                </div>

                <div className="absolute right-4 text-[#2D6B2D]/40 group-hover:text-[#2D6B2D] transition-transform duration-300" style={{ transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)' }}>
                    <ChevronDown size={16} />
                </div>
            </div>

            {/* Dropdown Menu */}
            {isOpen && (
                <div className="absolute top-[calc(100%+8px)] left-0 w-full bg-white border-2 border-[#C8DCC8] rounded-xl shadow-xl z-[100] overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                    <div className="max-h-[280px] overflow-y-auto scrollbar-thin scrollbar-thumb-[#C8DCC8] scrollbar-track-transparent">
                        {options.length === 0 ? (
                            <div className="px-4 py-3 text-xs font-bold text-[#82B882]/60 uppercase tracking-widest italic">No options available</div>
                        ) : (
                            options.map((opt) => (
                                <div
                                    key={opt}
                                    className={`px-4 py-3 text-sm font-semibold transition-colors cursor-pointer flex items-center gap-3 ${value === opt ? 'bg-[#2D6B2D]/10 text-[#2D6B2D] border-l-4 border-[#2D6B2D]' : 'text-[#1B3D1B] hover:bg-gray-50'}`}
                                    onClick={() => handleSelect(opt)}
                                >
                                    {opt}
                                </div>
                            ))
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

const Register = () => {
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [phone, setPhone] = useState('');
    const [district, setDistrict] = useState('');
    const [localBody, setLocalBody] = useState('');
    const [zone, setZone] = useState('');
    const [ward, setWard] = useState('');
    const [area, setArea] = useState('');
    const [otp, setOtp] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [otpSent, setOtpSent] = useState(false);
    const [devOtp, setDevOtp] = useState('');

    const navigate = useNavigate();
    const { lang } = useLanguage();
    const t = translations[lang];

    // Adaptive Selection Logic
    const districts = Object.keys(locationsData).sort();
    const localBodies = district ? Object.keys(locationsData[district]).sort() : [];
    const lbData = (district && localBody) ? locationsData[district][localBody] : null;

    // Numerical sort for zones if they exist
    const zones = lbData?.type === "Major Corporation"
        ? Object.keys(lbData.zones).sort((a, b) => {
            const numA = parseInt(a.match(/\d+/) || 0);
            const numB = parseInt(b.match(/\d+/) || 0);
            return numA - numB;
        })
        : [];

    const handleSendOtp = async (e) => {
        e.preventDefault();
        setError('');
        setDevOtp('');
        setLoading(true);
        try {
            const { data } = await axios.post('http://localhost:5000/api/auth/send-otp', {
                name, email, password, phone, district, localBody, zone, ward, area
            }, { headers: { 'Content-Type': 'application/json' } });

            // If email failed, backend returns the actual OTP as dev_otp
            if (data.dev_otp) {
                setDevOtp(data.dev_otp);
            }
            setOtpSent(true);
            setError('');
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to send OTP. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const handleVerifyOtp = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            const { data } = await axios.post('http://localhost:5000/api/auth/verify-otp', {
                email, otp
            }, { headers: { 'Content-Type': 'application/json' } });

            navigate('/login', { state: { successMessage: 'Account created successfully! You can log in to your account.' } });
        } catch (err) {
            setError(err.response?.data?.message || 'Verification failed. Incorrect OTP.');
        } finally {
            setLoading(false);
        }
    };

    const inputClass = "w-full pl-11 pr-4 py-2 bg-white border-2 border-[#C8DCC8] rounded-xl focus:outline-none focus:border-[#2D6B2D] focus:ring-4 focus:ring-[#2D6B2D]/10 transition-all font-semibold text-[#1B3D1B] text-sm placeholder-[#82B882]/60 shadow-sm";

    return (
        <div className="h-screen overflow-hidden flex font-body bg-[#F5F8F5]">

            {/* ── Left Panel — Dark Green ── */}
            <div className="hidden lg:flex lg:w-2/5 bg-[#1B3D1B] flex-col justify-between p-10 relative overflow-hidden">

                {/* Orbs */}
                <div className="absolute top-[-80px] left-[-80px] w-[360px] h-[360px] rounded-full bg-[#2D6B2D]/60 blur-[80px] pointer-events-none"></div>
                <div className="absolute bottom-[-60px] right-[-60px] w-[300px] h-[300px] rounded-full bg-[#82B882]/30 blur-[80px] pointer-events-none"></div>

                {/* Back button */}
                <button onClick={() => navigate('/')} className="relative z-10 text-white hover:text-white/80 transition-colors text-sm font-black uppercase tracking-widest flex items-center gap-1.5 w-fit">← Back</button>

                {/* Main copy */}
                <div className="relative z-10">
                    <p className="text-[#82B882] text-xs font-black uppercase tracking-[0.3em] mb-5">Rescue Squad Enlistment</p>
                    <h2 className="text-5xl font-black text-white leading-[1.05] tracking-tighter font-heading mb-6">
                        Be the reason<br />
                        <span className="text-[#82B882]">they make it.</span>
                    </h2>
                    <p className="text-[#C8DCC8]/60 font-semibold text-base leading-relaxed max-w-sm mb-10">
                        Join hundreds of verified field responders coordinating rescue missions around the clock.
                    </p>

                    {/* Perks */}
                    <div className="space-y-4 relative z-10">
                        {[
                            'Secure 2-Step Identity Verification',
                            'Direct Field Ops Support',
                            'Coordinated Rescue Logistics',
                        ].map((item, i) => (
                            <div key={i} className="flex items-center gap-3">
                                <div className="w-7 h-7 rounded-lg bg-[#82B882]/20 border border-[#82B882]/30 flex items-center justify-center shrink-0">
                                    <span className="text-[#82B882] text-xs font-black">{i + 1}</span>
                                </div>
                                <span className="text-[#C8DCC8]/70 text-xs font-bold uppercase tracking-widest">{item}</span>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Bottom quote */}
                <div className="relative z-10 border-t border-[#82B882]/20 pt-4">
                    <p className="text-[#C8DCC8]/40 text-[10px] font-bold italic">"Every volunteer multiplies the mission." — RoverCare</p>
                </div>
            </div>

            {/* ── Right Panel — White Form ── */}
            <div className="w-full lg:w-3/5 flex items-center justify-center p-6 relative">

                <div className="w-full max-w-xl">

                    {/* Heading */}
                    <h1 className="text-3xl font-black text-[#1B3D1B] tracking-tight font-heading mb-0.5">{t.register_title}</h1>
                    <p className="text-[#4A8A4A] font-semibold text-xs mb-4">{t.register_sub}</p>

                    {/* Error */}
                    {error && (
                        <div className="bg-red-50 border-2 border-red-200 text-red-600 px-4 py-3 rounded-xl mb-4 text-sm font-bold flex items-center gap-2">
                            <AlertCircle size={16} /> {error}
                        </div>
                    )}

                    {/* Success Message for OTP Sent */}
                    {otpSent && !error && (
                        <div className="bg-green-50 border-2 border-[#2D6B2D]/20 text-[#2D6B2D] px-4 py-2 rounded-xl mb-3 text-xs font-bold flex items-center gap-2">
                            <ShieldCheck size={14} /> {t.register_otp_sent}
                        </div>
                    )}

                    {/* Dev OTP Display — shown when email delivery fails */}
                    {devOtp && (
                        <div className="bg-amber-50 border-2 border-amber-300 text-amber-800 px-4 py-3 rounded-xl mb-3 text-xs font-bold">
                            <p className="uppercase tracking-widest mb-1">⚠️ Email delivery failed — use this code:</p>
                            <p className="text-2xl font-black tracking-[0.4em] text-amber-900 text-center py-1">{devOtp}</p>
                            <p className="text-[10px] text-amber-600 text-center mt-1">Check backend console for details</p>
                        </div>
                    )}

                    {!otpSent ? (
                        <form onSubmit={handleSendOtp} className="grid sm:grid-cols-2 gap-x-5 gap-y-3">
                            {/* Full Name */}
                            <div className="flex flex-col gap-1.5">
                                <label className="text-[10px] font-black text-[#4A8A4A] uppercase tracking-[0.25em]">{t.register_name}</label>
                                <div className="relative group">
                                    <User className="absolute left-4 top-1/2 -translate-y-1/2 text-[#82B882] group-focus-within:text-[#2D6B2D] transition-colors" size={16} />
                                    <input type="text" className={inputClass} placeholder="John Doe" value={name} onChange={(e) => setName(e.target.value)} required />
                                </div>
                            </div>

                            {/* Email */}
                            <div className="flex flex-col gap-1.5">
                                <label className="text-[10px] font-black text-[#4A8A4A] uppercase tracking-[0.25em]">{t.register_email}</label>
                                <div className="relative group">
                                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-[#82B882] group-focus-within:text-[#2D6B2D] transition-colors" size={16} />
                                    <input type="email" className={inputClass} placeholder="john@rovercare.ops" value={email} onChange={(e) => setEmail(e.target.value)} required />
                                </div>
                            </div>

                            {/* Password */}
                            <div className="flex flex-col gap-1.5">
                                <label className="text-[10px] font-black text-[#4A8A4A] uppercase tracking-[0.25em]">{t.register_password}</label>
                                <div className="relative group">
                                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-[#82B882] group-focus-within:text-[#2D6B2D] transition-colors" size={16} />
                                    <input type="password" className={inputClass} placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} required />
                                </div>
                            </div>

                            {/* Phone - Optional */}
                            <div className="flex flex-col gap-1.5">
                                <label className="text-[10px] font-black text-[#4A8A4A] uppercase tracking-[0.25em]">{t.register_phone}</label>
                                <div className="relative group">
                                    <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-[#82B882] group-focus-within:text-[#2D6B2D] transition-colors" size={16} />
                                    <input type="text" className={inputClass} placeholder="+91 000-000-0000 (Optional)" value={phone} onChange={(e) => setPhone(e.target.value)} />
                                </div>
                            </div>

                            {/* ── Progressive Selection ── */}
                            <div className="sm:col-span-2 grid grid-cols-2 gap-x-5 gap-y-4 mt-2">
                                <p className="col-span-2 text-[9px] font-black text-[#4A8A4A] uppercase tracking-[0.3em] mb-[-4px]">Deployment Location</p>

                                <CustomSelect
                                    label="District"
                                    icon={MapPin}
                                    value={district}
                                    onChange={(val) => { setDistrict(val); setLocalBody(''); setZone(''); setWard(''); setArea(''); }}
                                    options={districts}
                                    placeholder="District..."
                                    slotNum={1}
                                />

                                <CustomSelect
                                    label="Command Node"
                                    icon={Layers}
                                    value={localBody}
                                    onChange={(val) => { setLocalBody(val); setZone(''); setWard(''); setArea(''); }}
                                    options={localBodies}
                                    placeholder="Command Center..."
                                    disabled={!district}
                                    slotNum={2}
                                />

                                <CustomSelect
                                    label="Patrol Sector"
                                    icon={Layers}
                                    value={zone}
                                    onChange={(val) => { setZone(val); setWard(''); }}
                                    options={zones}
                                    placeholder={lbData?.type === "Major Corporation" ? "Select Sector Zone..." : "N/A for this node"}
                                    disabled={!localBody || (lbData && lbData.type !== "Major Corporation")}
                                    slotNum={3}
                                />

                                <CustomSelect
                                    label={lbData?.type === "Municipality" ? "Landmark" : "Ward"}
                                    icon={Shield}
                                    value={lbData?.type === "Municipality" ? area : ward}
                                    onChange={(val) => lbData?.type === "Municipality" ? setArea(val) : setWard(val)}
                                    options={
                                        lbData?.type === "Major Corporation" && zone ? lbData.zones[zone] :
                                            lbData?.type === "Small Corporation" ? lbData.wards :
                                                lbData?.type === "Municipality" ? lbData.landmarks : []
                                    }
                                    placeholder="precise neighborhood..."
                                    disabled={!localBody || (lbData?.type === "Major Corporation" && !zone)}
                                    slotNum={4}
                                />
                            </div>

                            {/* Submit */}
                            <div className="sm:col-span-2 mt-4">
                                <button
                                    type="submit"
                                    disabled={loading}
                                    className={`w-full py-3.5 rounded-xl font-black text-sm uppercase tracking-[0.2em] flex items-center justify-center gap-2 transition-all active:scale-95 shadow-lg ${loading
                                        ? 'bg-[#82B882] text-white cursor-not-allowed shadow-none'
                                        : 'bg-[#2D6B2D] text-white hover:bg-[#1B3D1B] hover:-translate-y-0.5 shadow-[#2D6B2D]/25'
                                        }`}
                                >
                                    {loading ? t.register_loading : <>{t.register_btn} <ArrowRight size={16} /></>}
                                </button>
                            </div>
                        </form>
                    ) : (
                        <form onSubmit={handleVerifyOtp} className="space-y-6">
                            {/* OTP Input */}
                            <div className="flex flex-col gap-1.5">
                                <label className="text-[10px] font-black text-[#4A8A4A] uppercase tracking-[0.25em]">{t.register_otp_label}</label>
                                <div className="relative group">
                                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-[#82B882] group-focus-within:text-[#2D6B2D] transition-colors" size={16} />
                                    <input
                                        type="text"
                                        className={inputClass}
                                        placeholder={t.register_otp_placeholder}
                                        value={otp}
                                        onChange={(e) => setOtp(e.target.value)}
                                        required
                                        autoFocus
                                        maxLength={6}
                                    />
                                </div>
                            </div>

                            <div className="flex flex-col gap-3">
                                <button
                                    type="submit"
                                    disabled={loading}
                                    className={`w-full py-4 rounded-xl font-black text-sm uppercase tracking-[0.2em] flex items-center justify-center gap-2 transition-all active:scale-95 shadow-lg ${loading
                                        ? 'bg-[#82B882] text-white cursor-not-allowed shadow-none'
                                        : 'bg-[#1B3D1B] text-white hover:bg-black hover:-translate-y-0.5 shadow-black/20'
                                        }`}
                                >
                                    {loading ? 'Verifying...' : <>{t.register_otp_btn} <ArrowRight size={16} /></>}
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setOtpSent(false)}
                                    className="text-[10px] font-black text-[#4A8A4A] uppercase tracking-widest hover:text-[#1B3D1B] transition-colors flex items-center justify-center gap-2"
                                >
                                    <RefreshCw size={12} /> Change details
                                </button>
                            </div>
                        </form>
                    )}

                    {/* Footer */}
                    {!otpSent && (
                        <div className="mt-6 pt-5 border-t-2 border-[#C8DCC8] flex items-center justify-between">
                            <span className="text-[#4A8A4A] text-xs font-bold">{t.register_have_account}</span>
                            <button onClick={() => navigate('/login')} className="text-[#2D6B2D] font-black text-xs uppercase tracking-widest hover:text-[#1B3D1B] transition-colors underline underline-offset-4">
                                {t.register_login} →
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div >
    );
};

export default Register;
