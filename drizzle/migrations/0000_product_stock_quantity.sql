ALTER TABLE public.products ADD COLUMN IF NOT EXISTS stock_qty integer;
COMMENT ON COLUMN public.products.stock_qty IS 'Units in stock; NULL means not counted';

CREATE OR REPLACE FUNCTION public.sync_product_in_stock()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.stock_qty IS NOT NULL THEN
    IF NEW.stock_qty < 0 THEN NEW.stock_qty := 0; END IF;
    IF TG_OP = 'INSERT' OR NEW.stock_qty IS DISTINCT FROM OLD.stock_qty THEN
      NEW.in_stock := NEW.stock_qty > 0;
    END IF;
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS products_sync_in_stock ON public.products;
CREATE TRIGGER products_sync_in_stock BEFORE INSERT OR UPDATE ON public.products
FOR EACH ROW EXECUTE FUNCTION public.sync_product_in_stock();

CREATE OR REPLACE FUNCTION public.decrement_stock_on_order()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE it jsonb;
BEGIN
  FOR it IN SELECT * FROM jsonb_array_elements(COALESCE(NEW.items, '[]'::jsonb)) LOOP
    IF (it->>'id') ~ '^[0-9a-fA-F-]{36}$' THEN
      UPDATE public.products
        SET stock_qty = GREATEST(stock_qty - GREATEST(COALESCE((it->>'qty')::int, 0), 0), 0)
        WHERE id = (it->>'id')::uuid AND stock_qty IS NOT NULL;
    END IF;
  END LOOP;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.decrement_stock_on_order() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS orders_decrement_stock ON public.orders;
CREATE TRIGGER orders_decrement_stock AFTER INSERT ON public.orders
FOR EACH ROW EXECUTE FUNCTION public.decrement_stock_on_order();