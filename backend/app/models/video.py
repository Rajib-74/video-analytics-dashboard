from datetime import datetime
from bson import ObjectId
from app.utils.validators import validate_video_metadata

class VideoModel:
    """
    Model wrapper representing MongoDB interactions and data formats for Video documents.
    Enforces strict validation, mapping, and sanitization on document actions.
    """
    @staticmethod
    def serialize(doc):
        """Converts BSON/MongoDB documents to JSON-serializable dictionaries."""
        if not doc:
            return None
        doc_serialized = dict(doc)
        doc_serialized['_id'] = str(doc['_id'])
        
        # Serialize datetime timestamps
        if 'uploadTimestamp' in doc_serialized and isinstance(doc_serialized['uploadTimestamp'], datetime):
            doc_serialized['uploadTimestamp'] = doc_serialized['uploadTimestamp'].isoformat()
            
        return doc_serialized

    @staticmethod
    def prepare_create(data, s3_url, s3_key, storage_type):
        """
        Validates request data and merges it with file storage variables
        to form a standard database document structure.
        """
        # Run validators
        cleaned_data = validate_video_metadata(data)
        
        # Build complete schema document
        video_doc = {
            "title": cleaned_data['title'],
            "description": cleaned_data['description'],
            "uploadDate": cleaned_data['uploadDate'], # YYYY-MM-DD format
            "s3Url": s3_url,
            "s3Key": s3_key,
            "storageType": storage_type,
            "status": "pending", # Initial state machine state
            "uploadTimestamp": datetime.utcnow(),
            "metadata": {
                "duration": None,
                "fileSize": 0,
                "contentType": None,
                "thumbnailUrl": None
            }
        }
        return video_doc

    @classmethod
    def get_all(cls, db, start_date=None, end_date=None):
        """
        Retrieves all videos. If start_date and end_date are provided,
        performs an efficient index range search on 'uploadDate' field.
        """
        if db is None:
            return []
            
        query = {}
        # Apply YYYY-MM-DD string comparisons (highly performant in MongoDB)
        if start_date or end_date:
            date_filter = {}
            if start_date:
                date_filter["$gte"] = start_date
            if end_date:
                date_filter["$lte"] = end_date
            query["uploadDate"] = date_filter

        # Retrieve videos sorted by latest upload timestamp first
        cursor = db.videos.find(query).sort("uploadTimestamp", -1)
        return [cls.serialize(video) for video in cursor]

    @classmethod
    def get_by_id(cls, db, video_id):
        """Fetches a single video by its ObjectID."""
        if db is None:
            return None
        try:
            doc = db.videos.find_one({"_id": ObjectId(video_id)})
            return cls.serialize(doc) if doc else None
        except Exception:
            return None

    @classmethod
    def create(cls, db, document):
        """Inserts a new video document into the videos collection."""
        if db is None:
            raise RuntimeError("Database connection not initialized.")
        result = db.videos.insert_one(document)
        document['_id'] = result.inserted_id
        return cls.serialize(document)

    @classmethod
    def update_metadata(cls, db, video_id, update_data):
        """
        Validates and updates only metadata fields (title, uploadDate, description)
        of an existing video document.
        """
        if db is None:
            raise RuntimeError("Database connection not initialized.")
            
        # Filter and validate incoming changes
        cleaned_updates = {}
        errors = {}
        
        if 'title' in update_data:
            title = update_data['title'].strip()
            if not title:
                errors['title'] = "Title is required."
            elif len(title) < 3 or len(title) > 100:
                errors['title'] = "Title must be between 3 and 100 characters."
            else:
                cleaned_updates['title'] = title
                
        if 'uploadDate' in update_data:
            from app.utils.validators import validate_date_string
            upload_date = update_data['uploadDate'].strip()
            if not upload_date:
                errors['uploadDate'] = "Upload date is required."
            else:
                try:
                    validate_date_string(upload_date)
                    cleaned_updates['uploadDate'] = upload_date
                except ValueError as e:
                    errors['uploadDate'] = str(e)
                    
        if 'description' in update_data:
            description = update_data['description']
            if description and len(description) > 500:
                errors['description'] = "Description cannot exceed 500 characters."
            else:
                cleaned_updates['description'] = description.strip() if description else ""

        if errors:
            raise ValueError(errors)
            
        if not cleaned_updates:
            return cls.get_by_id(db, video_id)
            
        # Run database update
        try:
            result = db.videos.update_one(
                {"_id": ObjectId(video_id)},
                {"$set": cleaned_updates}
            )
            if result.matched_count == 0:
                return None
            return cls.get_by_id(db, video_id)
        except Exception:
            return None

    @classmethod
    def delete(cls, db, video_id):
        """
        Deletes a video document and returns the deleted document info
        (crucial for cleaning up corresponding files in S3).
        """
        if db is None:
            raise RuntimeError("Database connection not initialized.")
        try:
            doc = db.videos.find_one({"_id": ObjectId(video_id)})
            if not doc:
                return None
            db.videos.delete_one({"_id": ObjectId(video_id)})
            return doc
        except Exception:
            return None
