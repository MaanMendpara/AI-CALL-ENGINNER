from datetime import datetime, timezone
from sqlalchemy import DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class Investigation(Base):
    __tablename__ = "investigations"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    incident_id: Mapped[int] = mapped_column(ForeignKey("incidents.id"), nullable=False, index=True)
    summary: Mapped[str] = mapped_column(Text, nullable=False)
    symptoms: Mapped[str] = mapped_column(Text, default="[]", nullable=False)
    root_cause: Mapped[str] = mapped_column(Text, nullable=False)
    evidence: Mapped[str] = mapped_column(Text, default="[]", nullable=False)
    affected_component: Mapped[str] = mapped_column(String(255), default="", nullable=False)
    recommendations: Mapped[str] = mapped_column(Text, default="[]", nullable=False)
    confidence: Mapped[str] = mapped_column(String(128), default="", nullable=False)
    ai_model: Mapped[str] = mapped_column(String(64), default="", nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    incident = relationship("Incident", back_populates="investigations")
    patches = relationship("Patch", back_populates="investigation", cascade="all, delete-orphan")
