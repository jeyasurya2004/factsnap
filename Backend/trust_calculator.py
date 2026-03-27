"""
Trust & Credibility Scoring Engine for FactSnap-V
Computes data-driven trust scores based on factual evidence, bias neutrality, and emotional stability
"""

from typing import Dict, Any, Tuple


# Emotion stability weights (industry-standard mapping)
EMOTION_STABILITY_MAP = {
    "neutral": 1.0,
    "joy": 0.9,
    "optimism": 0.85,
    "trust": 0.95,
    "anticipation": 0.8,
    "love": 0.85,
    "sadness": 0.6,
    "fear": 0.4,
    "anger": 0.3,
    "disgust": 0.4,
    "pessimism": 0.5,
    "surprise": 0.7
}


def calculate_fact_score(true_count: int, false_count: int, mixed_count: int, 
                         unverifiable_count: int, no_claims_count: int) -> Tuple[float, Dict[str, Any]]:
    """
    Calculate fact-based trust score from claim verification results
    
    Args:
        true_count: Number of verified true claims
        false_count: Number of verified false claims
        mixed_count: Number of partially true claims
        unverifiable_count: Number of unverifiable claims
        no_claims_count: Number of sentences with no factual claims
        
    Returns:
        Tuple of (normalized_score, details_dict)
    """
    total_claims = true_count + false_count + mixed_count + unverifiable_count + no_claims_count
    
    if total_claims == 0:
        return 0.5, {"raw_score": 0, "normalized_score": 0.5, "total_claims": 0}
    
    # Weighted scoring: TRUE=+1.0, MIXED=+0.5, FALSE=-1.0, others=0
    raw_score = (1.0 * true_count + 0.5 * mixed_count - 1.0 * false_count) / total_claims
    
    # Normalize to 0-1 range
    normalized_score = (raw_score + 1) / 2
    
    return normalized_score, {
        "raw_score": round(raw_score, 3),
        "normalized_score": round(normalized_score, 3),
        "total_claims": total_claims,
        "true_count": true_count,
        "false_count": false_count,
        "mixed_count": mixed_count
    }


def calculate_bias_score(avg_bias_score: float) -> Tuple[float, Dict[str, Any]]:
    """
    Calculate bias-based trust score
    
    Args:
        avg_bias_score: Average bias score (0-1, where 1 is highly biased)
        
    Returns:
        Tuple of (bias_trust_score, details_dict)
    """
    # Invert bias score: low bias = high trust
    bias_trust_score = 1.0 - avg_bias_score
    
    return bias_trust_score, {
        "avg_bias": round(avg_bias_score, 3),
        "trust_contribution": round(bias_trust_score, 3)
    }


def calculate_emotion_score(dominant_emotion: str, avg_confidence: float) -> Tuple[float, Dict[str, Any]]:
    """
    Calculate emotion stability-based trust score
    
    Args:
        dominant_emotion: Most frequent emotion type
        avg_confidence: Average confidence of emotion predictions
        
    Returns:
        Tuple of (emotion_trust_score, details_dict)
    """
    # Get stability weight for dominant emotion
    stability_weight = EMOTION_STABILITY_MAP.get(dominant_emotion.lower(), 0.5)
    
    # Confidence-weighted emotion score
    emotion_score = stability_weight * avg_confidence
    
    return emotion_score, {
        "dominant_emotion": dominant_emotion,
        "stability_weight": round(stability_weight, 3),
        "avg_confidence": round(avg_confidence, 3),
        "weighted_score": round(emotion_score, 3)
    }


def get_trust_label(trust_score: float) -> str:
    """
    Convert numerical trust score to categorical label
    
    Args:
        trust_score: Trust score (0-100)
        
    Returns:
        Reliability label
    """
    if trust_score >= 80:
        return "Highly Reliable"
    elif trust_score >= 60:
        return "Mostly Reliable"
    elif trust_score >= 40:
        return "Moderate Risk"
    else:
        return "High Risk"


def calculate_trust_score(
    fact_stats: Dict[str, int],
    bias_stats: Dict[str, float],
    emotion_stats: Dict[str, Any]
) -> Dict[str, Any]:
    """
    Calculate comprehensive trust score from all analysis components
    
    Args:
        fact_stats: Dictionary with keys: true, false, mixed, unverifiable, no_claims
        bias_stats: Dictionary with key: average_bias_score
        emotion_stats: Dictionary with keys: dominant_emotion, average_confidence
        
    Returns:
        Complete trust analysis dictionary
    """
    # Component weights (research-justified)
    FACT_WEIGHT = 0.5   # Evidence is most important
    BIAS_WEIGHT = 0.3   # Bias significantly affects credibility
    EMOTION_WEIGHT = 0.2  # Emotion affects tone/stability
    
    # Calculate component scores
    fact_score, fact_details = calculate_fact_score(
        fact_stats.get("true", 0),
        fact_stats.get("false", 0),
        fact_stats.get("mixed", 0),
        fact_stats.get("unverifiable", 0),
        fact_stats.get("no_claims", 0)
    )
    
    bias_score, bias_details = calculate_bias_score(
        bias_stats.get("average_bias_score", 0.0)
    )
    
    emotion_score, emotion_details = calculate_emotion_score(
        emotion_stats.get("dominant_emotion", "neutral"),
        emotion_stats.get("average_confidence", 0.5)
    )
    
    # Weighted final score
    final_trust_score = (
        FACT_WEIGHT * fact_score +
        BIAS_WEIGHT * bias_score +
        EMOTION_WEIGHT * emotion_score
    )
    
    # Convert to percentage
    trust_percentage = round(final_trust_score * 100, 2)
    
    # Get categorical label
    label = get_trust_label(trust_percentage)
    
    return {
        "trust_score": trust_percentage,
        "trust_label": label,
        "components": {
            "fact_evidence": {
                "score": round(fact_score, 3),
                "weight": FACT_WEIGHT,
                "contribution": round(fact_score * FACT_WEIGHT * 100, 2),
                "details": fact_details
            },
            "bias_neutrality": {
                "score": round(bias_score, 3),
                "weight": BIAS_WEIGHT,
                "contribution": round(bias_score * BIAS_WEIGHT * 100, 2),
                "details": bias_details
            },
            "emotion_stability": {
                "score": round(emotion_score, 3),
                "weight": EMOTION_WEIGHT,
                "contribution": round(emotion_score * EMOTION_WEIGHT * 100, 2),
                "details": emotion_details
            }
        },
        "formula": f"{FACT_WEIGHT}×Fact + {BIAS_WEIGHT}×Bias + {EMOTION_WEIGHT}×Emotion"
    }


# Test function for development
if __name__ == "__main__":
    # Example usage with sample data
    fact_stats_sample = {
        "true": 10,
        "false": 2,
        "mixed": 3,
        "unverifiable": 5,
        "no_claims": 20
    }
    
    bias_stats_sample = {
        "average_bias_score": 0.001
    }
    
    emotion_stats_sample = {
        "dominant_emotion": "joy",
        "average_confidence": 0.919
    }
    
    result = calculate_trust_score(fact_stats_sample, bias_stats_sample, emotion_stats_sample)
    
    print("Trust Analysis Result:")
    print(f"Trust Score: {result['trust_score']}%")
    print(f"Label: {result['trust_label']}")
    print(f"\nBreakdown:")
    for component, data in result['components'].items():
        print(f"  {component}: {data['contribution']}% (weight: {data['weight']})")
