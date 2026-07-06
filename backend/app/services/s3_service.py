import os
import uuid
import boto3
from werkzeug.utils import secure_filename
from botocore.exceptions import ClientError
from app.config import Config

class S3Service:
    """Manages files uploaded to AWS S3, with a graceful local storage fallback for offline development."""
    def __init__(self):
        self.s3_client = None
        self.use_fallback = False
        
        # Setup local fallback folder path
        self.fallback_dir = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), 'uploads')
        
        # Determine if S3 configuration is fully set up
        s3_configured = all([
            Config.AWS_ACCESS_KEY_ID,
            Config.AWS_SECRET_ACCESS_KEY,
            Config.AWS_S3_BUCKET_NAME
        ])
        
        if s3_configured:
            try:
                self.s3_client = boto3.client(
                    's3',
                    aws_access_key_id=Config.AWS_ACCESS_KEY_ID,
                    aws_secret_access_key=Config.AWS_SECRET_ACCESS_KEY,
                    region_name=Config.AWS_REGION
                )
                # Verify bucket exists/accessible
                self.s3_client.head_bucket(Bucket=Config.AWS_S3_BUCKET_NAME)
                print(f"[SUCCESS] AWS S3 connected! Bucket: {Config.AWS_S3_BUCKET_NAME}")
            except Exception as e:
                print(f"[AWS S3 WARNING] Failed to verify bucket: {e}. Falling back to Local Storage.")
                self.use_fallback = True
        else:
            print("[AWS S3 INFO] AWS S3 configuration is incomplete. Standard local storage fallback active.")
            self.use_fallback = True
            
        # Ensure local fallback directory exists
        if self.use_fallback and not os.path.exists(self.fallback_dir):
            os.makedirs(self.fallback_dir)

    def upload_file(self, file, folder="videos"):
        """
        Uploads a file. If S3 credentials exist, uploads to AWS S3.
        Otherwise, saves to local filesystem for complete functionality without cloud setup.
        
        Returns:
            dict: { 's3_url': url_string, 's3_key': key_string, 'storage_type': 's3'|'local' }
        """
        original_name = secure_filename(file.filename)
        # Generate unique file name using UUID to prevent overwrite collisions
        unique_id = uuid.uuid4().hex
        extension = original_name.rsplit('.', 1)[1].lower() if '.' in original_name else 'mp4'
        file_key = f"{folder}/{unique_id}.{extension}"
        
        if not self.use_fallback:
            try:
                # Upload to S3 bucket with public-read ACL so the video is streamable directly
                # If your bucket has restrictive Block Public Access, you can change ACL or use presigned URLs.
               print("FILE CLOSED:", file.stream.closed)
               print("FILE NAME:", file.filename)
               file.stream.seek(0)

               self.s3_client.upload_fileobj(
                file.stream,
                Config.AWS_S3_BUCKET_NAME,
                file_key,
                ExtraArgs={
                   "ContentType": file.content_type,
                    
                }
           )
                
                # Standard URL syntax: https://<bucket>.s3.<region>.amazonaws.com/<key>
               s3_url = f"https://{Config.AWS_S3_BUCKET_NAME}.s3.{Config.AWS_REGION}.amazonaws.com/{file_key}"
                
               return {
                    "s3_url": s3_url,
                    "s3_key": file_key,
                    "storage_type": "s3"
                }
            except ClientError as e:
                print(f"[AWS S3 ERROR] Upload failed: {e}")
                # Fallback to local instead of failing
                print("[AWS S3 INFO] Attempting upload to local fallback storage after S3 failure.")
        
        # Local fallback execution
        local_path = os.path.join(self.fallback_dir, f"{unique_id}.{extension}")
        file.seek(0) # Reset stream pointer
        file.save(local_path)
        
        # Local access URL (assumes server runs on port 5000 by default)
        local_url = f"http://localhost:5000/uploads/{unique_id}.{extension}"
        
        return {
            "s3_url": local_url,
            "s3_key": f"{unique_id}.{extension}",
            "storage_type": "local"
        }

    def delete_file(self, file_key, storage_type="s3"):
        """
        Deletes a file. Cleans up from AWS S3 or local directory as appropriate.
        """
        if not file_key:
            return False
            
        if storage_type == "s3" and not self.use_fallback:
            try:
                self.s3_client.delete_object(
                    Bucket=Config.AWS_S3_BUCKET_NAME,
                    Key=file_key
                )
                print(f"[SUCCESS] Deleted object {file_key} from AWS S3.")
                return True
            except ClientError as e:
                print(f"[AWS S3 ERROR] Failed to delete object: {e}")
                return False
        else:
            # Delete local file
            local_path = os.path.join(self.fallback_dir, file_key)
            if os.path.exists(local_path):
                try:
                    os.remove(local_path)
                    print(f"[SUCCESS] Deleted local file {file_key}.")
                    return True
                except OSError as e:
                    print(f"[LOCAL STORAGE ERROR] Failed to delete file: {e}")
                    return False
            return False

# Global instance of S3 Service
s3_service = S3Service()
