import { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Mail, Lock, ArrowRight, Shield } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import translations from '../translations';

const Login = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const { login } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const { lang } = useLanguage();
    const t = translations[lang];

    const [successMessage, setSuccessMessage] = useState('');

    useEffect(() => {
        if (location.state?.successMessage) {
            setSuccessMessage(location.state.successMessage);
        }
    }, [location]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        const result = await login(email, password, 'volunteer');
        setLoading(false);
        if (result.success) {
            navigate('/volunteer');
        } else {
            setError(result.message);
        }
    };

    return (
        <div className="min-h-screen flex font-body">

            {/* ── Left Panel — Bold Green ── */}
            <div className="hidden lg:flex lg:w-1/2 bg-[#1B3D1B] flex-col justify-between p-14 relative overflow-hidden">

                {/* Background orbs */}
                <div className="absolute top-[-80px] left-[-80px] w-[360px] h-[360px] rounded-full bg-[#2D6B2D]/60 blur-[80px] pointer-events-none"></div>
                <div className="absolute bottom-[-60px] right-[-60px] w-[300px] h-[300px] rounded-full bg-[#82B882]/30 blur-[80px] pointer-events-none"></div>
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] rounded-full bg-[#2D6B2D]/20 blur-[100px] pointer-events-none"></div>

                {/* Back button — white, top-left of green panel */}
                <button onClick={() => navigate('/')} className="relative z-10 text-white hover:text-white/80 transition-colors text-sm font-black uppercase tracking-widest flex items-center gap-1.5 w-fit">← Back</button>

                {/* Main copy */}
                <div className="relative z-10">
                    <p className="text-[#82B882] text-xs font-black uppercase tracking-[0.3em] mb-5">Rescue Command Network</p>
                    <h2 className="text-6xl font-black text-white leading-[1] tracking-tighter font-heading mb-6">
                        Every second<br />
                        <span className="text-[#82B882]">saves a life.</span>
                    </h2>
                    <p className="text-[#C8DCC8]/60 font-semibold text-base leading-relaxed max-w-sm">
                        Sign in to access real-time dispatch, incident tracking, and the full rescue operations suite.
                    </p>

                    {/* Stats row */}
                    <div className="flex gap-8 mt-12">
                        {[
                            { val: '2,400+', label: 'Rescued' },
                            { val: '300+', label: 'Volunteers' },
                            { val: '24/7', label: 'Active' },
                        ].map((s, i) => (
                            <div key={i}>
                                <p className="text-2xl font-black text-white font-heading tracking-tight">{s.val}</p>
                                <p className="text-[10px] font-black text-[#82B882]/70 uppercase tracking-widest">{s.label}</p>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Bottom quote */}
                <div className="relative z-10 border-t border-[#82B882]/20 pt-6">
                    <p className="text-[#C8DCC8]/40 text-xs font-bold italic">"No stray left behind." — RoverCare Protocol</p>
                </div>
            </div>

            {/* ── Right Panel — White Form ── */}
            <div className="w-full lg:w-1/2 flex items-center justify-center bg-[#F5F8F5] p-8 relative">

                <div className="w-full max-w-sm relative z-10">

                    {/* Mobile logo */}
                    <div className="flex items-center gap-2 mb-10 lg:hidden">
                        <Shield className="w-5 h-5 text-[#2D6B2D]" />
                        <span className="text-lg font-black text-[#2D6B2D] font-heading">RoverCare</span>
                    </div>

                    {/* Heading */}
                    <h1 className="text-4xl font-black text-[#1B3D1B] tracking-tight font-heading mb-2">{t.login_title}</h1>
                    <p className="text-[#4A8A4A] font-semibold text-sm mb-10">{t.login_sub}</p>

                    {/* Error */}
                    {error && (
                        <div className="bg-red-50 border-2 border-red-200 text-red-600 px-4 py-3 rounded-xl mb-6 text-sm font-bold animate-in fade-in slide-in-from-top-2">
                            {error}
                        </div>
                    )}

                    {/* Success Message / Pop up message from Signup */}
                    {successMessage && (
                        <div className="bg-green-50 border-2 border-[#2D6B2D]/20 text-[#2D6B2D] px-4 py-3 rounded-xl mb-6 text-sm font-bold flex items-center gap-3 animate-in fade-in zoom-in-95 duration-300 shadow-md">
                            <Shield className="shrink-0" size={20} />
                            {successMessage}
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="flex flex-col gap-5">

                        {/* Email */}
                        <div className="flex flex-col gap-1.5">
                            <label className="text-[10px] font-black text-[#4A8A4A] uppercase tracking-[0.25em]">{t.login_email}</label>
                            <div className="relative group">
                                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-[#82B882] group-focus-within:text-[#2D6B2D] transition-colors" size={17} />
                                <input
                                    type="email"
                                    className="w-full pl-11 pr-4 h-13 py-4 bg-white border-2 border-[#C8DCC8] rounded-xl focus:outline-none focus:border-[#2D6B2D] focus:ring-4 focus:ring-[#2D6B2D]/10 transition-all font-semibold text-[#1B3D1B] text-sm placeholder-[#82B882]/60 shadow-sm"
                                    placeholder="you@rovercare.ops"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    required
                                />
                            </div>
                        </div>

                        {/* Password */}
                        <div className="flex flex-col gap-1.5">
                            <label className="text-[10px] font-black text-[#4A8A4A] uppercase tracking-[0.25em]">{t.login_password}</label>
                            <div className="relative group">
                                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-[#82B882] group-focus-within:text-[#2D6B2D] transition-colors" size={17} />
                                <input
                                    type="password"
                                    className="w-full pl-11 pr-4 h-13 py-4 bg-white border-2 border-[#C8DCC8] rounded-xl focus:outline-none focus:border-[#2D6B2D] focus:ring-4 focus:ring-[#2D6B2D]/10 transition-all font-semibold text-[#1B3D1B] text-sm placeholder-[#82B882]/60 shadow-sm"
                                    placeholder="••••••••"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    required
                                />
                            </div>
                        </div>

                        {/* Submit */}
                        <button
                            type="submit"
                            disabled={loading}
                            className={`mt-2 h-13 py-4 w-full rounded-xl font-black text-sm uppercase tracking-[0.2em] flex items-center justify-center gap-2 transition-all active:scale-95 shadow-lg ${loading
                                ? 'bg-[#82B882] cursor-not-allowed text-white shadow-none'
                                : 'bg-[#2D6B2D] text-white hover:bg-[#1B3D1B] hover:-translate-y-0.5 shadow-[#2D6B2D]/25'
                                }`}
                        >
                            {loading ? t.login_loading : <>{t.login_btn} <ArrowRight size={16} /></>}
                        </button>
                    </form>

                    {/* Footer */}
                    <div className="mt-8 pt-6 border-t-2 border-[#C8DCC8] flex items-center justify-between">
                        <span className="text-[#4A8A4A] text-xs font-bold">{t.login_no_account}</span>
                        <button
                            onClick={() => navigate('/volunteer-signup')}
                            className="text-[#2D6B2D] font-black text-xs uppercase tracking-widest hover:text-[#1B3D1B] transition-colors underline underline-offset-4"
                        >
                            {t.login_signup} →
                        </button>
                    </div>
                </div>
            </div>

        </div>
    );
};

export default Login;
