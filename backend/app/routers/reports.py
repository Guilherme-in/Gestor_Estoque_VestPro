from fastapi import APIRouter, Depends, Query
from fastapi.responses import Response
from sqlalchemy.orm import Session
from sqlalchemy import func, desc
from typing import List
from datetime import datetime, date
from io import BytesIO
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer, PageBreak
from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_RIGHT
from app import models, schemas
from app.database import get_db

router = APIRouter(
    prefix="/reports",
    tags=["reports"]
)


def format_currency(value: float) -> str:
    """Format currency to Brazilian Real"""
    return f"R$ {value:,.2f}".replace(",", "X").replace(".", ",").replace("X", ".")


def generate_stock_pdf(report_data: List[dict]) -> BytesIO:
    """Generate PDF for stock report"""
    buffer = BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=A4, rightMargin=30, leftMargin=30, topMargin=30, bottomMargin=30)
    
    # Container for the 'Flowable' objects
    elements = []
    
    # Define styles
    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        'CustomTitle',
        parent=styles['Heading1'],
        fontSize=18,
        textColor=colors.HexColor('#6366f1'),
        spaceAfter=30,
        alignment=TA_CENTER
    )
    
    # Title
    elements.append(Paragraph("Relatório de Estoque Atual", title_style))
    elements.append(Spacer(1, 0.2*inch))
    
    # Date and time
    now = datetime.now()
    date_str = now.strftime("%d/%m/%Y")
    time_str = now.strftime("%H:%M:%S")
    date_style = ParagraphStyle(
        'DateStyle',
        parent=styles['Normal'],
        fontSize=10,
        textColor=colors.grey,
        alignment=TA_RIGHT
    )
    elements.append(Paragraph(f"Data de Emissão: {date_str} às {time_str}", date_style))
    elements.append(Spacer(1, 0.3*inch))
    
    # Table data
    table_data = [['Código', 'Nome', 'Categoria', 'Quantidade', 'Est. Mín.', 'Preço Unit.', 'Valor Total', 'Status']]
    
    total_value = 0
    for item in report_data:
        status = "⚠️ Baixo" if item['baixo_estoque'] else "✓ OK"
        valor_total = item['preco'] * item['quantidade_estoque']
        total_value += valor_total
        
        table_data.append([
            item['codigo'],
            item['nome'][:30] if item['nome'] else '-',  # Truncate long names
            item['categoria'] or '-',
            str(item['quantidade_estoque']),
            str(item['estoque_minimo']),
            format_currency(item['preco']),
            format_currency(valor_total),
            status
        ])
    
    # Create table
    table = Table(table_data, colWidths=[0.8*inch, 2*inch, 1*inch, 0.7*inch, 0.7*inch, 1*inch, 1*inch, 0.8*inch])
    table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#6366f1')),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
        ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, 0), 10),
        ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
        ('BACKGROUND', (0, 1), (-1, -1), colors.beige),
        ('GRID', (0, 0), (-1, -1), 1, colors.grey),
        ('FONTSIZE', (0, 1), (-1, -1), 8),
        ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, colors.lightgrey]),
    ]))
    
    elements.append(table)
    elements.append(Spacer(1, 0.3*inch))
    
    # Total summary
    summary_style = ParagraphStyle(
        'SummaryStyle',
        parent=styles['Normal'],
        fontSize=12,
        textColor=colors.HexColor('#6366f1'),
        alignment=TA_RIGHT,
        fontName='Helvetica-Bold'
    )
    elements.append(Paragraph(f"Valor Total em Estoque: {format_currency(total_value)}", summary_style))
    
    # Build PDF
    doc.build(elements)
    buffer.seek(0)
    return buffer


def generate_sales_pdf(report_data: List[dict], start_date: date, end_date: date) -> BytesIO:
    """Generate PDF for sales report"""
    buffer = BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=A4, rightMargin=30, leftMargin=30, topMargin=30, bottomMargin=30)
    
    elements = []
    styles = getSampleStyleSheet()
    
    title_style = ParagraphStyle(
        'CustomTitle',
        parent=styles['Heading1'],
        fontSize=18,
        textColor=colors.HexColor('#6366f1'),
        spaceAfter=30,
        alignment=TA_CENTER
    )
    
    # Title
    elements.append(Paragraph("Relatório de Vendas por Período", title_style))
    elements.append(Spacer(1, 0.2*inch))
    
    # Period
    period_style = ParagraphStyle(
        'PeriodStyle',
        parent=styles['Normal'],
        fontSize=11,
        textColor=colors.black,
        alignment=TA_CENTER
    )
    elements.append(Paragraph(f"Período: {start_date.strftime('%d/%m/%Y')} a {end_date.strftime('%d/%m/%Y')}", period_style))
    elements.append(Spacer(1, 0.1*inch))
    
    # Date and time
    now = datetime.now()
    date_str = now.strftime("%d/%m/%Y")
    time_str = now.strftime("%H:%M:%S")
    date_style = ParagraphStyle(
        'DateStyle',
        parent=styles['Normal'],
        fontSize=10,
        textColor=colors.grey,
        alignment=TA_RIGHT
    )
    elements.append(Paragraph(f"Data de Emissão: {date_str} às {time_str}", date_style))
    elements.append(Spacer(1, 0.3*inch))
    
    # Summary
    total_units = sum(item['total_vendido'] for item in report_data)
    total_value = sum(item['valor_total'] for item in report_data)
    
    summary_data = [
        ['Total de Unidades Vendidas', str(total_units)],
        ['Valor Total das Vendas', format_currency(total_value)]
    ]
    
    summary_table = Table(summary_data, colWidths=[3*inch, 2*inch])
    summary_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (0, -1), colors.HexColor('#6366f1')),
        ('TEXTCOLOR', (0, 0), (0, -1), colors.whitesmoke),
        ('BACKGROUND', (1, 0), (1, -1), colors.lightgrey),
        ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
        ('FONTNAME', (0, 0), (-1, -1), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, -1), 11),
        ('GRID', (0, 0), (-1, -1), 1, colors.grey),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
    ]))
    
    elements.append(summary_table)
    elements.append(Spacer(1, 0.3*inch))
    
    # Table data
    table_data = [['Código', 'Produto', 'Quantidade Vendida', 'Valor Total']]
    
    for item in report_data:
        table_data.append([
            item['product_codigo'],
            item['product_nome'][:40] if item['product_nome'] else '-',
            str(item['total_vendido']),
            format_currency(item['valor_total'])
        ])
    
    # Create table
    table = Table(table_data, colWidths=[1*inch, 3*inch, 1.5*inch, 1.5*inch])
    table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#6366f1')),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
        ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
        ('ALIGN', (1, 1), (1, -1), 'LEFT'),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, 0), 10),
        ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
        ('BACKGROUND', (0, 1), (-1, -1), colors.beige),
        ('GRID', (0, 0), (-1, -1), 1, colors.grey),
        ('FONTSIZE', (0, 1), (-1, -1), 9),
        ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, colors.lightgrey]),
    ]))
    
    elements.append(table)
    
    # Build PDF
    doc.build(elements)
    buffer.seek(0)
    return buffer


def generate_top_pdf(suppliers_data: List[dict], products_data: List[dict]) -> BytesIO:
    """Generate PDF for top suppliers and products report"""
    buffer = BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=A4, rightMargin=30, leftMargin=30, topMargin=30, bottomMargin=30)
    
    elements = []
    styles = getSampleStyleSheet()
    
    title_style = ParagraphStyle(
        'CustomTitle',
        parent=styles['Heading1'],
        fontSize=18,
        textColor=colors.HexColor('#6366f1'),
        spaceAfter=30,
        alignment=TA_CENTER
    )
    
    # Title
    elements.append(Paragraph("Relatório - Top Fornecedores e Produtos", title_style))
    elements.append(Spacer(1, 0.2*inch))
    
    # Date and time
    now = datetime.now()
    date_str = now.strftime("%d/%m/%Y")
    time_str = now.strftime("%H:%M:%S")
    date_style = ParagraphStyle(
        'DateStyle',
        parent=styles['Normal'],
        fontSize=10,
        textColor=colors.grey,
        alignment=TA_RIGHT
    )
    elements.append(Paragraph(f"Data de Emissão: {date_str} às {time_str}", date_style))
    elements.append(Spacer(1, 0.3*inch))
    
    # Top Suppliers Section
    subtitle_style = ParagraphStyle(
        'SubtitleStyle',
        parent=styles['Heading2'],
        fontSize=14,
        textColor=colors.HexColor('#8b5cf6'),
        spaceAfter=15,
        spaceBefore=20
    )
    elements.append(Paragraph("🏭 Top 10 Fornecedores", subtitle_style))
    
    suppliers_table_data = [['#', 'Fornecedor', 'Total de Entradas']]
    for idx, supplier in enumerate(suppliers_data, 1):
        suppliers_table_data.append([
            str(idx),
            supplier['supplier_nome'][:50] if supplier['supplier_nome'] else '-',
            str(supplier['total_entradas'])
        ])
    
    suppliers_table = Table(suppliers_table_data, colWidths=[0.5*inch, 4.5*inch, 2*inch])
    suppliers_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#8b5cf6')),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
        ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
        ('ALIGN', (1, 1), (1, -1), 'LEFT'),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, 0), 10),
        ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
        ('BACKGROUND', (0, 1), (-1, -1), colors.beige),
        ('GRID', (0, 0), (-1, -1), 1, colors.grey),
        ('FONTSIZE', (0, 1), (-1, -1), 9),
        ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, colors.lightgrey]),
    ]))
    
    elements.append(suppliers_table)
    elements.append(Spacer(1, 0.5*inch))
    
    # Top Products Section
    elements.append(Paragraph("👕 Top 10 Produtos Mais Vendidos", subtitle_style))
    
    products_table_data = [['#', 'Código', 'Produto', 'Total Vendido']]
    for idx, product in enumerate(products_data, 1):
        products_table_data.append([
            str(idx),
            product['product_codigo'],
            product['product_nome'][:40] if product['product_nome'] else '-',
            str(product['total_saidas'])
        ])
    
    products_table = Table(products_table_data, colWidths=[0.5*inch, 1.5*inch, 3.5*inch, 1.5*inch])
    products_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#10b981')),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
        ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
        ('ALIGN', (2, 1), (2, -1), 'LEFT'),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, 0), 10),
        ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
        ('BACKGROUND', (0, 1), (-1, -1), colors.beige),
        ('GRID', (0, 0), (-1, -1), 1, colors.grey),
        ('FONTSIZE', (0, 1), (-1, -1), 9),
        ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, colors.lightgrey]),
    ]))
    
    elements.append(products_table)
    
    # Build PDF
    doc.build(elements)
    buffer.seek(0)
    return buffer


@router.get("/stock", response_model=List[schemas.StockReportItem])
def get_stock_report(db: Session = Depends(get_db)):
    """Get current stock report with low stock alerts"""
    products = db.query(models.Product).all()
    
    report = []
    for product in products:
        report.append({
            "id": product.id,
            "nome": product.nome,
            "codigo": product.codigo,
            "categoria": product.categoria,
            "quantidade_estoque": product.quantidade_estoque,
            "estoque_minimo": product.estoque_minimo,
            "baixo_estoque": product.quantidade_estoque <= product.estoque_minimo,
            "preco": product.preco
        })
    
    # Sort by baixo_estoque (True first) then by quantidade_estoque
    report.sort(key=lambda x: (not x["baixo_estoque"], x["quantidade_estoque"]))
    
    return report


@router.get("/sales", response_model=List[schemas.SalesReportItem])
def get_sales_report(
    start_date: date = Query(..., description="Start date (YYYY-MM-DD)"),
    end_date: date = Query(..., description="End date (YYYY-MM-DD)"),
    db: Session = Depends(get_db)
):
    """Get sales report by period"""
    # Convert dates to datetime for comparison
    start_datetime = datetime.combine(start_date, datetime.min.time())
    end_datetime = datetime.combine(end_date, datetime.max.time())
    
    # Query sales (SAIDA movements) grouped by product
    sales = db.query(
        models.StockMovement.product_id,
        models.Product.nome.label("product_nome"),
        models.Product.codigo.label("product_codigo"),
        func.sum(models.StockMovement.quantidade).label("total_vendido"),
        (func.sum(models.StockMovement.quantidade) * models.Product.preco).label("valor_total")
    ).join(
        models.Product, models.StockMovement.product_id == models.Product.id
    ).filter(
        models.StockMovement.tipo == models.MovementType.SAIDA,
        models.StockMovement.created_at >= start_datetime,
        models.StockMovement.created_at <= end_datetime
    ).group_by(
        models.StockMovement.product_id,
        models.Product.nome,
        models.Product.codigo,
        models.Product.preco
    ).order_by(
        desc("total_vendido")
    ).all()
    
    return [
        {
            "product_id": sale.product_id,
            "product_nome": sale.product_nome,
            "product_codigo": sale.product_codigo,
            "total_vendido": sale.total_vendido,
            "valor_total": float(sale.valor_total)
        }
        for sale in sales
    ]


@router.get("/top-suppliers", response_model=List[schemas.TopSupplierItem])
def get_top_suppliers(db: Session = Depends(get_db)):
    """Get top suppliers by number of entries"""
    suppliers = db.query(
        models.Supplier.id.label("supplier_id"),
        models.Supplier.nome.label("supplier_nome"),
        func.count(models.StockMovement.id).label("total_entradas")
    ).join(
        models.StockMovement, models.Supplier.id == models.StockMovement.supplier_id
    ).filter(
        models.StockMovement.tipo == models.MovementType.ENTRADA
    ).group_by(
        models.Supplier.id,
        models.Supplier.nome
    ).order_by(
        desc("total_entradas")
    ).limit(10).all()
    
    return [
        {
            "supplier_id": supplier.supplier_id,
            "supplier_nome": supplier.supplier_nome,
            "total_entradas": supplier.total_entradas
        }
        for supplier in suppliers
    ]


@router.get("/top-products", response_model=List[schemas.TopProductItem])
def get_top_products(db: Session = Depends(get_db)):
    """Get top selling products"""
    products = db.query(
        models.Product.id.label("product_id"),
        models.Product.nome.label("product_nome"),
        models.Product.codigo.label("product_codigo"),
        func.sum(models.StockMovement.quantidade).label("total_saidas")
    ).join(
        models.StockMovement, models.Product.id == models.StockMovement.product_id
    ).filter(
        models.StockMovement.tipo == models.MovementType.SAIDA
    ).group_by(
        models.Product.id,
        models.Product.nome,
        models.Product.codigo
    ).order_by(
        desc("total_saidas")
    ).limit(10).all()
    
    return [
        {
            "product_id": product.product_id,
            "product_nome": product.product_nome,
            "product_codigo": product.product_codigo,
            "total_saidas": product.total_saidas
        }
        for product in products
    ]


@router.get("/stock/pdf")
def export_stock_pdf(db: Session = Depends(get_db)):
    """Export stock report as PDF"""
    # Get stock report data
    products = db.query(models.Product).all()
    
    report = []
    for product in products:
        report.append({
            "id": product.id,
            "nome": product.nome,
            "codigo": product.codigo,
            "categoria": product.categoria,
            "quantidade_estoque": product.quantidade_estoque,
            "estoque_minimo": product.estoque_minimo,
            "baixo_estoque": product.quantidade_estoque <= product.estoque_minimo,
            "preco": product.preco
        })
    
    # Sort by baixo_estoque (True first) then by quantidade_estoque
    report.sort(key=lambda x: (not x["baixo_estoque"], x["quantidade_estoque"]))
    
    # Generate PDF
    pdf_buffer = generate_stock_pdf(report)
    
    # Return PDF as response
    return Response(
        content=pdf_buffer.getvalue(),
        media_type="application/pdf",
        headers={
            "Content-Disposition": f"attachment; filename=relatorio_estoque_{datetime.now().strftime('%Y%m%d_%H%M%S')}.pdf"
        }
    )


@router.get("/sales/pdf")
def export_sales_pdf(
    start_date: date = Query(..., description="Start date (YYYY-MM-DD)"),
    end_date: date = Query(..., description="End date (YYYY-MM-DD)"),
    db: Session = Depends(get_db)
):
    """Export sales report as PDF"""
    # Get sales report data
    start_datetime = datetime.combine(start_date, datetime.min.time())
    end_datetime = datetime.combine(end_date, datetime.max.time())
    
    sales = db.query(
        models.StockMovement.product_id,
        models.Product.nome.label("product_nome"),
        models.Product.codigo.label("product_codigo"),
        func.sum(models.StockMovement.quantidade).label("total_vendido"),
        (func.sum(models.StockMovement.quantidade) * models.Product.preco).label("valor_total")
    ).join(
        models.Product, models.StockMovement.product_id == models.Product.id
    ).filter(
        models.StockMovement.tipo == models.MovementType.SAIDA,
        models.StockMovement.created_at >= start_datetime,
        models.StockMovement.created_at <= end_datetime
    ).group_by(
        models.StockMovement.product_id,
        models.Product.nome,
        models.Product.codigo,
        models.Product.preco
    ).order_by(
        desc("total_vendido")
    ).all()
    
    report_data = [
        {
            "product_id": sale.product_id,
            "product_nome": sale.product_nome,
            "product_codigo": sale.product_codigo,
            "total_vendido": sale.total_vendido,
            "valor_total": float(sale.valor_total)
        }
        for sale in sales
    ]
    
    # Generate PDF
    pdf_buffer = generate_sales_pdf(report_data, start_date, end_date)
    
    # Return PDF as response
    return Response(
        content=pdf_buffer.getvalue(),
        media_type="application/pdf",
        headers={
            "Content-Disposition": f"attachment; filename=relatorio_vendas_{start_date.strftime('%Y%m%d')}_{end_date.strftime('%Y%m%d')}.pdf"
        }
    )


@router.get("/top/pdf")
def export_top_pdf(db: Session = Depends(get_db)):
    """Export top suppliers and products report as PDF"""
    # Get top suppliers data
    suppliers = db.query(
        models.Supplier.id.label("supplier_id"),
        models.Supplier.nome.label("supplier_nome"),
        func.count(models.StockMovement.id).label("total_entradas")
    ).join(
        models.StockMovement, models.Supplier.id == models.StockMovement.supplier_id
    ).filter(
        models.StockMovement.tipo == models.MovementType.ENTRADA
    ).group_by(
        models.Supplier.id,
        models.Supplier.nome
    ).order_by(
        desc("total_entradas")
    ).limit(10).all()
    
    suppliers_data = [
        {
            "supplier_id": supplier.supplier_id,
            "supplier_nome": supplier.supplier_nome,
            "total_entradas": supplier.total_entradas
        }
        for supplier in suppliers
    ]
    
    # Get top products data
    products = db.query(
        models.Product.id.label("product_id"),
        models.Product.nome.label("product_nome"),
        models.Product.codigo.label("product_codigo"),
        func.sum(models.StockMovement.quantidade).label("total_saidas")
    ).join(
        models.StockMovement, models.Product.id == models.StockMovement.product_id
    ).filter(
        models.StockMovement.tipo == models.MovementType.SAIDA
    ).group_by(
        models.Product.id,
        models.Product.nome,
        models.Product.codigo
    ).order_by(
        desc("total_saidas")
    ).limit(10).all()
    
    products_data = [
        {
            "product_id": product.product_id,
            "product_nome": product.product_nome,
            "product_codigo": product.product_codigo,
            "total_saidas": product.total_saidas
        }
        for product in products
    ]
    
    # Generate PDF
    pdf_buffer = generate_top_pdf(suppliers_data, products_data)
    
    # Return PDF as response
    return Response(
        content=pdf_buffer.getvalue(),
        media_type="application/pdf",
        headers={
            "Content-Disposition": f"attachment; filename=relatorio_top_{datetime.now().strftime('%Y%m%d_%H%M%S')}.pdf"
        }
    )
