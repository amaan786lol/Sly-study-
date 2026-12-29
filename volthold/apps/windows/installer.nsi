; Installs for the current user only, so no administrator password is needed.
Unicode true
SetCompressor /SOLID lzma
!include MUI2.nsh
Name "Volthold"
OutFile "${OUT}"
RequestExecutionLevel user
InstallDir "$LOCALAPPDATA\Programs\Volthold"
!define MUI_ICON "${ICON}"
!define MUI_UNICON "${ICON}"
!define MUI_FINISHPAGE_RUN "$INSTDIR\Volthold.exe"
!define UKEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\Volthold"
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "English"
VIProductVersion "1.1.1.0"
VIAddVersionKey ProductName "Volthold"
VIAddVersionKey FileDescription "Volthold installer"
VIAddVersionKey FileVersion "1.1.1"
VIAddVersionKey LegalCopyright ""
Section
  SetOutPath "$INSTDIR"
  File /r "${SRC}/*"
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  CreateShortcut "$SMPROGRAMS\Volthold.lnk" "$INSTDIR\Volthold.exe"
  CreateShortcut "$DESKTOP\Volthold.lnk" "$INSTDIR\Volthold.exe"
  WriteRegStr HKCU "${UKEY}" DisplayName "Volthold"
  WriteRegStr HKCU "${UKEY}" DisplayVersion "1.1.1"
  WriteRegStr HKCU "${UKEY}" DisplayIcon "$INSTDIR\Volthold.exe"
  WriteRegStr HKCU "${UKEY}" UninstallString '"$INSTDIR\Uninstall.exe"'
  WriteRegDWORD HKCU "${UKEY}" NoModify 1
  WriteRegDWORD HKCU "${UKEY}" NoRepair 1
SectionEnd
Section Uninstall
  Delete "$SMPROGRAMS\Volthold.lnk"
  Delete "$DESKTOP\Volthold.lnk"
  RMDir /r "$LOCALAPPDATA\Programs\Volthold"
  DeleteRegKey HKCU "${UKEY}"
SectionEnd
