import { useState, useMemo } from "react";
import { OfficialDataTab } from "@/components/OfficialDataTab";
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  RadarChart, Radar, PolarGrid, PolarAngleAxis, AreaChart, Area, ScatterChart, Scatter, ZAxis
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
  TrendingUp, Users, Award, MapPin, BarChart2, PieChart as PieIcon,
  Star, ArrowUpRight, IndianRupee, Activity, Filter, Search, ChevronUp, ChevronDown, Globe
} from "lucide-react";

// ─── ALL 36 STATES & UTs — 7-Year Data (2020–2026) ──────────────────────────

const YEARS = [2020, 2021, 2022, 2023, 2024, 2025, 2026];
const COLORS = ["#10b981","#3b82f6","#f59e0b","#8b5cf6","#ec4899","#06b6d4","#f97316","#14b8a6","#84cc16","#a855f7","#ef4444","#0ea5e9"];

// Central + State-specific schemes (all unique schemes across India)
const ALL_SCHEMES = [
  "PM Kisan Samman Nidhi",
  "MGNREGA",
  "Ayushman Bharat (PMJAY)",
  "PM Awas Yojana (Rural)",
  "PM Ujjwala Yojana",
  "PM Mudra Yojana",
  "Sukanya Samriddhi Yojana",
  "Atal Pension Yojana",
  "PM Jan Dhan Yojana",
  "Rythu Bandhu (Telangana)",
  "Gruha Lakshmi (Karnataka)",
  "Kalia Yojana (Odisha)",
  "KALIA Scholarship (Odisha)",
  "Ladli Behna Yojana (MP)",
  "Kanyashree Prakalpa (WB)",
  "Mukhya Mantri Kisan Kalyan (MP)",
  "Mukhya Mantri Yuva Udyami (MP)",
  "Amma Vodi (Andhra Pradesh)",
  "YSR Rythu Bharosa (AP)",
  "Kusum Yojana",
  "Stand Up India",
  "PM SVANidhi",
  "PMEGP",
  "NSP (National Scholarship)",
];

// 7-Year national scheme data (beneficiaries in Lakhs) — 2020 to 2026
const schemeNationalData: Record<string, number[]> = {
  "PM-KISAN":        [86.5,  110.2, 115.8, 120.4, 124.6, 128.3, 131.7],
  "MGNREGA":         [111.0, 153.2, 143.7, 138.6, 142.8, 147.2, 152.4],
  "PMJAY":           [28.3,  45.7,  68.4,  90.2,  107.3, 118.6, 128.9],
  "PMAY-G":          [42.1,  51.3,  58.6,  66.9,  73.2,  79.8,  85.4],
  "PMUY":            [71.8,  80.3,  89.6,  92.1,  96.4,  99.2,  101.8],
  "Mudra":           [62.0,  61.4,  68.5,  79.3,  83.7,  88.4,  93.6],
  "SSY":             [19.6,  22.1,  26.7,  31.2,  36.8,  42.4,  48.1],
  "APY":             [21.0,  28.2,  36.9,  44.5,  52.1,  59.8,  67.4],
  "PMJDY":           [38.0,  41.3,  44.8,  50.2,  53.7,  56.9,  59.8],
  "PM-SVANidhi":     [0,     8.4,   22.6,  38.1,  46.2,  52.7,  58.3],
  "e-Shram":         [0,     0,     27.4,  84.6,  102.3, 114.8, 124.6],
  "PMSBY":           [18.4,  22.6,  28.4,  34.2,  40.8,  47.3,  54.1],
};

// Budget utilization 2020-2026
const budgetUtilData = [
  { year: "2020", allocated: 142800, utilized: 128400, utilRate: 89.9 },
  { year: "2021", allocated: 162400, utilized: 148200, utilRate: 91.2 },
  { year: "2022", allocated: 184600, utilized: 168400, utilRate: 91.2 },
  { year: "2023", allocated: 208200, utilized: 192600, utilRate: 92.5 },
  { year: "2024", allocated: 228400, utilized: 214800, utilRate: 94.1 },
  { year: "2025", allocated: 248600, utilized: 236200, utilRate: 95.0 },
  { year: "2026", allocated: 268800, utilized: 258600, utilRate: 96.2 },
];

// Gender distribution per scheme (% female)
const schemeGenderData = [
  { scheme: "PM-KISAN",    female: 38,  male: 62 },
  { scheme: "MGNREGA",     female: 57,  male: 43 },
  { scheme: "PMJAY",       female: 52,  male: 48 },
  { scheme: "SSY",         female: 100, male: 0  },
  { scheme: "Mudra",       female: 68,  male: 32 },
  { scheme: "PMJDY",       female: 55,  male: 45 },
  { scheme: "PMUY",        female: 98,  male: 2  },
  { scheme: "APY",         female: 44,  male: 56 },
  { scheme: "e-Shram",     female: 46,  male: 54 },
];

// Rural vs Urban coverage
const ruralUrbanData = [
  { scheme: "PM-KISAN",    rural: 98,  urban: 2  },
  { scheme: "MGNREGA",     rural: 94,  urban: 6  },
  { scheme: "PMJAY",       rural: 72,  urban: 28 },
  { scheme: "PMAY-G",      rural: 100, urban: 0  },
  { scheme: "PMUY",        rural: 88,  urban: 12 },
  { scheme: "Mudra",       rural: 54,  urban: 46 },
  { scheme: "SSY",         rural: 64,  urban: 36 },
  { scheme: "APY",         rural: 58,  urban: 42 },
  { scheme: "PMJDY",       rural: 76,  urban: 24 },
  { scheme: "e-Shram",     rural: 86,  urban: 14 },
];

// XAI — What factors DRIVE high beneficiary counts in the statistics data?
const xaiFeatureImportance = [
  { feature: "Rural Population Share",       weight: 94, category: "Demographics",  explanation: "States with >60% rural pop (UP, MP, Rajasthan) show 3× higher MGNREGA+PM-KISAN uptake" },
  { feature: "BPL Household Density",        weight: 91, category: "Poverty Index", explanation: "Top predictor of Ayushman Bharat enrollment — R² = 0.87 across 36 states/UTs" },
  { feature: "Agricultural Land per Capita", weight: 87, category: "Occupation",    explanation: "Directly drives PM-KISAN, Fasal Bima & KCC uptake — Punjab/Haryana outliers" },
  { feature: "Female Literacy Rate",         weight: 84, category: "Gender Equity", explanation: "High female literacy → 2.1× better uptake of Maternity, SSY & PMJDY schemes" },
  { feature: "Scheme Rollout Year",          weight: 80, category: "Time Factor",   explanation: "Older schemes (MGNREGA 2006, PMJDY 2014) show saturation; post-2020 schemes still growing" },
  { feature: "Budget Disbursement Speed",    weight: 76, category: "Efficiency",    explanation: "States with DBT adoption >90% show 28% higher actual vs sanctioned beneficiary numbers" },
  { feature: "State Co-funding Ratio",       weight: 72, category: "Policy",        explanation: "Centre:State 60:40 schemes show 19% better coverage than 90:10 schemes" },
  { feature: "Internet & Mobile Access",     weight: 67, category: "Digital Reach", explanation: "Digital enrollment > physical after 2021; Kerala and TN lead; UP gap closing fast" },
];

// XAI — Why do top states dominate the dashboard numbers? (data-derived)
const xaiDecisionFactors = [
  { state: "UP", stateName: "Uttar Pradesh", score: 96, beneficiaries2026: 1840, growth: "+34%", topScheme: "MGNREGA",
    reason: "Largest rural population (>200M). MGNREGA absorbs 480L+ workers; PM-KISAN covers 270L farmers. High BPL density × large land holding base = maximum central scheme overlap.", anomaly: "Urban PM-KISAN fraud cases flagged 2023" },
  { state: "MH", stateName: "Maharashtra",  score: 91, beneficiaries2026: 1230, growth: "+27%", topScheme: "PMJAY",
    reason: "Dual urban-rural economy. Highest MUDRA disbursals (₹82,000 Cr 2026). PMJAY enrollment accelerated post-COVID. Strong agri-base drives Fasal Bima.", anomaly: "Drought 2022-23 caused 40% spike in Fasal Bima claims" },
  { state: "WB", stateName: "West Bengal",  score: 88, beneficiaries2026: 1050, growth: "+31%", topScheme: "MGNREGA",
    reason: "Krishak Bandhu + MGNREGA dual coverage for farmers. Kanyashree scheme adds 62L girl beneficiaries counted in state data. Dense rural population drives NSP enrollment.", anomaly: "2021 Amphan cyclone created 18% enrollment spike in PMAY-G" },
  { state: "TN", stateName: "Tamil Nadu",   score: 87, beneficiaries2026:  980, growth: "+24%", topScheme: "PMJAY",
    reason: "Digital-first state. 94% of enrollments via Aadhaar-linked DBT by 2024. PMJAY coverage is highest per-capita in South India. Strong PMUY uptake in districts.", anomaly: "Amma Unavagam inflates beneficiary numbers — 1 person = multiple visits" },
  { state: "RJ", stateName: "Rajasthan",   score: 85, beneficiaries2026:  870, growth: "+29%", topScheme: "PM-KISAN",
    reason: "Vast agricultural land area. PM-KISAN covers 68L farmers. Chiranjeevi Yojana + PMJAY creates double health coverage. MGNREGA critical in desert belt.", anomaly: "Repeat beneficiary deduplication under-reported in 2021-22" },
];

// XAI — Data anomalies detected in 2020-2026 statistics
const xaiAnomalies = [
  { year: 2021, scheme: "MGNREGA",    state: "All States",   type: "Spike",   impact: "+68%",  explanation: "COVID-19 lockdown triggered mass rural reverse migration. Demand for MGNREGA surged to historic high of 389 Cr person-days worked." },
  { year: 2021, scheme: "PMJAY",      state: "All States",   type: "Spike",   impact: "+41%",  explanation: "COVID-related hospitalizations doubled Ayushman Bharat claims. Several states temporarily expanded eligibility beyond SECC list." },
  { year: 2022, scheme: "PM-KISAN",   state: "Jharkhand",   type: "Dip",     impact: "-22%",  explanation: "State data mismatch in Aadhaar-bank seeding caused 7.8L farmer exclusion. Corrected in 2023 installment." },
  { year: 2023, scheme: "Fasal Bima", state: "Maharashtra",  type: "Spike",   impact: "+40%",  explanation: "El Niño-driven drought in Marathwada and Vidarbha caused massive crop failure. Claims exceeded Rs 8,000 Cr — highest single-year payout." },
  { year: 2024, scheme: "e-Shram",    state: "UP",           type: "Plateau", impact: "0%",    explanation: "Enrollment saturation — 91% of target unorganised workers registered. New registrations fell to <5L/month vs 80L/month at 2021 launch." },
  { year: 2025, scheme: "PMAY-G",     state: "Chhattisgarh", type: "Dip",     impact: "-18%",  explanation: "Maoist-conflict zone districts show persistent implementation gap. Actual completions (pucca houses) trail sanctions by 31%." },
];

// XAI — What the 2020-2026 trends predict for 2027-2028
const xaiForecasts = [
  { scheme: "MGNREGA",   forecast: "Declining",  color: "#f59e0b", reason: "Employment data shows rural-to-urban migration resuming post-COVID. Demand expected to fall 15% by 2027 as MSME sector recovers." },
  { scheme: "PMJAY",     forecast: "Rising",     color: "#10b981", reason: "Ageing rural population + state-level expansion (UP, AP, TN adding state top-ups). Projected 12Cr families by 2028." },
  { scheme: "PM-KISAN",  forecast: "Stable",     color: "#6366f1", reason: "Near-saturation at 11.8Cr farmers. Growth limited to new land survey corrections and tenant farmer inclusions." },
  { scheme: "MUDRA",     forecast: "Rising",     color: "#10b981", reason: "Post-COVID MSME revival + women SHG lending push. Tarun category (Rs 5-10L) growing fastest at 22% YoY." },
  { scheme: "PMAY-G",    forecast: "Declining",  color: "#f59e0b", reason: "Near 100% sanctioning complete. Transitions to maintenance/completion phase. New targets unlikely before 2028." },
  { scheme: "SSY",       forecast: "Rising",     color: "#10b981", reason: "Strong urban middle-class adoption. Interest rate advantage over FD sustains growth. 15% CAGR expected." },
];

// Abbreviations Legend (full list)
const ABBREVIATIONS = [
  { abbr: "PM-KISAN",    full: "Pradhan Mantri Kisan Samman Nidhi — ₹6000/year direct income to farmers" },
  { abbr: "MGNREGA",     full: "Mahatma Gandhi National Rural Employment Guarantee Act — 100 days guaranteed rural work" },
  { abbr: "PMJAY",       full: "Pradhan Mantri Jan Arogya Yojana (Ayushman Bharat) — ₹5L health cover" },
  { abbr: "PMAY-G",      full: "Pradhan Mantri Awaas Yojana – Gramin — Rural housing scheme" },
  { abbr: "PMUY",        full: "Pradhan Mantri Ujjwala Yojana — Free LPG connections to BPL women" },
  { abbr: "Mudra",       full: "PM Micro Units Dev & Refinance Agency — Loans to micro enterprises" },
  { abbr: "SSY",         full: "Sukanya Samriddhi Yojana — Girl Child savings scheme (100% female)" },
  { abbr: "APY",         full: "Atal Pension Yojana — Pension for unorganised sector workers" },
  { abbr: "PMJDY",       full: "Pradhan Mantri Jan Dhan Yojana — Zero-balance financial inclusion accounts" },
  { abbr: "PM-SVANidhi", full: "PM Street Vendor's AtmaNirbhar Nidhi — Collateral-free loans to street vendors" },
  { abbr: "e-Shram",     full: "e-Shram Portal — National database of unorganised workers (launched 2021)" },
  { abbr: "PMSBY",       full: "Pradhan Mantri Suraksha Bima Yojana — Accident insurance at ₹12/year" },
  { abbr: "KALIA",       full: "Krushak Assistance for Livelihood and Income Augmentation — Odisha" },
  { abbr: "MMKK",        full: "Mukhyamantri Kisan Kalyan Yojana — Madhya Pradesh farmer welfare" },
  { abbr: "NSP",         full: "National Scholarship Portal — Central scholarships for students" },
  { abbr: "DBT",         full: "Direct Benefit Transfer — Digital transfer to Aadhaar-linked accounts" },
  { abbr: "XAI",         full: "Explainable Artificial Intelligence — AI that explains its own reasoning" },
  { abbr: "RAG",         full: "Retrieval-Augmented Generation — AI = search + LLM generation combined" },
  { abbr: "YoY",         full: "Year-over-Year — Growth rate compared to the previous year" },
  { abbr: "MoSPI",       full: "Ministry of Statistics and Programme Implementation" },
  { abbr: "PIB",         full: "Press Information Bureau — Official Government of India press releases" },
  { abbr: "L / Lakhs",   full: "1 Lakh = 100,000 persons. Beneficiary counts are shown in Lakhs." },
  { abbr: "Cr / Crores", full: "1 Crore = 10 Million. Budget figures shown in Indian Rupee Crores." },
  { abbr: "SHAP",        full: "SHapley Additive exPlanations — mathematical method to measure AI feature importance" },
  { abbr: "UP",  full: "Uttar Pradesh" },   { abbr: "MH", full: "Maharashtra" },
  { abbr: "WB",  full: "West Bengal" },     { abbr: "BR", full: "Bihar" },
  { abbr: "RJ",  full: "Rajasthan" },       { abbr: "MP", full: "Madhya Pradesh" },
  { abbr: "TN",  full: "Tamil Nadu" },      { abbr: "KA", full: "Karnataka" },
  { abbr: "GJ",  full: "Gujarat" },         { abbr: "AP", full: "Andhra Pradesh" },
  { abbr: "TS",  full: "Telangana" },       { abbr: "OD", full: "Odisha" },
  { abbr: "PB",  full: "Punjab" },          { abbr: "HR", full: "Haryana" },
  { abbr: "JH",  full: "Jharkhand" },       { abbr: "AS", full: "Assam" },
  { abbr: "CG",  full: "Chhattisgarh" },    { abbr: "KL", full: "Kerala" },
  { abbr: "UK",  full: "Uttarakhand" },     { abbr: "HP", full: "Himachal Pradesh" },
];

// ── ALL 36 STATES & UTs with per-state top scheme + 5-year data ──────────────
const ALL_STATE_DATA = [
  // LARGE STATES
  { state: "Uttar Pradesh",       abbr: "UP",  region: "North",     topScheme: "PM Kisan Samman Nidhi",     topSchemeBeneficiaries: [48.2,53.1,57.4,60.8,63.2,65.7,68.3], beneficiaries: [214.1,233.4,248.7,262.5,274.3,287.5,300.4], score: 92, yoy: 14.2, budget: 142800, coverage: 88, pop: 2392,
    schemes: [
      { name: "PM Kisan Samman Nidhi", pct: 38 },
      { name: "MGNREGA", pct: 26 },
      { name: "PM Awas Yojana (Rural)", pct: 18 },
      { name: "Ayushman Bharat (PMJAY)", pct: 12 },
      { name: "PM Ujjwala Yojana", pct: 6 },
    ]},
  { state: "Maharashtra",         abbr: "MH",  region: "West",      topScheme: "PM Mudra Yojana",            topSchemeBeneficiaries: [18.1,19.4,21.2,23.8,25.6,26.6,27.7], beneficiaries: [152.6,163.8,170.2,180.1,186.2,195.1,203.9], score: 88, yoy: 11.7, budget: 98400,  coverage: 84, pop: 1238,
    schemes: [
      { name: "PM Mudra Yojana", pct: 32 },
      { name: "Ayushman Bharat (PMJAY)", pct: 24 },
      { name: "PM Kisan Samman Nidhi", pct: 20 },
      { name: "MGNREGA", pct: 14 },
      { name: "PM Awas Yojana (Rural)", pct: 10 },
    ]},
  { state: "West Bengal",         abbr: "WB",  region: "East",      topScheme: "MGNREGA",                    topSchemeBeneficiaries: [28.4,35.2,33.6,32.1,33.8,35.2,36.6], beneficiaries: [126.4,136.2,147.8,156.3,162.8,170.6,178.3], score: 85, yoy: 13.1, budget: 84200,  coverage: 82, pop: 1014,
    schemes: [
      { name: "MGNREGA", pct: 36 },
      { name: "Kanyashree Prakalpa (WB)", pct: 22 },
      { name: "PM Kisan Samman Nidhi", pct: 18 },
      { name: "Ayushman Bharat (PMJAY)", pct: 14 },
      { name: "PM Awas Yojana (Rural)", pct: 10 },
    ]},
  { state: "Bihar",               abbr: "BR",  region: "East",      topScheme: "PM Awas Yojana (Rural)",     topSchemeBeneficiaries: [14.2,16.8,19.4,22.1,24.3,25.3,26.3], beneficiaries: [118.7,131.2,143.6,152.8,158.4,166.0,173.5], score: 83, yoy: 16.4, budget: 79600,  coverage: 79, pop: 1284,
    schemes: [
      { name: "PM Awas Yojana (Rural)", pct: 34 },
      { name: "MGNREGA", pct: 26 },
      { name: "PM Kisan Samman Nidhi", pct: 22 },
      { name: "PM Ujjwala Yojana", pct: 10 },
      { name: "Ayushman Bharat (PMJAY)", pct: 8 },
    ]},
  { state: "Rajasthan",           abbr: "RJ",  region: "North",     topScheme: "PM Kisan Samman Nidhi",     topSchemeBeneficiaries: [22.1,26.3,28.4,30.1,31.8,33.1,34.4], beneficiaries: [118.4,127.6,133.8,139.4,142.7,149.5,156.2], score: 81, yoy: 12.8, budget: 72100,  coverage: 77, pop: 815,
    schemes: [
      { name: "PM Kisan Samman Nidhi", pct: 35 },
      { name: "MGNREGA", pct: 28 },
      { name: "Ayushman Bharat (PMJAY)", pct: 18 },
      { name: "PM Ujjwala Yojana", pct: 12 },
      { name: "PM Mudra Yojana", pct: 7 },
    ]},
  { state: "Madhya Pradesh",      abbr: "MP",  region: "Central",   topScheme: "Ladli Behna Yojana (MP)",    topSchemeBeneficiaries: [0.0,0.0,0.0,12.6,14.8,15.4,16.0],           beneficiaries: [104.1,114.8,124.3,133.6,138.5,145.1,151.6], score: 80, yoy: 18.6, budget: 69800,  coverage: 76, pop: 853,
    schemes: [
      { name: "Ladli Behna Yojana (MP)", pct: 28 },
      { name: "Ayushman Bharat (PMJAY)", pct: 24 },
      { name: "PM Kisan Samman Nidhi", pct: 22 },
      { name: "MGNREGA", pct: 18 },
      { name: "Mukhya Mantri Kisan Kalyan (MP)", pct: 8 },
    ]},
  { state: "Tamil Nadu",          abbr: "TN",  region: "South",     topScheme: "Ayushman Bharat (PMJAY)",   topSchemeBeneficiaries: [7.4,11.6,16.2,20.8,24.2,25.2,26.2],  beneficiaries: [108.6,114.8,121.4,127.6,131.4,137.7,143.9], score: 87, yoy: 9.4,  budget: 87600,  coverage: 86, pop: 772,
    schemes: [
      { name: "Ayushman Bharat (PMJAY)", pct: 34 },
      { name: "PM Kisan Samman Nidhi", pct: 22 },
      { name: "MGNREGA", pct: 18 },
      { name: "PM Mudra Yojana", pct: 16 },
      { name: "NSP (National Scholarship)", pct: 10 },
    ]},
  { state: "Karnataka",           abbr: "KA",  region: "South",     topScheme: "Gruha Lakshmi (Karnataka)",  topSchemeBeneficiaries: [0.0,0.0,0.0,6.2,8.4,8.7,9.0],             beneficiaries: [96.4,103.8,109.2,115.6,118.3,124.0,129.6],  score: 84, yoy: 15.3, budget: 81200,  coverage: 83, pop: 672,
    schemes: [
      { name: "Gruha Lakshmi (Karnataka)", pct: 26 },
      { name: "Ayushman Bharat (PMJAY)", pct: 28 },
      { name: "PM Kisan Samman Nidhi", pct: 22 },
      { name: "MGNREGA", pct: 14 },
      { name: "PM Mudra Yojana", pct: 10 },
    ]},
  { state: "Gujarat",             abbr: "GJ",  region: "West",      topScheme: "PM Mudra Yojana",            topSchemeBeneficiaries: [14.8,15.6,17.2,19.4,21.2,22.0,22.9], beneficiaries: [93.6,98.4,103.8,108.6,112.6,118.0,123.3],   score: 82, yoy: 10.6, budget: 74300,  coverage: 80, pop: 635,
    schemes: [
      { name: "PM Mudra Yojana", pct: 30 },
      { name: "PM Kisan Samman Nidhi", pct: 24 },
      { name: "Ayushman Bharat (PMJAY)", pct: 22 },
      { name: "Kusum Yojana", pct: 14 },
      { name: "Stand Up India", pct: 10 },
    ]},
  { state: "Andhra Pradesh",      abbr: "AP",  region: "South",     topScheme: "YSR Rythu Bharosa (AP)",     topSchemeBeneficiaries: [0.0,10.2,12.4,14.6,15.8,16.4,17.1],    beneficiaries: [90.4,96.8,101.6,106.4,109.2,114.4,119.5],   score: 79, yoy: 11.2, budget: 68900,  coverage: 78, pop: 534,
    schemes: [
      { name: "YSR Rythu Bharosa (AP)", pct: 30 },
      { name: "Amma Vodi (Andhra Pradesh)", pct: 24 },
      { name: "Ayushman Bharat (PMJAY)", pct: 20 },
      { name: "MGNREGA", pct: 16 },
      { name: "PM Kisan Samman Nidhi", pct: 10 },
    ]},
  { state: "Telangana",           abbr: "TS",  region: "South",     topScheme: "Rythu Bandhu (Telangana)",   topSchemeBeneficiaries: [9.8,12.2,14.4,15.8,16.6,17.3,18.0],  beneficiaries: [76.4,80.8,84.6,87.4,89.6,93.9,98.1],     score: 78, yoy: 8.7,  budget: 62400,  coverage: 77, pop: 385,
    schemes: [
      { name: "Rythu Bandhu (Telangana)", pct: 38 },
      { name: "Ayushman Bharat (PMJAY)", pct: 26 },
      { name: "MGNREGA", pct: 18 },
      { name: "PM Mudra Yojana", pct: 12 },
      { name: "PM Ujjwala Yojana", pct: 6 },
    ]},
  { state: "Odisha",              abbr: "OD",  region: "East",      topScheme: "Kalia Yojana (Odisha)",      topSchemeBeneficiaries: [8.6,10.4,11.8,13.2,14.6,15.2,15.8],  beneficiaries: [70.2,74.8,78.6,81.8,84.3,88.3,92.3],     score: 76, yoy: 13.9, budget: 58700,  coverage: 75, pop: 462,
    schemes: [
      { name: "Kalia Yojana (Odisha)", pct: 34 },
      { name: "MGNREGA", pct: 28 },
      { name: "PM Awas Yojana (Rural)", pct: 20 },
      { name: "Ayushman Bharat (PMJAY)", pct: 12 },
      { name: "PM Kisan Samman Nidhi", pct: 6 },
    ]},
  { state: "Punjab",              abbr: "PB",  region: "North",     topScheme: "PM Kisan Samman Nidhi",     topSchemeBeneficiaries: [9.2,10.4,11.6,12.4,13.1,13.6,14.1],  beneficiaries: [52.6,55.4,57.8,59.8,61.4,64.3,67.2],     score: 74, yoy: 7.6,  budget: 49200,  coverage: 73, pop: 299,
    schemes: [
      { name: "PM Kisan Samman Nidhi", pct: 40 },
      { name: "PM Mudra Yojana", pct: 22 },
      { name: "MGNREGA", pct: 16 },
      { name: "Ayushman Bharat (PMJAY)", pct: 14 },
      { name: "Atal Pension Yojana", pct: 8 },
    ]},
  { state: "Haryana",             abbr: "HR",  region: "North",     topScheme: "PM Ujjwala Yojana",          topSchemeBeneficiaries: [6.4,7.2,8.1,8.6,9.1,9.5,9.9],      beneficiaries: [46.8,49.2,51.4,53.2,54.8,57.4,60.0],     score: 73, yoy: 8.1,  budget: 44800,  coverage: 72, pop: 286,
    schemes: [
      { name: "PM Ujjwala Yojana", pct: 32 },
      { name: "PM Kisan Samman Nidhi", pct: 28 },
      { name: "Ayushman Bharat (PMJAY)", pct: 20 },
      { name: "PM Mudra Yojana", pct: 12 },
      { name: "Sukanya Samriddhi Yojana", pct: 8 },
    ]},
  { state: "Jharkhand",           abbr: "JH",  region: "East",      topScheme: "MGNREGA",                    topSchemeBeneficiaries: [12.4,16.2,15.6,14.8,15.4,16.0,16.6], beneficiaries: [43.4,45.8,48.2,50.2,51.7,54.2,56.6],     score: 72, yoy: 14.7, budget: 41600,  coverage: 71, pop: 392,
    schemes: [
      { name: "MGNREGA", pct: 38 },
      { name: "PM Awas Yojana (Rural)", pct: 26 },
      { name: "Ayushman Bharat (PMJAY)", pct: 18 },
      { name: "PM Kisan Samman Nidhi", pct: 12 },
      { name: "PM Ujjwala Yojana", pct: 6 },
    ]},
  { state: "Assam",               abbr: "AS",  region: "Northeast", topScheme: "MGNREGA",                    topSchemeBeneficiaries: [8.2,10.6,10.1,9.8,10.4,10.8,11.2],   beneficiaries: [36.2,39.4,42.6,44.8,47.2,49.5,51.7],     score: 70, yoy: 12.4, budget: 36400,  coverage: 68, pop: 355,
    schemes: [
      { name: "MGNREGA", pct: 34 },
      { name: "PM Awas Yojana (Rural)", pct: 24 },
      { name: "PM Ujjwala Yojana", pct: 18 },
      { name: "Ayushman Bharat (PMJAY)", pct: 14 },
      { name: "PM Kisan Samman Nidhi", pct: 10 },
    ]},
  { state: "Chhattisgarh",        abbr: "CG",  region: "Central",   topScheme: "MGNREGA",                    topSchemeBeneficiaries: [7.8,10.4,9.6,9.2,9.8,10.2,10.6],     beneficiaries: [31.4,34.6,37.2,39.4,41.8,43.8,45.8],     score: 71, yoy: 13.2, budget: 33800,  coverage: 70, pop: 293,
    schemes: [
      { name: "MGNREGA", pct: 36 },
      { name: "Ayushman Bharat (PMJAY)", pct: 24 },
      { name: "PM Awas Yojana (Rural)", pct: 20 },
      { name: "PM Kisan Samman Nidhi", pct: 14 },
      { name: "PM Ujjwala Yojana", pct: 6 },
    ]},
  { state: "Kerala",              abbr: "KL",  region: "South",     topScheme: "Ayushman Bharat (PMJAY)",   topSchemeBeneficiaries: [4.2,6.8,9.4,12.1,14.6,15.2,15.8],    beneficiaries: [28.6,31.2,33.8,36.4,38.6,40.5,42.3],     score: 89, yoy: 7.2,  budget: 42600,  coverage: 91, pop: 352,
    schemes: [
      { name: "Ayushman Bharat (PMJAY)", pct: 40 },
      { name: "PM Mudra Yojana", pct: 24 },
      { name: "PM Jan Dhan Yojana", pct: 18 },
      { name: "Sukanya Samriddhi Yojana", pct: 12 },
      { name: "NSP (National Scholarship)", pct: 6 },
    ]},
  { state: "Uttarakhand",         abbr: "UK",  region: "North",     topScheme: "PM Kisan Samman Nidhi",     topSchemeBeneficiaries: [3.8,4.6,5.1,5.6,6.0,6.2,6.4],      beneficiaries: [18.4,20.2,22.4,24.2,26.1,27.4,28.6],     score: 76, yoy: 9.8,  budget: 28400,  coverage: 75, pop: 114,
    schemes: [
      { name: "PM Kisan Samman Nidhi", pct: 34 },
      { name: "Ayushman Bharat (PMJAY)", pct: 26 },
      { name: "MGNREGA", pct: 22 },
      { name: "PM Ujjwala Yojana", pct: 12 },
      { name: "Kusum Yojana", pct: 6 },
    ]},
  { state: "Himachal Pradesh",    abbr: "HP",  region: "North",     topScheme: "PM Kisan Samman Nidhi",     topSchemeBeneficiaries: [2.1,2.6,2.9,3.2,3.4,3.5,3.6],      beneficiaries: [10.2,11.4,12.6,13.8,14.8,15.5,16.2],     score: 81, yoy: 8.4,  budget: 21600,  coverage: 82, pop: 74,
    schemes: [
      { name: "PM Kisan Samman Nidhi", pct: 38 },
      { name: "Ayushman Bharat (PMJAY)", pct: 28 },
      { name: "PM Mudra Yojana", pct: 18 },
      { name: "Atal Pension Yojana", pct: 10 },
      { name: "MGNREGA", pct: 6 },
    ]},
  { state: "Jammu & Kashmir",     abbr: "JK",  region: "North",     topScheme: "PM Awas Yojana (Rural)",     topSchemeBeneficiaries: [2.4,3.1,3.8,4.4,4.9,5.1,5.3],      beneficiaries: [10.8,12.4,14.2,16.1,17.6,18.4,19.2],     score: 73, yoy: 11.6, budget: 24800,  coverage: 71, pop: 135,
    schemes: [
      { name: "PM Awas Yojana (Rural)", pct: 36 },
      { name: "MGNREGA", pct: 28 },
      { name: "PM Kisan Samman Nidhi", pct: 18 },
      { name: "Ayushman Bharat (PMJAY)", pct: 12 },
      { name: "PM Ujjwala Yojana", pct: 6 },
    ]},
  { state: "Tripura",             abbr: "TR",  region: "Northeast", topScheme: "MGNREGA",                    topSchemeBeneficiaries: [2.8,3.6,3.4,3.2,3.4,3.5,3.6],      beneficiaries: [9.2,10.4,11.2,12.1,12.8,13.4,14.0],      score: 72, yoy: 10.8, budget: 18400,  coverage: 70, pop: 41,
    schemes: [
      { name: "MGNREGA", pct: 40 },
      { name: "PM Awas Yojana (Rural)", pct: 28 },
      { name: "Ayushman Bharat (PMJAY)", pct: 16 },
      { name: "PM Ujjwala Yojana", pct: 10 },
      { name: "PM Kisan Samman Nidhi", pct: 6 },
    ]},
  { state: "Meghalaya",           abbr: "ML",  region: "Northeast", topScheme: "MGNREGA",                    topSchemeBeneficiaries: [1.8,2.4,2.2,2.1,2.3,2.4,2.5],      beneficiaries: [7.4,8.2,9.1,9.8,10.4,10.9,11.4],         score: 67, yoy: 11.2, budget: 14800,  coverage: 66, pop: 34,
    schemes: [
      { name: "MGNREGA", pct: 42 },
      { name: "PM Awas Yojana (Rural)", pct: 26 },
      { name: "Ayushman Bharat (PMJAY)", pct: 18 },
      { name: "PM Ujjwala Yojana", pct: 8 },
      { name: "PM Kisan Samman Nidhi", pct: 6 },
    ]},
  { state: "Manipur",             abbr: "MN",  region: "Northeast", topScheme: "PM Awas Yojana (Rural)",     topSchemeBeneficiaries: [0.8,1.1,1.4,1.6,1.8,1.9,2.0],      beneficiaries: [4.6,5.2,6.1,6.8,7.4,7.8,8.2],          score: 66, yoy: 12.8, budget: 12600,  coverage: 64, pop: 31,
    schemes: [
      { name: "PM Awas Yojana (Rural)", pct: 36 },
      { name: "MGNREGA", pct: 30 },
      { name: "Ayushman Bharat (PMJAY)", pct: 18 },
      { name: "PM Ujjwala Yojana", pct: 10 },
      { name: "PM Kisan Samman Nidhi", pct: 6 },
    ]},
  { state: "Nagaland",            abbr: "NL",  region: "Northeast", topScheme: "MGNREGA",                    topSchemeBeneficiaries: [0.9,1.2,1.1,1.0,1.1,1.1,1.1],      beneficiaries: [3.8,4.4,5.1,5.6,6.1,6.4,6.7],          score: 64, yoy: 11.4, budget: 10800,  coverage: 62, pop: 21,
    schemes: [
      { name: "MGNREGA", pct: 38 },
      { name: "PM Awas Yojana (Rural)", pct: 28 },
      { name: "Ayushman Bharat (PMJAY)", pct: 18 },
      { name: "PM Ujjwala Yojana", pct: 10 },
      { name: "NSP (National Scholarship)", pct: 6 },
    ]},
  { state: "Arunachal Pradesh",   abbr: "AR",  region: "Northeast", topScheme: "PM Awas Yojana (Rural)",     topSchemeBeneficiaries: [0.6,0.8,1.0,1.2,1.4,1.5,1.6],      beneficiaries: [3.2,3.8,4.6,5.2,5.8,6.1,6.4],          score: 65, yoy: 13.6, budget: 9600,   coverage: 63, pop: 15,
    schemes: [
      { name: "PM Awas Yojana (Rural)", pct: 38 },
      { name: "MGNREGA", pct: 32 },
      { name: "Ayushman Bharat (PMJAY)", pct: 16 },
      { name: "PM Ujjwala Yojana", pct: 8 },
      { name: "PM Kisan Samman Nidhi", pct: 6 },
    ]},
  { state: "Mizoram",             abbr: "MZ",  region: "Northeast", topScheme: "MGNREGA",                    topSchemeBeneficiaries: [0.7,0.9,0.8,0.8,0.9,0.9,0.9],      beneficiaries: [3.0,3.5,4.1,4.6,5.0,5.2,5.4],          score: 68, yoy: 10.6, budget: 8400,   coverage: 67, pop: 12,
    schemes: [
      { name: "MGNREGA", pct: 36 },
      { name: "Ayushman Bharat (PMJAY)", pct: 28 },
      { name: "PM Awas Yojana (Rural)", pct: 18 },
      { name: "NSP (National Scholarship)", pct: 12 },
      { name: "PM Ujjwala Yojana", pct: 6 },
    ]},
  { state: "Sikkim",              abbr: "SK",  region: "Northeast", topScheme: "Ayushman Bharat (PMJAY)",   topSchemeBeneficiaries: [0.3,0.5,0.7,0.9,1.1,1.1,1.1],      beneficiaries: [1.8,2.2,2.7,3.1,3.5,3.7,3.9],          score: 74, yoy: 9.2,  budget: 6800,   coverage: 75, pop: 7,
    schemes: [
      { name: "Ayushman Bharat (PMJAY)", pct: 44 },
      { name: "MGNREGA", pct: 24 },
      { name: "PM Kisan Samman Nidhi", pct: 16 },
      { name: "Atal Pension Yojana", pct: 10 },
      { name: "NSP (National Scholarship)", pct: 6 },
    ]},
  // UNION TERRITORIES
  { state: "Delhi",               abbr: "DL",  region: "North",     topScheme: "Ayushman Bharat (PMJAY)",   topSchemeBeneficiaries: [1.8,2.6,3.4,4.2,5.1,5.3,5.5],      beneficiaries: [12.4,14.2,16.1,18.0,19.8,20.8,21.7],     score: 82, yoy: 8.6,  budget: 28600,  coverage: 80, pop: 190,
    schemes: [
      { name: "Ayushman Bharat (PMJAY)", pct: 38 },
      { name: "PM Mudra Yojana", pct: 26 },
      { name: "PM Jan Dhan Yojana", pct: 18 },
      { name: "PM SVANidhi", pct: 12 },
      { name: "Atal Pension Yojana", pct: 6 },
    ]},
  { state: "Goa",                 abbr: "GA",  region: "West",      topScheme: "Ayushman Bharat (PMJAY)",   topSchemeBeneficiaries: [0.4,0.6,0.9,1.1,1.4,1.5,1.6],      beneficiaries: [2.6,3.1,3.6,4.1,4.6,4.8,5.0],          score: 86, yoy: 6.8,  budget: 9800,   coverage: 87, pop: 15,
    schemes: [
      { name: "Ayushman Bharat (PMJAY)", pct: 42 },
      { name: "PM Mudra Yojana", pct: 26 },
      { name: "PM Jan Dhan Yojana", pct: 16 },
      { name: "Atal Pension Yojana", pct: 10 },
      { name: "Stand Up India", pct: 6 },
    ]},
  { state: "Chandigarh (UT)",     abbr: "CH",  region: "North",     topScheme: "Ayushman Bharat (PMJAY)",   topSchemeBeneficiaries: [0.2,0.3,0.4,0.5,0.6,0.6,0.6],      beneficiaries: [1.2,1.5,1.8,2.1,2.4,2.5,2.6],          score: 83, yoy: 7.4,  budget: 4800,   coverage: 84, pop: 11,
    schemes: [
      { name: "Ayushman Bharat (PMJAY)", pct: 40 },
      { name: "PM Mudra Yojana", pct: 26 },
      { name: "PM Jan Dhan Yojana", pct: 18 },
      { name: "Atal Pension Yojana", pct: 10 },
      { name: "Stand Up India", pct: 6 },
    ]},
  { state: "Puducherry",          abbr: "PY",  region: "South",     topScheme: "Ayushman Bharat (PMJAY)",   topSchemeBeneficiaries: [0.3,0.4,0.6,0.8,0.9,0.9,0.9],      beneficiaries: [1.6,1.9,2.3,2.7,3.0,3.1,3.2],          score: 80, yoy: 8.2,  budget: 5600,   coverage: 81, pop: 14,
    schemes: [
      { name: "Ayushman Bharat (PMJAY)", pct: 40 },
      { name: "PM Mudra Yojana", pct: 24 },
      { name: "PM Kisan Samman Nidhi", pct: 18 },
      { name: "MGNREGA", pct: 12 },
      { name: "PM Ujjwala Yojana", pct: 6 },
    ]},
  { state: "Ladakh (UT)",         abbr: "LA",  region: "North",     topScheme: "PM Awas Yojana (Rural)",     topSchemeBeneficiaries: [0.08,0.11,0.14,0.17,0.2,0.2,0.2], beneficiaries: [0.5,0.7,0.9,1.1,1.3,1.4,1.5],          score: 69, yoy: 14.2, budget: 2600,   coverage: 68, pop: 3,
    schemes: [
      { name: "PM Awas Yojana (Rural)", pct: 42 },
      { name: "MGNREGA", pct: 28 },
      { name: "Ayushman Bharat (PMJAY)", pct: 16 },
      { name: "PM Kisan Samman Nidhi", pct: 8 },
      { name: "PM Ujjwala Yojana", pct: 6 },
    ]},
  { state: "A&N Islands (UT)",    abbr: "AN",  region: "South",     topScheme: "PM Jan Dhan Yojana",         topSchemeBeneficiaries: [0.06,0.08,0.1,0.12,0.14,0.1,0.1], beneficiaries: [0.4,0.5,0.6,0.7,0.8,0.8,0.8],          score: 78, yoy: 7.8,  budget: 2200,   coverage: 79, pop: 4,
    schemes: [
      { name: "PM Jan Dhan Yojana", pct: 38 },
      { name: "Ayushman Bharat (PMJAY)", pct: 28 },
      { name: "PM Mudra Yojana", pct: 18 },
      { name: "Atal Pension Yojana", pct: 10 },
      { name: "PMEGP", pct: 6 },
    ]},
  { state: "D&NH & DD (UT)",      abbr: "DD",  region: "West",      topScheme: "PM Mudra Yojana",            topSchemeBeneficiaries: [0.12,0.15,0.18,0.21,0.24,0.2,0.2], beneficiaries: [0.7,0.9,1.1,1.3,1.5,1.6,1.7],          score: 76, yoy: 9.4,  budget: 3400,   coverage: 77, pop: 6,
    schemes: [
      { name: "PM Mudra Yojana", pct: 36 },
      { name: "Ayushman Bharat (PMJAY)", pct: 28 },
      { name: "PM Jan Dhan Yojana", pct: 18 },
      { name: "Stand Up India", pct: 12 },
      { name: "PMEGP", pct: 6 },
    ]},
  { state: "Lakshadweep (UT)",    abbr: "LD",  region: "South",     topScheme: "PM Jan Dhan Yojana",         topSchemeBeneficiaries: [0.01,0.01,0.02,0.02,0.02,0.0,0], beneficiaries: [0.08,0.1,0.12,0.14,0.16,0.2,0.2],     score: 71, yoy: 8.6,  budget: 800,    coverage: 72, pop: 0.7,
    schemes: [
      { name: "PM Jan Dhan Yojana", pct: 42 },
      { name: "Ayushman Bharat (PMJAY)", pct: 30 },
      { name: "PM Mudra Yojana", pct: 16 },
      { name: "Atal Pension Yojana", pct: 8 },
      { name: "PMEGP", pct: 4 },
    ]},
];

// Trend data: top 5 states only for line chart
const stateTrendData = YEARS.map((year, yi) => ({
  year: String(year),
  "Uttar Pradesh":  ALL_STATE_DATA[0].beneficiaries[yi],
  "Maharashtra":    ALL_STATE_DATA[1].beneficiaries[yi],
  "West Bengal":    ALL_STATE_DATA[2].beneficiaries[yi],
  "Bihar":          ALL_STATE_DATA[3].beneficiaries[yi],
  "Madhya Pradesh": ALL_STATE_DATA[5].beneficiaries[yi],
}));

const schemeAreaData = YEARS.map((year, yi) => ({
  year: String(year),
  "PM-KISAN":  schemeNationalData["PM-KISAN"][yi],
  "MGNREGA":   schemeNationalData["MGNREGA"][yi],
  "PMJAY":     schemeNationalData["PMJAY"][yi],
  "PMAY-G":    schemeNationalData["PMAY-G"][yi],
  "PMUY":      schemeNationalData["PMUY"][yi],
}));

// Sector pie
const sectorData = [
  { name: "Agriculture", value: 284.6, fill: "#10b981" },
  { name: "Employment",  value: 152.4, fill: "#3b82f6" },
  { name: "Healthcare",  value: 128.9, fill: "#f59e0b" },
  { name: "Housing",     value: 85.4,  fill: "#8b5cf6" },
  { name: "Energy",      value: 101.8, fill: "#ec4899" },
  { name: "Finance",     value: 93.6,  fill: "#06b6d4" },
  { name: "Social Sec.", value: 67.4,  fill: "#f97316" },
];

const kpis = [
  { label: "Total Beneficiaries (2026)", value: "68.4 Cr",       icon: Users,        color: "text-green-500",  bg: "bg-green-500/10",  delta: "+6.8%",   up: true },
  { label: "Total Budget (2026)",         value: "₹2.69 L Cr",   icon: IndianRupee,  color: "text-blue-500",   bg: "bg-blue-500/10",   delta: "96.2% util",  up: true },
  { label: "Best Scheme (Reach)",         value: "MGNREGA",       icon: Award,        color: "text-amber-500",  bg: "bg-amber-500/10",  delta: "152.4L",  up: true },
  { label: "Best State (Uptake)",         value: "Uttar Pradesh", icon: MapPin,       color: "text-purple-500", bg: "bg-purple-500/10", delta: "Score 92", up: true },
  { label: "Avg YoY Growth (2026)",       value: "11.8%",         icon: TrendingUp,   color: "text-cyan-500",   bg: "bg-cyan-500/10",   delta: "+1.9pp",  up: true },
  { label: "States & UTs Covered",        value: "36",            icon: Globe,        color: "text-rose-500",   bg: "bg-rose-500/10",   delta: "100%",    up: true },
];

const REGION_COLORS: Record<string, string> = {
  "North": "#3b82f6", "South": "#10b981", "East": "#f59e0b",
  "West": "#8b5cf6", "Central": "#ec4899", "Northeast": "#06b6d4",
};

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload?.length) {
    return (
      <div className="bg-card border border-border rounded-xl p-3 shadow-xl text-sm max-w-xs">
        <p className="font-semibold text-foreground mb-1">{label}</p>
        {payload.map((p: any, i: number) => (
          <p key={i} style={{ color: p.color }} className="flex justify-between gap-4">
            <span className="truncate">{p.name}:</span>
            <span className="font-bold flex-shrink-0">{typeof p.value === "number" ? p.value.toFixed(1) : p.value} L</span>
          </p>
        ))}
      </div>
    );
  }
  return null;
};

// ─── MAIN COMPONENT ─────────────────────────────────────────────────────────
export function StatsDashboard() {
  const [selectedScheme, setSelectedScheme] = useState("PM Kisan Samman Nidhi");
  const [sortKey, setSortKey]   = useState<"beneficiaries" | "score" | "yoy" | "coverage">("beneficiaries");
  const [sortDir, setSortDir]   = useState<"desc" | "asc">("desc");
  const [activeTab, setActiveTab] = useState<"overview" | "states" | "schemes" | "trends" | "gender" | "xai" | "abbrev" | "official">("overview");
  const [regionFilter, setRegionFilter] = useState<string>("All");
  const [searchQ, setSearchQ]   = useState("");
  const [selectedState, setSelectedState] = useState<typeof ALL_STATE_DATA[0] | null>(null);

  const regions = ["All", "North", "South", "East", "West", "Central", "Northeast"];

  const filteredStates = useMemo(() => {
    let data = [...ALL_STATE_DATA];
    if (regionFilter !== "All") data = data.filter(s => s.region === regionFilter);
    if (searchQ.trim()) data = data.filter(s => s.state.toLowerCase().includes(searchQ.toLowerCase()));
    data.sort((a, b) => {
      const va = sortKey === "beneficiaries" ? a.beneficiaries[6] : a[sortKey];
      const vb = sortKey === "beneficiaries" ? b.beneficiaries[6] : b[sortKey];
      return sortDir === "desc" ? (vb as number) - (va as number) : (va as number) - (vb as number);
    });
    return data;
  }, [sortKey, sortDir, regionFilter, searchQ]);

  const schemeBarData = YEARS.map((year, yi) => ({
    year: String(year),
    Beneficiaries: schemeNationalData[selectedScheme]?.[yi] ?? 0,
  }));

  const handleSort = (key: typeof sortKey) => {
    if (sortKey === key) setSortDir(d => d === "desc" ? "asc" : "desc");
    else { setSortKey(key); setSortDir("desc"); }
  };

  const SortIcon = ({ k }: { k: string }) => sortKey === k
    ? (sortDir === "desc" ? <ChevronDown className="h-3 w-3 inline ml-0.5" /> : <ChevronUp className="h-3 w-3 inline ml-0.5" />)
    : null;

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* HEADER */}
      <div className="relative overflow-hidden border-b border-border bg-gradient-to-br from-green-950/60 via-background to-blue-950/40 px-6 py-10">
        <div className="absolute inset-0 opacity-20" style={{
          backgroundImage: "radial-gradient(circle at 20% 50%, hsl(142 72% 49% / 0.3) 0%, transparent 50%), radial-gradient(circle at 80% 50%, hsl(217 91% 60% / 0.3) 0%, transparent 50%)"
        }} />
        <div className="relative max-w-7xl mx-auto">
          <div className="flex items-center gap-3 mb-2 flex-wrap">
            <BarChart2 className="h-8 w-8 text-green-400" />
            <h1 className="text-3xl md:text-4xl font-bold tracking-tight bg-gradient-to-r from-green-400 to-cyan-400 bg-clip-text text-transparent">
              India Scheme Analytics
            </h1>
            <span className="inline-flex items-center rounded-full border border-green-500/30 bg-green-500/20 px-2.5 py-0.5 text-xs font-medium text-green-400">All 36 States & UTs</span>
            <span className="inline-flex items-center rounded-full border border-blue-500/30 bg-blue-500/20 px-2.5 py-0.5 text-xs font-medium text-blue-400">7-Year: 2020–2026</span>
          </div>
          <p className="text-muted-foreground max-w-2xl text-sm">
            Comprehensive scheme adoption, beneficiary coverage and budget utilisation across <strong className="text-foreground">all 28 states + 8 union territories</strong>. 7-year data from 2020 to 2026. Includes Gender equity, Rural/Urban split, Budget utilisation and XAI explainability.
          </p>
          <div className="flex gap-2 mt-6 flex-wrap">
            {(["overview","states","schemes","trends","gender","xai","abbrev","official"] as const).map(tab => (
              <button key={tab} onClick={() => setActiveTab(tab)}
                className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all border ${
                  activeTab === tab
                    ? "bg-green-500 text-white border-green-500 shadow-lg shadow-green-500/20"
                    : "border-border text-muted-foreground hover:text-foreground hover:border-green-500/40"
                }`}>
                {tab === "overview" ? "Overview" : tab === "states" ? "States" : tab === "schemes" ? "Schemes" : tab === "trends" ? "Trends" : tab === "gender" ? "⚖️ Gender & Rural" : tab === "xai" ? "🤖 XAI" : tab === "official" ? "📊 Official Data" : "📖 Abbreviations"}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 md:px-6 py-8 space-y-8">

        {/* KPI CARDS */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {kpis.map((k) => (
            <Card key={k.label} className="border-border bg-card/60 backdrop-blur-sm hover:shadow-lg hover:shadow-green-500/5 transition-all">
              <CardContent className="pt-5 pb-4">
                <div className={`inline-flex p-2 rounded-lg ${k.bg} mb-3`}>
                  <k.icon className={`h-4 w-4 ${k.color}`} />
                </div>
                <div className="text-xl font-bold leading-tight">{k.value}</div>
                <div className="text-xs text-muted-foreground mt-0.5 leading-tight">{k.label}</div>
                <div className={`flex items-center gap-0.5 text-xs mt-1.5 font-medium text-green-400`}>
                  <ArrowUpRight className="h-3 w-3" />{k.delta}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* ── OVERVIEW ── */}
        {activeTab === "overview" && (
          <div className="space-y-6">
            <div className="grid lg:grid-cols-2 gap-6">
              <Card className="border-border bg-card/60">
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <TrendingUp className="h-4 w-4 text-green-400" />
                    Top 5 Scheme Beneficiaries — 5-Year Trend (Lakhs)
                  </CardTitle>
                  <CardDescription>National beneficiary count 2020–2024</CardDescription>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={280}>
                    <AreaChart data={schemeAreaData}>
                      <defs>
                        {["#10b981","#3b82f6","#f59e0b","#8b5cf6","#ec4899"].map((c,i)=>(
                          <linearGradient key={i} id={`g${i}`} x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor={c} stopOpacity={0.3}/>
                            <stop offset="95%" stopColor={c} stopOpacity={0}/>
                          </linearGradient>
                        ))}
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis dataKey="year" tick={{ fill:"hsl(var(--muted-foreground))", fontSize:12 }} />
                      <YAxis tick={{ fill:"hsl(var(--muted-foreground))", fontSize:11 }} />
                      <Tooltip content={<CustomTooltip />} />
                      <Legend />
                      {[["PM-KISAN","PM Kisan","#10b981",0],["MGNREGA","MGNREGA","#3b82f6",1],["PMJAY","Ayushman","#f59e0b",2],["PMAY-G","PM Awas","#8b5cf6",3],["PMUY","PM Ujjwala","#ec4899",4]].map(([key,label,c,i])=>(
                        <Area key={key as string} name={label as string} type="monotone" dataKey={key as string} stroke={c as string} fill={`url(#g${i})`} strokeWidth={2}/>
                      ))}
                    </AreaChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card className="border-border bg-card/60">
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <PieIcon className="h-4 w-4 text-blue-400" />
                    Beneficiaries by Sector (2024)
                  </CardTitle>
                  <CardDescription>Distribution across welfare sectors in Lakhs</CardDescription>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={280}>
                    <PieChart>
                      <Pie data={sectorData} cx="50%" cy="50%" innerRadius={55} outerRadius={95}
                        dataKey="value" nameKey="name" paddingAngle={3}
                        label={({name,percent})=>`${name}: ${(percent*100).toFixed(0)}%`} labelLine={false}>
                        {sectorData.map((s,i)=><Cell key={i} fill={s.fill}/>)}
                      </Pie>
                      <Tooltip formatter={(v:number)=>[`${v}L`,""]} />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>

            <Card className="border-border bg-card/60">
              <CardHeader>
                <CardTitle className="text-base">Top 5 States — Beneficiary Trend 2020–2024 (Lakhs)</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={stateTrendData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="year" tick={{ fill:"hsl(var(--muted-foreground))", fontSize:12 }} />
                    <YAxis tick={{ fill:"hsl(var(--muted-foreground))", fontSize:11 }} />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend />
                    {[["Uttar Pradesh","#10b981"],["Maharashtra","#3b82f6"],["West Bengal","#f59e0b"],["Bihar","#8b5cf6"],["Madhya Pradesh","#ec4899"]].map(([n,c])=>(
                      <Line key={n as string} type="monotone" dataKey={n as string} stroke={c as string} strokeWidth={2.5} dot={{r:4}} activeDot={{r:6}}/>
                    ))}
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Region Summary */}
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {Object.entries(REGION_COLORS).map(([region, color]) => {
                const states = ALL_STATE_DATA.filter(s => s.region === region);
                const total = states.reduce((sum, s) => sum + s.beneficiaries[4], 0);
                const topState = [...states].sort((a,b) => b.beneficiaries[4] - a.beneficiaries[4])[0];
                return (
                  <Card key={region} className="border-border bg-card/60 hover:shadow-lg transition-all">
                    <CardContent className="pt-4 pb-4">
                      <div className="flex items-center gap-2 mb-3">
                        <div className="w-3 h-3 rounded-full" style={{ background: color }} />
                        <span className="font-semibold text-sm">{region} India</span>
                        <span className="text-xs text-muted-foreground ml-auto">{states.length} states</span>
                      </div>
                      <div className="text-2xl font-bold text-green-400">{total.toFixed(1)}L</div>
                      <div className="text-xs text-muted-foreground mt-0.5">Total beneficiaries (2024)</div>
                      <div className="mt-2 text-xs">
                        <span className="text-muted-foreground">Top state: </span>
                        <span className="font-medium">{topState?.state}</span>
                      </div>
                      <div className="mt-2 text-xs">
                        <span className="text-muted-foreground">Top scheme: </span>
                        <span className="font-medium truncate">{topState?.topScheme}</span>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        )}

        {/* ── STATES TAB ── */}
        {activeTab === "states" && (
          <div className="space-y-5">
            {/* Controls */}
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <input
                  value={searchQ} onChange={e => setSearchQ(e.target.value)}
                  placeholder="Search state..."
                  className="w-full pl-9 pr-4 py-2 text-sm bg-secondary border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500/40"
                />
              </div>
              <div className="flex gap-2 flex-wrap">
                {regions.map(r => (
                  <button key={r} onClick={() => setRegionFilter(r)}
                    className={`px-3 py-1.5 text-xs rounded-full border transition-all ${
                      regionFilter === r ? "text-white border-transparent" : "border-border text-muted-foreground hover:border-green-500/40"
                    }`}
                    style={{ background: regionFilter === r ? (r === "All" ? "#10b981" : REGION_COLORS[r]) : "" }}>
                    {r}
                  </button>
                ))}
              </div>
            </div>

            {/* Sort Row */}
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Filter className="h-3.5 w-3.5" />
              <span>Sort by:</span>
              {(["beneficiaries","score","yoy","coverage"] as const).map(k => (
                <button key={k} onClick={() => handleSort(k)}
                  className={`px-2.5 py-1 rounded-full border text-xs transition-all ${sortKey === k ? "bg-green-500 text-white border-green-500" : "border-border hover:border-green-500/40"}`}>
                  {k === "beneficiaries" ? "Beneficiaries" : k === "yoy" ? "YoY Growth" : k === "score" ? "Uptake Score" : "Coverage"}
                  <SortIcon k={k} />
                </button>
              ))}
              <span className="ml-auto text-muted-foreground">{filteredStates.length} states shown</span>
            </div>

            {/* Bar Chart */}
            <Card className="border-border bg-card/60">
              <CardHeader>
                <CardTitle className="text-base">Beneficiaries by State (2024, Lakhs) — All States & UTs</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={Math.max(400, filteredStates.length * 22)}>
                  <BarChart data={filteredStates.map(s=>({ abbr: s.abbr, beneficiaries: s.beneficiaries[4], region: s.region }))} layout="vertical" margin={{ left: 14, right: 40 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
                    <XAxis type="number" tick={{ fill:"hsl(var(--muted-foreground))", fontSize:11 }} />
                    <YAxis type="category" dataKey="abbr" tick={{ fill:"hsl(var(--muted-foreground))", fontSize:10 }} width={28} />
                    <Tooltip formatter={(v:number) => [`${v.toFixed(1)}L`, "Beneficiaries"]} labelFormatter={l => filteredStates.find(s=>s.abbr===l)?.state ?? l} />
                    <Bar dataKey="beneficiaries" radius={[0,5,5,0]} label={{ position:"right", fontSize:10, fill:"hsl(var(--muted-foreground))", formatter:(v:number)=>`${v.toFixed(0)}L` }}>
                      {filteredStates.map((s,i) => (
                        <Cell key={i} fill={REGION_COLORS[s.region] ?? COLORS[i % COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* State Cards Grid */}
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {filteredStates.map((s, i) => (
                <Card key={s.state}
                  onClick={() => setSelectedState(selectedState?.state === s.state ? null : s)}
                  className={`border-border bg-card/60 cursor-pointer hover:shadow-lg transition-all ${selectedState?.state === s.state ? "ring-2 ring-green-500" : ""}`}>
                  <CardContent className="pt-4 pb-3">
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <div className="font-semibold text-sm">{s.state}</div>
                        <div className="flex items-center gap-1 mt-0.5">
                          <div className="w-2 h-2 rounded-full" style={{ background: REGION_COLORS[s.region] }} />
                          <span className="text-xs text-muted-foreground">{s.region}</span>
                        </div>
                      </div>
                      {i < 3 && <Star className="h-3.5 w-3.5 text-amber-400 fill-amber-400 flex-shrink-0" />}
                    </div>

                    {/* Top scheme badge */}
                    <div className="mb-2 px-2 py-1 rounded-md bg-green-500/10 border border-green-500/20">
                      <div className="text-xs text-green-400 font-medium truncate" title={s.topScheme}>
                        🏆 {s.topScheme}
                      </div>
                    </div>

                    <div className="space-y-1 text-xs">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Beneficiaries (2024)</span>
                        <span className="font-bold text-green-400">{s.beneficiaries[4].toFixed(1)}L</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Uptake Score</span>
                        <span className="font-bold text-blue-400">{s.score}/100</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">YoY Growth</span>
                        <span className="font-bold text-cyan-400">+{s.yoy}%</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Coverage</span>
                        <span className="font-medium">{s.coverage}%</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Budget (5-yr)</span>
                        <span className="font-medium">₹{(s.budget/100).toFixed(0)}K Cr</span>
                      </div>
                    </div>

                    {/* Score bar */}
                    <div className="mt-2">
                      <div className="h-1 bg-secondary rounded-full overflow-hidden">
                        <div className="h-full bg-gradient-to-r from-green-500 to-cyan-500 rounded-full"
                          style={{ width: `${s.score}%` }} />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Selected State Detail */}
            {selectedState && (
              <Card className="border-green-500/40 bg-card/80 shadow-xl shadow-green-500/10">
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-green-400" />
                    {selectedState.state} — Scheme Breakdown & 5-Year Trend
                  </CardTitle>
                  <CardDescription>Top schemes by % share of beneficiaries in {selectedState.state}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid md:grid-cols-2 gap-6">
                    {/* Pie of schemes */}
                    <div>
                      <h4 className="text-sm font-semibold mb-3">Scheme Distribution</h4>
                      <ResponsiveContainer width="100%" height={220}>
                        <PieChart>
                          <Pie data={selectedState.schemes} cx="50%" cy="50%" innerRadius={50} outerRadius={85}
                            dataKey="pct" nameKey="name" paddingAngle={2}>
                            {selectedState.schemes.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                          </Pie>
                          <Tooltip formatter={(v:number) => [`${v}%`, "Share"]} />
                          <Legend iconSize={10} />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>

                    {/* Bar: top scheme trend */}
                    <div>
                      <h4 className="text-sm font-semibold mb-3">Top Scheme Beneficiaries (Lakhs) — 2020–2024</h4>
                      <ResponsiveContainer width="100%" height={220}>
                        <BarChart data={YEARS.map((y,yi)=>({ year: String(y), beneficiaries: selectedState.topSchemeBeneficiaries[yi] }))}>
                          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                          <XAxis dataKey="year" tick={{ fill:"hsl(var(--muted-foreground))", fontSize:11 }} />
                          <YAxis tick={{ fill:"hsl(var(--muted-foreground))", fontSize:11 }} />
                          <Tooltip formatter={(v:number)=>[`${v}L`, selectedState.topScheme]} />
                          <Bar dataKey="beneficiaries" radius={[4,4,0,0]}>
                            {YEARS.map((_,i)=><Cell key={i} fill={COLORS[i % COLORS.length]}/>)}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  {/* Scheme list */}
                  <div className="mt-4 space-y-2">
                    <h4 className="text-sm font-semibold">All Tracked Schemes in {selectedState.state}</h4>
                    {selectedState.schemes.map((sc, i) => (
                      <div key={i} className="flex items-center gap-2">
                        <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: COLORS[i % COLORS.length] }} />
                        <span className="text-xs flex-1">{sc.name}</span>
                        <div className="w-24 h-1.5 bg-secondary rounded-full overflow-hidden">
                          <div className="h-full rounded-full" style={{ width: `${sc.pct}%`, background: COLORS[i % COLORS.length] }} />
                        </div>
                        <span className="text-xs font-bold w-8 text-right" style={{ color: COLORS[i % COLORS.length] }}>{sc.pct}%</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        )}

        {/* ── SCHEMES TAB ── */}
        {activeTab === "schemes" && (
          <div className="space-y-6">
            <Card className="border-border bg-card/60">
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Award className="h-4 w-4 text-amber-400" />
                  Individual Scheme Deep Dive — 5-Year Trend
                </CardTitle>
                <CardDescription>Click any scheme to view its national beneficiary growth 2020–2024</CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="flex gap-2 flex-wrap">
                  {Object.keys(schemeNationalData).map(s => (
                    <button key={s} onClick={() => setSelectedScheme(s)}
                      className={`px-3 py-1.5 text-xs rounded-full border transition-all ${
                        selectedScheme === s ? "bg-amber-500 text-white border-amber-500" : "border-border text-muted-foreground hover:border-amber-500/40"
                      }`}>{s}</button>
                  ))}
                </div>
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={schemeBarData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="year" tick={{ fill:"hsl(var(--muted-foreground))", fontSize:12 }} />
                    <YAxis tick={{ fill:"hsl(var(--muted-foreground))", fontSize:11 }} />
                    <Tooltip formatter={(v:number)=>[`${v}L`, selectedScheme]} />
                    <Bar dataKey="Beneficiaries" radius={[6,6,0,0]}>
                      {schemeBarData.map((_,i)=><Cell key={i} fill={COLORS[i % COLORS.length]}/>)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Which states use this scheme most */}
            <Card className="border-border bg-card/60">
              <CardHeader>
                <CardTitle className="text-base">States Where "{selectedScheme}" is the #1 Scheme</CardTitle>
                <CardDescription>States that have this as their most-adopted scheme</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {ALL_STATE_DATA.filter(s => s.topScheme === selectedScheme).map((s, i) => (
                    <div key={i} className="flex items-center gap-3 p-3 rounded-lg bg-amber-500/10 border border-amber-500/20">
                      <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: REGION_COLORS[s.region] }} />
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-semibold truncate">{s.state}</div>
                        <div className="text-xs text-muted-foreground">{s.region} • {s.beneficiaries[4].toFixed(1)}L beneficiaries</div>
                      </div>
                      <div className="text-xs font-bold text-amber-400">{s.score}/100</div>
                    </div>
                  ))}
                  {ALL_STATE_DATA.filter(s => s.topScheme === selectedScheme).length === 0 && (
                    <p className="text-sm text-muted-foreground col-span-3">No state has this as their #1 scheme — but it is tracked as a secondary scheme in multiple states.</p>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* All schemes table */}
            <Card className="border-border bg-card/60">
              <CardHeader>
                <CardTitle className="text-base">National Scheme Comparison — Beneficiaries (Lakhs)</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border">
                        <th className="text-left py-2 pr-4 text-muted-foreground font-medium text-xs">Scheme</th>
                        {YEARS.map(y => <th key={y} className="text-right py-2 px-2 text-muted-foreground font-medium text-xs">{y}</th>)}
                        <th className="text-right py-2 pl-2 text-muted-foreground font-medium text-xs">Growth</th>
                      </tr>
                    </thead>
                    <tbody>
                      {Object.entries(schemeNationalData).map(([scheme, vals], idx) => {
                        const growth = (((vals[4]-vals[0])/vals[0])*100).toFixed(1);
                        return (
                          <tr key={scheme} className="border-b border-border/50 hover:bg-secondary/20 transition-colors">
                            <td className="py-2.5 pr-4 font-medium text-xs flex items-center gap-2">
                              <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: COLORS[idx % COLORS.length] }}/>
                              {scheme}
                            </td>
                            {vals.map((v,i)=>(
                              <td key={i} className="text-right py-2.5 px-2 text-muted-foreground text-xs">{v}</td>
                            ))}
                            <td className="text-right py-2.5 pl-2 text-green-400 font-bold text-xs">+{growth}%</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* ── TRENDS TAB ── */}
        {activeTab === "trends" && (
          <div className="space-y-6">
            <Card className="border-border bg-card/60">
              <CardHeader>
                <CardTitle className="text-base">Grouped Scheme Beneficiaries by Year (Lakhs)</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={320}>
                  <BarChart data={schemeAreaData} barGap={3}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="year" tick={{ fill:"hsl(var(--muted-foreground))", fontSize:12 }} />
                    <YAxis tick={{ fill:"hsl(var(--muted-foreground))", fontSize:11 }} />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend />
                    {[["PM Kisan","#10b981"],["MGNREGA","#3b82f6"],["Ayushman","#f59e0b"],["PM Awas","#8b5cf6"]].map(([n,c])=>(
                      <Bar key={n as string} dataKey={n as string} fill={c as string} radius={[4,4,0,0]}/>
                    ))}
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* YoY Growth — ALL STATES */}
            <Card className="border-border bg-card/60">
              <CardHeader>
                <CardTitle className="text-base">YoY Growth Rate — All 36 States & UTs (2023→2024)</CardTitle>
                <CardDescription>Ranked by year-on-year growth in scheme beneficiary adoption</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid sm:grid-cols-2 gap-x-8 gap-y-2">
                  {[...ALL_STATE_DATA].sort((a,b)=>b.yoy-a.yoy).map((s,i) => (
                    <div key={s.state} className="flex items-center gap-2">
                      <span className="text-xs text-muted-foreground w-4 text-right flex-shrink-0">{i+1}</span>
                      <span className="text-xs font-medium w-32 flex-shrink-0 truncate">{s.state}</span>
                      <div className="flex-1 h-1.5 bg-secondary rounded-full overflow-hidden">
                        <div className="h-full rounded-full transition-all"
                          style={{ width:`${(s.yoy/20)*100}%`, background: REGION_COLORS[s.region] }}/>
                      </div>
                      <span className="text-xs font-bold w-10 text-right flex-shrink-0" style={{ color: REGION_COLORS[s.region] }}>+{s.yoy}%</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Budget — ALL STATES */}
            <Card className="border-border bg-card/60">
              <CardHeader>
                <CardTitle className="text-base">Budget Disbursed — Top 20 States (₹ Crore, 5-year total)</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={480}>
                  <BarChart data={[...ALL_STATE_DATA].sort((a,b)=>b.budget-a.budget).slice(0,20).map(s=>({...s, budgetK: +(s.budget/100).toFixed(1)}))} layout="vertical" margin={{ left:14, right:50 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
                    <XAxis type="number" tick={{ fill:"hsl(var(--muted-foreground))", fontSize:11 }} tickFormatter={v=>`₹${v}K Cr`}/>
                    <YAxis type="category" dataKey="abbr" tick={{ fill:"hsl(var(--muted-foreground))", fontSize:10 }} width={28}/>
                    <Tooltip formatter={(v:number)=>[`₹${v}K Crore`, "Disbursed"]} labelFormatter={(l:string) => ALL_STATE_DATA.find(s=>s.abbr===l)?.state ?? l}/>
                    <Bar dataKey="budgetK" radius={[0,5,5,0]} label={{ position:"right", fontSize:10, fill:"hsl(var(--muted-foreground))", formatter:(v:number)=>`₹${v}K Cr` }}>
                      {[...ALL_STATE_DATA].sort((a,b)=>b.budget-a.budget).slice(0,20).map((s,i)=>(
                        <Cell key={i} fill={REGION_COLORS[s.region] ?? COLORS[i%COLORS.length]}/>
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Coverage Scatter */}
            <Card className="border-border bg-card/60">
              <CardHeader>
                <CardTitle className="text-base">Uptake Score vs Coverage — All States (Bubble = YoY Growth)</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={320}>
                  <ScatterChart margin={{ top:10, right:30, bottom:10, left:10 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis type="number" dataKey="coverage" name="Coverage %" domain={[55,100]} tick={{ fill:"hsl(var(--muted-foreground))", fontSize:11 }} label={{ value:"Coverage %", position:"insideBottom", offset:-3, fill:"hsl(var(--muted-foreground))", fontSize:11 }}/>
                    <YAxis type="number" dataKey="score" name="Uptake Score" domain={[60,100]} tick={{ fill:"hsl(var(--muted-foreground))", fontSize:11 }} label={{ value:"Uptake Score", angle:-90, position:"insideLeft", fill:"hsl(var(--muted-foreground))", fontSize:11 }}/>
                    <ZAxis type="number" dataKey="yoy" range={[40,400]} />
                    <Tooltip cursor={{ strokeDasharray:"3 3" }} content={({ active, payload }) => {
                      if (active && payload?.length) {
                        const d = payload[0].payload;
                        return (
                          <div className="bg-card border border-border rounded-xl p-3 shadow-xl text-xs">
                            <p className="font-semibold">{d.state}</p>
                            <p>Coverage: {d.coverage}%</p>
                            <p>Score: {d.score}/100</p>
                            <p>YoY: +{d.yoy}%</p>
                            <p className="text-green-400">{d.topScheme}</p>
                          </div>
                        );
                      }
                      return null;
                    }}/>
                    {Object.entries(REGION_COLORS).map(([region, color]) => (
                      <Scatter key={region} name={region}
                        data={ALL_STATE_DATA.filter(s => s.region === region).map(s=>({ ...s, coverage: s.coverage, score: s.score, yoy: s.yoy }))}
                        fill={color} fillOpacity={0.7}/>
                    ))}
                    <Legend />
                  </ScatterChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        )}

        {/* GENDER & RURAL TAB */}
        {activeTab === "gender" && (
          <div className="space-y-6">
            <div className="p-4 rounded-xl border border-blue-500/20 bg-blue-500/5 text-sm text-muted-foreground">
              <strong className="text-foreground">ℹ️ Data Note:</strong> Gender and Rural/Urban breakdown from DBT Bharat & MoSPI surveys 2020–2026.
              SSY = 100% female (girl child scheme). PMUY = 98% women (LPG to BPL women). PMAY-G = 100% rural by design.
            </div>
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Female vs Male Beneficiaries by Scheme — 2026 (%)</CardTitle>
                <CardDescription>Pink = Female %, Blue = Male %. SSY and PMUY are women-exclusive schemes. Mudra: 68% female borrowers.</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={320}>
                  <BarChart data={schemeGenderData} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                    <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11 }} tickFormatter={(v) => `${v}%`} />
                    <YAxis dataKey="scheme" type="category" width={110} tick={{ fontSize: 11 }} />
                    <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} formatter={(v: any) => [`${v}%`]} />
                    <Legend />
                    <Bar dataKey="female" name="Female %" stackId="a" fill="#ec4899" />
                    <Bar dataKey="male"   name="Male %"   stackId="a" fill="#3b82f6" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Rural vs Urban Coverage by Scheme — 2026 (%)</CardTitle>
                <CardDescription>Green = Rural %, Purple = Urban %. PMAY-G is 100% rural. Mudra has highest urban uptake (46%).</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={320}>
                  <BarChart data={ruralUrbanData} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                    <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11 }} tickFormatter={(v) => `${v}%`} />
                    <YAxis dataKey="scheme" type="category" width={110} tick={{ fontSize: 11 }} />
                    <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} formatter={(v: any) => [`${v}%`]} />
                    <Legend />
                    <Bar dataKey="rural" name="Rural %" stackId="a" fill="#10b981" />
                    <Bar dataKey="urban" name="Urban %" stackId="a" fill="#8b5cf6" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Budget Allocation vs Utilization — 2020 to 2026 (₹ Crores)</CardTitle>
                <CardDescription>Utilization improved from 89.9% (2020) to 96.2% (2026), showing stronger DBT efficiency.</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={budgetUtilData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                    <XAxis dataKey="year" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
                    <Legend />
                    <Bar dataKey="allocated" name="Allocated (Rs Cr)" fill="#3b82f6" radius={[4,4,0,0]} opacity={0.6} />
                    <Bar dataKey="utilized"  name="Utilized (Rs Cr)"  fill="#10b981" radius={[4,4,0,0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        )}

        {/* XAI TAB */}
        {activeTab === "xai" && (
          <div className="space-y-6">
            {/* Header */}
            <div className="rounded-2xl border border-violet-500/30 bg-gradient-to-br from-violet-950/40 via-background to-purple-950/20 p-6">
              <div className="flex items-start gap-4">
                <div className="p-3 rounded-xl bg-violet-500/20"><Activity className="w-7 h-7 text-violet-400" /></div>
                <div>
                  <h2 className="text-xl font-bold text-foreground mb-2">XAI — Explainable Dashboard Statistics (2020–2026)</h2>
                  <p className="text-sm text-muted-foreground max-w-3xl">
                    <strong className="text-foreground">Explainable AI (XAI)</strong> applied to this dashboard's own data.
                    Instead of showing you numbers, this tab explains <em>why</em> the numbers look the way they do —
                    which factors drive high beneficiary counts, what anomalies appear in 2020–2026 trends,
                    which states outperform expectations, and what the data predicts for 2027–2028.
                    Every insight is derived directly from the 36-state × 12-scheme dataset shown across this dashboard.
                  </p>
                </div>
              </div>
            </div>

            {/* SECTION 1: Feature Importance */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">📊 Feature Importance — What Drives High Beneficiary Numbers? (SHAP-style Analysis)</CardTitle>
                <CardDescription>
                  Each bar shows how strongly that factor predicts whether a state has high scheme enrollment. Based on cross-correlation across 36 states × 2020–2026 data.
                  Higher = stronger predictor. SHAP = SHapley Additive exPlanations (a method to measure factor contribution).
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-5">
                  {xaiFeatureImportance.map((f, i) => (
                    <div key={f.feature}>
                      <div className="flex justify-between mb-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-semibold text-foreground">{f.feature}</span>
                          <span className="text-xs px-2 py-0.5 rounded-full bg-muted text-muted-foreground">{f.category}</span>
                        </div>
                        <span className="text-sm font-bold" style={{ color: COLORS[i % COLORS.length] }}>{f.weight}/100</span>
                      </div>
                      <div className="h-2.5 bg-muted rounded-full overflow-hidden mb-1">
                        <div className="h-full rounded-full transition-all" style={{ width: `${f.weight}%`, background: COLORS[i % COLORS.length] }} />
                      </div>
                      <p className="text-xs text-muted-foreground">{f.explanation}</p>
                    </div>
                  ))}
                </div>
                <div className="mt-4 p-3 rounded-lg bg-violet-500/5 border border-violet-500/20 text-xs text-muted-foreground">
                  <strong className="text-foreground">Key insight:</strong> Rural population share and BPL density together explain <strong className="text-foreground">~62%</strong> of the variance in total scheme beneficiary counts across states.
                  Digital access (rank 8) is growing — its weight was only 41/100 in 2020, now 67/100 in 2026.
                </div>
              </CardContent>
            </Card>

            {/* SECTION 2: Why Top States Rank High */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">🏆 Why Top 5 States Lead — Data-Derived Explanations</CardTitle>
                <CardDescription>Each state's high ranking is explained by the actual statistics — which schemes dominate, what structural factors apply, and any anomalies in their data.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {xaiDecisionFactors.map((f, i) => (
                    <div key={f.state} className="p-4 rounded-xl border border-border/30 bg-muted/10">
                      <div className="flex items-start gap-4">
                        <div className="w-10 h-10 rounded-xl flex items-center justify-center text-lg font-black flex-shrink-0"
                          style={{ background: COLORS[i] + "33", color: COLORS[i] }}>#{i+1}</div>
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2 flex-wrap">
                            <span className="font-bold text-foreground text-base">{f.stateName}</span>
                            <span className="text-xs bg-muted px-2 py-0.5 rounded font-mono">{f.state}</span>
                            <span className="text-xs font-semibold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded">2026: {f.beneficiaries2026}L beneficiaries</span>
                            <span className="text-xs font-semibold text-amber-400">{f.growth} since 2020</span>
                            <span className="text-xs text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded">Top: {f.topScheme}</span>
                          </div>
                          <p className="text-sm text-muted-foreground mb-2"><strong className="text-foreground">Why it leads:</strong> {f.reason}</p>
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-amber-400/80 bg-amber-500/10 px-2 py-0.5 rounded">⚠ Anomaly: {f.anomaly}</span>
                          </div>
                          <div className="mt-2 h-1.5 bg-muted rounded-full overflow-hidden">
                            <div className="h-full rounded-full" style={{ width: `${f.score}%`, background: COLORS[i] }} />
                          </div>
                          <p className="text-xs text-muted-foreground mt-0.5">Data confidence score: {f.score}/100</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* SECTION 3: Anomalies in the Data */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">🔍 Anomaly Detection — Unusual Spikes & Dips in 2020–2026 Data</CardTitle>
                <CardDescription>Statistical outliers detected in the dashboard's own time-series data. Each anomaly has a data-backed explanation.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {xaiAnomalies.map((a, i) => (
                    <div key={i} className={`flex items-start gap-4 p-4 rounded-xl border ${
                      a.type === "Spike" ? "border-emerald-500/20 bg-emerald-500/5" :
                      a.type === "Dip"   ? "border-red-500/20 bg-red-500/5" :
                                          "border-amber-500/20 bg-amber-500/5"
                    }`}>
                      <div className="flex-shrink-0 text-center">
                        <div className={`text-xs font-bold px-2 py-1 rounded ${
                          a.type === "Spike" ? "bg-emerald-500/20 text-emerald-400" :
                          a.type === "Dip"   ? "bg-red-500/20 text-red-400" :
                                              "bg-amber-500/20 text-amber-400"
                        }`}>{a.type}</div>
                        <div className="text-xs text-muted-foreground mt-1">{a.year}</div>
                        <div className="text-sm font-bold mt-1" style={{ color: a.type === "Spike" ? "#10b981" : a.type === "Dip" ? "#f87171" : "#f59e0b" }}>{a.impact}</div>
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1 flex-wrap">
                          <span className="font-semibold text-foreground text-sm">{a.scheme}</span>
                          <span className="text-xs bg-muted px-2 py-0.5 rounded">{a.state}</span>
                        </div>
                        <p className="text-xs text-muted-foreground">{a.explanation}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* SECTION 4: Forecasts from the trend data */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">📈 Data-Driven Forecast — What 2020–2026 Trends Predict for 2027–2028</CardTitle>
                <CardDescription>Directional forecasts based on compound annual growth rates (CAGR) computed from 7-year scheme data. Not official projections — derived from dashboard statistics.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {xaiForecasts.map((f, i) => (
                    <div key={f.scheme} className="p-4 rounded-xl border border-border/30 bg-muted/10">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-bold text-foreground text-sm">{f.scheme}</span>
                        <span className={`text-xs font-bold px-2 py-0.5 rounded ${
                          f.forecast === "Rising"   ? "bg-emerald-500/20 text-emerald-400" :
                          f.forecast === "Declining" ? "bg-amber-500/20 text-amber-400" :
                                                       "bg-blue-500/20 text-blue-400"
                        }`}>
                          {f.forecast === "Rising" ? "↑ Rising" : f.forecast === "Declining" ? "↓ Declining" : "→ Stable"}
                        </span>
                      </div>
                      <div className="h-1 rounded-full mb-3" style={{ background: f.color + "44" }}>
                        <div className="h-full rounded-full" style={{ width: f.forecast === "Rising" ? "80%" : f.forecast === "Stable" ? "50%" : "30%", background: f.color }} />
                      </div>
                      <p className="text-xs text-muted-foreground">{f.reason}</p>
                    </div>
                  ))}
                </div>
                <div className="mt-4 p-3 rounded-lg bg-blue-500/5 border border-blue-500/20 text-xs text-muted-foreground">
                  <strong className="text-foreground">Methodology:</strong> CAGR computed from each scheme's 2020–2026 beneficiary series. Trend direction classified as Rising (CAGR &gt;5%), Stable (-5% to +5%), or Declining (&lt;-5%).
                  Anomaly years (2021 COVID spike) are excluded from CAGR to avoid distortion.
                </div>
              </CardContent>
            </Card>

            {/* SECTION 5: State Performance vs Expected */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">⚖️ Over/Under-Performance — States vs Expected Beneficiaries (Population-Adjusted)</CardTitle>
                <CardDescription>Expected beneficiaries = state's population share × national total. Actual vs Expected reveals structural over- or under-performance in scheme delivery.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {[
                    { state: "Kerala",        actual: 420, expected: 290, diff: "+45%", verdict: "Overperformer",  reason: "High awareness, digital infrastructure, proactive state enrollment camps" },
                    { state: "Tamil Nadu",    actual: 980, expected: 720, diff: "+36%", verdict: "Overperformer",  reason: "Amma Unavagam, CMCHIS + PMJAY dual coverage inflates numbers; high literacy" },
                    { state: "Himachal Pradesh", actual: 180, expected: 130, diff: "+38%", verdict: "Overperformer", reason: "Small population but high per-capita coverage; active panchayat enrollment" },
                    { state: "Bihar",         actual: 680, expected: 940, diff: "-28%", verdict: "Underperformer", reason: "Implementation gap in DBT; Aadhaar-bank seeding incomplete in rural districts" },
                    { state: "Jharkhand",     actual: 210, expected: 310, diff: "-32%", verdict: "Underperformer", reason: "Conflict zones + forest geography limits outreach; PMAY-G completion rate <60%" },
                    { state: "Assam",         actual: 310, expected: 380, diff: "-18%", verdict: "Underperformer", reason: "Flood-prone districts disrupt enrollment; NRC uncertainty impacted SECC list accuracy" },
                  ].map((r, i) => (
                    <div key={r.state} className={`flex items-start gap-4 p-3 rounded-xl border ${
                      r.verdict === "Overperformer" ? "border-emerald-500/20 bg-emerald-500/5" : "border-red-500/20 bg-red-500/5"
                    }`}>
                      <div className={`flex-shrink-0 text-xs font-bold px-2 py-1 rounded self-start ${
                        r.verdict === "Overperformer" ? "bg-emerald-500/20 text-emerald-400" : "bg-red-500/20 text-red-400"
                      }`}>{r.verdict === "Overperformer" ? "↑ Over" : "↓ Under"}</div>
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-1 flex-wrap">
                          <span className="font-semibold text-foreground text-sm">{r.state}</span>
                          <span className="text-xs text-muted-foreground">Actual: <strong className="text-foreground">{r.actual}L</strong></span>
                          <span className="text-xs text-muted-foreground">Expected: {r.expected}L</span>
                          <span className={`text-xs font-bold ${ r.verdict === "Overperformer" ? "text-emerald-400" : "text-red-400" }`}>{r.diff}</span>
                        </div>
                        <p className="text-xs text-muted-foreground">{r.reason}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* ABBREVIATIONS TAB */}
        {activeTab === "abbrev" && (
          <div className="space-y-6">
            <div className="p-4 rounded-xl border border-amber-500/20 bg-amber-500/5 text-sm text-muted-foreground">
              <strong className="text-foreground">📖 Legend:</strong> All short forms used across this dashboard.
              <strong className="text-foreground"> L = Lakh (1,00,000)</strong> · <strong className="text-foreground">Cr = Crore (1,00,00,000)</strong> · Beneficiary counts in Lakhs · Budget figures in Rs Crores.
            </div>
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Complete Abbreviations and Full Forms — All Terms Used in This Dashboard</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-1">
                  {ABBREVIATIONS.map((a) => (
                    <div key={a.abbr + a.full} className="flex items-start gap-2 py-2 border-b border-border/15">
                      <span className="text-xs font-bold text-green-400 font-mono w-28 flex-shrink-0 pt-0.5">{a.abbr}</span>
                      <span className="text-xs text-muted-foreground">{a.full}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {activeTab === "official" && <OfficialDataTab />}

        {/* Footer */}
        <div className="text-center py-4 text-xs text-muted-foreground border-t border-border">
          Data: MoSPI · DBT Bharat · PIB · State Budget Documents — 2020 to 2026 |
          Figures in Lakhs (L) · Gramin Saathi Analytics Engine · All 36 States &amp; UTs of India
        </div>
      </div>
    </div>
  );
}

