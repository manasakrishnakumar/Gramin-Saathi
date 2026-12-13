# Datasets

State-wise scheme data files kept with the Gramin Saathi project for reference. They are plain CSV files, one row per State / Union Territory plus a total row.

**Current status:** the back end reads these files (`backend/app/services/official_data.py`) and serves them at `GET /api/v1/official-stats/`. The statistics dashboard shows them in its **Official Data** tab (`frontend/src/components/OfficialDataTab.tsx`). The rest of the dashboard still uses its own embedded figures, and the machine-learning models are trained on generated data (`backend/ml/data/generate_*.py`). `KPCL_Energy_Generation_July_2026.csv` is not read.

| File | Scheme / subject | Content | Rows (excl. header) | Columns |
|---|---|---|---|---|
| `pm_kisan.csv` | PM-KISAN | Number of beneficiaries and amount disbursed (Rs. crore) for instalments 5 to 18, state-wise | 36 + Grand Total | 30 |
| `RS_Session_267_AU_3850_1.csv` | PM-KISAN | Same as above, extended to instalment 19 | 36 + Grand Total | 32 |
| `pmfby.csv` | PM Fasal Bima Yojana | Farmers / applications insured, state-wise, 2023-24 | 22 + All India | 3 |
| `RS_Session_265_AU_494_B_i.csv` | Crop insurance | Farmers insured, state-wise | 24 + Grand Total | 3 |
| `RS_Session_267_AU_513_A_to_C_ii.csv` | Crop insurance | Farmer applications insured, state-wise | 25 + All India | 3 |
| `pm_svanidhi.csv` | PM SVANidhi | Eligible applications, loans sanctioned, loans disbursed, amount disbursed and loans repaid, state-wise, 2020-21 to 2024-25 with totals | 35 + Grand Total | 32 |
| `ab_pmjay.csv` | Ayushman Bharat PM-JAY | Year-wise figures per state, 2018-19 to 2024-25 | 33 | 8 |
| `pmay_g.csv` | PMAY-G | Houses constructed, 2021-22 to 2023-24 and 2024-25, state-wise | 33 + Total | 4 |
| `KPCL_Energy_Generation_July_2026.csv` | Karnataka power generation | Plant-wise installed capacity and generation | about 37 | 4 |

## Notes

- The `RS_Session_*` file names follow the numbering used for Rajya Sabha question answers (session and question number). Confirm the original source and date of each before quoting it in any report.
- `KPCL_Energy_Generation_July_2026.csv` is about electricity generation and has no connection with welfare schemes. It is stored here only because it was supplied with the others; the file is not in clean CSV form (several records run together on one line) and is not used anywhere.
- Some cells contain `NA` where a state had no figure for that period.
- State names follow the official lists, including the merged "Dadra and Nagar Haveli and Daman and Diu".
