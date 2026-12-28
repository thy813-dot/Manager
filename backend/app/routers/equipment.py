from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import get_current_user
from ..models import Equipment, User
from ..schemas import EquipmentCreate, EquipmentOut, EquipmentStatus


router = APIRouter()


def equipment_or_404(equipment_id: int, db: Session) -> Equipment:
    equipment = db.get(Equipment, equipment_id)
    if equipment is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Equipamento não encontrado"
        )
    return equipment


@router.get("", response_model=list[EquipmentOut])
def list_equipment(
    search: str | None = Query(default=None, max_length=200),
    equipment_status: EquipmentStatus | None = Query(default=None, alias="status"),
    department: str | None = Query(default=None, max_length=120),
    limit: int = Query(default=100, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
) -> list[Equipment]:
    query = select(Equipment)
    if search:
        pattern = f"%{search.strip()}%"
        query = query.where(
            or_(
                Equipment.name.ilike(pattern),
                Equipment.asset_tag.ilike(pattern),
                Equipment.serial_number.ilike(pattern),
            )
        )
    if equipment_status:
        query = query.where(Equipment.status == equipment_status)
    if department:
        query = query.where(Equipment.department.ilike(f"%{department.strip()}%"))
    return list(
        db.scalars(
            query.order_by(Equipment.name, Equipment.asset_tag)
            .offset(offset)
            .limit(limit)
        )
    )


@router.post("", response_model=EquipmentOut, status_code=status.HTTP_201_CREATED)
def create_equipment(
    data: EquipmentCreate,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
) -> Equipment:
    equipment = Equipment(**data.model_dump())
    db.add(equipment)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Já existe um equipamento com este número de patrimônio",
        ) from None
    db.refresh(equipment)
    return equipment


@router.get("/{equipment_id}", response_model=EquipmentOut)
def get_equipment(
    equipment_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
) -> Equipment:
    return equipment_or_404(equipment_id, db)


@router.put("/{equipment_id}", response_model=EquipmentOut)
def update_equipment(
    equipment_id: int,
    data: EquipmentCreate,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
) -> Equipment:
    equipment = equipment_or_404(equipment_id, db)
    for field, value in data.model_dump().items():
        setattr(equipment, field, value)
    equipment.updated_at = datetime.now(timezone.utc)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Já existe um equipamento com este número de patrimônio",
        ) from None
    db.refresh(equipment)
    return equipment
