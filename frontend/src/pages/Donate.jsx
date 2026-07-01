import { ShieldCheck, QrCode, Heart, CheckCircle2, Zap, Truck } from 'lucide-react';
import { useState, useEffect } from 'react';
import axios from 'axios';
import { useLanguage } from '../context/LanguageContext';
import translations from '../translations';

const Donate = () => {
    const [qrAsset, setQrAsset] = useState(null);
    const [upiId, setUpiId] = useState('rovercare@upi');
    const [loading, setLoading] = useState(true);
    const { lang } = useLanguage();
    const t = translations[lang];

    useEffect(() => {
        const fetchQr = async () => {
            try {
                const res = await axios.get('http://localhost:5000/api/settings/qr');
                if (res.data.success) {
                    if (res.data.qrGeneral) setQrAsset(`http://localhost:5000${res.data.qrGeneral}?v=${Date.now()}`);
                    if (res.data.upiId) setUpiId(res.data.upiId);
                } else if (res.data.upiId) {
                    setUpiId(res.data.upiId);
                }
            } catch (err) {
                console.error('No QR found', err);
            } finally {
                setLoading(false);
            }
        };
        fetchQr();
    }, []);

    const features = [
        { icon: <CheckCircle2 size={16} />, text: t.donate_feat1 },
        { icon: <Heart size={16} />, text: t.donate_feat2 },
        { icon: <Truck size={16} />, text: t.donate_feat3 },
    ];

    return (
        <div className="h-screen overflow-hidden relative font-body bg-[#F5F8F5]">

            {/* ── Background Diagonal ( \ slant ) ── */}
            <div className="hidden lg:block absolute inset-0 bg-[#1B3D1B] z-0" style={{ clipPath: 'polygon(0 0, 40% 0, 60% 100%, 0 100%)' }}>
                <div className="absolute top-[-50px] right-[40%] w-[360px] h-[360px] rounded-full bg-[#2D6B2D]/60 blur-[80px] pointer-events-none"></div>
                <div className="absolute bottom-[-50px] left-[-50px] w-[300px] h-[300px] rounded-full bg-[#82B882]/30 blur-[80px] pointer-events-none"></div>
            </div>

            {/* Mobile dark green bg fallback */}
            <div className="lg:hidden absolute top-0 left-0 right-0 h-[40vh] bg-[#1B3D1B] z-0"></div>

            <div className="relative z-10 flex flex-col lg:flex-row h-full">

                {/* ── Left Panel ── */}
                <div className="w-full lg:w-[40%] flex flex-col justify-between pt-28 lg:pt-32 pb-8 pl-8 lg:pl-16 xl:pl-20 pr-8">

                    <div className="flex flex-col justify-center h-full -mt-12 lg:-mt-20">
                        {/* Text Content lifted naturally by removing badge */}
                        <h1 className="text-5xl lg:text-6xl font-black text-white leading-[1.05] tracking-tighter font-heading mb-4">
                            {t.donate_title1}<br />
                            <span className="text-[#82B882] italic leading-[1.05]">{t.donate_title2}</span>
                        </h1>

                        <p className="text-[#C8DCC8]/70 font-semibold text-sm leading-relaxed max-w-sm mb-10 relative z-10">
                            {t.donate_sub}
                        </p>

                        <img src="/assets/cartoon-vet-dog.png" alt="Vet dog" className="absolute left-[32%] lg:left-[37%] bottom-5 lg:bottom-10 w-56 lg:w-72 h-auto opacity-100 drop-shadow-2xl pointer-events-none z-0 rotate-6" />



                        {/* Features */}
                        <div className="space-y-4 relative z-10">
                            {features.map((f, i) => (
                                <div key={i} className="flex items-center gap-4">
                                    <div className="w-8 h-8 rounded-lg bg-[#82B882]/20 border border-[#82B882]/30 flex items-center justify-center text-[#82B882] shrink-0">
                                        {f.icon}
                                    </div>
                                    <span className="text-[#C8DCC8]/80 text-xs font-bold uppercase tracking-widest">{f.text}</span>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Bottom stats/quote (hidden on mobile) */}
                    <div className="hidden lg:flex pt-5 mt-auto gap-6 relative z-10">
                        <div>
                            <p className="text-lg font-black text-white font-heading tracking-tight">100%</p>
                            <p className="text-[9px] font-black text-[#82B882] uppercase tracking-[0.2em]">Transparency</p>
                        </div>
                        <div>
                            <p className="text-lg font-black text-white font-heading tracking-tight">₹0</p>
                            <p className="text-[9px] font-black text-[#82B882] uppercase tracking-[0.2em]">Platform Fees</p>
                        </div>
                    </div>
                </div>

                {/* ── Right Panel — White Card ── */}
                <div className="w-full lg:w-[45%] lg:ml-auto h-full pt-10 lg:pt-28 pb-6 px-6 lg:pl-10 xl:pl-16 lg:pr-16 xl:pr-20 flex flex-col items-center justify-center overflow-y-auto custom-scrollbar relative">
                    {/* Decorative Elements */}
                    <img src="/assets/paw-heart.png" alt="" className="absolute top-1/4 right-8 w-40 h-auto opacity-15 mix-blend-multiply rotate-12 pointer-events-none z-0" />
                    <img src="/assets/cartoon-dog-toy.png" alt="" className="absolute bottom-10 left-[-20px] w-48 h-auto opacity-100 -rotate-6 pointer-events-none z-0" />

                    <div className="w-full max-w-sm flex flex-col min-h-full justify-center pb-12 relative z-10 text-center">

                        {/* QR Card */}
                        <div className="bg-white rounded-[2.5rem] shadow-2xl shadow-[#1B3D1B]/10 p-10 flex flex-col items-center w-full transform hover:-translate-y-2 transition-transform duration-500 relative z-10">

                            {/* QR area - floating, no heavy borders */}
                            <div className="w-56 h-56 rounded-[2rem] bg-[#F5F8F5] flex items-center justify-center p-4 mb-8">
                                {loading ? (
                                    <div className="w-8 h-8 border-4 border-[#2D6B2D] border-t-transparent rounded-full animate-spin" />
                                ) : qrAsset ? (
                                    <img src={qrAsset} alt="Scan to Donate" className="w-full h-full object-contain rounded-xl" />
                                ) : (
                                    <QrCode size={80} className="text-[#2D6B2D]/20" />
                                )}
                            </div>

                            {/* UPI Section */}
                            <div className="w-full flex flex-col items-center">
                                <p className="text-[10px] font-black text-[#82B882] uppercase tracking-[0.4em] mb-3">{t.donate_upi_label}</p>
                                <div className="w-full bg-[#1B3D1B] text-white font-black text-2xl tracking-tighter py-4 px-6 rounded-2xl font-heading flex items-center justify-center hover:bg-[#2D6B2D] transition-colors cursor-pointer shadow-lg shadow-[#1B3D1B]/20">
                                    {upiId}
                                </div>
                                <div className="mt-6 flex items-center justify-center gap-2 text-[10px] text-[#2D6B2D] font-black uppercase tracking-[0.25em]">
                                    <ShieldCheck size={16} />
                                    {t.donate_verified}
                                </div>
                            </div>
                        </div>

                        <p className="mt-6 text-center text-[10px] font-bold text-[#4A8A4A]/50 italic tracking-wider px-4">
                            {t.donate_note}
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Donate;
