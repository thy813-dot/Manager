from datetime import date, datetime
from decimal import Decimal
from typing import Annotated, Any, Literal

from pydantic import (
    AfterValidator,
    BaseModel,
    ConfigDict,
    EmailStr,
    Field,
    ValidationInfo,
    field_validator,
    model_validator,
)

from .security import validate_password


EquipmentStatus = Literal["operational", "maintenance", "out_of_service"]
MaintenanceType = Literal["preventive", "corrective"]
MaintenanceStatus = Literal["scheduled", "in_progress", "completed", "cancelled"]
OrderPriority = Literal["low", "medium", "high", "urgent"]
OrderStatus = Literal["open", "in_progress", "waiting_parts", "resolved", "closed"]
InspectionResult = Literal["approved", "non_conforming"]
UserRole = Literal["admin", "technician"]
StrongPassword = Annotated[str, AfterValidator(validate_password)]


class AppSchema(BaseModel):
    @field_validator("*", mode="before")
    @classmethod
    def empty_strings_to_none(cls, value: Any, info: ValidationInfo) -> Any:
        if isinstance(value, str):
            if info.field_name in {"password", "current_password", "new_password"}:
                return value
            value = value.strip()
            return value or None
        return value


class RegisterRequest(AppSchema):
    name: str = Field(min_length=2, max_length=120)
    email: EmailStr = Field(max_length=255)
    password: StrongPassword = Field(min_length=12, max_length=128)


class LoginRequest(AppSchema):
    email: EmailStr = Field(max_length=255)
    password: str = Field(min_length=1, max_length=128)


class PasswordChangeRequest(AppSchema):
    current_password: str = Field(min_length=1, max_length=128)
    new_password: StrongPassword = Field(min_length=12, max_length=128)


class UserCreate(AppSchema):
    name: str = Field(min_length=2, max_length=120)
    email: EmailStr = Field(max_length=255)
    password: StrongPassword = Field(min_length=12, max_length=128)
    role: UserRole = "technician"


class UserOut(AppSchema):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    email: str
    role: UserRole
    active: bool
    created_at: datetime


class AuthStatus(AppSchema):
    needs_setup: bool


class TokenResponse(AppSchema):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class EquipmentBase(AppSchema):
    asset_tag: str = Field(min_length=1, max_length=50)
    name: str = Field(min_length=1, max_length=160)
    brand: str | None = Field(default=None, max_length=120)
    model: str | None = Field(default=None, max_length=120)
    serial_number: str | None = Field(default=None, max_length=120)
    location: str = Field(min_length=1, max_length=160)
    department: str = Field(min_length=1, max_length=120)
    status: EquipmentStatus = "operational"
    acquisition_date: date | None = None
    warranty_expiration: date | None = None
    notes: str | None = None


class EquipmentCreate(EquipmentBase):
    pass


class EquipmentOut(EquipmentBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    created_at: datetime
    updated_at: datetime


class MaintenanceBase(AppSchema):
    equipment_id: int = Field(gt=0)
    type: MaintenanceType
    status: MaintenanceStatus = "scheduled"
    scheduled_date: date
    performed_date: date | None = None
    description: str = Field(min_length=1)
    technician_name: str = Field(min_length=1, max_length=120)
    cost: Decimal = Field(default=0, ge=0, max_digits=10, decimal_places=2)
    notes: str | None = None


class MaintenanceCreate(MaintenanceBase):
    pass


class MaintenanceOut(MaintenanceBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    created_at: datetime
    updated_at: datetime


class ServiceOrderBase(AppSchema):
    equipment_id: int = Field(gt=0)
    priority: OrderPriority = "medium"
    status: OrderStatus = "open"
    problem: str = Field(min_length=1)
    solution: str | None = None
    opened_by: str = Field(min_length=1, max_length=120)


class ServiceOrderCreate(ServiceOrderBase):
    pass


class ServiceOrderOut(ServiceOrderBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    opened_at: datetime
    closed_at: datetime | None
    created_at: datetime
    updated_at: datetime


class InspectionBase(AppSchema):
    equipment_id: int = Field(gt=0)
    inspection_date: date
    inspector_name: str = Field(min_length=1, max_length=120)
    checklist: dict[str, str] = Field(default_factory=dict)
    result: InspectionResult = "approved"
    nonconformities: str | None = None
    notes: str | None = None

    @model_validator(mode="after")
    def validate_nonconformities(self) -> "InspectionBase":
        if self.result == "non_conforming" and not self.nonconformities:
            raise ValueError(
                "Descreva as não conformidades quando o resultado for não conforme"
            )
        return self


class InspectionCreate(InspectionBase):
    pass


class InspectionOut(InspectionBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    created_at: datetime
