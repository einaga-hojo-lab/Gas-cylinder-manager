-- QRコードのURLを正しいドメインに更新
UPDATE qr_codes 
SET url = 'https://v0-japanese-web-app-three.vercel.app/qr/' || qr_number
WHERE url LIKE 'https://your-app.vercel.app/qr/%';
