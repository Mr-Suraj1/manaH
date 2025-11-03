const apiKeyInput = document.getElementById("apiKey");
const modelSelect = document.getElementById("model");
const saveBtn = document.getElementById("save");
const statusDiv = document.getElementById("status");

// Load saved settings
chrome.storage.sync.get(["gemini_api_key", "gemini_model"], (data) => {
  if (data.gemini_api_key) {
    apiKeyInput.value = data.gemini_api_key;
  }
  if (data.gemini_model) {
    modelSelect.value = data.gemini_model;
  }
});

// Save settings
saveBtn.addEventListener("click", async () => {
  const apiKey = apiKeyInput.value.trim();
  const model = modelSelect.value;

  if (!apiKey) {
    showStatus("Please enter an API key", "error");
    return;
  }

  if (!apiKey.startsWith("AIza")) {
    showStatus("Invalid API key format. Google API keys start with 'AIza'", "error");
    return;
  }

  try {
    await chrome.storage.sync.set({
      gemini_api_key: apiKey,
      gemini_model: model,
    });
    showStatus("Settings saved successfully!", "success");
  } catch (err) {
    showStatus("Failed to save settings: " + err.message, "error");
  }
});

function showStatus(message, type) {
  statusDiv.textContent = message;
  statusDiv.className = `status ${type}`;

  if (type === "success") {
    setTimeout(() => {
      statusDiv.className = "status";
    }, 3000);
  }
}
