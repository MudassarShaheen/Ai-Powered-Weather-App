
import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { 
  MapPin, 
  Wind, 
  Droplets, 
  Sparkles, 
  RefreshCw, 
  AlertCircle,
  Baby,
  Gamepad2,
  Zap,
  HeartPulse,
  CloudRain,
  Sun,
  CloudLightning,
  CloudFog,
  Navigation,
  Activity,
  ShieldAlert
} from 'lucide-react';

const WEBHOOK_URL = "https://muhammadahmadme085-n8n.hf.space/webhook/weather-ai";

interface AirQualityData {
  aqi_value: number;
  aqi_label: string;
  pm2_5: number | string;
  pm10: number | string;
  co: number | string;
  o3: number | string;
}

interface WeatherTips {
  Babies: string;
  Kids: string;
  YoungAdults: string;
  OlderAdults: string;
}

interface WeatherData {
  City: string;
  WeatherCondition: string;
  Temperature_C: number | string;
  FeelsLike_C: number | string;
  Humidity_percent: number | string;
  WindSpeed_m_s: number | string;
  AirQuality: AirQualityData;
  DailyTips: WeatherTips;
}

const AQIGauge = ({ value, label }: { value: number; label: string }) => {
  const maxValue = value > 10 ? 500 : 10; 
  const percentage = Math.min((value / maxValue) * 100, 100);
  
  const radius = 70;
  const stroke = 12;
  const normalizedRadius = radius - stroke * 2;
  const circumference = normalizedRadius * 2 * Math.PI;
  const arcLength = circumference * 0.75;
  const strokeDashoffset = arcLength - (percentage / 100) * arcLength;
  const rotation = -225;

  return (
    <div className="relative flex flex-col items-center justify-center py-6">
      <svg
        height={radius * 2}
        width={radius * 2}
        className="transform transition-transform duration-1000 ease-out"
        style={{ transform: `rotate(${rotation}deg)` }}
      >
        <circle
          stroke="rgba(255,255,255,0.05)"
          fill="transparent"
          strokeWidth={stroke}
          strokeDasharray={`${arcLength} ${circumference}`}
          style={{ strokeLinecap: 'round' }}
          r={normalizedRadius}
          cx={radius}
          cy={radius}
        />
        <circle
          stroke="url(#aqiGradient)"
          fill="transparent"
          strokeWidth={stroke}
          strokeDasharray={`${arcLength} ${circumference}`}
          style={{ strokeDashoffset, strokeLinecap: 'round', transition: 'stroke-dashoffset 1s ease-in-out' }}
          r={normalizedRadius}
          cx={radius}
          cy={radius}
        />
        <defs>
          <linearGradient id="aqiGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#4ade80" />
            <stop offset="30%" stopColor="#facc15" />
            <stop offset="60%" stopColor="#fb923c" />
            <stop offset="100%" stopColor="#ec4899" />
          </linearGradient>
        </defs>
      </svg>
      
      <div 
        className="absolute w-4 h-4 rounded-full bg-cyan-400 border-2 border-white shadow-[0_0_10px_rgba(34,211,238,0.8)] transition-all duration-1000 ease-in-out"
        style={{
          top: '50%',
          left: '50%',
          transform: `translate(-50%, -50%) rotate(${(percentage / 100) * 270 - 135}deg) translateY(-${normalizedRadius}px)`
        }}
      />

      <div className="absolute flex flex-col items-center justify-center text-center inset-0 pointer-events-none">
        <span className="text-4xl font-black text-white tracking-tighter">{value}</span>
        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">AQI Index</span>
      </div>
      
      <div className="mt-4 px-6 py-2 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-md">
         <span className={`text-xs font-black uppercase tracking-[0.2em] ${label.toLowerCase().includes('poor') || label.toLowerCase().includes('hazard') ? 'text-red-400' : 'text-emerald-400'}`}>
           {label}
         </span>
      </div>
    </div>
  );
};

const WeatherApp = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [weatherData, setWeatherData] = useState<WeatherData | null>(null);

  const normalizeData = (raw: any): WeatherData => {
    const kpis = raw.weather_kpis ?? {};
    const aq = raw.air_quality_kpis ?? {};
    const guidance = raw.health_guidance ?? {};
    
    return {
      City: kpis.city ?? raw.City ?? "Local Area",
      WeatherCondition: kpis.condition ?? raw.WeatherCondition ?? "Clear",
      Temperature_C: kpis.temperature_c ?? "--",
      FeelsLike_C: kpis.feels_like_c ?? "--",
      Humidity_percent: kpis.humidity_percent ?? "--",
      WindSpeed_m_s: kpis.wind_speed_mps ?? "--",
      AirQuality: {
        aqi_value: Number(aq.aqi_value) || 0,
        aqi_label: aq.aqi_label ?? "Unknown",
        pm2_5: aq.pm2_5 ?? "--",
        pm10: aq.pm10 ?? "--",
        co: aq.co ?? "--",
        o3: aq.o3 ?? "--"
      },
      DailyTips: {
        Babies: guidance.babies ?? "Stay indoors today.",
        Kids: guidance.kids ?? "Monitor outdoor activity.",
        YoungAdults: guidance.young_adults ?? "Be aware of the environment.",
        OlderAdults: guidance.older_adults ?? "Keep windows closed."
      }
    };
  };

  const fetchWeatherInsights = async (lat: number, lon: number) => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(WEBHOOK_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lat, lon })
      });

      if (!response.ok) throw new Error("Cloud connection failed.");
      const responseData = await response.json();
      let extractedData: any = null;

      const parseStr = (str: string) => {
        const clean = str.replace(/```json|```/g, '').trim();
        return JSON.parse(clean);
      };

      if (Array.isArray(responseData)) {
        const firstItem = responseData[0];
        extractedData = typeof firstItem?.output === 'string' ? parseStr(firstItem.output) : (firstItem.output ?? firstItem);
      } else if (typeof responseData?.output === 'string') {
        extractedData = parseStr(responseData.output);
      } else {
        extractedData = responseData;
      }

      if (extractedData) {
        setWeatherData(normalizeData(extractedData));
      }
    } catch (err: any) {
      setError("Unable to retrieve real-time data.");
    } finally {
      setLoading(false);
    }
  };

  const handleGetLocation = () => {
    setLoading(true);
    setError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => fetchWeatherInsights(pos.coords.latitude, pos.coords.longitude),
      () => { setError("Location access required."); setLoading(false); },
      { timeout: 8000 }
    );
  };

  const formatValue = (val: any) => (val === "--" || val === undefined || val === null ? "--" : val.toString());

  // Special formatter for temperatures to remove decimals per user request
  const formatTemperature = (val: any) => {
    if (val === "--" || val === undefined || val === null) return "--";
    const num = Number(val);
    return isNaN(num) ? val.toString() : Math.round(num).toString();
  };

  return (
    <div className="w-full min-h-screen bg-[#020617] bg-gradient-to-b from-[#0f172a] to-[#020617] text-white overflow-y-auto antialiased">
      <div className="w-full max-w-sm mx-auto px-6 py-8 flex flex-col items-center">
        
        {/* Header */}
        <div className="w-full flex justify-between items-center mb-8">
          <button 
            onClick={handleGetLocation} 
            className="p-4 bg-white/5 border border-white/10 rounded-[1.5rem] hover:bg-white/10 active:scale-90 transition-all backdrop-blur-xl"
            disabled={loading}
          >
            <RefreshCw size={20} className={loading ? 'animate-spin text-blue-400' : 'text-slate-300'} />
          </button>
          <div className="text-center px-2 flex-1">
            <h2 className="text-[10px] font-black uppercase tracking-[0.3em] text-white/30 mb-0.5">Atmosphere AI</h2>
            <p className="text-sm font-black flex items-center justify-center gap-1.5 truncate">
              <MapPin size={14} className="text-blue-400 shrink-0" />
              {weatherData?.City || "Locating..."}
            </p>
          </div>
          <div className="p-4 bg-white/5 border border-white/10 rounded-[1.5rem] text-white/20 backdrop-blur-xl">
            <Navigation size={20} />
          </div>
        </div>

        {/* Start State */}
        {!weatherData && !loading && !error && (
          <div className="flex flex-col items-center py-10 space-y-8 text-center animate-in fade-in slide-in-from-bottom-10 duration-700">
            <div className="float-icon">
              <WeatherIcon condition="clear" size={240} />
            </div>
            <div className="space-y-3 px-6">
              <h1 className="text-4xl font-black tracking-tight text-white">SkyCast AI</h1>
              <p className="text-slate-400 font-medium leading-relaxed">Precision air quality and weather tracking for your safety.</p>
            </div>
            <button 
              onClick={handleGetLocation}
              className="px-12 py-5 bg-blue-600 text-white font-black rounded-full shadow-[0_0_30px_rgba(37,99,235,0.4)] hover:bg-blue-500 active:scale-95 transition-all text-sm uppercase tracking-widest"
            >
              Start Analysis
            </button>
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div className="flex flex-col items-center py-24 space-y-8 text-center">
            <div className="relative">
              <div className="w-40 h-40 rounded-full border-[6px] border-white/5 border-t-blue-500 animate-spin"></div>
              <Sparkles className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-blue-400 animate-pulse" size={48} />
            </div>
            <p className="text-sm font-black text-blue-300 uppercase tracking-[0.3em] animate-pulse">Computing Vectors</p>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="bg-red-500/10 border border-red-500/20 w-full p-10 rounded-[3rem] text-center my-10 animate-in zoom-in-95 duration-500">
            <AlertCircle size={48} className="text-red-400 mx-auto mb-4" />
            <h3 className="text-lg font-black mb-2">Sync Error</h3>
            <p className="text-slate-400 text-sm font-medium mb-6 leading-relaxed">{error}</p>
            <button onClick={handleGetLocation} className="w-full py-3 bg-red-500 text-white rounded-2xl font-black text-xs uppercase tracking-widest">Retry</button>
          </div>
        )}

        {/* Loaded Content */}
        {weatherData && !loading && (
          <div className="w-full space-y-6 animate-in fade-in slide-in-from-bottom-6 duration-500">
            
            {/* Weather Card */}
            <div className="clay-card p-8 rounded-[3rem] flex flex-col items-center text-center relative overflow-hidden">
               <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 blur-[60px] rounded-full -translate-y-1/2 translate-x-1/2"></div>
               <div className="float-icon mb-4">
                 <WeatherIcon condition={weatherData.WeatherCondition} size={160} />
               </div>
               <div className="flex items-start justify-center">
                 <span className="text-[7rem] font-black text-gradient leading-none tracking-tighter">
                   {formatTemperature(weatherData.Temperature_C)}
                 </span>
                 <span className="text-4xl font-bold text-white/40 mt-4">°C</span>
               </div>
               <p className="text-2xl text-white font-black capitalize tracking-tight">{weatherData.WeatherCondition}</p>
               <div className="mt-4 px-4 py-1.5 bg-white/5 rounded-full border border-white/10">
                 <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                   Feels like {formatTemperature(weatherData.FeelsLike_C)}°C
                 </p>
               </div>
            </div>

            {/* Quick Stats Grid */}
            <div className="grid grid-cols-2 gap-4">
               <div className="clay-card p-5 rounded-[2.5rem] flex flex-col items-center gap-2">
                  <Wind size={22} className="text-cyan-400" />
                  <span className="text-[9px] text-slate-500 font-black uppercase tracking-widest">Wind Speed</span>
                  <span className="text-xl font-black">{formatValue(weatherData.WindSpeed_m_s)} <small className="text-[9px] text-slate-600 font-bold uppercase">M/S</small></span>
               </div>
               <div className="clay-card p-5 rounded-[2.5rem] flex flex-col items-center gap-2">
                  <Droplets size={22} className="text-indigo-400" />
                  <span className="text-[9px] text-slate-500 font-black uppercase tracking-widest">Humidity</span>
                  <span className="text-xl font-black">{formatValue(weatherData.Humidity_percent)} <small className="text-[9px] text-slate-600 font-bold uppercase">%</small></span>
               </div>
            </div>

            {/* AQI Gauge Section */}
            <div className="clay-card p-8 rounded-[3rem] space-y-4">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                   <Activity size={18} className="text-emerald-400" />
                   <h3 className="text-xs font-black uppercase tracking-[0.2em] text-emerald-300">Air Quality Scan</h3>
                </div>
              </div>
              
              <AQIGauge value={weatherData.AirQuality.aqi_value} label={weatherData.AirQuality.aqi_label} />

              <div className="grid grid-cols-2 gap-3 mt-6">
                <Metric label="PM2.5" val={weatherData.AirQuality.pm2_5} unit="µg" color="text-pink-400" />
                <Metric label="PM10" val={weatherData.AirQuality.pm10} unit="µg" color="text-orange-400" />
                <Metric label="CO" val={weatherData.AirQuality.co} unit="µg" color="text-amber-400" />
                <Metric label="O3" val={weatherData.AirQuality.o3} unit="µg" color="text-blue-400" />
              </div>
            </div>

            {/* Health Directives */}
            <div className="space-y-4 pt-2 pb-12">
              <div className="flex items-center gap-3 px-2">
                <div className="w-8 h-[2px] bg-blue-500/50"></div>
                <h3 className="text-[11px] font-black uppercase tracking-[0.3em] text-blue-400">AI Health Directive</h3>
                <div className="flex-1 h-[2px] bg-gradient-to-r from-blue-500/50 to-transparent"></div>
              </div>
              
              <div className="flex flex-col gap-4">
                <TipCard title="Infants & Babies" tip={weatherData.DailyTips.Babies} icon={Baby} color="bg-pink-600" />
                <TipCard title="Children & Kids" tip={weatherData.DailyTips.Kids} icon={Gamepad2} color="bg-emerald-600" />
                <TipCard title="Active Adults" tip={weatherData.DailyTips.YoungAdults} icon={Zap} color="bg-amber-600" />
                <TipCard title="Senior Citizens" tip={weatherData.DailyTips.OlderAdults} icon={HeartPulse} color="bg-indigo-600" />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const Metric = ({ label, val, unit, color }: any) => (
  <div className="bg-white/5 border border-white/5 rounded-2xl p-4 flex flex-col gap-1">
    <span className="text-[9px] font-black uppercase tracking-widest text-slate-500">{label}</span>
    <div className="flex items-baseline gap-1">
      <span className={`text-base font-black ${color}`}>{val}</span>
      <span className="text-[8px] font-bold text-slate-700 uppercase">{unit}</span>
    </div>
  </div>
);

const TipCard = ({ title, tip, icon: Icon, color }: any) => (
  <div className="bg-slate-900/40 border border-white/10 p-5 rounded-[2.2rem] flex items-start gap-4 backdrop-blur-md shadow-lg transition-transform active:scale-[0.98]">
    <div className={`w-12 h-12 shrink-0 rounded-2xl ${color} flex items-center justify-center shadow-[0_4px_12px_rgba(0,0,0,0.3)]`}>
      <Icon size={24} className="text-white" />
    </div>
    <div className="space-y-1.5 flex-1 min-w-0">
      <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-white/60">{title}</h4>
      <p className="text-[14px] text-white leading-[1.6] font-semibold text-pretty tracking-tight opacity-95">
        {tip}
      </p>
    </div>
  </div>
);

const WeatherIcon = ({ condition, size = 100 }: { condition: string, size?: number }) => {
  const c = condition.toLowerCase();
  if (c.includes('rain')) return <CloudRain size={size} strokeWidth={1} className="text-blue-300 drop-shadow-[0_0_15px_rgba(147,197,253,0.5)]" />;
  if (c.includes('sun') || c.includes('clear')) return <Sun size={size} strokeWidth={1} className="text-amber-400 drop-shadow-[0_0_20px_rgba(251,191,36,0.6)]" />;
  if (c.includes('storm')) return <CloudLightning size={size} strokeWidth={1} className="text-indigo-300 drop-shadow-[0_0_15px_rgba(165,180,252,0.5)]" />;
  if (c.includes('smoke') || c.includes('fog') || c.includes('mist') || c.includes('haze')) return <CloudFog size={size} strokeWidth={1} className="text-slate-200 drop-shadow-[0_0_15px_rgba(226,232,240,0.4)]" />;
  
  return (
    <div className="relative" style={{ width: size, height: size }}>
       <svg width={size} height={size} viewBox="0 0 100 100" fill="none">
        <circle cx="35" cy="60" r="18" fill="white" opacity="0.8" />
        <circle cx="50" cy="50" r="22" fill="white" />
        <circle cx="70" cy="60" r="18" fill="white" opacity="0.8" />
        <rect x="35" y="60" width="35" height="18" fill="white" />
      </svg>
    </div>
  );
};

const root = createRoot(document.getElementById('root')!);
root.render(<WeatherApp />);
