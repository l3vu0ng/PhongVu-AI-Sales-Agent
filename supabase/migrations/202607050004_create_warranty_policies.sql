-- Create warranty_policies table
CREATE TABLE IF NOT EXISTS public.warranty_policies (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    code TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    description TEXT,
    duration_months INTEGER NOT NULL,
    exchange_policy TEXT,
    terms_and_conditions TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Setup RLS
ALTER TABLE public.warranty_policies ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read access on warranty_policies"
    ON public.warranty_policies FOR SELECT
    TO public
    USING (true);

-- Insert initial real Phong Vu data
INSERT INTO public.warranty_policies (
    code,
    name,
    description,
    duration_months,
    exchange_policy,
    terms_and_conditions
) VALUES
(
    'standard_12m',
    'Bảo hành tiêu chuẩn chính hãng 12 tháng',
    'Chính sách bảo hành theo tiêu chuẩn của nhà sản xuất, áp dụng cho phần lớn linh kiện, màn hình và laptop phổ thông.',
    12,
    'Lỗi 1 đổi 1 trong vòng 30 ngày đầu tiên đối với lỗi phần cứng từ nhà sản xuất.',
    'Sản phẩm còn nguyên tem bảo hành, không bị rơi vỡ, móp méo, vào nước hay chập cháy do sử dụng sai nguồn điện. Cần cung cấp hóa đơn mua hàng.'
),
(
    'standard_24m',
    'Bảo hành tiêu chuẩn chính hãng 24 tháng',
    'Chính sách bảo hành mở rộng theo tiêu chuẩn hãng, áp dụng cho các sản phẩm linh kiện cao cấp, màn hình, hoặc laptop bảo hành 2 năm.',
    24,
    'Lỗi 1 đổi 1 trong vòng 30 ngày đầu tiên đối với lỗi phần cứng từ nhà sản xuất.',
    'Sản phẩm phải được sử dụng đúng cách, không bị can thiệp cơ học/phần cứng từ bên thứ 3. Tem bảo hành còn nguyên vẹn.'
),
(
    'standard_36m',
    'Bảo hành chính hãng 36 tháng',
    'Chính sách bảo hành dài hạn, thường áp dụng cho các dòng ổ cứng, RAM, bo mạch chủ, CPU.',
    36,
    'Lỗi 1 đổi 1 trong vòng 30 ngày đầu tiên đối với lỗi phần cứng từ nhà sản xuất.',
    'Sản phẩm không có dấu hiệu cháy nổ, biến dạng vật lý. Đảm bảo điều kiện tản nhiệt và nguồn điện ổn định.'
),
(
    'phongvu_care',
    'Gói bảo hành mở rộng Phong Vũ Care',
    'Gói bảo vệ toàn diện cho điện thoại, máy tính bảng, laptop trước các rủi ro hư hỏng vô ý.',
    12,
    'Hỗ trợ đổi thân máy tương đương hoặc trợ giá đổi máy mới nếu chi phí sửa chữa vượt quá 80% giá trị máy.',
    'Bao gồm các lỗi rơi vỡ, nứt kính, vào nước (trường hợp nhà sản xuất từ chối bảo hành). Mức độ hỗ trợ sửa chữa phụ thuộc vào giám định thực tế.'
),
(
    'accessories_standard',
    'Bảo hành phụ kiện tiêu chuẩn',
    'Chính sách bảo hành áp dụng cho chuột, bàn phím, tai nghe, cáp sạc.',
    12,
    'Lỗi 1 đổi 1 đối với các lỗi kỹ thuật trong suốt thời hạn bảo hành.',
    'Không bảo hành đứt dây cáp, hao mòn tự nhiên (bong tróc đệm tai, mờ chữ), đứt/gãy cổng kết nối, hoặc chuột bị double-click do sử dụng quá tải (tùy dòng).'
) ON CONFLICT (code) DO UPDATE
SET
    name = EXCLUDED.name,
    description = EXCLUDED.description,
    duration_months = EXCLUDED.duration_months,
    exchange_policy = EXCLUDED.exchange_policy,
    terms_and_conditions = EXCLUDED.terms_and_conditions,
    updated_at = EXCLUDED.updated_at;

-- Create trigger for updated_at
CREATE OR REPLACE FUNCTION trigger_set_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = timezone('utc'::text, now());
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS set_timestamp ON public.warranty_policies;
CREATE TRIGGER set_timestamp
BEFORE UPDATE ON public.warranty_policies
FOR EACH ROW
EXECUTE FUNCTION trigger_set_timestamp();
