@echo off
REM One-time setup: sends this folder to github.com/CharcuterieLab/birdfeederslab-site
cd /d "%~dp0"
git init
git branch -M main
git add .
git commit -m "Launch BirdFeedersLab.com: site engine, design, 18 guides"
git remote remove origin 2>nul
git remote add origin https://github.com/CharcuterieLab/birdfeederslab-site.git
git push -u origin main
echo.
echo If you see "main -> main" above, it worked. Refresh the GitHub page to check.
pause
