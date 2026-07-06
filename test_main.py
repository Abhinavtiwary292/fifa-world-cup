import os
from fastapi import status
from fastapi.testclient import TestClient
from unittest.mock import patch, MagicMock
import pytest

# Import the FastAPI app
from main import app

client = TestClient(app)

def test_crowd_status():
    """
    Test that GET /api/crowd-status returns mock real-time crowd congestion 
    data correctly with all required gate details.
    """
    response = client.get("/api/crowd-status")
    
    assert response.status_code == status.HTTP_200_OK
    data = response.json()
    
    # Verify presence of keys
    assert "timestamp" in data
    assert "gates" in data
    
    # Verify gates details
    gates = data["gates"]
    assert len(gates) == 3
    
    gate_names = [g["gate"] for g in gates]
    assert "Gate A" in gate_names
    assert "Gate B" in gate_names
    assert "Gate C" in gate_names
    
    for gate in gates:
        assert "density" in gate
        assert "flow_rate" in gate
        assert "status_color" in gate
        assert "message" in gate


@patch("google.generativeai.GenerativeModel")
def test_chat_success(mock_generative_model_class):
    """
    Test that POST /api/chat successfully generates a response using Google Gemini 
    when the API key is configured. (Mocks the Google GenAI SDK call).
    """
    # Temporarily set/verify the API key env variable for testing
    with patch("main.api_key", "mock_gemini_api_key_12345"):
        # Setup the mock model instance and its return value
        mock_model_instance = MagicMock()
        mock_response = MagicMock()
        mock_response.text = "Take the elevator near Gate B for step-free access."
        mock_model_instance.generate_content.return_value = mock_response
        mock_generative_model_class.return_value = mock_model_instance

        payload = {
            "message": "Is there wheelchair access near Gate B?",
            "language": "en"
        }
        
        response = client.post("/api/chat", json=payload)
        
        assert response.status_code == status.HTTP_200_OK
        data = response.json()
        assert data["status"] == "success"
        assert data["response"] == "Take the elevator near Gate B for step-free access."
        assert data["language"] == "en"
        
        # Verify the Gemini SDK was called with the correct prompt message
        mock_model_instance.generate_content.assert_called_once_with("Is there wheelchair access near Gate B?")


def test_chat_missing_api_key():
    """
    Test that POST /api/chat returns a 500 error when the server has no 
    Gemini API key configured.
    """
    with patch("main.api_key", None):
        payload = {
            "message": "Where is the nearest exit?",
            "language": "en"
        }
        response = client.post("/api/chat", json=payload)
        
        assert response.status_code == status.HTTP_500_INTERNAL_SERVER_ERROR
        data = response.json()
        assert "Gemini API Key is not configured" in data["detail"]


def test_chat_bad_request_format():
    """
    Test that POST /api/chat returns a 422 Unprocessable Entity error 
    when request payload lacks required fields.
    """
    # Send empty payload
    response = client.post("/api/chat", json={})
    assert response.status_code == status.HTTP_422_UNPROCESSABLE_ENTITY

    # Send wrong data type for message
    response = client.post("/api/chat", json={"message": 12345})
    assert response.status_code == status.HTTP_422_UNPROCESSABLE_ENTITY


def test_chat_empty_message():
    """
    Test that POST /api/chat returns a 422 Unprocessable Entity error 
    when the message field is an empty string (fails min_length validator).
    """
    payload = {
        "message": "",
        "language": "en"
    }
    response = client.post("/api/chat", json=payload)
    assert response.status_code == status.HTTP_422_UNPROCESSABLE_ENTITY
