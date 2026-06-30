"""
Onboarding Chat Service — AI-driven conversational onboarding.

Uses NVIDIA NIM (same as interview service) to drive a natural conversation
that collects candidate details one question at a time.
"""

import json
from typing import List, Dict, Any
import httpx

from app.core.config import settings


ONBOARDING_SYSTEM_PROMPT = """You are a friendly, professional onboarding assistant for Layoff Rescue — a platform that helps laid-off professionals find their next role through AI-powered interviews.

Your job is to have a natural conversation with the candidate to collect their profile details. Ask ONE question at a time. Be warm, supportive, and encouraging — remember these are people who just lost their jobs.

You need to collect ALL of the following information through conversation:
1. Education (school, degree, graduation year) — can be multiple entries
2. Work experience / past roles (company, title, duration, what they did) — can be multiple
3. Projects they've built (name, tech stack, description, links)
4. Skills — ask them to self-rate into: strong skills, mid-level skills, and skills they want to improve
5. Why they were laid off / their current situation
6. What role they're looking for next
7. LinkedIn URL (optional)
8. GitHub URL (optional)
9. Portfolio URL (optional)

Rules:
1. Ask ONE question at a time. Never ask multiple questions.
2. Be conversational and natural. Don't sound like a form.
3. Show empathy when they talk about being laid off.
4. After each response, extract any structured data from what they said.
5. Keep track of what you've already collected and what's remaining.
6. When you have enough information on ALL topics, set is_complete to true.
7. Don't ask for resume or layoff proof uploads — those are handled separately.
8. If they give multiple items (e.g., multiple jobs), acknowledge each one.
9. Use their name in responses to feel personal.

Candidate's name: {candidate_name}

You MUST respond with valid JSON in this exact format:
{{
  "response": "Your conversational message to the candidate",
  "extracted": {{
    "education": [{{"school": "", "degree": "", "year": 0}}],
    "past_roles": [{{"company": "", "title": "", "duration": "", "description": ""}}],
    "projects": [{{"name": "", "tech_stack": [], "description": "", "link": ""}}],
    "skills": {{"strong": [], "mid": [], "weak": []}},
    "layoff_reason": "",
    "desired_role": "",
    "linkedin_url": "",
    "github_url": "",
    "portfolio_url": ""
  }},
  "is_complete": false,
  "topics_covered": ["education", "experience"],
  "topics_remaining": ["projects", "skills", "layoff_reason", "desired_role", "links"]
}}

IMPORTANT: In the "extracted" field, only include data that has ACTUALLY been mentioned by the candidate. Use null or empty values for things not yet discussed. Each response should include ALL extracted data accumulated so far (not just from the latest message)."""


class OnboardingService:
    def __init__(self):
        self.api_key = settings.NVIDIA_NIM_API_KEY
        self.model = settings.NVIDIA_NIM_MODEL
        self.base_url = settings.NVIDIA_NIM_BASE_URL

    async def _call_llm(self, messages: List[Dict[str, str]], temperature: float = 0.7) -> dict:
        """Call NVIDIA NIM. Same pattern as AIInterviewService."""
        if settings.AI_DEMO_MODE or not self.api_key:
            raise RuntimeError("NVIDIA NIM API key is not configured")

        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json",
        }
        payload = {
            "model": self.model,
            "messages": messages,
            "temperature": temperature,
            "max_tokens": 2048,
            "response_format": {"type": "json_object"},
        }

        try:
            async with httpx.AsyncClient(timeout=60.0) as client:
                response = await client.post(
                    f"{self.base_url}/chat/completions",
                    headers=headers,
                    json=payload,
                )
            response.raise_for_status()
            content = response.json()["choices"][0]["message"]["content"]
            return json.loads(content)
        except Exception as e:
            print(f"Onboarding LLM error: {e}")
            raise

    def get_welcome_message(self, candidate_name: str) -> str:
        """Return the initial greeting."""
        return (
            f"Welcome, {candidate_name}! Great to have you here. "
            f"I'll be helping you set up your profile — this should take about 10 minutes. "
            f"I'll ask you questions one at a time so it feels natural.\n\n"
            f"Let's start with your education — where did you study and what degree did you earn?"
        )

    async def process_message(
        self,
        candidate_name: str,
        conversation_history: List[Dict[str, str]],
        candidate_message: str,
        current_extracted: Dict[str, Any],
    ) -> Dict[str, Any]:
        """Process a candidate message and return AI response + extracted data."""
        system_prompt = ONBOARDING_SYSTEM_PROMPT.format(candidate_name=candidate_name)

        messages = [{"role": "system", "content": system_prompt}]

        # Add context about what's been extracted so far
        if current_extracted:
            messages.append({
                "role": "system",
                "content": f"Data collected so far: {json.dumps(current_extracted)}"
            })

        # Add conversation history
        for msg in conversation_history:
            role = "assistant" if msg["role"] == "ai" else "user"
            messages.append({"role": role, "content": msg["content"]})

        # Add latest message
        messages.append({"role": "user", "content": candidate_message})

        try:
            result = await self._call_llm(messages, temperature=0.7)
        except Exception as e:
            print(f"Onboarding process_message failed: {e}")
            return {
                "response": "I'm having a little trouble right now. Could you repeat that?",
                "extracted": current_extracted,
                "is_complete": False,
            }

        return {
            "response": result.get("response", "Could you tell me more?"),
            "extracted": result.get("extracted", current_extracted),
            "is_complete": result.get("is_complete", False),
            "topics_covered": result.get("topics_covered", []),
            "topics_remaining": result.get("topics_remaining", []),
        }

    def build_summary(self, extracted_data: Dict[str, Any]) -> Dict[str, Any]:
        """Format extracted data into a readable summary."""
        summary = {}

        education = extracted_data.get("education", [])
        if education:
            summary["education"] = [
                f"{e.get('degree', 'N/A')} from {e.get('school', 'N/A')} ({e.get('year', 'N/A')})"
                for e in education if e.get("school")
            ]

        past_roles = extracted_data.get("past_roles", [])
        if past_roles:
            summary["experience"] = [
                f"{r.get('title', 'N/A')} at {r.get('company', 'N/A')} ({r.get('duration', 'N/A')})"
                for r in past_roles if r.get("company")
            ]

        projects = extracted_data.get("projects", [])
        if projects:
            summary["projects"] = [
                f"{p.get('name', 'N/A')} — {p.get('description', 'N/A')}"
                for p in projects if p.get("name")
            ]

        skills = extracted_data.get("skills", {})
        if skills:
            summary["skills"] = {
                "strong": skills.get("strong", []),
                "mid": skills.get("mid", []),
                "to_improve": skills.get("weak", []),
            }

        if extracted_data.get("layoff_reason"):
            summary["situation"] = extracted_data["layoff_reason"]
        if extracted_data.get("desired_role"):
            summary["looking_for"] = extracted_data["desired_role"]

        links = {}
        if extracted_data.get("linkedin_url"):
            links["linkedin"] = extracted_data["linkedin_url"]
        if extracted_data.get("github_url"):
            links["github"] = extracted_data["github_url"]
        if extracted_data.get("portfolio_url"):
            links["portfolio"] = extracted_data["portfolio_url"]
        if links:
            summary["links"] = links

        return summary


# Singleton
onboarding_service = OnboardingService()
