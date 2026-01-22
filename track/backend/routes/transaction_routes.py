from flask import Blueprint, request, jsonify, Response
from datetime import datetime
from sqlalchemy import and_, or_, func
from backend.models import Transaction, Category, db
from backend.auth import token_required, get_current_user
from backend.utils import export_transactions_to_csv, validate_transaction_data

transaction_bp = Blueprint('transactions', __name__, url_prefix='/api/transactions')

@transaction_bp.route('', methods=['GET'])
@token_required
def get_transactions():
    """Get all transactions for current user with optional filters"""
    try:
        user = get_current_user()
        
        # Get query parameters
        page = request.args.get('page', 1, type=int)
        per_page = request.args.get('per_page', 50, type=int)
        transaction_type = request.args.get('type')  # 'income' or 'expense'
        category_id = request.args.get('category_id', type=int)
        search = request.args.get('search', '')
        start_date = request.args.get('start_date')
        end_date = request.args.get('end_date')
        
        # Build query
        query = Transaction.query.filter_by(user_id=user.id)
        
        # Apply filters
        if transaction_type:
            query = query.filter(Transaction.type == transaction_type)
        
        if category_id:
            query = query.filter(Transaction.category_id == category_id)
        
        if search:
            query = query.filter(Transaction.description.ilike(f'%{search}%'))
        
        if start_date:
            try:
                start = datetime.fromisoformat(start_date.replace('Z', '+00:00'))
                query = query.filter(Transaction.date >= start)
            except:
                pass
        
        if end_date:
            try:
                end = datetime.fromisoformat(end_date.replace('Z', '+00:00'))
                query = query.filter(Transaction.date <= end)
            except:
                pass
        
        # Order by date (newest first)
        query = query.order_by(Transaction.date.desc())
        
        # Paginate
        pagination = query.paginate(page=page, per_page=per_page, error_out=False)
        transactions = pagination.items
        
        return jsonify({
            'transactions': [t.to_dict() for t in transactions],
            'pagination': {
                'page': page,
                'per_page': per_page,
                'total': pagination.total,
                'pages': pagination.pages
            }
        }), 200
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@transaction_bp.route('', methods=['POST'])
@token_required
def create_transaction():
    """Create a new transaction"""
    try:
        user = get_current_user()
        data = request.get_json()
        
        # Validate data
        errors = validate_transaction_data(data)
        if errors:
            return jsonify({'errors': errors}), 400
        
        # Check category if provided
        category = None
        if data.get('category_id'):
            category = Category.query.filter_by(
                id=data['category_id'],
                user_id=user.id
            ).first()
            if not category:
                return jsonify({'error': 'Category not found'}), 404
        
        # Parse date
        transaction_date = datetime.utcnow()
        if data.get('date'):
            try:
                date_str = data['date']
                # Handle datetime-local format (no timezone) or ISO format
                if 'T' in date_str and '+' not in date_str and 'Z' not in date_str:
                    # datetime-local format, treat as local time
                    transaction_date = datetime.fromisoformat(date_str)
                else:
                    transaction_date = datetime.fromisoformat(date_str.replace('Z', '+00:00'))
            except Exception as e:
                # If parsing fails, use current time
                pass
        
        # Create transaction
        transaction = Transaction(
            user_id=user.id,
            category_id=category.id if category else None,
            amount=data['amount'],
            description=data.get('description', ''),
            type=data['type'],
            date=transaction_date
        )
        
        db.session.add(transaction)
        db.session.commit()
        
        return jsonify({
            'message': 'Transaction created successfully',
            'transaction': transaction.to_dict()
        }), 201
    
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@transaction_bp.route('/<int:transaction_id>', methods=['GET'])
@token_required
def get_transaction(transaction_id):
    """Get a single transaction"""
    try:
        user = get_current_user()
        transaction = Transaction.query.filter_by(
            id=transaction_id,
            user_id=user.id
        ).first()
        
        if not transaction:
            return jsonify({'error': 'Transaction not found'}), 404
        
        return jsonify({'transaction': transaction.to_dict()}), 200
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@transaction_bp.route('/<int:transaction_id>', methods=['PUT'])
@token_required
def update_transaction(transaction_id):
    """Update a transaction"""
    try:
        user = get_current_user()
        transaction = Transaction.query.filter_by(
            id=transaction_id,
            user_id=user.id
        ).first()
        
        if not transaction:
            return jsonify({'error': 'Transaction not found'}), 404
        
        data = request.get_json()
        
        # Validate data
        errors = validate_transaction_data(data)
        if errors:
            return jsonify({'errors': errors}), 400
        
        # Update fields
        if 'amount' in data:
            transaction.amount = data['amount']
        if 'description' in data:
            transaction.description = data['description']
        if 'type' in data:
            transaction.type = data['type']
        if 'date' in data:
            try:
                date_str = data['date']
                # Handle datetime-local format (no timezone) or ISO format
                if 'T' in date_str and '+' not in date_str and 'Z' not in date_str:
                    transaction.date = datetime.fromisoformat(date_str)
                else:
                    transaction.date = datetime.fromisoformat(date_str.replace('Z', '+00:00'))
            except:
                pass
        if 'category_id' in data:
            if data['category_id']:
                category = Category.query.filter_by(
                    id=data['category_id'],
                    user_id=user.id
                ).first()
                if not category:
                    return jsonify({'error': 'Category not found'}), 404
                transaction.category_id = category.id
            else:
                transaction.category_id = None
        
        transaction.updated_at = datetime.utcnow()
        
        db.session.commit()
        
        return jsonify({
            'message': 'Transaction updated successfully',
            'transaction': transaction.to_dict()
        }), 200
    
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@transaction_bp.route('/<int:transaction_id>', methods=['DELETE'])
@token_required
def delete_transaction(transaction_id):
    """Delete a transaction"""
    try:
        user = get_current_user()
        transaction = Transaction.query.filter_by(
            id=transaction_id,
            user_id=user.id
        ).first()
        
        if not transaction:
            return jsonify({'error': 'Transaction not found'}), 404
        
        db.session.delete(transaction)
        db.session.commit()
        
        return jsonify({'message': 'Transaction deleted successfully'}), 200
    
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@transaction_bp.route('/export', methods=['GET'])
@token_required
def export_transactions():
    """Export transactions as CSV"""
    try:
        user = get_current_user()
        
        # Get all transactions (or apply same filters as GET endpoint)
        query = Transaction.query.filter_by(user_id=user.id)
        
        # Apply same filters as GET endpoint
        transaction_type = request.args.get('type')
        category_id = request.args.get('category_id', type=int)
        search = request.args.get('search', '')
        start_date = request.args.get('start_date')
        end_date = request.args.get('end_date')
        
        if transaction_type:
            query = query.filter(Transaction.type == transaction_type)
        if category_id:
            query = query.filter(Transaction.category_id == category_id)
        if search:
            query = query.filter(Transaction.description.ilike(f'%{search}%'))
        if start_date:
            try:
                start = datetime.fromisoformat(start_date.replace('Z', '+00:00'))
                query = query.filter(Transaction.date >= start)
            except:
                pass
        if end_date:
            try:
                end = datetime.fromisoformat(end_date.replace('Z', '+00:00'))
                query = query.filter(Transaction.date <= end)
            except:
                pass
        
        transactions = query.order_by(Transaction.date.desc()).all()
        
        csv_data = export_transactions_to_csv(transactions)
        
        return Response(
            csv_data,
            mimetype='text/csv',
            headers={'Content-Disposition': 'attachment; filename=transactions.csv'}
        )
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500
