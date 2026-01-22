from flask import Blueprint, request, jsonify
from backend.models import Category, Transaction, db
from backend.auth import token_required, get_current_user
from backend.utils import validate_category_data

category_bp = Blueprint('categories', __name__, url_prefix='/api/categories')

@category_bp.route('', methods=['GET'])
@token_required
def get_categories():
    """Get all categories for current user"""
    try:
        user = get_current_user()
        categories = Category.query.filter_by(user_id=user.id).order_by(Category.name).all()
        
        return jsonify({
            'categories': [c.to_dict() for c in categories]
        }), 200
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@category_bp.route('/<int:category_id>', methods=['GET'])
@token_required
def get_category(category_id):
    """Get a single category"""
    try:
        user = get_current_user()
        category = Category.query.filter_by(
            id=category_id,
            user_id=user.id
        ).first()
        
        if not category:
            return jsonify({'error': 'Category not found'}), 404
        
        return jsonify({'category': category.to_dict()}), 200
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@category_bp.route('', methods=['POST'])
@token_required
def create_category():
    """Create a new category"""
    try:
        user = get_current_user()
        data = request.get_json()
        
        # Validate data
        errors = validate_category_data(data)
        if errors:
            return jsonify({'errors': errors}), 400
        
        # Check if category with same name already exists for this user
        existing = Category.query.filter_by(
            name=data['name'].strip(),
            user_id=user.id
        ).first()
        
        if existing:
            return jsonify({'error': 'Category with this name already exists'}), 400
        
        # Create category
        category = Category(
            name=data['name'].strip(),
            user_id=user.id,
            color=data.get('color', '#3498db')
        )
        
        db.session.add(category)
        db.session.commit()
        
        return jsonify({
            'message': 'Category created successfully',
            'category': category.to_dict()
        }), 201
    
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@category_bp.route('/<int:category_id>', methods=['PUT'])
@token_required
def update_category(category_id):
    """Update a category"""
    try:
        user = get_current_user()
        category = Category.query.filter_by(
            id=category_id,
            user_id=user.id
        ).first()
        
        if not category:
            return jsonify({'error': 'Category not found'}), 404
        
        data = request.get_json()
        
        # Validate data
        errors = validate_category_data(data)
        if errors:
            return jsonify({'errors': errors}), 400
        
        # Check if another category with same name exists
        if 'name' in data and data['name'].strip() != category.name:
            existing = Category.query.filter_by(
                name=data['name'].strip(),
                user_id=user.id
            ).first()
            
            if existing:
                return jsonify({'error': 'Category with this name already exists'}), 400
        
        # Update fields
        if 'name' in data:
            category.name = data['name'].strip()
        if 'color' in data:
            category.color = data['color']
        
        db.session.commit()
        
        return jsonify({
            'message': 'Category updated successfully',
            'category': category.to_dict()
        }), 200
    
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@category_bp.route('/<int:category_id>', methods=['DELETE'])
@token_required
def delete_category(category_id):
    """Delete a category"""
    try:
        user = get_current_user()
        category = Category.query.filter_by(
            id=category_id,
            user_id=user.id
        ).first()
        
        if not category:
            return jsonify({'error': 'Category not found'}), 404
        
        # Check if category is used in transactions
        transaction_count = Transaction.query.filter_by(category_id=category_id).count()
        if transaction_count > 0:
            return jsonify({
                'error': f'Cannot delete category. It is used in {transaction_count} transaction(s)'
            }), 400
        
        db.session.delete(category)
        db.session.commit()
        
        return jsonify({'message': 'Category deleted successfully'}), 200
    
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500
