"""
recommendation_service.py
Rule-based Personalized Scheme Recommendation Engine.

No ML/training required. Eligibility rules are public domain knowledge.
Scoring is purely deterministic: weight × matched_criteria.
Explainability = surfacing which criteria matched/failed.
"""

from __future__ import annotations
from dataclasses import dataclass, field
from typing import Any, Optional
import math


# ---------------------------------------------------------------------------
# Domain types
# ---------------------------------------------------------------------------

@dataclass
class UserProfile:
    age: int
    annual_income: float          # in INR
    occupation: str               # farmer, student, self_employed, salaried, daily_wage, unemployed, other
    gender: str                   # male, female, transgender, other
    category: str                 # general, obc, sc, st
    state: str                    # e.g. "Karnataka", "Maharashtra", "" means all
    land_owned_acres: float = 0.0
    is_bpl: bool = False          # Below Poverty Line card
    is_disabled: bool = False
    education: str = "none"       # none, primary, secondary, graduate, postgraduate
    marital_status: str = "single"  # single, married, widowed, divorced


@dataclass
class CriterionResult:
    label: str           # Human-readable: "Annual income ≤ ₹1.5 lakh"
    field: str           # Profile field name
    matched: bool
    weight: int          # 1=minor, 2=moderate, 3=critical
    is_hard: bool        # If True and not matched → scheme score = 0
    actual_value: Any    # What the user has
    required_value: Any  # What's required


@dataclass
class SchemeResult:
    scheme_id: str
    name: str
    ministry: str
    description: str
    apply_url: str
    score_pct: float                          # 0–100
    criteria_results: list[CriterionResult]
    matched_criteria: list[CriterionResult]   # only matched
    missed_criteria: list[CriterionResult]    # only missed
    is_disqualified: bool = False             # A hard criterion failed


# ---------------------------------------------------------------------------
# Scheme Registry — 18 real Indian government schemes
# ---------------------------------------------------------------------------
#
# Each criterion dict:
#   field    : UserProfile attribute name (or special computed like "is_bpl")
#   op       : eq | lte | gte | in | not_in | range | any (always True)
#   value    : threshold / set / [min, max]
#   weight   : 1 | 2 | 3
#   label    : human readable
#   hard     : bool — disqualifier if not matched
#

SCHEME_REGISTRY: list[dict] = [

    # ─────────────────────────────────────────────────
    # AGRICULTURE
    # ─────────────────────────────────────────────────
    {
        "id": "pm_kisan",
        "name": "PM-KISAN",
        "ministry": "Ministry of Agriculture & Farmers' Welfare",
        "description": "Income support of ₹6,000/year in 3 installments to small & marginal farmers.",
        "apply_url": "https://pmkisan.gov.in/",
        "criteria": [
            {"field": "occupation", "op": "in", "value": ["farmer"], "weight": 3,
             "label": "Must be a farmer", "hard": True},
            {"field": "land_owned_acres", "op": "lte", "value": 5.0, "weight": 2,
             "label": "Land owned ≤ 5 acres (small/marginal)", "hard": False},
            {"field": "annual_income", "op": "lte", "value": 200000, "weight": 2,
             "label": "Annual income ≤ ₹2 lakh", "hard": False},
            {"field": "age", "op": "gte", "value": 18, "weight": 1,
             "label": "Age ≥ 18 years", "hard": True},
        ],
    },

    {
        "id": "pm_fasal_bima",
        "name": "PM Fasal Bima Yojana",
        "ministry": "Ministry of Agriculture & Farmers' Welfare",
        "description": "Crop insurance scheme providing financial support to farmers in case of crop failure.",
        "apply_url": "https://pmfby.gov.in/",
        "criteria": [
            {"field": "occupation", "op": "in", "value": ["farmer"], "weight": 3,
             "label": "Must be a farmer", "hard": True},
            {"field": "land_owned_acres", "op": "gte", "value": 0.1, "weight": 2,
             "label": "Must own/lease land", "hard": False},
            {"field": "age", "op": "gte", "value": 18, "weight": 1,
             "label": "Age ≥ 18 years", "hard": True},
        ],
    },

    {
        "id": "kisan_credit_card",
        "name": "Kisan Credit Card (KCC)",
        "ministry": "Ministry of Agriculture & Farmers' Welfare",
        "description": "Affordable credit for farmers for agricultural needs up to ₹3 lakh at 4% interest.",
        "apply_url": "https://www.nabard.org/content1.aspx?id=572",
        "criteria": [
            {"field": "occupation", "op": "in", "value": ["farmer"], "weight": 3,
             "label": "Must be a farmer/cultivator", "hard": True},
            {"field": "age", "op": "range", "value": [18, 75], "weight": 1,
             "label": "Age between 18–75 years", "hard": True},
            {"field": "land_owned_acres", "op": "gte", "value": 0.5, "weight": 2,
             "label": "Cultivable land ≥ 0.5 acres", "hard": False},
        ],
    },

    # ─────────────────────────────────────────────────
    # WOMEN / MATERNAL
    # ─────────────────────────────────────────────────
    {
        "id": "pm_matru_vandana",
        "name": "Pradhan Mantri Matru Vandana Yojana",
        "ministry": "Ministry of Women & Child Development",
        "description": "₹5,000 cash incentive for first live birth to support pregnant/lactating women.",
        "apply_url": "https://pmmvy.wcd.gov.in/",
        "criteria": [
            {"field": "gender", "op": "in", "value": ["female"], "weight": 3,
             "label": "Must be female", "hard": True},
            {"field": "age", "op": "gte", "value": 19, "weight": 2,
             "label": "Age ≥ 19 years", "hard": True},
            {"field": "annual_income", "op": "lte", "value": 800000, "weight": 1,
             "label": "Annual income ≤ ₹8 lakh", "hard": False},
        ],
    },

    {
        "id": "mahila_shakti_kendra",
        "name": "Mahila Shakti Kendra Scheme",
        "ministry": "Ministry of Women & Child Development",
        "description": "Empowering rural women through community participation and convergence of schemes.",
        "apply_url": "https://wcd.nic.in/schemes/mahila-shakti-kendra",
        "criteria": [
            {"field": "gender", "op": "in", "value": ["female"], "weight": 3,
             "label": "Must be female", "hard": True},
            {"field": "annual_income", "op": "lte", "value": 300000, "weight": 2,
             "label": "Annual income ≤ ₹3 lakh (rural/semi-urban)", "hard": False},
        ],
    },

    # ─────────────────────────────────────────────────
    # STUDENTS / EDUCATION
    # ─────────────────────────────────────────────────
    {
        "id": "national_scholarship_portal",
        "name": "National Scholarship Portal (NSP) Schemes",
        "ministry": "Ministry of Education",
        "description": "Pre & post matric scholarships for SC/ST/OBC/minority students.",
        "apply_url": "https://scholarships.gov.in/",
        "criteria": [
            {"field": "occupation", "op": "in", "value": ["student"], "weight": 3,
             "label": "Must be a student", "hard": True},
            {"field": "age", "op": "range", "value": [14, 30], "weight": 1,
             "label": "Age 14–30 years", "hard": False},
            {"field": "category", "op": "in", "value": ["sc", "st", "obc"], "weight": 2,
             "label": "SC/ST/OBC category", "hard": False},
            {"field": "annual_income", "op": "lte", "value": 250000, "weight": 2,
             "label": "Family income ≤ ₹2.5 lakh/year", "hard": False},
        ],
    },

    {
        "id": "pm_scholarship_scheme",
        "name": "PM Scholarship Scheme (PMSS)",
        "ministry": "Ministry of Home Affairs",
        "description": "Scholarships for wards of ex-servicemen/police officers; technical/professional courses.",
        "apply_url": "https://ksb.gov.in/pmss.htm",
        "criteria": [
            {"field": "occupation", "op": "in", "value": ["student"], "weight": 3,
             "label": "Must be a student", "hard": True},
            {"field": "age", "op": "range", "value": [18, 25], "weight": 1,
             "label": "Age 18–25 years", "hard": False},
            {"field": "annual_income", "op": "lte", "value": 600000, "weight": 2,
             "label": "Family income ≤ ₹6 lakh/year", "hard": False},
        ],
    },

    # ─────────────────────────────────────────────────
    # HEALTH
    # ─────────────────────────────────────────────────
    {
        "id": "ayushman_bharat",
        "name": "Ayushman Bharat – PM-JAY",
        "ministry": "Ministry of Health & Family Welfare",
        "description": "₹5 lakh/year health cover for secondary & tertiary hospitalisation for BPL families.",
        "apply_url": "https://pmjay.gov.in/",
        "criteria": [
            {"field": "is_bpl", "op": "eq", "value": True, "weight": 3,
             "label": "Must be BPL / SECC-listed household", "hard": True},
            {"field": "annual_income", "op": "lte", "value": 100000, "weight": 2,
             "label": "Annual income ≤ ₹1 lakh", "hard": False},
        ],
    },

    {
        "id": "pm_suraksha_bima",
        "name": "PM Suraksha Bima Yojana",
        "ministry": "Ministry of Finance",
        "description": "₹2 lakh accident insurance for ₹20/year premium. Bank account mandatory.",
        "apply_url": "https://financialservices.gov.in/insurance-divisions/Government-Sponsored-Socially-Oriented-Insurance-Schemes/Pradhan-Mantri-Suraksha-Bima-Yojana(PMSBY)",
        "criteria": [
            {"field": "age", "op": "range", "value": [18, 70], "weight": 2,
             "label": "Age 18–70 years", "hard": True},
            {"field": "annual_income", "op": "lte", "value": 500000, "weight": 1,
             "label": "Annual income ≤ ₹5 lakh (target low-income)", "hard": False},
        ],
    },

    {
        "id": "pm_jeevan_jyoti",
        "name": "PM Jeevan Jyoti Bima Yojana",
        "ministry": "Ministry of Finance",
        "description": "₹2 lakh life insurance for ₹436/year premium for bank account holders.",
        "apply_url": "https://financialservices.gov.in/insurance-divisions/Government-Sponsored-Socially-Oriented-Insurance-Schemes/Pradhan-Mantri-Jeevan-Jyoti-Bima-Yojana(PMJJBY)",
        "criteria": [
            {"field": "age", "op": "range", "value": [18, 50], "weight": 2,
             "label": "Age 18–50 years", "hard": True},
            {"field": "annual_income", "op": "lte", "value": 500000, "weight": 1,
             "label": "Annual income ≤ ₹5 lakh", "hard": False},
        ],
    },

    # ─────────────────────────────────────────────────
    # HOUSING
    # ─────────────────────────────────────────────────
    {
        "id": "pm_awas_yojana_gramin",
        "name": "PM Awas Yojana – Gramin (PMAY-G)",
        "ministry": "Ministry of Rural Development",
        "description": "Financial assistance to construct pucca houses for rural BPL households.",
        "apply_url": "https://pmayg.nic.in/",
        "criteria": [
            {"field": "is_bpl", "op": "eq", "value": True, "weight": 3,
             "label": "Must be BPL household", "hard": True},
            {"field": "land_owned_acres", "op": "lte", "value": 2.5, "weight": 1,
             "label": "Land ≤ 2.5 acres (rural small holding)", "hard": False},
            {"field": "annual_income", "op": "lte", "value": 300000, "weight": 2,
             "label": "Annual income ≤ ₹3 lakh", "hard": False},
            {"field": "age", "op": "gte", "value": 18, "weight": 1,
             "label": "Age ≥ 18 years", "hard": True},
        ],
    },

    # ─────────────────────────────────────────────────
    # EMPLOYMENT / LIVELIHOOD
    # ─────────────────────────────────────────────────
    {
        "id": "mgnregs",
        "name": "MGNREGS (Mahatma Gandhi NREGS)",
        "ministry": "Ministry of Rural Development",
        "description": "100 days/year guaranteed wage employment to rural households; adults seeking unskilled work.",
        "apply_url": "https://nrega.nic.in/",
        "criteria": [
            {"field": "age", "op": "gte", "value": 18, "weight": 2,
             "label": "Age ≥ 18 years (adult)", "hard": True},
            {"field": "occupation", "op": "in",
             "value": ["daily_wage", "farmer", "unemployed", "self_employed", "other"],
             "weight": 2,
             "label": "Unskilled/manual work seeker", "hard": False},
            {"field": "annual_income", "op": "lte", "value": 200000, "weight": 2,
             "label": "Annual income ≤ ₹2 lakh (rural poor)", "hard": False},
        ],
    },

    {
        "id": "pm_mudra_yojana",
        "name": "PM MUDRA Yojana",
        "ministry": "Ministry of Finance",
        "description": "Loans ₹50K–₹10 lakh for non-farm micro/small enterprises (Shishu/Kishor/Tarun).",
        "apply_url": "https://mudra.org.in/",
        "criteria": [
            {"field": "occupation", "op": "in", "value": ["self_employed"], "weight": 3,
             "label": "Must be self-employed / small business owner", "hard": True},
            {"field": "age", "op": "range", "value": [18, 65], "weight": 1,
             "label": "Age 18–65 years", "hard": True},
            {"field": "annual_income", "op": "lte", "value": 1000000, "weight": 1,
             "label": "Annual income ≤ ₹10 lakh", "hard": False},
        ],
    },

    {
        "id": "startup_india_seed_fund",
        "name": "Startup India Seed Fund Scheme",
        "ministry": "Ministry of Commerce & Industry",
        "description": "Seed funding up to ₹50 lakh for early-stage DPIIT-recognised startups.",
        "apply_url": "https://seedfund.startupindia.gov.in/",
        "criteria": [
            {"field": "occupation", "op": "in", "value": ["self_employed"], "weight": 3,
             "label": "Must be self-employed / startup founder", "hard": True},
            {"field": "age", "op": "range", "value": [18, 50], "weight": 1,
             "label": "Age 18–50 years", "hard": False},
        ],
    },

    # ─────────────────────────────────────────────────
    # DISABILITY / SOCIAL
    # ─────────────────────────────────────────────────
    {
        "id": "deen_dayal_disability",
        "name": "Deen Dayal Disabled Rehabilitation Scheme",
        "ministry": "Ministry of Social Justice & Empowerment",
        "description": "Grants to NGOs for rehabilitation of persons with disabilities.",
        "apply_url": "https://disabilityaffairs.gov.in/content/page/ddrs.php",
        "criteria": [
            {"field": "is_disabled", "op": "eq", "value": True, "weight": 3,
             "label": "Must have a disability", "hard": True},
            {"field": "annual_income", "op": "lte", "value": 250000, "weight": 2,
             "label": "Annual income ≤ ₹2.5 lakh", "hard": False},
        ],
    },

    # ─────────────────────────────────────────────────
    # SC / ST
    # ─────────────────────────────────────────────────
    {
        "id": "post_matric_sc",
        "name": "Post-Matric Scholarship for SC Students",
        "ministry": "Ministry of Social Justice & Empowerment",
        "description": "Financial assistance to SC students pursuing post-matriculation courses.",
        "apply_url": "https://scholarships.gov.in/",
        "criteria": [
            {"field": "category", "op": "in", "value": ["sc"], "weight": 3,
             "label": "Must be SC category", "hard": True},
            {"field": "occupation", "op": "in", "value": ["student"], "weight": 2,
             "label": "Must be a student", "hard": True},
            {"field": "annual_income", "op": "lte", "value": 250000, "weight": 2,
             "label": "Annual family income ≤ ₹2.5 lakh", "hard": False},
        ],
    },

    {
        "id": "eklavya_model_school",
        "name": "Eklavya Model Residential Schools",
        "ministry": "Ministry of Tribal Affairs",
        "description": "Quality education for ST students in tribal areas; free residential schooling.",
        "apply_url": "https://emrs.tribal.gov.in/",
        "criteria": [
            {"field": "category", "op": "in", "value": ["st"], "weight": 3,
             "label": "Must be ST category", "hard": True},
            {"field": "occupation", "op": "in", "value": ["student"], "weight": 2,
             "label": "Must be a school student", "hard": True},
            {"field": "age", "op": "range", "value": [6, 18], "weight": 1,
             "label": "Age 6–18 years (school age)", "hard": False},
        ],
    },

    # ─────────────────────────────────────────────────
    # SENIOR CITIZENS
    # ─────────────────────────────────────────────────
    {
        "id": "indira_gandhi_old_age",
        "name": "Indira Gandhi National Old Age Pension Scheme",
        "ministry": "Ministry of Rural Development",
        "description": "Monthly pension of ₹200–₹500 for BPL senior citizens aged 60+.",
        "apply_url": "https://nsap.nic.in/",
        "criteria": [
            {"field": "age", "op": "gte", "value": 60, "weight": 3,
             "label": "Age ≥ 60 years", "hard": True},
            {"field": "is_bpl", "op": "eq", "value": True, "weight": 3,
             "label": "Must be BPL household", "hard": True},
            {"field": "annual_income", "op": "lte", "value": 100000, "weight": 2,
             "label": "Annual income ≤ ₹1 lakh", "hard": False},
        ],
    },

    # =================================================================
    # STATE-SPECIFIC SCHEMES
    # =================================================================

    # ── KARNATAKA ─────────────────────────────────────────────────────
    {
        "id": "shakti_scheme_karnataka",
        "name": "Shakti Scheme Karnataka (Free Bus Travel for Women)",
        "ministry": "Government of Karnataka – Transport Dept",
        "description": "Free travel on KSRTC/BMTC buses for all women in Karnataka.",
        "apply_url": "https://ksrtc.in/",
        "state": "Karnataka",
        "criteria": [
            {"field": "gender", "op": "in", "value": ["female"], "weight": 3,
             "label": "Must be female", "hard": True},
            {"field": "state", "op": "eq", "value": "Karnataka", "weight": 3,
             "label": "Must be resident of Karnataka", "hard": True},
        ],
    },
    {
        "id": "gruha_lakshmi_karnataka",
        "name": "Gruha Lakshmi Scheme Karnataka",
        "ministry": "Government of Karnataka – Women & Child",
        "description": "Rs 2,000/month to woman head of household in Karnataka.",
        "apply_url": "https://sevasindhu.karnataka.gov.in/",
        "state": "Karnataka",
        "criteria": [
            {"field": "gender", "op": "in", "value": ["female"], "weight": 3,
             "label": "Must be female head of household", "hard": True},
            {"field": "state", "op": "eq", "value": "Karnataka", "weight": 3,
             "label": "Must be resident of Karnataka", "hard": True},
            {"field": "age", "op": "gte", "value": 18, "weight": 1,
             "label": "Age >= 18 years", "hard": True},
            {"field": "annual_income", "op": "lte", "value": 200000, "weight": 2,
             "label": "Annual income <= Rs 2 lakh", "hard": False},
        ],
    },
    {
        "id": "gruha_jyothi_karnataka",
        "name": "Gruha Jyothi Scheme Karnataka (Free Electricity 200 Units)",
        "ministry": "Government of Karnataka – Energy Dept",
        "description": "Up to 200 units free electricity per month to domestic consumers in Karnataka.",
        "apply_url": "https://bescom.karnataka.gov.in/",
        "state": "Karnataka",
        "criteria": [
            {"field": "state", "op": "eq", "value": "Karnataka", "weight": 3,
             "label": "Must be resident of Karnataka", "hard": True},
            {"field": "annual_income", "op": "lte", "value": 300000, "weight": 2,
             "label": "Annual income <= Rs 3 lakh", "hard": False},
        ],
    },
    {
        "id": "yuva_nidhi_karnataka",
        "name": "Yuva Nidhi Scheme Karnataka (Unemployment Allowance)",
        "ministry": "Government of Karnataka – Labour Dept",
        "description": "Rs 3,000/month for unemployed graduates; Rs 1,500 for diploma holders in Karnataka.",
        "apply_url": "https://sevasindhu.karnataka.gov.in/",
        "state": "Karnataka",
        "criteria": [
            {"field": "state", "op": "eq", "value": "Karnataka", "weight": 3,
             "label": "Must be resident of Karnataka", "hard": True},
            {"field": "occupation", "op": "in", "value": ["unemployed"], "weight": 3,
             "label": "Must be unemployed", "hard": True},
            {"field": "age", "op": "range", "value": [18, 30], "weight": 2,
             "label": "Age 18-30 years", "hard": True},
            {"field": "education", "op": "in", "value": ["graduate", "postgraduate"], "weight": 2,
             "label": "Must be graduate/diploma holder", "hard": True},
        ],
    },
    {
        "id": "anna_bhagya_karnataka",
        "name": "Anna Bhagya Scheme Karnataka (10 kg Free Rice)",
        "ministry": "Government of Karnataka – Food & Civil Supplies",
        "description": "10 kg free rice per person per month to BPL families in Karnataka.",
        "apply_url": "https://ahara.kar.nic.in/",
        "state": "Karnataka",
        "criteria": [
            {"field": "state", "op": "eq", "value": "Karnataka", "weight": 3,
             "label": "Must be resident of Karnataka", "hard": True},
            {"field": "is_bpl", "op": "eq", "value": True, "weight": 3,
             "label": "Must hold BPL/Antyodaya ration card", "hard": True},
        ],
    },

    # ── TELANGANA ─────────────────────────────────────────────────────
    {
        "id": "rythu_bandhu_telangana",
        "name": "Rythu Bandhu Scheme Telangana",
        "ministry": "Government of Telangana – Agriculture Dept",
        "description": "Rs 10,000 per acre per year to farmers in Telangana (Rabi + Kharif).",
        "apply_url": "https://rythubandhu.telangana.gov.in/",
        "state": "Telangana",
        "criteria": [
            {"field": "occupation", "op": "in", "value": ["farmer"], "weight": 3,
             "label": "Must be a farmer", "hard": True},
            {"field": "state", "op": "eq", "value": "Telangana", "weight": 3,
             "label": "Must be resident of Telangana", "hard": True},
            {"field": "land_owned_acres", "op": "gte", "value": 0.1, "weight": 2,
             "label": "Must own agricultural land", "hard": True},
        ],
    },
    {
        "id": "aasara_pension_telangana",
        "name": "Aasara Pension Telangana",
        "ministry": "Government of Telangana – Social Welfare",
        "description": "Monthly pension Rs 2,016 for old age, widows, disabled in Telangana.",
        "apply_url": "https://pensions.telangana.gov.in/",
        "state": "Telangana",
        "criteria": [
            {"field": "state", "op": "eq", "value": "Telangana", "weight": 3,
             "label": "Must be resident of Telangana", "hard": True},
            {"field": "annual_income", "op": "lte", "value": 150000, "weight": 2,
             "label": "Annual income <= Rs 1.5 lakh", "hard": False},
            {"field": "age", "op": "gte", "value": 57, "weight": 2,
             "label": "Age >= 57 (old age) or widow/disabled", "hard": False},
        ],
    },
    {
        "id": "kcr_kit_telangana",
        "name": "KCR Kit Scheme Telangana (Maternity Kit + Rs 12,000)",
        "ministry": "Government of Telangana – Health Dept",
        "description": "Essential items kit + Rs 12,000 cash for mothers delivering in govt hospitals in Telangana.",
        "apply_url": "https://health.telangana.gov.in/",
        "state": "Telangana",
        "criteria": [
            {"field": "gender", "op": "in", "value": ["female"], "weight": 3,
             "label": "Must be female (pregnant/new mother)", "hard": True},
            {"field": "state", "op": "eq", "value": "Telangana", "weight": 3,
             "label": "Must be resident of Telangana", "hard": True},
            {"field": "age", "op": "range", "value": [18, 45], "weight": 1,
             "label": "Age 18-45 years", "hard": False},
        ],
    },

    # ── ANDHRA PRADESH ────────────────────────────────────────────────
    {
        "id": "ysr_rythu_bharosa_ap",
        "name": "YSR Rythu Bharosa Andhra Pradesh",
        "ministry": "Government of Andhra Pradesh – Agriculture",
        "description": "Rs 13,500/year to farmers including tenant farmers in Andhra Pradesh.",
        "apply_url": "https://rythubharosa.ap.gov.in/",
        "state": "Andhra Pradesh",
        "criteria": [
            {"field": "occupation", "op": "in", "value": ["farmer"], "weight": 3,
             "label": "Must be a farmer (including tenant farmer)", "hard": True},
            {"field": "state", "op": "eq", "value": "Andhra Pradesh", "weight": 3,
             "label": "Must be resident of Andhra Pradesh", "hard": True},
        ],
    },
    {
        "id": "amma_vodi_ap",
        "name": "Amma Vodi Andhra Pradesh",
        "ministry": "Government of Andhra Pradesh – School Education",
        "description": "Rs 15,000/year to mothers of children in government schools in Andhra Pradesh.",
        "apply_url": "https://ammavodi.ap.gov.in/",
        "state": "Andhra Pradesh",
        "criteria": [
            {"field": "gender", "op": "in", "value": ["female"], "weight": 3,
             "label": "Must be female (mother of school-going child)", "hard": True},
            {"field": "state", "op": "eq", "value": "Andhra Pradesh", "weight": 3,
             "label": "Must be resident of Andhra Pradesh", "hard": True},
            {"field": "annual_income", "op": "lte", "value": 300000, "weight": 2,
             "label": "Annual income <= Rs 3 lakh", "hard": False},
        ],
    },
    {
        "id": "jagananna_vidya_deevena_ap",
        "name": "Jagananna Vidya Deevena Andhra Pradesh",
        "ministry": "Government of Andhra Pradesh – Higher Education",
        "description": "Full tuition fee reimbursement for SC/ST/BC/EBC students in higher education in AP.",
        "apply_url": "https://jnanabhumi.ap.gov.in/",
        "state": "Andhra Pradesh",
        "criteria": [
            {"field": "state", "op": "eq", "value": "Andhra Pradesh", "weight": 3,
             "label": "Must be resident of Andhra Pradesh", "hard": True},
            {"field": "occupation", "op": "in", "value": ["student"], "weight": 3,
             "label": "Must be a student in higher education", "hard": True},
            {"field": "category", "op": "in", "value": ["sc", "st", "obc"], "weight": 2,
             "label": "Must be SC/ST/BC/EBC category", "hard": False},
            {"field": "annual_income", "op": "lte", "value": 250000, "weight": 2,
             "label": "Family income <= Rs 2.5 lakh", "hard": False},
        ],
    },
    {
        "id": "ysr_cheyutha_ap",
        "name": "YSR Cheyutha Andhra Pradesh",
        "ministry": "Government of Andhra Pradesh – Women Welfare",
        "description": "Rs 18,750/year for BC/EBC/Kapu/Minority women aged 45-60 for self-employment in AP.",
        "apply_url": "https://navasakam.ap.gov.in/",
        "state": "Andhra Pradesh",
        "criteria": [
            {"field": "gender", "op": "in", "value": ["female"], "weight": 3,
             "label": "Must be female", "hard": True},
            {"field": "state", "op": "eq", "value": "Andhra Pradesh", "weight": 3,
             "label": "Must be resident of Andhra Pradesh", "hard": True},
            {"field": "age", "op": "range", "value": [45, 60], "weight": 2,
             "label": "Age 45-60 years", "hard": True},
            {"field": "annual_income", "op": "lte", "value": 200000, "weight": 2,
             "label": "Annual income <= Rs 2 lakh", "hard": False},
        ],
    },

    # ── WEST BENGAL ───────────────────────────────────────────────────
    {
        "id": "kanyashree_prakalpa_wb",
        "name": "Kanyashree Prakalpa West Bengal",
        "ministry": "Government of West Bengal – Women & Child",
        "description": "Annual scholarship Rs 1,000 + one-time Rs 25,000 to prevent girl dropout and child marriage in WB.",
        "apply_url": "https://wbkanyashree.gov.in/",
        "state": "West Bengal",
        "criteria": [
            {"field": "gender", "op": "in", "value": ["female"], "weight": 3,
             "label": "Must be female (unmarried girl)", "hard": True},
            {"field": "state", "op": "eq", "value": "West Bengal", "weight": 3,
             "label": "Must be resident of West Bengal", "hard": True},
            {"field": "age", "op": "range", "value": [13, 18], "weight": 2,
             "label": "Age 13-18 years", "hard": True},
            {"field": "occupation", "op": "in", "value": ["student"], "weight": 2,
             "label": "Must be a student", "hard": True},
        ],
    },
    {
        "id": "swasthya_sathi_wb",
        "name": "Swasthya Sathi West Bengal",
        "ministry": "Government of West Bengal – Health Dept",
        "description": "Rs 5 lakh universal health insurance for all families in West Bengal.",
        "apply_url": "https://swasthyasathi.gov.in/",
        "state": "West Bengal",
        "criteria": [
            {"field": "state", "op": "eq", "value": "West Bengal", "weight": 3,
             "label": "Must be resident of West Bengal", "hard": True},
            {"field": "annual_income", "op": "lte", "value": 500000, "weight": 1,
             "label": "Annual income <= Rs 5 lakh (priority low income)", "hard": False},
        ],
    },
    {
        "id": "krishak_bandhu_wb",
        "name": "Krishak Bandhu West Bengal",
        "ministry": "Government of West Bengal – Agriculture",
        "description": "Rs 10,000/acre/year to farmers + Rs 2 lakh death benefit in West Bengal.",
        "apply_url": "https://krishakbandhu.net/",
        "state": "West Bengal",
        "criteria": [
            {"field": "occupation", "op": "in", "value": ["farmer"], "weight": 3,
             "label": "Must be a farmer", "hard": True},
            {"field": "state", "op": "eq", "value": "West Bengal", "weight": 3,
             "label": "Must be resident of West Bengal", "hard": True},
        ],
    },

    # ── MADHYA PRADESH ────────────────────────────────────────────────
    {
        "id": "ladli_behna_mp",
        "name": "Ladli Behna Yojana Madhya Pradesh",
        "ministry": "Government of Madhya Pradesh – Women & Child",
        "description": "Rs 1,250/month to married women aged 21-60 in Madhya Pradesh.",
        "apply_url": "https://cmladlibahna.mp.gov.in/",
        "state": "Madhya Pradesh",
        "criteria": [
            {"field": "gender", "op": "in", "value": ["female"], "weight": 3,
             "label": "Must be female", "hard": True},
            {"field": "state", "op": "eq", "value": "Madhya Pradesh", "weight": 3,
             "label": "Must be resident of Madhya Pradesh", "hard": True},
            {"field": "age", "op": "range", "value": [21, 60], "weight": 2,
             "label": "Age 21-60 years", "hard": True},
            {"field": "annual_income", "op": "lte", "value": 250000, "weight": 2,
             "label": "Annual family income <= Rs 2.5 lakh", "hard": False},
        ],
    },
    {
        "id": "mukhyamantri_kisan_kalyan_mp",
        "name": "Mukhyamantri Kisan Kalyan Yojana Madhya Pradesh",
        "ministry": "Government of Madhya Pradesh – Agriculture",
        "description": "Rs 4,000 additional annual support to PM-KISAN farmers in Madhya Pradesh.",
        "apply_url": "https://saara.mp.gov.in/",
        "state": "Madhya Pradesh",
        "criteria": [
            {"field": "occupation", "op": "in", "value": ["farmer"], "weight": 3,
             "label": "Must be a PM-KISAN enrolled farmer", "hard": True},
            {"field": "state", "op": "eq", "value": "Madhya Pradesh", "weight": 3,
             "label": "Must be resident of Madhya Pradesh", "hard": True},
        ],
    },

    # ── RAJASTHAN ─────────────────────────────────────────────────────
    {
        "id": "chiranjeevi_rajasthan",
        "name": "Mukhyamantri Chiranjeevi Swasthya Bima Yojana Rajasthan",
        "ministry": "Government of Rajasthan – Health Dept",
        "description": "Rs 25 lakh/year health insurance for all families in Rajasthan.",
        "apply_url": "https://chiranjeevi.rajasthan.gov.in/",
        "state": "Rajasthan",
        "criteria": [
            {"field": "state", "op": "eq", "value": "Rajasthan", "weight": 3,
             "label": "Must be resident of Rajasthan", "hard": True},
            {"field": "annual_income", "op": "lte", "value": 800000, "weight": 1,
             "label": "Annual income <= Rs 8 lakh", "hard": False},
        ],
    },
    {
        "id": "rajasthan_social_security_pension",
        "name": "Rajasthan Social Security Pension (Old Age / Widow / Disability)",
        "ministry": "Government of Rajasthan – Social Justice",
        "description": "Monthly pension Rs 750-1000 for old age, widow, disabled in Rajasthan.",
        "apply_url": "https://ssp.rajasthan.gov.in/",
        "state": "Rajasthan",
        "criteria": [
            {"field": "state", "op": "eq", "value": "Rajasthan", "weight": 3,
             "label": "Must be resident of Rajasthan", "hard": True},
            {"field": "annual_income", "op": "lte", "value": 100000, "weight": 2,
             "label": "Annual income <= Rs 1 lakh", "hard": False},
            {"field": "age", "op": "gte", "value": 55, "weight": 2,
             "label": "Age >= 55 (or widow/disabled)", "hard": False},
        ],
    },

    # ── MAHARASHTRA ───────────────────────────────────────────────────
    {
        "id": "mahatma_phule_jan_arogya_mh",
        "name": "Mahatma Jyotirao Phule Jan Arogya Yojana Maharashtra",
        "ministry": "Government of Maharashtra – Health Dept",
        "description": "Rs 5 lakh health insurance for BPL families in Maharashtra.",
        "apply_url": "https://www.jeevandayee.gov.in/",
        "state": "Maharashtra",
        "criteria": [
            {"field": "state", "op": "eq", "value": "Maharashtra", "weight": 3,
             "label": "Must be resident of Maharashtra", "hard": True},
            {"field": "is_bpl", "op": "eq", "value": True, "weight": 2,
             "label": "Must hold BPL/yellow/orange ration card", "hard": False},
            {"field": "annual_income", "op": "lte", "value": 200000, "weight": 2,
             "label": "Annual income <= Rs 2 lakh", "hard": False},
        ],
    },
    {
        "id": "namo_shetkari_mh",
        "name": "Namo Shetkari Maha Samman Nidhi Maharashtra",
        "ministry": "Government of Maharashtra – Agriculture",
        "description": "Rs 6,000/year additional income support to farmers in Maharashtra.",
        "apply_url": "https://krishi.maharashtra.gov.in/",
        "state": "Maharashtra",
        "criteria": [
            {"field": "occupation", "op": "in", "value": ["farmer"], "weight": 3,
             "label": "Must be a farmer", "hard": True},
            {"field": "state", "op": "eq", "value": "Maharashtra", "weight": 3,
             "label": "Must be resident of Maharashtra", "hard": True},
        ],
    },

    # ── BIHAR ─────────────────────────────────────────────────────────
    {
        "id": "bihar_student_credit_card",
        "name": "Bihar Student Credit Card Scheme",
        "ministry": "Government of Bihar – Education Dept",
        "description": "Rs 4 lakh zero-interest education loan for students after 12th in Bihar.",
        "apply_url": "https://www.7nishchay-yuvaupmission.bihar.gov.in/",
        "state": "Bihar",
        "criteria": [
            {"field": "state", "op": "eq", "value": "Bihar", "weight": 3,
             "label": "Must be resident of Bihar", "hard": True},
            {"field": "occupation", "op": "in", "value": ["student"], "weight": 3,
             "label": "Must be a student (post 12th)", "hard": True},
            {"field": "age", "op": "range", "value": [16, 25], "weight": 1,
             "label": "Age 16-25 years", "hard": False},
        ],
    },
    {
        "id": "mukhyamantri_vridhjan_pension_bihar",
        "name": "Mukhyamantri Vridhjan Pension Yojana Bihar",
        "ministry": "Government of Bihar – Social Welfare",
        "description": "Universal old age pension Rs 400-500/month for all 60+ residents in Bihar.",
        "apply_url": "https://sspmis.bihar.gov.in/",
        "state": "Bihar",
        "criteria": [
            {"field": "state", "op": "eq", "value": "Bihar", "weight": 3,
             "label": "Must be resident of Bihar", "hard": True},
            {"field": "age", "op": "gte", "value": 60, "weight": 3,
             "label": "Age >= 60 years", "hard": True},
        ],
    },

    # ── GUJARAT ───────────────────────────────────────────────────────
    {
        "id": "mukhyamantri_amrutam_gujarat",
        "name": "Mukhyamantri Amrutam (MA) Yojana Gujarat",
        "ministry": "Government of Gujarat – Health Dept",
        "description": "Rs 5 lakh health insurance for BPL families for 1,500+ procedures in Gujarat.",
        "apply_url": "https://health.gujarat.gov.in/",
        "state": "Gujarat",
        "criteria": [
            {"field": "state", "op": "eq", "value": "Gujarat", "weight": 3,
             "label": "Must be resident of Gujarat", "hard": True},
            {"field": "is_bpl", "op": "eq", "value": True, "weight": 2,
             "label": "Must be BPL/low income household", "hard": False},
            {"field": "annual_income", "op": "lte", "value": 300000, "weight": 2,
             "label": "Annual income <= Rs 3 lakh", "hard": False},
        ],
    },
    {
        "id": "namo_saraswati_gujarat",
        "name": "Namo Saraswati Vigyaan Sadhana Yojana Gujarat",
        "ministry": "Government of Gujarat – Education Dept",
        "description": "Rs 25,000 scholarship for girls in Science stream Class 11-12 in Gujarat.",
        "apply_url": "https://sje.gujarat.gov.in/",
        "state": "Gujarat",
        "criteria": [
            {"field": "state", "op": "eq", "value": "Gujarat", "weight": 3,
             "label": "Must be resident of Gujarat", "hard": True},
            {"field": "gender", "op": "in", "value": ["female"], "weight": 3,
             "label": "Must be female (girl student)", "hard": True},
            {"field": "occupation", "op": "in", "value": ["student"], "weight": 2,
             "label": "Must be a student (Class 11-12 Science)", "hard": True},
            {"field": "age", "op": "range", "value": [15, 20], "weight": 1,
             "label": "Age 15-20 years", "hard": False},
        ],
    },

    # ── TAMIL NADU ────────────────────────────────────────────────────
    {
        "id": "cmchis_tamil_nadu",
        "name": "Chief Minister Comprehensive Health Insurance Scheme Tamil Nadu",
        "ministry": "Government of Tamil Nadu – Health Dept",
        "description": "Rs 5 lakh health cover for families with annual income <= Rs 72,000 in Tamil Nadu.",
        "apply_url": "https://www.cmchistn.com/",
        "state": "Tamil Nadu",
        "criteria": [
            {"field": "state", "op": "eq", "value": "Tamil Nadu", "weight": 3,
             "label": "Must be resident of Tamil Nadu", "hard": True},
            {"field": "annual_income", "op": "lte", "value": 72000, "weight": 3,
             "label": "Annual income <= Rs 72,000", "hard": True},
        ],
    },
    {
        "id": "amma_unavagam_tn",
        "name": "Amma Unavagam Tamil Nadu (Subsidised Canteen Meals)",
        "ministry": "Government of Tamil Nadu – Municipal Administration",
        "description": "Idli at Rs 1, full meals at Rs 10 for daily wage workers in Tamil Nadu.",
        "apply_url": "https://www.tn.gov.in/",
        "state": "Tamil Nadu",
        "criteria": [
            {"field": "state", "op": "eq", "value": "Tamil Nadu", "weight": 3,
             "label": "Must be resident of Tamil Nadu", "hard": True},
            {"field": "annual_income", "op": "lte", "value": 200000, "weight": 2,
             "label": "Annual income <= Rs 2 lakh", "hard": False},
            {"field": "occupation", "op": "in", "value": ["daily_wage", "unemployed", "other"], "weight": 1,
             "label": "Daily wage worker / low income earner", "hard": False},
        ],
    },

    # ── KERALA ────────────────────────────────────────────────────────
    {
        "id": "karunya_health_kerala",
        "name": "Karunya Health Scheme Kerala",
        "ministry": "Government of Kerala – Health Dept",
        "description": "Financial assistance up to Rs 2 lakh for BPL families with critical illnesses in Kerala.",
        "apply_url": "https://karunyakeralam.gov.in/",
        "state": "Kerala",
        "criteria": [
            {"field": "state", "op": "eq", "value": "Kerala", "weight": 3,
             "label": "Must be resident of Kerala", "hard": True},
            {"field": "is_bpl", "op": "eq", "value": True, "weight": 2,
             "label": "Must be BPL household", "hard": False},
            {"field": "annual_income", "op": "lte", "value": 200000, "weight": 2,
             "label": "Annual income <= Rs 2 lakh", "hard": False},
        ],
    },
    {
        "id": "kerala_karshaka_kshemanidhi",
        "name": "Kerala Karshaka Kshemanidhi (Farmer Pension Rs 600/month)",
        "ministry": "Government of Kerala – Agriculture Dept",
        "description": "Rs 600/month pension to registered farmers aged 60+ in Kerala.",
        "apply_url": "https://keralaagriculture.gov.in/",
        "state": "Kerala",
        "criteria": [
            {"field": "state", "op": "eq", "value": "Kerala", "weight": 3,
             "label": "Must be resident of Kerala", "hard": True},
            {"field": "occupation", "op": "in", "value": ["farmer"], "weight": 3,
             "label": "Must be a registered farmer", "hard": True},
            {"field": "age", "op": "gte", "value": 60, "weight": 2,
             "label": "Age >= 60 years", "hard": True},
        ],
    },

    # ── ODISHA ────────────────────────────────────────────────────────
    {
        "id": "kalia_yojana_odisha",
        "name": "KALIA Yojana Odisha (Farmer & Landless Worker Support)",
        "ministry": "Government of Odisha – Agriculture Dept",
        "description": "Rs 10,000/year to small farmers + Rs 12,500 to landless agricultural workers in Odisha.",
        "apply_url": "https://kalia.odisha.gov.in/",
        "state": "Odisha",
        "criteria": [
            {"field": "occupation", "op": "in", "value": ["farmer", "daily_wage"], "weight": 3,
             "label": "Must be farmer or landless agricultural worker", "hard": True},
            {"field": "state", "op": "eq", "value": "Odisha", "weight": 3,
             "label": "Must be resident of Odisha", "hard": True},
            {"field": "annual_income", "op": "lte", "value": 200000, "weight": 2,
             "label": "Annual income <= Rs 2 lakh", "hard": False},
        ],
    },
    {
        "id": "bsky_odisha",
        "name": "Biju Swasthya Kalyan Yojana (BSKY) Odisha",
        "ministry": "Government of Odisha – Health Dept",
        "description": "Rs 5 lakh (men) / Rs 10 lakh (women) annual health cover for BPL families in Odisha.",
        "apply_url": "https://bsky.odisha.gov.in/",
        "state": "Odisha",
        "criteria": [
            {"field": "state", "op": "eq", "value": "Odisha", "weight": 3,
             "label": "Must be resident of Odisha", "hard": True},
            {"field": "is_bpl", "op": "eq", "value": True, "weight": 2,
             "label": "Must hold BPL/Antyodaya ration card", "hard": False},
            {"field": "annual_income", "op": "lte", "value": 200000, "weight": 2,
             "label": "Annual income <= Rs 2 lakh", "hard": False},
        ],
    },

    # ── ASSAM ─────────────────────────────────────────────────────────
    {
        "id": "orunodoi_assam",
        "name": "Orunodoi Scheme Assam",
        "ministry": "Government of Assam – Finance Dept",
        "description": "Rs 1,430/month cash to women in poor families (income < Rs 2L) in Assam.",
        "apply_url": "https://orunodoi.assam.gov.in/",
        "state": "Assam",
        "criteria": [
            {"field": "gender", "op": "in", "value": ["female"], "weight": 3,
             "label": "Must be female (woman of the household)", "hard": True},
            {"field": "state", "op": "eq", "value": "Assam", "weight": 3,
             "label": "Must be resident of Assam", "hard": True},
            {"field": "annual_income", "op": "lte", "value": 200000, "weight": 2,
             "label": "Annual income <= Rs 2 lakh", "hard": True},
        ],
    },

    # ── PUNJAB ────────────────────────────────────────────────────────
    {
        "id": "atta_dal_scheme_punjab",
        "name": "Atta Dal Scheme Punjab (Subsidised Wheat & Lentils for BPL)",
        "ministry": "Government of Punjab – Food & Civil Supplies",
        "description": "Subsidised wheat flour and lentils for BPL Blue Card families in Punjab.",
        "apply_url": "https://epos.punjab.gov.in/",
        "state": "Punjab",
        "criteria": [
            {"field": "state", "op": "eq", "value": "Punjab", "weight": 3,
             "label": "Must be resident of Punjab", "hard": True},
            {"field": "is_bpl", "op": "eq", "value": True, "weight": 3,
             "label": "Must hold BPL Blue Card", "hard": True},
        ],
    },
    {
        "id": "ashirwad_scheme_punjab",
        "name": "Ashirwad Scheme Punjab (Rs 51,000 Marriage Assistance)",
        "ministry": "Government of Punjab – Social Welfare",
        "description": "Rs 51,000 financial assistance for marriage of BPL/SC daughters in Punjab.",
        "apply_url": "https://sswcd.punjab.gov.in/",
        "state": "Punjab",
        "criteria": [
            {"field": "state", "op": "eq", "value": "Punjab", "weight": 3,
             "label": "Must be resident of Punjab", "hard": True},
            {"field": "gender", "op": "in", "value": ["female"], "weight": 3,
             "label": "Must be female (bride)", "hard": True},
            {"field": "is_bpl", "op": "eq", "value": True, "weight": 2,
             "label": "Must be BPL or SC category", "hard": False},
            {"field": "annual_income", "op": "lte", "value": 180000, "weight": 2,
             "label": "Annual family income <= Rs 1.8 lakh", "hard": False},
        ],
    },

    # ── HARYANA ───────────────────────────────────────────────────────
    {
        "id": "parivar_samridhi_haryana",
        "name": "Mukhyamantri Parivar Samridhi Yojana Haryana",
        "ministry": "Government of Haryana – Finance Dept",
        "description": "Rs 6,000/year family support linked to Parivar Pehchan Patra for BPL in Haryana.",
        "apply_url": "https://cm-psy.haryana.gov.in/",
        "state": "Haryana",
        "criteria": [
            {"field": "state", "op": "eq", "value": "Haryana", "weight": 3,
             "label": "Must be resident of Haryana", "hard": True},
            {"field": "annual_income", "op": "lte", "value": 180000, "weight": 3,
             "label": "Annual family income <= Rs 1.8 lakh", "hard": True},
        ],
    },

    # ── HIMACHAL PRADESH ──────────────────────────────────────────────
    {
        "id": "sahara_yojana_hp",
        "name": "Sahara Yojana Himachal Pradesh (Critical Illness Support)",
        "ministry": "Government of Himachal Pradesh – Health Dept",
        "description": "Rs 3,000/month for patients with cancer, kidney failure and other serious diseases in HP.",
        "apply_url": "https://sahara.hp.gov.in/",
        "state": "Himachal Pradesh",
        "criteria": [
            {"field": "state", "op": "eq", "value": "Himachal Pradesh", "weight": 3,
             "label": "Must be resident of Himachal Pradesh", "hard": True},
            {"field": "is_disabled", "op": "eq", "value": True, "weight": 2,
             "label": "Must have serious chronic illness", "hard": False},
            {"field": "annual_income", "op": "lte", "value": 400000, "weight": 2,
             "label": "Annual income <= Rs 4 lakh", "hard": False},
        ],
    },

    # ── UTTARAKHAND ───────────────────────────────────────────────────
    {
        "id": "vatsalya_yojana_uk",
        "name": "Vatsalya Yojana Uttarakhand (Orphaned Children Rs 2,500/month)",
        "ministry": "Government of Uttarakhand – Women & Child",
        "description": "Rs 2,500/month for orphaned children (both parents deceased) in Uttarakhand.",
        "apply_url": "https://uk.gov.in/",
        "state": "Uttarakhand",
        "criteria": [
            {"field": "state", "op": "eq", "value": "Uttarakhand", "weight": 3,
             "label": "Must be resident of Uttarakhand", "hard": True},
            {"field": "age", "op": "lte", "value": 21, "weight": 2,
             "label": "Age <= 21 years (orphaned child)", "hard": True},
        ],
    },

    # ── CHHATTISGARH ──────────────────────────────────────────────────
    {
        "id": "rajiv_gandhi_kisan_nyay_cg",
        "name": "Rajiv Gandhi Kisan Nyay Yojana Chhattisgarh",
        "ministry": "Government of Chhattisgarh – Agriculture",
        "description": "Rs 9,000/acre input assistance to paddy farmers in Chhattisgarh per season.",
        "apply_url": "https://rgkny.cg.nic.in/",
        "state": "Chhattisgarh",
        "criteria": [
            {"field": "occupation", "op": "in", "value": ["farmer"], "weight": 3,
             "label": "Must be a paddy farmer", "hard": True},
            {"field": "state", "op": "eq", "value": "Chhattisgarh", "weight": 3,
             "label": "Must be resident of Chhattisgarh", "hard": True},
        ],
    },

    # ── JHARKHAND ─────────────────────────────────────────────────────
    {
        "id": "sukha_rahat_jharkhand",
        "name": "Mukhyamantri Sukha Rahat Yojana Jharkhand (Drought Relief)",
        "ministry": "Government of Jharkhand – Agriculture",
        "description": "Rs 3,500/acre drought relief to affected farmers in Jharkhand.",
        "apply_url": "https://msry.jharkhand.gov.in/",
        "state": "Jharkhand",
        "criteria": [
            {"field": "occupation", "op": "in", "value": ["farmer"], "weight": 3,
             "label": "Must be a drought-affected farmer", "hard": True},
            {"field": "state", "op": "eq", "value": "Jharkhand", "weight": 3,
             "label": "Must be resident of Jharkhand", "hard": True},
            {"field": "land_owned_acres", "op": "gte", "value": 0.1, "weight": 2,
             "label": "Must own/lease agricultural land", "hard": False},
        ],
    },

    # ── GOA ───────────────────────────────────────────────────────────
    {
        "id": "dayanand_social_security_goa",
        "name": "Dayanand Social Security Scheme Goa (Universal Pension)",
        "ministry": "Government of Goa – Social Welfare",
        "description": "Universal pension Rs 2,500-5,000/month for Goa residents aged 18+ with income < Rs 3L.",
        "apply_url": "https://www.goa.gov.in/",
        "state": "Goa",
        "criteria": [
            {"field": "state", "op": "eq", "value": "Goa", "weight": 3,
             "label": "Must be resident of Goa (15+ years domicile)", "hard": True},
            {"field": "age", "op": "gte", "value": 18, "weight": 1,
             "label": "Age >= 18 years", "hard": True},
            {"field": "annual_income", "op": "lte", "value": 300000, "weight": 2,
             "label": "Annual income <= Rs 3 lakh", "hard": True},
        ],
    },

    # ── UTTAR PRADESH ─────────────────────────────────────────────────
    {
        "id": "kanya_sumangala_up",
        "name": "Kanya Sumangala Yojana Uttar Pradesh",
        "ministry": "Government of UP – Women & Child",
        "description": "Rs 15,000 girl child support in 6 stages from birth to graduation in Uttar Pradesh.",
        "apply_url": "https://mksy.up.gov.in/",
        "state": "Uttar Pradesh",
        "criteria": [
            {"field": "gender", "op": "in", "value": ["female"], "weight": 3,
             "label": "Must be female (girl child)", "hard": True},
            {"field": "state", "op": "eq", "value": "Uttar Pradesh", "weight": 3,
             "label": "Must be resident of Uttar Pradesh", "hard": True},
            {"field": "annual_income", "op": "lte", "value": 300000, "weight": 2,
             "label": "Annual family income <= Rs 3 lakh", "hard": True},
        ],
    },
    {
        "id": "up_scholarship",
        "name": "UP Scholarship (Pre/Post Matric SC/ST/OBC/Minority/EWS)",
        "ministry": "Government of UP – Social Welfare",
        "description": "Pre and post matric scholarships for SC/ST/OBC/Minority/EWS students in Uttar Pradesh.",
        "apply_url": "https://scholarship.up.gov.in/",
        "state": "Uttar Pradesh",
        "criteria": [
            {"field": "state", "op": "eq", "value": "Uttar Pradesh", "weight": 3,
             "label": "Must be resident of Uttar Pradesh", "hard": True},
            {"field": "occupation", "op": "in", "value": ["student"], "weight": 3,
             "label": "Must be a student", "hard": True},
            {"field": "category", "op": "in", "value": ["sc", "st", "obc"], "weight": 2,
             "label": "Must be SC/ST/OBC/Minority/EWS", "hard": False},
            {"field": "annual_income", "op": "lte", "value": 200000, "weight": 2,
             "label": "Annual family income <= Rs 2 lakh", "hard": False},
        ],
    },
]


# ---------------------------------------------------------------------------
# Criterion Evaluator
# ---------------------------------------------------------------------------

def _evaluate_criterion(profile: UserProfile, crit: dict) -> CriterionResult:
    field_name = crit["field"]
    op = crit["op"]
    required = crit["value"]
    weight = crit["weight"]
    label = crit["label"]
    is_hard = crit.get("hard", False)

    actual = getattr(profile, field_name, None)

    if op == "eq":
        matched = (actual == required)
    elif op == "lte":
        matched = (actual is not None and actual <= required)
    elif op == "gte":
        matched = (actual is not None and actual >= required)
    elif op == "in":
        matched = (actual in required)
    elif op == "not_in":
        matched = (actual not in required)
    elif op == "range":
        lo, hi = required
        matched = (actual is not None and lo <= actual <= hi)
    elif op == "any":
        matched = True
    else:
        matched = False

    return CriterionResult(
        label=label,
        field=field_name,
        matched=matched,
        weight=weight,
        is_hard=is_hard,
        actual_value=actual,
        required_value=required,
    )


# ---------------------------------------------------------------------------
# Core Recommendation Engine
# ---------------------------------------------------------------------------

class RecommendationService:

    def score_schemes(
        self,
        profile: UserProfile,
        top_n: int = 10,
        min_score_pct: float = 0.0,
    ) -> list[SchemeResult]:
        """
        Score all schemes against the profile and return top_n sorted by score_pct DESC.
        Hard-criteria failures set score_pct = 0 and mark is_disqualified = True.
        """
        results: list[SchemeResult] = []

        for scheme in SCHEME_REGISTRY:
            criteria_results: list[CriterionResult] = [
                _evaluate_criterion(profile, c) for c in scheme["criteria"]
            ]

            # Check hard disqualifiers first
            disqualified = any(r.is_hard and not r.matched for r in criteria_results)

            if disqualified:
                score_pct = 0.0
            else:
                total_weight = sum(r.weight for r in criteria_results)
                earned_weight = sum(r.weight for r in criteria_results if r.matched)
                score_pct = (earned_weight / total_weight * 100) if total_weight > 0 else 0.0

            matched = [r for r in criteria_results if r.matched]
            missed  = [r for r in criteria_results if not r.matched]

            results.append(SchemeResult(
                scheme_id=scheme["id"],
                name=scheme["name"],
                ministry=scheme["ministry"],
                description=scheme["description"],
                apply_url=scheme["apply_url"],
                score_pct=round(score_pct, 1),
                criteria_results=criteria_results,
                matched_criteria=matched,
                missed_criteria=missed,
                is_disqualified=disqualified,
            ))

        # Sort: non-disqualified first, then by score DESC
        results.sort(key=lambda r: (not r.is_disqualified, r.score_pct), reverse=True)

        # Filter minimum score and take top_n
        filtered = [r for r in results if r.score_pct >= min_score_pct]
        return filtered[:top_n]

    def profile_from_dict(self, data: dict) -> UserProfile:
        """Parse and validate incoming profile dict into a UserProfile."""
        return UserProfile(
            age=int(data.get("age", 0)),
            annual_income=float(data.get("annual_income", 0)),
            occupation=str(data.get("occupation", "other")).lower().strip(),
            gender=str(data.get("gender", "other")).lower().strip(),
            category=str(data.get("category", "general")).lower().strip(),
            state=str(data.get("state", "")).strip(),
            land_owned_acres=float(data.get("land_owned_acres", 0.0)),
            is_bpl=bool(data.get("is_bpl", False)),
            is_disabled=bool(data.get("is_disabled", False)),
            education=str(data.get("education", "none")).lower().strip(),
            marital_status=str(data.get("marital_status", "single")).lower().strip(),
        )

    def profile_summary(self, profile: UserProfile) -> dict:
        """Returns a human-readable summary of the profile for the frontend."""
        income_band = (
            "Below ₹1L" if profile.annual_income < 100000 else
            "₹1L–₹2.5L" if profile.annual_income < 250000 else
            "₹2.5L–₹5L" if profile.annual_income < 500000 else
            "₹5L–₹10L" if profile.annual_income < 1000000 else
            "Above ₹10L"
        )
        return {
            "age": profile.age,
            "income_band": income_band,
            "occupation": profile.occupation.replace("_", " ").title(),
            "gender": profile.gender.title(),
            "category": profile.category.upper(),
            "state": profile.state or "All India",
            "land_owned_acres": profile.land_owned_acres,
            "is_bpl": profile.is_bpl,
            "is_disabled": profile.is_disabled,
        }


# Singleton
recommendation_service = RecommendationService()
