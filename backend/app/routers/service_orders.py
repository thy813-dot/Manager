from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import get_current_user
from ..models import Equipment, ServiceOrder, User
from ..schemas import OrderStatus, ServiceOrderCreate, ServiceOrderOut


router = APIRouter()


def service_order_or_404(service_order_id: int, db: Session) -> ServiceOrder:
    service_order = db.get(ServiceOrder, service_order_id)
    if service_order is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Ordem de serviço não encontrada",
        )
    return service_order


@router.get("", response_model=list[ServiceOrderOut])
def list_service_orders(
    equipment_id: int | None = None,
    order_status: OrderStatus | None = Query(default=None, alias="status"),
    limit: int = Query(default=100, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
) -> list[ServiceOrder]:
    query = select(ServiceOrder)
    if equipment_id is not None:
        query = query.where(ServiceOrder.equipment_id == equipment_id)
    if order_status:
        query = query.where(ServiceOrder.status == order_status)
    return list(
        db.scalars(
            query.order_by(ServiceOrder.opened_at.desc(), ServiceOrder.id.desc())
            .offset(offset)
            .limit(limit)
        )
    )


@router.post("", response_model=ServiceOrderOut, status_code=status.HTTP_201_CREATED)
def create_service_order(
    data: ServiceOrderCreate,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
) -> ServiceOrder:
    if db.get(Equipment, data.equipment_id) is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Equipamento não encontrado"
        )
    values = data.model_dump()
    values["opened_by"] = user.name
    if values["status"] in {"resolved", "closed"}:
        values["closed_at"] = datetime.now(timezone.utc)
    service_order = ServiceOrder(**values)
    db.add(service_order)
    db.commit()
    db.refresh(service_order)
    return service_order


@router.get("/{service_order_id}", response_model=ServiceOrderOut)
def get_service_order(
    service_order_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
) -> ServiceOrder:
    return service_order_or_404(service_order_id, db)


@router.put("/{service_order_id}", response_model=ServiceOrderOut)
def update_service_order(
    service_order_id: int,
    data: ServiceOrderCreate,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
) -> ServiceOrder:
    service_order = service_order_or_404(service_order_id, db)
    if db.get(Equipment, data.equipment_id) is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Equipamento não encontrado"
        )
    values = data.model_dump()
    if values["status"] in {"resolved", "closed"}:
        service_order.closed_at = service_order.closed_at or datetime.now(timezone.utc)
    else:
        service_order.closed_at = None
    for field in (
        "equipment_id",
        "priority",
        "status",
        "problem",
        "solution",
    ):
        setattr(service_order, field, values[field])
    service_order.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(service_order)
    return service_order
