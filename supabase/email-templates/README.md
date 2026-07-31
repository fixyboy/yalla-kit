# Supabase authentication email templates

These four HTML files are the editable authentication templates used by Yalla Kit.
They are bilingual because Supabase chooses a template by action, not by the app's
current locale.

Paste each file into **Supabase Dashboard > Authentication > Emails > Templates**.
Use these bilingual subjects:

| Dashboard template | File | Subject |
| --- | --- | --- |
| Confirm signup | `confirmation.html` | Confirm your account \| أكّد حسابك |
| Magic link | `magic-link.html` | Your secure sign-in link \| رابط دخولك الآمن |
| Reset password | `recovery.html` | Reset your password \| أعد تعيين كلمة المرور |
| Change email address | `email-change.html` | Confirm your new email \| أكّد بريدك الجديد |

The templates use Supabase's supported `{{ .ConfirmationURL }}` variable. The email
change template also uses `{{ .NewEmail }}`. Keep those placeholders intact.

For local Supabase development, the same contents can be assigned to the matching
`mailer_templates_*_content` entries in `supabase/config.toml`.
