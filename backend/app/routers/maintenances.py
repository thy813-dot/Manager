from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import get_current_user
from ..models import Equipment, Maintenance, User
from ..schemas import (
    MaintenanceCreate,
    MaintenanceOut,
    MaintenanceStatus,
    MaintenanceType,
)


router = APIRouter()


def maintenance_or_404(maintenance_id: int, db: Session) -> Maintenance:
    maintenance = db.get(Maintenance, maintenance_id)
    if maintenance is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Manutenção não encontrada"
        )
    return maintenance


@router.get("", response_model=list[MaintenanceOut])
def list_maintenances(
    equipment_id: int | None = None,
    maintenance_type: MaintenanceType | None = Query(default=None, alias="type"),
    maintenance_status: MaintenanceStatus | None = Query(default=None, alias="status"),
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
) -> list[Maintenance]:
    query = select(Maintenance)
    if equipment_id is not None:
        query = query.where(Maintenance.equipment_id == equipment_id)
    if maintenance_type:
        query = query.where(Maintenance.type == maintenance_type)
    if maintenance_status:
        query = query.where(Maintenance.status == maintenance_status)
    return list(
        db.scalars(
            query.order_by(Maintenance.scheduled_date.desc(), Maintenance.id.desc())
        )
    )


@router.post("", response_model=MaintenanceOut, status_code=status.HTTP_201_CREATED)
def create_maintenance(
    data: MaintenanceCreate,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
) -> Maintenance:
    if db.get(Equipment, data.equipment_id) is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Equipamento não encontrado"
        )
    maintenance = Maintenance(**data.model_dump())
    db.add(maintenance)
    db.commit()
    db.refresh(maintenance)
    return maintenance


@router.get("/{maintenance_id}", response_model=MaintenanceOut)
def get_maintenance(
    maintenance_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
) -> Maintenance:
    return maintenance_or_404(maintenance_id, db)


@router.put("/{maintenance_id}", response_model=MaintenanceOut)
def update_maintenance(
    maintenance_id: int,
    data: MaintenanceCreate,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
) -> Maintenance:
    maintenance = maintenance_or_404(maintenance_id, db)
    if db.get(Equipment, data.equipment_id) is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Equipamento não encontrado"
        )
    for field, value in data.model_dump().items():
        setattr(maintenance, field, value)
    db.commit()
    db.refresh(maintenance)
    return maintenance
