"""
DAPACE - Domain-Aware Pre-Analysis Control Engine
Interprets raw analysis outputs using domain-specific policies
"""

from typing import Dict, Any, List
from domain_policy import DOMAIN_POLICY, EMOTION_BASE_STABILITY


class DAPACE:
    def __init__(self, domain: str):
        """
        Initialize DAPACE with domain-specific policy
        
        Args:
            domain: Domain name (journalism, political, education, corporate, social_media)
        """
        if domain not in DOMAIN_POLICY:
            raise ValueError(f"Unknown domain: {domain}. Available: {list(DOMAIN_POLICY.keys())}")
        
        self.domain = domain
        self.policy = DOMAIN_POLICY[domain]
    
    def interpret_bias(self, raw_bias_score: float) -> Dict[str, Any]:
        """
        Interpret raw bias score using domain-specific thresholds
        
        Args:
            raw_bias_score: Raw bias score from ML model (0.0-1.0)
            
        Returns:
            dict with bias_score, bias_level, domain
        """
        thresholds = self.policy["bias"]
        
        if raw_bias_score < thresholds["low"]:
            level = "Low"
        elif raw_bias_score < thresholds["medium"]:
            level = "Medium"
        else:
            level = "High"
        
        return {
            "bias_score": raw_bias_score,
            "bias_level": level,
            "domain": self.domain,
            "threshold_low": thresholds["low"],
            "threshold_medium": thresholds["medium"]
        }
    
    def interpret_emotion(self, emotion: str, confidence: float) -> Dict[str, Any]:
        """
        Interpret emotion with domain-specific scaling
        
        Args:
            emotion: Detected emotion label
            confidence: Confidence score (0.0-1.0)
            
        Returns:
            dict with emotion, confidence, stability_score, volatility, domain
        """
        # Get base stability (default 0.5 if emotion not in map)
        base_stability = EMOTION_BASE_STABILITY.get(emotion.lower(), 0.5)
        
        # Apply domain-specific scaling
        scale = self.policy["emotion_scale"]
        stability_score = base_stability * confidence * scale
        
        # Determine volatility (high-arousal negative emotions with high confidence)
        volatility = emotion.lower() in ["anger", "fear", "disgust"] and confidence > 0.7
        
        return {
            "emotion": emotion,
            "confidence": confidence,
            "stability_score": round(stability_score, 3),
            "volatility": volatility,
            "domain": self.domain,
            "emotion_scale": scale
        }
    
    def interpret_fact(self, statuses: List[str]) -> Dict[str, Any]:
        """
        Interpret fact verification statuses using domain-specific rules
        
        Args:
            statuses: List of verification statuses from claims
            
        Returns:
            dict with final_fact_status, domain, interpretation
        """
        if not statuses:
            return {
                "final_fact_status": "NO_CLAIMS",
                "domain": self.domain,
                "total_claims": 0
            }
        
        rules = self.policy["fact"]
        
        # Normalize statuses to uppercase
        statuses = [s.upper() for s in statuses]
        
        # Apply domain rules
        if any(s in rules["reject"] for s in statuses):
            final_status = "REJECTED"
        elif any(s in rules["review"] for s in statuses):
            final_status = "NEEDS_REVIEW"
        elif all(s in rules["accept"] for s in statuses):
            final_status = "ACCEPTED"
        else:
            final_status = "NEEDS_REVIEW"
        
        return {
            "final_fact_status": final_status,
            "domain": self.domain,
            "total_claims": len(statuses),
            "status_breakdown": {
                "accepted": sum(1 for s in statuses if s in rules["accept"]),
                "review_needed": sum(1 for s in statuses if s in rules["review"]),
                "rejected": sum(1 for s in statuses if s in rules["reject"])
            }
        }
    
    def get_domain_info(self) -> Dict[str, Any]:
        """Return current domain configuration"""
        return {
            "domain": self.domain,
            "policy": self.policy
        }
