@echo off
chcp 65001 >nul
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo 未找到 Node.js。请先安装 Node.js 24 或更高版本：https://nodejs.org/
  pause
  exit /b 1
)

node -e "process.exit(Number(process.versions.node.split('.')[0]) >= 24 ? 0 : 1)"
if errorlevel 1 (
  echo 需要 Node.js 24 或更高版本，当前版本：
  node -v
  pause
  exit /b 1
)

if not exist "site\dist\index.html" (
  echo 正在首次构建 3D 网站...
  pushd site
  call npm install --no-audit --no-fund
  if errorlevel 1 (
    popd
    echo 网站依赖安装失败，请检查网络后重试。
    pause
    exit /b 1
  )
  call npm run build
  if errorlevel 1 (
    popd
    echo 网站构建失败。
    pause
    exit /b 1
  )
  popd
)

if not exist "server\node_modules" (
  echo 正在首次安装后台依赖...
  pushd server
  call npm install --no-audit --no-fund
  if errorlevel 1 (
    popd
    echo 后台依赖安装失败，请检查网络后重试。
    pause
    exit /b 1
  )
  popd
)

echo.
echo 网站入口: http://127.0.0.1:4188/
echo 后台入口: http://127.0.0.1:4188/admin
echo 演示账号: admin / gongfang2026
echo 关闭这个窗口或按 Ctrl+C 即可停止服务。
echo.

start "" "http://127.0.0.1:4188/"
cd server
node index.mjs
