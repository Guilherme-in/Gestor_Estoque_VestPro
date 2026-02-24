from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.database import engine, Base
from app.routers import products, suppliers, customers, movements, reports, sales

# Create database tables
Base.metadata.create_all(bind=engine)

# Create FastAPI app
app = FastAPI(
    title="VestPro Sistema de Gestão de Estoque",
    description="API para gerenciamento de estoque de comércio de roupas",
    version="1.0.0"
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],  # React dev servers
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(products.router)
app.include_router(suppliers.router)
app.include_router(customers.router)
app.include_router(movements.router)
app.include_router(sales.router)
app.include_router(reports.router)


@app.get("/")
def root():
    """Root endpoint"""
    return {
        "message": "Sistema de Gestão de Estoque API",
        "version": "1.0.0",
        "docs": "/docs",
        "redoc": "/redoc"
    }


@app.get("/health")
def health_check():
    """Health check endpoint"""
    return {"status": "healthy"}
