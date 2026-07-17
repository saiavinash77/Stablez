"""
AI Interview Service — The heart of the platform.

Uses NVIDIA NIM for LLM inference. NIM exposes an OpenAI-compatible API at
/chat/completions with JSON mode.
"""

import json
import uuid
from typing import List, Dict, Any, Optional
import httpx

from app.core.config import settings


# ---------- NVIDIA NIM configuration ----------
# NIM exposes an OpenAI-compatible API at:
#   Direct: https://integrate.api.nvidia.com/v1
# Model examples: meta/llama3-70b-instruct, microsoft/phi-3-medium-4k-instruct

NIM_BASE_URL = settings.NVIDIA_NIM_BASE_URL
NIM_API_KEY = settings.NVIDIA_NIM_API_KEY
NIM_MODEL = settings.NVIDIA_NIM_MODEL


def _build_nim_payload(messages: List[Dict[str, str]], temperature: float = 0.7) -> dict:
    """Build request payload for NVIDIA NIM (OpenAI-compatible)."""
    return {
        "model": NIM_MODEL,
        "messages": messages,
        "temperature": temperature,
        "max_tokens": 2048,
        "response_format": {"type": "json_object"},
    }


def _parse_nim_response(response_data: dict) -> dict:
    """Extract JSON content from NIM response."""
    try:
        content = response_data["choices"][0]["message"]["content"]
        return json.loads(content)
    except (KeyError, json.JSONDecodeError) as e:
        print(f"NIM response parse error: {e}")
        raise


# ---------- Prompts (centralized, editable) ----------

QUESTION_GENERATION_PROMPT = """You are a senior technical interviewer with 15 years of experience hiring at top-tier companies.

Your task: Generate ONE challenging but fair interview question for a candidate.

Candidate Profile:
- Role: {role}
- Strong skills: {strong_skills}
- Mid-level skills: {mid_skills}
- Weak skills: {weak_skills}
- Past experience: {past_roles}
- Projects: {projects}
- Situation / Layoff Reason: {situation}

Interview Context:
- Question number: {question_number} of 5
- Previous questions: {previous_questions}
- Interview type: {interview_type}

Rules:
1. Ask ONE question only. Do not ask multiple questions.
2. The question should test depth, not trivia.
3. If question_number <= 2, focus on strong skills. If >= 4, probe weak skills gently.
4. For "coding" type, ask an algorithmic or system design problem.
5. For "behavioral" type, ask about leadership, conflict, or teamwork.
6. Return ONLY valid JSON with no markdown formatting.

Expected JSON format:
{{
  "question_text": "The actual question text here",
  "expected_topics": ["topic1", "topic2"],
  "difficulty": "easy|medium|hard",
  "question_type": "technical|behavioral|system_design"
}}"""


ANSWER_EVALUATION_PROMPT = """You are a senior technical interviewer evaluating a candidate's answer.

Question: {question_text}
Expected topics: {expected_topics}

Candidate's Answer:
{answer_text}

Evaluate the answer on these dimensions (1-5 scale, 1 = poor, 5 = excellent):

1. ACCURACY: Is the answer technically correct? Does it demonstrate correct understanding?
2. CLARITY: Is the answer well-structured and easy to follow? Is communication effective?
3. PROBLEM_SOLVING: Does the candidate show structured thinking? Do they consider edge cases? Is there a logical approach?

Return ONLY valid JSON with no markdown:
{{
  "scores": {{
    "accuracy": 1-5,
    "clarity": 1-5,
    "problem_solving": 1-5
  }},
  "reasoning": "Detailed explanation of why you gave these scores",
  "follow_up_question": "A natural follow-up question to probe deeper",
  "key_strengths": ["what the candidate did well"],
  "key_gaps": ["what the candidate missed or could improve"]
}}"""


INTERVIEW_SUMMARY_PROMPT = """Based on the complete interview transcript below, provide a comprehensive assessment.

Candidate Profile:
- Skills: {skills}
- Experience: {experience}

Interview Transcript:
{transcript}

Provide:
1. Overall score (sum of average accuracy + clarity + problem_solving, out of 20)
2. Key strengths (3-5 bullet points)
3. Key weaknesses / gaps (3-5 bullet points)
4. Recommended role fit (e.g., "Strong fit for Senior Frontend Engineer")
5. Suggested improvements (3 actionable next steps)

Return ONLY valid JSON:
{{
  "overall_score": float (0-20),
  "scores": {{
    "accuracy": float (0-5),
    "clarity": float (0-5),
    "problem_solving": float (0-5)
  }},
  "strengths": ["string", "string"],
  "weaknesses": ["string", "string"],
  "recommended_role_fit": "string",
  "suggested_improvements": ["string", "string"]
}}"""


CODING_EVALUATION_PROMPT = """Evaluate this coding solution.

Problem: {problem_description}
Language: {language}

Candidate's Code:
```{language}
{code}
```

Explanation provided by candidate:
{explanation}

Evaluate on:
1. CORRECTNESS: Does the code solve the problem? (1-5)
2. EFFICIENCY: Time/space complexity. Optimal solution? (1-5)
3. CODE_QUALITY: Readability, naming, structure. (1-5)
4. EXPLANATION_CLARITY: How well did they explain? (1-5)

Return JSON:
{{
  "scores": {{
    "correctness": 1-5,
    "efficiency": 1-5,
    "code_quality": 1-5,
    "explanation_clarity": 1-5
  }},
  "reasoning": "detailed feedback",
  "suggested_improvements": ["string"]
}}"""

RECRUITER_QUERY_PARSER_PROMPT = """You are a recruiter's assistant that parses natural language hiring queries into structured filters.

Recruiter's Query: {query}

Parse the query into these fields (return JSON):
- role: desired job role (string) or null
- min_years_experience: integer minimum years of experience or null
- context_keywords: comma-separated string of keywords for skills/projects (e.g., "computer vision, deep learning, OpenCV") or null

Rules:
- Extract explicit role (e.g., "DevOps Engineer", "ML Engineer")
- Extract minimum years of experience (e.g., "3+ years" → 3)
- Extract all relevant keywords for skills, projects, or technologies (e.g., "AWS, Terraform, CI/CD" or "computer vision, OpenCV")
- Keep it simple and accurate!

Example 1:
Query: "I need a DevOps Engineer with 4+ years of experience, AWS, Terraform, and CI/CD skills"
Returns:
{{
  "role": "DevOps Engineer",
  "min_years_experience": 4,
  "context_keywords": "AWS, Terraform, CI/CD"
}}

Example 2:
Query: "ML Engineer with 3+ years experience who worked on computer vision projects"
Returns:
{{
  "role": "Machine Learning Engineer",
  "min_years_experience": 3,
  "context_keywords": "computer vision, deep learning, OpenCV"
}}

Example 3:
Query: "Senior Frontend Engineer with React, TypeScript"
Returns:
{{
  "role": "Senior Frontend Engineer",
  "min_years_experience": null,
  "context_keywords": "React, TypeScript"
}}

Only return the JSON, no extra text!"""

CANDIDATE_SCORING_PROMPT = """You are a hiring assistant that scores candidates against a recruiter's requirements.

Recruiter's Requirements (parsed):
{requirements}

Candidate's Profile:
- Name: {name}
- Skills: {skills}
- Past Roles: {past_roles}
- Projects: {projects}
- Overall Interview Score: {interview_score}

Score the candidate on a scale of 0-100 based on how well they match the requirements, then write a short explanation of why.

Return JSON:
{{
  "match_score": 0-100,
  "explanation": "Short explanation of match"
}}"""

BATCH_CANDIDATE_SCORING_PROMPT = """You are a hiring assistant that scores multiple candidates at once against a recruiter's original request.

Recruiter's Original Request:
{original_query}

Candidates to Score (each with unique candidate_id):
{candidates_json}

Instructions:
1. Score each candidate on a scale of 0-100 based on how relevant their experience is to the recruiter's request
2. Write a 1-2 sentence explanation for each score
3. Return ONLY a valid JSON array of objects, no extra text

Expected JSON Output Format:
[
  {{
    "candidate_id": "uuid-string-here",
    "match_score": 0-100,
    "explanation": "Why this score was given"
  }},
  ...
]"""


# ---------- AI Client ----------

class AIInterviewService:
    def __init__(self):
        self.api_key = settings.NVIDIA_NIM_API_KEY
        self.model = settings.NVIDIA_NIM_MODEL
        self.base_url = settings.NVIDIA_NIM_BASE_URL
    
    async def _call_llm(self, messages: List[Dict[str, str]], temperature: float = 0.7) -> dict:
        """Call NVIDIA NIM or a Headroom proxy for token reduction. OpenAI-compatible API."""
        if settings.AI_DEMO_MODE:
            print("AI_DEMO_MODE enabled - returning fallback responses")
            raise RuntimeError("Demo mode - using fallback responses")

        if settings.HEADROOM_ENABLED:
            headers = {
                "Authorization": f"Bearer {settings.HEADROOM_API_KEY or settings.NVIDIA_NIM_API_KEY}",
                "Content-Type": "application/json",
            }
            payload = _build_nim_payload(messages, temperature)
            if settings.HEADROOM_MODEL:
                payload["model"] = settings.HEADROOM_MODEL
            try:
                async with httpx.AsyncClient(timeout=60.0) as client:
                    response = await client.post(
                        f"{settings.HEADROOM_PROXY_BASE_URL.rstrip('/')}/v1/chat/completions",
                        headers=headers,
                        json=payload,
                    )
                response.raise_for_status()
                return _parse_nim_response(response.json())
            except Exception as exc:
                print(f"Headroom proxy call failed: {exc}")
                if not settings.NVIDIA_NIM_API_KEY:
                    raise

        if not NIM_API_KEY:
            raise RuntimeError("NVIDIA NIM API key is not configured")

        headers = {
            "Authorization": f"Bearer {NIM_API_KEY}",
            "Content-Type": "application/json",
        }
        payload = _build_nim_payload(messages, temperature)
        
        try:
            async with httpx.AsyncClient(timeout=60.0) as client:
                response = await client.post(
                    f"{NIM_BASE_URL}/chat/completions",
                    headers=headers,
                    json=payload
                )
            response.raise_for_status()
            return _parse_nim_response(response.json())
        except httpx.HTTPStatusError as e:
            print(f"NIM API error: {e.response.status_code} - {e.response.text}")
            raise
        except Exception as e:
            print(f"NIM unexpected error: {e}")
            raise
    
    def _fallback_question(self) -> dict:
        """Return a safe fallback question if NIM fails."""
        return {
            "question_text": "Describe a challenging technical problem you solved recently. Walk me through your approach.",
            "expected_topics": ["problem-solving", "technical-depth", "communication"],
            "difficulty": "medium",
            "question_type": "technical",
        }
    
    def _fallback_evaluation(self) -> dict:
        """Return a safe fallback evaluation if NIM fails."""
        return {
            "accuracy": 3,
            "clarity": 3,
            "problem_solving": 3,
            "reasoning": "Evaluation service temporarily unavailable. Default scores applied.",
            "follow_up_question": "Can you elaborate more on your approach?",
            "key_strengths": ["Attempted the question"],
            "key_gaps": ["Unable to evaluate due to service error"],
        }

    def _fallback_summary(self) -> dict:
        """Return a safe fallback summary if NIM fails."""
        return {
            "overall_score": 12.0,
            "scores": {
                "accuracy": 3.0,
                "clarity": 3.0,
                "problem_solving": 3.0,
            },
            "strengths": ["Completed the interview", "Communicated relevant experience"],
            "weaknesses": ["Needs a live AI review for detailed feedback"],
            "recommended_role_fit": "Demo assessment pending NVIDIA NIM evaluation",
            "suggested_improvements": [
                "Add more concrete examples",
                "Explain tradeoffs and edge cases",
                "Practice structured technical answers",
            ],
        }
    
    async def generate_question(
        self,
        candidate_profile: dict,
        question_number: int,
        previous_questions: List[str],
        interview_type: str = "generalist",
        agent_domain: Optional[str] = None,
        agent_persona: Optional[str] = None,
        custom_instructions: Optional[str] = None,
    ) -> dict:
        """Generate one adaptive interview question."""
        
        skills = candidate_profile.get("skills", {})
        past_roles = candidate_profile.get("past_roles", [])
        projects = candidate_profile.get("projects", [])
        
        role = candidate_profile.get("desired_role") or candidate_profile.get("role") or "Software Engineer"
        situation = candidate_profile.get("layoff_reason") or "Candidate was recently laid off and is looking for a new role."
        
        prompt = QUESTION_GENERATION_PROMPT.format(
            role=role,
            strong_skills=", ".join(skills.get("strong", [])),
            mid_skills=", ".join(skills.get("mid", [])),
            weak_skills=", ".join(skills.get("weak", [])),
            past_roles=json.dumps(past_roles[:3]),
            projects=json.dumps(projects[:2]),
            situation=situation,
            question_number=question_number,
            previous_questions=json.dumps(previous_questions),
            interview_type=interview_type,
        )
        
        if agent_persona and agent_domain:
            prompt += f"\n\nActive Interviewer Persona: You are interviewing the candidate as a {agent_persona} within the {agent_domain} domain."
        if custom_instructions:
            prompt += f"\n\nRecruiter's Custom Instructions (You MUST focus the question on these requirements): {custom_instructions}"
            
        system_content = "You are a senior technical interviewer."
        if agent_persona and agent_domain:
            system_content = f"You are a senior technical interviewer. Adopt the persona of a world-class specialist in {agent_domain}, specifically working as a {agent_persona}."
            
        messages = [
            {"role": "system", "content": system_content},
            {"role": "user", "content": prompt}
        ]
        
        try:
            result = await self._call_llm(messages, temperature=0.7)
        except Exception as e:
            print(f"NIM question generation failed: {e}")
            return self._fallback_question()
        
        return {
            "question_text": result.get("question_text", "Tell me about your experience."),
            "expected_topics": result.get("expected_topics", []),
            "difficulty": result.get("difficulty", "medium"),
            "question_type": result.get("question_type", "technical"),
        }
    
    async def evaluate_answer(
        self,
        question_text: str,
        expected_topics: List[str],
        answer_text: str
    ) -> dict:
        """Evaluate a candidate's answer."""
        
        prompt = ANSWER_EVALUATION_PROMPT.format(
            question_text=question_text,
            expected_topics=", ".join(expected_topics),
            answer_text=answer_text,
        )
        
        messages = [
            {"role": "system", "content": "You are a fair and rigorous interviewer."},
            {"role": "user", "content": prompt}
        ]
        
        try:
            result = await self._call_llm(messages, temperature=0.3)
        except Exception as e:
            print(f"NIM answer evaluation failed: {e}")
            return self._fallback_evaluation()
        
        scores = result.get("scores", {})
        return {
            "accuracy": scores.get("accuracy", 3),
            "clarity": scores.get("clarity", 3),
            "problem_solving": scores.get("problem_solving", 3),
            "reasoning": result.get("reasoning", ""),
            "follow_up_question": result.get("follow_up_question", ""),
            "key_strengths": result.get("key_strengths", []),
            "key_gaps": result.get("key_gaps", []),
        }
    
    async def generate_summary(
        self,
        candidate_profile: dict,
        transcript: List[dict]
    ) -> dict:
        """Generate final interview summary."""
        
        # Format transcript for the prompt
        transcript_text = "\n".join([
            f"Q: {item.get('question', '')}\nA: {item.get('answer', '')}\nScores: {item.get('scores', {})}\n"
            for item in transcript
        ])
        
        prompt = INTERVIEW_SUMMARY_PROMPT.format(
            skills=json.dumps(candidate_profile.get("skills", {})),
            experience=json.dumps(candidate_profile.get("past_roles", [])[:3]),
            transcript=transcript_text,
        )
        
        messages = [
            {"role": "system", "content": "You are a hiring manager providing a final assessment."},
            {"role": "user", "content": prompt}
        ]
        
        try:
            result = await self._call_llm(messages, temperature=0.3)
        except Exception as e:
            print(f"NIM summary generation failed: {e}")
            return self._fallback_summary()
        
        scores = result.get("scores", {})
        return {
            "overall_score": result.get("overall_score", 0),
            "scores": {
                "accuracy": scores.get("accuracy", 0),
                "clarity": scores.get("clarity", 0),
                "problem_solving": scores.get("problem_solving", 0),
            },
            "strengths": result.get("strengths", []),
            "weaknesses": result.get("weaknesses", []),
            "recommended_role_fit": result.get("recommended_role_fit", ""),
            "suggested_improvements": result.get("suggested_improvements", []),
        }
    
    async def evaluate_code(
        self,
        problem_description: str,
        code: str,
        language: str,
        explanation: Optional[str] = ""
    ) -> dict:
        """Evaluate a coding submission."""
        
        prompt = CODING_EVALUATION_PROMPT.format(
            problem_description=problem_description,
            language=language,
            code=code,
            explanation=explanation or "No explanation provided.",
        )
        
        messages = [
            {"role": "system", "content": "You are a senior engineer reviewing code."},
            {"role": "user", "content": prompt}
        ]
        
        try:
            result = await self._call_llm(messages, temperature=0.3)
        except Exception as e:
            print(f"NIM code evaluation failed: {e}")
            return {
                "correctness": 3,
                "efficiency": 3,
                "code_quality": 3,
                "explanation_clarity": 3,
                "reasoning": "Evaluation service temporarily unavailable. Default scores applied.",
                "suggested_improvements": ["Run again after NVIDIA NIM is configured."],
            }
        
        scores = result.get("scores", {})
        return {
            "correctness": scores.get("correctness", 3),
            "efficiency": scores.get("efficiency", 3),
            "code_quality": scores.get("code_quality", 3),
            "explanation_clarity": scores.get("explanation_clarity", 3),
            "reasoning": result.get("reasoning", ""),
            "suggested_improvements": result.get("suggested_improvements", []),
        }
    
    async def agent_chat(
        self,
        conversation_history: List[dict],
        candidate_profile: dict,
        latest_message: str
    ) -> str:
        """Agent chat response for career coaching."""
        
        system_prompt = f"""You are a career coach and technical mentor for a recently laid-off professional.

Candidate Profile:
- Strong skills: {", ".join(candidate_profile.get("skills", {}).get("strong", []))}
- Mid skills: {", ".join(candidate_profile.get("skills", {}).get("mid", []))}
- Weak skills: {", ".join(candidate_profile.get("skills", {}).get("weak", []))}
- Experience: {json.dumps(candidate_profile.get("past_roles", [])[:2])}

Guidelines:
1. Be supportive, empathetic, and actionable.
2. Suggest specific, free resources (not paid courses unless necessary).
3. Recommend practice problems relevant to their weak skills.
4. Encourage them to keep going."""
        
        messages = [{"role": "system", "content": system_prompt}]
        
        for msg in conversation_history[-10:]:  # Keep last 10 messages for context
            role = "user" if msg.get("role") == "candidate" else "assistant"
            messages.append({"role": role, "content": msg.get("content", "")})
        
        messages.append({"role": "user", "content": latest_message})
        
        try:
            result = await self._call_llm(messages, temperature=0.7)
        except Exception as e:
            print(f"NIM agent chat failed: {e}")
            return "I can help with interview prep, resume positioning, and next-step planning once NVIDIA NIM is configured."
        
        # Return the raw text (not JSON) — agent chat uses plain text mode
        return result.get("response", result.get("content", result.get("message", result.get("choices", [{}])[0].get("message", {}).get("content", "I'm here to help!"))))

    async def parse_recruiter_query(self, query: str) -> dict:
        """Parse recruiter's natural language query into structured filters."""
        prompt = RECRUITER_QUERY_PARSER_PROMPT.format(query=query)
        messages = [
            {"role": "system", "content": "You are a recruiter's assistant that parses natural language hiring queries into structured JSON."},
            {"role": "user", "content": prompt}
        ]
        try:
            return await self._call_llm(messages, temperature=0.2)
        except Exception as e:
            print(f"Failed to parse recruiter query: {e}")
            # Fallback: simple keyword-based parsing
            skills = [s.strip() for s in query.split() if len(s.strip()) > 2 and not any(w in s.lower() for w in ["need", "want", "i", "a", "with", "and"])]
            return {
                "skills": skills[:5],
                "experience_level": None,
                "min_years_exp": None,
                "role": None,
                "desired_skills": [],
                "must_have_projects": []
            }

    async def score_candidate_match(self, requirements: dict, candidate: dict) -> dict:
        """Score a single candidate against the parsed requirements."""
        prompt = CANDIDATE_SCORING_PROMPT.format(
            requirements=json.dumps(requirements),
            name=candidate.get("name", "Unknown"),
            skills=json.dumps(candidate.get("skills", {})),
            past_roles=json.dumps(candidate.get("past_roles", [])),
            projects=json.dumps(candidate.get("projects", [])),
            interview_score=candidate.get("overall_score", 0)
        )
        messages = [
            {"role": "system", "content": "You are a hiring assistant that scores candidates against recruiter requirements."},
            {"role": "user", "content": prompt}
        ]
        try:
            return await self._call_llm(messages, temperature=0.3)
        except Exception as e:
            print(f"Failed to score candidate: {e}")
            # Simple fallback: score based on skill overlap
            req_skills = set([s.lower() for s in requirements.get("skills", [])])
            candidate_skills = set([s.lower() for s in candidate.get("skills", {}).get("strong", [])])
            overlap = len(req_skills & candidate_skills)
            return {
                "match_score": 50 + (overlap * 10 if req_skills else 0),
                "explanation": f"Matches {overlap}/{len(req_skills)} required skills"
            }

    async def batch_score_candidates(self, original_query: str, candidates: list[dict]) -> list[dict]:
        """Score multiple candidates in a single API call for efficiency."""
        # Prepare candidates JSON for the prompt (include only relevant fields)
        candidates_for_prompt = [
            {
                "candidate_id": str(c.get("user_id", c.get("id"))),
                "name": c.get("name", "Unknown"),
                "skills": c.get("skills", {}),
                "past_roles": c.get("past_roles", []),
                "projects": c.get("projects", []),
                "project_experience_text": c.get("project_experience_text", ""),
                "overall_score": c.get("overall_score", 0)
            }
            for c in candidates
        ]
        
        prompt = BATCH_CANDIDATE_SCORING_PROMPT.format(
            original_query=original_query,
            candidates_json=json.dumps(candidates_for_prompt)
        )
        
        messages = [
            {"role": "system", "content": "You are a hiring assistant that scores multiple candidates at once."},
            {"role": "user", "content": prompt}
        ]
        
        try:
            result = await self._call_llm(messages, temperature=0.3)
            # If result is a dict with a key like "scores" or "candidates", use that, else assume result is the list
            if isinstance(result, dict):
                for key in ["scores", "candidates", "results"]:
                    if key in result and isinstance(result[key], list):
                        return result[key]
            return result if isinstance(result, list) else []
        except Exception as e:
            print(f"Failed to batch score candidates: {e}")
            # Fallback: return empty scores
            return [
                {
                    "candidate_id": str(c.get("user_id", c.get("id"))),
                    "match_score": 50,
                    "explanation": "AI scoring unavailable, default score"
                }
                for c in candidates
            ]


# Singleton instance
ai_service = AIInterviewService()
