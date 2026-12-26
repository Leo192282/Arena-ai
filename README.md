# Arena-ai

## ⛏️ Server Minecraft

Di folder [`minecraft-server/`](minecraft-server/) sudah ada server Minecraft Java Edition berbasis **PaperMC** yang siap dijalankan (mode Docker maupun manual tanpa Docker), lengkap dengan backup, update, dan console admin.

Mulai cepat:

```bash
cd minecraft-server
cp .env.example .env   # edit OPS & RCON_PASSWORD
docker compose up -d
docker compose logs -f
```

Lalu masuk dari Minecraft Java Edition → Multiplayer → `localhost:25565`.

Panduan lengkap: [`minecraft-server/README.md`](minecraft-server/README.md)
