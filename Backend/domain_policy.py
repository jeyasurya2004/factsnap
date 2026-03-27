"""
Domain-Specific Policy Configuration for DAPACE
Defines sensitivity rules for bias, emotion, and fact interpretation across domains
"""

# Domain-specific policy rules
DOMAIN_POLICY = {
    "journalism": {
        "bias": {"low": 0.20, "medium": 0.50},
        "emotion_scale": 0.8,
        "fact": {
            "accept": ["TRUE"],
            "review": ["MIXED", "UNVERIFIABLE"],
            "reject": ["FALSE"]
        }
    },
    
    "political": {
        "bias": {"low": 0.15, "medium": 0.40},
        "emotion_scale": 0.7,
        "fact": {
            "accept": ["TRUE"],
            "review": ["MIXED", "UNVERIFIABLE"],
            "reject": ["FALSE"]
        }
    },
    
    "education": {
        "bias": {"low": 0.35, "medium": 0.70},
        "emotion_scale": 1.0,
        "fact": {
            "accept": ["TRUE", "PARTIALLY_TRUE"],
            "review": ["UNVERIFIABLE"],
            "reject": ["FALSE"]
        }
    },
    
    "corporate": {
        "bias": {"low": 0.30, "medium": 0.60},
        "emotion_scale": 0.9,
        "fact": {
            "accept": ["TRUE"],
            "review": ["MIXED"],
            "reject": ["FALSE", "UNVERIFIABLE"]
        }
    },
    
    "social_media": {
        "bias": {"low": 0.45, "medium": 0.75},
        "emotion_scale": 0.6,
        "fact": {
            "accept": ["TRUE", "MIXED"],
            "review": ["UNVERIFIABLE"],
            "reject": ["FALSE"]
        }
    }
}

# Emotion base stability scores (domain-agnostic)
EMOTION_BASE_STABILITY = {
    "neutral": 1.0,
    "joy": 0.9,
    "sadness": 0.6,
    "fear": 0.4,
    "anger": 0.3,
    "anticipation": 0.8,
    "disgust": 0.4,
    "love": 0.8,
    "optimism": 0.85,
    "pessimism": 0.5,
    "surprise": 0.6,
    "trust": 0.9
}

# Available domains list
AVAILABLE_DOMAINS = list(DOMAIN_POLICY.keys())
