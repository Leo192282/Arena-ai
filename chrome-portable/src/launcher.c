/*
 * Chrome.exe portable launcher
 * ------------------------------
 * This executable does NOT reimplement Chrome. It locates the real
 * Chrome/Chromium binary and launches it, forwarding every command-line
 * argument (URLs, --incognito, --profile-directory, ...) untouched,so
 * all browsing behaviour is exactly the same as upstream Chrome.
 *
 * Search order:
 *   1. <exe_dir>\app\chrome.exe     -> portable mode
 *      (--user-data-dir=<exe_dir>\User Data, profile travels with the exe)
 *   2. <exe_dir>\chrome.exe         -> portable mode (skipped if it is
 *                                     this launcher itself)
 *   3. %LOCALAPPDATA%\Google\Chrome\Application\chrome.exe   (installed)
 *   4. %ProgramFiles%\Google\Chrome\Application\chrome.exe   (installed)
 *   5. %ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe
 *
 * In installed mode no --user-data-dir is forced, so the user's real
 * profile/history/extensions/sync are used unchanged.
 *
 * Build (MinGW / Zig cc / MSVC), see ../build.bat and ../build.sh.
 */

#define WIN32_LEAN_AND_MEAN
#include <windows.h>
#include <shellapi.h>
#include <stdlib.h>
#include <string.h>
#include <wchar.h>

/* ------------------------------------------------------------------ */
/* small dynamic wide-string builder                                   */
/* ------------------------------------------------------------------ */
typedef struct { wchar_t *buf; size_t len; size_t cap; } Str;

static int str_grow(Str *s, size_t need) {
    if (need <= s->cap) return 1;
    size_t cap = s->cap ? s->cap : 256;
    while (cap < need) cap *= 2;
    wchar_t *p = (wchar_t *)realloc(s->buf, cap * sizeof(wchar_t));
    if (!p) return 0;
    s->buf = p; s->cap = cap;
    return 1;
}
static int str_add(Str *s, const wchar_t *t) {
    size_t n = wcslen(t);
    if (!str_grow(s, s->len + n + 1)) return 0;
    memcpy(s->buf + s->len, t, n * sizeof(wchar_t));
    s->len += n; s->buf[s->len] = L'\0';
    return 1;
}
static int str_addch(Str *s, wchar_t c) {
    wchar_t tmp[2] = { c, L'\0' };
    return str_add(s, tmp);
}

/* Append one argument with standard Windows quoting. */
static int str_add_quoted(Str *s, const wchar_t *arg) {
    if (!str_addch(s, L'"')) return 0;
    size_t backslashes = 0;
    for (const wchar_t *p = arg; *p; p++) {
        if (*p == L'\\') {
            backslashes++;
            continue;
        }
        if (*p == L'"') {
            for (size_t i = 0; i < backslashes * 2 + 1; i++)
                if (!str_addch(s, L'\\')) return 0;
        } else {
            for (size_t i = 0; i < backslashes; i++)
                if (!str_addch(s, L'\\')) return 0;
        }
        backslashes = 0;
        if (!str_addch(s, *p)) return 0;
    }
    for (size_t i = 0; i < backslashes * 2; i++)
        if (!str_addch(s, L'\\')) return 0;
    return str_addch(s, L'"');
}

/* ------------------------------------------------------------------ */
/* helpers                                                             */
/* ------------------------------------------------------------------ */
static int file_exists(const wchar_t *path) {
    DWORD a = GetFileAttributesW(path);
    return a != INVALID_FILE_ATTRIBUTES && !(a & FILE_ATTRIBUTE_DIRECTORY);
}

/* Full-path, case-insensitive comparison (guards against launching
 * ourselves when this launcher is named chrome.exe next to a real one). */
static int same_path(const wchar_t *a, const wchar_t *b) {
    wchar_t fa[MAX_PATH * 4], fb[MAX_PATH * 4];
    if (!GetFullPathNameW(a, MAX_PATH * 4, fa, NULL)) return 0;
    if (!GetFullPathNameW(b, MAX_PATH * 4, fb, NULL)) return 0;
    return _wcsicmp(fa, fb) == 0;
}

static void show_error(const wchar_t *msg) {
    MessageBoxW(NULL, msg,
        L"Chrome Portable",
        MB_OK | MB_ICONERROR | MB_SETFOREGROUND);
}

/* ------------------------------------------------------------------ */
/* WinMain (ANSI signature) so the MinGW/Zig CRT startup code links
 * identically with gcc, clang/zig cc and MSVC. Inside we only use the
 * wide APIs, so Unicode paths/arguments are handled correctly. */
int WINAPI WinMain(HINSTANCE hInstance, HINSTANCE hPrev,
                   LPSTR lpCmdLine, int nShowCmd) {
    (void)hInstance; (void)hPrev; (void)lpCmdLine; (void)nShowCmd;

    wchar_t exe_path[MAX_PATH * 4];
    if (!GetModuleFileNameW(NULL, exe_path, MAX_PATH * 4)) {
        show_error(L"Tidak bisa menemukan lokasi file exe ini.");
        return 1;
    }
    /* exe_dir = directory containing this launcher */
    wchar_t exe_dir[MAX_PATH * 4];
    wcscpy(exe_dir, exe_path);
    wchar_t *slash = wcsrchr(exe_dir, L'\\');
    if (slash) *slash = L'\0';

    /* Pick the real chrome.exe */
    wchar_t candidates[5][MAX_PATH * 4];
    int portable[5] = { 1, 1, 0, 0, 0 };
    int count = 0;

    wsprintfW(candidates[count++], L"%s\\app\\chrome.exe", exe_dir);
    wsprintfW(candidates[count++], L"%s\\chrome.exe", exe_dir);

    wchar_t env[MAX_PATH * 4];
    if (GetEnvironmentVariableW(L"LOCALAPPDATA", env, MAX_PATH * 4))
        wsprintfW(candidates[count++],
                  L"%s\\Google\\Chrome\\Application\\chrome.exe", env);
    if (GetEnvironmentVariableW(L"ProgramFiles", env, MAX_PATH * 4))
        wsprintfW(candidates[count++],
                  L"%s\\Google\\Chrome\\Application\\chrome.exe", env);
    if (GetEnvironmentVariableW(L"ProgramFiles(x86)", env, MAX_PATH * 4))
        wsprintfW(candidates[count++],
                  L"%s\\Google\\Chrome\\Application\\chrome.exe", env);

    wchar_t chrome[MAX_PATH * 4] = L"";
    int use_portable = 0;
    for (int i = 0; i < count; i++) {
        if (!candidates[i][0]) continue;
        if (same_path(candidates[i], exe_path)) continue; /* never launch ourselves */
        if (file_exists(candidates[i])) {
            wcscpy(chrome, candidates[i]);
            use_portable = portable[i];
            break;
        }
    }

    if (!chrome[0]) {
        const wchar_t *msg =
            L"Chrome tidak ditemukan.\n\n"
            L"Cara pakai:\n"
            L"1) Install Google Chrome seperti biasa, atau\n"
            L"2) Jalankan download-portable.bat di folder ini untuk "
            L"mengunduh Chromium portable ke folder app\\.\n\n"
            L"Klik OK untuk membuka halaman download.";
        int r = MessageBoxW(NULL, msg, L"Chrome Portable",
                            MB_OKCANCEL | MB_ICONWARNING | MB_SETFOREGROUND);
        if (r == IDOK) {
            ShellExecuteW(NULL, L"open",
                L"https://github.com/ungoogled-software/"
                L"ungoogled-chromium-windows/releases/latest",
                NULL, NULL, SW_SHOWNORMAL);
        }
        return 1;
    }

    /* Parse our own command line so every argument is forwarded exactly. */
    int argc = 0;
    LPWSTR *argv = CommandLineToArgvW(GetCommandLineW(), &argc);
    int user_set_user_data = 0;
    for (int i = 1; i < argc; i++) {
        if (_wcsnicmp(argv[i], L"--user-data-dir", 15) == 0)
            user_set_user_data = 1;
    }

    Str cmd = { NULL, 0, 0 };
    str_add_quoted(&cmd, chrome);

    if (use_portable && !user_set_user_data) {
        wchar_t profile[MAX_PATH * 4];
        wsprintfW(profile, L"%s\\User Data", exe_dir);
        str_add(&cmd, L" --user-data-dir=");
        str_add_quoted(&cmd, profile);
    }
    for (int i = 1; i < argc; i++) {
        str_addch(&cmd, L' ');
        str_add_quoted(&cmd, argv[i]);
    }
    if (argv) LocalFree(argv);

    STARTUPINFOW si;
    PROCESS_INFORMATION pi;
    ZeroMemory(&si, sizeof(si));
    si.cb = sizeof(si);
    ZeroMemory(&pi, sizeof(pi));

    /* Working directory = this folder, matching a normal Chrome shortcut.
     * Like chrome.exe itself, we spawn the browser and exit immediately;
     * single-instance/tab forwarding is handled by Chrome via the profile. */
    if (!CreateProcessW(NULL, cmd.buf, NULL, NULL, FALSE, 0,
                        NULL, exe_dir, &si, &pi)) {
        wchar_t err[MAX_PATH * 4 + 256];
        wsprintfW(err, L"Gagal menjalankan Chrome.\n\nPath: %s\n"
                       L"Error setelah: %lu", chrome, GetLastError());
        show_error(err);
        free(cmd.buf);
        return 2;
    }
    CloseHandle(pi.hThread);
    CloseHandle(pi.hProcess);
    free(cmd.buf);
    return 0;
}
