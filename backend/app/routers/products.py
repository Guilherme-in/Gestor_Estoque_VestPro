from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from app import models, schemas
from app.database import get_db

router = APIRouter(
    prefix="/products",
    tags=["products"]
)


@router.post("/", response_model=schemas.Product, status_code=status.HTTP_201_CREATED)
def create_product(product: schemas.ProductCreate, db: Session = Depends(get_db)):
    """Create a new product"""
    # Check if product code already exists
    db_product = db.query(models.Product).filter(models.Product.codigo == product.codigo).first()
    if db_product:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Product with code {product.codigo} already exists"
        )
    
    db_product = models.Product(**product.model_dump())
    db.add(db_product)
    db.commit()
    db.refresh(db_product)
    return db_product


@router.get("/", response_model=List[schemas.Product])
def list_products(
    skip: int = 0,
    limit: int = 100,
    categoria: str = None,
    cor: str = None,
    db: Session = Depends(get_db)
):
    """List all products with optional filters"""
    query = db.query(models.Product)
    
    if categoria:
        query = query.filter(models.Product.categoria == categoria)
    if cor:
        query = query.filter(models.Product.cor == cor)
    
    products = query.offset(skip).limit(limit).all()
    return products


@router.get("/{product_id}", response_model=schemas.Product)
def get_product(product_id: int, db: Session = Depends(get_db)):
    """Get a specific product by ID"""
    product = db.query(models.Product).filter(models.Product.id == product_id).first()
    if not product:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Product with id {product_id} not found"
        )
    return product


@router.put("/{product_id}", response_model=schemas.Product)
def update_product(
    product_id: int,
    product_update: schemas.ProductUpdate,
    db: Session = Depends(get_db)
):
    """Update a product"""
    db_product = db.query(models.Product).filter(models.Product.id == product_id).first()
    if not db_product:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Product with id {product_id} not found"
        )
    
    # Check if updating code to an existing one
    if product_update.codigo and product_update.codigo != db_product.codigo:
        existing = db.query(models.Product).filter(models.Product.codigo == product_update.codigo).first()
        if existing:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Product with code {product_update.codigo} already exists"
            )
    
    # Update fields
    update_data = product_update.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(db_product, field, value)
    
    db.commit()
    db.refresh(db_product)
    return db_product


@router.delete("/{product_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_product(product_id: int, db: Session = Depends(get_db)):
    """Delete a product"""
    db_product = db.query(models.Product).filter(models.Product.id == product_id).first()
    if not db_product:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Product with id {product_id} not found"
        )
    
    # Check if product has related records
    movements_count = db.query(models.StockMovement).filter(
        models.StockMovement.product_id == product_id
    ).count()
    
    sale_items_count = db.query(models.SaleItem).filter(
        models.SaleItem.product_id == product_id
    ).count()
    
    if movements_count > 0 or sale_items_count > 0:
        error_details = []
        if movements_count > 0:
            error_details.append(f"{movements_count} movimentação(ões) de estoque")
        if sale_items_count > 0:
            error_details.append(f"{sale_items_count} item(ns) de venda")
        
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Não é possível excluir o produto '{db_product.nome}' pois ele possui {', '.join(error_details)} relacionada(s). "
                   f"Remova os registros relacionados antes de excluir o produto."
        )
    
    # Delete product if no related records
    try:
        db.delete(db_product)
        db.commit()
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Erro ao excluir produto: {str(e)}"
        )
    
    return None
