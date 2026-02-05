-- パスワードを更新
UPDATE system_settings 
SET setting_value = 'einagahojolab' 
WHERE setting_key = 'shared_password';
