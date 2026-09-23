import sys
sys.path.insert(0, '.')
from app.services.recommendation_service import SCHEME_REGISTRY

print(f"Total schemes in SCHEME_REGISTRY: {len(SCHEME_REGISTRY)}")
state_keywords = ['Karnataka','Telangana','Andhra','Bengal','Maharashtra','Bihar',
    'Rajasthan','Gujarat','Punjab','Tamil','Kerala','Odisha','Madhya','Chhattisgarh',
    'Jharkhand','Assam','Himachal','Uttarakhand','Goa','Haryana','Uttar Pradesh',
    'Shakti','Rythu','YSR','Orunodoi','KALIA','Krishak','Ladli','Gruha','Yuva Nidhi',
    'Chiranjeevi','Amma','Kanyashree','Swasthya']

central = []
state_specific = []
for s in SCHEME_REGISTRY:
    name = s.get('name', '')
    state_val = s.get('state', '')
    is_state = (state_val and state_val != '') or any(k.lower() in name.lower() for k in state_keywords)
    if is_state:
        state_specific.append(s)
    else:
        central.append(s)

print(f"Central schemes: {len(central)}")
print(f"State-specific schemes: {len(state_specific)}")
print()
print("--- CENTRAL SCHEMES ---")
for s in central:
    print(f"  [C] {s.get('name','?')}")
print()
print("--- STATE SCHEMES ---")
for s in state_specific:
    state_tag = s.get('state', 'state-tagged')
    print(f"  [S:{state_tag}] {s.get('name','?')}")
