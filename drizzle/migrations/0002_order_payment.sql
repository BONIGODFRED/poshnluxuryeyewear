ALTER TABLE public.orders ADD COLUMN payment_method text NOT NULL DEFAULT 'delivery';
ALTER TABLE public.orders ADD COLUMN payment_screenshot text;