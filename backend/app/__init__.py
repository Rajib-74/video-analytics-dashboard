import os
from flask import Flask, send_from_directory, jsonify
from flask_cors import CORS
from app.config import Config
from app.db import get_db

def create_app():
    """
    Application Factory Pattern for Flask.
    Configures and returns the Flask application instance.
    """
    app = Flask(__name__)
    
    # 1. Load Configurations
    app.config.from_object(Config)
    
    # Validate configuration rules (checks for env variables)
    Config.validate_config()
    
    # 2. Configure CORS
    # Enables our React frontend (running on e.g. localhost:5173) to communicate with Flask (running on port 5000)
    CORS(app, resources={r"/api/*": {"origins": "*"},r"/health": {"origins": "*"}})
    
    # 3. Create absolute upload folder path for the local storage fallback
    # Resolves to `d:\Internship\uploads`
    uploads_path = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'uploads')
    
    # Serve files from the local 'uploads' directory
    # This route allows developers to stream uploaded videos locally without S3 credentials!
    @app.route('/uploads/<path:filename>', methods=['GET'])
    def serve_uploaded_file(filename):
        return send_from_directory(uploads_path, filename)
        
    # 4. Register Blueprints
    from app.routes.videos import videos_bp
    app.register_blueprint(videos_bp, url_prefix='/api/videos')
    
    # Root status check endpoint
    @app.route('/health', methods=['GET'])
    def health_check():
        db = get_db()
        status = {
            "status": "healthy",
            "environment": Config.FLASK_ENV,
            "database_connected": db is not None,
            "s3_storage_active": all([Config.AWS_ACCESS_KEY_ID, Config.AWS_SECRET_ACCESS_KEY, Config.AWS_S3_BUCKET_NAME])
        }
        return jsonify(status), 200

    # General error handlers for robust operation
    @app.errorhandler(413)
    def file_too_large(e):
        return jsonify({"error": "File size exceeds the permitted limit (100 MB max)."}), 413
        
    @app.errorhandler(404)
    def not_found(e):
        return jsonify({"error": "Endpoint not found."}), 404
        
    @app.errorhandler(500)
    def internal_server_error(e):
        return jsonify({"error": "An internal server error occurred. Please try again later."}), 500
        
    return app
