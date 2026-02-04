import re

UPI_REGEX = r"\b[\w.-]{2,}@[a-zA-Z]{2,}\b"
BANK_REGEX = r"\b\d{9,18}\b"
URL_REGEX = r"https?://[^\s]+"

def extract_intelligence(text: str):
    return {
        "upi_ids": re.findall(UPI_REGEX, text),
        "bank_accounts": re.findall(BANK_REGEX, text),
        "urls": re.findall(URL_REGEX, text)
    }
