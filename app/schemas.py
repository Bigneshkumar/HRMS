from pydantic import BaseModel
from typing import Dict, List

class InboundMessage(BaseModel):
    message: str
    state: str = "INIT"

class ProcessResponse(BaseModel):
    reply: str
    state: str
    status: str
    extracted_intelligence: Dict[str, List[str]]
