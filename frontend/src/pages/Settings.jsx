import { useState, useRef, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import { Shield, Key, Mail, AlertCircle, CheckCircle, ArrowRight, Loader2, RefreshCw, Lock, User, Phone, MapPin, Camera, Save } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import translations from '../translations';

const Settings = () => {
    const { user, refreshUser } = useAuth();

    // Profile Fields
    const [name, setName] = useState(user?.name || '');
    const [phone, setPhone] = useState(user?.phone || '');
    const [address, setAddress] = useState(user?.area || user?.ward || user?.zone || '');
    const [profilePic, setProfilePic] = useState(null);
    const [profilePreview, setProfilePreview] = useState(user?.profilePic ? `http://localhost:5000${user.profilePic}` : '');
    const [profileLoading, setProfileLoading] = useState(false);

    // Password Reset Flow
    const [pwdStep, setPwdStep] = useState('idle'); // 'idle', 'email', 'otp', 'newpwd'
    const [resetEmail, setResetEmail] = useState('');
    const [otp, setOtp] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');

    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState({ type: '', text: '' });
    const fileInputRef = useRef(null);

    // Auto-dismiss popup message
    useEffect(() => {
        if (message.text) {
            const timer = setTimeout(() => {
                setMessage({ type: '', text: '' });
            }, 5000);
            return () => clearTimeout(timer);
        }
    }, [message]);

    const handleProfileSubmit = async (e) => {
        e.preventDefault();
        setProfileLoading(true);
        setMessage({ type: '', text: '' });

        const token = localStorage.getItem('token');
        const config = {
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'multipart/form-data'
            }
        };

        const formData = new FormData();
        formData.append('name', name);
        formData.append('phone', phone);
        formData.append('address', address);
        if (profilePic) {
            formData.append('profilePic', profilePic);
        }

        try {
            await axios.put('http://localhost:5000/api/auth/profile', formData, config);
            setMessage({ type: 'success', text: 'Profile updated successfully!' });
            if (refreshUser) await refreshUser();
        } catch (err) {
            setMessage({ type: 'error', text: err.response?.data?.message || 'Failed to update profile.' });
        } finally {
            setProfileLoading(false);
        }
    };

    const handleFileChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            setProfilePic(file);
            const reader = new FileReader();
            reader.onloadend = () => {
                setProfilePreview(reader.result);
            };
            reader.readAsDataURL(file);
        }
    };

    // Password flow functions
    const proceedToEmail = () => {
        setPwdStep('email');
        setMessage({ type: '', text: '' });
    };

    const sendOtp = async (e) => {
        e.preventDefault();
        setLoading(true);
        setMessage({ type: '', text: '' });
        try {
            await axios.post('http://localhost:5000/api/auth/send-reset-otp', { email: resetEmail });
            setPwdStep('otp');
            setMessage({ type: 'success', text: 'OTP verification sent to ' + resetEmail });
        } catch (err) {
            setMessage({ type: 'error', text: err.response?.data?.message || 'Failed to send OTP.' });
        } finally {
            setLoading(false);
        }
    };

    const verifyOtp = async (e) => {
        e.preventDefault();
        setLoading(true);
        setMessage({ type: '', text: '' });
        try {
            await axios.post('http://localhost:5000/api/auth/verify-reset-otp', { email: resetEmail, otp });
            setPwdStep('newpwd');
            setMessage({ type: 'success', text: 'OTP successfully verified. Please set your new password.' });
        } catch (err) {
            setMessage({ type: 'error', text: err.response?.data?.message || 'Invalid OTP. Please try again.' });
        } finally {
            setLoading(false);
        }
    };

    const resetPassword = async (e) => {
        e.preventDefault();
        if (newPassword !== confirmPassword) {
            setMessage({ type: 'error', text: 'Passwords do not match.' });
            return;
        }
        setLoading(true);
        setMessage({ type: '', text: '' });
        try {
            await axios.post('http://localhost:5000/api/auth/reset-password', { email: resetEmail, otp, newPassword });
            setPwdStep('idle');
            setResetEmail('');
            setOtp('');
            setNewPassword('');
            setConfirmPassword('');
            setMessage({ type: 'success', text: 'Password changed successfully.' });
        } catch (err) {
            setMessage({ type: 'error', text: err.response?.data?.message || 'Failed to change password.' });
        } finally {
            setLoading(false);
        }
    };

    const cancelPasswordReset = () => {
        setPwdStep('idle');
        setResetEmail('');
        setOtp('');
        setNewPassword('');
        setConfirmPassword('');
        setMessage({ type: '', text: '' });
    };

    const inputClass = "w-full pl-11 pr-4 py-3 bg-[#F5F8F5] border border-[#C8DCC8] rounded-xl focus:outline-none focus:border-[#2D6B2D] focus:ring-4 focus:ring-[#2D6B2D]/10 transition-all font-bold text-[#1B3D1B] text-xs placeholder-[#82B882]/60";

    return (
        <div className="min-h-screen bg-[#F5F8F5] font-body flex flex-col relative overflow-hidden">
            {/* Subtle Background Aesthetics */}
            <div className="absolute top-[-10%] left-[-5%] w-[40%] aspect-square rounded-full bg-[#E8F5E9] blur-[120px] pointer-events-none opacity-40"></div>
            <div className="absolute bottom-[-5%] right-[-5%] w-[35%] aspect-square rounded-full bg-[#C8DCC8]/15 blur-[120px] pointer-events-none opacity-40"></div>

            <div className="max-w-full mx-auto px-4 lg:px-8 pb-12 w-full relative z-10 animate-in fade-in slide-in-from-bottom-2 duration-400">

                {/* Global Toast Message */}
                {message.text && (
                    <div className="fixed top-6 left-1/2 -translate-x-1/2 z-[100] w-[90%] max-w-md shadow-2xl animate-in fade-in slide-in-from-top-4 duration-300">
                        <div className={`p-4 rounded-xl flex items-start gap-3 text-xs font-black uppercase tracking-widest border-2 ${message.type === 'success' ? 'bg-[#E8F5E9] text-[#2D6B2D] border-[#C8DCC8]' : 'bg-white text-rose-600 border-rose-200'}`}>
                            {message.type === 'success' ? <CheckCircle className="shrink-0" size={20} /> : <AlertCircle className="shrink-0" size={20} />}
                            <span className="leading-snug pt-0.5">{message.text}</span>
                        </div>
                    </div>
                )}

                {/* Profile Header */}
                <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 pt-2">
                    <div className="flex items-center gap-4">
                        <div className="p-2.5 rounded-xl bg-[#E8F5E9] text-[#2D6B2D] shadow-sm border border-[#C8DCC8]/30">
                            <User size={24} />
                        </div>
                        <div>
                            <h1 className="text-xl font-black text-[#1B3D1B] uppercase tracking-tight leading-none">
                                User Profile
                            </h1>
                            <p className="text-[9px] font-black text-[#82B882] uppercase tracking-[0.2em] mt-1.5">
                                Update Personal Details & Operational Status
                            </p>
                        </div>
                    </div>
                </div>

                <div className="flex flex-col gap-10">
                    {/* Top Pane: User Profile Form */}
                    <div className="w-full">
                        <div className="bg-white border text-left border-[#C8DCC8] rounded-2xl p-6 lg:p-8 shadow-sm relative overflow-hidden">


                            <form onSubmit={handleProfileSubmit} className="space-y-6">
                                {/* Profile Picture Option */}
                                <div className="flex items-center gap-5">
                                    <div className="relative">
                                        <div className="w-28 h-28 rounded-full bg-[#E8F5E9] border-2 border-[#C8DCC8] overflow-hidden flex items-center justify-center">
                                            {profilePreview ? (
                                                <img src={profilePreview} alt="Profile" className="w-full h-full object-cover" crossOrigin="anonymous" />
                                            ) : (
                                                <User size={32} className="text-[#82B882]" />
                                            )}
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => fileInputRef.current?.click()}
                                            className="absolute bottom-0 right-0 w-7 h-7 bg-[#2D6B2D] text-white rounded-full flex items-center justify-center hover:bg-black transition-colors shadow-md border-2 border-white"
                                        >
                                            <Camera size={12} />
                                        </button>
                                        <input
                                            type="file"
                                            ref={fileInputRef}
                                            onChange={handleFileChange}
                                            accept="image/*"
                                            className="hidden"
                                        />
                                    </div>
                                    <div className="flex flex-col">
                                        <span className="text-xs font-black text-[#1B3D1B] uppercase tracking-widest">Profile Picture</span>
                                        <span className="text-[10px] font-semibold text-[#82B882] mt-0.5">PNG, JPG up to 5MB</span>
                                    </div>
                                </div>

                                <div className="grid sm:grid-cols-2 gap-5">
                                    {/* Name */}
                                    <div className="flex flex-col gap-1.5 focus-within:text-[#2D6B2D]">
                                        <label className="text-[10px] font-black text-[#82B882] uppercase tracking-[0.2em] ml-1 transition-colors">Full Name</label>
                                        <div className="relative">
                                            <User className="absolute left-4 top-1/2 -translate-y-1/2 text-[#82B882] transition-colors" size={16} />
                                            <input type="text" className={inputClass} value={name} onChange={(e) => setName(e.target.value)} />
                                        </div>
                                    </div>

                                    {/* Phone Number */}
                                    <div className="flex flex-col gap-1.5 focus-within:text-[#2D6B2D]">
                                        <label className="text-[10px] font-black text-[#82B882] uppercase tracking-[0.2em] ml-1 transition-colors">Phone Number</label>
                                        <div className="relative">
                                            <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-[#82B882] transition-colors" size={16} />
                                            <input type="tel" className={inputClass} placeholder="+91 00000 00000" value={phone} onChange={(e) => setPhone(e.target.value)} />
                                        </div>
                                    </div>
                                </div>

                                {/* Address */}
                                <div className="flex flex-col gap-1.5 focus-within:text-[#2D6B2D]">
                                    <label className="text-[10px] font-black text-[#82B882] uppercase tracking-[0.2em] ml-1 transition-colors">Address / Sector</label>
                                    <div className="relative">
                                        <MapPin className="absolute left-4 top-[14px] text-[#82B882] transition-colors" size={16} />
                                        <textarea
                                            className={`${inputClass} !pl-11 pt-3 resize-none min-h-[90px]`}
                                            placeholder="Enter your operational address or zone..."
                                            value={address}
                                            onChange={(e) => setAddress(e.target.value)}
                                        />
                                    </div>
                                </div>

                                <div className="pt-2">
                                    <button
                                        type="submit"
                                        disabled={profileLoading}
                                        className="w-full sm:w-auto px-8 py-3.5 bg-[#2D6B2D] text-white rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-[#1B3D1B] transition-all flex items-center justify-center gap-2 shadow-lg active:scale-95"
                                    >
                                        {profileLoading ? <Loader2 size={16} className="animate-spin" /> : <>Save Profile Details <Save size={14} /></>}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>

                    {/* Bottom Pane: Configuration (Password) */}
                    <div className="w-full">
                        <div className="bg-white border border-[#C8DCC8] rounded-2xl p-6 lg:p-8 shadow-sm relative overflow-hidden">
                            <div className="flex items-center gap-3 mb-8">
                                <div className="p-2.5 rounded-xl bg-amber-50 text-amber-600">
                                    <Key size={22} />
                                </div>
                                <div>
                                    <h2 className="text-xl font-black text-[#1B3D1B] uppercase tracking-tight">Security</h2>
                                    <p className="text-[10px] font-black text-[#82B882] uppercase tracking-widest mt-0.5">Authorization Controls</p>
                                </div>
                            </div>

                            {pwdStep === 'idle' && (
                                <div className="flex flex-col h-[calc(100%-120px)] justify-center animate-in fade-in duration-300">
                                    <p className="text-[#1B3D1B]/70 text-sm font-semibold leading-relaxed mb-6 text-center">
                                        Maintain routine security by updating your master credentials actively.
                                    </p>
                                    <button
                                        onClick={proceedToEmail}
                                        className="w-full py-4 bg-white border-2 border-[#1B3D1B] text-[#1B3D1B] rounded-xl font-black text-xs uppercase tracking-[0.2em] hover:bg-[#1B3D1B] hover:text-white transition-all flex items-center justify-center gap-3 active:scale-95 shadow-sm"
                                    >
                                        Forgot / Change Password <ArrowRight size={16} />
                                    </button>
                                </div>
                            )}

                            {pwdStep === 'email' && (
                                <form onSubmit={sendOtp} className="space-y-5 animate-in slide-in-from-right-4 duration-300">
                                    <div className="flex flex-col gap-1.5 mt-2">
                                        <label className="text-[10px] font-black text-[#82B882] uppercase tracking-[0.2em] ml-1">Enter your registered Email ID</label>
                                        <div className="relative">
                                            <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-[#82B882]" size={16} />
                                            <input
                                                type="email"
                                                value={resetEmail}
                                                onChange={(e) => setResetEmail(e.target.value)}
                                                placeholder="you@domain.com"
                                                className={inputClass}
                                                required
                                                autoFocus
                                            />
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-3 pt-2">
                                        <button
                                            type="submit"
                                            disabled={loading}
                                            className="flex-1 py-3.5 bg-[#2D6B2D] text-white rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-[#1B3D1B] transition-all flex items-center justify-center gap-2 active:scale-95 shadow-md"
                                        >
                                            {loading ? <Loader2 size={16} className="animate-spin" /> : <>Verify <ArrowRight size={14} /></>}
                                        </button>
                                        <button type="button" onClick={cancelPasswordReset} className="px-4 py-3.5 bg-[#F5F8F5] text-[#82B882] border border-[#C8DCC8] rounded-xl hover:text-[#1B3D1B] hover:bg-white transition-all text-xs font-black">
                                            Cancel
                                        </button>
                                    </div>
                                </form>
                            )}

                            {pwdStep === 'otp' && (
                                <form onSubmit={verifyOtp} className="space-y-5 animate-in slide-in-from-right-4 duration-300">
                                    <div className="flex flex-col gap-1.5 mt-2">
                                        <label className="text-[10px] font-black text-[#82B882] uppercase tracking-[0.2em] ml-1">Secure Verification Key</label>
                                        <div className="relative">
                                            <Key className="absolute left-4 top-1/2 -translate-y-1/2 text-[#82B882]" size={16} />
                                            <input
                                                type="text"
                                                value={otp}
                                                onChange={(e) => setOtp(e.target.value)}
                                                placeholder="000000"
                                                maxLength={6}
                                                className={`${inputClass} tracking-[0.4em] font-mono`}
                                                required
                                                autoFocus
                                            />
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-3 pt-2">
                                        <button
                                            type="submit"
                                            disabled={loading}
                                            className="flex-1 py-3.5 bg-[#1B3D1B] text-white rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-black transition-all flex items-center justify-center gap-2 active:scale-95 shadow-md"
                                        >
                                            {loading ? <Loader2 size={16} className="animate-spin" /> : <>Verify Code <ArrowRight size={14} /></>}
                                        </button>
                                        <button type="button" onClick={cancelPasswordReset} className="px-4 py-3.5 bg-[#F5F8F5] text-[#82B882] border border-[#C8DCC8] rounded-xl hover:text-[#1B3D1B] hover:bg-white transition-all text-xs font-black">
                                            Cancel
                                        </button>
                                    </div>
                                </form>
                            )}

                            {pwdStep === 'newpwd' && (
                                <form onSubmit={resetPassword} className="space-y-5 animate-in slide-in-from-right-4 duration-300">
                                    <div className="flex flex-col gap-1.5 mt-2">
                                        <label className="text-[10px] font-black text-[#82B882] uppercase tracking-[0.2em] ml-1">New Password</label>
                                        <div className="relative">
                                            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-[#82B882]" size={16} />
                                            <input
                                                type="password"
                                                value={newPassword}
                                                onChange={(e) => setNewPassword(e.target.value)}
                                                placeholder="••••••••"
                                                className={inputClass}
                                                required
                                                autoFocus
                                            />
                                        </div>
                                    </div>
                                    <div className="flex flex-col gap-1.5">
                                        <label className="text-[10px] font-black text-[#82B882] uppercase tracking-[0.2em] ml-1">Confirm New Password</label>
                                        <div className="relative">
                                            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-[#82B882]" size={16} />
                                            <input
                                                type="password"
                                                value={confirmPassword}
                                                onChange={(e) => setConfirmPassword(e.target.value)}
                                                placeholder="••••••••"
                                                className={inputClass}
                                                required
                                            />
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-3 pt-3 border-t border-[#F5F8F5]">
                                        <button
                                            type="submit"
                                            disabled={loading}
                                            className="w-full py-4 bg-amber-500 text-white rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-amber-600 transition-all flex items-center justify-center gap-2 active:scale-95 shadow-lg shadow-amber-500/20"
                                        >
                                            {loading ? <Loader2 size={16} className="animate-spin" /> : <>Change Password <CheckCircle size={14} /></>}
                                        </button>
                                    </div>
                                </form>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Settings;
