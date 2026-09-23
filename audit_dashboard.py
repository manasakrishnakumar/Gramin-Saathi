import re

path = r'frontend/src/pages/StatsDashboard.tsx'
with open(path, 'r', encoding='utf-8') as f:
    content = f.read()

# Count states
states = re.findall(r'state: "([^"]+)"', content)
print(f'States/UTs found: {len(states)}')
for i, s in enumerate(states, 1):
    print(f'  {i:2}. {s}')

# Check beneficiary array lengths
arrs = re.findall(r'beneficiaries: \[([^\]]+)\]', content)
lens = [len(a.split(',')) for a in arrs]
print(f'\nBeneficiary arrays: {len(arrs)} total')
print(f'Array lengths: min={min(lens)}, max={max(lens)}')
short = [(states[i], lens[i]) for i in range(min(len(states), len(lens))) if lens[i] < 7]
if short:
    print('  Arrays with fewer than 7 values:')
    for s, l in short:
        print(f'    {s}: {l} values NEEDS UPDATE')
else:
    print('  All arrays have 7 values (2020-2026) - OK')

# Central schemes in schemeNationalData
print('\nCentral schemes tracked in schemeNationalData:')
schemes = re.findall(r'"([A-Za-z0-9\-\s]+)":\s+\[[\d., \n]+\]', content)
for s in schemes:
    s = s.strip()
    if s:
        print(f'  - {s}')

# State-specific top schemes coverage
top_schemes = re.findall(r'topScheme: "([^"]+)"', content)
print(f'\nUnique top schemes per state ({len(set(top_schemes))} unique):')
for s in sorted(set(top_schemes)):
    print(f'  - {s}')

# Budget util check
budget_years = re.findall(r'year: "(\d{4})"', content)
print(f'\nBudget utilization years covered: {sorted(set(budget_years))}')

# Gender data
gender_schemes = re.findall(r'scheme: "([^"]+)", female:', content)
print(f'\nGender data schemes ({len(gender_schemes)}): {gender_schemes}')

# Rural/urban data
rural_schemes = re.findall(r'scheme: "([^"]+)", rural:', content)
print(f'Rural/urban data schemes ({len(rural_schemes)}): {rural_schemes}')

# Abbreviations count
abbrevs = re.findall(r'abbr: "([^"]+)"', content)
print(f'\nAbbreviations defined: {len(abbrevs)}')

print('\n--- COVERAGE SUMMARY ---')
all_india_states = [
    'Andhra Pradesh','Arunachal Pradesh','Assam','Bihar','Chhattisgarh','Goa','Gujarat',
    'Haryana','Himachal Pradesh','Jharkhand','Karnataka','Kerala','Madhya Pradesh',
    'Maharashtra','Manipur','Meghalaya','Mizoram','Nagaland','Odisha','Punjab',
    'Rajasthan','Sikkim','Tamil Nadu','Telangana','Tripura','Uttar Pradesh',
    'Uttarakhand','West Bengal',
    'Andaman & Nicobar','Chandigarh','Dadra & Nagar Haveli','Delhi','Jammu & Kashmir',
    'Ladakh','Lakshadweep','Puducherry'
]
missing = [s for s in all_india_states if not any(s in st or st in s for st in states)]
print(f'Expected: 36 states/UTs | Found: {len(states)}')
if missing:
    print(f'Possibly missing: {missing}')
else:
    print('All major states and UTs are represented!')
