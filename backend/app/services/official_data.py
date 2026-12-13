"""Reads the official state-wise CSV files kept in the project's ``datasets`` folder.

Each dataset is returned in one common shape so the statistics dashboard can draw it
without knowing the original file layout:

    {"id", "title", "scheme", "unit", "source_file", "columns": [...],
     "rows": [{"state": str, "values": [number | None, ...]}], "total": [number | None, ...]}

"NA" cells become ``None``. The file's own grand-total row is returned separately as ``total``.
"""
from __future__ import annotations

import csv
import re
from functools import lru_cache
from pathlib import Path
from typing import Any, Dict, List, Optional

DATASET_DIR = Path(__file__).resolve().parents[3] / "datasets"
_TOTAL_NAMES = ("grand total", "all india", "total")


def _num(cell: str) -> Optional[float]:
    cell = (cell or "").strip().replace(",", "")
    if not cell or cell.upper() == "NA":
        return None
    try:
        value = float(cell)
    except ValueError:
        return None
    return int(value) if value.is_integer() else value


def _read(filename: str) -> List[List[str]]:
    with open(DATASET_DIR / filename, newline="", encoding="utf-8-sig") as handle:
        return [row for row in csv.reader(handle) if any(c.strip() for c in row)]


def _build(filename: str, id_: str, title: str, scheme: str, unit: str,
           pick: Any, label: Any, state_col: int = 1, first_value_col: int = 2) -> Optional[Dict[str, Any]]:
    """Generic loader: ``pick(header)`` says whether a column is wanted, ``label(header)`` names it."""
    try:
        rows = _read(filename)
    except OSError:
        return None
    header = rows[0]
    cols = [i for i in range(first_value_col, len(header)) if pick(header[i])]
    if not cols:
        return None
    states: List[Dict[str, Any]] = []
    total: List[Optional[float]] = []
    for row in rows[1:]:
        if len(row) <= state_col:
            continue
        name = row[state_col].strip()
        values = [_num(row[i]) if i < len(row) else None for i in cols]
        if name.lower() in _TOTAL_NAMES:
            total = values
        elif name:
            states.append({"state": name, "values": values})
    if not total and states:
        # some files carry no total row: add up the states, column by column
        total = [sum(r["values"][k] or 0 for r in states) for k in range(len(cols))]
    return {
        "id": id_, "title": title, "scheme": scheme, "unit": unit, "source_file": filename,
        "columns": [label(header[i]) for i in cols], "rows": states, "total": total,
    }


def _instalment_label(header: str) -> str:
    match = re.match(r"(\d+)(?:st|nd|rd|th) Instalment", header)
    return f"{match.group(1)}th" if match else header


def _year_label(header: str) -> str:
    match = re.search(r"(20\d\d-\d\d)", header)
    return match.group(1) if match else header


@lru_cache(maxsize=1)
def load_all() -> List[Dict[str, Any]]:
    datasets = [
        _build("RS_Session_267_AU_3850_1.csv", "pm_kisan_beneficiaries",
               "PM-KISAN: beneficiaries by instalment", "PM-KISAN", "beneficiaries",
               lambda h: "Beneficiaries" in h, _instalment_label),
        _build("RS_Session_267_AU_3850_1.csv", "pm_kisan_amount",
               "PM-KISAN: amount disbursed by instalment", "PM-KISAN", "Rs. crore",
               lambda h: "Amount" in h, _instalment_label),
        _build("pmfby.csv", "pmfby_applications_2023_24",
               "PM Fasal Bima Yojana: applications insured, 2023-24", "PMFBY", "applications",
               lambda h: True, lambda h: h),
        _build("RS_Session_265_AU_494_B_i.csv", "crop_insurance_farmers",
               "Crop insurance: farmers insured", "PMFBY", "farmers",
               lambda h: True, lambda h: "Farmers insured"),
        _build("RS_Session_267_AU_513_A_to_C_ii.csv", "crop_insurance_applications",
               "Crop insurance: farmer applications insured", "PMFBY", "applications",
               lambda h: True, lambda h: "Applications insured"),
        _build("pm_svanidhi.csv", "pm_svanidhi_disbursed",
               "PM SVANidhi: loans disbursed by year", "PM SVANidhi", "loans",
               lambda h: "Loans Disbursed" in h and not h.startswith("Total"), _year_label),
        _build("pm_svanidhi.csv", "pm_svanidhi_amount",
               "PM SVANidhi: amount disbursed by year", "PM SVANidhi", "Rs. crore",
               lambda h: "Disbursed Amount" in h and not h.startswith("Total"), _year_label),
        _build("ab_pmjay.csv", "ab_pmjay_by_year",
               "Ayushman Bharat PM-JAY: figures by year", "Ayushman Bharat PM-JAY", "authorisations",
               lambda h: True, lambda h: h, state_col=0, first_value_col=1),
        _build("pmay_g.csv", "pmay_g_houses",
               "PMAY-G: houses constructed", "PMAY-G", "houses",
               lambda h: True,
               lambda h: "2024-25" if "2024-25" in h else "2021-22 to 2023-24"),
    ]
    return [d for d in datasets if d]
