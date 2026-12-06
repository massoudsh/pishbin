"""
User management service for 2FA, API keys, and profile updates.
Requires access to User, ApiKey models.
"""

from typing import Optional

from app.models.api_key import ApiKey
from app.models.user import User
from sqlalchemy.orm import Session

# Import necessary libraries like pyotp for TOTP
try:
    import pyotp
except ImportError:
    pyotp = None  # Handle missing dependency during writing phase


class UserManagementService:
    """Service for complex user-level operations."""

    def __init__(self, db: Session):
        self.db = db

    # --- 2FA Functionality ---

    def get_totp_secret(self, user_id: int) -> Optional[str]:
        """Retrieve the TOTP secret for a given user."""
        user = self.db.query(User).filter(User.id == user_id).first()
        return user.totp_secret if user else None

    def setup_2fa(self, user_id: int) -> tuple[str, str]:
        """Generates a new TOTP secret and updates the user record."""
        if pyotp is None:
            raise NotImplementedError("pyotp library not installed. Please install it.")

        # 1. Generate Secret
        secret = pyotp.random_base32()

        # 2. Update User model (The service layer handles persistence)
        user = self.db.query(User).filter(User.id == user_id).first()
        if not user:
            raise ValueError("User not found.")

        from app.models.user import \
            User  # Import needed for type checking/context

        # Assuming direct access to the ORM model update is needed here, or passing a method call.
        # For now, we simulate the save action and return the secret.
        user.totp_secret = secret
        self.db.commit()  # This requires 'User' model definition in scope or context management.

        return secret, pyotp.totp.TOTP(secret)

    def verify_2fa(self, user_id: int, code: str) -> bool:
        """Verifies a TOTP code provided by the user."""
        user = self.db.query(User).filter(User.id == user_id).first()
        if not user or not user.totp_secret:
            return False

        # Re-importing pyotp check for safety, though it's checked globally above
        if pyotp is None:
            raise NotImplementedError("pyotp library not installed.")

        totp = pyotp.TOTP(user.totp_secret)
        return totp.verify(code)

    # --- API Key Functionality ---

    def generate_api_key(self, user_id: int, name: str) -> tuple[str, ApiKey]:
        """Generates a new hashed API key and associates it with the user."""
        from app.models.api_key import \
            hash_key  # Use utility from api_key model
        from app.models.user import \
            User  # Circular dependency fix/clarification

        if not self.db.query(User).filter(User.id == user_id).first():
            raise ValueError("Parent user not found.")

        # Generate a strong, visible key string for the user to copy/save (e.g., UUID format)
        plain_key = f"client-key-{hashlib.uuid4().hex}"

        # Hash it immediately for storage
        hashed_key = hash_key(plain_key)

        new_key = ApiKey(user_id=user_id, name=name, key_hash=hashed_key)
        self.db.add(new_key)
        self.db.commit()
        self.db.refresh(new_key)

        # Return the plain key (the one visible to the user) and the model object
        return plain_key, new_key

    def get_api_keys_for_user(self, user_id: int) -> list[ApiKey]:
        """Retrieves all API keys associated with a user."""
        return self.db.query(ApiKey).filter(ApiKey.user_id == user_id).all()


# Note: To run this service successfully, ensure 'pyotp' is installed (pip install pyotp)
# and that the necessary model imports work within the scope of the calling file.
