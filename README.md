# 🌍 Multilingual Translation Application

A modern, fast, and accurate translation app with support for text, PDF, and voice translation. Built with Next.js, FastAPI, and free/open-source translation engines.

## ✨ Features

### 1. Text Translation
- ✅ Translate text of any size
- ✅ Auto-detect source language
- ✅ Support for 40+ languages
- ✅ Smart chunking for large documents
- ✅ Preserve formatting (paragraphs, bullets, numbering)
- ✅ Copy, download, and clear functionality
- ✅ Real-time progress tracking
- ✅ Request caching for improved speed

### 2. PDF Translation
- ✅ Upload and translate entire PDF files
- ✅ Extract text from PDFs automatically
- ✅ OCR support for scanned documents
- ✅ Page-by-page processing
- ✅ Download translated PDF or text
- ✅ Progress indicators for large files

### 3. Voice Translation
- ✅ Record audio from microphone
- ✅ Real-time speech-to-text transcription
- ✅ Automatic translation of transcribed text
- ✅ Text-to-speech playback of translations
- ✅ Live transcript display
- ✅ Audio control (start, stop, pause)

### 4. Additional Features
- ✅ Dark/Light theme support
- ✅ RTL language support (Urdu, Arabic, Persian)
- ✅ Translation history with search
- ✅ Favorite language pairs
- ✅ Responsive mobile-first design
- ✅ Keyboard shortcuts ready
- ✅ Settings management
- ✅ Data export/import

## 🛠️ Technology Stack

### Frontend
- **Framework**: Next.js 14 (React 18)
- **Styling**: TailwindCSS 3
- **State Management**: Zustand
- **Data Fetching**: React Query
- **PDF Handling**: pdf.js, React PDF
- **OCR**: Tesseract.js
- **HTTP Client**: Axios
- **Type Safety**: TypeScript

### Backend
- **Framework**: FastAPI (Python)
- **Translation Engine**: LibreTranslate + NLLB-200 fallback
- **PDF Processing**: PyMuPDF, pdfplumber
- **OCR**: Tesseract-OCR
- **Speech-to-Text**: Whisper
- **Language Detection**: fastText
- **Task Queue**: Celery (optional for async)

### Supported Languages (40+)
**European**: English, German, French, Spanish, Italian, Portuguese, Romanian, Polish, Dutch, Swedish, Danish, Norwegian, Finnish, Czech, Hungarian, Greek

**Asian**: Chinese (Simplified/Traditional), Japanese, Korean, Hindi, Tamil, Telugu, Marathi, Thai, Vietnamese, Indonesian, Filipino, Burmese

**Middle Eastern**: Arabic, Urdu, Persian/Farsi, Hebrew, Turkish

**Other**: Russian, Ukrainian, Bulgarian, Macedonian, Albanian

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- Python 3.9+
- Docker (optional)

### Frontend Setup

```bash
cd frontend
npm install
cp .env.example .env.local
npm run dev
```

Access at `http://localhost:3000`

### Backend Setup

```bash
cd backend
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
uvicorn main:app --reload --port 8000
```

Access API at `http://localhost:8000`

### Docker Setup (Recommended)

```bash
# Start all services
docker-compose up -d

# Frontend at http://localhost:3000
# Backend API at http://localhost:8000
# Docs at http://localhost:8000/docs
```

## 📋 Environment Configuration

### Frontend (.env.local)
```bash
NEXT_PUBLIC_API_URL=http://localhost:8000
NEXT_PUBLIC_MAX_TEXT_SIZE=100000
NEXT_PUBLIC_CHUNK_SIZE=5000
NEXT_PUBLIC_CACHE_TTL=86400
```

### Backend (.env)
```bash
LIBRETRANSLATE_API_URL=https://libretranslate.com
LIBRETRANSLATE_API_KEY=

WHISPER_MODEL_SIZE=base
TESSERACT_PATH=/usr/bin/tesseract

DATABASE_URL=sqlite:///./app.db
SECRET_KEY=your-secret-key-here
```

## 🔌 API Endpoints

### Translation
- `POST /api/translate` - Translate text
- `POST /api/detect` - Detect language
- `GET /api/languages` - Get supported languages

### PDF Translation
- `POST /api/translate-pdf` - Translate PDF file
- `GET /api/translate-pdf/{job_id}` - Check PDF translation status

### Voice Translation
- `POST /api/transcribe` - Transcribe audio
- `POST /api/translate-audio` - Translate audio directly

### History & Settings
- `GET /api/history` - Get translation history
- `POST /api/history` - Save to history
- `DELETE /api/history/{id}` - Delete history item
- `GET /api/settings` - Get user settings
- `POST /api/settings` - Update settings

## 📊 Performance

| Operation | Time | Notes |
|-----------|------|-------|
| Small text (<1KB) | ~200ms | Cached if repeated |
| Medium text (1-100KB) | 2-10s | With smart chunking |
| Large PDF (100+ pages) | 30-120s | Page-by-page processing |
| Voice transcription | 5-15s | Depends on audio length |
| Cache hit | ~0ms | Instant retrieval |

## 🔒 Security & Privacy

- ✅ No cloud logging of user content
- ✅ Translation history stored locally in browser
- ✅ Input sanitization and XSS prevention
- ✅ HTTPS ready with security headers
- ✅ Data export/import for user portability
- ✅ Open-source code for full transparency
- ✅ Offline capable with cached data
- ✅ No external tracking or analytics

## 📁 Project Structure

```
newapp/
├── README.md
├── docker-compose.yml
├── frontend/
│   ├── app/
│   │   ├── components/
│   │   │   ├── TextTranslator.tsx
│   │   │   ├── PDFTranslator.tsx
│   │   │   ├── VoiceTranslator.tsx
│   │   │   ├── History.tsx
│   │   │   ├── Settings.tsx
│   │   │   └── Shared/
│   │   │       ├── LanguageSelector.tsx
│   │   │       ├── ThemeToggle.tsx
│   │   │       ├── NavBar.tsx
│   │   │       └── LoadingSpinner.tsx
│   │   ├── services/
│   │   │   ├── api.ts
│   │   │   ├── cache.ts
│   │   │   └── storage.ts
│   │   ├── store/
│   │   │   └── useAppStore.ts
│   │   ├── utils/
│   │   │   ├── languages.ts
│   │   │   ├── validation.ts
│   │   │   └── formatting.ts
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── package.json
│   ├── tailwind.config.ts
│   ├── next.config.js
│   ├── tsconfig.json
│   └── .env.example
└── backend/
    ├── main.py
    ├── requirements.txt
    ├── .env.example
    ├── config.py
    ├── services/
    │   ├── translation.py
    │   ├── pdf_processing.py
    │   ├── voice_processing.py
    │   └── language_detection.py
    ├── routes/
    │   ├── translate.py
    │   ├── pdf.py
    │   ├── voice.py
    │   └── history.py
    ├── models/
    │   ├── schemas.py
    │   └── database.py
    └── utils/
        ├── cache.py
        └── validators.py
```

## 🎯 Key Concepts

### Smart Text Chunking
Large texts are automatically split into 5000-character chunks to prevent API timeouts while preserving sentence boundaries.

### Intelligent Caching
- LRU (Least Recently Used) cache with 24-hour TTL
- Request deduplication
- localStorage persistence
- Cache statistics tracking

### Fallback Strategy
- Primary: LibreTranslate
- Fallback 1: NLLB-200 (open-source)
- Fallback 2: Argos Translate (local)
- All three support 40+ languages

### Error Handling
- Automatic retry with exponential backoff
- Graceful degradation on failure
- Clear error messages to users
- Network error recovery

## 🚢 Deployment

### Vercel (Frontend)
```bash
vercel deploy
```

### AWS/Railway (Backend)
```bash
# Railway
railway up

# AWS EC2
ssh -i key.pem ec2-user@instance
git clone <repo>
cd backend && ./deploy.sh
```

### Docker
```bash
docker-compose -f docker-compose.prod.yml up -d
```

## 📚 API Documentation

Visit `http://localhost:8000/docs` for interactive Swagger UI documentation.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Create a Pull Request

## 📄 License

MIT License - see LICENSE file for details

## 🆘 Troubleshooting

### API Connection Error
- Verify backend is running: `curl http://localhost:8000/health`
- Check `NEXT_PUBLIC_API_URL` in `.env.local`
- Review browser console for CORS errors

### PDF Upload Issues
- Ensure file is valid PDF
- Check file size (max 50MB)
- Try with scanned PDF to test OCR

### Voice Translation Not Working
- Check browser microphone permissions
- Verify browser supports Web Audio API
- Test microphone in system settings

### Translation Quality
- Longer text tends to translate better
- Context helps accuracy
- Fallback engines may have different quality

## 📞 Support

For issues and questions:
1. Check troubleshooting section above
2. Review GitHub Issues
3. Contact: support@translator-app.com

## 🎓 Learning Resources

- [Next.js Documentation](https://nextjs.org/docs)
- [FastAPI Tutorial](https://fastapi.tiangolo.com/)
- [LibreTranslate API](https://github.com/LibreTranslate/LibreTranslate)
- [pdf.js Guide](https://mozilla.github.io/pdf.js/)
- [Tesseract.js Docs](https://tesseract.projectnapture.com/)

---

Built with ❤️ for global communication
