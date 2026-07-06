from pymongo import MongoClient
from pymongo.errors import ConnectionFailure, OperationFailure
from flask import current_app, g
from app.config import Config
import certifi

class Database:
    """Manages the MongoDB Atlas client and connection lifecycle."""
    def __init__(self):
        self.client = None
        self.db = None

    def get_db(self):
        """
        Connects to MongoDB Atlas and returns the database object.
        Reuses connection if already initialized (singleton-like pattern).
        """
        # If MONGO_URI is not set, don't crash yet, let routes return proper mock/graceful warnings.
        if not Config.MONGO_URI:
            return None
            
        if self.db is None:
            try:
                print("LOADED URI:", Config.MONGO_URI)
                # Initialize PyMongo client with standard Server Selection Timeout (5 seconds)
                self.client = MongoClient(
                Config.MONGO_URI,
                serverSelectionTimeoutMS=5000,
                tlsCAFile=certifi.where()
                )
                # Select the designated database
                self.db = self.client[Config.MONGO_DB_NAME]
                
                # Check connection connectivity immediately
                self.client.admin.command('ping')
                print("[SUCCESS] Successfully connected to MongoDB Atlas database!")
                
                # Run index creations
                self.create_indices()
            except (ConnectionFailure, OperationFailure) as e:
                print(f"[DATABASE ERROR] Failed to connect to MongoDB Atlas: {e}")
                self.db = None
                
        return self.db

    def create_indices(self):
        """
        Creates performance indices for rapid query operations:
        - uploadDate: single field index for date-range filter requests.
        - uploadTimestamp: single field index to retrieve latest uploads.
        """
        if self.db is not None:
            try:
                videos_col = self.db['videos']
                
                # Create index on uploadDate for range queries
                videos_col.create_index("uploadDate")
                # Create index on uploadTimestamp (descending) for latest video lists
                videos_col.create_index([("uploadTimestamp", -1)])
                print("[DATABASE INFO] MongoDB query indices verified successfully.")
            except Exception as e:
                print(f"[DATABASE WARNING] Failed to create indices: {e}")

# Global instance of the Database manager
db_manager = Database()

def get_db():
    """Flask helper function to retrieve the DB connection."""
    return db_manager.get_db()
