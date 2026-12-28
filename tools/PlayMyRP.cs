// Starts GTA from this folder and connects to a SA-MP server.
// samp.exe always starts the game saved in the registry, so a second copy
// of the game needs its own launcher. The registry is not changed.
// Usage: PlayMyRP.exe [nick] [host] [port]
using System;
using System.IO;
using System.Runtime.InteropServices;
using System.Text;

static class PlayMyRP
{
    [StructLayout(LayoutKind.Sequential)]
    struct StartupInfo
    {
        public int cb; public IntPtr r1, desktop, title;
        public int x, y, w, h, cx, cy, fill, flags; public short show, r2;
        public IntPtr r3, hin, hout, herr;
    }
    [StructLayout(LayoutKind.Sequential)]
    struct ProcessInfo { public IntPtr process, thread; public int pid, tid; }

    [DllImport("kernel32", SetLastError = true, CharSet = CharSet.Unicode)]
    static extern bool CreateProcessW(string app, StringBuilder cmd, IntPtr pa, IntPtr ta, bool inherit, uint flags, IntPtr env, string dir, ref StartupInfo si, out ProcessInfo pi);
    [DllImport("kernel32", SetLastError = true)]
    static extern IntPtr VirtualAllocEx(IntPtr p, IntPtr addr, IntPtr size, uint type, uint protect);
    [DllImport("kernel32", SetLastError = true)]
    static extern bool WriteProcessMemory(IntPtr p, IntPtr addr, byte[] data, IntPtr size, IntPtr written);
    [DllImport("kernel32", SetLastError = true)]
    static extern IntPtr CreateRemoteThread(IntPtr p, IntPtr sa, IntPtr stack, IntPtr start, IntPtr arg, uint flags, IntPtr id);
    [DllImport("kernel32", CharSet = CharSet.Unicode)] static extern IntPtr GetModuleHandleW(string name);
    [DllImport("kernel32", CharSet = CharSet.Ansi)] static extern IntPtr GetProcAddress(IntPtr module, string name);
    [DllImport("kernel32")] static extern uint WaitForSingleObject(IntPtr h, uint ms);
    [DllImport("kernel32")] static extern bool GetExitCodeThread(IntPtr h, out uint code);
    [DllImport("kernel32")] static extern uint ResumeThread(IntPtr h);
    [DllImport("kernel32")] static extern bool TerminateProcess(IntPtr h, uint code);
    [DllImport("user32", CharSet = CharSet.Unicode)] static extern int MessageBoxW(IntPtr h, string text, string title, uint type);

    static int Fail(string text)
    {
        MessageBoxW(IntPtr.Zero, text, "MyRP", 0x10);
        return 1;
    }

    static int Main(string[] args)
    {
        string dir = AppDomain.CurrentDomain.BaseDirectory;
        string nick = args.Length > 0 ? args[0] : "Phantom";
        string host = args.Length > 1 ? args[1] : "127.0.0.1";
        string port = args.Length > 2 ? args[2] : "7778";
        string exe = Path.Combine(dir, "gta_sa.exe"), dll = Path.Combine(dir, "samp.dll");
        if (!File.Exists(exe) || !File.Exists(dll)) return Fail("Put PlayMyRP.exe next to gta_sa.exe and samp.dll.");

        StartupInfo si = new StartupInfo();
        si.cb = Marshal.SizeOf(typeof(StartupInfo));
        ProcessInfo pi;
        StringBuilder cmd = new StringBuilder("\"" + exe + "\" -c -n " + nick + " -h " + host + " -p " + port);
        if (!CreateProcessW(exe, cmd, IntPtr.Zero, IntPtr.Zero, false, 4 /* suspended */, IntPtr.Zero, dir, ref si, out pi))
            return Fail("Cannot start gta_sa.exe, error " + Marshal.GetLastWin32Error());

        // Load samp.dll into the game, the same way samp.exe does it.
        byte[] path = Encoding.Unicode.GetBytes(dll + "\0");
        IntPtr mem = VirtualAllocEx(pi.process, IntPtr.Zero, (IntPtr)path.Length, 0x3000, 4);
        WriteProcessMemory(pi.process, mem, path, (IntPtr)path.Length, IntPtr.Zero);
        IntPtr load = GetProcAddress(GetModuleHandleW("kernel32.dll"), "LoadLibraryW");
        IntPtr thread = CreateRemoteThread(pi.process, IntPtr.Zero, IntPtr.Zero, load, mem, 0, IntPtr.Zero);
        uint code = 0;
        if (thread != IntPtr.Zero) { WaitForSingleObject(thread, 20000); GetExitCodeThread(thread, out code); }
        if (code == 0)
        {
            TerminateProcess(pi.process, 1);
            return Fail("Cannot load samp.dll.");
        }
        ResumeThread(pi.thread);
        return 0;
    }
}
