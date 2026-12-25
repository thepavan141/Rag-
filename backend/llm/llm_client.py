import os
from dotenv import load_dotenv
from google import genai
from google.genai.types import GenerateContentConfig

load_dotenv()


class GeminiLLMClient:
    """
    Reusable client for generating responses with Google Gemini API.
    """

    def __init__(self, model_name: str = "gemini-3.5-flash-lite") -> None:
        api_key = os.getenv("GEMINI_API_KEY")
        if not api_key or api_key == "your_gemini_api_key_here":
            raise ValueError(
                "GEMINI_API_KEY not found. Please add your valid key to the .env file."
            )

        self.model_name = model_name
        self.client = genai.Client(api_key=api_key)

    def generate(
        self,
        prompt: str,
        system_instruction: str | None = None,
        temperature: float = 0.2,
    ) -> str:
        """
        Sends a prompt to Gemini and returns the generated text response.
        """
        config = GenerateContentConfig(
            system_instruction=system_instruction,
            temperature=temperature,
        )

        response = self.client.models.generate_content(
            model=self.model_name,
            contents=prompt,
            config=config,
        )

        return (response.text or "").strip()

    def generate_stream(
        self,
        prompt: str,
        system_instruction: str | None = None,
        temperature: float = 0.2,
    ):
        """
        Streams generated text chunks from Gemini one by one.
        """
        config = GenerateContentConfig(
            system_instruction=system_instruction,
            temperature=temperature,
        )
        for chunk in self.client.models.generate_content_stream(
            model=self.model_name,
            contents=prompt,
            config=config,
        ):
            if chunk.text:
                yield chunk.text

    