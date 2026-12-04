$ErrorActionPreference = 'Stop'
$marker = $null

try {
  $request = [Convert]::FromBase64String([Console]::In.ReadLine())
  $invocation = [Text.Encoding]::UTF8.GetString($request) | ConvertFrom-Json
  $marker = [string]$invocation.marker

  Add-Type -TypeDefinition @'
using System;
using System.ComponentModel;
using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;
using System.Threading.Tasks;

public static class CodexProcessJob {
    [StructLayout(LayoutKind.Sequential)]
    private struct BasicLimits {
        public long ProcessTime, JobTime;
        public uint Flags;
        public UIntPtr MinWorkingSet, MaxWorkingSet;
        public uint ActiveProcessLimit;
        public UIntPtr Affinity;
        public uint Priority, SchedulingClass;
    }

    [StructLayout(LayoutKind.Sequential)]
    private struct ExtendedLimits {
        public BasicLimits Basic;
        public ulong ReadOps, WriteOps, OtherOps, ReadBytes, WriteBytes, OtherBytes;
        public UIntPtr ProcessMemory, JobMemory, PeakProcessMemory, PeakJobMemory;
    }

    [StructLayout(LayoutKind.Sequential)]
    private struct Accounting {
        public long UserTime, KernelTime, PeriodUserTime, PeriodKernelTime;
        public uint Faults, TotalProcesses, ActiveProcesses, TerminatedProcesses;
    }

    [StructLayout(LayoutKind.Sequential)]
    private struct SecurityAttributes {
        public int Size;
        public IntPtr Descriptor;
        public bool Inherit;
    }

    [StructLayout(LayoutKind.Sequential)]
    private struct StartupInfo {
        public int Size;
        public IntPtr Reserved, Desktop, Title;
        public uint X, Y, Width, Height, Columns, Rows, FillAttribute, Flags;
        public ushort ShowWindow, ReservedSize;
        public IntPtr ReservedBytes, StandardInput, StandardOutput, StandardError;
    }

    [StructLayout(LayoutKind.Sequential)]
    private struct StartupInfoEx {
        public StartupInfo Basic;
        public IntPtr Attributes;
    }

    [StructLayout(LayoutKind.Sequential)]
    private struct ProcessInfo {
        public IntPtr Process, Thread;
        public uint ProcessId, ThreadId;
    }

    [DllImport("kernel32.dll", SetLastError = true)]
    private static extern IntPtr CreateJobObject(IntPtr attributes, string name);

    [DllImport("kernel32.dll", SetLastError = true)]
    private static extern bool SetInformationJobObject(
        IntPtr job, int informationClass, ref ExtendedLimits limits, int length);

    [DllImport("kernel32.dll", SetLastError = true)]
    private static extern bool QueryInformationJobObject(
        IntPtr job, int informationClass, out Accounting accounting, int length, IntPtr returned);

    [DllImport("kernel32.dll", SetLastError = true)]
    private static extern bool InitializeProcThreadAttributeList(
        IntPtr list, int count, int flags, ref IntPtr size);

    [DllImport("kernel32.dll", SetLastError = true)]
    private static extern bool UpdateProcThreadAttribute(
        IntPtr list, uint flags, IntPtr attribute, IntPtr value, IntPtr size,
        IntPtr previousValue, IntPtr returnSize);

    [DllImport("kernel32.dll")]
    private static extern void DeleteProcThreadAttributeList(IntPtr list);

    [DllImport("kernel32.dll", SetLastError = true)]
    private static extern bool TerminateJobObject(IntPtr job, uint code);

    [DllImport("kernel32.dll", SetLastError = true)]
    private static extern bool CloseHandle(IntPtr handle);

    [DllImport("kernel32.dll", SetLastError = true)]
    private static extern IntPtr GetStdHandle(int descriptor);

    [DllImport("kernel32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
    private static extern IntPtr CreateFile(string path, uint access, uint sharing,
        ref SecurityAttributes security, uint disposition, uint flags, IntPtr template);

    [DllImport("kernel32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
    private static extern bool CreateProcess(string application, StringBuilder commandLine,
        IntPtr processAttributes, IntPtr threadAttributes, bool inheritHandles, uint flags,
        IntPtr environment, string directory, ref StartupInfoEx startup, out ProcessInfo process);

    [DllImport("kernel32.dll", SetLastError = true)]
    private static extern uint ResumeThread(IntPtr thread);

    [DllImport("kernel32.dll", SetLastError = true)]
    private static extern uint WaitForSingleObject(IntPtr handle, uint milliseconds);

    [DllImport("kernel32.dll", SetLastError = true)]
    private static extern bool GetExitCodeProcess(IntPtr process, out uint exitCode);

    private static void Require(bool success) {
        if (!success) throw new Win32Exception();
    }

    private static void StopAndVerify(IntPtr job) {
        Require(TerminateJobObject(job, 1));
        var watch = Stopwatch.StartNew();
        while (true) {
            Accounting accounting;
            Require(QueryInformationJobObject(job, 1, out accounting, Marshal.SizeOf(typeof(Accounting)), IntPtr.Zero));
            if (accounting.ActiveProcesses == 0) return;
            if (watch.ElapsedMilliseconds >= 3000) throw new TimeoutException("The Codex job is not empty.");
            Thread.Sleep(10);
        }
    }

    public static string Run(string commandLine) {
        var stop = Task.Run(() => Console.In.ReadLine());
        IntPtr job = CreateJobObject(IntPtr.Zero, null);
        Require(job != IntPtr.Zero);
        IntPtr input = new IntPtr(-1);
        IntPtr attributesList = IntPtr.Zero;
        IntPtr jobList = IntPtr.Zero;
        bool attributesInitialized = false;
        var child = new ProcessInfo();
        try {
            var limits = new ExtendedLimits();
            limits.Basic.Flags = 0x2000; // Kill on close if the supervisor exits unexpectedly.
            Require(SetInformationJobObject(job, 9, ref limits, Marshal.SizeOf(limits)));
            if (stop.IsCompleted) return stop.Result ?? "process-error";

            var attributes = new SecurityAttributes();
            attributes.Size = Marshal.SizeOf(attributes);
            attributes.Inherit = true;
            input = CreateFile("NUL", 0x80000000, 3, ref attributes, 3, 0, IntPtr.Zero);
            Require(input != new IntPtr(-1));

            IntPtr listSize = IntPtr.Zero;
            InitializeProcThreadAttributeList(IntPtr.Zero, 1, 0, ref listSize);
            Require(listSize != IntPtr.Zero);
            attributesList = Marshal.AllocHGlobal(listSize);
            Require(InitializeProcThreadAttributeList(attributesList, 1, 0, ref listSize));
            attributesInitialized = true;
            jobList = Marshal.AllocHGlobal(IntPtr.Size);
            Marshal.WriteIntPtr(jobList, job);
            // PROC_THREAD_ATTRIBUTE_JOB_LIST assigns the child at creation, even if the supervisor dies.
            Require(UpdateProcThreadAttribute(attributesList, 0, new IntPtr(0x0002000D),
                jobList, new IntPtr(IntPtr.Size), IntPtr.Zero, IntPtr.Zero));

            var startup = new StartupInfoEx();
            startup.Attributes = attributesList;
            startup.Basic.Size = Marshal.SizeOf(startup);
            startup.Basic.Flags = 0x100; // STARTF_USESTDHANDLES
            startup.Basic.StandardInput = input;
            startup.Basic.StandardOutput = GetStdHandle(-11);
            startup.Basic.StandardError = GetStdHandle(-12);
            Require(CreateProcess(null, new StringBuilder(commandLine), IntPtr.Zero, IntPtr.Zero,
                true, 0x00080004, IntPtr.Zero, null, ref startup, out child)); // STARTUPINFOEX and CREATE_SUSPENDED

            if (!stop.IsCompleted) Require(ResumeThread(child.Thread) != uint.MaxValue);
            while (!stop.IsCompleted) {
                uint waited = WaitForSingleObject(child.Process, 20);
                if (waited == 0) {
                    uint code;
                    Require(GetExitCodeProcess(child.Process, out code));
                    StopAndVerify(job);
                    return "exit=" + unchecked((int)code);
                }
                Require(waited == 258); // WAIT_TIMEOUT
            }

            StopAndVerify(job);
            return stop.Result ?? "process-error";
        } finally {
            if (child.Thread != IntPtr.Zero) CloseHandle(child.Thread);
            if (child.Process != IntPtr.Zero) CloseHandle(child.Process);
            if (attributesInitialized) DeleteProcThreadAttributeList(attributesList);
            if (attributesList != IntPtr.Zero) Marshal.FreeHGlobal(attributesList);
            if (jobList != IntPtr.Zero) Marshal.FreeHGlobal(jobList);
            if (input != new IntPtr(-1)) CloseHandle(input);
            CloseHandle(job);
        }
    }
}
'@

  $outcome = [CodexProcessJob]::Run([string]$invocation.commandLine)
  [Console]::Error.WriteLine()
  [Console]::Error.WriteLine("$marker $outcome")
  exit 0
} catch {
  if ($marker) {
    [Console]::Error.WriteLine()
    [Console]::Error.WriteLine("$marker process-error")
  }
  exit 1
}
