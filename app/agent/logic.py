def get_response_and_state(message: str, current_state: str):
    msg = message.lower()

    if current_state == "INIT":
        return {
            "reply": "Hello sir, I am not good with phones. Can you explain?",
            "next_state": "ENGAGE"
        }

    if current_state == "ENGAGE":
        if "upi" in msg or "account" in msg:
            return {
                "reply": "I am confused. Please send the payment details again.",
                "next_state": "EXTRACT"
            }
        return {
            "reply": "It is not working for me. Any other way?",
            "next_state": "ENGAGE"
        }

    if current_state == "EXTRACT":
        return {
            "reply": "Please confirm once. I don’t want to make a mistake.",
            "next_state": "VERIFY"
        }

    if current_state == "VERIFY":
        return {
            "reply": "Okay, I will check and get back.",
            "next_state": "END"
        }

    return {
        "reply": "Thank you.",
        "next_state": "END"
    }
