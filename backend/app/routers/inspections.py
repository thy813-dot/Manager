from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import get_current_user
from ..models import Equipment, Inspection, User
from ..schemas import InspectionCreate, InspectionOut, InspectionResult


router = APIRouter()


def inspection_or_404(inspection_id: int, db: Session) -> Inspection:
    inspection = db.get(Inspection, inspection_id)
    if inspection is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Inspeção não encontrada"
        )
    return inspection


@router.get("", response_model=list[InspectionOut])
def list_inspections(
    equipment_id: int | None = None,
    result: InspectionResult | None = None,
    limit: int = Query(default=100, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
) -> list[Inspection]:
    query = select(Inspection)
    if equipment_id is not None:
        query = query.where(Inspection.equipment_id == equipment_id)
    if result:
        query = query.where(Inspection.result == result)
    return list(
        db.scalars(
            query.order_by(Inspection.inspection_date.desc(), Inspection.id.desc())
            .offset(offset)
            .limit(limit)
        )
    )


@router.post("", response_model=InspectionOut, status_code=status.HTTP_201_CREATED)
def create_inspection(
    data: InspectionCreate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> Inspection:
    if db.get(Equipment, data.equipment_id) is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Equipamento não encontrado"
        )
    values = data.model_dump()
    values["inspector_name"] = user.name
    inspection = Inspection(**values)
    db.add(inspection)
    db.commit()
    db.refresh(inspection)
    return inspection


@router.get("/{inspection_id}", response_model=InspectionOut)
def get_inspection(
    inspection_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
) -> Inspection:
    return inspection_or_404(inspection_id, db)


@router.put("/{inspection_id}", response_model=InspectionOut)
def update_inspection(
    inspection_id: int,
    data: InspectionCreate,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
) -> Inspection:
    inspection = inspection_or_404(inspection_id, db)
    if db.get(Equipment, data.equipment_id) is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Equipamento não encontrado"
        )
    for field, value in data.model_dump().items():
        setattr(inspection, field, value)
    db.commit()
    db.refresh(inspection)
    return inspection
