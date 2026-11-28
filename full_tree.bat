@echo off
setlocal enabledelayedexpansion

REM Define o arquivo de saída
set "OUTPUT_FILE=full_tree.txt"

REM Remove o arquivo de saída anterior, se existir, para começar do zero
if exist "%OUTPUT_FILE%" del "%OUTPUT_FILE%"

REM Lista das pastas que você quer incluir na árvore
set "PASTAS=assets client server dist docs migrations script shared"

echo Gerando árvore de diretórios para: %PASTAS%
echo.

REM ------------------------------------------------------------
REM 1) Listar os ARQUIVOS que estão na raiz (sem recursão)
REM ------------------------------------------------------------
echo === Arquivos na raiz do projeto === >> "%OUTPUT_FILE%"
for %%f in (*.*) do (
    REM %%f contém apenas arquivos do diretório atual (raiz)
    REM Verifica se é arquivo (não pasta) usando o atributo "d"
    if not "%%~af"=="d" (
        echo %%~nxf >> "%OUTPUT_FILE%"
    )
)
echo. >> "%OUTPUT_FILE%"
echo. >> "%OUTPUT_FILE%"

REM ------------------------------------------------------------
REM 2) Listar a árvore de cada pasta especificada
REM ------------------------------------------------------------
for %%d in (%PASTAS%) do (
    if exist "%%d\" (
        echo === Árvore da pasta: %%d === >> "%OUTPUT_FILE%"
        tree "%%d" /f /a >> "%OUTPUT_FILE%"
        echo. >> "%OUTPUT_FILE%"
        echo. >> "%OUTPUT_FILE%"
        echo Processado: %%d
    ) else (
        echo AVISO: A pasta "%%d" não foi encontrada. Pulando... >> "%OUTPUT_FILE%"
        echo. >> "%OUTPUT_FILE%"
        echo AVISO: A pasta "%%d" não foi encontrada.
    )
)

echo.
echo Processo concluído! O resultado está no arquivo: %OUTPUT_FILE%
pause
endlocal