from flask import Flask, send_from_directory
from flask_cors import CORS
from backend.config import Config
from backend.models import db
from backend.auth import init_auth
from backend.routes.auth_routes import auth_bp
from backend.routes.transaction_routes import transaction_bp
from backend.routes.category_routes import category_bp
from backend.routes.report_routes import report_bp
import os

def create_app():
    """Create and configure Flask application"""
    app = Flask(__name__, static_folder='../frontend', static_url_path='')
    app.config.from_object(Config)
    
    # Initialize extensions
    db.init_app(app)
    init_auth(app)
    # Configure CORS to allow all origins and methods
    CORS(app, 
         resources={r"/api/*": {
             "origins": "*",
             "methods": ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
             "allow_headers": ["Content-Type", "Authorization"]
         }})
    
    # Register blueprints
    app.register_blueprint(auth_bp)
    app.register_blueprint(transaction_bp)
    app.register_blueprint(category_bp)
    app.register_blueprint(report_bp)
    
    # Serve frontend files (only for non-API routes)
    @app.route('/')
    def index():
        return send_from_directory(app.static_folder, 'index.html')
    
    @app.route('/<path:path>')
    def serve_static(path):
        # Don't serve static files for API routes
        if path.startswith('api/'):
            return jsonify({'error': 'Not found'}), 404
        return send_from_directory(app.static_folder, path)
    
    # Create database tables
    with app.app_context():
        db.create_all()
    
    return app

if __name__ == '__main__':
    app = create_app()
    app.run(debug=True, host='0.0.0.0', port=5000)
