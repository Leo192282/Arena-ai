# Plugin (opsional)

Server ini memakai **PaperMC**, jadi bisa memakai plugin Bukkit/Spigot/Paper.

## Cara pasang (mode Docker — disarankan)

1. Unduh file `.jar` plugin dari situs resminya (lihat daftar di bawah).
2. Taruh jar-nya di folder `../data/plugins/` lalu restart:
   ```bash
   docker compose restart
   ```
   Atau otomatis setiap start dengan mengisi `PLUGINS=` di `.env` (URL jar, pisahkan koma).

## Cara pasang (mode manual)

Taruh jar di `../manual/plugins/` lalu restart dengan `./start.sh`.

## Rekomendasi plugin

| Plugin | Fungsi | Unduh di |
|---|---|---|
| EssentialsX | Perintah dasar: /home, /warp, /kit, /balance | essentials.net / Modrinth / SpigotMC |
| LuckPerms | Sistem permission & grup pemain | luckperms.net |
| Vault | Jembatan ekonomi antar-plugin | SpigotMC |
| WorldEdit | Edit dunia/terrain, proteksi area bersama WorldGuard | Modrinth / worldedit.enginehub.org |
| WorldGuard | Proteksi spawn & klaim wilayah | Modrinth |
| Bluemap | Peta dunia 3D lewat browser | Modrinth |
| spark | Diagnostik performa (dari tim Paper) | spark.lucko.me |

> ⚠️ Hanya unduh plugin dari situs resmi di atas. Jangan taruh sembarang `.jar`
> dari sumber tak dikenal — plugin jalan dengan akses penuh ke server kamu.
>
> Setelah memasang EssentialsX + LuckPerms pertama kali, jadikan dirimu admin:
> di console ketik `op <usernameMinecraftKamu>`.
