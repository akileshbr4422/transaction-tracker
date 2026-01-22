import csv
from io import StringIO
from datetime import datetime
from flask import Response

def export_transactions_to_csv(transactions):
    """Export transactions to CSV format"""
    output = StringIO()
    writer = csv.writer(output)
    
    # Write header
    writer.writerow(['ID', 'Date', 'Type', 'Amount', 'Description', 'Category', 'Created At'])
    
    # Write data
    for transaction in transactions:
        writer.writerow([
            transaction.id,
            transaction.date.strftime('%Y-%m-%d %H:%M:%S') if transaction.date else '',
            transaction.type,
            float(transaction.amount),
            transaction.description or '',
            transaction.category.name if transaction.category else '',
            transaction.created_at.strftime('%Y-%m-%d %H:%M:%S') if transaction.created_at else ''
        ])
    
    output.seek(0)
    return output.getvalue()

def validate_transaction_data(data):
    """Validate transaction input data"""
    errors = []
    
    if 'amount' not in data or not data['amount']:
        errors.append('Amount is required')
    else:
        try:
            amount = float(data['amount'])
            if amount <= 0:
                errors.append('Amount must be greater than 0')
        except ValueError:
            errors.append('Amount must be a valid number')
    
    if 'type' not in data or data['type'] not in ['income', 'expense']:
        errors.append('Type must be either "income" or "expense"')
    
    if 'date' in data and data['date']:
        try:
            datetime.fromisoformat(data['date'].replace('Z', '+00:00'))
        except:
            errors.append('Date must be in valid ISO format')
    
    return errors

def validate_category_data(data):
    """Validate category input data"""
    errors = []
    
    if 'name' not in data or not data['name'] or not data['name'].strip():
        errors.append('Category name is required')
    
    if 'color' in data and data['color']:
        # Validate hex color
        color = data['color']
        if not color.startswith('#') or len(color) != 7:
            errors.append('Color must be a valid hex color code (e.g., #3498db)')
    
    return errors
