'use client';

import * as React from 'react';
import { useState, useMemo, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '@/lib/utils';

// Default input values to match the Indonesian Financial Freedom mockup
const DEFAULT_START_AGE = 25;
const DEFAULT_MONTHLY_EXPENSE = 7500000; // Rp 7.500.000 / bulan
const DEFAULT_INITIAL_PORTFOLIO = 150000000; // Rp 150.000.000
const DEFAULT_MONTHLY_INVESTMENT = 4500000; // Rp 4.500.000
const DEFAULT_DIVIDEND_YIELD = 6.5; // 6.5% per tahun
const DEFAULT_CAPITAL_GROWTH = 7.5; // 7.5% per tahun (Total portfolio compound return = 14%)
const DEFAULT_INFLATION_RATE = 4.0; // 4.0% per tahun
const DEFAULT_RETIREMENT_AGE = 64; // "Uang pensiun produktif"

interface ProjectionYear {
  year: number;
  age: number;
  portfolio: number;
  nextPortfolio: number;
  dividendYearly: number;
  dividendMonthly: number;
  expenseYearly: number;
  expenseMonthly: number;
  isMerdeka: boolean;
  annualInvestment: number;
}

export default function FinancialFreedomApp() {
  // Screen state: 'inputs' | 'forecast'
  const [screen, setScreen] = useState<'inputs' | 'forecast'>('inputs');

  // Input states
  const [startAge, setStartAge] = useState<number>(DEFAULT_START_AGE);
  const [monthlyExpense, setMonthlyExpense] = useState<number>(DEFAULT_MONTHLY_EXPENSE);
  const [initialPortfolio, setInitialPortfolio] = useState<number>(DEFAULT_INITIAL_PORTFOLIO);
  const [monthlyInvestment, setMonthlyInvestment] = useState<number>(DEFAULT_MONTHLY_INVESTMENT);
  const [dividendYield, setDividendYield] = useState<number>(DEFAULT_DIVIDEND_YIELD);
  const [capitalGrowth, setCapitalGrowth] = useState<number>(DEFAULT_CAPITAL_GROWTH);
  const [inflationRate, setInflationRate] = useState<number>(DEFAULT_INFLATION_RATE);
  const [retirementAge, setRetirementAge] = useState<number>(DEFAULT_RETIREMENT_AGE);

  // Form input string states to allow typing decimals or large numbers cleanly
  const [monthlyExpenseStr, setMonthlyExpenseStr] = useState<string>(DEFAULT_MONTHLY_EXPENSE.toString());
  const [initialPortfolioStr, setInitialPortfolioStr] = useState<string>(DEFAULT_INITIAL_PORTFOLIO.toString());
  const [monthlyInvestmentStr, setMonthlyInvestmentStr] = useState<string>(DEFAULT_MONTHLY_INVESTMENT.toString());

  // Numerical formatter in Rupiah
  const formatRupiah = (val: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0
    }).format(val);
  };

  // Short formatting: e.g. Rp 563,9jt or Rp 1,98M
  const formatShortRupiah = (val: number) => {
    if (val >= 1e12) {
      return `Rp ${(val / 1e12).toFixed(2).replace('.', ',')}T`;
    }
    if (val >= 1e9) {
      return `Rp ${(val / 1e9).toFixed(2).replace('.', ',')}M`;
    }
    if (val >= 1e6) {
      return `Rp ${(val / 1e6).toFixed(1).replace('.', ',')}jt`;
    }
    return formatRupiah(val);
  };

  // Helper to safely parse string inputs
  const parseStringToNumber = (str: string, defaultValue: number): number => {
    const cleaned = str.replace(/[^0-9.]/g, '');
    const num = Number(cleaned);
    return isNaN(num) ? defaultValue : num;
  };

  // Calculate the 60-year list projection
  const projection = useMemo<ProjectionYear[]>(() => {
    const data: ProjectionYear[] = [];
    let currentPortfolio = initialPortfolio;
    let currentMonthlyExpense = monthlyExpense;

    for (let year = 1; year <= 60; year++) {
      const age = startAge + year;

      // Expense grows by inflation
      currentMonthlyExpense = currentMonthlyExpense * (1 + inflationRate / 100);
      const annualExpense = currentMonthlyExpense * 12;

      // Investment stops at target retirement age (default 64)
      const annualInvestment = age <= retirementAge ? monthlyInvestment * 12 : 0;

      // Yield calculation at start of year / accumulated average
      const annualDividend = currentPortfolio * (dividendYield / 100);

      // Capital appreciation
      const annualCapitalGain = currentPortfolio * (capitalGrowth / 100);

      // Ending portfolio size for the year
      const nextPortfolio = currentPortfolio + annualCapitalGain + annualDividend + annualInvestment;
      const monthlyDividend = annualDividend / 12;

      data.push({
        year,
        age,
        portfolio: currentPortfolio,
        nextPortfolio,
        dividendYearly: annualDividend,
        dividendMonthly: monthlyDividend,
        expenseYearly: annualExpense,
        expenseMonthly: currentMonthlyExpense,
        isMerdeka: annualDividend >= annualExpense,
        annualInvestment,
      });

      // Pass ending value to next iteration
      currentPortfolio = nextPortfolio;
    }

    return data;
  }, [startAge, monthlyExpense, initialPortfolio, monthlyInvestment, dividendYield, capitalGrowth, inflationRate, retirementAge]);

  // Find ages at which specific milestone conditions are satisfied
  const milestones = useMemo(() => {
    // Stage 1: Kopi & Jajan. Dividen bulanan membiayai Rp 1.500.000 / bln (20% of basic expense default)
    const lvl1Limit = Math.max(1500000, monthlyExpense * 0.2);
    const m1 = projection.find(p => p.dividendMonthly >= lvl1Limit);

    // Stage 2: Tagihan Tetap. Dividen bulanan membiayai Rp 2.000.000 / bln (27% of basic expense default)
    const lvl2Limit = Math.max(2000000, monthlyExpense * 0.27);
    const m2 = projection.find(p => p.dividendMonthly >= lvl2Limit);

    // Stage 3: Survival (50% dari pengeluaran bulanan tahun itu)
    const m3 = projection.find(p => p.dividendMonthly >= p.expenseMonthly * 0.5);

    // Stage 4: Financial Freedom (100% dari pengeluaran bulanan tahun itu)
    const m4 = projection.find(p => p.dividendMonthly >= p.expenseMonthly);

    return {
      lvl1: m1 ? { age: m1.age, year: m1.year, amount: m1.dividendMonthly } : null,
      lvl2: m2 ? { age: m2.age, year: m2.year, amount: m2.dividendMonthly } : null,
      lvl3: m3 ? { age: m3.age, year: m3.year, amount: m3.dividendMonthly } : null,
      lvl4: m4 ? { age: m4.age, year: m4.year, amount: m4.dividendMonthly } : null,
    };
  }, [projection, monthlyExpense]);

  // Total assets info at age 64 (Usia Produktif limit)
  const assetRetirementPoint = useMemo(() => {
    const matched = projection.find(p => p.age === retirementAge);
    if (matched) return matched;
    // fallback if retirement age is outside the bounds
    return projection[projection.length - 1];
  }, [projection, retirementAge]);

  // For chart rendering: extract first 50 years to match the x-axis "50" in visual mockup
  const chartData = useMemo(() => {
    return projection.slice(0, 50);
  }, [projection]);

  // Find the absolute max value to scale the SVG Chart y-axis nicely
  const maxChartVal = useMemo(() => {
    const maxVals = chartData.map(d => Math.max(d.dividendYearly, d.expenseYearly));
    return Math.max(...maxVals, 50000000); // minimum scale Rp 50jt
  }, [chartData]);

  // SVG Chart interactive hover coordinates tracking
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const chartRef = useRef<SVGSVGElement | null>(null);

  // Default selected indicator point shown on screenshot (Tahun ke-27 / Usia 52)
  const defaultHighlightYear = useMemo(() => {
    // If we have a merdeka point (Lvl 4), use that, otherwise default to Year 27 or middle point
    if (milestones.lvl4) {
      return milestones.lvl4.year;
    }
    return 27;
  }, [milestones]);

  const activeIndex = hoveredIndex !== null ? hoveredIndex : defaultHighlightYear - 1;
  const activePoint = chartData[activeIndex] || chartData[0] || null;

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement, MouseEvent>) => {
    if (!chartRef.current) return;
    const rect = chartRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const width = rect.width;

    // Remove margins from coordinates
    const paddingLeft = 70;
    const paddingRight = 40;
    const chartWidth = width - paddingLeft - paddingRight;

    if (x >= paddingLeft && x <= width - paddingRight) {
      const percentage = (x - paddingLeft) / chartWidth;
      const index = Math.round(percentage * (chartData.length - 1));
      if (index >= 0 && index < chartData.length) {
        setHoveredIndex(index);
      }
    }
  };

  const handleMouseLeave = () => {
    setHoveredIndex(null);
  };

  // Use client-only mounting state to completely bypass SSR hydration mismatches
  const [mounted, setMounted] = useState<boolean>(false);
  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('financial_freedom_dark');
      return saved === 'true';
    }
    return false;
  });

  const toggleDarkMode = () => {
    const nextVal = !isDark;
    setIsDark(nextVal);
    localStorage.setItem('financial_freedom_dark', String(nextVal));
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      setMounted(true);
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  // Handle custom dynamic transition direction
  const [direction, setDirection] = useState<'left' | 'right' | 'none'>('none');

  const goToScreen = (target: 'inputs' | 'forecast') => {
    if (target === 'forecast') {
      setDirection('left');
    } else {
      setDirection('right');
    }
    setScreen(target);
  };

  if (!mounted) {
    return (
      <div className="absolute inset-0 w-full min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col font-sans items-center justify-center">
        <div className="text-slate-400 font-mono text-xs animate-pulse">Memuat Simulator...</div>
      </div>
    );
  }

  return (
    <div className={cn(
      "absolute inset-0 w-full min-h-screen flex flex-col font-sans select-none overflow-x-hidden transition-colors duration-300",
      isDark ? "bg-slate-950 text-slate-100" : "bg-[#F8FAFC] text-[#0F172A]"
    )}>
      
      {/* Dynamic Header */}
      <header className={cn(
        "fixed top-0 left-0 w-full z-50 h-16 flex items-center justify-between px-6 border-b shadow-sm transition-colors duration-300",
        isDark ? "bg-slate-900/80 border-slate-800/80 text-white backdrop-blur-md" : "bg-white/80 border-slate-200 text-[#0F172A] backdrop-blur-md"
      )}>
        <div className="flex items-center gap-4">
          {screen === 'forecast' && (
            <button
              onClick={() => goToScreen('inputs')}
              className={cn(
                "w-10 h-10 flex items-center justify-center rounded-full active:scale-95 transition-all outline-none",
                isDark ? "bg-slate-800 hover:bg-slate-700 text-white" : "bg-slate-100 hover:bg-slate-200 text-[#0F172A]"
              )}
              title="Kembali ke Parameter"
            >
              <span className={cn("material-symbols-outlined font-bold", isDark ? "text-white" : "text-[#0F172A]")}>arrow_back</span>
            </button>
          )}
          <div>
            <h1 className={cn(
              "text-lg md:text-xl font-bold tracking-tight transition-colors duration-300",
              isDark ? "text-slate-150" : "text-[#0F172A]"
            )}>
              Financial Freedom Simulator
            </h1>
          </div>
        </div>
        
        {/* Profile and Dark Mode action controls */}
        <div className="flex items-center gap-3">
          {/* Elegant Theme Toggle Icon */}
          <button
            onClick={toggleDarkMode}
            className={cn(
              "w-10 h-10 flex items-center justify-center rounded-full transition-all duration-300 active:scale-95",
              isDark ? "bg-slate-800 text-amber-300 hover:bg-slate-700 hover:text-amber-200" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            )}
            title={isDark ? "Aktifkan Mode Terang" : "Aktifkan Mode Gelap"}
          >
            <span className="material-symbols-outlined font-bold text-[20px]">
              {isDark ? "light_mode" : "dark_mode"}
            </span>
          </button>

          <div className="hidden sm:flex flex-col text-right">
            <span className={cn("text-xs font-semibold transition-colors duration-300", isDark ? "text-slate-200" : "text-slate-900")}>
              M. Azka Fahmi
            </span>
            <span className={cn(
              "text-[10px] font-bold px-2 py-0.5 rounded-full inline-block mt-0.5 transition-colors duration-300",
              isDark ? "bg-emerald-950/60 text-emerald-400" : "bg-emerald-50 text-emerald-600"
            )}>
              Investor Cerdas
            </span>
          </div>
          <div className="w-10 h-10 rounded-full ring-2 ring-emerald-500 overflow-hidden bg-slate-200 shadow-md">
            <img
              alt="User Profile"
              className="w-full h-full object-cover"
              src="https://lh3.googleusercontent.com/aida-public/AB6AXuAwmZ94xoPznaLdQ97V0wiiu15LVRdQ-prmxHPcKdwb4y_4ygErUmYilW2qJMb1rZwnU9ZZb6plPUvqtdkO4YamDgrjfYGyGSmUcrdd-e_pEc12a_G9njTCvavqk74ubXuTG2xVDPn5LguyU2d_-_i2bAx6-DtQxOo23Db1yu4YG5LRBeeTLgDpOVN3h4kj0onVBdAImlI1uWHcfB-GE3pQ7i7-WYkIuYs5bvq_CdB0SCr5zilir_FXSgO9h1lHFFg__kyg_qnFLwo"
              referrerPolicy="no-referrer"
            />
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 pt-20 pb-28 px-4 sm:px-6 md:px-8 max-w-5xl mx-auto w-full flex flex-col justify-start relative">
        <AnimatePresence mode="wait" initial={false}>
          {screen === 'inputs' ? (
            <motion.div
              key="inputs-screen"
              initial={direction === 'right' ? { opacity: 0, x: -100 } : { opacity: 0, x: 0 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -100 }}
              transition={{ duration: 0.35, ease: 'easeInOut' }}
              className="flex flex-col gap-6 w-full"
            >
              {/* Screen Header */}
              <div className={cn("border-b pb-5 transition-colors duration-300", isDark ? "border-slate-800" : "border-slate-200")}>
                <h2 className={cn("text-2xl md:text-3xl font-extrabold tracking-tight transition-colors duration-300", isDark ? "text-slate-100" : "text-slate-900")}>
                  Atur Parameter Kebebasan Finansial
                </h2>
                <p className={cn("mt-1.5 text-sm md:text-base transition-colors duration-300", isDark ? "text-slate-400" : "text-slate-500")}>
                  Sesuaikan variabel profil keuangan, kemampuan investasi, dan asumsi pasar Anda untuk merancang jalan kemerdekaan finansial.
                </p>
              </div>

              {/* Dynamic Live Banner */}
              <div className={cn(
                "p-4 rounded-2xl flex flex-col sm:flex-row items-center sm:justify-between gap-4 shadow-sm border transition-all duration-300",
                isDark ? "bg-slate-900/55 border-slate-800 text-white" : "bg-sky-50 border-sky-100"
              )}>
                <div>
                  <h4 className={cn("text-xs font-bold uppercase tracking-wider", isDark ? "text-emerald-400" : "text-sky-700")}>Estimasi Kilat Real-Time</h4>
                  <p className={cn("font-medium text-sm mt-1 transition-colors duration-300", isDark ? "text-slate-300" : "text-slate-800")}>
                    Berdasarkan parameter saat ini, Anda diproyeksikan mencapai kebebasan finansial pada:
                  </p>
                </div>
                <div className="text-center sm:text-right">
                  <div className={cn("text-lg md:text-2xl font-black transition-colors duration-300", isDark ? "text-emerald-400" : "text-emerald-600")}>
                    {milestones.lvl4 ? `Usia ${milestones.lvl4.age} Tahun` : 'Belum Tercapai'}
                  </div>
                  {milestones.lvl4 && (
                    <div className="text-[11px] font-semibold text-slate-400 mt-0.5">
                      (Tahun ke-{milestones.lvl4.year} simulasi)
                    </div>
                  )}
                </div>
              </div>

              {/* Controls Layout */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
                
                {/* Left Side: Parameters Slider Group */}
                <div className="md:col-span-8 flex flex-col gap-6">
                  
                  {/* Section 1: Profil & Pengeluaran */}
                  <div className={cn(
                    "p-5 rounded-2xl border shadow-sm flex flex-col gap-5 transition-colors duration-300",
                    isDark ? "bg-slate-900 border-slate-800/80" : "bg-white border-slate-100"
                  )}>
                    <div className={cn("flex items-center gap-2 border-b pb-2", isDark ? "border-slate-800" : "border-slate-100")}>
                      <span className="material-symbols-outlined text-emerald-500 text-[20px]">person_outline</span>
                      <h3 className={cn("font-bold text-sm uppercase tracking-wider transition-colors duration-300", isDark ? "text-slate-300" : "text-slate-800")}>Profil Serta Beban Hidup</h3>
                    </div>

                    {/* Usia Sekarang Slider */}
                    <div className="flex flex-col gap-2">
                      <div className="flex justify-between items-center text-sm">
                        <label className={cn("font-semibold transition-colors duration-300", isDark ? "text-slate-300" : "text-slate-700")}>Usia Saat Ini</label>
                        <span className={cn(
                          "font-mono text-sm font-bold px-3 py-1 rounded-md transition-colors duration-300",
                          isDark ? "bg-slate-800 text-slate-100" : "bg-slate-100 text-slate-950"
                        )}>
                          {startAge} Tahun
                        </span>
                      </div>
                      <input
                        type="range"
                        min="15"
                        max="60"
                        value={startAge}
                        onChange={(e) => setStartAge(Number(e.target.value))}
                        className={cn(
                          "w-full h-2 rounded-lg appearance-none cursor-pointer accent-emerald-500 transition-colors duration-300",
                          isDark ? "bg-slate-800" : "bg-slate-100"
                        )}
                      />
                      <div className={cn("flex justify-between text-[11px] font-medium transition-colors duration-300", isDark ? "text-slate-500" : "text-slate-400")}>
                        <span>15 Tahun</span>
                        <span>60 Tahun</span>
                      </div>
                    </div>

                    {/* Pengeluaran Bulanan Input + Slider */}
                    <div className="flex flex-col gap-2">
                      <div className="flex justify-between items-center text-sm">
                        <label className={cn("font-semibold transition-colors duration-300", isDark ? "text-slate-300" : "text-slate-700")}>Pengeluaran Bulanan (Saat Ini)</label>
                        <div className={cn(
                          "flex items-center border rounded-lg px-2 py-1 max-w-[160px] transition-colors duration-300",
                          isDark ? "bg-slate-800 border-slate-700" : "bg-slate-50 border-slate-200"
                        )}>
                          <span className="text-xs text-slate-500 font-bold mr-1">Rp</span>
                          <input
                            type="text"
                            value={monthlyExpenseStr.replace(/\B(?=(\d{3})+(?!\d))/g, ".")}
                            onChange={(e) => {
                              const cleanDigits = e.target.value.replace(/\./g, '');
                              setMonthlyExpenseStr(cleanDigits);
                              const parsed = parseStringToNumber(cleanDigits, 0);
                              setMonthlyExpense(parsed);
                            }}
                            className={cn(
                              "bg-transparent border-none p-0 focus:ring-0 font-mono text-xs font-bold w-full text-right outline-none transition-colors duration-300",
                              isDark ? "text-slate-100" : "text-slate-900"
                            )}
                          />
                        </div>
                      </div>
                      <input
                        type="range"
                        min="1000000"
                        max="50000000"
                        step="500000"
                        value={monthlyExpense}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          setMonthlyExpense(val);
                          setMonthlyExpenseStr(val.toString());
                        }}
                        className={cn(
                          "w-full h-2 rounded-lg appearance-none cursor-pointer accent-emerald-500 transition-colors duration-300",
                          isDark ? "bg-slate-800" : "bg-slate-100"
                        )}
                      />
                      <div className={cn("flex justify-between text-[11px] font-medium font-mono transition-colors duration-300", isDark ? "text-slate-500" : "text-slate-400")}>
                        <span>{formatShortRupiah(1000000)}</span>
                        <span>{formatShortRupiah(50000000)}</span>
                      </div>
                    </div>
                  </div>

                  {/* Section 2: Portofolio & Investasi */}
                  <div className={cn(
                    "p-5 rounded-2xl border shadow-sm flex flex-col gap-5 transition-colors duration-300",
                    isDark ? "bg-slate-900 border-slate-800/85" : "bg-white border-slate-100"
                  )}>
                    <div className={cn("flex items-center gap-2 border-b pb-2", isDark ? "border-slate-800" : "border-slate-100")}>
                      <span className="material-symbols-outlined text-emerald-500 text-[20px]">account_balance_wallet</span>
                      <h3 className={cn("font-bold text-sm uppercase tracking-wider transition-colors duration-300", isDark ? "text-slate-300" : "text-slate-800")}>Aset &amp; Kontribusi Tabungan</h3>
                    </div>

                    {/* Portofolio Awal */}
                    <div className="flex flex-col gap-2">
                      <div className="flex justify-between items-center text-sm">
                        <label className={cn("font-semibold transition-colors duration-300", isDark ? "text-slate-300" : "text-slate-700")}>Portofolio Saat Ini (Initial Wealth)</label>
                        <div className={cn(
                          "flex items-center border rounded-lg px-2 py-1 max-w-[170px] transition-colors duration-300",
                          isDark ? "bg-slate-800 border-slate-700" : "bg-slate-50 border-slate-200"
                        )}>
                          <span className="text-xs text-slate-505 font-bold mr-1">Rp</span>
                          <input
                            type="text"
                            value={initialPortfolioStr.replace(/\B(?=(\d{3})+(?!\d))/g, ".")}
                            onChange={(e) => {
                              const cleanDigits = e.target.value.replace(/\./g, '');
                              setInitialPortfolioStr(cleanDigits);
                              const parsed = parseStringToNumber(cleanDigits, 0);
                              setInitialPortfolio(parsed);
                            }}
                            className={cn(
                              "bg-transparent border-none p-0 focus:ring-0 font-mono text-xs font-bold w-full text-right outline-none transition-colors duration-300",
                              isDark ? "text-slate-100" : "text-slate-900"
                            )}
                          />
                        </div>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="2000000000"
                        step="10000000"
                        value={initialPortfolio}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          setInitialPortfolio(val);
                          setInitialPortfolioStr(val.toString());
                        }}
                        className={cn(
                          "w-full h-2 rounded-lg appearance-none cursor-pointer accent-emerald-500 transition-colors duration-300",
                          isDark ? "bg-slate-800" : "bg-slate-100"
                        )}
                      />
                      <div className={cn("flex justify-between text-[11px] font-medium font-mono transition-colors duration-300", isDark ? "text-slate-500" : "text-slate-400")}>
                        <span>Rp 0</span>
                        <span>{formatShortRupiah(2000000000)}</span>
                      </div>
                    </div>

                    {/* Investasi Bulanan */}
                    <div className="flex flex-col gap-2">
                      <div className="flex justify-between items-center text-sm">
                        <label className={cn("font-semibold transition-colors duration-300", isDark ? "text-slate-300" : "text-slate-700")}>Investasi Bulanan Rutin</label>
                        <div className={cn(
                          "flex items-center border rounded-lg px-2 py-1 max-w-[160px] transition-colors duration-300",
                          isDark ? "bg-slate-800 border-slate-700" : "bg-slate-50 border-slate-200"
                        )}>
                          <span className="text-xs text-slate-505 font-bold mr-1">Rp</span>
                          <input
                            type="text"
                            value={monthlyInvestmentStr.replace(/\B(?=(\d{3})+(?!\d))/g, ".")}
                            onChange={(e) => {
                              const cleanDigits = e.target.value.replace(/\./g, '');
                              setMonthlyInvestmentStr(cleanDigits);
                              const parsed = parseStringToNumber(cleanDigits, 0);
                              setMonthlyInvestment(parsed);
                            }}
                            className={cn(
                              "bg-transparent border-none p-0 focus:ring-0 font-mono text-xs font-bold w-full text-right outline-none transition-colors duration-300",
                              isDark ? "text-slate-100" : "text-slate-900"
                            )}
                          />
                        </div>
                      </div>
                      <input
                        type="range"
                        min="500000"
                        max="30000000"
                        step="500000"
                        value={monthlyInvestment}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          setMonthlyInvestment(val);
                          setMonthlyInvestmentStr(val.toString());
                        }}
                        className={cn(
                          "w-full h-2 rounded-lg appearance-none cursor-pointer accent-emerald-500 transition-colors duration-300",
                          isDark ? "bg-slate-800" : "bg-slate-100"
                        )}
                      />
                      <div className={cn("flex justify-between text-[11px] font-medium font-mono transition-colors duration-300", isDark ? "text-slate-500" : "text-slate-400")}>
                        <span>{formatShortRupiah(500000)}</span>
                        <span>{formatShortRupiah(30000000)}</span>
                      </div>
                    </div>

                    {/* Target Usia Pensiun / Berhenti Nabung */}
                    <div className="flex flex-col gap-2">
                      <div className="flex justify-between items-center text-sm">
                        <label className={cn("font-semibold transition-colors duration-300", isDark ? "text-slate-300" : "text-slate-700")}>Batas Investasi Produktif</label>
                        <span className={cn(
                          "font-mono text-xs font-bold px-2 py-1 rounded transition-colors duration-300",
                          isDark ? "bg-slate-800 text-slate-100" : "bg-slate-100 text-slate-955"
                        )}>
                          Hingga Usia {retirementAge} Tahun
                        </span>
                      </div>
                      <input
                        type="range"
                        min="40"
                        max="75"
                        value={retirementAge}
                        onChange={(e) => setRetirementAge(Number(e.target.value))}
                        className={cn(
                          "w-full h-2 rounded-lg appearance-none cursor-pointer accent-emerald-500 transition-colors duration-300",
                          isDark ? "bg-slate-800" : "bg-slate-100"
                        )}
                      />
                      <div className={cn("flex justify-between text-[11px] font-medium transition-colors duration-300", isDark ? "text-slate-500" : "text-slate-400")}>
                        <span>40 Tahun (Investasi agresif berhenti cepat)</span>
                        <span>75 Tahun</span>
                      </div>
                    </div>
                  </div>

                  {/* Section 3: Pasar & Inflasi */}
                  <div className={cn(
                    "p-5 rounded-2xl border shadow-sm flex flex-col gap-5 transition-colors duration-300",
                    isDark ? "bg-slate-900 border-slate-800/80" : "bg-white border-slate-100"
                  )}>
                    <div className={cn("flex items-center gap-2 border-b pb-2", isDark ? "border-slate-800" : "border-slate-100")}>
                      <span className="material-symbols-outlined text-emerald-500 text-[20px]">trending_up</span>
                      <h3 className={cn("font-bold text-sm uppercase tracking-wider transition-colors duration-300", isDark ? "text-slate-300" : "text-slate-800")}>Asumsi Keuntungan &amp; Pasar</h3>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                      {/* Dividend Yield */}
                      <div className="flex flex-col gap-2">
                        <div className="flex justify-between items-center text-xs">
                          <label className={cn("font-semibold transition-colors duration-300", isDark ? "text-slate-300" : "text-slate-700")}>Dividend Yield</label>
                          <span className={cn(
                            "font-mono font-bold text-xs px-1.5 py-0.5 rounded transition-colors duration-300",
                            isDark ? "bg-slate-800 text-slate-100" : "text-slate-900 bg-slate-100"
                          )}>
                            {dividendYield}% / thn
                          </span>
                        </div>
                        <input
                          type="range"
                          min="2.0"
                          max="15.0"
                          step="0.1"
                          value={dividendYield}
                          onChange={(e) => setDividendYield(Number(e.target.value))}
                          className={cn(
                            "w-full h-2 rounded-lg appearance-none cursor-pointer accent-emerald-500 transition-colors duration-300",
                            isDark ? "bg-slate-800" : "bg-slate-100"
                          )}
                        />
                      </div>

                      {/* Capital Growth */}
                      <div className="flex flex-col gap-2">
                        <div className="flex justify-between items-center text-xs">
                          <label className={cn("font-semibold transition-colors duration-300", isDark ? "text-slate-300" : "text-slate-700")}>Pertumbuhan Portofolio</label>
                          <span className={cn(
                            "font-mono font-bold text-xs px-1.5 py-0.5 rounded transition-colors duration-300",
                            isDark ? "bg-slate-800 text-slate-100" : "text-slate-900 bg-slate-100"
                          )}>
                            {capitalGrowth}% / thn
                          </span>
                        </div>
                        <input
                          type="range"
                          min="2.0"
                          max="15.0"
                          step="0.1"
                          value={capitalGrowth}
                          onChange={(e) => setCapitalGrowth(Number(e.target.value))}
                          className={cn(
                            "w-full h-2 rounded-lg appearance-none cursor-pointer accent-emerald-500 transition-colors duration-300",
                            isDark ? "bg-slate-800" : "bg-slate-100"
                          )}
                        />
                      </div>

                      {/* Inflation Rate */}
                      <div className="flex flex-col gap-2">
                        <div className="flex justify-between items-center text-xs">
                          <label className={cn("font-semibold transition-colors duration-300", isDark ? "text-slate-300" : "text-slate-700")}>Inflasi Tahunan</label>
                          <span className={cn(
                            "font-mono font-bold text-xs px-1.5 py-0.5 rounded transition-colors duration-300",
                            isDark ? "bg-red-950/60 text-red-400" : "text-red-650 bg-red-50"
                          )}>
                            {inflationRate}% / thn
                          </span>
                        </div>
                        <input
                          type="range"
                          min="1.0"
                          max="10.0"
                          step="0.1"
                          value={inflationRate}
                          onChange={(e) => setInflationRate(Number(e.target.value))}
                          className={cn(
                            "w-full h-2 rounded-lg appearance-none cursor-pointer accent-emerald-500 transition-colors duration-300",
                            isDark ? "bg-slate-800" : "bg-slate-100"
                          )}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right Side: Enhanced Parameters Dashboard Preview Card */}
                <div className="md:col-span-4 flex flex-col gap-5 sticky top-24">
                  <div className="bg-[#131b2e] text-white p-6 rounded-2xl shadow-xl flex flex-col gap-6 relative overflow-hidden">
                    <div className="absolute -top-12 -right-12 w-32 h-32 border-8 border-white/5 rounded-full" />
                    
                    <div>
                      <h4 className="text-[10px] font-bold tracking-widest text-[#7c839b] uppercase">Ringkasan Skenario</h4>
                      <h3 className="text-xl font-bold mt-1 text-white">Target Keberhasilan</h3>
                    </div>

                    <div className="flex flex-col gap-4 border-t border-slate-800 pt-4">
                      {/* Metric 1 */}
                      <div>
                        <span className="text-slate-400 text-xs block">Usia Kemerdekaan Finansial (100%):</span>
                        <div className="flex items-baseline gap-1 mt-1">
                          <span className="text-2xl font-black text-[#10B981]">
                            {milestones.lvl4 ? `${milestones.lvl4.age} Tahun` : 'Belum Terhitung'}
                          </span>
                        </div>
                      </div>

                      {/* Metric 2 */}
                      <div>
                        <span className="text-slate-400 text-xs block">Total Aset di Usia {retirementAge} (Pensiun):</span>
                        <span className="text-lg font-bold text-white block mt-0.5">
                          {formatRupiah(assetRetirementPoint.portfolio)}
                        </span>
                      </div>

                      {/* Metric 3 */}
                      <div>
                        <span className="text-slate-400 text-xs block">Dividen Bulanan di Usia {retirementAge}:</span>
                        <span className="text-base font-semibold text-emerald-400 block">
                          {formatRupiah(assetRetirementPoint.dividendMonthly)} / bulan
                        </span>
                      </div>

                      {/* Metric 4 */}
                      <div>
                        <span className="text-slate-400 text-xs block">Inflasi Beban Hidup Bulanan di Usia {retirementAge}:</span>
                        <span className="text-xs text-slate-300 block">
                          {formatRupiah(assetRetirementPoint.expenseMonthly)} / bulan (dari {formatRupiah(monthlyExpense)})
                        </span>
                      </div>
                    </div>

                    {/* CTA Button to navigate as defined in XML mapping */}
                    <button
                      onClick={() => goToScreen('forecast')}
                      className="bg-[#10B981] hover:bg-[#059669] active:scale-[0.98] transition-all text-white font-bold py-4 px-6 rounded-xl text-center shadow-lg hover:shadow-emerald-900/30 font-sans cursor-pointer"
                    >
                      Lihat Analisis
                    </button>
                  </div>

                  {/* Informational helpful box */}
                  <div className={cn(
                    "p-4 rounded-xl text-xs flex gap-3 border transition-colors duration-300",
                    isDark ? "bg-amber-950/20 border-amber-900/40 text-amber-300" : "bg-amber-50 border-amber-200 text-amber-800"
                  )}>
                    <span className="material-symbols-outlined text-[18px] text-amber-505 shrink-0">tips_and_updates</span>
                    <div>
                      <p className="font-bold">Tips Mempercepat Freedom:</p>
                      <p className="mt-1 leading-relaxed">
                        Tingkatkan investasimu sedikit demi sedikit, cari instrumen dividen dengan yield lebih tinggi, atau kelola gaya hidup awal agar tidak melonjak terlalu kencang!
                      </p>
                    </div>
                  </div>
                </div>

              </div>
            </motion.div>
          ) : (
            <motion.div
              key="forecast-screen"
              initial={direction === 'left' ? { opacity: 0, x: 100 } : { opacity: 0, x: 0 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 100 }}
              transition={{ duration: 0.35, ease: 'easeInOut' }}
              className="flex flex-col gap-6 w-full"
            >
              {/* Header Section */}
              <section className="mb-2">
                <h2 className={cn(
                  "text-3xl md:text-4xl font-extrabold tracking-tight transition-colors duration-300",
                  isDark ? "text-slate-100" : "text-slate-950"
                )}>
                  Simulasi Hidup dari Dividen
                </h2>
                <p className={cn(
                  "text-sm md:text-base mt-2 transition-colors duration-300",
                  isDark ? "text-slate-400" : "text-slate-500"
                )}>
                  Lihat proyeksi bagaimana pendapatan pasif dari dividen Anda mulai mengambil alih pengeluaran hidup satu per satu.
                </p>
              </section>

              {/* 1. Snowball Projection Chart - Reordered on Top */}
              <section className="mb-4">
                <div className={cn(
                  "border rounded-2xl overflow-hidden shadow-sm transition-colors duration-300",
                  isDark ? "bg-slate-900 border-slate-800" : "bg-white border-slate-200"
                )}>
                  
                  {/* Chart header & legend info */}
                  <div className={cn("p-5 border-b flex flex-col md:flex-row md:items-center justify-between gap-4 transition-colors duration-300", isDark ? "border-slate-800" : "border-slate-100")}>
                    <div>
                      <h3 className={cn("text-lg font-bold transition-colors duration-300", isDark ? "text-slate-100" : "text-slate-900")}>Proyeksi Snowball</h3>
                      <p className="text-slate-500 text-xs mt-0.5">Pertumbuhan dividen vs beban hidup tahunan</p>
                    </div>
                    
                    {/* Color indicators */}
                    <div className="flex gap-4">
                      <div className="flex items-center gap-2">
                        <span className="w-3 h-3 rounded-full bg-[#10B981]" />
                        <span className={cn("text-xs font-semibold transition-colors duration-300", isDark ? "text-slate-400" : "text-slate-600")}>Dividen</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="w-3 h-3 rounded-full bg-[#ba1a1a]" />
                        <span className={cn("text-xs font-semibold transition-colors duration-300", isDark ? "text-slate-400" : "text-slate-600")}>Beban Hidup</span>
                      </div>
                    </div>
                  </div>

                  {/* Interactive SVG Chart representation */}
                  <div className="p-4 relative">
                    
                    {/* Hover tooltip absolute overlay */}
                    {activePoint && (
                      <div 
                        className={cn(
                          "absolute text-white p-4 rounded-xl shadow-2xl border min-w-[210px] z-20 pointer-events-none transition-all duration-150",
                          isDark ? "bg-slate-950 border-slate-800" : "bg-[#131b2e] border-slate-850"
                        )}
                        style={{
                          top: '10%',
                          left: '50%',
                          transform: 'translateX(-50%)',
                        }}
                      >
                        <p className="text-xs font-bold text-[#7c839b] mb-1 font-mono">
                          Tahun ke-{activePoint.year} (Usia {activePoint.age})
                        </p>
                        <div className="flex flex-col gap-1 text-xs">
                          <p className="text-[#ffdad6] font-medium leading-normal">
                            Beban: {formatRupiah(activePoint.expenseYearly)}
                          </p>
                          <p className="text-[#10B981] font-bold leading-normal">
                            Dividen: {formatRupiah(activePoint.dividendYearly)}
                          </p>
                        </div>
                        
                        <div className="mt-2 pt-2 border-t border-slate-800 flex justify-between items-center">
                          <span className={cn(
                            "text-[9px] font-black px-2 py-0.5 rounded tracking-wider uppercase inline-block font-sans",
                            activePoint.isMerdeka ? "bg-emerald-500/25 text-emerald-400" : "bg-amber-500/10 text-amber-500"
                          )}>
                            {activePoint.isMerdeka ? 'MERDEKA!' : 'Tumbuh'}
                          </span>
                          <span className="text-[10px] text-slate-400 font-mono">
                            {formatShortRupiah(activePoint.portfolio)}
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Main SVG Vector Canvas */}
                    <div className="w-full select-none">
                      <svg
                        ref={chartRef}
                        onMouseMove={handleMouseMove}
                        onMouseLeave={handleMouseLeave}
                        className={cn(
                          "w-full h-[280px] rounded-xl cursor-crosshair overflow-visible touch-none transition-colors duration-300",
                          isDark ? "bg-slate-950" : "bg-slate-50"
                        )}
                      >
                        {/* Define coordinate boundaries */}
                        {(() => {
                          const paddingLeft = 70;
                          const paddingRight = 40;
                          const paddingTop = 30;
                          const paddingBottom = 45;
                          const width = 850; // virtual layout size, stretches responsively
                          const height = 280;

                          const chartWidth = width - paddingLeft - paddingRight;
                          const chartHeight = height - paddingTop - paddingBottom;

                          // Generate grid lines (y-axis values)
                          const horizontalGridYList = [0, 0.25, 0.5, 0.75, 1];
                          const verticalIndices = [0, 9, 19, 29, 39, 49]; // indices for year 1, 10, 20, 30, 40, 50

                          // Create points for graph paths
                          const divPoints = chartData.map((d, idx) => {
                            const x = paddingLeft + (idx / (chartData.length - 1)) * chartWidth;
                            const y = height - paddingBottom - (d.dividendYearly / maxChartVal) * chartHeight;
                            return `${x},${y}`;
                          });

                          const expPoints = chartData.map((d, idx) => {
                            const x = paddingLeft + (idx / (chartData.length - 1)) * chartWidth;
                            const y = height - paddingBottom - (d.expenseYearly / maxChartVal) * chartHeight;
                            return `${x},${y}`;
                          });

                          // Polygon area points for Dividen under-shimmer
                          const areaPoints = [
                            `${paddingLeft},${height - paddingBottom}`,
                            ...divPoints,
                            `${paddingLeft + chartWidth},${height - paddingBottom}`
                          ].join(' ');

                          const pointsStr = divPoints.join(' ');
                          const expPointsStr = expPoints.join(' ');

                          // Selected point coordinates for hover tracker
                          const highlightX = paddingLeft + (activeIndex / (chartData.length - 1)) * chartWidth;
                          const highlightDividendY = height - paddingBottom - (activePoint.dividendYearly / maxChartVal) * chartHeight;
                          const highlightExpenseY = height - paddingBottom - (activePoint.expenseYearly / maxChartVal) * chartHeight;

                          return (
                            <>
                              <defs>
                                <linearGradient id="chartUnderGrad" x1="0" y1="0" x2="0" y2="1">
                                  <stop offset="0%" stopColor="#10B981" stopOpacity="0.25" />
                                  <stop offset="100%" stopColor="#10B981" stopOpacity="0.00" />
                                </linearGradient>
                              </defs>

                              {/* Drawing Y axes horizontal grid lines & labels */}
                              {horizontalGridYList.map((percent, idx) => {
                                const yPos = paddingTop + percent * chartHeight;
                                const textVal = maxChartVal * (1 - percent);
                                return (
                                  <g key={`grid-y-${idx}`}>
                                    <line
                                      x1={paddingLeft}
                                      y1={yPos}
                                      x2={width - paddingRight}
                                      y2={yPos}
                                      stroke={isDark ? "#1e293b" : "#E2E8F0"}
                                      strokeDasharray="4 4"
                                      strokeWidth={1}
                                    />
                                    <text
                                      x={paddingLeft - 10}
                                      y={yPos + 4}
                                      fontSize="10"
                                      fill={isDark ? "#94A3B8" : "#64748B"}
                                      fontWeight="bold"
                                      textAnchor="end"
                                      fontFamily="monospace"
                                    >
                                      {formatShortRupiah(textVal)}
                                    </text>
                                  </g>
                                );
                              })}

                              {/* Drawing X axes vertical guides & year markers */}
                              {verticalIndices.map((dataIndex, idx) => {
                                if (dataIndex >= chartData.length) return null;
                                const item = chartData[dataIndex];
                                const xPos = paddingLeft + (dataIndex / (chartData.length - 1)) * chartWidth;
                                return (
                                  <g key={`grid-x-${idx}`}>
                                    <line
                                      x1={xPos}
                                      y1={paddingTop}
                                      x2={xPos}
                                      y2={height - paddingBottom}
                                      stroke={isDark ? "#1e293b" : "#E2E8F0"}
                                      strokeWidth={1}
                                    />
                                    <text
                                      x={xPos}
                                      y={height - paddingBottom + 20}
                                      fontSize="10"
                                      fill={isDark ? "#94A3B8" : "#64748B"}
                                      fontWeight="medium"
                                      textAnchor="middle"
                                    >
                                      {item.year}
                                    </text>
                                  </g>
                                );
                              })}

                              {/* Filled Gradient Area Under Dividen Graph */}
                              <polygon
                                points={areaPoints}
                                fill="url(#chartUnderGrad)"
                              />

                              {/* Crimson Dashed Line for Expense (Beban Hidup) */}
                              <polyline
                                fill="none"
                                stroke="#ba1a1a"
                                strokeDasharray="5"
                                strokeWidth={2.5}
                                points={expPointsStr}
                              />

                              {/* Bright Emerald Green Path for Dividends */}
                              <polyline
                                fill="none"
                                stroke="#10B981"
                                strokeWidth={3}
                                points={pointsStr}
                              />

                              {/* Interactive Hover Guides & Circles */}
                              <line
                                x1={highlightX}
                                y1={paddingTop - 10}
                                x2={highlightX}
                                y2={height - paddingBottom + 10}
                                stroke="#94A3B8"
                                strokeWidth={1.5}
                                strokeDasharray="2 2"
                              />

                              {/* Indicators at the highlight location */}
                              <circle
                                cx={highlightX}
                                cy={highlightDividendY}
                                r={6}
                                fill="white"
                                stroke="#10B981"
                                strokeWidth={3.5}
                                className="shadow-lg"
                              />

                              <circle
                                cx={highlightX}
                                cy={highlightExpenseY}
                                r={5}
                                fill="white"
                                stroke="#ba1a1a"
                                strokeWidth={2}
                              />
                            </>
                          );
                        })()}
                      </svg>
                    </div>

                    {/* Chart axis label info */}
                    <div className="text-center text-[10px] font-bold text-slate-400 mt-2 uppercase tracking-widest">
                      Tahun Proyeksi Simulasi
                    </div>

                  </div>
                </div>
              </section>

              {/* 2. Level Analysis Section (Bento Grid of Milestones) */}
              <section className="mb-4">
                <div className="flex items-center gap-2 mb-4">
                  <h3 className={cn("text-xl font-bold transition-colors duration-300", isDark ? "text-slate-100" : "text-slate-900")}>Tahapan Journey</h3>
                  <span className={cn("material-symbols-outlined text-sm cursor-help", isDark ? "text-slate-500" : "text-slate-400")} title="Tahapan berdasarkan cakupan dividen terhadap pengeluaran">
                    info
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  
                  {/* Lvl 1 Card */}
                  <div className={cn(
                    "p-5 rounded-2xl shadow-sm hover:scale-[1.01] transition-all flex flex-col justify-between border",
                    isDark ? "bg-slate-900 border-slate-800/80" : "bg-white border-slate-200"
                  )}>
                    <div>
                      <div className="flex justify-between items-start mb-4">
                        <div className={cn(
                          "w-12 h-12 rounded-xl flex items-center justify-center transition-colors duration-300",
                          isDark ? "bg-slate-800 text-slate-350" : "bg-slate-100 text-slate-700"
                        )}>
                          <span className="material-symbols-outlined text-[24px]">coffee</span>
                        </div>
                        <span className={cn(
                          "text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider transition-colors duration-300",
                          isDark ? "bg-slate-800 text-slate-400" : "bg-slate-100 text-slate-500"
                        )}>
                          Lvl 1
                        </span>
                      </div>
                      <h4 className={cn("text-lg font-bold mb-1 transition-colors duration-300", isDark ? "text-slate-200" : "text-slate-900")}>Kopi &amp; Jajan</h4>
                      <p className={cn("text-sm leading-relaxed mb-6 transition-colors duration-300", isDark ? "text-slate-400" : "text-slate-500")}>
                        {milestones.lvl1 ? (
                          `Umur ke-${milestones.lvl1.year}: Dividen bulanan mencakup ${formatShortRupiah(milestones.lvl1.amount)}/bln sudah membiayai pengeluaran kecil seperti kopi premium harian atau jajanan santai tanpa menguras tabungan.`
                        ) : (
                          'Dividen belum cukup membiayai jajan harian dalam rentang simulasi.'
                        )}
                      </p>
                    </div>

                    <div className={cn("flex justify-between items-center border-t pt-4 transition-colors duration-300", isDark ? "border-slate-800/70" : "border-slate-100")}>
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">STATUS</span>
                      <span className={cn(
                        "text-sm font-extrabold px-2.5 py-1 rounded-md transition-all duration-300",
                        isDark ? "text-emerald-400 bg-emerald-950/40" : "text-[#10B981] bg-emerald-50"
                      )}>
                        {milestones.lvl1 ? `Usia ${milestones.lvl1.age}` : 'Belum Tercapai'}
                      </span>
                    </div>
                  </div>

                  {/* Lvl 2 Card */}
                  <div className={cn(
                    "p-5 rounded-2xl shadow-sm hover:scale-[1.01] transition-all flex flex-col justify-between border",
                    isDark ? "bg-slate-900 border-slate-800/80" : "bg-white border-slate-200"
                  )}>
                    <div>
                      <div className="flex justify-between items-start mb-4">
                        <div className={cn(
                          "w-12 h-12 rounded-xl flex items-center justify-center transition-colors duration-300",
                          isDark ? "bg-blue-950/65 text-blue-400" : "bg-blue-50 text-blue-600"
                        )}>
                          <span className="material-symbols-outlined text-[24px]">receipt_long</span>
                        </div>
                        <span className={cn(
                          "text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider transition-colors duration-300",
                          isDark ? "bg-slate-800 text-slate-400" : "bg-slate-100 text-slate-500"
                        )}>
                          Lvl 2
                        </span>
                      </div>
                      <h4 className={cn("text-lg font-bold mb-1 transition-colors duration-300", isDark ? "text-slate-200" : "text-slate-900")}>Tagihan Tetap</h4>
                      <p className={cn("text-sm leading-relaxed mb-6 transition-colors duration-300", isDark ? "text-slate-400" : "text-slate-500")}>
                        {milestones.lvl2 ? (
                          `Umur ke-${milestones.lvl2.year}: Dividen bulanan mencakup ${formatShortRupiah(milestones.lvl2.amount)}/bln sudah bisa membiayai seluruh tagihan rutin, listrik, air, internet secara bulanan.`
                        ) : (
                          'Dividen belum mencakup tagihan rutin bulanan pada opsi investasi saat ini.'
                        )}
                      </p>
                    </div>

                    <div className={cn("flex justify-between items-center border-t pt-4 transition-colors duration-300", isDark ? "border-slate-800/70" : "border-slate-100")}>
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">STATUS</span>
                      <span className={cn(
                        "text-sm font-extrabold px-2.5 py-1 rounded-md transition-all duration-300",
                        isDark ? "text-emerald-400 bg-emerald-950/40" : "text-[#10B981] bg-emerald-50"
                      )}>
                        {milestones.lvl2 ? `Usia ${milestones.lvl2.age}` : 'Belum Tercapai'}
                      </span>
                    </div>
                  </div>

                  {/* Lvl 3 Card */}
                  <div className={cn(
                    "p-5 rounded-2xl shadow-sm hover:scale-[1.01] transition-all flex flex-col justify-between border",
                    isDark ? "bg-slate-900 border-slate-800/80" : "bg-white border-slate-200"
                  )}>
                    <div>
                      <div className="flex justify-between items-start mb-4">
                        <div className={cn(
                          "w-12 h-12 rounded-xl flex items-center justify-center transition-colors duration-300",
                          isDark ? "bg-amber-950/65 text-amber-400" : "bg-amber-50 text-amber-600"
                        )}>
                          <span className="material-symbols-outlined text-[24px]">payments</span>
                        </div>
                        <span className={cn(
                          "text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider transition-colors duration-300",
                          isDark ? "bg-slate-800 text-slate-400" : "bg-slate-100 text-slate-500"
                        )}>
                          Lvl 3
                        </span>
                      </div>
                      <h4 className={cn("text-lg font-bold mb-1 transition-colors duration-300", isDark ? "text-slate-200" : "text-slate-900")}>Survival (50%)</h4>
                      <p className={cn("text-sm leading-relaxed mb-6 transition-colors duration-300", isDark ? "text-slate-400" : "text-slate-500")}>
                        {milestones.lvl3 ? (
                          `Umur ke-${milestones.lvl3.year}: Dividen bulanan mencakup ${formatShortRupiah(milestones.lvl3.amount)}/bln, sudah mencukupi setengah (50%) dari seluruh pengeluaran bulanan yang terus disesuaikan dengan inflasi.`
                        ) : (
                          'Belum mencakup 50% dari pengeluaran bulanan pada rentang 55 tahun.'
                        )}
                      </p>
                    </div>

                    <div className={cn("flex justify-between items-center border-t pt-4 transition-colors duration-300", isDark ? "border-slate-800/70" : "border-slate-100")}>
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">STATUS</span>
                      <span className={cn(
                        "text-sm font-extrabold px-2.5 py-1 rounded-md transition-all duration-300",
                        isDark ? "text-emerald-400 bg-emerald-950/40" : "text-[#10B981] bg-emerald-50"
                      )}>
                        {milestones.lvl3 ? `Usia ${milestones.lvl3.age}` : 'Belum Tercapai'}
                      </span>
                    </div>
                  </div>

                  {/* Lvl 4 Card: Highlighted Premium Dark Card to match the mockup exactly */}
                  <div className="bg-[#131b2e] dark outline-none p-5 rounded-2xl shadow-lg hover:scale-[1.01] transition-all text-white flex flex-col justify-between relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/10 blur-xl rounded-full" />
                    <div>
                      <div className="flex justify-between items-start mb-4 relative z-10">
                        <div className="w-12 h-12 bg-[#10B981] rounded-xl flex items-center justify-center text-white shadow-md">
                          <span className="material-symbols-outlined text-[24px] font-bold">stars</span>
                        </div>
                        <span className="text-xs font-extrabold bg-[#10B981] text-white px-3 py-1 rounded-full uppercase tracking-wider">
                          Lvl 4
                        </span>
                      </div>
                      <h4 className="text-lg font-bold mb-1 text-white">Financial Freedom</h4>
                      <p className="text-slate-300 text-sm leading-relaxed mb-6">
                        {milestones.lvl4 ? (
                          `Umur ke-${milestones.lvl4.year}: Dividen bulanan mencapai ${formatShortRupiah(milestones.lvl4.amount)}/bln. Melompati garis pengeluaran hidup penuh Anda. Bebas finansial sejati (Merdeka!).`
                        ) : (
                          'Berdasarkan hitungan saat ini, kondisi kebebasan finansial penuh (merdeka) belum tercapai dalam 50 tahun. Coba naikkan kontribusi bulanan!'
                        )}
                      </p>
                    </div>

                    <div className="flex justify-between items-center border-t border-slate-800 pt-4 relative z-10">
                      <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">STATUS</span>
                      <span className="text-sm font-extrabold text-[#10B981] bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-md uppercase">
                        {milestones.lvl4 ? `Usia ${milestones.lvl4.age}` : 'Fase Akumulasi'}
                      </span>
                    </div>
                  </div>

                </div>
              </section>

              {/* 3. Asset Estimation Section (Large Highlight Hero Layout) */}
              <section className="mb-4">
                <div className="relative overflow-hidden rounded-2xl p-6 md:p-8 text-white min-h-[220px] shadow-xl flex flex-col justify-between" style={{ background: '#0F172A' }}>
                  
                  {/* Beautiful visual accent blobs */}
                  <div className="absolute -top-12 -right-12 w-48 h-48 border-[18px] border-white/5 rounded-full" />
                  <div className="absolute top-28 -right-6 w-28 h-28 border-[8px] border-white/5 rounded-full" />
                  <div className="absolute -bottom-10 left-12 w-32 h-32 bg-emerald-500/10 rounded-full blur-2xl" />

                  <div className="relative z-10">
                    <div className="flex items-center gap-2 mb-2 text-emerald-400">
                      <span className="material-symbols-outlined text-[18px] font-bold">track_changes</span>
                      <h3 className="text-[10px] font-extrabold tracking-widest uppercase text-slate-300">
                        ESTIMASI ASET DI BATAS USIA PRODUKTIF ({retirementAge} TAHUN)
                      </h3>
                    </div>
                    
                    <div className="mb-4">
                      <p className="text-3xl md:text-4xl font-black text-white leading-tight font-mono">
                        {formatRupiah(assetRetirementPoint.portfolio)}
                      </p>
                    </div>

                    <p className="text-slate-300 text-xs md:text-sm mb-6 max-w-[90%] leading-relaxed">
                      Proyeksi perkiraan saldo portofolio total Anda saat menyentuh umur {retirementAge} tahun. Sesuai pengaturan skenario, setoran rutin investasi bulanan otomatis dihentikan dan seluruh aset berlipat ganda murni dari compounding bunga majemuk instrumen.
                    </p>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="bg-white/5 backdrop-blur-md rounded-xl p-3 border border-white/10">
                        <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">DIVIDEN PER BULAN</p>
                        <p className="text-sm md:text-base font-extrabold text-white leading-none font-mono">
                          {formatRupiah(assetRetirementPoint.dividendMonthly)}
                        </p>
                      </div>
                      <div className="bg-white/5 backdrop-blur-md rounded-xl p-3 border border-white/10">
                        <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">PENGELUARAN (TERINFLASI)</p>
                        <p className="text-sm md:text-base font-extrabold text-white leading-none font-mono">
                          {formatRupiah(assetRetirementPoint.expenseMonthly)}
                        </p>
                      </div>
                    </div>
                  </div>

                </div>
              </section>

              {/* 4. Portfolio Asset Milestones (Rangkuman Aset Grid) */}
              <section className="mb-4">
                <div className="flex items-center gap-2 mb-3">
                  <span className="material-symbols-outlined text-[#10B981] font-bold">pie_chart</span>
                  <h3 className={cn("text-lg font-extrabold uppercase tracking-tight transition-colors duration-300", isDark ? "text-slate-200" : "text-slate-900")}>
                    Rangkuman Aset
                  </h3>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
                  {[30, 40, 50, 60, 70, 80].map((age) => {
                    const matched = projection.find(p => p.age === age);
                    const isMerdeka = matched ? matched.isMerdeka : false;
                    const amount = matched ? matched.portfolio : 0;
                    
                    return (
                      <div key={`summary-age-${age}`} className={cn(
                        "p-3.5 rounded-xl shadow-sm relative flex flex-col justify-between group hover:border-[#10B981] transition-all border",
                        isDark ? "bg-slate-900 border-slate-800/80" : "bg-white border-slate-200"
                      )}>
                        <p className={cn("text-[10px] font-extrabold uppercase transition-colors duration-300", isDark ? "text-slate-550" : "text-slate-400")}>Usia {age}</p>
                        <p className={cn("text-xs md:text-sm font-extrabold mt-2 font-mono transition-colors duration-300", isDark ? "text-slate-100" : "text-slate-900")}>
                          {formatShortRupiah(amount)}
                        </p>
                        {isMerdeka && (
                          <span className={cn(
                            "absolute top-2 right-2 text-[8px] font-black px-1.5 py-0.5 rounded uppercase tracking-wider",
                            isDark ? "bg-emerald-950/60 text-emerald-400" : "bg-emerald-50 text-emerald-600"
                          )}>
                            MERDEKA
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
                <p className="mt-2 text-slate-500 text-[10px] italic">
                  *Nilai estimasi total nilai portofolio Anda disesuaikan s/d pensiun.
                </p>
              </section>

              {/* 5. CTA Trigger Card with xpath match 'Simulasi Ulang' */}
              <section className="mb-2">
                <div className={cn(
                  "rounded-2xl p-6 flex flex-col sm:flex-row items-center justify-between gap-6 border transition-all duration-300",
                  isDark ? "bg-slate-900/40 border-slate-800" : "bg-slate-100 border-slate-200"
                )}>
                  <div className="text-center sm:text-left">
                    <h4 className={cn("text-lg font-bold transition-colors duration-300", isDark ? "text-slate-250" : "text-slate-900")}>Ingin Pensiun Lebih Cepat?</h4>
                    <p className={cn("text-sm mt-1 transition-colors duration-300", isDark ? "text-slate-400" : "text-slate-500")}>Ubah variabel investasi atau gaya hidup Anda untuk melihat dampaknya secara instan.</p>
                  </div>
                  
                  <button
                    onClick={() => goToScreen('inputs')}
                    className="bg-[#10B981] hover:bg-[#059669] active:scale-[0.98] transition-all text-white font-bold py-3.5 px-8 rounded-xl shadow-md cursor-pointer font-sans text-sm w-full sm:w-auto"
                  >
                    Simulasi Ulang
                  </button>
                </div>
              </section>

            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Persistent App Nav Bar for Desktop & Mobile with strict xpath tags */}
      <nav className={cn(
        "fixed bottom-0 left-0 w-full z-50 h-20 px-6 flex justify-around items-center border-t transition-all duration-300",
        isDark ? "bg-slate-900 border-slate-800 shadow-[0_-4px_12px_rgba(0,0,0,0.35)]" : "bg-white border-slate-200 shadow-[0_-4px_12px_rgba(0,0,0,0.03)]"
      )}>
        {/* Inputs button tab */}
        <button
          onClick={() => goToScreen('inputs')}
          className={cn(
            "flex flex-col items-center justify-center p-2 rounded-xl transition-all outline-none gap-1",
            screen === 'inputs' ? "text-[#10B981] font-bold" : (isDark ? "text-slate-500 hover:text-slate-300" : "text-slate-400 hover:text-slate-600")
          )}
        >
          <span className="material-symbols-outlined text-[24px]">edit_note</span>
          <span className="font-semibold text-xs tracking-wide">Inputs</span>
        </button>

        {/* Forecast button tab */}
        <button
          onClick={() => goToScreen('forecast')}
          className={cn(
            "flex flex-col items-center justify-center p-2 rounded-xl transition-all outline-none gap-1",
            screen === 'forecast' ? "text-[#10B981] font-bold" : (isDark ? "text-slate-500 hover:text-slate-300" : "text-slate-400 hover:text-slate-600")
          )}
        >
          <span className="material-symbols-outlined text-[24px]">show_chart</span>
          <span className="font-semibold text-xs tracking-wide">Forecast</span>
        </button>
      </nav>
    </div>
  );
}
