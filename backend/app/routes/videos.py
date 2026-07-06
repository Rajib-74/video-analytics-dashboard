import uuid
from datetime import datetime
from flask import Blueprint, request, jsonify
from app.db import get_db
from app.models.video import VideoModel
from app.services.s3_service import s3_service
from app.services.video_processor import dispatch_video_processing
from app.utils.validators import allowed_file, validate_date_string

videos_bp = Blueprint('videos', __name__)

# =========================================================================================
# DEVELOPER COMFORT: IN-MEMORY FALLBACK DATABASE
# If MongoDB Atlas is not yet configured or reachable, the application falls back
# to this in-memory list so the entire suite (React dashboard, S3 uploading/local,
# background processing, and search filters) is IMMEDIATELY testable offline.
# =========================================================================================
_in_memory_db = []

def _simulated_in_memory_processor(video_id):
    """Simulates background video processing for in-memory DB entries."""
    import time
    time.sleep(5)
    for video in _in_memory_db:
        if video['_id'] == video_id:
            video['status'] = 'completed'
            video['metadata'] = {
                "duration": 42.5,
                "thumbnailUrl": "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=800",
                "fileSize": 1245890,
                "contentType": "video/mp4"
            }
            break

def _dispatch_in_memory_processor(video_id):
    import threading
    worker = threading.Thread(target=_simulated_in_memory_processor, args=(video_id,))
    worker.daemon = True
    worker.start()

# =========================================================================================
# ENDPOINTS
# =========================================================================================

@videos_bp.route('', methods=['GET'])
def get_videos():
    """
    GET /api/videos
    Fetches all videos. Supports date range search filtering via query parameters.
    Query parameters:
      - startDate (YYYY-MM-DD)
      - endDate (YYYY-MM-DD)
    """
    db = get_db()
    start_date = request.args.get('startDate', '').strip()
    end_date = request.args.get('endDate', '').strip()

    # Validate dates if supplied
    if start_date:
        try:
            validate_date_string(start_date)
        except ValueError as e:
            return jsonify({"error": f"Invalid startDate: {str(e)}"}), 400
    if end_date:
        try:
            validate_date_string(end_date)
        except ValueError as e:
            return jsonify({"error": f"Invalid endDate: {str(e)}"}), 400

    # Execute MongoDB query
    if db is not None:
        try:
            videos = VideoModel.get_all(db, start_date or None, end_date or None)
            return jsonify(videos), 200
        except Exception as e:
            return jsonify({"error": f"Database query failed: {str(e)}"}), 500
            
    # Execute In-Memory Fallback query
    print("[FALLBACK ACTIVE] Fetching videos from in-memory database.")
    filtered_videos = []
    for video in _in_memory_db:
        # Check boundary ranges
        if start_date and video['uploadDate'] < start_date:
            continue
        if end_date and video['uploadDate'] > end_date:
            continue
        filtered_videos.append(video)
        
    # Sort latest uploads first
    filtered_videos.sort(key=lambda x: x['uploadTimestamp'], reverse=True)
    return jsonify(filtered_videos), 200


@videos_bp.route('/<video_id>', methods=['GET'])
def get_video(video_id):
    """
    GET /api/videos/<id>
    Fetches a single video by its unique ID.
    """
    db = get_db()
    
    if db is not None:
        video = VideoModel.get_by_id(db, video_id)
        if not video:
            return jsonify({"error": "Video not found"}), 404
        return jsonify(video), 200
        
    # Fallback lookup
    for video in _in_memory_db:
        if video['_id'] == video_id:
            return jsonify(video), 200
    return jsonify({"error": "Video not found (in-memory)"}), 404


@videos_bp.route('', methods=['POST'])
def upload_video():
    """
    POST /api/videos
    Content-Type: multipart/form-data
    Uploads a new video file to S3 (or local fallback) and records its metadata in DB.
    Parameters in request:
      - file: Binary video file (e.g. mp4)
      - title: String (Required)
      - uploadDate: String (Required, YYYY-MM-DD)
      - description: String (Optional)
    """
    db = get_db()
    
    # 1. Validation - Ensure file is present in request
    if 'file' not in request.files:
        return jsonify({"error": "No file uploaded in the request multipart-form."}), 400
        
    file = request.files['file']
    if file.filename == '':
        return jsonify({"error": "File name is empty."}), 400
        
    # 2. Validation - Check file type extension
    if not allowed_file(file.filename):
        return jsonify({
            "error": "Unsupported file format. Please upload a standard video (mp4, avi, mov, mkv, webm)."
        }), 400

    # Extract metadata form fields
    form_data = request.form.to_dict()
    
    # Validate text fields (title, uploadDate, description)
    try:
        from app.utils.validators import validate_video_metadata
        cleaned_metadata = validate_video_metadata(form_data)
    except ValueError as e:
        # e.args[0] contains the validation errors dict
        return jsonify({"validation_errors": e.args[0]}), 400

    # 3. File Upload via S3 Service (handles local fallback seamlessly if offline)
    try:
        upload_result = s3_service.upload_file(file)
    except Exception as e:
        return jsonify({"error": f"Storage upload failed: {str(e)}"}), 500

    # 4. Save to Database
    if db is not None:
        try:
            # Structurize database schema representation
            video_doc = VideoModel.prepare_create(
                cleaned_metadata,
                s3_url=upload_result['s3_url'],
                s3_key=upload_result['s3_key'],
                storage_type=upload_result['storage_type']
            )
            created_video = VideoModel.create(db, video_doc)
            
            # Dispatch async background transcoding simulation task
            dispatch_video_processing(created_video['_id'])
            
            return jsonify({
                "message": "Video uploaded successfully. Background processing started.",
                "video": created_video
            }), 201
        except Exception as e:
            # Cleanup storage file if DB write fails to prevent orphaned files
            s3_service.delete_file(upload_result['s3_key'], upload_result['storage_type'])
            return jsonify({"error": f"Database insertion failed: {str(e)}"}), 500
            
    # Save to In-Memory Fallback DB
    print("[FALLBACK ACTIVE] Saving video to in-memory database.")
    video_id = uuid.uuid4().hex
    in_memory_doc = {
        "_id": video_id,
        "title": cleaned_metadata['title'],
        "description": cleaned_metadata['description'],
        "uploadDate": cleaned_metadata['uploadDate'],
        "s3Url": upload_result['s3_url'],
        "s3Key": upload_result['s3_key'],
        "storageType": upload_result['storage_type'],
        "status": "pending",
        "uploadTimestamp": datetime.utcnow().isoformat(),
        "metadata": {
            "duration": None,
            "fileSize": 0,
            "contentType": file.content_type,
            "thumbnailUrl": None
        }
    }
    _in_memory_db.append(in_memory_doc)
    
    # Dispatch simulated worker for offline list
    _dispatch_in_memory_processor(video_id)
    
    return jsonify({
        "message": "Video uploaded successfully (in-memory). Background processing started.",
        "video": in_memory_doc
    }), 201


@videos_bp.route('/<video_id>', methods=['PUT'])
def update_video(video_id):
    """
    PUT /api/videos/<id>
    Content-Type: application/json
    Updates metadata fields (title, uploadDate, description) of a video.
    """
    db = get_db()
    update_payload = request.get_json() or {}
    
    if not update_payload:
        return jsonify({"error": "No update fields provided."}), 400

    if db is not None:
        try:
            updated_video = VideoModel.update_metadata(db, video_id, update_payload)
            if not updated_video:
                return jsonify({"error": "Video not found"}), 404
            return jsonify({
                "message": "Video metadata updated successfully.",
                "video": updated_video
            }), 200
        except ValueError as e:
            return jsonify({"validation_errors": e.args[0]}), 400
        except Exception as e:
            return jsonify({"error": f"Database update failed: {str(e)}"}), 500

    # In-memory update
    print("[FALLBACK ACTIVE] Updating video in in-memory database.")
    for video in _in_memory_db:
        if video['_id'] == video_id:
            # Inline validation matching VideoModel logic
            errors = {}
            if 'title' in update_payload:
                t = update_payload['title'].strip()
                if not t or len(t) < 3 or len(t) > 100:
                    errors['title'] = "Title must be between 3 and 100 characters."
                else:
                    video['title'] = t
            if 'uploadDate' in update_payload:
                d = update_payload['uploadDate'].strip()
                try:
                    validate_date_string(d)
                    video['uploadDate'] = d
                except ValueError as ev:
                    errors['uploadDate'] = str(ev)
            if 'description' in update_payload:
                desc = update_payload['description']
                if desc and len(desc) > 500:
                    errors['description'] = "Description cannot exceed 500 characters."
                else:
                    video['description'] = desc.strip() if desc else ""
                    
            if errors:
                return jsonify({"validation_errors": errors}), 400
                
            return jsonify({
                "message": "Video metadata updated successfully (in-memory).",
                "video": video
            }), 200
            
    return jsonify({"error": "Video not found (in-memory)"}), 404


@videos_bp.route('/<video_id>', methods=['DELETE'])
def delete_video(video_id):
    """
    DELETE /api/videos/<id>
    Deletes the video document and deletes the actual file from AWS S3 or local directory.
    """
    db = get_db()
    
    if db is not None:
        try:
            deleted_doc = VideoModel.delete(db, video_id)
            if not deleted_doc:
                return jsonify({"error": "Video not found"}), 404
                
            # Trigger S3/Local file deletion using storage key
            s3_service.delete_file(deleted_doc.get('s3Key'), deleted_doc.get('storageType', 's3'))
            
            return jsonify({"message": "Video document and associated file deleted successfully."}), 200
        except Exception as e:
            return jsonify({"error": f"Database deletion failed: {str(e)}"}), 500

    # In-memory delete
    print("[FALLBACK ACTIVE] Deleting video from in-memory database.")
    for idx, video in enumerate(_in_memory_db):
        if video['_id'] == video_id:
            deleted_video = _in_memory_db.pop(idx)
            # Trigger storage file delete
            s3_service.delete_file(deleted_video.get('s3Key'), deleted_video.get('storageType', 'local'))
            return jsonify({"message": "Video and associated file deleted successfully (in-memory)."}), 200
            
    return jsonify({"error": "Video not found (in-memory)"}), 404
