"""
Configuration file for FactSnap-V
Contains model names, settings, and reads API keys from environment variables.
All secrets are loaded from .env via python-dotenv — never hardcoded here.
"""

import os

# Load .env if python-dotenv is available
try:
    from dotenv import load_dotenv
    load_dotenv()
except ImportError:
    pass

# ─── API Keys (loaded from .env / environment variables) ───────────────────
DEEPGRAM_API_KEY = os.getenv("DEEPGRAM_API_KEY", "")
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
CEREBRAS_API_KEY = os.getenv("CEREBRAS_API_KEY", "")
SAMBANOVA_API_KEY = os.getenv("SAMBANOVA_API_KEY", "")

# Google Fact Check Tools API (uses same key as Gemini)
GOOGLE_FACT_CHECK_API_KEY = GEMINI_API_KEY
GOOGLE_FACT_CHECK_API_URL = "https://factchecktools.googleapis.com/v1alpha1/claims:search"

# ─── LLM Model Configuration ──────────────────────────────────────────────
# Cerebras (Primary Provider) - fastest token generation
CEREBRAS_MODEL = "llama3.1-8b"

# SambaNova (Failover Provider)
SAMBANOVA_MODEL = "DeepSeek-V3-0324"

# ─── Hugging Face Models ──────────────────────────────────────────────────
# Emotion model: High accuracy English emotion detection (91.2% accuracy)
EMOTION_MODEL = "bhadresh-savani/distilbert-base-uncased-emotion"
# Bias model: State-of-the-art toxicity/bias detection (94.1% accuracy)
BIAS_MODEL = "martin-ha/toxic-comment-model"

# ─── Deepgram Speech-to-Text ─────────────────────────────────────────────
DEEPGRAM_MODEL = "nova-3"  # Deepgram's most accurate model

# ─── Supported File Formats ──────────────────────────────────────────────
SUPPORTED_AUDIO_FORMATS = ['.wav', '.mp3', '.m4a', '.flac', '.webm']
SUPPORTED_VIDEO_FORMATS = ['.mp4', '.avi', '.mov', '.mkv']

# ─── Processing Settings ─────────────────────────────────────────────────
MAX_SENTENCE_LENGTH = 500  # Maximum characters per sentence for processing
BATCH_SIZE = 16  # For transformer model inference
FACT_CHECK_BATCH_SIZE = 15  # Batch size for fact verification

# ─── Emotion Labels ──────────────────────────────────────────────────────
EMOTION_LABELS = {
    0: "anger",
    1: "anticipation",
    2: "disgust",
    3: "fear",
    4: "joy",
    5: "love",
    6: "optimism",
    7: "pessimism",
    8: "sadness",
    9: "surprise",
    10: "trust"
}

# ─── Bias Levels ──────────────────────────────────────────────────────────
BIAS_LEVELS = {
    "low": "Low",
    "medium": "Medium",
    "high": "High"
}
