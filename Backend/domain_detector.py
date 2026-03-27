"""
Domain Detector - Auto-detect domain from transcript using LLM
"""

from langchain_openai import ChatOpenAI
from langchain_core.messages import SystemMessage, HumanMessage
from domain_policy import AVAILABLE_DOMAINS
from config import CEREBRAS_API_KEY, CEREBRAS_MODEL


class DomainDetector:
    def __init__(self):
        """Initialize domain detector with Cerebras LLM"""
        self.llm = ChatOpenAI(
            model=CEREBRAS_MODEL,
            openai_api_key=CEREBRAS_API_KEY,
            openai_api_base="https://api.cerebras.ai/v1",
            temperature=0.1,
            max_tokens=50
        )
    
    def detect_domain(self, transcript: str) -> str:
        """
        Auto-detect domain from transcript
        
        Args:
            transcript: Full transcript text
            
        Returns:
            Domain name (journalism, political, education, corporate, social_media)
        """
        prompt = f"""Classify the following transcript into ONE domain:
- journalism
- political
- education
- corporate
- social_media

Transcript:
\"\"\"{transcript[:1000]}\"\"\"

Return ONLY the domain name (one word), nothing else."""

        try:
            messages = [
                SystemMessage(content="You are a domain classification expert. Return only the domain name."),
                HumanMessage(content=prompt)
            ]
            
            response = self.llm.invoke(messages)
            domain = response.content.strip().lower()
            
            # Validate domain
            if domain in AVAILABLE_DOMAINS:
                return domain
            
            # Map alternatives
            if "polit" in domain:
                return "political"
            if "journal" in domain or "news" in domain:
                return "journalism"
            if "educat" in domain or "academic" in domain:
                return "education"
            if "corporate" in domain or "business" in domain:
                return "corporate"
            if "social" in domain:
                return "social_media"
            
            # Default fallback
            return "journalism"
            
        except Exception as e:
            print(f"Domain detection failed: {e}")
            return "journalism"  # Safe default
