from pydantic import BaseModel, Field


class DocumentInfo(BaseModel):
    file_name: str
    chunk_count: int


class UploadResponse(BaseModel):
    message: str
    file_name: str
    chunks_added: int


class ChatRequest(BaseModel):
    question: str = Field(..., min_length=1, max_length=2000)
    conversation_id: str | None = None
    file_name: str | None = None
    top_k: int = Field(default=5, ge=1, le=15)


class SourceCitation(BaseModel):
    file_name: str
    page_number: int
    score: float


class ChatResponse(BaseModel):
    conversation_id: str
    answer: str
    sources: list[SourceCitation]


class ConversationSummary(BaseModel):
    conversation_id: str
    title: str
    message_count: int


class ConversationDetail(BaseModel):
    conversation_id: str
    title: str
    messages: list[dict]