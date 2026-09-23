import sys
sys.path.insert(0, '.')

from app.services.recommendation_service import recommendation_service
from app.services.eligibility_service import eligibility_service

# Get all schemes from recommendation service
rec_schemes = getattr(recommendation_service, 'schemes', [])
elig_schemes = getattr(eligibility_service, 'schemes', [])

print(f"Recommendation service schemes: {len(rec_schemes)}")
print(f"Eligibility service schemes:    {len(elig_schemes)}")

# Use whichever has data
schemes = rec_schemes or elig_schemes
print(f"\nAll {len(schemes)} schemes in registry:")
state_schemes = []
central_schemes = []
state_keywords = ['Karnataka','Telangana','Andhra','Bengal','Maharashtra','Bihar',
    'Rajasthan','Gujarat','Punjab','Tamil','Kerala','Odisha','Madhya','Chhattisgarh',
    'Jharkhand','Assam','Himachal','Uttarakhand','Goa','Haryana','Uttar Pradesh',
    'Kanyashree','Rythu','YSR','Orunodoi','KALIA','Krishak','Ladli','Chiranjeevi',
    'Mukhyamantri','Gruha','Shakti','Yuva Nidhi','Anna Bhagya','Swasthya','Dayanand',
    'Sahara','Ashirwad','Atta Dal','Amma Vodi','Vatsalya']

for s in schemes:
    name = str(s.get('name', s.get('id', '?')))
    is_state = any(kw.lower() in name.lower() for kw in state_keywords)
    if is_state:
        state_schemes.append(name)
    else:
        central_schemes.append(name)

print(f"\nCentral schemes: {len(central_schemes)}")
for n in central_schemes:
    print(f"  [CENTRAL] {n[:80]}")

print(f"\nState-specific schemes: {len(state_schemes)}")
for n in state_schemes:
    print(f"  [STATE]   {n[:80]}")
