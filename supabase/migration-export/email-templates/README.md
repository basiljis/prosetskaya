# Письма аккаунта

Вставьте содержимое файла в Supabase → Authentication → Emails → соответствующий шаблон, тему — в поле Subject.
В Authentication → URL Configuration укажите Site URL `https://prosetskaya.ru` и добавьте `https://prosetskaya.ru/**` в Redirect URLs — тогда ссылки в письмах ведут на сайт.

| Шаблон | Файл | Тема |
| --- | --- | --- |
| confirm-signup | confirm-signup.html | Подтвердите адрес — галерея Юлии Просецкой |
| reset-password | reset-password.html | Восстановление пароля — галерея Юлии Просецкой |
| invite-user | invite-user.html | Приглашение в галерею Юлии Просецкой |
| magic-link | magic-link.html | Ссылка для входа — галерея Юлии Просецкой |
| change-email | change-email.html | Подтвердите новый адрес — галерея Юлии Просецкой |
