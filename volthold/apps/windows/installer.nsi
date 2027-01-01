; Installs for the current user only, so no administrator password is needed.
Unicode true
SetCompressor /SOLID lzma
!include MUI2.nsh
Name "${APP}"
OutFile "${OUT}"
RequestExecutionLevel user
InstallDir "$LOCALAPPDATA\Programs\${APP}"
!define MUI_ICON "${ICON}"
!define MUI_UNICON "${ICON}"
!define MUI_FINISHPAGE_RUN "$INSTDIR\${APP}.exe"
!define UKEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\${APP}"
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "English"
VIProductVersion "1.5.0.0"
VIAddVersionKey ProductName "${APP}"
VIAddVersionKey FileDescription "${APP} installer"
VIAddVersionKey FileVersion "1.5.0"
VIAddVersionKey LegalCopyright ""
Section
  SetOutPath "$INSTDIR"
  File /r "${SRC}/*"
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  CreateShortcut "$SMPROGRAMS\${APP}.lnk" "$INSTDIR\${APP}.exe"
  CreateShortcut "$DESKTOP\${APP}.lnk" "$INSTDIR\${APP}.exe"
  WriteRegStr HKCU "${UKEY}" DisplayName "${APP}"
  WriteRegStr HKCU "${UKEY}" DisplayVersion "1.5.0"
  WriteRegStr HKCU "${UKEY}" DisplayIcon "$INSTDIR\${APP}.exe"
  WriteRegStr HKCU "${UKEY}" UninstallString '"$INSTDIR\Uninstall.exe"'
  WriteRegDWORD HKCU "${UKEY}" NoModify 1
  WriteRegDWORD HKCU "${UKEY}" NoRepair 1
SectionEnd
Section Uninstall
  Delete "$SMPROGRAMS\${APP}.lnk"
  Delete "$DESKTOP\${APP}.lnk"
  RMDir /r "$LOCALAPPDATA\Programs\${APP}"
  DeleteRegKey HKCU "${UKEY}"
SectionEnd
