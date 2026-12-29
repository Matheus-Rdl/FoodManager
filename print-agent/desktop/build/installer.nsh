; ERP COMPANY — FOODMANAGER | Matheus Rodrigues | 41.5.7.2
; EN: Remove only this QA application's login item on uninstall.
; PT: Remover somente a inicialização deste aplicativo QA ao desinstalar.
!macro customUnInstall
  ${ifNot} ${isUpdated}
    DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "ERPCompany.FoodManagerPrintAgent.QA"
  ${endIf}
!macroend
