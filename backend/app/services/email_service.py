import logging

logger = logging.getLogger(__name__)

SEPARATOR = "=" * 60


def send_winner_email(
    winner_email: str,
    winner_name: str,
    competition_title: str,
    ticket_number: int,
) -> None:
    """Log winner announcement to stdout. Replace with a real email provider when ready."""
    message = (
        f"\n{SEPARATOR}\n"
        f"[EMAIL] Winner Announcement\n"
        f"{SEPARATOR}\n"
        f"To:          {winner_name} <{winner_email}>\n"
        f"Competition: {competition_title}\n"
        f"Ticket:      #{ticket_number}\n"
        f"Message:     Congratulations! You won the raffle.\n"
        f"{SEPARATOR}\n"
    )
    logger.info(message)
    print(message, flush=True)
