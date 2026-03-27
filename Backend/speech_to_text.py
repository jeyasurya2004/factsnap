"""
Speech-to-text module for FactSnap-V
Uses Deepgram Nova-3 API for cloud-based speech-to-text conversion
"""

import os
import json
import warnings
from pathlib import Path

# Load .env if python-dotenv is available
try:
    from dotenv import load_dotenv
    load_dotenv()
except ImportError:
    pass

warnings.filterwarnings("ignore")


class SpeechToText:
    """
    Speech-to-text conversion using Deepgram Nova-3 API.
    Drop-in replacement for the previous faster-whisper implementation.
    """

    def __init__(self, model_name=None):
        self.model_name = model_name or os.getenv("DEEPGRAM_MODEL", "nova-3")
        self.api_key = os.getenv("DEEPGRAM_API_KEY")
        if not self.api_key:
            raise ValueError(
                "DEEPGRAM_API_KEY environment variable is not set. "
                "Please set it in Backend/.env or your system environment."
            )
        self._client = None
        self._init_client()

    def _init_client(self):
        """Initialize the Deepgram SDK client."""
        try:
            from deepgram import DeepgramClient
            self._client = DeepgramClient(api_key=self.api_key)
            print(f"✓ Deepgram client initialized (model: {self.model_name})")
        except ImportError:
            raise ImportError(
                "deepgram-sdk is not installed. Run: pip install deepgram-sdk"
            )
        except Exception as e:
            raise Exception(f"Error initializing Deepgram client: {e}")

    def transcribe(self, audio_path, language=None):
        """
        Transcribe an audio file using Deepgram Nova-3 API.

        Args:
            audio_path (str): Path to the audio file
            language (str): Language code (optional, auto-detect if None)

        Returns:
            dict: Transcription result containing text and segments
                  (same interface as the previous Whisper implementation)
        """
        if not self._client:
            self._init_client()

        try:
            from deepgram import FileSource, PrerecordedOptions

            print(f"Transcribing via Deepgram: {audio_path}")

            # Read the audio file
            audio_file = Path(audio_path)
            if not audio_file.exists():
                raise FileNotFoundError(f"Audio file not found: {audio_path}")

            with open(audio_file, "rb") as f:
                audio_data = f.read()

            # Determine MIME type from extension
            ext = audio_file.suffix.lower()
            mime_map = {
                ".wav": "audio/wav",
                ".mp3": "audio/mpeg",
                ".m4a": "audio/mp4",
                ".flac": "audio/flac",
                ".webm": "audio/webm",
                ".mp4": "video/mp4",
                ".avi": "video/x-msvideo",
                ".mov": "video/quicktime",
                ".mkv": "video/x-matroska",
            }
            mimetype = mime_map.get(ext, "audio/wav")

            # Configure Deepgram options
            options = PrerecordedOptions(
                model=self.model_name,
                smart_format=True,
                punctuate=True,
                diarize=True,
                utterances=True,
                language=language or "en",
            )

            # Send to Deepgram
            payload = {"buffer": audio_data, "mimetype": mimetype}
            response = self._client.listen.rest.v("1").transcribe_file(
                payload, options
            )

            # Parse the response
            return self._parse_response(response)

        except ImportError:
            # Fallback: use raw HTTP if SDK classes aren't available
            return self._transcribe_http(audio_path, language)
        except Exception as e:
            print(f"Deepgram SDK error, trying HTTP fallback: {e}")
            return self._transcribe_http(audio_path, language)

    def _transcribe_http(self, audio_path, language=None):
        """
        Fallback: Transcribe using Deepgram's REST API directly via requests.
        This avoids any SDK version issues.
        """
        import requests

        print(f"Transcribing via Deepgram HTTP API: {audio_path}")

        audio_file = Path(audio_path)
        if not audio_file.exists():
            raise FileNotFoundError(f"Audio file not found: {audio_path}")

        ext = audio_file.suffix.lower()
        mime_map = {
            ".wav": "audio/wav",
            ".mp3": "audio/mpeg",
            ".m4a": "audio/mp4",
            ".flac": "audio/flac",
            ".webm": "audio/webm",
            ".mp4": "video/mp4",
            ".avi": "video/x-msvideo",
            ".mov": "video/quicktime",
            ".mkv": "video/x-matroska",
        }
        mimetype = mime_map.get(ext, "audio/wav")

        # Build query parameters
        params = {
            "model": self.model_name,
            "smart_format": "true",
            "punctuate": "true",
            "diarize": "true",
            "utterances": "true",
            "language": language or "en",
        }

        url = "https://api.deepgram.com/v1/listen"
        headers = {
            "Authorization": f"Token {self.api_key}",
            "Content-Type": mimetype,
        }

        with open(audio_file, "rb") as f:
            resp = requests.post(url, headers=headers, params=params, data=f, timeout=300)

        if resp.status_code != 200:
            raise Exception(
                f"Deepgram API error ({resp.status_code}): {resp.text}"
            )

        data = resp.json()
        return self._parse_raw_response(data)

    def _parse_response(self, response):
        """Parse Deepgram SDK response into the standard FactSnap-V format."""
        try:
            # Try SDK response object
            result = response.results
            channel = result.channels[0]
            alternative = channel.alternatives[0]

            full_text = alternative.transcript
            detected_lang = getattr(
                channel, "detected_language", None
            ) or getattr(result, "language", "en")
            lang_confidence = getattr(channel, "language_confidence", 0.95)

            # Build segments from utterances or words
            segments = []
            if hasattr(result, "utterances") and result.utterances:
                for utt in result.utterances:
                    segments.append({
                        "start": utt.start,
                        "end": utt.end,
                        "text": utt.transcript.strip(),
                    })
            elif hasattr(alternative, "words") and alternative.words:
                # Group words into sentence-like segments
                segments = self._words_to_segments(alternative.words)
            else:
                segments = [{"start": 0, "end": 0, "text": full_text}]

            return {
                "text": full_text.strip(),
                "segments": segments,
                "language": detected_lang,
                "language_probability": lang_confidence,
            }
        except Exception as e:
            # If SDK parsing fails, try raw dict parsing
            raw = response.to_dict() if hasattr(response, "to_dict") else {}
            if raw:
                return self._parse_raw_response(raw)
            raise Exception(f"Error parsing Deepgram response: {e}")

    def _parse_raw_response(self, data):
        """Parse raw JSON dict response from Deepgram API."""
        try:
            results = data.get("results", data)
            channels = results.get("channels", [{}])
            alt = channels[0].get("alternatives", [{}])[0] if channels else {}

            full_text = alt.get("transcript", "")
            detected_lang = channels[0].get(
                "detected_language", "en"
            ) if channels else "en"

            segments = []
            utterances = results.get("utterances", [])
            if utterances:
                for utt in utterances:
                    segments.append({
                        "start": utt.get("start", 0),
                        "end": utt.get("end", 0),
                        "text": utt.get("transcript", "").strip(),
                    })
            elif alt.get("words"):
                segments = self._words_to_segments_dict(alt["words"])
            else:
                segments = [{"start": 0, "end": 0, "text": full_text}]

            return {
                "text": full_text.strip(),
                "segments": segments,
                "language": detected_lang,
                "language_probability": 0.95,
            }
        except Exception as e:
            raise Exception(f"Error parsing Deepgram raw response: {e}")

    def _words_to_segments(self, words):
        """Group Deepgram word objects into sentence-like segments."""
        segments = []
        current_words = []
        current_start = None

        for w in words:
            word_text = getattr(w, "word", "") or getattr(w, "punctuated_word", "")
            start = getattr(w, "start", 0)
            end = getattr(w, "end", 0)

            if current_start is None:
                current_start = start

            current_words.append(word_text)

            # Split on sentence-ending punctuation
            if word_text and word_text[-1] in ".!?":
                segments.append({
                    "start": current_start,
                    "end": end,
                    "text": " ".join(current_words).strip(),
                })
                current_words = []
                current_start = None

        # Remaining words
        if current_words:
            segments.append({
                "start": current_start or 0,
                "end": getattr(words[-1], "end", 0) if words else 0,
                "text": " ".join(current_words).strip(),
            })

        return segments

    def _words_to_segments_dict(self, words):
        """Group Deepgram word dicts into sentence-like segments."""
        segments = []
        current_words = []
        current_start = None

        for w in words:
            word_text = w.get("punctuated_word", w.get("word", ""))
            start = w.get("start", 0)
            end = w.get("end", 0)

            if current_start is None:
                current_start = start

            current_words.append(word_text)

            if word_text and word_text[-1] in ".!?":
                segments.append({
                    "start": current_start,
                    "end": end,
                    "text": " ".join(current_words).strip(),
                })
                current_words = []
                current_start = None

        if current_words:
            segments.append({
                "start": current_start or 0,
                "end": words[-1].get("end", 0) if words else 0,
                "text": " ".join(current_words).strip(),
            })

        return segments

    def get_clean_transcript(self, audio_path, language=None):
        """Get clean transcript text without timestamps."""
        result = self.transcribe(audio_path, language)
        return result["text"]

    def get_transcript_with_timestamps(self, audio_path, language=None):
        """Get transcript with timestamp information."""
        result = self.transcribe(audio_path, language)
        return result["segments"]


def test_speech_to_text():
    """Test function for the SpeechToText class."""
    try:
        stt = SpeechToText()
        sample_audio = "sample.wav"

        if os.path.exists(sample_audio):
            print(f"Testing with audio file: {sample_audio}")
            transcript = stt.get_clean_transcript(sample_audio)
            print(f"Transcript: {transcript}")

            segments = stt.get_transcript_with_timestamps(sample_audio)
            print(f"Number of segments: {len(segments)}")
        else:
            print("No sample audio file found for testing")
            print("SpeechToText class initialized successfully!")
    except Exception as e:
        print(f"Error in test: {e}")


if __name__ == "__main__":
    test_speech_to_text()
