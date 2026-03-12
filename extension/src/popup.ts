export {};

// pdf.js types (minimal for what we use)
declare const pdfjsLib: any;

const uploadSection = document.getElementById('upload-section') as HTMLElement;
const statusSection = document.getElementById('status-section') as HTMLElement;
const actionSection = document.getElementById('action-section') as HTMLElement;
const resumeUploadBtn = document.getElementById('resume-upload-btn') as HTMLButtonElement;
const autofillBtn = document.getElementById('autofill-btn') as HTMLButtonElement;
const reuploadBtn = document.getElementById('reupload-btn') as HTMLButtonElement;
const profileBtn = document.getElementById('profile-btn') as HTMLButtonElement;
const statusText = document.getElementById('status-text') as HTMLElement;

// Review Section Elements
const reviewSection = document.getElementById('review-section') as HTMLElement;
const reviewList = document.getElementById('review-list') as HTMLElement;
const confirmFillBtn = document.getElementById('confirm-fill-btn') as HTMLButtonElement;
const cancelReviewBtn = document.getElementById('cancel-review-btn') as HTMLButtonElement;

let parsedResumeData: any = null;
let currentGeneratedAnswers: any = null;

// Event Listeners
resumeUploadBtn?.addEventListener('click', handleFileUpload);
autofillBtn.addEventListener('click', handleAutofill);
profileBtn?.addEventListener('click', () => {
  chrome.windows.create({
    url: chrome.runtime.getURL("profile.html"),
    type: "popup",
    width: 650,
    height: 700
  });
});
reuploadBtn.addEventListener('click', () => {
  uploadSection.classList.remove('hidden');
  actionSection.classList.add('hidden');
  reviewSection.classList.add('hidden');
  parsedResumeData = null;
});

confirmFillBtn.addEventListener('click', handleConfirmFill);
cancelReviewBtn.addEventListener('click', () => {
  showSection(actionSection);
});

async function handleFileUpload(): Promise<void> {
  chrome.windows.create({
    url: chrome.runtime.getURL("upload.html"),
    type: "popup",
    width: 450,
    height: 400
  });
}

async function extractTextFromPDF(file: File): Promise<string> {
  const arrayBuffer = await file.arrayBuffer();
  // @ts-ignore
  pdfjsLib.GlobalWorkerOptions.workerSrc = 'lib/pdf.worker.min.js';
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  let fullText = "";
  
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const textContent = await page.getTextContent();
    const pageText = textContent.items.map((item: any) => item.str).join(" ");
    fullText += pageText + "\n";
  }
  
  return fullText;
}

async function handleAutofill(): Promise<void> {
  showSection(statusSection);
  statusText.textContent = "Detecting form fields...";

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id) throw new Error("No active tab found");

    // 1. Extract form structure from content script
    const response = await chrome.tabs.sendMessage(tab.id, { action: "EXTRACT_FORM" });
    const formStructure = response?.formStructure;

    if (!formStructure || formStructure.length === 0) {
      throw new Error("No form fields detected on this page.");
    }

    statusText.textContent = "Generating answers (in background)...";

    // 2. Get answers from background AI
    console.log("Requesting answers from background AI with structure:", formStructure);
    chrome.runtime.sendMessage({ 
      action: "GET_ANSWERS", 
      formStructure, 
      resumeData: parsedResumeData 
    }, async (response) => {
      console.log("Received answers from background:", response);
      if (chrome.runtime.lastError) {
        console.error("Runtime error in GET_ANSWERS:", chrome.runtime.lastError);
        throw new Error(chrome.runtime.lastError.message);
      }

      if (response.status === "success") {
        currentGeneratedAnswers = response.data;
        populateReviewList(currentGeneratedAnswers);
        showSection(reviewSection);
        statusText.textContent = "";
      } else {
        console.error("AI failed to generate answers:", response.message);
        throw new Error(response.message);
      }
    });

  } catch (error: any) {
    console.error("Autofill error:", error);
    let message = error.message;
    if (message.includes("Could not establish connection") || message.includes("Receiving end does not exist")) {
      message = "Extension reloaded. Please refresh the page and try again.";
    }
    statusText.textContent = "Error: " + message;
    statusText.style.color = "#d93025";
    setTimeout(() => {
      showSection(actionSection);
      statusText.style.color = "";
      statusText.textContent = "Form parsing failed.";
    }, 5000);
  }
}

function showSection(section: HTMLElement): void {
  const sections = [uploadSection, statusSection, actionSection, reviewSection];
  sections.forEach(s => {
    if (s) s.classList.add('hidden');
  });
  if (section) section.classList.remove('hidden');
}

function populateReviewList(answers: any): void {
  reviewList.innerHTML = '';
  for (const [question, answer] of Object.entries(answers)) {
    const item = document.createElement('div');
    item.className = 'review-item';
    item.style.marginBottom = '10px';
    
    const label = document.createElement('label');
    label.textContent = question;
    label.style.display = 'block';
    label.style.fontSize = '12px';
    label.style.fontWeight = 'bold';
    label.style.marginBottom = '2px';
    
    const input = document.createElement('input');
    input.type = 'text';
    input.value = answer as string;
    input.dataset.question = question;
    input.style.width = '100%';
    input.style.padding = '5px';
    input.style.boxSizing = 'border-box';
    
    item.appendChild(label);
    item.appendChild(input);
    reviewList.appendChild(item);
  }
}

async function handleConfirmFill(): Promise<void> {
  const inputs = reviewList.querySelectorAll('input');
  const finalAnswers: any = {};
  inputs.forEach(input => {
    finalAnswers[input.dataset.question!] = input.value;
  });

  showSection(statusSection);
  statusText.textContent = "Filling form...";

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id) throw new Error("No active tab found");

    chrome.tabs.sendMessage(tab.id, {
      action: "FILL_FORM",
      data: finalAnswers
    }, (response) => {
      console.log("FILL_FORM response:", response);
      showSection(actionSection);
      statusText.textContent = "Form filled successfully!";
    });
  } catch (error: any) {
    console.error("Fill error:", error);
    statusText.textContent = "Error: " + error.message;
    setTimeout(() => showSection(reviewSection), 3000);
  }
}

// Check for existing data on load
chrome.storage.local.get(['parsedResumeData'], (result) => {
  if (result.parsedResumeData) {
    parsedResumeData = result.parsedResumeData;
    showSection(actionSection);
  } else {
    showSection(uploadSection);
  }
});
