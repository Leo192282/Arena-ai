/* GDX-Toolbox native — CLI. */
#include "gdx.h"

#include <ctype.h>
#include <sys/stat.h>

static void usage(FILE *f)
{
    fputs("GDX-Toolbox v" GDX_VERSION " — pembongkar APK/XAPK/EXE & pemasang "
          "patch cheat.\n"
          "usage:\n"
          "  gdx unpack <file> [-o DIR]\n"
          "  gdx pack <dir> -o OUT\n"
          "  gdx inspect <file>\n"
          "  gdx strings <file> [--entry E] [--min N] "
          "[--enc ascii|utf16|both] [--limit N]\n"
          "  gdx profile-init <file> [-o P.json] [--name NAMA]\n"
          "  gdx apply <file> --profile P.json [--out FILE] [--no-backup]\n"
          "  gdx verify <file> --profile P.json\n"
          "  gdx version\n",
          f);
}

static void derive_stem(const char *file, const char *suffix, char *out,
                        size_t cap)
{
    const char *b = dx_basename(file);
    size_t n = strlen(b);
    const char *dot = strrchr(b, '.');
    size_t stem = (dot && dot != b) ? (size_t)(dot - b) : n;
    snprintf(out, cap, "%.*s%s", (int)stem, b, suffix);
}

int main(int argc, char **argv)
{
    if (argc < 2) {
        usage(stderr);
        return 2;
    }
    const char *cmd = argv[1];
    if (!strcmp(cmd, "--help") || !strcmp(cmd, "-h") || !strcmp(cmd, "help")) {
        usage(stdout);
        return 0;
    }
    if (!strcmp(cmd, "version")) {
        printf("GDX-Toolbox v%s (GAMEDEV-X v2.0)\n", GDX_VERSION);
        return 0;
    }

    const char *pos[4];
    int npos = 0;
    const char *out = NULL, *profile = NULL, *entry = NULL, *enc = "both";
    const char *name = NULL;
    int min_len = 4, limit = 2000, backup = 1;

    for (int i = 2; i < argc; i++) {
        const char *a = argv[i];
        if (!strcmp(a, "-o") || !strcmp(a, "--output") || !strcmp(a, "--out")) {
            if (i + 1 >= argc) {
                fprintf(stderr, "[ERROR] %s butuh nilai\n", a);
                return 1;
            }
            out = argv[++i];
        } else if (!strcmp(a, "--profile")) {
            if (i + 1 >= argc) {
                fprintf(stderr, "[ERROR] --profile butuh nilai\n");
                return 1;
            }
            profile = argv[++i];
        } else if (!strcmp(a, "--no-backup")) {
            backup = 0;
        } else if (!strcmp(a, "--entry")) {
            if (i + 1 >= argc) {
                fprintf(stderr, "[ERROR] --entry butuh nilai\n");
                return 1;
            }
            entry = argv[++i];
        } else if (!strcmp(a, "--min")) {
            if (i + 1 >= argc) {
                fprintf(stderr, "[ERROR] --min butuh nilai\n");
                return 1;
            }
            min_len = atoi(argv[++i]);
        } else if (!strcmp(a, "--limit")) {
            if (i + 1 >= argc) {
                fprintf(stderr, "[ERROR] --limit butuh nilai\n");
                return 1;
            }
            limit = atoi(argv[++i]);
        } else if (!strcmp(a, "--enc")) {
            if (i + 1 >= argc) {
                fprintf(stderr, "[ERROR] --enc butuh nilai\n");
                return 1;
            }
            enc = argv[++i];
        } else if (!strcmp(a, "--name")) {
            if (i + 1 >= argc) {
                fprintf(stderr, "[ERROR] --name butuh nilai\n");
                return 1;
            }
            name = argv[++i];
        } else if (!strcmp(a, "--help") || !strcmp(a, "-h")) {
            usage(stdout);
            return 0;
        } else if (a[0] == '-' && a[1]) {
            fprintf(stderr, "[ERROR] opsi tidak dikenal: %s\n", a);
            return 1;
        } else {
            if (npos < 4)
                pos[npos++] = a;
        }
    }

    char err[GDX_ERR_MAX] = "";
    int rc = 0, nbad = 0;

    if (!strcmp(cmd, "unpack")) {
        if (npos != 1) {
            fprintf(stderr, "[ERROR] unpack butuh 1 argumen file\n");
            usage(stderr);
            return 2;
        }
        char odir[GDX_PATH_MAX];
        if (out && *out)
            snprintf(odir, sizeof(odir), "%s", out);
        else
            derive_stem(pos[0], "_unpacked", odir, sizeof(odir));
        if (dx_unpack(pos[0], odir, err, sizeof(err)) != 0) {
            fprintf(stderr, "[ERROR] %s\n", err);
            return 1;
        }
        char derr[GDX_ERR_MAX] = "";
        int kind = dx_detect_kind(pos[0], derr, sizeof(derr));
        printf("[OK] Bongkar %s -> %s/ (jenis: %s)\n", dx_basename(pos[0]),
               odir, dx_kind_name(kind));
        if (kind == KIND_XAPK)
            printf("     APK di dalam sudah dibongkar ke %s/%s/\n", odir,
                   GDX_INNER_DIR);
        if (kind == KIND_EXE)
            printf("     Section: sections/, import: imports.txt, info: "
                   "pe_info.json\n");
        return 0;
    }

    if (!strcmp(cmd, "pack")) {
        if (npos != 1) {
            fprintf(stderr, "[ERROR] pack butuh 1 argumen folder\n");
            usage(stderr);
            return 2;
        }
        char opath[GDX_PATH_MAX];
        if (out && *out)
            snprintf(opath, sizeof(opath), "%s", out);
        else
            derive_stem(pos[0], ".apk", opath, sizeof(opath));
        if (dx_pack(pos[0], opath, err, sizeof(err)) != 0) {
            fprintf(stderr, "[ERROR] %s\n", err);
            return 1;
        }
        long sz = 0;
        {
            struct stat st;
            if (stat(opath, &st) == 0)
                sz = (long)st.st_size;
        }
        printf("[OK] Pasang %s/ -> %s (%s)\n", pos[0], opath,
               dx_human((unsigned long long)sz));
        if (dx_ends_with_ci(opath, ".apk") || dx_ends_with_ci(opath, ".xapk"))
            printf("     Catatan: file hasil pack BELUM ditandatangani. Lihat "
                   "README untuk langkah zipalign + apksigner.\n");
        return 0;
    }

    if (!strcmp(cmd, "inspect")) {
        if (npos != 1) {
            fprintf(stderr, "[ERROR] inspect butuh 1 argumen file\n");
            return 2;
        }
        if (dx_inspect(pos[0], err, sizeof(err)) != 0) {
            fprintf(stderr, "[ERROR] %s\n", err);
            return 1;
        }
        return 0;
    }

    if (!strcmp(cmd, "strings")) {
        if (npos != 1) {
            fprintf(stderr, "[ERROR] strings butuh 1 argumen file\n");
            return 2;
        }
        if (min_len < 1)
            min_len = 1;
        if (limit < 1)
            limit = 1;
        if (dx_cmd_strings(pos[0], entry, min_len, enc, limit, err,
                           sizeof(err)) != 0) {
            fprintf(stderr, "[ERROR] %s\n", err);
            return 1;
        }
        return 0;
    }

    if (!strcmp(cmd, "profile-init")) {
        if (npos != 1) {
            fprintf(stderr, "[ERROR] profile-init butuh 1 argumen file\n");
            return 2;
        }
        if (dx_profile_init(pos[0], out, name, err, sizeof(err)) != 0) {
            fprintf(stderr, "[ERROR] %s\n", err);
            return 1;
        }
        return 0;
    }

    if (!strcmp(cmd, "apply")) {
        if (npos != 1) {
            fprintf(stderr, "[ERROR] apply butuh 1 argumen file\n");
            return 2;
        }
        if (!profile) {
            fprintf(stderr, "[ERROR] apply butuh --profile P.json\n");
            return 2;
        }
        rc = dx_profile_apply(pos[0], profile, out, backup, err, sizeof(err),
                              &nbad);
        if (rc < 0) {
            fprintf(stderr, "[ERROR] %s\n", err);
            return 1;
        }
        return rc;
    }

    if (!strcmp(cmd, "verify")) {
        if (npos != 1) {
            fprintf(stderr, "[ERROR] verify butuh 1 argumen file\n");
            return 2;
        }
        if (!profile) {
            fprintf(stderr, "[ERROR] verify butuh --profile P.json\n");
            return 2;
        }
        rc = dx_profile_verify(pos[0], profile, err, sizeof(err), &nbad);
        if (rc < 0) {
            fprintf(stderr, "[ERROR] %s\n", err);
            return 1;
        }
        return rc;
    }

    fprintf(stderr, "[ERROR] perintah tidak dikenal: %s\n", cmd);
    usage(stderr);
    return 2;
}
