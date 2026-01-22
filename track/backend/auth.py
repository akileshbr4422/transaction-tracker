from functools import wraps
from flask import jsonify
from flask_jwt_extended import JWTManager, create_access_token, get_jwt_identity, verify_jwt_in_request
from werkzeug.security import check_password_hash
from backend.models import User, db

jwt = JWTManager()

def init_auth(app):
    """Initialize JWT with Flask app"""
    jwt.init_app(app)

def create_token(user):
    """Create JWT access token for user"""
    return create_access_token(identity=user.id)

def get_current_user():
    """Get current authenticated user"""
    try:
        user_id = get_jwt_identity()
        return User.query.get(user_id)
    except:
        return None

def token_required(f):
    """Decorator to require JWT token for route"""
    @wraps(f)
    def decorated(*args, **kwargs):
        try:
            verify_jwt_in_request()
            user = get_current_user()
            if not user:
                return jsonify({'error': 'Invalid token'}), 401
            return f(*args, **kwargs)
        except Exception as e:
            return jsonify({'error': 'Token is missing or invalid'}), 401
    return decorated
