import os
from dotenv import load_dotenv

# Load environment variables from a .env file if it exists
load_dotenv()

class Config:
    """Base configuration class."""
    SECRET_KEY = os.environ.get('SECRET_KEY', 'default-development-key-please-change-me')
    FLASK_ENV = os.environ.get('FLASK_ENV', 'development')
    
    # MongoDB Atlas Settings
    MONGO_URI = os.environ.get('MONGO_URI')
    MONGO_DB_NAME = os.environ.get('MONGO_DB_NAME', 'video_vault')
    
    # AWS S3 Settings
    AWS_ACCESS_KEY_ID = os.environ.get('AWS_ACCESS_KEY_ID')
    AWS_SECRET_ACCESS_KEY = os.environ.get('AWS_SECRET_ACCESS_KEY')
    AWS_REGION = os.environ.get('AWS_REGION', 'us-east-1')
    AWS_S3_BUCKET_NAME = os.environ.get('AWS_S3_BUCKET_NAME')

    @classmethod
    def validate_config(cls):
        """
        Validates that critical production environment variables are present.
        Prints warning or raises descriptive configuration errors.
        """
        missing_vars = []
        if not cls.MONGO_URI:
            missing_vars.append("MONGO_URI")
        if not cls.AWS_ACCESS_KEY_ID:
            missing_vars.append("AWS_ACCESS_KEY_ID")
        if not cls.AWS_SECRET_ACCESS_KEY:
            missing_vars.append("AWS_SECRET_ACCESS_KEY")
        if not cls.AWS_S3_BUCKET_NAME:
            missing_vars.append("AWS_S3_BUCKET_NAME")
            
        if missing_vars:
            print(f"\n[WARNING] Critical configurations missing: {', '.join(missing_vars)}")
            print("[INFO] Make sure to create a .env file based on .env.example in the backend directory.\n")
            # In production mode, we should raise an error to prevent server spin-up with invalid credentials
            if cls.FLASK_ENV == 'production':
                raise ValueError(f"Missing required environment variables for production: {', '.join(missing_vars)}")
