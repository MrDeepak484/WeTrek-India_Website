# Testing Admin Login

1. Open browser (preferably Incognito/Private mode)
2. Go to: http://localhost:3001/admin/login
3. Enter credentials:
   - Username: Veera
   - Password: Veera@2025
4. Click Login
5. Should redirect to /admin/dashboard

## If it stays on login page:
- Check browser console (F12) for errors
- Try clearing all localhost cookies
- Try a different browser

## To test package creation:
Once on dashboard, try creating a package with a LONG description (more than 255 characters) to verify the VARCHAR fix worked.
