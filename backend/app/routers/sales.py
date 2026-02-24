from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from app import models, schemas
from app.database import get_db

router = APIRouter(
    prefix="/sales",
    tags=["sales"]
)


@router.post("/", response_model=schemas.Sale, status_code=status.HTTP_201_CREATED)
def create_sale(sale: schemas.SaleCreate, db: Session = Depends(get_db)):
    """Create a new sale with items"""
    # Verify customer exists if provided
    if sale.customer_id:
        customer = db.query(models.Customer).filter(models.Customer.id == sale.customer_id).first()
        if not customer:
            raise HTTPException(status_code=404, detail="Customer not found")
    
    # Validate all products and check stock
    sale_items_data = []
    total = 0.0
    
    for item in sale.items:
        # Verify product exists
        product = db.query(models.Product).filter(models.Product.id == item.product_id).first()
        if not product:
            raise HTTPException(status_code=404, detail=f"Product with id {item.product_id} not found")
        
        # Check stock availability
        if product.quantidade_estoque < item.quantidade:
            raise HTTPException(
                status_code=400,
                detail=f"Insufficient stock for product {product.nome}. Available: {product.quantidade_estoque}, Requested: {item.quantidade}"
            )
        
        # Calculate subtotal
        subtotal = item.preco_unitario * item.quantidade
        total += subtotal
        
        sale_items_data.append({
            "product_id": item.product_id,
            "quantidade": item.quantidade,
            "preco_unitario": item.preco_unitario,
            "subtotal": subtotal
        })
    
    # Apply discount
    total -= sale.desconto
    
    # Create sale
    db_sale = models.Sale(
        customer_id=sale.customer_id,
        total=total,
        desconto=sale.desconto,
        observacao=sale.observacao
    )
    db.add(db_sale)
    db.flush()  # Get the sale ID
    
    # Create sale items and update stock
    for item_data in sale_items_data:
        # Create sale item
        db_item = models.SaleItem(
            sale_id=db_sale.id,
            **item_data
        )
        db.add(db_item)
        
        # Update product stock
        product = db.query(models.Product).filter(models.Product.id == item_data["product_id"]).first()
        product.quantidade_estoque -= item_data["quantidade"]
        
        # Create stock movement for tracking
        db_movement = models.StockMovement(
            product_id=item_data["product_id"],
            tipo=models.MovementType.SAIDA,
            quantidade=item_data["quantidade"],
            motivo="Venda",
            customer_id=sale.customer_id,
            observacao=f"Venda #{db_sale.id}"
        )
        db.add(db_movement)
    
    db.commit()
    db.refresh(db_sale)
    
    # Load relationships
    db_sale = db.query(models.Sale).filter(models.Sale.id == db_sale.id).first()
    
    return db_sale


@router.get("/", response_model=List[schemas.Sale])
def get_sales(
    skip: int = 0,
    limit: int = 100,
    customer_id: int = None,
    db: Session = Depends(get_db)
):
    """Get all sales with optional filters"""
    query = db.query(models.Sale)
    
    if customer_id:
        query = query.filter(models.Sale.customer_id == customer_id)
    
    sales = query.order_by(models.Sale.created_at.desc()).offset(skip).limit(limit).all()
    return sales


@router.get("/{sale_id}", response_model=schemas.Sale)
def get_sale(sale_id: int, db: Session = Depends(get_db)):
    """Get a specific sale by ID with all details"""
    sale = db.query(models.Sale).filter(models.Sale.id == sale_id).first()
    if not sale:
        raise HTTPException(status_code=404, detail="Sale not found")
    return sale


@router.delete("/{sale_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_sale(sale_id: int, db: Session = Depends(get_db)):
    """Delete a sale (and restore stock)"""
    sale = db.query(models.Sale).filter(models.Sale.id == sale_id).first()
    if not sale:
        raise HTTPException(status_code=404, detail="Sale not found")
    
    # Restore stock for each item
    for item in sale.items:
        product = db.query(models.Product).filter(models.Product.id == item.product_id).first()
        if product:
            product.quantidade_estoque += item.quantidade
    
    # Delete sale (cascade will delete items)
    db.delete(sale)
    db.commit()
    return None

