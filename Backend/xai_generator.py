"""
Explainable AI (XAI) Generator for FactSnap-V
Generates "Why" explanations for analysis results (Emotion, Bias, Fact)
Supports Batch Mode (Auto) and Single Mode (On-Demand) with Shared Caching
"""

import os
import json
import hashlib
import time
from typing import List, Dict, Any, Optional
from langchain_google_genai import ChatGoogleGenerativeAI
from langchain_openai import ChatOpenAI
from langchain_core.messages import SystemMessage, HumanMessage
from config import (
    GEMINI_API_KEY, 
    CEREBRAS_API_KEY, CEREBRAS_MODEL,
    SAMBANOVA_API_KEY, SAMBANOVA_MODEL
)

# Cache file path
CACHE_DIR = "cache"
XAI_CACHE_FILE = os.path.join(CACHE_DIR, "xai_explanations.json")

class XAIGenerator:
    def __init__(self):
        """Initialize XAI Generator with caching"""
        self._ensure_cache_dir()
        self.cache = self._load_cache()
        self.api_key = GEMINI_API_KEY
        
    def _ensure_cache_dir(self):
        if not os.path.exists(CACHE_DIR):
            os.makedirs(CACHE_DIR)
            
    def _load_cache(self) -> Dict[str, Any]:
        if os.path.exists(XAI_CACHE_FILE):
            try:
                with open(XAI_CACHE_FILE, 'r', encoding='utf-8') as f:
                    return json.load(f)
            except Exception as e:
                print(f"Error loading XAI cache: {e}")
                return {}
        return {}
        
    def _save_cache(self):
        try:
            with open(XAI_CACHE_FILE, 'w', encoding='utf-8') as f:
                json.dump(self.cache, f, indent=2)
        except Exception as e:
            print(f"Error saving XAI cache: {e}")

    def _get_cache_key(self, sentence_data: Dict[str, Any]) -> str:
        """
        Generate unique cache key based on content + analysis results
        Key = hash(text + emotion + bias_score + fact_status)
        """
        raw_str = (
            f"{sentence_data.get('text', '')}|"
            f"{sentence_data.get('emotion', {}).get('label', '')}|"
            f"{sentence_data.get('bias', {}).get('score', 0)}|"
            f"{sentence_data.get('fact', {}).get('status', '')}"
        )
        return hashlib.sha256(raw_str.encode()).hexdigest()

    def _call_llm(self, prompt: str) -> Optional[str]:
        """Call LLM with failover logic (Cerebras -> SambaNova -> Gemini)"""
        messages = [
            SystemMessage(content="You are an Explainable AI assistant. Return only valid JSON."),
            HumanMessage(content=prompt)
        ]
        
        # 1. Try Cerebras (Primary)
        if CEREBRAS_API_KEY:
            try:
                llm = ChatOpenAI(
                    model=CEREBRAS_MODEL,
                    openai_api_key=CEREBRAS_API_KEY,
                    openai_api_base="https://api.cerebras.ai/v1",
                    temperature=0.1
                )
                response = llm.invoke(messages)
                return response.content
            except Exception as e:
                print(f"XAI Cerebras failed: {e}")

        # 2. Try SambaNova
        if SAMBANOVA_API_KEY:
            try:
                llm = ChatOpenAI(
                    model=SAMBANOVA_MODEL,
                    openai_api_key=SAMBANOVA_API_KEY,
                    openai_api_base="https://api.sambanova.ai/v1",
                    temperature=0.1
                )
                response = llm.invoke(messages)
                return response.content
            except Exception as e:
                print(f"XAI SambaNova failed: {e}")
        
        # 3. Try Gemini (Last Resort)
        try:
            llm = ChatGoogleGenerativeAI(
                model="gemini-2.0-flash",
                google_api_key=self.api_key,
                temperature=0.1,
                max_output_tokens=2048
            )
            response = llm.invoke(messages)
            return response.content
        except Exception as e:
            print(f"XAI Gemini failed: {e}")
                    
        return None

    def _clean_json_output(self, text: str) -> str:
        """
        Extract JSON object from LLM response, handling markdown and reasoning text.
        """
        if not text:
            return ""
            
        # 1. Try to find JSON block in markdown
        if "```json" in text:
            try:
                start = text.find("```json") + 7
                end = text.find("```", start)
                if end != -1:
                    return text[start:end].strip()
            except:
                pass
                
        # 2. Try to find first { and last }
        try:
            start = text.find("{")
            end = text.rfind("}")
            if start != -1 and end != -1:
                return text[start:end+1]
        except:
            pass
            
        return text.strip()

    def generate_batch_xai(self, sentences_analysis: List[Dict[str, Any]]) -> Dict[int, Dict[str, str]]:
        """
        Generate explanations for multiple sentences (Auto Mode)
        Returns: Dict mapping sentence_index -> explanation object
        """
        results = {}
        uncached_indices = []
        uncached_data = []
        
        # 1. Check Cache
        for idx, item in enumerate(sentences_analysis):
            key = self._get_cache_key(item)
            if key in self.cache:
                results[idx] = self.cache[key]
            else:
                uncached_indices.append(idx)
                uncached_data.append(item)
                
        if not uncached_data:
            return results
            
        print(f"XAI: Generating explanations for {len(uncached_data)} sentences...")
        
        # 2. Build Batch Prompt
        prompt = """You are an Explainable AI assistant.
Your task is to explain WHY the given analysis results were produced.
Do NOT change the results. Do NOT add new facts.
Return explanations for EACH sentence separately.

For each sentence, explain:
1. emotion_why: Why the emotion was detected (1 short sentence)
2. bias_why: Why the bias level/score is assigned (1 short sentence)
3. fact_why: Why the fact status is given (1 short sentence)

Input Data:
"""
        prompt += json.dumps(uncached_data, indent=2)
        
        prompt += """

Output strictly valid JSON check format:
{
  "explanations": [
    {
      "sentence_index": 0,
      "emotion_why": "...",
      "bias_why": "...",
      "fact_why": "..."
    }
  ]
}
"""
        # 3. Call LLM
        response_text = self._call_llm(prompt)
        
        # 4. Parse & Cache
        if response_text:
            try:
                # Clean response
                json_text = self._clean_json_output(response_text)
                data = json.loads(json_text)
                explanations = data.get("explanations", [])
                
                # Map back to results
                for exp in explanations:
                    # Find original index in uncached list
                    rel_idx = exp.get("sentence_index")
                    if rel_idx is not None and 0 <= rel_idx < len(uncached_indices):
                        orig_idx = uncached_indices[rel_idx]
                        analysis_item = uncached_data[rel_idx]
                        
                        explanation_obj = {
                            "emotion_why": exp.get("emotion_why", "N/A"),
                            "bias_why": exp.get("bias_why", "N/A"),
                            "fact_why": exp.get("fact_why", "N/A")
                        }
                        
                        # Cache it
                        key = self._get_cache_key(analysis_item)
                        self.cache[key] = explanation_obj
                        results[orig_idx] = explanation_obj
                        
                self._save_cache()
                
            except Exception as e:
                print(f"XAI Batch processing error: {e}")
        
        return results

    def generate_single_xai(self, sentence_data: Dict[str, Any]) -> Dict[str, str]:
        """
        Generate explanation for a single sentence (On-Demand Mode)
        """
        # 1. Check Cache
        key = self._get_cache_key(sentence_data)
        if key in self.cache:
            return self.cache[key]
            
        # 2. Build Prompt
        prompt = """Explain WHY these analysis results were produced.
1. emotion_why: Why this emotion?
2. bias_why: Why this bias level?
3. fact_why: Why this fact status?

Input:
"""
        prompt += json.dumps(sentence_data, indent=2)
        prompt += """

Return JSON:
{
  "emotion_why": "...",
  "bias_why": "...",
  "fact_why": "..."
}
"""
        # 3. Call LLM
        response_text = self._call_llm(prompt)
        
        # 4. Parse & Cache
        if response_text:
            try:
                # Clean response
                json_text = self._clean_json_output(response_text)
                explanation = json.loads(json_text)
                
                # Cache it
                self.cache[key] = explanation
                self._save_cache()
                return explanation
                
            except Exception as e:
                print(f"XAI Single processing error: {e}")
                print(f"Raw response: {response_text}")
                
        return {"emotion_why": "Error", "bias_why": "Error", "fact_why": "Error"}
