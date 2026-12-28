# ERP COMPANY - FOODMANAGER
# @file src/printing/windowsSpooler.ps1 | @module Printing | @layer Infrastructure
# @description EN: Local RAW bridge / PT: Ponte RAW local
# @author Matheus Rodrigues | @modifiedBy Matheus Rodrigues
# @created 2026-12-28 | @lastModified 2026-12-28 | @version 0.1.0
# @status Development | @scope Synthetic laboratory only | @erpCore Adaptable
# @history 2026-12-28 | 0.1.0 | Matheus Rodrigues | FEAT | Native bridge / Ponte nativa
param([ValidateSet('Probe','Send')][string]$Mode='Probe',[string]$JobName='', [long]$Deadline=0)
$ErrorActionPreference='Stop'
$ProgressPreference='SilentlyContinue'
$printer='ELGIN i9 FULL 2(USB)'
$mutex=$null; $locked=$false
try {
    # EN: Local process lock; never wait and then submit an old job. PT: Trava local; nunca aguardar e enviar tarefa antiga.
    $mutex=[System.Threading.Mutex]::new($false,'Global\ERPCompany-FoodManager-QA41-Elgin-USB001')
    $locked=$mutex.WaitOne(0)
    if (!$locked) { throw 'Busy' }
    $p=Get-Printer -Name $printer -ErrorAction Stop
    if ($p.Name -cne $printer -or $p.PortName -cne 'USB001' -or "$($p.Type)" -ne 'Local' -or $p.Shared -ne $false -or "$($p.PrinterStatus)" -ne 'Normal' -or $null -eq $p.JobCount -or $p.JobCount -ne 0) { throw 'Printer unavailable' }
    Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
public static class FM41Raw {
 [StructLayout(LayoutKind.Sequential, CharSet=CharSet.Unicode)] public class DOCINFO { public string pDocName; public string pOutputFile; public string pDataType; }
 [StructLayout(LayoutKind.Sequential)] public struct DEFAULTS { public IntPtr pDatatype; public IntPtr pDevMode; public uint DesiredAccess; }
 [DllImport("winspool.drv", EntryPoint="OpenPrinterW", CharSet=CharSet.Unicode, SetLastError=true)] static extern bool OpenPrinter(string name,out IntPtr h,ref DEFAULTS defaults);
 [DllImport("winspool.drv", EntryPoint="StartDocPrinterW", CharSet=CharSet.Unicode, SetLastError=true)] static extern uint StartDocPrinter(IntPtr h,int level,[In] DOCINFO info);
 [DllImport("winspool.drv", SetLastError=true)] static extern bool StartPagePrinter(IntPtr h);
 [DllImport("winspool.drv", SetLastError=true)] static extern bool WritePrinter(IntPtr h,byte[] data,int count,out int written);
 [DllImport("winspool.drv", SetLastError=true)] static extern bool EndPagePrinter(IntPtr h);
 [DllImport("winspool.drv", SetLastError=true)] static extern bool EndDocPrinter(IntPtr h);
 [DllImport("winspool.drv", SetLastError=true)] static extern bool ClosePrinter(IntPtr h);
 static void Check(bool ok) { if(!ok) throw new InvalidOperationException("Native operation not confirmed"); }
 static IntPtr Open(string name) { IntPtr h; DEFAULTS d=new DEFAULTS{DesiredAccess=8}; Check(OpenPrinter(name,out h,ref d)); return h; }
 public static void Probe(string name) { IntPtr h=Open(name); Check(ClosePrinter(h)); }
 public static uint Send(string name,string title,byte[] data,long deadline) {
  IntPtr h=Open(name);
  try {
   Check(DateTimeOffset.UtcNow.ToUnixTimeMilliseconds()<deadline);
   uint id=StartDocPrinter(h,1,new DOCINFO{pDocName=title,pDataType="RAW"}); Check(id!=0);
   Check(StartPagePrinter(h)); int written; Check(WritePrinter(h,data,data.Length,out written)); Check(written==data.Length);
   Check(EndPagePrinter(h)); Check(EndDocPrinter(h)); return id;
  } finally { ClosePrinter(h); }
 }
}
'@
    if ($Mode -eq 'Probe') { [FM41Raw]::Probe($printer); [Console]::WriteLine('FM41_READY'); exit 0 }
    if ($JobName -cnotmatch '^FoodManager-QA41-[a-f0-9]{24}$' -or $Deadline -le [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds() -or $Deadline -gt ([DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()+12000)) { throw 'Invalid request' }
    $inputStream=[Console]::OpenStandardInput(); $buffer=New-Object byte[] 8192; $memory=New-Object System.IO.MemoryStream
    try {
        while (($n=$inputStream.Read($buffer,0,$buffer.Length)) -gt 0) { if ($memory.Length+$n -gt 262144) { throw 'Limit' }; $memory.Write($buffer,0,$n) }
        $bytes=$memory.ToArray()
    } finally { $memory.Dispose(); $inputStream.Dispose() }
    if ($bytes.Length -lt 5 -or $bytes[0] -ne 27 -or $bytes[1] -ne 64 -or $bytes[-3] -ne 29 -or $bytes[-2] -ne 86 -or $bytes[-1] -ne 1) { throw 'Invalid RAW' }
    $p=Get-Printer -Name $printer -ErrorAction Stop
    if ($p.Name -cne $printer -or $p.PortName -cne 'USB001' -or "$($p.Type)" -ne 'Local' -or $p.Shared -ne $false -or "$($p.PrinterStatus)" -ne 'Normal' -or $null -eq $p.JobCount -or $p.JobCount -ne 0) { throw 'Printer unavailable' }
    $job=[FM41Raw]::Send($printer,$JobName,$bytes,$Deadline)
    [Console]::WriteLine("FM41_ACCEPTED $job")
    exit 0
} catch { [Console]::Error.WriteLine('FM41_NATIVE_NOT_CONFIRMED'); exit 1 }
finally { if ($locked) { $mutex.ReleaseMutex() }; if ($null -ne $mutex) { $mutex.Dispose() } }
