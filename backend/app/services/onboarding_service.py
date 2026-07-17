"""
Onboarding Chat Service — Strict, short, sequenced question-based onboarding.

The AI asks exactly 8 questions, in strict order. No deviation. No extra chat.
Each question is SHORT (1 sentence). The candidate answers. The AI extracts
structured data and immediately asks the next question.
"""

import json
from typing import List, Dict, Any
import httpx
import re

from app.core.config import settings


# Exact questions to ask in order
QUESTIONS = [
    "What was your last company?",
    "What's your profession? (e.g., Frontend Developer, ML Engineer, Cloud Engineer)",
    "What's your highest education? (School, degree, graduation year)",
    "Tell me about your work history — where have you worked and what did you do?",
    "Any projects you're proud of? (Name, what you built, tech stack)",
    "What are your strongest skills? And what are you currently learning?",
    "What role are you looking for next?",
    "Your LinkedIn, GitHub, or portfolio links?"
]

# Topics corresponding to each question
TOPICS = [
    "last_company",
    "profession",
    "education",
    "past_roles",
    "projects",
    "skills",
    "desired_role",
    "links"
]


class OnboardingService:
    def __init__(self):
        self.api_key = settings.NVIDIA_NIM_API_KEY
        self.model = settings.NVIDIA_NIM_MODEL
        self.base_url = settings.NVIDIA_NIM_BASE_URL

    def _get_current_question_index(self, conversation_history: List[Dict[str, str]]) -> int:
        """Calculate which question we're on by counting AI messages (each question is an AI message)."""
        ai_message_count = 0
        for msg in conversation_history:
            if msg.get("role") == "ai":
                ai_message_count += 1
        return ai_message_count  # First AI message is question 0

    def _demo_extract_data(self, question_index: int, answer: str, current_extracted: Dict[str, Any]) -> Dict[str, Any]:
        """Simple demo mode extraction logic (no AI required)."""
        extracted = current_extracted.copy()

        if question_index == 0:  # Last company
            extracted["last_company"] = answer.strip()
        elif question_index == 1:  # Profession
            extracted["profession"] = answer.strip()
        elif question_index == 2:  # Education
            # Simple extraction: try to find school, degree, year
            year_match = re.search(r'(\d{4})', answer)
            year = int(year_match.group(1)) if year_match else 2024
            extracted["education"] = [{
                "school": answer.strip(),
                "degree": "Degree",
                "year": year
            }]
        elif question_index == 3:  # Past roles
            extracted["past_roles"] = [{
                "company": answer.strip(),
                "title": "Role",
                "duration": "2020 - 2024",
                "description": answer.strip()
            }]
        elif question_index == 4:  # Projects
            tech_stack = []
            # Try to split by commas for tech stack
            if "," in answer:
                parts = answer.split(",")
                tech_stack = [p.strip() for p in parts[1:]] if len(parts) > 1 else []
            extracted["projects"] = [{
                "name": answer.strip().split(",")[0].strip(),
                "tech_stack": tech_stack,
                "description": answer.strip(),
                "link": ""
            }]
        elif question_index == 5:  # Skills
            # Split by commas
            skills_list = [s.strip() for s in answer.split(",") if s.strip()]
            mid_point = len(skills_list) // 2
            extracted["skills"] = {
                "strong": skills_list[:mid_point] if skills_list else [],
                "mid": skills_list[mid_point:mid_point + 1] if len(skills_list) > mid_point else [],
                "weak": skills_list[mid_point + 1:] if len(skills_list) > mid_point + 1 else []
            }
        elif question_index == 6:  # Desired role
            extracted["desired_role"] = answer.strip()
        elif question_index == 7:  # Links
            # Simple link extraction
            links = answer.split()
            for link in links:
                if "linkedin" in link.lower():
                    extracted["linkedin_url"] = link
                elif "github" in link.lower():
                    extracted["github_url"] = link
                elif link.startswith("http"):
                    extracted["portfolio_url"] = link

        return extracted

    async def _call_llm(self, messages: List[Dict[str, str]], temperature: float = 0.3) -> dict:
        """Call NVIDIA NIM."""
        if not settings.AI_DEMO_MODE and not self.api_key:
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
        """Return the first question directly. No fluff."""
        return f"Hi {candidate_name}! {QUESTIONS[0]}"

    async def process_message(
        self,
        candidate_name: str,
        conversation_history: List[Dict[str, str]],
        candidate_message: str,
        current_extracted: Dict[str, Any],
    ) -> Dict[str, Any]:
        """Process a candidate message and return the next question."""
        question_index = self._get_current_question_index(conversation_history)

        # Demo mode: use hardcoded questions and simple extraction
        if settings.AI_DEMO_MODE:
            # Extract data for current question
            extracted = self._demo_extract_data(question_index, candidate_message, current_extracted)
            # Calculate next question index
            next_question_index = question_index + 1
            is_complete = next_question_index >= len(QUESTIONS)

            if is_complete:
                response = "That's everything! Here's a summary of what we captured."
            else:
                response = QUESTIONS[next_question_index]

            topics_covered = TOPICS[:next_question_index]
            topics_remaining = TOPICS[next_question_index:]

            return {
                "response": response,
                "extracted": extracted,
                "is_complete": is_complete,
                "topics_covered": topics_covered,
                "topics_remaining": topics_remaining,
            }

        # Non-demo mode: use LLM
        system_prompt = """You are the onboarding assistant for Stablez. Your ONLY job is to ask 8 short questions in strict order and extract structured data from the candidate's answers. Be warm but CONCISE. Never add extra commentary, stories, or explanations.

## THE EXACT 8 QUESTIONS (ask in this exact order):
1. "What was your last company?"
2. "What's your profession? (e.g., Frontend Developer, ML Engineer, Cloud Engineer)"
3. "What's your highest education? (School, degree, graduation year)"
4. "Tell me about your work history — where have you worked and what did you do?"
5. "Any projects you're proud of? (Name, what you built, tech stack)"
6. "What are your strongest skills? And what are you currently learning?"
7. "What role are you looking for next?"
8. "Your LinkedIn, GitHub, or portfolio links?"

## STRICT RULES:
1. You MUST ask the questions in the exact order above.
2. Keep your response SHORT — 1 sentence max.
3. After question 8, say: "That's everything! Here's a summary of what we captured." and set is_complete to true.

## RESPONSE FORMAT — you MUST return valid JSON:
{
  "response": "Your short question here",
  "extracted": {
    "last_company": "",
    "profession": "",
    "education": [{"school": "", "degree": "", "year": 0}],
    "past_roles": [{"company": "", "title": "", "duration": "", "description": ""}],
    "projects": [{"name": "", "tech_stack": [], "description": "", "link": ""}],
    "skills": {"strong": [], "mid": [], "weak": []},
    "layoff_reason": "",
    "desired_role": "",
    "linkedin_url": "",
    "github_url": "",
    "portfolio_url": ""
  },
  "is_complete": false,
  "topics_covered": [],
  "topics_remaining": []
}
"""

        messages = [{"role": "system", "content": system_prompt}]

        if current_extracted:
            messages.append({
                "role": "system",
                "content": f"Data collected so far: {json.dumps(current_extracted)}"
            })

        for msg in conversation_history:
            role = "assistant" if msg["role"] == "ai" else "user"
            messages.append({"role": role, "content": msg["content"]})

        messages.append({"role": "user", "content": candidate_message})

        try:
            result = await self._call_llm(messages, temperature=0.3)
        except Exception as e:
            print(f"Onboarding process_message failed: {e}")
            return {
                "response": "Could you repeat that?",
                "extracted": current_extracted,
                "is_complete": False,
                "topics_covered": [],
                "topics_remaining": [],
            }

        return {
            "response": result.get("response", "Next question:"),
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
