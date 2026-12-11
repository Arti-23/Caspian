drop policy store_media_management_insert on storage.objects;

update storage.buckets
set file_size_limit = 4000000,
    allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'video/mp4']
where id = 'store-media';
