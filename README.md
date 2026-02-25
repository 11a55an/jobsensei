# JobSensei - AI-Powered Resume & Job Matcher

JobSensei is a production-ready, LLM-powered tool designed to bridge the gap between candidate resumes and job descriptions. Using advanced analytical reasoning (via Groq Llama 3), it provides deep, evidence-based matching and actionable feedback.

## Key Features

- **Double-Path Scoring System**:
  - **Match Score**: Analyzes ATS compatibility, keyword density, experience alignment, and professional formatting (measurable results, action verbs).
  - **Qualification Score**: Focuses strictly on the core technical and educational requirements.
- **Deep Analytical Insights**: Unlike basic keyword matching, JobSensei uses LLMs to understand context, leadership, and technical nuances.
- **Evidence-Based Feedback**: For every score, the AI provides specific "Evidence Found" (snippets/quotes from the resume) to justify its assessment.
- **Actionable Roadmap**: Receive a prioritized list of missing items and recommendations to optimize your resume for a specific role.
- **Detailed Terminal Reports**: Beautifully formatted CLI output for immediate feedback.
- **Structured JSON Export**: Full analysis results saved for programmatic integration.

## Installation

1. **Clone the repository**:

   ```bash
   git clone <repo-url>
   cd resume-matcher
   ```

2. **Set up a virtual environment** (recommended):

   ```bash
   python3 -m venv .venv
   source .venv/bin/activate  # On Windows use: .venv\Scripts\activate
   ```

3. **Install dependencies**:

   ```bash
   pip install -r requirements.txt
   ```

4. **Configure Environment**:
   Create a `.env` file in the root directory and add your Groq API Key:
   ```env
   GROQ_API_KEY=your_api_key_here
   ```

## Usage

Run the analysis by providing paths to your resume (PDF or TXT) and the job description (TXT):

```bash
python3 main.py --resume data/my_resume.pdf --jd data/job_description.txt
```

### Options

- `--resume`: Path to the resume file (Required).
- `--jd`: Path to the job description file (Required).
- `--output`: Path to save the JSON analysis (Default: `jobsensei_analysis.json`).

## 📄 License

MIT
