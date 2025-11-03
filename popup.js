const chat = document.getElementById("chat");
const input = document.getElementById("input");
const send = document.getElementById("send");
const clearBtn = document.getElementById("clear");

let apiKey = null;
let model = "gemini-2.5-flash";
let isTyping = false;
let conversationHistory = [];

// Load chat history
let history = JSON.parse(localStorage.getItem("chatHistory") || "[]");
renderChat();

async function initAI() {
  try {
    const data = await chrome.storage.sync.get(["gemini_api_key", "gemini_model"]);

    if (!data.gemini_api_key) {
      addMessage("API key not configured.", "ai");
      addMessage("Right-click the extension icon > Options to add your free Google Gemini API key.", "ai");
      return false;
    }

    apiKey = data.gemini_api_key;
    model = data.gemini_model || "gemini-2.5-flash";
    return true;
  } catch (err) {
    addMessage("Failed to load settings: " + err.message, "ai");
    return false;
  }
}

initAI();

send.addEventListener("click", sendMessage);
input.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !isTyping) sendMessage();
});

clearBtn.addEventListener("click", () => {
  if (confirm("Clear all chat history?")) {
    history = [];
    conversationHistory = [];
    localStorage.removeItem("chatHistory");
    chat.innerHTML = "";
  }
});

function renderChat() {
  chat.innerHTML = "";
  history.forEach((m) => addMessage(m.text, m.sender, false));
  chat.scrollTop = chat.scrollHeight;
}

function addMessage(text, sender, save = true) {
  const div = document.createElement("div");
  div.className = `msg ${sender}`;
  div.textContent = text;
  chat.appendChild(div);
  chat.scrollTop = chat.scrollHeight;

  if (save) {
    history.push({ text, sender });
    localStorage.setItem("chatHistory", JSON.stringify(history));
  }
}

async function sendMessage() {
  const text = input.value.trim();
  if (!text || isTyping) return;

  isTyping = true;
  send.disabled = true;

  addMessage(text, "user");
  input.value = "";

  // Create typing indicator
  const typingDiv = document.createElement("div");
  typingDiv.className = "msg ai typing";
  typingDiv.textContent = "Thinking";
  chat.appendChild(typingDiv);
  chat.scrollTop = chat.scrollHeight;

  try {
    if (!apiKey) {
      const initialized = await initAI();
      if (!initialized || !apiKey) {
        chat.removeChild(typingDiv);
        isTyping = false;
        send.disabled = false;
        return;
      }
    }

    // Add user message to conversation history
    conversationHistory.push({
      role: "user",
      parts: [{ text: text }]
    });

    // Build conversation context for Gemini
    const contents = conversationHistory.map(msg => ({
      role: msg.role === "assistant" ? "model" : "user",
      parts: msg.parts
    }));

    // Call Gemini API
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          contents: contents
        })
      }
    );

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error?.message || `API error: ${response.status}`);
    }

    const data = await response.json();
    const assistantMessage = data.candidates[0].content.parts[0].text;

    // Add assistant response to conversation history
    conversationHistory.push({
      role: "assistant",
      parts: [{ text: assistantMessage }]
    });

    // Remove typing indicator
    chat.removeChild(typingDiv);

    // Type out the response with animation
    await typeMessage(assistantMessage, "ai");

  } catch (err) {
    chat.removeChild(typingDiv);
    addMessage("Error: " + err.message, "ai");
  } finally {
    isTyping = false;
    send.disabled = false;
  }
}

async function typeMessage(text, sender) {
  const div = document.createElement("div");
  div.className = `msg ${sender}`;
  chat.appendChild(div);

  // Type character by character
  for (let i = 0; i < text.length; i++) {
    div.textContent += text[i];
    chat.scrollTop = chat.scrollHeight;

    // Small delay for typing effect (adjust speed here)
    await new Promise(resolve => setTimeout(resolve, 20));
  }

  // Save to history after typing completes
  history.push({ text, sender });
  localStorage.setItem("chatHistory", JSON.stringify(history));
}
