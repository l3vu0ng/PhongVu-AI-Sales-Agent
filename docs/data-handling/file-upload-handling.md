# File Upload Handling (Images, PDFs, DOCX)

**Ngày**: 2026-07-03  
**Mục tiêu**: Xử lý file upload từ người dùng.

---

## Frontend (Next.js)

- **Component**: FileUpload trong ChatInput
- **Supported formats**: `.pdf`, `.docx`, `.jpg`, `.jpeg`, `.png`, `.gif`
- **Max file size**: 10MB
- **Upload flow**:
  1. User selects file
  2. Frontend calls `POST /api/agent/upload`
  3. Receive `file_id`
  4. Send `file_id` along with query to `/api/agent/chat`

---

## Backend (FastAPI)

- **Endpoint**: `POST /api/agent/upload`
- **Storage**: AWS S3 (or local for dev)
- **Processing**:
  1. Validate file type/size
  2. Save to S3/local
  3. Generate `file_id` (UUID)
  4. Return `file_id` + `file_type`
  5. If image/PDF/DOCX: Call corresponding tool to extract content/analyze
  6. Store extracted content in Qdrant for RAG (if needed)

---

## Code Pattern (FastAPI Upload)

```python
from fastapi import FastAPI, UploadFile, File, HTTPException
from uuid import uuid4
import boto3
import os

app = FastAPI()
s3 = boto3.client('s3')
S3_BUCKET = os.getenv('S3_BUCKET')

@app.post("/api/agent/upload")
async def upload_file(file: UploadFile = File(...)):
    # Validate file type
    allowed_types = ["application/pdf", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "image/jpeg", "image/png", "image/gif"]
    if file.content_type not in allowed_types:
        raise HTTPException(status_code=400, detail="File type not allowed")
    
    # Validate file size (10MB)
    content = await file.read()
    if len(content) > 10 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="File too large (max 10MB)")
    
    # Save to S3
    file_id = str(uuid4())
    file_ext = file.filename.split('.')[-1]
    s3_key = f"uploads/{file_id}.{file_ext}"
    s3.put_object(Bucket=S3_BUCKET, Key=s3_key, Body=content, ContentType=file.content_type)
    
    return {"file_id": file_id, "file_type": file.content_type, "s3_key": s3_key}
```
