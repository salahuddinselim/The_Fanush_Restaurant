from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.orm import Session
from typing import List
from pathlib import Path
from ..database import get_db
from .. import models, schemas
from ..auth import get_current_user
from ..utils.upload import delete_upload, save_upload

router = APIRouter(prefix="/menu", tags=["menu"])

UPLOAD_DIR = Path(__file__).resolve().parents[2] / "static" / "uploads" / "menu"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)


def _require_category(db: Session, category_id: int) -> None:
    if not db.get(models.MenuCategory, category_id):
        raise HTTPException(status_code=404, detail="Category not found")


@router.get("/categories", response_model=List[schemas.MenuCategoryOut])
def get_categories(db: Session = Depends(get_db)):
    return (
        db.query(models.MenuCategory)
        .filter(models.MenuCategory.is_active == True)
        .order_by(models.MenuCategory.display_order)
        .all()
    )


@router.get("/categories/all", response_model=List[schemas.MenuCategoryOut])
def get_all_categories(db: Session = Depends(get_db), _: models.User = Depends(get_current_user)):
    return db.query(models.MenuCategory).order_by(models.MenuCategory.display_order).all()


@router.post("/categories", response_model=schemas.MenuCategoryOut)
def create_category(body: schemas.MenuCategoryCreate, db: Session = Depends(get_db), _: models.User = Depends(get_current_user)):
    cat = models.MenuCategory(**body.model_dump())
    db.add(cat)
    db.commit()
    db.refresh(cat)
    return cat


@router.put("/categories/{cat_id}", response_model=schemas.MenuCategoryOut)
def update_category(cat_id: int, body: schemas.MenuCategoryUpdate, db: Session = Depends(get_db), _: models.User = Depends(get_current_user)):
    cat = db.query(models.MenuCategory).filter(models.MenuCategory.id == cat_id).first()
    if not cat:
        raise HTTPException(status_code=404, detail="Category not found")
    for field, val in body.model_dump(exclude_unset=True).items():
        setattr(cat, field, val)
    db.commit()
    db.refresh(cat)
    return cat


@router.delete("/categories/{cat_id}")
def delete_category(cat_id: int, db: Session = Depends(get_db), _: models.User = Depends(get_current_user)):
    cat = db.query(models.MenuCategory).filter(models.MenuCategory.id == cat_id).first()
    if not cat:
        raise HTTPException(status_code=404, detail="Category not found")
    image_urls = [item.image_url for item in cat.items]
    db.delete(cat)
    db.commit()
    for url in image_urls:
        delete_upload(str(UPLOAD_DIR), url)
    return {"detail": "Deleted"}


@router.get("/items", response_model=List[schemas.MenuItemOut])
def get_items(db: Session = Depends(get_db)):
    return (
        db.query(models.MenuItem)
        .join(models.MenuCategory)
        .filter(models.MenuItem.is_available == True, models.MenuCategory.is_active == True)
        .order_by(models.MenuItem.display_order)
        .all()
    )


@router.post("/items", response_model=schemas.MenuItemOut)
def create_item(body: schemas.MenuItemCreate, db: Session = Depends(get_db), _: models.User = Depends(get_current_user)):
    _require_category(db, body.category_id)
    item = models.MenuItem(**body.model_dump())
    db.add(item)
    db.commit()
    db.refresh(item)
    return item


@router.put("/items/{item_id}", response_model=schemas.MenuItemOut)
def update_item(item_id: int, body: schemas.MenuItemUpdate, db: Session = Depends(get_db), _: models.User = Depends(get_current_user)):
    item = db.query(models.MenuItem).filter(models.MenuItem.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    if body.category_id is not None:
        _require_category(db, body.category_id)
    for field, val in body.model_dump(exclude_unset=True).items():
        setattr(item, field, val)
    db.commit()
    db.refresh(item)
    return item


@router.delete("/items/{item_id}")
def delete_item(item_id: int, db: Session = Depends(get_db), _: models.User = Depends(get_current_user)):
    item = db.query(models.MenuItem).filter(models.MenuItem.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    image_url = item.image_url
    db.delete(item)
    db.commit()
    delete_upload(str(UPLOAD_DIR), image_url)
    return {"detail": "Deleted"}


@router.post("/items/{item_id}/image")
async def upload_item_image(item_id: int, file: UploadFile = File(...), db: Session = Depends(get_db), _: models.User = Depends(get_current_user)):
    item = db.query(models.MenuItem).filter(models.MenuItem.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    filename = await save_upload(file, str(UPLOAD_DIR))
    previous = item.image_url
    item.image_url = f"/static/uploads/menu/{filename}"
    db.commit()
    delete_upload(str(UPLOAD_DIR), previous)
    return {"image_url": item.image_url}


@router.delete("/items/{item_id}/image")
def remove_item_image(item_id: int, db: Session = Depends(get_db), _: models.User = Depends(get_current_user)):
    item = db.query(models.MenuItem).filter(models.MenuItem.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    if item.image_url:
        previous = item.image_url
        item.image_url = None
        db.commit()
        delete_upload(str(UPLOAD_DIR), previous)
    return {"detail": "Image removed"}
