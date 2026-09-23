import re

with open("frontend/src/pages/StatsDashboard.tsx", "r", encoding="utf-8") as f:
    c = f.read()

# States
states = re.findall(r'state: "([^"]+)"', c)
print(f"States/UTs in ALL_STATE_DATA: {len(states)}")

# Beneficiary arrays
arrs = re.findall(r'beneficiaries: \[([^\]]+)\]', c)
lens = [len(a.split(',')) for a in arrs]
print(f"Beneficiary arrays: {len(arrs)} | min={min(lens)} max={max(lens)}")
bad = [states[i] for i in range(min(len(states), len(lens))) if lens[i] < 7]
print("  Short arrays: " + (", ".join(bad) if bad else "NONE - all 7 values OK"))

# Central schemes
block_start = c.find("schemeNationalData")
block_end   = c.find("budgetUtilData")
block = c[block_start:block_end]
scheme_keys = re.findall(r'"([^"]+)":\s+\[', block)
print(f"\nCentral scheme keys ({len(scheme_keys)}): {scheme_keys}")

# Budget years
budget_block = c[c.find("budgetUtilData"):c.find("schemeGenderData")]
byears = re.findall(r'year: "(\d{4})"', budget_block)
print(f"\nBudget years covered: {sorted(byears)}")

# Gender schemes
gender_block = c[c.find("schemeGenderData"):c.find("ruralUrbanData")]
gschemes = re.findall(r'scheme: "([^"]+)"', gender_block)
print(f"\nGender data ({len(gschemes)} schemes): {gschemes}")

# Rural/urban schemes  
rural_block = c[c.find("ruralUrbanData"):c.find("xaiFeatureImportance")]
rschemes = re.findall(r'scheme: "([^"]+)"', rural_block)
print(f"Rural/Urban data ({len(rschemes)} schemes): {rschemes}")

# XAI features
xai_block = c[c.find("xaiFeatureImportance"):c.find("xaiDecisionFactors")]
xai_feats = re.findall(r'feature: "([^"]+)"', xai_block)
print(f"\nXAI features ({len(xai_feats)}): {xai_feats}")

# XAI decision states
xai_dec = c[c.find("xaiDecisionFactors"):c.find("ABBREVIATIONS")]
xai_states = re.findall(r'stateName: "([^"]+)"', xai_dec)
print(f"XAI decision states ({len(xai_states)}): {xai_states}")

# Abbreviations
abbrevs = re.findall(r'abbr: "([^"]+)"', c)
print(f"\nAbbreviations total: {len(abbrevs)}")

# Top schemes
topschemes = re.findall(r'topScheme: "([^"]+)"', c)
print(f"\nUnique topSchemes per state ({len(set(topschemes))}):")
for s in sorted(set(topschemes)):
    count = topschemes.count(s)
    print(f"  {s} ({count} states)")

print("\n=== FINAL STATUS ===")
print(f"  36 States/UTs: {'YES' if len(arrs) == 36 else 'NO - only ' + str(len(arrs))}")
print(f"  All 7-year data: {'YES' if not bad else 'NO'}")
print(f"  Central schemes: {len(scheme_keys)} (expected 12)")
print(f"  Budget 2020-2026: {'YES' if len(byears) == 7 else 'NO'}")
print(f"  Gender data: {len(gschemes)} schemes")
print(f"  Rural/Urban data: {len(rschemes)} schemes")
print(f"  XAI features: {len(xai_feats)}")
print(f"  XAI states: {len(xai_states)}")
print(f"  Abbreviations: {len(abbrevs)}")
