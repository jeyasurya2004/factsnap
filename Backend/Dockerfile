FROM python:3.10-slim

WORKDIR /app

# Install system dependencies required for pyaudio and video/audio processing
RUN apt-get update && apt-get install -y \
    portaudio19-dev \
    build-essential \
    ffmpeg \
    && rm -rf /var/lib/apt/lists/*

# Copy and install Python requirements
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy all backend files
COPY . .

# Download standard NLTK data required by preprocessing
RUN python -m nltk.downloader punkt
RUN python -m nltk.downloader punkt_tab

# Hugging Face Spaces exactly requires port 7860
EXPOSE 7860

# Ensure the backend binds to 0.0.0.0 and uses the correct port
CMD ["python", "flask_backend.py", "--host", "0.0.0.0", "--port", "7860"]
