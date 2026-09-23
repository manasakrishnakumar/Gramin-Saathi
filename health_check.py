import os, sys
sys.path.insert(0, 'backend')

from dotenv import load_dotenv
load_dotenv('backend/.env')

# === CHECK 1: PINECONE ===
print("=" * 50)
print("CHECK 1: PINECONE VECTOR STORE")
print("=" * 50)
try:
    from pinecone import Pinecone
    pc = Pinecone(api_key=os.getenv('PINECONE_API_KEY'))
    idx_name = os.getenv('PINECONE_INDEX_NAME', 'gramin-saathi')
    idx = pc.Index(idx_name)
    stats = idx.describe_index_stats()
    total = stats.get('total_vector_count', 0)
    print(f"  Index: {idx_name}")
    print(f"  Vector count: {total}")
    if total > 0:
        print(f"  STATUS: OK - Pinecone is seeded with {total} vectors")
    else:
        print("  STATUS: EMPTY - needs seeding!")
except Exception as e:
    print(f"  ERROR: {e}")

# === CHECK 2: TTS ===
print()
print("=" * 50)
print("CHECK 2: TTS (sarvam_tts.py)")
print("=" * 50)
try:
    with open('backend/sarvam_services/sarvam_tts.py', 'r', encoding='utf-8') as f:
        tts = f.read()
    # Known bug: base64 decode issue or audio_chunks handling
    if 'audio_chunks' in tts:
        print("  audio_chunks handling: PRESENT")
    if 'base64' in tts:
        print("  base64 decode: PRESENT")
    # Check for common bug - missing await or wrong key
    if 'audios' in tts:
        print("  Uses 'audios' key from response")
    if 'audio' in tts and '"audio"' in tts:
        print("  Uses 'audio' key from response")
    # Print the core response parsing section
    import re
    chunks = re.findall(r'(response|result|data)\s*[\.\[].{0,100}', tts)
    print("  Response parsing snippets:")
    for c in chunks[:5]:
        print(f"    {c[:80]}")
    print("  Full TTS check: see file directly")
except Exception as e:
    print(f"  ERROR reading TTS file: {e}")

# === CHECK 3: ML Models in Chat UI ===
print()
print("=" * 50)
print("CHECK 3: ML MODELS CONNECTED TO CHAT UI")
print("=" * 50)
try:
    with open('backend/app/services/rag_service.py', 'r', encoding='utf-8') as f:
        rag = f.read()
    
    ml_checks = {
        'Language Detector (ML)': 'language' in rag.lower() and 'detect' in rag.lower(),
        'Intent Classifier':      'intent' in rag.lower(),
        'Cross-Encoder Reranker': 'cross' in rag.lower() or 'rerank' in rag.lower() or 'ce_score' in rag,
        'Groundedness Classifier':'groundedness' in rag.lower() or 'groundedness' in rag,
        'BM25 Retriever':         'bm25' in rag.lower(),
        'Hybrid RAG Pipeline':    'hybrid' in rag.lower() or 'dense' in rag.lower(),
    }
    for model, present in ml_checks.items():
        status = "CONNECTED" if present else "MISSING"
        print(f"  {model}: {status}")
    
    # Check if chat endpoint calls rag_service
    with open('backend/app/api/v1/endpoints/rag.py', 'r', encoding='utf-8') as f:
        rag_ep = f.read()
    print()
    print("  RAG endpoint imports rag_service:", 'rag_service' in rag_ep or 'RAGService' in rag_ep)
    
    # Check frontend calls the rag stream endpoint
    with open('frontend/src/pages/ChatPage.tsx', 'r', encoding='utf-8') as f:
        chat = f.read()
    print("  ChatPage calls /api/v1/rag/stream:", '/api/v1/rag/stream' in chat)
    print("  ChatPage calls /api/v1/rag:", '/api/v1/rag' in chat)

except Exception as e:
    print(f"  ERROR: {e}")

print()
print("=" * 50)
print("SUMMARY")
print("=" * 50)
