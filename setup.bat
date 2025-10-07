@echo off
echo ============================================
echo   SETUP SISTEMA DE INGRESSOS COM MYSQL
echo ============================================
echo.

echo [1/6] Verificando pre-requisitos...
echo.

REM Verificar Node.js
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Node.js nao encontrado. Instale em: https://nodejs.org/
    pause
    exit /b 1
) else (
    echo ✅ Node.js encontrado
)

REM Verificar npm
npm --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ npm nao encontrado
    pause
    exit /b 1
) else (
    echo ✅ npm encontrado
)

REM Verificar Angular CLI
ng version >nul 2>&1
if %errorlevel% neq 0 (
    echo ⚠️  Angular CLI nao encontrado. Instalando...
    npm install -g @angular/cli
) else (
    echo ✅ Angular CLI encontrado
)

echo.
echo [2/6] Instalando dependencias do Angular...
call npm install

echo.
echo [3/6] Verificando XAMPP...
if exist "C:\xampp\xampp-control.exe" (
    echo ✅ XAMPP encontrado em C:\xampp\
) else (
    echo ❌ XAMPP nao encontrado em C:\xampp\
    echo    Baixe em: https://www.apachefriends.org/download.html
    echo    Instale na pasta padrao C:\xampp\
    pause
    exit /b 1
)

echo.
echo [4/6] Copiando arquivos backend para XAMPP...
if not exist "C:\xampp\htdocs\" (
    echo ❌ Pasta htdocs nao encontrada. Verifique instalacao do XAMPP.
    pause
    exit /b 1
)

xcopy "backend" "C:\xampp\htdocs\backend\" /E /I /Y >nul 2>&1
echo ✅ Arquivos copiados para C:\xampp\htdocs\backend\

echo.
echo [5/6] Iniciando XAMPP...
echo ⚠️  IMPORTANTE: Inicie Apache e MySQL no XAMPP Control Panel
echo.
start "XAMPP" "C:\xampp\xampp-control.exe"

echo Aguardando voce iniciar os servicos...
echo Pressione qualquer tecla depois de iniciar Apache e MySQL no XAMPP
pause >nul

echo.
echo [6/6] Testando configuracao...
echo.
echo Testando conexao com Apache...
curl -s "http://localhost" >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Apache nao esta rodando. Inicie no XAMPP Control Panel.
) else (
    echo ✅ Apache rodando
)

echo.
echo Testando conexao com backend...
curl -s "http://localhost/backend/test.php" >nul 2>&1
if %errorlevel% neq 0 (
    echo ⚠️  Backend test nao respondeu. Verifique configuracao.
) else (
    echo ✅ Backend respondendo
)

echo.
echo ============================================
echo             PROXIMO PASSO
echo ============================================
echo.
echo 1. Acesse: http://localhost/phpmyadmin
echo 2. Crie o banco: sistema_ingressos
echo 3. Execute o script: backend/database/schema.sql
echo 4. Teste: http://localhost/backend/test.php
echo 5. Execute: npm start (em outro terminal)
echo 6. Acesse: http://localhost:4200
echo.
echo ============================================
echo.

REM Abrir URLs importantes
echo Abrindo URLs importantes...
start "phpMyAdmin" "http://localhost/phpmyadmin"
timeout /t 2 >nul
start "Backend Test" "http://localhost/backend/test.php"

echo.
echo Deseja iniciar o Angular agora? (s/n)
set /p choice="=> "
if /i "%choice%"=="s" (
    echo.
    echo Iniciando Angular em http://localhost:4200...
    echo ⚠️  Mantenha esta janela aberta enquanto desenvolve
    echo ⚠️  Use Ctrl+C para parar o servidor
    echo.
    call npm start
) else (
    echo.
    echo Para iniciar o Angular mais tarde, execute:
    echo   npm start
    echo.
    echo ✅ Setup concluido!
    pause
)
