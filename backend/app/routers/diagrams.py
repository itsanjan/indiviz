import uuid

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db import get_db
from app.models.diagram import Diagram, DiagramBinding
from app.schemas.diagram import (
    DiagramBindingCreate,
    DiagramBindingOut,
    DiagramCreate,
    DiagramOut,
    DiagramUpdate,
)

router = APIRouter(prefix="/api/diagrams", tags=["diagrams"])


@router.get("", response_model=list[DiagramOut])
async def list_diagrams(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Diagram))
    return result.scalars().all()


@router.post("", response_model=DiagramOut, status_code=201)
async def create_diagram(payload: DiagramCreate, db: AsyncSession = Depends(get_db)):
    diagram = Diagram(**payload.model_dump())
    db.add(diagram)
    await db.commit()
    await db.refresh(diagram)
    return diagram


@router.get("/{diagram_id}", response_model=DiagramOut)
async def get_diagram(diagram_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    diagram = await db.get(Diagram, diagram_id)
    if diagram is None:
        raise HTTPException(404, "Diagram not found")
    return diagram


@router.patch("/{diagram_id}", response_model=DiagramOut)
async def update_diagram(diagram_id: uuid.UUID, payload: DiagramUpdate, db: AsyncSession = Depends(get_db)):
    diagram = await db.get(Diagram, diagram_id)
    if diagram is None:
        raise HTTPException(404, "Diagram not found")
    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(diagram, key, value)
    await db.commit()
    await db.refresh(diagram)
    return diagram


@router.delete("/{diagram_id}", status_code=204)
async def delete_diagram(diagram_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    diagram = await db.get(Diagram, diagram_id)
    if diagram is None:
        raise HTTPException(404, "Diagram not found")
    await db.delete(diagram)
    await db.commit()


@router.get("/{diagram_id}/bindings", response_model=list[DiagramBindingOut])
async def list_bindings(diagram_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(DiagramBinding).where(DiagramBinding.diagram_id == diagram_id))
    return result.scalars().all()


@router.post("/{diagram_id}/bindings", response_model=DiagramBindingOut, status_code=201)
async def create_binding(diagram_id: uuid.UUID, payload: DiagramBindingCreate, db: AsyncSession = Depends(get_db)):
    data = payload.model_dump()
    data["diagram_id"] = diagram_id
    binding = DiagramBinding(**data)
    db.add(binding)
    await db.commit()
    await db.refresh(binding)
    return binding


@router.delete("/bindings/{binding_id}", status_code=204)
async def delete_binding(binding_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    binding = await db.get(DiagramBinding, binding_id)
    if binding is None:
        raise HTTPException(404, "Binding not found")
    await db.delete(binding)
    await db.commit()
