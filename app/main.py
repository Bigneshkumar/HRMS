from fastapi import FastAPI, Depends
from app.schemas import InboundMessage, ProcessResponse
from app.security.auth import verify_api_key
from app.agent.logic import get_response_and_state
from app.intelligence.parser import extract_intelligence

app = FastAPI(title="Paharedaar AI")

@app.post("/paharedaar/process", response_model=ProcessResponse)
def process_message(
    payload: InboundMessage,
    auth: str = Depends(verify_api_key)
):
    intel = extract_intelligence(payload.message)

    result = get_response_and_state(
        payload.message,
        payload.state
    )

    return ProcessResponse(
        reply=result["reply"],
        state=result["next_state"],
        status="collecting" if any(intel.values()) else "idle",
        extracted_intelligence=intel
    )
