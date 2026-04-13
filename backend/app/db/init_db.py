from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.security import get_password_hash
from app.db.session import Base, engine
from app.models import User, UserRole


def init_db() -> None:
    Base.metadata.create_all(bind=engine)


def seed_default_admin(session: Session) -> None:
    settings = get_settings()
    email = settings.admin_email.lower()
    admin = session.scalar(select(User).where(User.email == email))

    if admin:
        if admin.role != UserRole.admin:
            admin.role = UserRole.admin
            session.add(admin)
            session.commit()
        return

    admin = User(
        email=email,
        name=settings.admin_name,
        password_hash=get_password_hash(settings.admin_password),
        role=UserRole.admin,
    )
    session.add(admin)
    session.commit()
