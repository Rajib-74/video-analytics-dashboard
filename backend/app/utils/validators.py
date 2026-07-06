import re
from datetime import datetime

# Allowed video formats
ALLOWED_VIDEO_EXTENSIONS = {'mp4', 'avi', 'mov', 'mkv', 'webm', 'mpeg', 'quicktime'}

# Maximum file size allowed: 100 MB in bytes
MAX_CONTENT_LENGTH = 100 * 1024 * 1024 

def allowed_file(filename):
    """
    Checks if a file extension is in our list of supported formats.
    """
    return '.' in filename and \
           filename.rsplit('.', 1)[1].lower() in ALLOWED_VIDEO_EXTENSIONS

def validate_date_string(date_str):
    """
    Validates that a date string is in YYYY-MM-DD format and is a valid real date.
    Returns datetime object if valid, else raises ValueError.
    """
    if not date_str or not isinstance(date_str, str):
        raise ValueError("Date must be a non-empty string in YYYY-MM-DD format.")
        
    # Check regex pattern first to ensure format
    if not re.match(r'^\d{4}-\d{2}-\d{2}$', date_str):
        raise ValueError("Date must match format YYYY-MM-DD exactly.")
        
    try:
        # Validate that date exists (e.g. not Feb 30th)
        parsed_date = datetime.strptime(date_str, "%Y-%m-%d")
        return parsed_date
    except ValueError:
        raise ValueError("Invalid date. Please provide a real calendar date.")

def validate_video_metadata(data):
    """
    Validates general fields (title, description, uploadDate) of a video payload.
    Returns cleaned data dictionary, or raises ValueError with specific reasons.
    """
    errors = {}
    
    # 1. Validate Title
    title = data.get('title', '').strip()
    if not title:
        errors['title'] = "Title is required."
    elif len(title) < 3 or len(title) > 100:
        errors['title'] = "Title must be between 3 and 100 characters."
        
    # 2. Validate uploadDate
    upload_date = data.get('uploadDate', '').strip()
    if not upload_date:
        errors['uploadDate'] = "Upload date is required."
    else:
        try:
            validate_date_string(upload_date)
        except ValueError as e:
            errors['uploadDate'] = str(e)
            
    # 3. Validate Description (Optional)
    description = data.get('description', '')
    if description and len(description) > 500:
        errors['description'] = "Description cannot exceed 500 characters."
        
    if errors:
        raise ValueError(errors)
        
    return {
        'title': title,
        'uploadDate': upload_date,
        'description': description.strip() if description else ""
    }
