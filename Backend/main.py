"""
Main application module for FactSnap-V
Orchestrates the complete analysis pipeline
"""

import os
import time
import pandas as pd
from datetime import datetime
from typing import Dict, Any
from concurrent.futures import ThreadPoolExecutor

# Import all modules
from input_processor import InputProcessor
from speech_to_text import SpeechToText
from text_preprocessor import TextPreprocessor
from emotion_detector import EmotionDetector
from bias_detector import BiasDetector
from langgraph_fact_verifier import LangGraphFactVerifier
from trust_calculator import calculate_trust_score
from xai_generator import XAIGenerator
from dapace import DAPACE
from domain_detector import DomainDetector


class FactSnapV:
    """
    Main FactSnap-V application class
    Orchestrates the complete analysis pipeline
    """
    
    def __init__(self):
        """
        Initialize all components
        """
        self.input_processor = None
        self.speech_to_text = None
        self.text_preprocessor = None
        self.emotion_detector = None
        self.bias_detector = None
        self.fact_verifier = None
        self.xai_generator = None
        self.domain_detector = None
        
        self._initialize_components()
    
    def _initialize_components(self):
        """
        Initialize all analysis components
        """
        print("Initializing FactSnap-V components...")
        
        try:
            # Initialize input processor
            self.input_processor = InputProcessor()
            print("✓ Input processor initialized")
            
            # Initialize speech-to-text
            self.speech_to_text = SpeechToText()
            print("✓ Speech-to-text initialized")
            
            # Initialize text preprocessor
            self.text_preprocessor = TextPreprocessor()
            print("✓ Text preprocessor initialized")
            
            # Initialize emotion detector
            self.emotion_detector = EmotionDetector()
            print("✓ Emotion detector initialized")
            
            # Initialize bias detector
            self.bias_detector = BiasDetector()
            print("✓ Bias detector initialized")
            
            # Initialize LangGraph fact verifier
            from config import GEMINI_API_KEY
            self.fact_verifier = LangGraphFactVerifier(GEMINI_API_KEY)
            print("✓ LangGraph fact verifier initialized")
            
            # Initialize XAI Generator
            self.xai_generator = XAIGenerator()
            print("✓ XAI Generator initialized")
            
            # Initialize Domain Detector
            self.domain_detector = DomainDetector()
            print("✓ Domain Detector initialized")
            
            print("All components initialized successfully!")
            
        except Exception as e:
            print(f"Error initializing components: {str(e)}")
            raise
    

    def analyze_file(self, file_path: str, extract_claims: bool = True, xai_enabled: bool = False, domain: str = None) -> Dict[str, Any]:
        """
        Analyze an audio/video file
        
        Args:
            file_path (str): Path to the input file
            extract_claims (bool): Whether to extract and fact-check claims
            xai_enabled (bool): Whether to auto-generate XAI explanations
            domain (str): Domain (auto-detect if None). Options: journalism, political, education, corporate, social_media
            
        Returns:
            dict: Complete analysis results
        """
        print(f"Starting analysis of: {file_path}")
        start_time = time.time()
        
        try:
            # Step 1: Process input file
            print("\n--- Step 1: Processing input file ---")
            audio_path = self.input_processor.process_input_file(file_path)
            print(f"Audio extracted to: {audio_path}")
            
            # Step 2: Speech-to-text
            print("\n--- Step 2: Speech-to-text conversion ---")
            transcript = self.speech_to_text.get_clean_transcript(audio_path)
            print(f"Transcript length: {len(transcript)} characters")
            print(f"Transcript preview: {transcript[:200]}...")
            
            # Step 3: Text preprocessing
            print("\n--- Step 3: Text preprocessing ---")
            sentences = self.text_preprocessor.preprocess_transcript(transcript)
            print(f"Extracted {len(sentences)} sentences")
            
            # Module 3: DAPACE - Domain-Aware Pre-Analysis Control Engine
            print("\n--- Module 3: DAPACE (Domain Governance Layer) ---")
            if domain is None:
                print("Auto-detecting domain...")
                detected_domain = self.domain_detector.detect_domain(transcript)
                print(f"Detected domain: {detected_domain}")
            else:
                detected_domain = domain.lower()
                print(f"Using manual domain: {detected_domain}")
            
            # Initialize DAPACE with domain
            dapace =DAPACE(detected_domain)
            print(f"\u2713 DAPACE initialized for '{detected_domain}' domain")
            
            # Step 4-6: Parallel Analysis (Emotion, Bias, and Fact Verification)
            print("\n--- Parallel Analysis: Emotion, Bias, and Fact Verification ---")
            
            with ThreadPoolExecutor(max_workers=3) as executor:
                # Submit Emotion Analysis
                emotion_future = executor.submit(self.emotion_detector.analyze_sentences, sentences)
                
                # Submit Bias Analysis
                bias_future = executor.submit(self.bias_detector.analyze_sentences, sentences)
                
                # Submit Fact Verification (if enabled)
                fact_future = None
                if extract_claims:
                    fact_future = executor.submit(self.fact_verifier.verify_sentences_batch, sentences)
                
                # Merge Results (Wait for completion)
                emotion_results = emotion_future.result()
                emotion_summary = self.emotion_detector.get_emotion_summary(emotion_results)
                
                bias_results = bias_future.result()
                bias_summary = self.bias_detector.get_bias_summary(bias_results)
                
                fact_results = []
                fact_summary = {}
                if fact_future:
                    fact_results = fact_future.result()
                    fact_summary = self.fact_verifier.get_verification_summary(fact_results)
            
            # Module 3: Apply DAPACE Interpretation
            print(f"\n--- Applying DAPACE Domain Interpretation ({detected_domain}) ---")
            
            # Interpret Bias Results
            bias_results_interpreted = []
            for bias_result in bias_results:
                interpreted = dapace.interpret_bias(bias_result.get("bias_score", 0.0))
                # Merge with original result
                bias_results_interpreted.append({**bias_result, **interpreted})
            
            # Interpret Emotion Results
            emotion_results_interpreted = []
            for emotion_result in emotion_results:
                interpreted = dapace.interpret_emotion(
                    emotion_result.get("emotion", "neutral"),
                    emotion_result.get("confidence", 0.0)
                )
                # Merge with original result
                emotion_results_interpreted.append({**emotion_result, **interpreted})
            
            # Interpret Fact Results
            if fact_results:
                # Extract all verification statuses
                all_statuses = []
                for fact_result in fact_results:
                    for claim in fact_result.get("claims", []):
                        all_statuses.append(claim.get("verification_status", "UNKNOWN"))
                
                fact_interpretation = dapace.interpret_fact(all_statuses)
            else:
                fact_interpretation = {"final_fact_status": "NO_CLAIMS", "domain": detected_domain}
            
            print(f"\u2713 Domain interpretation applied to {len(sentences)} sentences")
            
            # Calculate Trust Score (Module 1: Intelligence Core)
            print("\n--- Computing Trust & Credibility Score ---")
            
            # Prepare fact stats for trust calculator
            fact_stats = {}
            if fact_summary and 'sentence_status_distribution' in fact_summary:
                status_dist = fact_summary['sentence_status_distribution']
                fact_stats = {
                    "true": status_dist.get('TRUE', {}).get('count', 0),
                    "false": status_dist.get('FALSE', {}).get('count', 0),
                    "mixed": status_dist.get('MIXED', {}).get('count', 0) + 
                            status_dist.get('MIXED_FALSE', {}).get('count', 0) + 
                            status_dist.get('MIXED_PARTIAL', {}).get('count', 0),
                    "unverifiable": status_dist.get('UNVERIFIABLE', {}).get('count', 0),
                    "no_claims": status_dist.get('NO_CLAIMS', {}).get('count', 0)
                }
            
            # Prepare bias stats
            bias_stats = {
                "average_bias_score": bias_summary.get('average_bias_score', 0.0) if bias_summary else 0.0
            }
            
            # Prepare emotion stats
            emotion_stats = {
                "dominant_emotion": "neutral",
                "average_confidence": 0.5
            }
            if emotion_summary and 'emotion_distribution' in emotion_summary:
                # Find dominant emotion (most frequent)
                emotion_dist = emotion_summary['emotion_distribution']
                if emotion_dist:
                    dominant = max(emotion_dist.items(), key=lambda x: x[1]['count'])
                    emotion_stats["dominant_emotion"] = dominant[0]
                emotion_stats["average_confidence"] = emotion_summary.get('average_confidence', 0.5)
            
            # Compute trust score
            trust_analysis = calculate_trust_score(fact_stats, bias_stats, emotion_stats)
            print(f"Trust Score: {trust_analysis['trust_score']}% ({trust_analysis['trust_label']})")
            
            # Compute trust score
            trust_analysis = calculate_trust_score(fact_stats, bias_stats, emotion_stats)
            print(f"Trust Score: {trust_analysis['trust_score']}% ({trust_analysis['trust_label']})")
            
            # Explainable AI Layer (Module 2) - Auto Batch Generation
            xai_results = {}
            if xai_enabled:
                print("\n--- Generating XAI Explanations (Auto Mode) ---")
                try:
                    # Prepare data for XAI
                    sentences_for_xai = []
                    for i, sent in enumerate(sentences):
                        sentences_for_xai.append({
                            "text": sent,
                            "emotion": emotion_results[i] if i < len(emotion_results) else {},
                            "bias": bias_results[i] if i < len(bias_results) else {},
                            "fact": fact_results[i] if i < len(fact_results) else {}
                        })
                    
                    xai_results = self.xai_generator.generate_batch_xai(sentences_for_xai)
                    print(f"✓ Generated explanations for {len(xai_results)} sentences")
                except Exception as e:
                    print(f"Error generating batch XAI: {e}")
            
            # Combine results
            analysis_time = time.time() - start_time
            
            results = {
                'file_info': {
                    'file_path': file_path,
                    'audio_path': audio_path,
                    'analysis_time': analysis_time,
                    'timestamp': datetime.now().isoformat()
                },
                'transcript': {
                    'text': transcript,
                    'sentences': sentences,
                    'sentence_count': len(sentences),
                    'character_count': len(transcript),
                    'word_count': len(transcript.split())
                },
                'domain_analysis': {
                    'domain': detected_domain,
                    'is_auto_detected': domain is None,
                    'policy': dapace.get_domain_info()['policy']
                },
                'emotion_analysis': {
                    'results': emotion_results_interpreted,  # DAPACE-interpreted
                    'raw_results': emotion_results,  # Keep raw for reference
                    'summary': emotion_summary
                },
                'bias_analysis': {
                    'results': bias_results_interpreted,  # DAPACE-interpreted
                    'raw_results': bias_results,  # Keep raw for reference
                    'summary': bias_summary
                },
                'fact_verification': {
                    'results': fact_results,
                    'summary': fact_summary,
                    'claims_extracted': len(fact_results) if fact_results else 0,
                    'domain_interpretation': fact_interpretation  # DAPACE interpretation
                },
                'trust_analysis': trust_analysis,
                'xai_analysis': xai_results,
                'xai_enabled': xai_enabled
            }
            
            print(f"\n✓ Analysis completed in {analysis_time:.2f} seconds")
            return results
            
        except Exception as e:
            print(f"Error during analysis: {str(e)}")
            raise
        
        finally:
            # Cleanup temporary files
            if self.input_processor:
                self.input_processor.cleanup()
    
    def create_detailed_dataframe(self, results):
        """
        Create a detailed DataFrame with all analysis results
        
        Args:
            results (dict): Analysis results from analyze_file()
            
        Returns:
            pd.DataFrame: Detailed results DataFrame
        """
        sentences = results['transcript']['sentences']
        emotion_results = results['emotion_analysis']['results']
        bias_results = results['bias_analysis']['results']
        
        # Create base DataFrame
        data = []
        
        for i, sentence in enumerate(sentences):
            row = {
                'sentence_id': i + 1,
                'text': sentence,
                'character_count': len(sentence),
                'word_count': len(sentence.split())
            }
            
            # Add emotion data
            if i < len(emotion_results):
                emotion = emotion_results[i]
                row.update({
                    'emotion': emotion['emotion'],
                    'emotion_confidence': emotion['confidence']
                })
            else:
                row.update({
                    'emotion': 'unknown',
                    'emotion_confidence': 0.0
                })
            
            # Add bias data
            if i < len(bias_results):
                bias = bias_results[i]
                row.update({
                    'bias_level': bias['bias_level'],
                    'bias_score': bias['bias_score'],
                    'bias_confidence': bias['confidence']
                })
            else:
                row.update({
                    'bias_level': 'Low',
                    'bias_score': 0.0,
                    'bias_confidence': 0.0
                })
            
            # Add fact verification data (if available)
            fact_result = None
            if results['fact_verification']['results'] and i < len(results['fact_verification']['results']):
                fact_result = results['fact_verification']['results'][i]
            
            if fact_result:
                row.update({
                    'fact_status': fact_result['overall_status'],
                    'fact_confidence': fact_result['confidence'],
                    'fact_claims_count': fact_result['claims_count'],
                    'fact_summary': fact_result['summary']
                })
            else:
                row.update({
                    'fact_status': 'Not Checked',
                    'fact_confidence': 0.0,
                    'fact_claims_count': 0,
                    'fact_summary': 'N/A'
                })
            
            data.append(row)
        
        return pd.DataFrame(data)
    
    def export_results(self, results, output_dir="output", filename_prefix="factsnap"):
        """
        Export results in multiple formats
        
        Args:
            results (dict): Analysis results
            output_dir (str): Output directory
            filename_prefix (str): Prefix for output files
            
        Returns:
            dict: Paths to exported files
        """
        # Create output directory
        os.makedirs(output_dir, exist_ok=True)
        
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        base_filename = f"{filename_prefix}_{timestamp}"
        
        exported_files = {}
        
        try:
            # Export detailed DataFrame as CSV
            df = self.create_detailed_dataframe(results)
            csv_path = os.path.join(output_dir, f"{base_filename}_detailed.csv")
            df.to_csv(csv_path, index=False)
            exported_files['csv'] = csv_path
            
            # Export summary as JSON
            import json
            summary_data = {
                'file_info': results['file_info'],
                'summary': {
                    'transcript_summary': {
                        'sentence_count': results['transcript']['sentence_count'],
                        'character_count': results['transcript']['character_count'],
                        'word_count': results['transcript']['word_count']
                    },
                    'emotion_summary': results['emotion_analysis']['summary'],
                    'bias_summary': results['bias_analysis']['summary'],
                    'fact_summary': results['fact_verification']['summary']
                }
            }
            
            json_path = os.path.join(output_dir, f"{base_filename}_summary.json")
            with open(json_path, 'w', encoding='utf-8') as f:
                json.dump(summary_data, f, indent=2, ensure_ascii=False)
            exported_files['json'] = json_path
            
            # Export transcript as text file
            txt_path = os.path.join(output_dir, f"{base_filename}_transcript.txt")
            with open(txt_path, 'w', encoding='utf-8') as f:
                f.write(f"FactSnap-V Analysis Results\n")
                f.write(f"Generated: {results['file_info']['timestamp']}\n")
                f.write(f"Source: {results['file_info']['file_path']}\n")
                f.write(f"Analysis Time: {results['file_info']['analysis_time']:.2f} seconds\n\n")
                f.write("TRANSCRIPT:\n")
                f.write("=" * 50 + "\n")
                f.write(results['transcript']['text'])
            exported_files['txt'] = txt_path
            
            print(f"\nResults exported to:")
            for file_type, file_path in exported_files.items():
                print(f"  {file_type.upper()}: {file_path}")
            
            return exported_files
            
        except Exception as e:
            print(f"Error exporting results: {str(e)}")
            return {}


def main():
    """
    Main function for command-line usage
    """
    import sys
    
    if len(sys.argv) < 2:
        print("Usage: python main.py <audio_or_video_file>")
        print("Example: python main.py sample.mp3")
        return
    
    file_path = sys.argv[1]
    
    if not os.path.exists(file_path):
        print(f"Error: File not found: {file_path}")
        return
    
    try:
        # Initialize FactSnap-V
        app = FactSnapV()
        
        # Analyze file
        results = app.analyze_file(file_path)
        
        # Export results
        exported_files = app.export_results(results)
        
        # Print summary
        print("\n" + "="*60)
        print("ANALYSIS SUMMARY")
        print("="*60)
        
        # Emotion summary
        emotion_summary = results['emotion_analysis']['summary']
        if emotion_summary:
            print(f"\nEMOTION ANALYSIS:")
            print(f"  Total sentences: {emotion_summary['total_sentences']}")
            print(f"  Average confidence: {emotion_summary['average_confidence']:.3f}")
            for emotion, data in emotion_summary['emotion_distribution'].items():
                print(f"  {emotion.capitalize()}: {data['count']} ({data['percentage']:.1f}%)")
        
        # Bias summary
        bias_summary = results['bias_analysis']['summary']
        if bias_summary:
            print(f"\nBIAS ANALYSIS:")
            print(f"  Total sentences: {bias_summary['total_sentences']}")
            print(f"  Average bias score: {bias_summary['average_bias_score']:.3f}")
            for level, data in bias_summary['bias_distribution'].items():
                print(f"  {level} bias: {data['count']} ({data['percentage']:.1f}%)")
        
        # Fact verification summary
        fact_summary = results['fact_verification']['summary']
        if fact_summary:
            print(f"\nFACT VERIFICATION:")
            print(f"  Total claims: {fact_summary['total_claims']}")
            print(f"  Source coverage: {fact_summary['source_coverage']:.1f}%")
            for status, data in fact_summary['verification_distribution'].items():
                print(f"  {status}: {data['count']} ({data['percentage']:.1f}%)")
        
        print(f"\nAnalysis completed! Check the output files for detailed results.")
        
    except Exception as e:
        print(f"Error: {str(e)}")


if __name__ == "__main__":
    main()
