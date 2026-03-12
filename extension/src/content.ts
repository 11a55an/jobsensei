export {};

interface FieldMappings {
  [key: string]: string[];
}

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  console.log("Content script received message:", request);
  if (request.action === "FILL_FORM") {
    console.log("Filling form with data:", request.data);
    fillForm(request.data);
    sendResponse({ status: "success" });
  } else if (request.action === "EXTRACT_FORM") {
    console.log("Extracting form structure...");
    const formStructure = extractFormStructure();
    console.log("Extracted structure:", formStructure);
    sendResponse({ formStructure });
  }
  return true; 
});

interface FormField {
  id: string;
  name: string;
  type: string;
  label: string;
  placeholder: string;
  options?: string[];
}

function extractFormStructure(): FormField[] {
  const fields: FormField[] = [];
  const inputs = document.querySelectorAll('input, textarea, select') as NodeListOf<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>;

  inputs.forEach((input, index) => {
    // Skip hidden fields and buttons
    if (input.type === 'hidden' || input.type === 'submit' || input.type === 'button') return;

    const field: FormField = {
      id: input.id || `field-${index}`,
      name: input.name || "",
      type: input.type,
      label: findLabelText(input),
      placeholder: (input as HTMLInputElement).placeholder || ""
    };

    if (input.tagName === 'SELECT') {
      const select = input as HTMLSelectElement;
      field.options = Array.from(select.options).map(opt => opt.text.trim());
      field.type = 'select';
    } else if (input.type === 'radio' || input.type === 'checkbox') {
      // For radio/checkbox, we might want to group them, but for now let's just get the label
      field.label = findLabelText(input);
    }

    fields.push(field);
  });

  return fields;
}

function fillForm(data: any): void {
  if (!data) return;

  // data is now expected to be an object mapping field identifiers (label or name) to values
  const inputs = document.querySelectorAll('input, textarea, select') as NodeListOf<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>;
  
  inputs.forEach(input => {
    const label = findLabelText(input).toLowerCase();
    const name = (input.name || "").toLowerCase();
    const placeholder = ((input as HTMLInputElement).placeholder || "").toLowerCase();

    // Find the best match in the data
    for (const [key, value] of Object.entries(data)) {
      const lowerKey = key.toLowerCase();
      if (label.includes(lowerKey) || name.includes(lowerKey) || placeholder.includes(lowerKey) || lowerKey.includes(label) && label.length > 3) {
        setInputValue(input, value as string);
        break;
      }
    }
  });

  // 2. Special handling for Greenhouse/Lever specific selectors if needed
  handleATSspecifics(data);
}

function findLabelText(input: HTMLElement): string {
  // Try finding label by for attribute
  if (input.id) {
    const label = document.querySelector(`label[for="${input.id}"]`) as HTMLElement;
    if (label) return label.innerText.trim();
  }
  // Try finding parent label
  const parentLabel = input.closest('label');
  if (parentLabel) return (parentLabel as HTMLElement).innerText.trim();
  
  // Try finding preceding text or sibling label
  const container = input.parentElement;
  if (container) {
    const labelElement = container.querySelector('label');
    if (labelElement) return labelElement.innerText.trim();
  }

  return "";
}

function setInputValue(input: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement, value: string): void {
  if (input.tagName === 'SELECT') {
    const select = input as HTMLSelectElement;
    for (let i = 0; i < select.options.length; i++) {
      if (select.options[i].text.toLowerCase().includes(value.toLowerCase()) || 
          select.options[i].value.toLowerCase().includes(value.toLowerCase())) {
        select.selectedIndex = i;
        break;
      }
    }
  } else if (input.type === 'checkbox' || input.type === 'radio') {
    const lowerValue = value.toLowerCase();
    if (lowerValue === 'true' || lowerValue === 'yes' || lowerValue === '1') {
      (input as HTMLInputElement).checked = true;
    } else if (lowerValue === 'false' || lowerValue === 'no' || lowerValue === '0') {
      (input as HTMLInputElement).checked = false;
    }
  } else {
    input.value = value;
  }
  
  // Trigger events so site picks up movement
  input.dispatchEvent(new Event('input', { bubbles: true }));
  input.dispatchEvent(new Event('change', { bubbles: true }));
}

function handleATSspecifics(data: any): void {
  // Greenhouse specific
  if (window.location.hostname.includes('greenhouse.io')) {
    // Add any greenhouse specific logic here
  }
  
  // Lever specific
  if (window.location.hostname.includes('lever.co')) {
    // Add any lever specific logic here
  }
}
