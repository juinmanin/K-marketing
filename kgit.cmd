@echo off
setlocal
set "ROOT=%~dp0"
git --git-dir="%ROOT%.git-kmarketing" --work-tree="%ROOT%." %*
exit /b %ERRORLEVEL%
