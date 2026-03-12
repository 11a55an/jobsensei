// Saves options to chrome.storage
function save_options(): void {
  const apiKey = (document.getElementById('groq-api-key') as HTMLInputElement).value;
  chrome.storage.sync.set({
    groqApiKey: apiKey
  }, function() {
    // Update status to let user know options were saved.
    const status = document.getElementById('status') as HTMLElement;
    status.textContent = 'Settings saved.';
    status.className = 'success';
    setTimeout(function() {
      status.textContent = '';
      status.className = '';
    }, 2000);
  });
}

// Restores select box and checkbox state using the preferences
// stored in chrome.storage.
function restore_options(): void {
  chrome.storage.sync.get({
    groqApiKey: ''
  }, function(items) {
    (document.getElementById('groq-api-key') as HTMLInputElement).value = items.groqApiKey;
  });
}

document.addEventListener('DOMContentLoaded', restore_options);
document.getElementById('save')?.addEventListener('click', save_options);
