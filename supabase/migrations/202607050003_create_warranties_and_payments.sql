-- Create payments table
CREATE TABLE IF NOT EXISTS public.payments (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    order_id uuid REFERENCES public.orders(id) ON DELETE CASCADE,
    provider character varying NOT NULL,
    amount numeric NOT NULL,
    status character varying NOT NULL,
    mock_transaction_id character varying,
    created_at timestamp without time zone DEFAULT now()
);

-- Enable RLS for payments
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;

-- Create warranties table
CREATE TABLE IF NOT EXISTS public.warranties (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    order_id uuid REFERENCES public.orders(id) ON DELETE SET NULL,
    product_id uuid REFERENCES public.products(id) ON DELETE SET NULL,
    serial_number character varying NOT NULL,
    customer_phone character varying NOT NULL,
    status character varying DEFAULT 'pending'::character varying,
    service_center character varying,
    issue_description text,
    has_phongvu_care boolean DEFAULT false,
    expected_return_date timestamp without time zone,
    repair_cost numeric,
    created_at timestamp without time zone DEFAULT now(),
    updated_at timestamp without time zone DEFAULT now()
);

-- Enable RLS for warranties
ALTER TABLE public.warranties ENABLE ROW LEVEL SECURITY;
