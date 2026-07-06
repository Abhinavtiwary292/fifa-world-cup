// Constants for API endpoints
const BASE_URL = 'http://localhost:8000';
const CHAT_ENDPOINT = `${BASE_URL}/api/chat`;
const STATUS_ENDPOINT = `${BASE_URL}/api/crowd-status`;

// DOM Elements
const connectionDot = document.getElementById('connection-dot');
const connectionStatus = document.getElementById('connection-status');
const chatMessages = document.getElementById('chat-messages');
const chatForm = document.getElementById('chat-form');
const chatInput = document.getElementById('chat-input');
const sendButton = document.getElementById('send-button');
const languageSelect = document.getElementById('language-select');
const gateGrid = document.getElementById('gate-grid');
const lastUpdatedText = document.getElementById('last-updated');
const autoRefreshToggle = document.getElementById('auto-refresh-toggle');
const refreshStatusBtn = document.getElementById('refresh-status-btn');
const criticalAlertBox = document.getElementById('critical-alert-box');
const toastElement = document.getElementById('toast');
const toastMessage = document.getElementById('toast-message');
const toastIcon = document.getElementById('toast-icon');

// Local State
let isBackendConnected = false;
let autoRefreshInterval = null;

// Initialize App
window.addEventListener('DOMContentLoaded', () => {
    checkBackendConnection();
    fetchCrowdStatus();
    startAutoRefresh();

    // Event Listeners
    chatForm.addEventListener('submit', handleChatSubmit);
    autoRefreshToggle.addEventListener('change', handleAutoRefreshChange);
    refreshStatusBtn.addEventListener('click', fetchCrowdStatus);
    languageSelect.addEventListener('change', handleLanguageChange);

    const highContrastToggle = document.getElementById('high-contrast-toggle');
    if (highContrastToggle) {
        highContrastToggle.addEventListener('change', (e) => {
            if (e.target.checked) {
                document.documentElement.classList.add('high-contrast');
                showToast('High Contrast Mode Enabled', '👁️');
            } else {
                document.documentElement.classList.remove('high-contrast');
                showToast('High Contrast Mode Disabled', '👁️');
            }
        });
    }
});

// Check if Backend API is running
async function checkBackendConnection() {
    try {
        const response = await fetch(STATUS_ENDPOINT);
        if (response.ok) {
            updateConnectionStatus(true);
        } else {
            updateConnectionStatus(false);
        }
    } catch (error) {
        updateConnectionStatus(false);
    }
}

// Update connection status UI
function updateConnectionStatus(isConnected) {
    isBackendConnected = isConnected;
    if (isConnected) {
        connectionDot.className = 'h-2.5 w-2.5 rounded-full bg-emerald-500 pulse-indicator';
        connectionStatus.textContent = 'Backend Online';
        connectionStatus.className = 'text-emerald-400 font-medium';
    } else {
        connectionDot.className = 'h-2.5 w-2.5 rounded-full bg-rose-500 pulse-indicator';
        connectionStatus.textContent = 'Running Mock (Local)';
        connectionStatus.className = 'text-amber-500 font-medium';
        showToast('Running in Mock Mode. Start the FastAPI server to connect live.', '⚠️', 'border-amber-500');
    }
}

// Show standard toast notifications
function showToast(message, icon = 'ℹ️', borderClass = 'border-sky-500') {
    toastIcon.textContent = icon;
    toastMessage.textContent = message;
    
    // Apply styling classes
    toastElement.className = `fixed bottom-6 right-6 z-50 glass-card border-l-4 ${borderClass} px-4 py-3.5 rounded-xl shadow-2xl max-w-sm transform transition duration-300 translate-y-0 opacity-100`;
    
    // Dismiss after 4 seconds
    setTimeout(() => {
        toastElement.className = 'fixed bottom-6 right-6 z-50 glass-card border-l-4 px-4 py-3.5 rounded-xl shadow-2xl max-w-sm transform translate-y-20 opacity-0 transition duration-300';
    }, 4000);
}

// Handle Chat Message Submission
async function handleChatSubmit(e) {
    e.preventDefault();
    const query = chatInput.value.trim();
    if (!query) return;

    // Append user message to chat UI
    appendMessage(query, 'user');
    chatInput.value = '';
    
    // Show typing state
    const typingId = appendTypingIndicator();

    try {
        const selectedLang = languageSelect.value;
        let replyText = "";

        if (isBackendConnected) {
            // Live backend call
            const response = await fetch(CHAT_ENDPOINT, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ message: query, language: selectedLang })
            });

            if (response.ok) {
                const data = await response.json();
                replyText = data.response;
            } else {
                const errorData = await response.json().catch(() => ({ detail: "Unknown server error." }));
                replyText = `Error (${response.status}): ${errorData.detail || 'Could not reach AI assistant.'}`;
            }
        } else {
            // Offline/Mock fallback mode response
            replyText = getMockAIResponse(query, selectedLang);
        }

        removeTypingIndicator(typingId);
        appendMessage(replyText, 'assistant');

    } catch (error) {
        removeTypingIndicator(typingId);
        appendMessage(`Connection error: Could not reach the API. (${error.message})`, 'assistant');
    }
}

// Fetch Crowd Status from FastAPI /api/crowd-status
async function fetchCrowdStatus() {
    try {
        let statusData;

        if (isBackendConnected) {
            const response = await fetch(STATUS_ENDPOINT);
            if (response.ok) {
                statusData = await response.json();
            } else {
                throw new Error('API server returned error status.');
            }
        } else {
            // Mock data fallback
            statusData = getMockCrowdData();
        }

        renderCrowdStatus(statusData);

    } catch (error) {
        console.error('Failed to fetch crowd status:', error);
        renderCrowdStatus(getMockCrowdData()); // Load local mock if fetch fails
    }
}

// Render the gates status dynamically on the dashboard
function renderCrowdStatus(data) {
    gateGrid.innerHTML = '';
    let hasCriticalCongestion = false;

    data.gates.forEach(gateInfo => {
        const isHigh = gateInfo.density.toLowerCase().includes('high') || gateInfo.status_color === 'red';
        if (isHigh) hasCriticalCongestion = true;

        let cardBorderClass = 'border-l-4 border-slate-400 bg-white text-slate-900 border-t border-r border-b border-slate-200';
        let badgeColorClass = 'bg-slate-105 border border-slate-200 text-slate-600';

        if (gateInfo.gate.includes('Gate A')) {
            cardBorderClass = 'border-l-4 border-green-500 bg-white text-slate-900 border-t border-r border-b border-slate-200';
            badgeColorClass = 'bg-green-50 border border-green-200 text-green-700 font-bold';
        } else if (gateInfo.gate.includes('Gate B')) {
            cardBorderClass = 'border-l-4 border-orange-500 bg-white text-slate-900 border-t border-r border-b border-slate-200';
            badgeColorClass = 'bg-orange-50 border border-orange-200 text-orange-700 font-bold';
        } else if (isHigh) {
            cardBorderClass = 'border-2 border-red-600 bg-red-50/50 text-slate-900 animate-pulse';
            badgeColorClass = 'bg-red-50 border border-red-200 text-red-700 font-bold';
        }

        const gateCard = document.createElement('div');
        gateCard.className = `p-4 rounded-xl ${cardBorderClass} transition duration-200 flex flex-col gap-3 shadow-md`;
        
        let alertMarkup = '';
        if (isHigh) {
            alertMarkup = `<p class="text-xs font-bold text-red-600 mt-1 uppercase tracking-wide">⚠️ CRITICAL: REDIRECTING FANS TO GATE B</p>`;
        }

        gateCard.innerHTML = `
            <div class="flex items-center justify-between">
                <span class="font-outfit font-extrabold text-slate-900 text-sm">${gateInfo.gate}</span>
                <span class="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${badgeColorClass}">
                    ${gateInfo.density}
                </span>
            </div>
            <div class="flex items-baseline gap-1 text-slate-900">
                <span class="text-2xl font-bold font-outfit text-slate-950">${gateInfo.flow_rate}</span>
                <span class="text-xs text-slate-500">fans / min</span>
            </div>
            <p class="text-xs text-slate-700 leading-relaxed">${gateInfo.message}</p>
            ${alertMarkup}
        `;

        gateGrid.appendChild(gateCard);
    });

    // Toggle main operational alert
    if (hasCriticalCongestion) {
        criticalAlertBox.classList.remove('hidden');
    } else {
        criticalAlertBox.classList.add('hidden');
    }

    // Update timestamp
    const now = new Date();
    lastUpdatedText.textContent = `Last updated: ${now.toLocaleTimeString()}`;
}

// Return color styling classes based on density status color
function getStatusColors(color) {
    switch (color.toLowerCase()) {
        case 'green':
            return 'bg-emerald-50 border border-emerald-200 text-emerald-700';
        case 'yellow':
            return 'bg-amber-50 border border-amber-200 text-amber-700';
        case 'red':
            return 'bg-rose-50 border border-rose-200 text-rose-700';
        default:
            return 'bg-slate-50 border border-slate-200 text-slate-600';
    }
}

// Auto-refresh control functions
function startAutoRefresh() {
    if (autoRefreshInterval) clearInterval(autoRefreshInterval);
    autoRefreshInterval = setInterval(() => {
        checkBackendConnection();
        fetchCrowdStatus();
    }, 5000);
}

function stopAutoRefresh() {
    if (autoRefreshInterval) {
        clearInterval(autoRefreshInterval);
        autoRefreshInterval = null;
    }
}

function handleAutoRefreshChange(e) {
    if (e.target.checked) {
        startAutoRefresh();
        showToast('Auto-refresh activated (5s interval)', '⏰');
    } else {
        stopAutoRefresh();
        showToast('Auto-refresh deactivated', '⏸️');
    }
}

// Trigger Quick Suggestions for Fans
function sendQuickPrompt(promptText) {
    chatInput.value = promptText;
    chatForm.dispatchEvent(new Event('submit'));
}

// Handle Language selector modifications
function handleLanguageChange() {
    const selectedLang = languageSelect.value;
    let welcomeMsg = "";
    
    switch (selectedLang) {
        case 'es':
            welcomeMsg = "¡Bienvenido a la Copa Mundial de la FIFA 2026™! Soy tu asistente de IA. ¿Cómo puedo ayudarte hoy con tu asiento, servicios o reglas del estadio?";
            break;
        case 'fr':
            welcomeMsg = "Bienvenue à la Coupe du Monde de la FIFA 2026™! Je suis votre assistant IA. Comment puis-je vous aider aujourd'hui à trouver votre siège, vos services ou les règles du stade?";
            break;
        default:
            welcomeMsg = "Welcome to the FIFA World Cup 2026™! I am your AI assistant. How can I help you find your seat, locate amenities, or review stadium rules today?";
    }

    // Refresh chat with corresponding welcome note
    chatMessages.innerHTML = '';
    appendMessage(welcomeMsg, 'assistant');
    showToast(`Language switched to ${languageSelect.options[languageSelect.selectedIndex].text}`, '🌐');
}

// DOM message rendering helper
function appendMessage(text, sender) {
    const messageContainer = document.createElement('div');
    messageContainer.className = `flex gap-3 max-w-[85%] ${sender === 'user' ? 'ml-auto justify-end' : ''}`;

    const isUser = sender === 'user';
    const avatarContent = isUser ? 'ME' : 'CG';
    const avatarBg = isUser ? 'bg-slate-500' : 'bg-red-600';
    const bodyClass = isUser 
        ? 'bg-slate-100 text-slate-900 border border-slate-200 rounded-2xl rounded-tr-none' 
        : 'bg-red-50 text-slate-900 border-l-4 border-red-600 rounded-r-2xl rounded-bl-2xl';

    messageContainer.innerHTML = `
        ${!isUser ? `<div class="h-8 w-8 rounded-full ${avatarBg} flex items-center justify-center font-bold text-xs text-white shrink-0">${avatarContent}</div>` : ''}
        <div class="${bodyClass} p-3.5 shadow-sm">
            <p class="text-sm leading-relaxed text-slate-900">${text}</p>
            <span class="text-[10px] text-slate-500 mt-1 block">${isUser ? 'You' : 'CopaGen Assistant'}</span>
        </div>
        ${isUser ? `<div class="h-8 w-8 rounded-full ${avatarBg} flex items-center justify-center font-bold text-xs text-white shrink-0">${avatarContent}</div>` : ''}
    `;

    chatMessages.appendChild(messageContainer);
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

// Append Typing status Indicator
function appendTypingIndicator() {
    const typingId = 'typing-' + Date.now();
    const typingContainer = document.createElement('div');
    typingContainer.id = typingId;
    typingContainer.className = 'flex gap-3 max-w-[85%]';
    
    typingContainer.innerHTML = `
        <div class="h-8 w-8 rounded-full bg-gradient-to-tr from-sky-500 to-indigo-600 flex items-center justify-center font-bold text-xs text-white shrink-0">CG</div>
        <div class="bg-white border border-slate-200 p-3.5 rounded-2xl rounded-tl-none shadow-md flex items-center gap-1.5">
            <span class="h-2 w-2 bg-slate-400 rounded-full animate-bounce"></span>
            <span class="h-2 w-2 bg-slate-400 rounded-full animate-bounce [animation-delay:0.2s]"></span>
            <span class="h-2 w-2 bg-slate-400 rounded-full animate-bounce [animation-delay:0.4s]"></span>
        </div>
    `;
    
    chatMessages.appendChild(typingContainer);
    chatMessages.scrollTop = chatMessages.scrollHeight;
    return typingId;
}

function removeTypingIndicator(id) {
    const element = document.getElementById(id);
    if (element) element.remove();
}

// Local mock data when backend is disconnected
function getMockCrowdData() {
    return {
        timestamp: new Date().toISOString(),
        gates: [
            {
                gate: "Gate A (Mock)",
                density: "Low",
                flow_rate: 10,
                status_color: "green",
                message: "Clear entry. Queue times under 2 minutes."
            },
            {
                gate: "Gate B (Mock)",
                density: "Medium",
                flow_rate: 38,
                status_color: "yellow",
                message: "Moderate queue. Estimated wait is 8 minutes."
            },
            {
                gate: "Gate C (Mock)",
                density: "High Congestion",
                flow_rate: 95,
                status_color: "red",
                message: "Gate overloaded. Venue staff redirecting to Gate A."
            }
        ]
    };
}

// Local mock intelligence responses
function getMockAIResponse(query, lang) {
    const q = query.toLowerCase();
    
    // Multilingual helper mappings
    const isSpanish = lang === 'es';
    const isFrench = lang === 'fr';

    if (q.includes('gate c')) {
        if (isSpanish) return "⚠️ Según las métricas actuales del estadio, la Puerta C tiene alta congestión. Te recomendamos dirigirte a la Puerta A, que está libre.";
        if (isFrench) return "⚠️ Selon les données actuelles du stade, la Porte C est très encombrée. Nous vous conseillons d'utiliser la Porte A.";
        return "⚠️ According to live stadium operations data, Gate C is experiencing High Congestion. It is highly recommended to redirect to Gate A, which is clear.";
    }
    
    if (q.includes('bag') || q.includes('rule') || q.includes('bolsa') || q.includes('sac')) {
        if (isSpanish) return "🎒 Reglas de Bolsa: Solo se permiten bolsas transparentes menores de 12x6x12 pulgadas. Las mochilas grandes están prohibidas.";
        if (isFrench) return "🎒 Politique des sacs: Seuls les sacs transparents de moins de 12x6x12 pouces sont autorisés. Les grands sacs à dos sont interdits.";
        return "🎒 Stadium Bag Policy: Only clear plastic bags smaller than 12x6x12 inches are permitted. Large backpacks and coolers are strictly prohibited.";
    }

    if (q.includes('wheelchair') || q.includes('elevator') || q.includes('ascensor') || q.includes('ascenseur')) {
        if (isSpanish) return "♿ Accesibilidad: Hay un ascensor accesible cerca de la Puerta B (Nivel 1) y rampas de acceso en todas las entradas principales.";
        if (isFrench) return "♿ Accessibilité: Il y a un ascenseur accessible près de la Porte B (Niveau 1) et des rampes d'accès à toutes les entrées principales.";
        return "♿ Accessibility First: An accessible elevator is located near Gate B (Level 1), and step-free ramps are available at all primary entry gates.";
    }

    // Default Fallbacks
    if (isSpanish) return "Soy CopaGen, tu asistente de IA. Para brindarte la mejor asistencia, por favor haz una pregunta específica sobre el estadio, las reglas o las direcciones de navegación.";
    if (isFrench) return "Je suis CopaGen, votre assistant IA. Pour vous aider au mieux, veuillez poser une question spécifique sur le stade, les règles ou les directions.";
    return "I am CopaGen, your AI assistant. I can guide you through the stadium, check gate capacities, and translate rules. Please specify your navigation or FAQ request.";
}
