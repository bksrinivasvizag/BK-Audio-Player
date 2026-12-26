// BK Audio Player — the Recorder's ear on a sound card (Windows only): everything one chosen card plays, from any
// program ("WASAPI loopback"). The player's own engine can only take this from the default card. It is run by
// sound-card.js inside Windows' own PowerShell: nothing is installed, and it ends when the player lets go of it.
//   BkSoundCard.Listen(name): the card with this name → 16-bit samples, left and right in turn, 48000 a second, on
//   the standard output. While the card plays nothing Windows gives nothing: silence is written instead, so a
//   recording is as long as the time it took.
using System;
using System.Diagnostics;
using System.IO;
using System.Runtime.InteropServices;
using System.Threading;

public static class BkSoundCard {
  [ComImport, Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")] class MMDeviceEnumerator { }
  [ComImport, Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  interface IMMDeviceEnumerator { [PreserveSig] int EnumAudioEndpoints(int flow, int mask, out IMMDeviceCollection list); }
  [ComImport, Guid("0BD7A1BE-7A1A-44DB-8397-CC5392387B5E"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  interface IMMDeviceCollection { [PreserveSig] int GetCount(out int n); [PreserveSig] int Item(int i, out IMMDevice d); }
  [ComImport, Guid("D666063F-1587-4E43-81F1-B948E807363F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  interface IMMDevice {
    [PreserveSig] int Activate(ref Guid iid, int ctx, IntPtr p, [MarshalAs(UnmanagedType.IUnknown)] out object o);
    [PreserveSig] int OpenPropertyStore(int access, out IPropertyStore s);
  }
  [ComImport, Guid("886D8EEB-8CF2-4446-8D02-CDBA1DBDCF99"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  interface IPropertyStore { [PreserveSig] int GetCount(out int n); [PreserveSig] int GetAt(int i, out PropKey k); [PreserveSig] int GetValue(ref PropKey k, out PropVariant v); }
  [StructLayout(LayoutKind.Sequential, Pack = 4)] struct PropKey { public Guid id; public int pid; }
  [StructLayout(LayoutKind.Sequential)] struct PropVariant { public ushort vt; ushort a, b, c; public IntPtr p; IntPtr q; }
  [ComImport, Guid("1CB9AD4C-DBFA-4C32-B178-C2F568A703B2"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  interface IAudioClient {
    [PreserveSig] int Initialize(int mode, uint flags, long buffer, long period, ref WaveFormat f, IntPtr session);
    [PreserveSig] int GetBufferSize(out uint n);
    [PreserveSig] int GetStreamLatency(out long t);
    [PreserveSig] int GetCurrentPadding(out uint n);
    [PreserveSig] int IsFormatSupported(int mode, IntPtr f, IntPtr closest);
    [PreserveSig] int GetMixFormat(out IntPtr f);
    [PreserveSig] int GetDevicePeriod(out long a, out long b);
    [PreserveSig] int Start();
    [PreserveSig] int Stop();
    [PreserveSig] int Reset();
    [PreserveSig] int SetEventHandle(IntPtr h);
    [PreserveSig] int GetService(ref Guid iid, [MarshalAs(UnmanagedType.IUnknown)] out object o);
  }
  [ComImport, Guid("C8ADBD64-E71E-48A0-A4DE-185C395CD317"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  interface IAudioCaptureClient {
    [PreserveSig] int GetBuffer(out IntPtr data, out uint frames, out uint flags, out long pos, out long qpc);
    [PreserveSig] int ReleaseBuffer(uint frames);
    [PreserveSig] int GetNextPacketSize(out uint frames);
  }
  [StructLayout(LayoutKind.Sequential, Pack = 2)] struct WaveFormat { public ushort tag, channels; public uint rate, bytes; public ushort block, bits, extra; }

  static string NameOf(IMMDevice d) {
    IPropertyStore s; if (d.OpenPropertyStore(0, out s) != 0) return "";
    PropKey k = new PropKey(); k.id = new Guid("a45c254e-df1c-4efd-8020-67d146a850e0"); k.pid = 14;
    PropVariant v; if (s.GetValue(ref k, out v) != 0 || v.vt != 31) return "";
    string t = Marshal.PtrToStringUni(v.p); Marshal.FreeCoTaskMem(v.p); return t ?? "";
  }
  static int Fail(int code, string why) { Console.Error.WriteLine(why); return code; }

  // 0: it was asked to stop · 2: no such card · 3: the card can't be listened to · 4: the card went away
  public static int Listen(string name) {
    IMMDeviceCollection list; int n;
    if (((IMMDeviceEnumerator)new MMDeviceEnumerator()).EnumAudioEndpoints(0, 1, out list) != 0 || list.GetCount(out n) != 0) return Fail(3, "Windows does not list the sound cards");
    IMMDevice dev = null;
    for (int i = 0; i < n && dev == null; i++) { IMMDevice d; if (list.Item(i, out d) == 0 && string.Equals(NameOf(d).Trim(), name.Trim(), StringComparison.OrdinalIgnoreCase)) dev = d; }
    if (dev == null) return Fail(2, "That sound card is not connected");
    Guid ac = new Guid("1CB9AD4C-DBFA-4C32-B178-C2F568A703B2"), cc = new Guid("C8ADBD64-E71E-48A0-A4DE-185C395CD317"); object o;
    int hr = dev.Activate(ref ac, 23, IntPtr.Zero, out o); if (hr != 0) return Fail(3, "The sound card can't be opened (0x" + hr.ToString("X8") + ")");
    IAudioClient client = (IAudioClient)o;
    WaveFormat f = new WaveFormat(); f.tag = 1; f.channels = 2; f.rate = 48000; f.bits = 16; f.block = 4; f.bytes = 192000;
    // shared · loopback · Windows changes the card's own format into this one, in good quality · room for one second
    hr = client.Initialize(0, 0x00020000u | 0x80000000u | 0x08000000u, 10000000, 0, ref f, IntPtr.Zero);
    if (hr != 0) return Fail(3, "The sound card can't be listened to (0x" + hr.ToString("X8") + ")");
    hr = client.GetService(ref cc, out o); if (hr != 0) return Fail(3, "The sound card can't be listened to (0x" + hr.ToString("X8") + ")");
    IAudioCaptureClient cap = (IAudioCaptureClient)o;
    bool stop = false;
    // the player closed this program's input (or is gone itself): it ends
    Thread t = new Thread(delegate() { try { Stream i = Console.OpenStandardInput(); byte[] b = new byte[64]; while (i.Read(b, 0, 64) > 0) { } } catch { } stop = true; });
    t.IsBackground = true; t.Start();
    Stream w = Console.OpenStandardOutput();
    byte[] buf = new byte[192000];
    hr = client.Start(); if (hr != 0) return Fail(3, "The sound card can't be listened to (0x" + hr.ToString("X8") + ")");
    Thread.CurrentThread.Priority = ThreadPriority.AboveNormal;
    Stopwatch clock = Stopwatch.StartNew(); double heard = 0;           // up to when everything is written
    try {
      while (!stop) {
        uint frames;
        while ((hr = cap.GetNextPacketSize(out frames)) == 0 && frames > 0) {
          IntPtr data; uint flags; long pos, qpc;
          hr = cap.GetBuffer(out data, out frames, out flags, out pos, out qpc); if (hr != 0) break;
          int bytes = (int)frames * 4; if (buf.Length < bytes) buf = new byte[bytes];
          if ((flags & 2) != 0) Array.Clear(buf, 0, bytes); else Marshal.Copy(data, buf, 0, bytes);
          cap.ReleaseBuffer(frames);
          w.Write(buf, 0, bytes); heard = clock.Elapsed.TotalSeconds;
        }
        if (hr < 0) return Fail(4, "The sound card went away");
        double now = clock.Elapsed.TotalSeconds;
        if (now - heard > 0.3) {                                        // (the card plays nothing: silence, for as long as it was)
          int bytes = (int)((now - heard) * 48000) * 4; heard = now;
          Array.Clear(buf, 0, buf.Length);
          while (bytes > 0) { int k = Math.Min(bytes, buf.Length); w.Write(buf, 0, k); bytes -= k; }
        }
        w.Flush();
        Thread.Sleep(20);
      }
    } catch (IOException) { } finally { try { client.Stop(); } catch { } }
    return 0;
  }
}
