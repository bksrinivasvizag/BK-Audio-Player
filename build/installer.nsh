; BK Audio Player — extra Windows installer page
; Lets the user choose: desktop shortcut, Start menu shortcut, start with Windows.
; electron-builder picks this file up automatically from the build folder.

!include MUI2.nsh
!include nsDialogs.nsh
!include LogicLib.nsh
!include FileFunc.nsh

!define AP_RUN_KEY "Software\Microsoft\Windows\CurrentVersion\Run"
!define AP_RUN_NAME "BK Audio Player"

!ifndef BUILD_UNINSTALLER
  Var apDialog
  Var apCbDesktop
  Var apCbStartMenu
  Var apCbStartup
  Var apDesktop
  Var apStartMenu
  Var apStartup

  ; defaults (also used for silent installs)
  !macro customInit
    StrCpy $apDesktop ${BST_CHECKED}
    StrCpy $apStartMenu ${BST_CHECKED}
    StrCpy $apStartup ${BST_UNCHECKED}
    ; keep "start with Windows" ticked if it was on before (also under the old name)
    ReadRegStr $0 HKCU "${AP_RUN_KEY}" "${AP_RUN_NAME}"
    ReadRegStr $1 HKCU "${AP_RUN_KEY}" "Audio Player"
    ${If} $0 != ""
    ${OrIf} $1 != ""
      StrCpy $apStartup ${BST_CHECKED}
    ${EndIf}
    ; updating from "Audio Player": install next to it as "BK Audio Player" instead of inside the old folder
    ${GetFileName} $INSTDIR $2
    ${If} $2 == "Audio Player"
      ${GetParent} $INSTDIR $3
      StrCpy $INSTDIR "$3\${APP_FILENAME}"
    ${EndIf}
  !macroend

  ; show the options page after the "choose folder" page
  !macro customPageAfterChangeDir
    Page custom apOptionsPageCreate apOptionsPageLeave
  !macroend

  Function apOptionsPageCreate
    !insertmacro MUI_HEADER_TEXT "Additional options" "Choose shortcuts and how BK Audio Player starts."
    nsDialogs::Create 1018
    Pop $apDialog
    ${If} $apDialog == error
      Abort
    ${EndIf}

    ${NSD_CreateLabel} 0 0 100% 12u "Shortcuts"
    Pop $0
    ${NSD_CreateCheckbox} 10u 16u 100% 12u "Create a &desktop shortcut"
    Pop $apCbDesktop
    ${NSD_SetState} $apCbDesktop $apDesktop
    ${NSD_CreateCheckbox} 10u 32u 100% 12u "Create a &Start menu shortcut"
    Pop $apCbStartMenu
    ${NSD_SetState} $apCbStartMenu $apStartMenu

    ${NSD_CreateLabel} 0 58u 100% 12u "Startup"
    Pop $0
    ${NSD_CreateCheckbox} 10u 74u 100% 12u "Start BK Audio Player &when Windows starts"
    Pop $apCbStartup
    ${NSD_SetState} $apCbStartup $apStartup

    ${NSD_CreateLabel} 0 100u 100% 24u "You can change the startup option later in BK Audio Player > Settings."
    Pop $0

    nsDialogs::Show
  FunctionEnd

  Function apOptionsPageLeave
    ${NSD_GetState} $apCbDesktop $apDesktop
    ${NSD_GetState} $apCbStartMenu $apStartMenu
    ${NSD_GetState} $apCbStartup $apStartup
  FunctionEnd

  ; runs after files and the standard shortcuts are created
  !macro customInstall
    ${If} $apDesktop == ${BST_UNCHECKED}
      WinShell::UninstShortcut "$newDesktopLink"
      Delete "$newDesktopLink"
    ${EndIf}
    ${If} $apStartMenu == ${BST_UNCHECKED}
      WinShell::UninstShortcut "$newStartMenuLink"
      Delete "$newStartMenuLink"
    ${EndIf}
    DeleteRegValue HKCU "${AP_RUN_KEY}" "Audio Player"
    ${If} $apStartup == ${BST_CHECKED}
      WriteRegStr HKCU "${AP_RUN_KEY}" "${AP_RUN_NAME}" '"$INSTDIR\${APP_EXECUTABLE_FILENAME}"'
    ${Else}
      DeleteRegValue HKCU "${AP_RUN_KEY}" "${AP_RUN_NAME}"
    ${EndIf}
    ; add "Add to BK Audio Player library / queue" to the File Explorer right-click menu
    nsExec::Exec '"$INSTDIR\${APP_EXECUTABLE_FILENAME}" --ap-register-menu'
    Pop $0
    System::Call 'Shell32::SHChangeNotify(i 0x8000000, i 0, i 0, i 0)'
  !macroend
!endif

; remove the File Explorer right-click menu entries
; (an update runs the old uninstaller too; the new version writes the entries again with --ap-register-menu)
!macro apDelExt EXT
  DeleteRegKey HKCU "Software\Classes\SystemFileAssociations\${EXT}\shell\AudioPlayer.Queue"
  DeleteRegKey HKCU "Software\Classes\SystemFileAssociations\${EXT}\shell\AudioPlayer.Play"
  DeleteRegKey HKCU "Software\Classes\SystemFileAssociations\${EXT}\shell\AudioPlayer.ToPlaylist"
!macroend

!macro customUnInstall
  DeleteRegValue HKCU "${AP_RUN_KEY}" "${AP_RUN_NAME}"
  DeleteRegKey HKCU "Software\Classes\Directory\shell\AudioPlayer.AddLibrary"
  DeleteRegKey HKCU "Software\Classes\Drive\shell\AudioPlayer.AddLibrary"
  DeleteRegKey HKCU "Software\Classes\BKAudioPlayer.Playlists"
  !insertmacro apDelExt ".mp3"
  !insertmacro apDelExt ".m4a"
  !insertmacro apDelExt ".m4b"
  !insertmacro apDelExt ".aac"
  !insertmacro apDelExt ".wav"
  !insertmacro apDelExt ".flac"
  !insertmacro apDelExt ".ogg"
  !insertmacro apDelExt ".oga"
  !insertmacro apDelExt ".opus"
  !insertmacro apDelExt ".weba"
  !insertmacro apDelExt ".webm"
  !insertmacro apDelExt ".mp4"
  !insertmacro apDelExt ".m4v"
  !insertmacro apDelExt ".mov"
  !insertmacro apDelExt ".mkv"
  !insertmacro apDelExt ".avi"
  !insertmacro apDelExt ".wmv"
  !insertmacro apDelExt ".flv"
  !insertmacro apDelExt ".mpg"
  !insertmacro apDelExt ".mpeg"
  System::Call 'Shell32::SHChangeNotify(i 0x8000000, i 0, i 0, i 0)'
!macroend
