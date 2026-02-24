from pydantic import BaseModel, Field, validator
from datetime import datetime
from typing import Optional
from enum import Enum


class MovementTypeEnum(str, Enum):
    ENTRADA = "ENTRADA"
    SAIDA = "SAIDA"


# Product Schemas
class ProductBase(BaseModel):
    nome: str = Field(..., min_length=1, max_length=200)
    codigo: str = Field(..., min_length=1, max_length=100)
    tamanho: Optional[str] = Field(None, max_length=50)
    cor: Optional[str] = Field(None, max_length=50)
    categoria: Optional[str] = Field(None, max_length=100)
    preco: float = Field(..., gt=0)
    quantidade_estoque: int = Field(default=0, ge=0)
    estoque_minimo: int = Field(default=5, ge=0)


class ProductCreate(ProductBase):
    pass


class ProductUpdate(BaseModel):
    nome: Optional[str] = Field(None, min_length=1, max_length=200)
    codigo: Optional[str] = Field(None, min_length=1, max_length=100)
    tamanho: Optional[str] = Field(None, max_length=50)
    cor: Optional[str] = Field(None, max_length=50)
    categoria: Optional[str] = Field(None, max_length=100)
    preco: Optional[float] = Field(None, gt=0)
    quantidade_estoque: Optional[int] = Field(None, ge=0)
    estoque_minimo: Optional[int] = Field(None, ge=0)


class Product(ProductBase):
    id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


# Supplier Schemas
class SupplierBase(BaseModel):
    nome: str = Field(..., min_length=1, max_length=200)
    cnpj: str = Field(..., min_length=14, max_length=18)
    telefone: Optional[str] = Field(None, max_length=20)
    email: Optional[str] = Field(None, max_length=100)
    endereco: Optional[str] = None


class SupplierCreate(SupplierBase):
    pass


class SupplierUpdate(BaseModel):
    nome: Optional[str] = Field(None, min_length=1, max_length=200)
    cnpj: Optional[str] = Field(None, min_length=14, max_length=18)
    telefone: Optional[str] = Field(None, max_length=20)
    email: Optional[str] = Field(None, max_length=100)
    endereco: Optional[str] = None


class Supplier(SupplierBase):
    id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


# Customer Schemas
class CustomerBase(BaseModel):
    nome: str = Field(..., min_length=1, max_length=200)
    cpf: Optional[str] = Field(None, min_length=11, max_length=14)
    telefone: Optional[str] = Field(None, max_length=20)
    email: Optional[str] = Field(None, max_length=100)
    endereco: Optional[str] = None


class CustomerCreate(CustomerBase):
    pass


class CustomerUpdate(BaseModel):
    nome: Optional[str] = Field(None, min_length=1, max_length=200)
    cpf: Optional[str] = Field(None, min_length=11, max_length=14)
    telefone: Optional[str] = Field(None, max_length=20)
    email: Optional[str] = Field(None, max_length=100)
    endereco: Optional[str] = None


class Customer(CustomerBase):
    id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


# Stock Movement Schemas
class StockMovementBase(BaseModel):
    product_id: int
    tipo: MovementTypeEnum
    quantidade: int = Field(..., gt=0)
    motivo: Optional[str] = Field(None, max_length=200)
    observacao: Optional[str] = None
    customer_id: Optional[int] = None
    supplier_id: Optional[int] = None


class StockMovementCreate(StockMovementBase):
    pass


class StockMovement(StockMovementBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True


# Report Schemas
class StockReportItem(BaseModel):
    id: int
    nome: str
    codigo: str
    categoria: Optional[str]
    quantidade_estoque: int
    estoque_minimo: int
    baixo_estoque: bool
    preco: float

    class Config:
        from_attributes = True


class SalesReportItem(BaseModel):
    product_id: int
    product_nome: str
    product_codigo: str
    total_vendido: int
    valor_total: float


class TopSupplierItem(BaseModel):
    supplier_id: int
    supplier_nome: str
    total_entradas: int


class TopProductItem(BaseModel):
    product_id: int
    product_nome: str
    product_codigo: str
    total_saidas: int


# Sale Schemas
class SaleItemBase(BaseModel):
    product_id: int
    quantidade: int = Field(..., gt=0)
    preco_unitario: float = Field(..., gt=0)


class SaleItemCreate(SaleItemBase):
    pass


class SaleItem(SaleItemBase):
    id: int
    sale_id: int
    subtotal: float
    created_at: datetime

    class Config:
        from_attributes = True


class SaleBase(BaseModel):
    customer_id: Optional[int] = None
    desconto: float = Field(default=0.0, ge=0)
    observacao: Optional[str] = None


class SaleCreate(BaseModel):
    customer_id: Optional[int] = None
    items: list[SaleItemCreate] = Field(..., min_items=1)
    desconto: float = Field(default=0.0, ge=0)
    observacao: Optional[str] = None


class Sale(SaleBase):
    id: int
    total: float
    created_at: datetime
    updated_at: datetime
    items: list[SaleItem] = []

    class Config:
        from_attributes = True


class SaleWithDetails(Sale):
    customer_nome: Optional[str] = None
