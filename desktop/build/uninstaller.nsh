; MosaLive uninstaller: everything outside the install folder is removed only if the user says yes.
; Skipped during updates (electron-builder runs the old uninstaller first) and in silent mode.
!macro customUnInstall
  ${ifNot} ${isUpdated}
    StrCpy $R1 0
    StrCpy $R2 0
    StrCpy $R3 0
    StrCpy $R4 0
    StrCpy $R6 ""

    MessageBox MB_YESNO|MB_ICONQUESTION "要一併刪除 MosaLive 的 Python 環境、紀錄與設定嗎？$\r$\n（%LOCALAPPDATA%\MosaLive 與 %APPDATA%\MosaLive，約 3–4 GB）" /SD IDNO IDNO +2
    StrCpy $R1 1
    MessageBox MB_YESNO|MB_ICONQUESTION "要刪除 MosaLive 使用的模型嗎？$\r$\n- 語音辨識 large-v3-turbo（約 1.6 GB）$\r$\n- 翻譯 gemma3:4b（約 3.3 GB）$\r$\n$\r$\n如果其他程式也在用這些模型，請選「否」。" /SD IDNO IDNO +2
    StrCpy $R2 1
    MessageBox MB_YESNO|MB_ICONQUESTION "要解除安裝 Ollama 嗎？$\r$\n會一併刪除 Ollama 裡所有已下載的模型（%USERPROFILE%\.ollama）。$\r$\n$\r$\n如果其他程式也在用 Ollama，請選「否」。" /SD IDNO IDNO +2
    StrCpy $R3 1
    MessageBox MB_YESNO|MB_ICONQUESTION "要解除安裝 Python 3.11 嗎？$\r$\n$\r$\n如果你有其他程式或專案使用 Python 3.11，請選「否」。" /SD IDNO IDNO +2
    StrCpy $R4 1

    ${if} $R1 == 1
      RMDir /r "$LOCALAPPDATA\MosaLive"
      RMDir /r "$APPDATA\MosaLive"
      ${if} ${FileExists} "$LOCALAPPDATA\MosaLive\*.*"
        StrCpy $R6 "$R6$\r$\n- %LOCALAPPDATA%\MosaLive 有檔案正在使用，沒有刪乾淨，請重新開機後手動刪除。"
      ${endIf}
    ${endIf}

    ${if} $R2 == 1
      RMDir /r "$PROFILE\.cache\huggingface\hub\models--mobiuslabsgmbh--faster-whisper-large-v3-turbo"
      ${if} $R3 != 1
        nsExec::ExecToLog '"$LOCALAPPDATA\Programs\Ollama\ollama.exe" rm gemma3:4b'
        Pop $0
        ${if} $0 != 0
          nsExec::ExecToLog 'cmd /c ollama rm gemma3:4b'
          Pop $0
        ${endIf}
        ${if} $0 != 0
          StrCpy $R6 "$R6$\r$\n- 翻譯模型沒有刪除（Ollama 沒有在執行），請開啟 Ollama 後執行：ollama rm gemma3:4b"
        ${endIf}
      ${endIf}
    ${endIf}

    ${if} $R3 == 1
      nsExec::ExecToLog 'taskkill /IM "ollama app.exe" /F'
      Pop $0
      nsExec::ExecToLog 'taskkill /IM ollama.exe /F'
      Pop $0
      nsExec::ExecToLog 'winget uninstall -e --id Ollama.Ollama --silent --accept-source-agreements'
      Pop $0
      ${if} $0 != 0
      ${andIf} ${FileExists} "$LOCALAPPDATA\Programs\Ollama\unins000.exe"
        ExecWait '"$LOCALAPPDATA\Programs\Ollama\unins000.exe" /VERYSILENT /SUPPRESSMSGBOXES /NORESTART' $0
      ${endIf}
      ${if} $0 != 0
        StrCpy $R6 "$R6$\r$\n- Ollama 沒有自動移除，請到「設定 → 應用程式」手動解除安裝。"
      ${endIf}
      RMDir /r "$PROFILE\.ollama"
    ${endIf}

    ${if} $R4 == 1
      nsExec::ExecToLog 'winget uninstall -e --id Python.Python.3.11 --silent --accept-source-agreements'
      Pop $0
      ${if} $0 != 0
        StrCpy $R6 "$R6$\r$\n- Python 3.11 沒有自動移除，請到「設定 → 應用程式」手動解除安裝。"
      ${endIf}
    ${endIf}

    MessageBox MB_OK|MB_ICONINFORMATION "MosaLive 已移除。$R6$\r$\n$\r$\n最後一步：請到 Chrome 的 chrome://extensions 移除 MosaLive 擴充功能。" /SD IDOK
  ${endIf}
!macroend
