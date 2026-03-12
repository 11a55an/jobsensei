export {};

// Background script for JobSensei extension
// Handles long-running AI tasks to prevent popup closure issues

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "PARSE_RESUME") {
    handleResumeParsing(request.text, sendResponse);
    return true; // Keep channel open for async response
  } else if (request.action === "GET_ANSWERS") {
    handleGetAnswers(request.formStructure, request.resumeData, sendResponse);
    return true;
  }
});

async function handleGetAnswers(formStructure: any[], resumeData: any, sendResponse: (response: any) => void) {
  try {
    const storage = await chrome.storage.local.get(['userProfileData']);
    const userProfileData = storage.userProfileData || {};
    
    const answers = await getAnswersFromAI(formStructure, resumeData, userProfileData);
    sendResponse({ status: "success", data: answers });
  } catch (error: any) {
    console.error("Background answer generation error:", error);
    sendResponse({ status: "error", message: error.message });
  }
}

async function handleResumeParsing(text: string, sendResponse: (response: any) => void) {
  try {
    const data = await parseResumeWithGroq(text);
    // data should now contain { resumeData, userProfile }
    
    // Save to storage
    await chrome.storage.local.set({ 
      parsedResumeData: data.resumeData,
      userProfileData: data.userProfile 
    });
    
    sendResponse({ status: "success", data: data.resumeData });
  } catch (error: any) {
    console.error("Background parsing error:", error);
    sendResponse({ status: "error", message: error.message });
  }
}

async function parseResumeWithGroq(text: string): Promise<any> {
  const settings = await chrome.storage.sync.get(['groqApiKey']);
  const apiKey = settings.groqApiKey;

  if (!apiKey) {
    throw new Error("Please set your Groq API Key in settings.");
  }

  const prompt = `
    You are an expert resume parser. Extract information from the provided resume text into a strictly valid JSON format.
    
    JSON Schema:
    {
        "resumeData": {
            "contact": {
                "name": "string",
                "email": "string",
                "phone": "string",
                "location": "string",
                "linkedin": "string",
                "github": "string",
                "portfolio": "string"
            },
            "summary": "string",
            "skills": ["string"],
            "experience": [
                {
                    "company": "string",
                    "position": "string",
                    "dates": "string",
                    "highlights": ["string"]
                }
            ],
            "education": [
                {
                    "institution": "string",
                    "degree": "string",
                    "major": "string",
                    "dates": "string",
                    "gpa": "string"
                }
            ]
        },
        "userProfile": {
            "gender": "string",
            "ethnicity": "string",
            "veteranStatus": "string",
            "disabilityStatus": "string",
            "militaryStatus": "string",
            "noticePeriod": "string",
            "authorizationToWork": "string",
            "currentSalary": "string",
            "expectedSalary": "string",
            "openToRelocation": "string",
            "languages": ["string"],
            "dateOfBirth": "string",
            "drivingLicense": "string",
            "securityClearance": "string"
        }
    }

    Resume Text:
    ---
    ${text}
    ---
  `;

  const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${apiKey}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model: "llama-3.3-70b-versatile",
      messages: [
        { role: "system", content: "You are a professional resume parser. Output ONLY valid JSON." },
        { role: "user", content: prompt }
      ],
      response_format: { type: "json_object" }
    })
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.error?.message || "Groq API request failed");
  }

  const result = await response.json();
  return JSON.parse(result.choices[0].message.content);
}

async function getAnswersFromAI(formStructure: any[], resumeData: any, userProfileData: any): Promise<any> {
  const settings = await chrome.storage.sync.get(['groqApiKey']);
  const apiKey = settings.groqApiKey;

  if (!apiKey) {
    throw new Error("Please set your Groq API Key in settings.");
  }

  const prompt = `
    You are an assistant that helps fill out job application forms.
    Using the provided resume data and user profile data, generate answers for the following form fields.
    
    Resume Data:
    ${JSON.stringify(resumeData, null, 2)}
    
    User Profile Data (Personal details, demographics, etc):
    ${JSON.stringify(userProfileData, null, 2)}
    
    Form Fields:
    ${JSON.stringify(formStructure, null, 2)}
    
    Instructions:
    - Output ONLY a JSON object where keys are the field "label" or "name" and values are the generated answers.
    - For select/dropdown fields, choose the most appropriate option from the "options" provided.
    - For radio/checkbox fields, provide "true", "false", "yes", or "no".
    - If you don't have enough information for a field, provide an empty string or a reasonable default (e.g., "N/A").
    
    Example output format:
    {
      "First Name": "John",
      "Last Name": "Doe",
      "Email": "john.doe@example.com",
      "Do you require visa sponsorship?": "No",
      "Gender": "Male",
      "Github URL": "https://github.com/johndoe"
    }
  `;

  const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${apiKey}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model: "llama-3.3-70b-versatile",
      messages: [
        { role: "system", content: "You are a professional job application assistant. Output ONLY valid JSON." },
        { role: "user", content: prompt }
      ],
      response_format: { type: "json_object" }
    })
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.error?.message || "Groq API request failed");
  }

  const result = await response.json();
  try {
    return JSON.parse(result.choices[0].message.content);
  } catch (e) {
    return result.choices[0].message.content;
  }
}
