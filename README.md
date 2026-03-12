# JobSensei - AI-Powered Job Application Suite

JobSensei is a production-ready, AI-powered toolset designed to simplify your job application process. It consists of two main components:

- **Resume Matcher (`matcher/`)**: A Python-based CLI tool that scores your resume against job descriptions with deep analytical feedback.
- **JobSensei Extension (`extension/`)**: A Chrome extension that uses AI to automatically fill out job application forms based on your resume and user profile.

---

## 1. Resume Matcher

Using advanced analytical reasoning (via Groq Llama 3), this tool provides deep, evidence-based matching between your resume and a job description.

### Key Features

- **Double-Path Scoring**: Match Score (ATS/Keyword density) and Qualification Score (Core requirements).
- **Evidence-Based Feedback**: Specific "Evidence Found" snippets from your resume to justify scores.
- **Actionable Roadmap**: Prioritized list of recommendations to optimize your resume.
- **Structured Export**: Results saved in both beautiful terminal reports and JSON.

### Installation & Setup

1. **Navigate to the matcher directory**:
   ```bash
   cd matcher
   ```
2. **Set up a virtual environment**:
   ```bash
   python3 -m venv .venv
   source .venv/bin/activate
   ```
3. **Install dependencies**:
   ```bash
   pip install -r requirements.txt
   ```
4. **Configure Environment**: Create a `.env` file in the `matcher/` directory:
   ```env
   GROQ_API_KEY=your_api_key_here
   ```

### Usage

```bash
python3 main.py --resume data/my_resume.pdf --jd data/job_description.txt
```

---

## 2. JobSensei Extension (Chrome Extension)

A powerful browser tool to automate job application forms with AI precision.

### Key Features

- **Intelligent Field Detection**: Automatically extracts questions, input types, and options from any webpage.
- **AI Form Autofill**: Generates context-aware answers based on your resume and personal preferences.
- **User Profile Management**: Save personal details (demographics, links, salary expectations) that aren't on your resume for more accurate fills.
- **Answer Review**: Preview and edit AI-generated answers in the extension popup before they are filled into the form.

### Build & Installation

1. **Navigate to the extension directory**:
   ```bash
   cd extension
   ```
2. **Install Node dependencies**:
   ```bash
   npm install
   ```
3. **Build the extension**:
   ```bash
   npm run build
   ```

### Loading into Chrome

1. Open Chrome and navigate to `chrome://extensions/`.
2. Enable **Developer mode** (toggle in the top right).
3. Click **Load unpacked**.
4. Select the `extension/dist` folder from this repository.
5. Click the extension icon and set your **Groq API Key** in the settings.

## 📄 License

MIT
