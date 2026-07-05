# Document Reading Tool (PDF, DOCX, Images)

**Ngày**: 2026-07-03  
**Mục tiêu**: Tool đọc và phân tích các định dạng tài liệu từ người dùng upload.

---

## Định dạng hỗ trợ

- **PDF**: `PyPDF2` / `pdfplumber` (text extraction), `pdf2image` (convert to images)
- **DOCX**: `python-docx` (text extraction)
- **Images**: `Pillow` (image processing), `OpenAI GPT-4o` (image analysis)
- **Other**: `textract` (fallback for other formats)

---

## Tool Definitions

### `read_document`

- **Mục đích**: Đọc nội dung tài liệu upload (PDF/DOCX)
- **Input**: `file_path: str | UploadFile, file_type: str (pdf/docx)`
- **Output**: `text: str, metadata: dict (page_count, word_count, etc.)`
- **Logic**: Extract text from document, chunk for RAG

### `analyze_image`

- **Mục đích**: Phân tích hình ảnh (sản phẩm, barcode, etc.)
- **Input**: `image_path: str | UploadFile, prompt: Optional[str]`
- **Output**: `analysis: str (text description from GPT-4o)`
- **Logic**: Send image to OpenAI GPT-4o Vision API

---

## Code Pattern

```python
from fastapi import UploadFile
import PyPDF2
from docx import Document
from openai import OpenAI
from PIL import Image
import io

client = OpenAI()

def read_pdf(file: UploadFile) -> tuple[str, dict]:
    text = ""
    reader = PyPDF2.PdfReader(io.BytesIO(file.file.read()))
    for page in reader.pages:
        text += page.extract_text() + "\n"
    return text, {"page_count": len(reader.pages)}

def read_docx(file: UploadFile) -> tuple[str, dict]:
    doc = Document(io.BytesIO(file.file.read()))
    text = "\n".join([p.text for p in doc.paragraphs])
    return text, {"paragraph_count": len(doc.paragraphs)}

async def analyze_image(file: UploadFile, prompt: Optional[str] = "Describe this image in detail") -> str:
    img_bytes = await file.read()
    base64_img = base64.b64encode(img_bytes).decode('utf-8')
    response = client.chat.completions.create(
        model="gpt-4o",
        messages=[
            {"role": "user", "content": [
                {"type": "text", "text": prompt},
                {"type": "image_url", "image_url": {"url": f"data:image/jpeg;base64,{base64_img}"}}
            ]}
        ],
        max_tokens=500
    )
    return response.choices[0].message.content
```
