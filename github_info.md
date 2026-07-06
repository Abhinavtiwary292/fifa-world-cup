# CopaGen - FIFA World Cup 2026™ Stadium Operations & Fan Experience

CopaGen is a real-time, accessibility-first AI Assistant and Stadium Operations Dashboard designed for the FIFA World Cup 2026™. Built as a full-stack prototype, it features a generative AI-powered multilingual fan support agent and a live gate crowd-control monitoring dashboard.

---

## 🚀 Features

- **Multilingual Fan Assistant**: Integrated with Google Gemini API (`gemini-1.5-flash`) to address fan questions about stadium layout, bag policies, entry rules, and navigation in English, Spanish, and French.
- **Live Gate Traffic Dashboard**: Real-time mock flow metrics showing crowd densities at stadium entry gates (Gate A, B, C) with automated alerting configurations to reroute fans during peak congestion.
- **Accessibility First Design**: Includes structural semantic elements, high contrast toggles, screen-reader friendly ARIA tags, and keyboard navigability indicators.
- **Robust Error Handling & Mock Fallback**: Detects backend server status and automatically switches to Offline/Mock Mode so the frontend dashboard remains fully functional during demos.
- **Comprehensive Pytest Suite**: Full test coverage verifying endpoint schemas, payload validation, missing API keys, and server-side edge cases.

---

## 🛠️ Technology Stack

- **Backend**: Python, FastAPI, Uvicorn, Python-dotenv
- **Generative AI**: Google Generative AI (Gemini SDK)
- **Frontend**: HTML5, Tailwind CSS, JavaScript (Vanilla ES6)
- **Testing**: Pytest, HTTPX

---

## 📦 Quick Start Setup

1. **Clone the Repository**:
   ```bash
   git clone https://github.com/your-username/copagen-stadium-hub.git
   cd copagen-stadium-hub
   ```

2. **Configure Environment Variables**:
   Create a `.env` file from the example:
   ```bash
   cp .env.example .env
   ```
   Add your API keys:
   ```env
   GEMINI_API_KEY=your_google_gemini_api_key
   PORT=8000
   ```

3. **Install Dependencies**:
   ```bash
   pip install -r requirements.txt
   ```

4. **Launch the FastAPI Server**:
   ```bash
   uvicorn main:app --reload
   ```

5. **Run the Tests**:
   ```bash
   pytest test_main.py
   ```

6. **Open the Dashboard**:
   Simply load the `index.html` file in your browser or run it via a Live Server extension (port `5500`).
