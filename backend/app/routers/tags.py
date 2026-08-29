import uuid

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db import get_db
from app.models.tag import Tag
from app.schemas.tag import TagCreate, TagOut, TagUpdate

router = APIRouter(prefix="/api/tags", tags=["tags"])


@router.get("", response_model=list[TagOut])
async def list_tags(asset_id: uuid.UUID | None = None, db: AsyncSession = Depends(get_db)):
    stmt = select(Tag)
    if asset_id is not None:
        stmt = stmt.where(Tag.asset_id == asset_id)
    result = await db.execute(stmt)
    return result.scalars().all()


@router.post("", response_model=TagOut, status_code=201)
async def create_tag(payload: TagCreate, db: AsyncSession = Depends(get_db)):
    from app.services.manager import data_source_manager

    tag = Tag(**payload.model_dump())
    db.add(tag)
    await db.commit()
    await db.refresh(tag)
    await data_source_manager.start_tag(tag)
    return tag


@router.get("/{tag_id}", response_model=TagOut)
async def get_tag(tag_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    tag = await db.get(Tag, tag_id)
    if tag is None:
        raise HTTPException(404, "Tag not found")
    return tag


@router.patch("/{tag_id}", response_model=TagOut)
async def update_tag(tag_id: uuid.UUID, payload: TagUpdate, db: AsyncSession = Depends(get_db)):
    from app.services.manager import data_source_manager

    tag = await db.get(Tag, tag_id)
    if tag is None:
        raise HTTPException(404, "Tag not found")
    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(tag, key, value)
    await db.commit()
    await db.refresh(tag)
    await data_source_manager.restart_tag(tag)
    return tag


@router.delete("/{tag_id}", status_code=204)
async def delete_tag(tag_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    from app.services.manager import data_source_manager

    tag = await db.get(Tag, tag_id)
    if tag is None:
        raise HTTPException(404, "Tag not found")
    await db.delete(tag)
    await db.commit()
    await data_source_manager.stop_tag(tag_id)
