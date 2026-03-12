from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional

class ContactInfo(BaseModel):
    name: str = Field(..., description="Full name of the candidate")
    email: Optional[EmailStr] = Field(None, description="Email address")
    phone: Optional[str] = Field(None, description="Phone number")
    linkedin: Optional[str] = Field(None, description="LinkedIn profile URL")
    website: Optional[str] = Field(None, description="Personal website or portfolio URL")

class Experience(BaseModel):
    company: str = Field(..., description="Name of the company or organization")
    position: str = Field(..., description="Job title")
    location: Optional[str] = Field(None, description="Job location")
    dates: str = Field(..., description="Start and end dates")
    highlights: List[str] = Field(default_factory=list, description="Key responsibilities and achievements")

class Education(BaseModel):
    institution: str = Field(..., description="Name of the university or school")
    degree: str = Field(..., description="Degree obtained (e.g., B.S., M.S., PhD)")
    major: str = Field(..., description="Field of study")
    location: Optional[str] = Field(None, description="Institution location")
    dates: str = Field(..., description="Dates of attendance")
    gpa: Optional[str] = Field(None, description="Grade point average")

class Project(BaseModel):
    name: str = Field(..., description="Name of the project")
    description: str = Field(..., description="Brief description of the project")
    technologies: List[str] = Field(default_factory=list, description="Technologies used in the project")

class ResumeSchema(BaseModel):
    contact: ContactInfo
    summary: Optional[str] = Field(None, description="Professional summary or objective")
    skills: List[str] = Field(default_factory=list, description="List of technical and soft skills")
    experience: List[Experience] = Field(default_factory=list, description="Professional work history")
    education: List[Education] = Field(default_factory=list, description="Academic background")
    projects: List[Project] = Field(default_factory=list, description="Personal or academic projects")
    certifications: List[str] = Field(default_factory=list, description="Professional certifications")
    languages: List[str] = Field(default_factory=list, description="Languages spoken")
    file_type: Optional[str] = Field(None, description="Original file extension")
    word_count: int = Field(0, description="Resume word count")

class JobDescriptionSchema(BaseModel):
    title: str = Field(..., description="Job title")
    company: Optional[str] = Field(None, description="Company name")
    location: Optional[str] = Field(None, description="Job location")
    skills_required: List[str] = Field(default_factory=list, description="Required skills (hard, soft, technical)")
    experience_required: str = Field(..., description="Years or type of experience required")
    responsibilities: List[str] = Field(default_factory=list, description="Key job responsibilities")
    qualifications_required: List[str] = Field(default_factory=list, description="Educational or certification requirements")

class ScoringFactor(BaseModel):
    score: float = Field(..., description="Percentage score for this factor (0-100)")
    weight: float = Field(..., description="Weight of this factor in the total score")
    feedback: str = Field(..., description="Detailed analytical feedback")
    evidence: List[str] = Field(default_factory=list, description="Specific evidence or quotes from the resume justifying the score")
    missing: List[str] = Field(default_factory=list, description="Missing elements or areas for improvement")

class ScoreOneReport(BaseModel):
    ats_best_practices: ScoringFactor  # 10%
    keywords_skills: ScoringFactor    # 30%
    experience_abilities: ScoringFactor # 25%
    requirements_qualifications: ScoringFactor # 25%
    word_count: ScoringFactor         # 5%
    measurable_results: ScoringFactor  # 2.5%
    action_verbs: ScoringFactor       # 2.5%
    total_match_score: float = Field(..., description="Final Resume + Job Match Score (0-100)")

class ScoreTwoReport(BaseModel):
    skills: ScoringFactor             # 40%
    experience_expertise: ScoringFactor # 40%
    requirements_qualifications: ScoringFactor # 20%
    total_qualification_score: float = Field(..., description="Final Qualifications + Job Match Score (0-100)")

class JobSenseiAnalysis(BaseModel):
    resume_analysis: ResumeSchema
    job_analysis: JobDescriptionSchema
    score_one: ScoreOneReport
    score_two: ScoreTwoReport
    recommendations: List[str] = Field(default_factory=list, description="Overal recommendations for improvement")
