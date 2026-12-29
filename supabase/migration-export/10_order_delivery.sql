-- Run after 06_contact_purchase.sql (or 09_all_pending.sql) in the external database's SQL Editor.
-- No policies or table grants are changed. Only a signed-in order owner may set delivery,
-- and only while the artist has confirmed the purchase or the order is paid.
CREATE OR REPLACE FUNCTION public.set_order_delivery(
  _order_id uuid, _city text, _address text, _postal_code text DEFAULT '', _company text DEFAULT ''
) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  IF _city IS NULL OR length(trim(_city)) NOT BETWEEN 1 AND 100
    OR _address IS NULL OR length(trim(_address)) NOT BETWEEN 1 AND 500
    OR length(coalesce(_postal_code,'')) > 20 OR length(coalesce(_company,'')) > 200
  THEN RAISE EXCEPTION 'Invalid delivery fields'; END IF;
  UPDATE public.orders SET delivery_city = trim(_city), delivery_address = trim(_address),
    postal_code = trim(coalesce(_postal_code,'')), company = trim(coalesce(_company,'')), updated_at = now()
  WHERE id = _order_id AND user_id = auth.uid() AND status IN ('confirmed','paid');
  IF NOT FOUND THEN RAISE EXCEPTION 'Order not confirmed or inaccessible'; END IF;
END $$;
REVOKE ALL ON FUNCTION public.set_order_delivery(uuid,text,text,text,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_order_delivery(uuid,text,text,text,text) TO authenticated;
