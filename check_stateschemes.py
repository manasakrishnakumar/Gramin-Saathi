import json, os, re

# === CHECK 1: Seed Schemes (RAG knowledge base) ===
print("=== RAG Knowledge Base (seed_schemes.json) ===")
with open('backend/data/seed_schemes.json', 'r', encoding='utf-8') as f:
    seed = json.load(f)
items = seed if isinstance(seed, list) else seed.get('schemes', [])
central = [s for s in items if not any(state in s.get('name','') for state in
    ['Karnataka','Telangana','Andhra','Bengal','Maharashtra','Bihar','Rajasthan',
     'Gujarat','Punjab','Tamil','Kerala','Odisha','Madhya','Chhattisgarh',
     'Jharkhand','Assam','Himachal','Uttarakhand','Goa','Haryana','UP','Uttar'])]
state_specific = [s for s in items if s not in central]
print(f"Total: {len(items)} | Central: {len(central)} | State-specific: {len(state_specific)}")
print("\nState-specific schemes in RAG:")
for s in state_specific:
    print(f"  - {s.get('name','?')[:75]}")

# === CHECK 2: Eligibility Endpoint Scheme List ===
print("\n=== Eligibility System Scheme List ===")
with open('backend/app/api/v1/endpoints/eligibility.py', 'r', encoding='utf-8') as f:
    ep = f.read()

# Find all scheme names in the eligibility file
scheme_names = re.findall(r'"name"\s*:\s*"([^"]+)"', ep)
if not scheme_names:
    scheme_names = re.findall(r"'name'\s*:\s*'([^']+)'", ep)
print(f"Schemes defined in eligibility endpoint: {len(scheme_names)}")
for s in scheme_names:
    print(f"  - {s[:75]}")

# === CHECK 3: Any other scheme data files ===
print("\n=== Other scheme data files ===")
for root, dirs, files in os.walk('backend/data'):
    for fn in files:
        fp = os.path.join(root, fn)
        size = os.path.getsize(fp)
        print(f"  {fp} ({size} bytes)")
