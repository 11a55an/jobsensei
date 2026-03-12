export {};

// upload.ts - Robust file uploader for JobSensei
declare const pdfjsLib: any;

const uploadSection = document.getElementById('upload-section') as HTMLElement;
const statusSection = document.getElementById('status-section') as HTMLElement;
const successSection = document.getElementById('success-section') as HTMLElement;
const resumeUploadInp = document.getElementById('resume-upload') as HTMLInputElement;
const statusText = document.getElementById('status-text') as HTMLElement;
const closeBtn = document.getElementById('close-btn') as HTMLButtonElement;

resumeUploadInp.addEventListener('change', handleFileUpload);
closeBtn.addEventListener('click', () => window.close());

async function handleFileUpload(event: Event): Promise<void> {
  const target = event.target as HTMLInputElement;
  const file = target.files?.[0];
  if (!file) return;

  showSection(statusSection);
  statusText.textContent = "Extracting text...";

  try {
    let text = "";
    if (file.type === "application/pdf") {
      text = await extractTextFromPDF(file);
    } else {
      text = await file.text();
    }

    if (!text || text.trim().length < 50) {
      throw new Error("Could not extract enough text from the file.");
    }

    statusText.textContent = "Parsing with AI (in background)...";
    
    // Delegate to background script
    chrome.runtime.sendMessage({ action: "PARSE_RESUME", text }, (response) => {
      if (chrome.runtime.lastError) {
        throw new Error(chrome.runtime.lastError.message);
      }

      if (response.status === "success") {
        showSection(successSection);
      } else {
        throw new Error(response.message);
      }
    });

  } catch (error: any) {
    console.error(error);
    statusText.textContent = "Error: " + error.message;
    setTimeout(() => showSection(uploadSection), 3000);
  }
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

function showSection(section: HTMLElement): void {
  [uploadSection, statusSection, successSection].forEach(s => s?.classList.add('hidden'));
  section?.classList.remove('hidden');
}
