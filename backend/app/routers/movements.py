from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from app import models, schemas
from app.database import get_db

router = APIRouter(
    prefix="/movements",
    tags=["movements"]
)


@router.post("/", response_model=schemas.StockMovement, status_code=status.HTTP_201_CREATED)
def create_movement(movement: schemas.StockMovementCreate, db: Session = Depends(get_db)):
    """Create a stock movement (entrada or saída)"""
    # Verify product exists
    product = db.query(models.Product).filter(models.Product.id == movement.product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    
    # Verify customer exists if provided
    if movement.customer_id:
        customer = db.query(models.Customer).filter(models.Customer.id == movement.customer_id).first()
        if not customer:
            raise HTTPException(status_code=404, detail="Customer not found")
    
    # Verify supplier exists if provided
    if movement.supplier_id:
        supplier = db.query(models.Supplier).filter(models.Supplier.id == movement.supplier_id).first()
        if not supplier:
            raise HTTPException(status_code=404, detail="Supplier not found")
    
    # Check stock availability for SAIDA
    if movement.tipo == models.MovementType.SAIDA:
        if product.quantidade_estoque < movement.quantidade:
            raise HTTPException(
                status_code=400,
                detail=f"Insufficient stock. Available: {product.quantidade_estoque}, Requested: {movement.quantidade}"
            )
        product.quantidade_estoque -= movement.quantidade
    else:  # ENTRADA
        product.quantidade_estoque += movement.quantidade
    
    # Create movement
    db_movement = models.StockMovement(**movement.model_dump())
    db.add(db_movement)
    db.commit()
    db.refresh(db_movement)
    
    return db_movement


@router.get("/", response_model=List[schemas.StockMovement])
def get_movements(
    skip: int = 0,
    limit: int = 100,
    product_id: int = None,
    tipo: str = None,
    db: Session = Depends(get_db)
):
    """Get all stock movements with optional filters"""
    query = db.query(models.StockMovement)
    
    if product_id:
        query = query.filter(models.StockMovement.product_id == product_id)
    if tipo:
        query = query.filter(models.StockMovement.tipo == tipo)
    
    movements = query.order_by(models.StockMovement.created_at.desc()).offset(skip).limit(limit).all()
    return movements


@router.get("/{movement_id}", response_model=schemas.StockMovement)
def get_movement(movement_id: int, db: Session = Depends(get_db)):
    """Get a specific movement by ID"""
    movement = db.query(models.StockMovement).filter(models.StockMovement.id == movement_id).first()
    if not movement:
        raise HTTPException(status_code=404, detail="Movement not found")
    return movement
