import threading
import time
from bson import ObjectId
from app.db import get_db

def _simulate_video_processing(video_id):
    """
    Private worker function that runs in a background thread.
    Simulates real video processing (transcoding, extracting duration, thumbnail generation).
    """
    
    db = get_db()
    if db is None:
        return
        
    try:
        # 1. Transition to 'processing' state
        db.videos.update_one(
            {"_id": ObjectId(video_id)},
            {"$set": {"status": "processing"}}
        )
        print(f"[BACKGROUND WORKER] Video {video_id} status set to 'processing'.")
        
        # 2. Simulate processing work (e.g. read stream, run ffmpeg, compress)
        # Sleep for 5 seconds to let the user see the transition states in the React frontend!
        time.sleep(5)
        
        # 3. Simulate successfully computed metadata
        mock_metadata = {
            "duration": 42.5, # 42.5 seconds video duration
            "thumbnailUrl": "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=800", # beautiful abstract mock thumbnail
            "fileSize": 1245890, # 1.2 MB
            "contentType": "video/mp4"
        }
        
        # 4. Transition to 'completed' state
        db.videos.update_one(
            {"_id": ObjectId(video_id)},
            {
                "$set": {
                    "status": "completed",
                    "metadata": mock_metadata
                }
            }
        )
        print(f"[BACKGROUND WORKER] Video {video_id} processing completed successfully!")
        
    except Exception as e:
        print(f"[BACKGROUND WORKER ERROR] Video {video_id} processing failed: {e}")
        db.videos.update_one(
            {"_id": ObjectId(video_id)},
            {"$set": {"status": "failed", "error_message": str(e)}}
        )

def dispatch_video_processing(video_id):
    """
    Dispatches a video processing background task.
    Currently utilizes Python native threads to avoid external dependencies like Redis/Celery.
    
    =========================================================================================
    FUTURE PROOF ARCHITECTURE EXPLANATION:
    To scale to production with a real processing queue:
    1. Replace this thread with a Celery Task:
       
       # app/tasks.py
       @celery.task
       def process_video_task(video_id):
           # actual ffmpeg / transcoding code here
           
       # Here in dispatch_video_processing:
       from app.tasks import process_video_task
       process_video_task.delay(str(video_id))
       
    2. Alternatively, invoke an AWS Lambda or AWS Elemental MediaConvert job.
    =========================================================================================
    """
    worker_thread = threading.Thread(
        target=_simulate_video_processing,
        args=(video_id,)
    )
    worker_thread.daemon = True
    worker_thread.start()
    print(f"[SYSTEM] Dispatched background thread for processing video {video_id}.")
