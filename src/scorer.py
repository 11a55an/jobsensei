import os
import json
import logging
from typing import Dict, Any
from groq import Groq
from src.models import (
    ResumeSchema, JobDescriptionSchema, ScoreOneReport, 
    ScoreTwoReport, ScoringFactor, JobSenseiAnalysis
)

logger = logging.getLogger("Scorer")

class JobSenseiScorer:
    def __init__(self, api_key: str = None):
        self.api_key = api_key or os.getenv("GROQ_API_KEY")
        self.client = Groq(api_key=self.api_key)
        self.model = "llama-3.3-70b-versatile"

    def _get_llm_evaluation(self, resume: Dict[str, Any], jd: Dict[str, Any]) -> Dict[str, Any]:
        """Uses LLM to evaluate subjective factors like measurable results and action verbs."""
        prompt = f"""
        Compare the following Resume with the Job Description. 
        Evaluate the following factors using the provided rubrics. For each factor, provide:
        - score: A percentage (0-100)
        - feedback: A detailed, professional explanation of the score
        - evidence: Specific quotes or facts from the resume that justify the score
        - missing: Clear, actionable items that are absent from the resume

        RUBRIC:
        1. ATS Best Practices:
           - 100%: Includes Phone, Email, LinkedIn, clear section headings, parseable structure.
           - <50%: Missing vital contact info or complex formatting that breaks parsers.
        2. Keywords & Skills Match:
           - 100%: 90%+ technical and soft skills from JD are present with context.
           - 60%: High-level matches but missing specific versions or complementary tools.
        3. Experience & Abilities:
           - 100%: Evidence of performing 90%+ of JD responsibilities in previous roles.
           - 70%: Strong theoretical alignment but lacking specific industry or scale experience.
        4. Requirements & Qualifications:
           - 100%: Meets all education, certification, and years-of-experience requirements.
        5. Measurable Results:
           - 100%: 5+ distinct, quantified achievements (e.g., "$2M saved", "20% growth").
           - 0%: No numbers or metrics mentioned.
        6. Action Verbs:
           - 100%: 15+ strong, varied action verbs (e.g., "Spearheaded", "Orchestrated").
           - <50%: Passive language or repeated simple verbs like "Worked on".

        Resume Data:
        {json.dumps(resume, indent=2)}

        Job Description Data:
        {json.dumps(jd, indent=2)}

        Return ONLY a JSON object with this structure:
        {{
            "ats": {{"score": float, "feedback": "string", "evidence": ["string"], "missing": ["string"]}},
            "skills": {{"score": float, "feedback": "string", "evidence": ["string"], "missing": ["string"]}},
            "experience": {{"score": float, "feedback": "string", "evidence": ["string"], "missing": ["string"]}},
            "requirements": {{"score": float, "feedback": "string", "evidence": ["string"], "missing": ["string"]}},
            "results": {{"score": float, "feedback": "string", "evidence": ["string"], "missing": ["string"]}},
            "verbs": {{"score": float, "feedback": "string", "evidence": ["string"], "missing": ["string"]}},
            "cliches": ["string"],
            "recommendations": ["string"]
        }}
        """
        
        try:
            chat_completion = self.client.chat.completions.create(
                messages=[
                    {"role": "system", "content": "You are an elite talent auditor and ATS expert. Provide deep, specific analysis. Output ONLY valid JSON."},
                    {"role": "user", "content": prompt}
                ],
                model=self.model,
                response_format={"type": "json_object"},
            )
            return json.loads(chat_completion.choices[0].message.content)
        except Exception as e:
            logger.error(f"Error during LLM evaluation: {e}")
            return {}

    def calculate_scores(self, resume_data: Dict[str, Any], jd_data: Dict[str, Any]) -> JobSenseiAnalysis:
        eval_data = self._get_llm_evaluation(resume_data, jd_data)
        
        # Word Count Score (Factor 5, Weight 5%)
        wc = resume_data.get("word_count", 0)
        wc_score = 0
        if wc >= 750: wc_score = 100
        elif wc >= 400: wc_score = 70
        else: wc_score = 30
        
        def pull_factor(key: str, weight: float) -> ScoringFactor:
            data = eval_data.get(key, {})
            return ScoringFactor(
                score=data.get("score", 0),
                weight=weight,
                feedback=data.get("feedback", "No feedback provided."),
                evidence=data.get("evidence", []),
                missing=data.get("missing", [])
            )

        # Factor 1: Score One (Resume + Job Match)
        s1_ats = pull_factor("ats", 10.0)
        s1_skills = pull_factor("skills", 30.0)
        s1_exp = pull_factor("experience", 25.0)
        s1_req = pull_factor("requirements", 25.0)
        s1_results = pull_factor("results", 2.5)
        s1_verbs = pull_factor("verbs", 2.5)
        
        s1_wc = ScoringFactor(
            score=wc_score,
            weight=5.0,
            feedback=f"Word count is {wc}. Professional resumes typically range from 750-2000 words to provide sufficient detail for both ATS and humans.",
            evidence=[f"Calculated word count: {wc}"],
            missing=[] if wc >= 400 else ["Word count is significantly below the recommended threshold of 400-750 words."]
        )

        total_s1 = (
            (s1_ats.score * 0.10) + (s1_skills.score * 0.30) + 
            (s1_exp.score * 0.25) + (s1_req.score * 0.25) + 
            (s1_wc.score * 0.05) + (s1_results.score * 0.025) + 
            (s1_verbs.score * 0.025)
        )

        score_one = ScoreOneReport(
            ats_best_practices=s1_ats,
            keywords_skills=s1_skills,
            experience_abilities=s1_exp,
            requirements_qualifications=s1_req,
            word_count=s1_wc,
            measurable_results=s1_results,
            action_verbs=s1_verbs,
            total_match_score=round(total_s1, 2)
        )

        # Factor 2: Score Two (Qualifications + Job Match)
        # Weights: Skills 40%, Experience 40%, Requirements 20%
        s2_skills = pull_factor("skills", 40.0)
        s2_exp = pull_factor("experience", 40.0)
        s2_req = pull_factor("requirements", 20.0)

        total_s2 = (s2_skills.score * 0.40) + (s2_exp.score * 0.40) + (s2_req.score * 0.20)

        score_two = ScoreTwoReport(
            skills=s2_skills,
            experience_expertise=s2_exp,
            requirements_qualifications=s2_req,
            total_qualification_score=round(total_s2, 2)
        )

        return JobSenseiAnalysis(
            resume_analysis=ResumeSchema(**resume_data),
            job_analysis=JobDescriptionSchema(**jd_data),
            score_one=score_one,
            score_two=score_two,
            recommendations=eval_data.get("recommendations", [])
        )
