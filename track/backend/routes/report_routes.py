from flask import Blueprint, request, jsonify
from datetime import datetime, timedelta
from sqlalchemy import func, extract
from backend.models import Transaction, Category, db
from backend.auth import token_required, get_current_user

report_bp = Blueprint('reports', __name__, url_prefix='/api/reports')

@report_bp.route('/summary', methods=['GET'])
@token_required
def get_summary():
    """Get summary statistics (total income, expense, balance)"""
    try:
        user = get_current_user()
        
        # Get date range filters
        start_date = request.args.get('start_date')
        end_date = request.args.get('end_date')
        
        # Build query
        query = Transaction.query.filter_by(user_id=user.id)
        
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
        
        # Calculate totals
        income_total = query.filter(Transaction.type == 'income').with_entities(
            func.sum(Transaction.amount)
        ).scalar() or 0
        
        expense_total = query.filter(Transaction.type == 'expense').with_entities(
            func.sum(Transaction.amount)
        ).scalar() or 0
        
        balance = float(income_total) - float(expense_total)
        transaction_count = query.count()
        
        return jsonify({
            'summary': {
                'total_income': float(income_total),
                'total_expense': float(expense_total),
                'balance': balance,
                'transaction_count': transaction_count
            }
        }), 200
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@report_bp.route('/by-category', methods=['GET'])
@token_required
def get_by_category():
    """Get spending breakdown by category"""
    try:
        user = get_current_user()
        
        # Get date range filters
        start_date = request.args.get('start_date')
        end_date = request.args.get('end_date')
        transaction_type = request.args.get('type', 'expense')  # Default to expense
        
        # Build query
        query = Transaction.query.filter_by(
            user_id=user.id,
            type=transaction_type
        )
        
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
        
        # Group by category
        results = query.join(Category, Transaction.category_id == Category.id).with_entities(
            Category.id,
            Category.name,
            Category.color,
            func.sum(Transaction.amount).label('total')
        ).group_by(Category.id, Category.name, Category.color).all()
        
        # Also get uncategorized
        uncategorized_query = query.filter(Transaction.category_id.is_(None))
        uncategorized_total = uncategorized_query.with_entities(
            func.sum(Transaction.amount)
        ).scalar() or 0
        
        categories = []
        for result in results:
            categories.append({
                'category_id': result.id,
                'category_name': result.name,
                'color': result.color,
                'total': float(result.total)
            })
        
        if uncategorized_total > 0:
            categories.append({
                'category_id': None,
                'category_name': 'Uncategorized',
                'color': '#95a5a6',
                'total': float(uncategorized_total)
            })
        
        return jsonify({
            'by_category': categories
        }), 200
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@report_bp.route('/timeline', methods=['GET'])
@token_required
def get_timeline():
    """Get transactions over time (grouped by day, week, or month)"""
    try:
        user = get_current_user()
        
        # Get parameters
        group_by = request.args.get('group_by', 'day')  # 'day', 'week', 'month'
        start_date = request.args.get('start_date')
        end_date = request.args.get('end_date')
        
        # Build query
        query = Transaction.query.filter_by(user_id=user.id)
        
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
        
        # Group by time period
        if group_by == 'day':
            date_format = func.date(Transaction.date)
        elif group_by == 'week':
            date_format = func.date_trunc('week', Transaction.date)
        elif group_by == 'month':
            date_format = func.date_trunc('month', Transaction.date)
        else:
            date_format = func.date(Transaction.date)
        
        # Get income and expense by period
        income_results = query.filter(Transaction.type == 'income').with_entities(
            date_format.label('period'),
            func.sum(Transaction.amount).label('total')
        ).group_by(date_format).order_by(date_format).all()
        
        expense_results = query.filter(Transaction.type == 'expense').with_entities(
            date_format.label('period'),
            func.sum(Transaction.amount).label('total')
        ).group_by(date_format).order_by(date_format).all()
        
        # Combine results
        timeline = {}
        for result in income_results:
            period_key = str(result.period)
            if period_key not in timeline:
                timeline[period_key] = {'period': period_key, 'income': 0, 'expense': 0}
            timeline[period_key]['income'] = float(result.total)
        
        for result in expense_results:
            period_key = str(result.period)
            if period_key not in timeline:
                timeline[period_key] = {'period': period_key, 'income': 0, 'expense': 0}
            timeline[period_key]['expense'] = float(result.total)
        
        timeline_list = sorted(timeline.values(), key=lambda x: x['period'])
        
        return jsonify({
            'timeline': timeline_list,
            'group_by': group_by
        }), 200
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500
