import os
from fastapi import FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from dotenv import load_dotenv
import google.generativeai as genai

# Load environment variables from .env file
load_dotenv()

# Configure Google Gemini API key
api_key = os.getenv("GEMINI_API_KEY")
if api_key:
    genai.configure(api_key=api_key)

app = FastAPI(
    title="FIFA World Cup 2026 Operations & Fan Experience API",
    description="Backend API for multilingual fan assistant and real-time crowd status monitoring.",
    version="1.0.0"
)

# List of origins allowed to make requests to this API (e.g. Live Server on port 5500)
origins = [
    "http://localhost:5500",
    "http://127.0.0.1:5500",
    "http://localhost:8000",
    "http://127.0.0.1:8000",
]

# Enable Cross-Origin Resource Sharing (CORS) for frontend interaction
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Pydantic models for request validation
class ChatRequest(BaseModel):
    message: str = Field(
        ..., 
        min_length=1, 
        max_length=1000, 
        description="The query or question submitted by the fan."
    )
    language: str = Field(
        "en", 
        description="Language code for translation or coherence (e.g., 'en', 'es', 'fr')."
    )

@app.post("/api/chat", status_code=status.HTTP_200_OK)
async def chat(request: ChatRequest):
    """
    Connects to Google Gemini API to act as a Multilingual Fan Assistant.
    Provides answers to stadium FAQs, rules, and navigation.
    """
    # Secure validation check for API key
    if not api_key:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Gemini API Key is not configured on the server. Please check the .env configuration."
        )

    try:
        # Define the system prompt to anchor the AI's behavior
        system_instruction = (
            "You are CopaGen, the official AI Accessibility and Navigation Assistant for the FIFA World Cup 2026. "
            "Your job is to provide clear, concise, and highly accurate wayfinding instructions and FAQs to stadium attendees. "
            "Prioritize accessibility if requested. Respond directly in the same language as the user query."
        )

        # Initialize the Google Gemini Model
        model = genai.GenerativeModel(
            model_name="gemini-1.5-flash",
            system_instruction=system_instruction
        )

        # Generate response using Google GenAI SDK
        response = model.generate_content(request.message)

        if not response or not response.text:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="Gemini API did not return a valid response text."
            )

        return {
            "status": "success",
            "response": response.text.strip(),
            "language": request.language
        }

    except Exception as e:
        # Fallback or error handling
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"An error occurred while interacting with the AI model: {str(e)}"
        )

@app.get("/api/crowd-status", status_code=status.HTTP_200_OK)
async def crowd_status():
    """
    Returns real-time mock crowd density metrics for Gates A, B, and C.
    This helps the stadium commanders and staff monitor crowd levels.
    """
    return {
        "timestamp": "2026-07-06T21:03:11Z",
        "gates": [
            {
                "gate": "Gate A",
                "density": "Low",
                "flow_rate": 15,  # fans per minute
                "status_color": "green",
                "message": "Clear entrance. Minimal wait time."
            },
            {
                "gate": "Gate B",
                "density": "Medium",
                "flow_rate": 42,
                "status_color": "yellow",
                "message": "Moderate line. Approximate wait time is 10 minutes."
            },
            {
                "gate": "Gate C",
                "density": "High Congestion",
                "flow_rate": 89,
                "status_color": "red",
                "message": "Critical congestion. Direct incoming fans to Gate A."
            }
        ]
    }

if __name__ == "__main__":
    import uvicorn
    # Use environment-defined port or default to 8000
    port = int(os.getenv("PORT", 8000))
    uvicorn.run("main:app", host="0.0.0.0", port=port, reload=True)
