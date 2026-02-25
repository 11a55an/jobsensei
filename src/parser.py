import os
import fitz
import json
import logging
import re
from typing import Dict, Any, Optional
from groq import Groq
from tenacity import retry, stop_after_attempt, wait_exponential
from src.models import ResumeSchema

# Setup logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger("ResumeParser")

class ResumeParser:
    def __init__(self, api_key: Optional[str] = None):
        self.api_key = api_key or os.getenv("GROQ_API_KEY")
        if not self.api_key:
            logger.warning("GROQ_API_KEY not found in environment or passed to constructor.")
        
        self.client = Groq(api_key=self.api_key)
        self.model = "llama-3.3-70b-versatile"

    def extract_text(self, file_path: str) -> str:
        """Extracts text from a PDF or text file."""
        logger.info(f"Extracting text from: {file_path}")
        if file_path.endswith(".pdf"):
            return self.extract_text_from_pdf(file_path)
        else:
            try:
                with open(file_path, "r") as f:
                    return f.read()
            except Exception as e:
                logger.error(f"Error reading text file: {e}")
                return ""

    def extract_text_from_pdf(self, pdf_path: str) -> str:
        """Extracts text from a PDF file using PyMuPDF."""
        text = ""
        try:
            doc = fitz.open(pdf_path)
            for page in doc:
                text += page.get_text()
            doc.close()
        except Exception as e:
            logger.error(f"Error reading PDF {pdf_path}: {e}")
        return text

    @retry(stop=stop_after_attempt(3), wait=wait_exponential(multiplier=1, min=4, max=10))
    def _get_llm_response(self, text: str) -> str:
        """Sends text to Groq and gets a JSON response."""
        prompt = f"""
        You are an expert resume parser with a high level of analytical reasoning. 
        Extract information from the provided resume text into a strictly valid JSON format.
        
        Guidelines:
        1. Capture complexity: Don't just list skills; notice the context (e.g., "Led a team of 5" vs "Worked in a team").
        2. Extract specific technical versions where mentioned (e.g., "Python 3.10", "React 18").
        3. Identify measurable achievements (e.g., "reduced latency by 30%").
        4. Organize the summary to reflect the candidate's core value proposition.

        JSON Schema:
        {{
            "contact": {{
                "name": "string",
                "email": "string",
                "phone": "string",
                "linkedin": "string",
                "website": "string"
            }},
            "summary": "string",
            "skills": ["string"],
            "experience": [
                {{
                    "company": "string",
                    "position": "string",
                    "location": "string",
                    "dates": "string",
                    "highlights": ["string"]
                }}
            ],
            "education": [
                {{
                    "institution": "string",
                    "degree": "string",
                    "major": "string",
                    "location": "string",
                    "dates": "string",
                    "gpa": "string"
                }}
            ],
            "projects": [
                {{
                    "name": "string",
                    "description": "string",
                    "technologies": ["string"]
                }}
            ],
            "certifications": ["string"],
            "languages": ["string"]
        }}

        Resume Text:
        ---
        {text}
        ---

        Extracted JSON:
        """
        
        chat_completion = self.client.chat.completions.create(
            messages=[
                {
                    "role": "system",
                    "content": "You are a professional resume parser. You must strictly output ONLY JSON. No explanations, no preamble."
                },
                {
                    "role": "user",
                    "content": prompt,
                }
            ],
            model=self.model,
            response_format={"type": "json_object"},
        )
        return chat_completion.choices[0].message.content

    def parse(self, file_path: str) -> Dict[str, Any]:
        """Full resume parsing pipeline using Groq LLM."""
        if not self.api_key:
            return {"error": "GROQ_API_KEY is required for generalized parsing."}

        raw_text = self.extract_text(file_path)
        if not raw_text:
            return {"error": f"Failed to extract text from {file_path}"}

        word_count = len(re.findall(r'\w+', raw_text))
        file_type = os.path.splitext(file_path)[1].lower()

        logger.info("Sending resume text to Groq for parsing...")
        try:
            llm_response = self._get_llm_response(raw_text)
            parsed_data = json.loads(llm_response)
            
            # Add metadata
            parsed_data["file_type"] = file_type
            parsed_data["word_count"] = word_count
            
            # Validate with Pydantic
            validated_data = ResumeSchema(**parsed_data)
            return validated_data.model_dump()
            
        except Exception as e:
            logger.error(f"Error during LLM parsing or validation: {e}")
            return {"error": str(e)}

    def parse_job_description(self, file_path: str) -> Dict[str, Any]:
        """Parses a job description using Groq LLM."""
        if not self.api_key:
            return {"error": "GROQ_API_KEY is required for generalized parsing."}

        raw_text = self.extract_text(file_path)
        if not raw_text:
            return {"error": f"Failed to extract text from {file_path}"}

        logger.info("Sending job description text to Groq for parsing...")
        
        prompt = f"""
        You are a highly analytical job description parser. 
        Extract Information from the following Job Description into a strictly valid JSON format.
        
        Guidelines:
        1. Differentiate between "required" and "preferred" skills in your analysis.
        2. Extract the core mission or primary objective of the role.
        3. Identify specific tools, methodologies, or tech stacks mentioned.

        JSON Schema:
        {{
            "title": "string",
            "company": "string",
            "location": "string",
            "skills_required": ["string"],
            "experience_required": "string",
            "responsibilities": ["string"],
            "qualifications_required": ["string"]
        }}

        Job Description Text:
        ---
        {raw_text}
        ---

        Extracted JSON:
        """

        try:
            chat_completion = self.client.chat.completions.create(
                messages=[
                    {"role": "system", "content": "You are a professional job description parser. Output ONLY valid JSON."},
                    {"role": "user", "content": prompt}
                ],
                model=self.model,
                response_format={"type": "json_object"},
            )
            parsed_data = json.loads(chat_completion.choices[0].message.content)
            
            # Validate with Pydantic
            from src.models import JobDescriptionSchema
            validated_data = JobDescriptionSchema(**parsed_data)
            return validated_data.model_dump()
            
        except Exception as e:
            logger.error(f"Error during JD LLM parsing or validation: {e}")
            return {"error": str(e)}

if __name__ == "__main__":
    from dotenv import load_dotenv
    load_dotenv()
    
    import sys
    if len(sys.argv) > 1:
        parser = ResumeParser()
        result = parser.parse(sys.argv[1])
        print(json.dumps(result, indent=4))
